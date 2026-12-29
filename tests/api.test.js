'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const dniHandler = require('../api/dni.js');
const barberAccountHandler = require('../api/barber-account.js');

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    ended: false,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    }
  };
}

function withEnv(vars, fn) {
  const previous = {};
  for (const [k, v] of Object.entries(vars)) {
    previous[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(previous)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

test('api/dni rejects invalid origins including prefix spoofing', async () => {
  for (const origin of ['https://evil.example', 'https://the-beta-flowevil.vercel.app']) {
    const res = mockRes();
    await dniHandler({ method: 'GET', headers: { origin }, query: { dni: '12345678' } }, res);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.error, 'ORIGEN_NO_PERMITIDO');
  }
});

test('api/dni allows valid origins, OPTIONS, and validates method/dni', async () => {
  const opt = mockRes();
  await dniHandler({ method: 'OPTIONS', headers: { origin: 'https://the-beta-flow-abc123.vercel.app' } }, opt);
  assert.equal(opt.statusCode, 204);
  assert.equal(opt.headers['Access-Control-Allow-Origin'], 'https://the-beta-flow-abc123.vercel.app');

  const post = mockRes();
  await dniHandler({ method: 'POST', headers: {} }, post);
  assert.equal(post.statusCode, 405);

  const badDni = mockRes();
  await dniHandler({ method: 'GET', headers: {}, query: { dni: '123' } }, badDni);
  assert.equal(badDni.statusCode, 400);
  assert.equal(badDni.body.error, 'DNI_INVALIDO');
});

test('api/dni returns 503 when CODART_API_KEY is not configured', async () => {
  await withEnv({ CODART_API_KEY: undefined, SUPABASE_URL: undefined, SUPABASE_SECRET_KEY: undefined }, async () => {
    const res = mockRes();
    await dniHandler({ method: 'GET', headers: {}, query: { dni: '87654321' } }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, 'SERVICIO_NO_CONFIGURADO');
  });
});

test('api/barber-account rejects invalid origins, methods, missing env and missing token', async () => {
  const badOrigin = mockRes();
  await barberAccountHandler({ method: 'POST', headers: { origin: 'https://the-beta-flowevil.vercel.app' } }, badOrigin);
  assert.equal(badOrigin.statusCode, 403);

  const get = mockRes();
  await barberAccountHandler({ method: 'GET', headers: {} }, get);
  assert.equal(get.statusCode, 405);

  await withEnv({ SUPABASE_URL: undefined, SUPABASE_SECRET_KEY: undefined }, async () => {
    const noEnv = mockRes();
    await barberAccountHandler({ method: 'POST', headers: {} }, noEnv);
    assert.equal(noEnv.statusCode, 503);
  });

  await withEnv({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'secret' }, async () => {
    const noAuth = mockRes();
    await barberAccountHandler({ method: 'POST', headers: {} }, noAuth);
    assert.equal(noAuth.statusCode, 401);
    assert.equal(noAuth.body.error, 'NO_AUTORIZADO');
  });
});

test('api/barber-account handles upstream network errors and timeouts as JSON', async () => {
  const originalFetch = globalThis.fetch;
  try {
    await withEnv({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'secret' }, async () => {
      globalThis.fetch = async () => {
        throw new Error('network down');
      };
      const res502 = mockRes();
      await barberAccountHandler({ method: 'POST', headers: { authorization: 'Bearer tok' }, body: {} }, res502);
      assert.equal(res502.statusCode, 502);
      assert.equal(res502.body.error, 'SERVICIO_NO_DISPONIBLE');

      globalThis.fetch = async () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      };
      const res504 = mockRes();
      await barberAccountHandler({ method: 'POST', headers: { authorization: 'Bearer tok' }, body: {} }, res504);
      assert.equal(res504.statusCode, 504);
      assert.equal(res504.body.error, 'TIEMPO_AGOTADO');
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('api/barber-account maps 422 on user creation to 409 CORREO_YA_REGISTRADO', async () => {
  const originalFetch = globalThis.fetch;
  try {
    await withEnv({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'secret' }, async () => {
      globalThis.fetch = async (url, options = {}) => {
        const target = String(url);
        if (target.endsWith('/auth/v1/user')) {
          return new Response(JSON.stringify({ id: 'admin-1' }), { status: 200 });
        }
        if (target.includes('/rest/v1/admins')) {
          return new Response(JSON.stringify([{ user_id: 'admin-1' }]), { status: 200 });
        }
        if (target.includes('/rest/v1/barbers')) {
          return new Response(JSON.stringify([{ id: 'nuevo', name: 'Nuevo Barbero', dni: '22223333' }]), { status: 200 });
        }
        if (target.includes('/rest/v1/barber_accounts') && (!options.method || options.method === 'GET')) {
          return new Response(JSON.stringify([]), { status: 200 });
        }
        if (target.endsWith('/auth/v1/admin/users') && options.method === 'POST') {
          return new Response(JSON.stringify({ msg: 'User already registered' }), { status: 422 });
        }
        return new Response(JSON.stringify({}), { status: 500 });
      };
      const res = mockRes();
      await barberAccountHandler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-jwt' },
        body: { barber_id: 'nuevo', dni: '22223333', password: 'password123' }
      }, res);
      assert.equal(res.statusCode, 409);
      assert.equal(res.body.error, 'CORREO_YA_REGISTRADO');
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
