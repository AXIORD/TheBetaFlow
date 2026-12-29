'use strict';

const UPSTREAM_TIMEOUT_MS = 10000;

function setCors(req, res) {
  const origin = String(req.headers.origin || '');
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const isProd = origin === 'https://the-beta-flow.vercel.app';
  const isPreview = /^https:\/\/the-beta-flow-[a-z0-9-]+\.vercel\.app$/.test(origin);
  if (origin && !isLocal && !isProd && !isPreview) return false;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept');
  }
  return true;
}

function adminHeaders(secret, extra = {}) {
  return {
    apikey: secret,
    Authorization: `Bearer ${secret}`,
    ...extra
  };
}

async function parseJson(response) {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch (error) { return null; }
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!setCors(req, res)) {
    res.status(403).json({ ok: false, error: 'ORIGEN_NO_PERMITIDO' });
    return;
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'METODO_NO_PERMITIDO' });
    return;
  }

  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secret = String(process.env.SUPABASE_SECRET_KEY || '');
  if (!supabaseUrl || !secret) {
    res.status(503).json({ ok: false, error: 'SERVICIO_NO_CONFIGURADO' });
    return;
  }

  const authHeader = String(req.headers.authorization || req.headers.Authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ ok: false, error: 'NO_AUTORIZADO' });
    return;
  }

  try {
    const userResponse = await fetchWithTimeout(`${supabaseUrl}/auth/v1/user`, {
      headers: adminHeaders(secret, { Authorization: `Bearer ${token}` })
    });
    if (!userResponse.ok) {
      res.status(401).json({ ok: false, error: 'SESION_INVALIDA' });
      return;
    }
    const authUser = await parseJson(userResponse);
    if (!authUser || !authUser.id) {
      res.status(401).json({ ok: false, error: 'SESION_INVALIDA' });
      return;
    }

    const adminResponse = await fetchWithTimeout(`${supabaseUrl}/rest/v1/admins?select=user_id&user_id=eq.${encodeURIComponent(authUser.id)}&limit=1`, {
      headers: adminHeaders(secret)
    });
    const adminRows = await parseJson(adminResponse);
    if (!adminResponse.ok || !Array.isArray(adminRows) || !adminRows.length) {
      res.status(403).json({ ok: false, error: 'SOLO_ADMIN' });
      return;
    }

    let payload = req.body;
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch (error) { payload = null; }
    }
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ ok: false, error: 'DATOS_INVALIDOS' });
      return;
    }

    const barberId = String(payload.barber_id || '').trim();
    const dni = String(payload.dni || '').replace(/\D/g, '');
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (!/^[a-z0-9-]{1,60}$/i.test(barberId) || !/^[0-9]{8}$/.test(dni)) {
      res.status(400).json({ ok: false, error: 'DATOS_INVALIDOS' });
      return;
    }
    if (password && (password.length < 6 || password.length > 72)) {
      res.status(400).json({ ok: false, error: 'PASSWORD_INVALIDA' });
      return;
    }

    const barberResponse = await fetchWithTimeout(`${supabaseUrl}/rest/v1/barbers?select=id,name,dni&id=eq.${encodeURIComponent(barberId)}&limit=1`, {
      headers: adminHeaders(secret)
    });
    const barbers = await parseJson(barberResponse);
    const barber = Array.isArray(barbers) ? barbers[0] : null;
    if (!barberResponse.ok || !barber) {
      res.status(404).json({ ok: false, error: 'BARBERO_NO_ENCONTRADO' });
      return;
    }
    if (String(barber.dni || '') !== dni) {
      res.status(409).json({ ok: false, error: 'DNI_NO_COINCIDE' });
      return;
    }

    const mappingResponse = await fetchWithTimeout(`${supabaseUrl}/rest/v1/barber_accounts?select=user_id,email&barber_id=eq.${encodeURIComponent(barberId)}&limit=1`, {
      headers: adminHeaders(secret)
    });
    const mappings = await parseJson(mappingResponse);
    const mapping = Array.isArray(mappings) ? mappings[0] : null;
    let userId = mapping ? mapping.user_id : null;
    let email = mapping && mapping.email ? mapping.email : `barber-${barberId}@login.thebetaflow.app`;

    if (userId) {
      const updatePayload = {
        email_confirm: true,
        user_metadata: { full_name: barber.name, role: 'barbero' }
      };
      if (password) updatePayload.password = password;
      const updateResponse = await fetchWithTimeout(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: adminHeaders(secret, { 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatePayload)
      });
      if (!updateResponse.ok) {
        res.status(502).json({ ok: false, error: 'NO_SE_PUDO_ACTUALIZAR_USUARIO' });
        return;
      }
    } else {
      if (!password) {
        res.status(400).json({ ok: false, error: 'PASSWORD_REQUERIDA' });
        return;
      }
      const createResponse = await fetchWithTimeout(`${supabaseUrl}/auth/v1/admin/users`, {
        method: 'POST',
        headers: adminHeaders(secret, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: barber.name, role: 'barbero' }
        })
      });
      const created = await parseJson(createResponse);
      if (!createResponse.ok || !created || !created.id) {
        const errCode = createResponse.status === 422 ? 'CORREO_YA_REGISTRADO' : 'NO_SE_PUDO_CREAR_USUARIO';
        res.status(createResponse.status === 422 ? 409 : 502).json({ ok: false, error: errCode });
        return;
      }
      userId = created.id;
    }

    const upsertResponse = await fetchWithTimeout(`${supabaseUrl}/rest/v1/barber_accounts?on_conflict=barber_id`, {
      method: 'POST',
      headers: adminHeaders(secret, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify({ user_id: userId, barber_id: barberId, email })
    });
    if (!upsertResponse.ok) {
      res.status(502).json({ ok: false, error: 'NO_SE_PUDO_GUARDAR_CUENTA' });
      return;
    }

    res.status(200).json({ ok: true, barber_id: barberId, email });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      res.status(504).json({ ok: false, error: 'TIEMPO_AGOTADO' });
      return;
    }
    res.status(502).json({ ok: false, error: 'SERVICIO_NO_DISPONIBLE' });
  }
};
