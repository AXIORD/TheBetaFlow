'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('vercel.json includes HSTS and strict script-src CSP', () => {
  const config = JSON.parse(read('vercel.json'));
  const globalHeaders = config.headers.find((h) => h.source === '/(.*)').headers;
  const map = Object.fromEntries(globalHeaders.map((h) => [h.key, h.value]));
  assert.ok(map['Strict-Transport-Security'], 'Missing HSTS header');
  assert.ok(map['Content-Security-Policy'], 'Missing CSP header');
  assert.match(map['Content-Security-Policy'], /script-src 'self'(?!\s*'unsafe-inline')/);
  assert.equal(map['X-Frame-Options'], undefined, 'Global headers must not set X-Frame-Options so Axiord can embed the public site');
  assert.match(
    map['Content-Security-Policy'],
    /frame-ancestors 'self' https:\/\/axiord\.website https:\/\/www\.axiord\.website http:\/\/localhost:4321/
  );
  assert.equal(map['X-Content-Type-Options'], 'nosniff');

  const agendaHeaders = config.headers.find((h) => h.source === '/agenda.html').headers;
  const agendaMap = Object.fromEntries(agendaHeaders.map((h) => [h.key, h.value]));
  assert.equal(agendaMap['X-Frame-Options'], 'DENY');
  assert.match(agendaMap['Content-Security-Policy'], /frame-ancestors 'none'/);
});

test('HTML pages have no inline scripts and all local assets exist', () => {
  for (const page of ['index.html', 'agenda.html']) {
    const html = read(page);
    const inlineScripts = html.match(/<script(?![^>]*\bsrc=)[^>]*>/gi) || [];
    assert.equal(inlineScripts.length, 0, `${page} should not have inline <script> tags`);

    const refs = [...html.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 0, `${page} should reference local assets`);
    for (const ref of refs) {
      assert.ok(fs.existsSync(path.join(ROOT, ref)), `${page} references missing file: ${ref}`);
    }
  }
});

