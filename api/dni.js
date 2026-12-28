'use strict';

const UPSTREAM_TIMEOUT_MS = 8500;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 20;
const hits = new Map();

function setCors(req, res) {
  const origin = String(req.headers.origin || '');
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const isProd = origin === 'https://the-beta-flow.vercel.app';
  const isPreview = /^https:\/\/the-beta-flow[a-z0-9-]*\.vercel\.app$/.test(origin);
  if (origin && !isLocal && !isProd && !isPreview) return false;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type');
  }
  return true;
}

function isRateLimited(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || (req.socket && req.socket.remoteAddress) || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) {
    for (const [key, times] of hits) {
      if (!times.some((time) => now - time < RATE_LIMIT_WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

function cleanName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

function extractName(payload) {
  const data = payload && payload.result;
  if (!data || typeof data !== 'object') return '';
  const candidates = [
    data.full_name,
    data.nombre_completo,
    data.nombres_completos,
    data.nombre,
    [data.first_name, data.first_last_name, data.second_last_name].filter(Boolean).join(' '),
    [data.nombres, data.apellidos].filter(Boolean).join(' '),
    [data.nombres, data.apellido_paterno, data.apellido_materno].filter(Boolean).join(' '),
    [data.nombres, data.apellidos].filter(Boolean).join(' ')
  ];
  for (const candidate of candidates) {
    const name = cleanName(candidate);
    if (name) return name;
  }
  return '';
}

function supabaseHeaders(secret) {
  return {
    apikey: secret,
    Authorization: `Bearer ${secret}`
  };
}

async function readCache(dni) {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secret = String(process.env.SUPABASE_SECRET_KEY || '');
  if (!url || !secret) return '';
  try {
    const response = await fetch(`${url}/rest/v1/dni_cache?dni=eq.${encodeURIComponent(dni)}&select=full_name&limit=1`, {
      headers: supabaseHeaders(secret)
    });
    if (!response.ok) return '';
    const rows = await response.json();
    return Array.isArray(rows) && rows[0] ? cleanName(rows[0].full_name) : '';
  } catch (error) {
    return '';
  }
}

async function writeCache(dni, fullName) {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secret = String(process.env.SUPABASE_SECRET_KEY || '');
  if (!url || !secret) return;
  try {
    await fetch(`${url}/rest/v1/dni_cache?on_conflict=dni`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(secret),
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({ dni, full_name: fullName, fetched_at: new Date().toISOString() })
    });
  } catch (error) {
    /* caché best-effort */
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
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'METODO_NO_PERMITIDO' });
    return;
  }
  if (isRateLimited(req)) {
    res.status(429).json({ ok: false, error: 'DEMASIADAS_CONSULTAS' });
    return;
  }
  const dni = String(req.query && req.query.dni ? req.query.dni : '').replace(/\D/g, '');
  if (!/^[0-9]{8}$/.test(dni)) {
    res.status(400).json({ ok: false, error: 'DNI_INVALIDO' });
    return;
  }

  const cached = await readCache(dni);
  if (cached) {
    res.status(200).json({ ok: true, dni, name: cached, cached: true });
    return;
  }

  const apiKey = String(process.env.CODART_API_KEY || '');
  if (!apiKey) {
    res.status(503).json({ ok: false, error: 'SERVICIO_NO_CONFIGURADO' });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await fetch(`https://api-codart.cgrt.org/api/v1/consultas/reniec/dni/${dni}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      },
      signal: controller.signal
    });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload || payload.success === false) {
      const message = String((payload && (payload.message || payload.error)) || '');
      if (upstream.status === 404 || /no (se )?encontr|no existe|no registrad/i.test(message)) {
        res.status(404).json({ ok: false, error: 'NO_ENCONTRADO' });
      } else {
        res.status(502).json({ ok: false, error: 'SERVICIO_NO_DISPONIBLE' });
      }
      return;
    }
    const name = extractName(payload);
    if (!name) {
      res.status(404).json({ ok: false, error: 'NO_ENCONTRADO' });
      return;
    }
    await writeCache(dni, name);
    res.status(200).json({ ok: true, dni, name });
  } catch (error) {
    res.status(504).json({ ok: false, error: 'TIEMPO_AGOTADO' });
  } finally {
    clearTimeout(timer);
  }
};