test('no plaintext credentials or default passwords remain in repo files', () => {
  const files = [
    'README.md',
    'docs/whatsapp-mensajes.md',
    'index.html',
    'agenda.html',
    'assets/js/app.js',
    'assets/js/agenda.js',
    'assets/js/agenda-boot.js',
    'api/dni.js',
    'api/barber-account.js'
  ];
  for (const file of files) {
    const content = read(file);
    assert.doesNotMatch(content, /admin@gmail\.com/i, `${file} exposes admin email`);
    assert.doesNotMatch(content, /Barbero#2026/, `${file} exposes initial barber password`);
    assert.doesNotMatch(content, /saved\.password/, `${file} reads plaintext password from storage`);
  }
});

test('app.js and agenda.js satisfy security and ordering invariants', () => {
  const appJs = read('assets/js/app.js');
  const agendaJs = read('assets/js/agenda.js');

  assert.doesNotMatch(appJs, /\/rest\/v1\/barbers\?select=\*/, 'app.js must not select * from barbers');
  assert.match(appJs, /TIME_ZONE = 'America\/Lima'/, 'app.js must normalize dates to America/Lima');
  assert.match(agendaJs, /order=booking_date\.desc,start_time\.desc/, 'agenda.js must load newest bookings first');
  assert.match(agendaJs, /admin_update_client_phone/, 'agenda.js must support updating client phone');
});

test('supabase/schema.sql enforces column grant restriction, DNI lock, midnight check, and referral program', () => {
  const sql = read('supabase/schema.sql');
  assert.match(sql, /grant select \(id, name, role, specialty, photo, rating, experience, schedule, tag, sort_order, active, created_at\)\s+on table public\.barbers to anon;/i);
  assert.match(sql, /betaflow:dni:/);
  assert.match(sql, /24 \* 60/);
  assert.match(sql, /create or replace function public\.admin_update_client_phone/i);
  assert.match(sql, /create or replace function public\.client_matches_last4/i);
  assert.match(sql, /create or replace function public\.get_client_phone_verified/i);
  assert.match(sql, /create table if not exists public\.referral_codes/i);
  assert.match(sql, /create table if not exists public\.referrals/i);
  assert.match(sql, /create table if not exists public\.referral_redemptions/i);
  assert.match(sql, /create or replace function public\.get_referral_summary/i);
  assert.match(sql, /create or replace function public\.redeem_referral_reward/i);
  assert.match(sql, /create table if not exists public\.card_tokens/i);
  assert.match(sql, /create or replace function public\.scan_card_mark_attended/i);
  assert.match(sql, /SOLO_BARBERO/);
  assert.match(sql, /'is_reward',\s*v_booking\.is_reward/);
  assert.match(sql, /'is_referral_reward',\s*v_booking\.is_referral_reward/);
  assert.doesNotMatch(sql, /TBF-QR:/);
  assert.doesNotMatch(sql, /v_raw\s*~\s*'\^\[0-9\]\{8\}\$'/);
  const redeemCount = (sql.match(/create or replace function public\.redeem_loyalty_reward/gi) || []).length;
  assert.equal(redeemCount, 1, 'redeem_loyalty_reward should be defined only once');
  assert.match(sql, /bookings_sync_referral_status/i);
  assert.match(sql, /v_attended \/ 9/);
  assert.doesNotMatch(sql, /grant select on table public\.loyalty_redemptions to authenticated;/i);
});

test('3D DNI virtual card with X-chains lock, QR code and barber scanner hooks exist', () => {
  const indexHtml = read('index.html');
  const agendaHtml = read('agenda.html');
  const appJs = read('assets/js/app.js');
  const stylesCss = read('assets/css/styles.css');
  const agendaJs = read('assets/js/agenda.js');
  const vercelJson = JSON.parse(read('vercel.json'));
  const headers = vercelJson.headers.find((h) => h.source === '/(.*)').headers;
  const permissions = headers.find((h) => h.key === 'Permissions-Policy').value;
  assert.match(permissions, /camera=\(self\)/);
  assert.match(indexHtml, /id="mi-tarjeta"/);
  assert.match(indexHtml, /id="homeCardMount"/);
  assert.doesNotMatch(indexHtml, /id="clientLoyalty"/);
  assert.match(indexHtml, /id="qrZoomDialog"/);
  assert.match(indexHtml, /assets\/js\/vendor\/gsap\.min\.js/);
  assert.match(indexHtml, /assets\/js\/vendor\/qrcode\.js/);
  assert.match(indexHtml, /menu--wallet/);
  assert.match(indexHtml, /menu__card-stage/);
  assert.doesNotMatch(indexHtml, /menu__nav--compact/);
  assert.match(indexHtml, /id="bottomNav"/);
  assert.match(indexHtml, /id="bottomNavCard"/);
  assert.match(indexHtml, /id="cardLockedHint"/);
  assert.match(indexHtml, /id="cardUnlockedActions"/);
  assert.match(indexHtml, /id="cardLockBtn"/);
  assert.match(indexHtml, /id="clientTabs"/);
  assert.match(indexHtml, /id="clientActiveNote"/);
  assert.match(indexHtml, /id="lookupLast4"/);
  assert.match(appJs, /data-client-action="show-qr"/);
  assert.match(appJs, /data-vcard-unlock-last4/);
  assert.doesNotMatch(agendaHtml, /id="googleLoginBtn"/);
  assert.match(agendaHtml, /id="btnScanQr"[^>]*hidden/);
  assert.match(agendaJs, /btnScanQr\.hidden = !isBarber/);
  assert.match(agendaHtml, /id="qrScannerDialog"/);
  assert.match(agendaHtml, /assets\/js\/vendor\/jsQR\.js/);
  assert.match(appJs, /buildChainLockOverlayHtml/);
  assert.match(appJs, /playCardUnlockSequence/);
  assert.match(appJs, /playPadlockRattle/);
  assert.match(appJs, /buildQrSvg/);
  assert.match(appJs, /openQrZoomModal/);
  assert.match(appJs, /data-vcard-unlock-form/);
  assert.match(appJs, /setLockFormOpen/);
  assert.match(appJs, /buildVirtualCardHtml/);
  assert.match(appJs, /setVirtualCardFlipped/);
  assert.match(appJs, /initHomeCard/);
  assert.match(appJs, /get_referral_summary/);
  assert.match(stylesCss, /aspect-ratio:\s*1\.586\s*\/\s*1/);
  assert.match(stylesCss, /preserve-3d/);
  assert.match(stylesCss, /backface-visibility:\s*hidden/);
  assert.match(stylesCss, /rotateY\(180deg\)/);
  assert.match(stylesCss, /\.vcard-lock__chains/);
  assert.match(agendaJs, /scan_card_mark_attended/);
  assert.match(agendaJs, /get_referral_overview/);
  assert.match(agendaJs, /redeem_referral_reward/);
  assert.match(agendaJs, /\/9/);
  assert.doesNotMatch(appJs, /TBF-QR:/);
  assert.doesNotMatch(agendaJs, /TBF-QR:/);
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/js/site-config.js')), 'site-config.js should exist');
  assert.match(indexHtml, /assets\/js\/site-config\.js/);
  assert.match(agendaHtml, /assets\/js\/site-config\.js/);
  assert.match(agendaHtml, /id="btnCopyBarberLink"/);
  assert.match(agendaHtml, /id="statAttended"/);
  assert.match(agendaHtml, /id="statRevenueToday"/);
  assert.match(agendaJs, /startAgendaLiveRefresh/);
  assert.match(agendaJs, /booking-card__wa/);
  assert.match(indexHtml, /id="btnAddCalendar"/);
  assert.match(appJs, /downloadBookingIcs/);
  assert.match(appJs, /data-client-action="calendar"/);
  assert.doesNotMatch(appJs, /clientState\.items/);
});

test('duplicate audio file has been removed from root', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'dragon-studio-new-notification-3-398649.mp3')), false);
});
