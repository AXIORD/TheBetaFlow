(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const cfg = window.BETA_SUPABASE || {};
  const siteCfg = window.BETA_FLOW_SITE || {};
  const SITE_URL = String(siteCfg.siteUrl || 'https://the-beta-flow.vercel.app').replace(/\/+$/, '');
  const SUPABASE_URL = String(cfg.url || '').replace(/\/+$/, '');
  const SUPABASE_KEY = String(cfg.publishableKey || '');
  const SESSION_KEY = 'thebetaflow.agenda.session';
  const REMEMBER_KEY = 'thebetaflow.agenda.remembered';
  const TIME_ZONE = 'America/Lima';
  const LIVE_REFRESH_MS = 12000;

  const BARBER_NAMES = {
    mateo: 'Mateo Ríos',
    thiago: 'Thiago Vargas',
    bruno: 'Bruno Salazar',
    diego: 'Diego Herrera',
    luca: 'Luca Mendoza'
  };
  const FALLBACK_CATEGORIES = [
    { id: 'cortes', name: 'Cortes', sort_order: 1 },
    { id: 'combos', name: 'Combos', sort_order: 2 },
    { id: 'barba', name: 'Barba y cejas', sort_order: 3 },
    { id: 'color', name: 'Color y estilo', sort_order: 4 }
  ];
  const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

  const state = {
    session: null,
    role: null,
    barberId: null,
    barberName: '',
    dni: '',
    email: '',
    bookings: [],
    barbers: [],
    services: [],
    categories: [],
    blocks: [],
    filter: 'upcoming',
    search: '',
    busyId: null,
    busyBarberId: null,
    busyServiceId: null,
    busyBlockId: null,
    uploadingPhoto: false,
    confirmAttendId: null,
    confirmRewardId: null,
    confirmReferralRewardId: null,
    confirmBlockDeleteId: null,
    editPhoneBookingId: null,
    loyalty: {},
    referrals: {},
    tab: 'bookings',
    selectedServiceBarber: null,
    serviceCategory: 'all',
    selectedBlockBarber: null,
    editingBarberId: null,
    editingServiceId: null,
    pages: { bookings: 1, barbers: 1, services: 1, blocks: 1 },
    pageSize: { bookings: 8, barbers: 6, services: 6, blocks: 6 }
  };

  const els = {
    loginView: $('#loginView'),
    bootSpinner: $('#bootSpinner'),
    bootText: $('#bootText'),
    bootRetry: $('#bootRetry'),
    appView: $('#appView'),
    loginForm: $('#loginForm'),
    loginEmail: $('#loginEmail'),
    loginPassword: $('#loginPassword'),
    togglePassword: $('#togglePassword'),
    togglePasswordIcon: $('#togglePasswordIcon'),
    rememberCredentials: $('#rememberCredentials'),
    loginError: $('#loginError'),
    loginBtn: $('#loginBtn'),
    btnLogout: $('#btnLogout'),
    adminEmail: $('#adminEmail'),
    btnRefresh: $('#btnRefresh'),
    btnScanQr: $('#btnScanQr'),
    qrScannerDialog: $('#qrScannerDialog'),
    qrScannerClose: $('#qrScannerClose'),
    qrScanViewport: $('#qrScanViewport'),
    qrScanVideo: $('#qrScanVideo'),
    qrScanCanvas: $('#qrScanCanvas'),
    qrScanStatus: $('#qrScanStatus'),
    qrScanResult: $('#qrScanResult'),
    qrManualForm: $('#qrManualForm'),
    qrManualInput: $('#qrManualInput'),
    qrManualBtn: $('#qrManualBtn'),
    qrScanAgain: $('#qrScanAgain'),
    statActive: $('#statActive'),
    statActiveSub: $('#statActiveSub'),
    statAttended: $('#statAttended'),
    statAttendedSub: $('#statAttendedSub'),
    statRevenueToday: $('#statRevenueToday'),
    statRevenueTodaySub: $('#statRevenueTodaySub'),
    statRevenue: $('#statRevenue'),
    statRevenueSub: $('#statRevenueSub'),
    filters: $$('.filter'),
    searchInput: $('#searchInput'),
    loadingState: $('#loadingState'),
    agendaList: $('#agendaList'),
    emptyState: $('#emptyState'),
    emptyTitle: $('#emptyTitle'),
    emptyText: $('#emptyText'),
    toast: $('#toast'),
    tabs: $$('.side-link'),
    tabPanels: $$('.tab-panel'),
    sidebar: $('#sidebar'),
    sidebarScrim: $('#sidebarScrim'),
    sidebarToggle: $('#sidebarToggle'),
    sidebarClose: $('#sidebarClose'),
    sidebarAvatar: $('#sidebarAvatar'),
    sidebarUserName: $('#sidebarUserName'),
    sidebarUserRole: $('#sidebarUserRole'),
    agendaTitle: $('#agendaTitle'),
    dashMicro: $('#dashMicro'),
    bookingsPager: $('#bookingsPager'),
    barbersPager: $('#barbersPager'),
    servicesPager: $('#servicesPager'),
    blocksPager: $('#blocksPager'),
    barbersCount: $('#barbersCount'),
    blocksCount: $('#blocksCount'),
    overviewCount: $('#overviewCount'),
    btnNewBarber: $('#btnNewBarber'),
    barberFormScreen: $('#barberFormScreen'),
    barberForm: $('#barberForm'),
    barberFormTitle: $('#barberFormTitle'),
    barberBack: $('#barberBack'),
    barberEditId: $('#barberEditId'),
    barberName: $('#barberName'),
    barberSpecialty: $('#barberSpecialty'),
    barberDni: $('#barberDni'),
    barberPassword: $('#barberPassword'),
    barberPasswordReq: $('#barberPasswordReq'),
    barberPasswordHelp: $('#barberPasswordHelp'),
    barberPhotoUrl: $('#barberPhotoUrl'),
    barberPhotoFile: $('#barberPhotoFile'),
    barberPhotoPreview: $('#barberPhotoPreview'),
    photoUploadHint: $('#photoUploadHint'),
    scheduleRows: $('#scheduleRows'),
    barberActive: $('#barberActive'),
    barberFormError: $('#barberFormError'),
    barberSave: $('#barberSave'),
    barberCancel: $('#barberCancel'),
    barbersList: $('#barbersList'),
    barberScheduleOverviewList: $('#barberScheduleOverviewList'),
    btnCopyBarberLink: $('#btnCopyBarberLink'),
    btnEditBarberSchedule: $('#btnEditBarberSchedule'),
    btnNewService: $('#btnNewService'),
    serviceBarberSelect: $('#serviceBarberSelect'),
    serviceCategoryFilters: $('#serviceCategoryFilters'),
    serviceCategory: $('#serviceCategory'),
    serviceFormScreen: $('#serviceFormScreen'),
    serviceForm: $('#serviceForm'),
    serviceFormTitle: $('#serviceFormTitle'),
    serviceBack: $('#serviceBack'),
    serviceName: $('#serviceName'),
    serviceDesc: $('#serviceDesc'),
    serviceDuration: $('#serviceDuration'),
    servicePrice: $('#servicePrice'),
    serviceActive: $('#serviceActive'),
    serviceFormError: $('#serviceFormError'),
    serviceSave: $('#serviceSave'),
    serviceCancel: $('#serviceCancel'),
    servicesList: $('#servicesList'),
    btnNewBlock: $('#btnNewBlock'),
    blockBarberSelect: $('#blockBarberSelect'),
    blockFormScreen: $('#blockFormScreen'),
    blockForm: $('#blockForm'),
    blockFormTitle: $('#blockFormTitle'),
    blockBack: $('#blockBack'),
    blockType: $('#blockType'),
    blockStartDate: $('#blockStartDate'),
    blockEndDate: $('#blockEndDate'),
    blockStartTime: $('#blockStartTime'),
    blockEndTime: $('#blockEndTime'),
    blockDateFields: $$('.block-date-field'),
    blockTimeFields: $$('.block-time-field'),
    blockFormNote: $('#blockFormNote'),
    blockFormError: $('#blockFormError'),
    blockSave: $('#blockSave'),
    blockCancel: $('#blockCancel'),
    blocksList: $('#blocksList')
  };

  let toastTimer = 0;
  let qrStream = null;
  let qrScanTimer = 0;
  let qrScanBusy = false;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function limaDateKey(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }

  function parseDateKey(key) {
    const [year, month, day] = String(key).split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }

  function addDaysKey(key, amount) {
    const date = parseDateKey(key);
    date.setDate(date.getDate() + amount);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function groupHeading(key) {
    const date = parseDateKey(key);
    const today = limaDateKey();
    const tomorrow = addDaysKey(today, 1);
    const label = `${WEEKDAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
    if (key === today) return `Hoy · ${label}`;
    if (key === tomorrow) return `Mañana · ${label}`;
    const currentYear = Number(today.slice(0, 4));
    return label.charAt(0).toUpperCase() + label.slice(1) + (date.getFullYear() !== currentYear ? ` de ${date.getFullYear()}` : '');
  }

  function time24(value) {
    return String(value || '').slice(0, 5);
  }

  function time12(value) {
    const [hours, minutes] = time24(value).split(':').map(Number);
    if (!Number.isFinite(hours)) return '';
    const suffix = hours >= 12 ? 'p. m.' : 'a. m.';
    return `${hours % 12 || 12}:${String(minutes || 0).padStart(2, '0')} ${suffix}`;
  }

  function money(value) {
    const amount = Number(value) || 0;
    const text = Number.isInteger(amount)
      ? amount.toLocaleString('es-PE')
      : amount.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `S/ ${text}`;
  }

  function barberName(id) {
    const barber = state.barbers.find((item) => item.id === id);
    return (barber && barber.name) || BARBER_NAMES[id] || id || 'Barbero';
  }

  function stopQrCamera() {
    window.clearInterval(qrScanTimer);
    qrScanTimer = 0;
    if (qrStream) {
      qrStream.getTracks().forEach((track) => track.stop());
      qrStream = null;
    }
    if (els.qrScanVideo) els.qrScanVideo.srcObject = null;
  }

  function setQrStatus(message, isError = false) {
    if (!els.qrScanStatus) return;
    els.qrScanStatus.textContent = message;
    els.qrScanStatus.classList.toggle('is-error', Boolean(isError));
  }

  function showQrResult(html) {
    if (!els.qrScanResult) return;
    els.qrScanResult.innerHTML = html;
    els.qrScanResult.hidden = false;
    if (els.qrScanAgain) els.qrScanAgain.hidden = false;
    if (els.qrScanViewport) els.qrScanViewport.hidden = true;
    if (els.qrManualForm) els.qrManualForm.hidden = true;
  }

  function resetQrScannerUI() {
    if (els.qrScanResult) { els.qrScanResult.hidden = true; els.qrScanResult.innerHTML = ''; els.qrScanResult.classList.remove('is-reward'); }
    if (els.qrScanAgain) els.qrScanAgain.hidden = true;
    if (els.qrScanViewport) els.qrScanViewport.hidden = false;
    if (els.qrManualForm) els.qrManualForm.hidden = false;
    if (els.qrManualInput) els.qrManualInput.value = '';
    setQrStatus('Apunta la cámara al QR de la tarjeta del cliente.');
  }

  async function processQrToken(rawValue) {
    const token = String(rawValue || '').trim().toUpperCase();
    if (!token || qrScanBusy) return;
    qrScanBusy = true;
    stopQrCamera();
    if (els.qrManualBtn) els.qrManualBtn.disabled = true;
    setQrStatus('Validando corte…');
    try {
      let response = await adminRequest('/rest/v1/rpc/scan_card_mark_attended', {
        method: 'POST',
        body: { p_token: token }
      });

      // Fallback si la BD aún no tiene scan_card_mark_attended: busca cita local por código BF-.
      if (!response.ok && (response.status === 404 || /PGRST202|Could not find the function/i.test(String((response.data && response.data.message) || '')))) {
        const codeMatch = token.match(/^(BF-[A-Z0-9]{6})$/);
        const target = state.bookings.find((b) => {
          if (b.status !== 'confirmed') return false;
          if (state.role === 'barber' && b.barber_id !== state.barberId) return false;
          if (codeMatch) return b.code === codeMatch[1];
          return false;
        });
        if (!target) {
          setQrStatus('No se encontró una cita confirmada para este QR.', true);
          startQrCamera();
          return;
        }
        response = await adminRequest('/rest/v1/rpc/mark_booking_attended', {
          method: 'POST',
          body: { p_booking_id: target.id }
        });
        if (response.ok) {
          response.data = Object.assign({}, response.data, {
            service_name: target.service_name,
            customer_name: target.customer_name || '',
            customer_dni: target.customer_dni,
            code: target.code
          });
        }
      }

      if (!response.ok) {
        const detail = [response.data && response.data.message, response.data && response.data.details, response.data && response.data.hint]
          .filter(Boolean).join(' ');
        if (/SOLO_BARBERO/i.test(detail)) setQrStatus('Solo el barbero asignado puede validar cortes con QR.', true);
        else if (/QR_NO_VALIDO/i.test(detail)) setQrStatus('QR no válido. Pide al cliente mostrar el QR de su tarjeta.', true);
        else if (/SIN_CITA_CONFIRMADA/i.test(detail)) setQrStatus('Este cliente no tiene una cita confirmada asignada.', true);
        else if (/CITA_YA_ATENDIDA/i.test(detail)) setQrStatus('Esa cita ya estaba marcada como atendida.', true);
        else if (/SIN_PERMISO/i.test(detail)) setQrStatus('No tienes permiso para validar esta cita.', true);
        else setQrStatus('No se pudo validar el QR. Intenta de nuevo.', true);
        return;
      }

      const data = response.data || {};
      const localBooking = state.bookings.find((b) => b.id === data.id || b.code === data.code);
      if (localBooking) {
        localBooking.status = 'attended';
        localBooking.attended_at = data.attended_at || new Date().toISOString();
      } else {
        await fetchBookings().catch(() => {});
      }
      await fetchLoyalty();
      render();
      const loy = data.loyalty || state.loyalty[data.customer_dni] || null;
      const ref = data.referral || state.referrals[data.customer_dni] || null;
      const attended = loy ? Number(loy.attended_count) || 0 : 0;
      const rewards = loy ? Number(loy.available_rewards) || 0 : 0;
      const prog = rewards > 0 ? 9 : (attended % 9);

      const refQual = ref ? Number(ref.qualified_count) || 0 : 0;
      const refRewards = ref ? Number(ref.available_rewards) || 0 : 0;
      const refProg = refRewards > 0 ? 3 : (refQual % 3);

      const isFreeCut = Boolean((localBooking && localBooking.is_reward) || data.is_reward);
      const isFreeShave = Boolean((localBooking && localBooking.is_referral_reward) || data.is_referral_reward);
      const alerts = [];
      if (isFreeCut) {
        alerts.push('<div class="qr-alert qr-alert--free">NO COBRAR · 10º corte gratis canjeado</div>');
      } else if (isFreeShave) {
        alerts.push('<div class="qr-alert qr-alert--free">NO COBRAR · Afeitada gratis canjeada</div>');
      }
      if (rewards > 0) {
        alerts.push(`<div class="qr-alert qr-alert--reward">★ 10º corte gratis disponible${rewards > 1 ? ` (×${rewards})` : ''}</div>`);
      }
      if (refRewards > 0) {
        alerts.push(`<div class="qr-alert qr-alert--reward">★ Afeitada gratis disponible${refRewards > 1 ? ` (×${refRewards})` : ''}</div>`);
      }

      const cutText = loy ? (rewards > 0 ? '9/9 ✓' : `${prog}/9`) : '—';
      const refText = ref ? (refRewards > 0 ? '3/3 ✓' : `${refProg}/3`) : '0/3';

      if (els.qrScanResult) {
        els.qrScanResult.classList.toggle('is-reward', alerts.length > 0);
      }
      showQrResult(`
        <strong>✓ Corte realizado</strong>
        <span>${escapeHtml(data.customer_name || 'Cliente')}${data.service_name ? ` · ${escapeHtml(data.service_name)}` : ''}</span>
        <span class="qr-result-code">Código ${escapeHtml(data.code || '—')}</span>
        ${alerts.join('')}
        <div class="qr-metrics">
          <div class="qr-metric${rewards > 0 ? ' is-done' : ''}"><small>Cortes</small><strong>${cutText}</strong></div>
          <div class="qr-metric${refRewards > 0 ? ' is-done' : ''}"><small>Amigos</small><strong>${refText}</strong></div>
        </div>
      `);
      setQrStatus(alerts.length > 0 ? '¡Atención! Este cliente tiene un premio.' : 'Corte validado correctamente.');
      showToast(alerts.length > 0 ? 'Corte validado · ¡Premio disponible!' : 'Corte validado con QR.');
    } catch (error) {
      setQrStatus('Error de conexión al validar el QR.', true);
    } finally {
      qrScanBusy = false;
      if (els.qrManualBtn) els.qrManualBtn.disabled = false;
    }
  }

  function scanQrFrame() {
    if (qrScanBusy || !els.qrScanVideo || !els.qrScanCanvas || !qrStream) return;
    if (els.qrScanVideo.readyState < 2) return;
    if (typeof jsQR !== 'function') return;
    const width = els.qrScanVideo.videoWidth;
    const height = els.qrScanVideo.videoHeight;
    if (!width || !height) return;
    els.qrScanCanvas.width = width;
    els.qrScanCanvas.height = height;
    const ctx = els.qrScanCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(els.qrScanVideo, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const decoded = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
    if (decoded && decoded.data) {
      processQrToken(decoded.data);
    }
  }

  async function startQrCamera() {
    stopQrCamera();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setQrStatus('Cámara no disponible aquí. Ingresa el código o DNI abajo.', true);
      return;
    }
    try {
      qrStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      if (els.qrScanVideo) {
        els.qrScanVideo.srcObject = qrStream;
        await els.qrScanVideo.play().catch(() => {});
      }
      setQrStatus('Apunta la cámara al QR de la tarjeta del cliente.');
      qrScanTimer = window.setInterval(scanQrFrame, 180);
    } catch (error) {
      setQrStatus('No se pudo abrir la cámara. Da permiso o usa el campo manual abajo.', true);
    }
  }

  function openQrScanner() {
    if (state.role !== 'barber' || !els.qrScannerDialog) return;
    resetQrScannerUI();
    if (!els.qrScannerDialog.open) {
      if (typeof els.qrScannerDialog.showModal === 'function') els.qrScannerDialog.showModal();
      else els.qrScannerDialog.setAttribute('open', '');
    }
    startQrCamera();
  }

  function closeQrScanner() {
    stopQrCamera();
    if (!els.qrScannerDialog || !els.qrScannerDialog.open) return;
    if (typeof els.qrScannerDialog.close === 'function') els.qrScannerDialog.close();
    else els.qrScannerDialog.removeAttribute('open');
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { els.toast.hidden = true; }, 2800);
  }

  function showLoginError(message) {
    els.loginError.textContent = message;
    els.loginError.hidden = false;
  }

  function hideLoginError() {
    els.loginError.hidden = true;
    els.loginError.textContent = '';
  }

  /* ---------- Sesión ---------- */
  function loadSession() {
    try {
      let raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) {
        raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          window.localStorage.setItem(SESSION_KEY, raw);
          window.sessionStorage.removeItem(SESSION_KEY);
        }
      }
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function saveSession(session) {
    try { window.localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (error) { /* sin persistencia */ }
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* sin persistencia */ }
  }

  function clearSession() {
    try { window.localStorage.removeItem(SESSION_KEY); } catch (error) { /* sin persistencia */ }
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* sin persistencia */ }
  }

  function isSafeMediaUrl(url) {
    const value = String(url || '').trim();
    if (!value) return false;
    if (/^assets\/[a-z0-9/_.-]+$/i.test(value)) return true;
    try {
      const parsed = new URL(value, window.location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (error) {
      return false;
    }
  }

  function loadRememberedCredentials() {
    try {
      const raw = window.localStorage.getItem(REMEMBER_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (!saved || typeof saved.identifier !== 'string' || !saved.identifier.trim()) return null;
      if ('password' in saved) {
        // Elimina contraseñas antiguas guardadas en texto plano.
        window.localStorage.setItem(REMEMBER_KEY, JSON.stringify({ identifier: saved.identifier }));
      }
      return { identifier: saved.identifier };
    } catch (error) {
      return null;
    }
  }

  function saveRememberedCredentials(identifier) {
    try {
      window.localStorage.setItem(REMEMBER_KEY, JSON.stringify({ identifier: String(identifier || '').trim() }));
    } catch (error) { /* sin persistencia */ }
  }

  function clearRememberedCredentials() {
    try { window.localStorage.removeItem(REMEMBER_KEY); } catch (error) { /* sin persistencia */ }
  }

  function setPasswordVisibility(visible) {
    if (!els.loginPassword) return;
    els.loginPassword.type = visible ? 'text' : 'password';
    if (els.togglePassword) {
      els.togglePassword.setAttribute('aria-pressed', String(Boolean(visible)));
      els.togglePassword.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
    }
    if (els.togglePasswordIcon) {
      els.togglePasswordIcon.setAttribute('href', visible ? '#i-eye-off' : '#i-eye');
    }
  }

  function restoreRememberedCredentials() {
    const saved = loadRememberedCredentials();
    if (els.rememberCredentials) els.rememberCredentials.checked = Boolean(saved);
    if (saved) {
      els.loginEmail.value = saved.identifier;
    }
    els.loginPassword.value = '';
    setPasswordVisibility(false);
  }

  function showBootError() {
    if (!els.bootText) return;
    if (els.bootSpinner) els.bootSpinner.hidden = true;
    els.bootText.textContent = 'No se pudo cargar el panel. Revisa tu conexión.';
    if (els.bootRetry) els.bootRetry.hidden = false;
  }

  async function apiRequest(path, { method = 'GET', body, token, headers = {} } = {}) {
    const response = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token || SUPABASE_KEY}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (error) { data = text; }
    return { ok: response.ok, status: response.status, data };
  }

  async function refreshSession(base = state.session) {
    if (!base || !base.refresh_token) return null;
    const response = await apiRequest('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: base.refresh_token }
    });
    if (!response.ok || !response.data || !response.data.access_token) return null;
    const updated = Object.assign({}, base, {
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token || base.refresh_token
    });
    state.session = updated;
    saveSession(updated);
    return updated;
  }

  async function resolveIdentifierEmail(identifier) {
    const value = String(identifier || '').trim();
    if (!value) throw new Error('Credenciales inválidas');
    if (value.includes('@')) return value.toLowerCase();
    const response = await apiRequest('/rest/v1/rpc/resolve_login_email', {
      method: 'POST',
      body: { p_identifier: value }
    });
    if (!response.ok || typeof response.data !== 'string' || !response.data) {
      throw new Error('Credenciales inválidas');
    }
    return response.data.toLowerCase();
  }

  async function login(identifier, password) {
    const email = await resolveIdentifierEmail(identifier);
    const response = await apiRequest('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email, password }
    });
    if (!response.ok || !response.data || !response.data.access_token) {
      throw new Error('Credenciales inválidas');
    }
    const session = {
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token,
      email: (response.data.user && response.data.user.email) || email
    };
    saveSession(session);
    return session;
  }

  /* ---------- Datos ---------- */
  async function fetchDashboardContext() {
    const response = await adminRequest('/rest/v1/rpc/get_dashboard_context', { method: 'POST', body: {} });
    if (response.status === 401) throw Object.assign(new Error('Sesión expirada'), { unauthorized: true });
    if (!response.ok) throw new Error('No se pudo verificar la sesión');
    if (!response.data || !response.data.role) {
      throw Object.assign(new Error('SIN_ACCESO'), { forbidden: true });
    }
    return response.data;
  }

  async function fetchBookings() {
    const filter = state.role === 'barber' && state.barberId ? `&barber_id=eq.${encodeURIComponent(state.barberId)}` : '';
    const path = `/rest/v1/bookings?select=*${filter}&order=booking_date.desc,start_time.desc`;
    const response = await adminRequest(path);
    if (!response.ok || !Array.isArray(response.data)) throw new Error('No se pudieron cargar las citas');
    state.bookings = response.data;
  }

  async function fetchLoyalty() {
    const [loyaltyRes, referralRes] = await Promise.all([
      adminRequest('/rest/v1/rpc/get_loyalty_overview', { method: 'POST', body: {} }).catch(() => null),
      adminRequest('/rest/v1/rpc/get_referral_overview', { method: 'POST', body: {} }).catch(() => null)
    ]);
    if (loyaltyRes && loyaltyRes.ok && Array.isArray(loyaltyRes.data)) {
      const map = {};
      loyaltyRes.data.forEach((row) => { map[row.customer_dni] = row; });
      state.loyalty = map;
    } else {
      state.loyalty = {};
    }
    if (referralRes && referralRes.ok && Array.isArray(referralRes.data)) {
      const rmap = {};
      referralRes.data.forEach((row) => { rmap[row.customer_dni] = row; });
      state.referrals = rmap;
    } else {
      state.referrals = {};
    }
  }

  async function adminRequest(path, { method = 'GET', body, headers = {} } = {}) {
    let response = await apiRequest(path, { method, body, headers, token: state.session.access_token });
    if (response.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) response = await apiRequest(path, { method, body, headers, token: state.session.access_token });
      else throw Object.assign(new Error('Sesión expirada'), { unauthorized: true });
    }
    return response;
  }

  async function fetchCatalog() {
    if (state.role === 'barber') {
      const id = encodeURIComponent(state.barberId || '');
      const [barberResponse, blocksResponse] = await Promise.all([
        adminRequest(`/rest/v1/barbers?select=*&id=eq.${id}`),
        adminRequest(`/rest/v1/barber_blocks?select=*&barber_id=eq.${id}&order=start_date.asc,created_at.asc`)
      ]);
      if (!barberResponse.ok || !blocksResponse.ok) throw new Error('No se pudo cargar tu información');
      state.barbers = Array.isArray(barberResponse.data) ? barberResponse.data : [];
      state.services = [];
      state.blocks = Array.isArray(blocksResponse.data) ? blocksResponse.data : [];
      state.selectedServiceBarber = state.barberId;
      state.selectedBlockBarber = state.barberId;
      return;
    }
    const [barbersResponse, servicesResponse, blocksResponse, categoriesResponse] = await Promise.all([
      adminRequest('/rest/v1/barbers?select=*&order=sort_order.asc,created_at.asc'),
      adminRequest('/rest/v1/services?select=*&order=sort_order.asc'),
      adminRequest('/rest/v1/barber_blocks?select=*&order=start_date.asc,created_at.asc'),
      adminRequest('/rest/v1/service_categories?select=id,name,sort_order&order=sort_order.asc')
    ]);
    if (!barbersResponse.ok || !servicesResponse.ok || !blocksResponse.ok) throw new Error('No se pudo cargar el catálogo');
    state.barbers = Array.isArray(barbersResponse.data) ? barbersResponse.data : [];
    state.services = Array.isArray(servicesResponse.data) ? servicesResponse.data : [];
    state.blocks = Array.isArray(blocksResponse.data) ? blocksResponse.data : [];
    state.categories = categoriesResponse.ok && Array.isArray(categoriesResponse.data) && categoriesResponse.data.length
      ? categoriesResponse.data.slice().sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
      : FALLBACK_CATEGORIES.slice();
    if (!state.selectedServiceBarber || !state.barbers.some((b) => b.id === state.selectedServiceBarber)) {
      state.selectedServiceBarber = state.barbers.length ? state.barbers[0].id : null;
    }
    if (!state.selectedBlockBarber || !state.barbers.some((b) => b.id === state.selectedBlockBarber)) {
      state.selectedBlockBarber = state.barbers.length ? state.barbers[0].id : null;
    }
  }

  async function loadAll(showLoading = true) {
    if (showLoading) els.loadingState.hidden = false;
    state.confirmAttendId = null;
    state.confirmRewardId = null;
    try {
      await Promise.all([fetchBookings(), fetchCatalog(), fetchLoyalty()]);
      render();
      renderBarbers();
      populateServiceBarberSelect();
      renderServicesAdmin();
      populateBlockBarberSelect();
      renderBlocks();
    } catch (error) {
      if (error.unauthorized) {
        logout();
        showLoginError('Tu sesión expiró. Ingresa nuevamente.');
      } else {
        showToast('No se pudieron cargar los datos. Intenta actualizar.');
      }
    } finally {
      els.loadingState.hidden = true;
    }
  }

  async function toggleBooking(id) {
    if (state.role !== 'admin' || state.busyId) return;
    const booking = state.bookings.find((item) => item.id === id);
    if (!booking) return;
    const nextStatus = booking.status === 'confirmed' ? 'cancelled' : 'confirmed';
    const hadReward = Boolean(booking.is_reward || booking.is_referral_reward);
    state.busyId = id;
    render();
    try {
      const response = await adminRequest(`/rest/v1/bookings?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: { status: nextStatus }
      });
      if (!response.ok) {
        const detail = response.data && (response.data.message || response.data.details || response.data.hint) || '';
        if (/exclusion|overlap|bookings_no_overlap|conflict/i.test(detail) || response.status === 409) {
          showToast('No se pudo reactivar: ese horario ya está ocupado por otra cita.');
        } else {
          showToast('No se pudo actualizar la cita. Intenta nuevamente.');
        }
        return;
      }
      applyStatus(id, nextStatus, response.data);
      if (hadReward || nextStatus === 'cancelled') {
        await fetchLoyalty();
      }
    } catch (error) {
      if (error && error.unauthorized) {
        logout();
        showLoginError('Tu sesión expiró. Ingresa nuevamente.');
      } else {
        showToast('No se pudo actualizar la cita. Revisa tu conexión.');
      }
    } finally {
      state.busyId = null;
      if (state.session) render();
    }
  }

  function applyStatus(id, nextStatus, responseData) {
    const updated = Array.isArray(responseData) ? responseData[0] : null;
    const booking = state.bookings.find((item) => item.id === id);
    const refundedLoyalty = Boolean(booking && booking.is_reward && updated && !updated.is_reward && nextStatus === 'cancelled');
    const refundedReferral = Boolean(booking && booking.is_referral_reward && updated && !updated.is_referral_reward && nextStatus === 'cancelled');
    if (booking) {
      booking.status = (updated && updated.status) || nextStatus;
      if (updated) {
        if (updated.price !== undefined) booking.price = updated.price;
        if (updated.is_reward !== undefined) booking.is_reward = Boolean(updated.is_reward);
        if (updated.is_referral_reward !== undefined) booking.is_referral_reward = Boolean(updated.is_referral_reward);
        if (updated.updated_at !== undefined) booking.updated_at = updated.updated_at;
        if (updated.attended_at !== undefined) booking.attended_at = updated.attended_at;
      }
    }
    if (refundedLoyalty) {
      showToast('Cita cancelada. El horario quedó libre y el corte gratis se devolvió al cliente.');
    } else if (refundedReferral) {
      showToast('Cita cancelada. El horario quedó libre y la afeitada gratis se devolvió al cliente.');
    } else {
      showToast(nextStatus === 'cancelled' ? 'Cita cancelada. El horario quedó libre.' : 'Cita reactivada correctamente.');
    }
  }

  async function markBookingAttended(id) {
    if (state.busyId) return;
    const booking = state.bookings.find((item) => item.id === id);
    if (!booking || booking.status !== 'confirmed') return;
    state.busyId = id;
    render();
    try {
      const response = await adminRequest('/rest/v1/rpc/mark_booking_attended', {
        method: 'POST',
        body: { p_booking_id: id }
      });
      if (!response.ok) {
        const detail = [response.data && response.data.message, response.data && response.data.details, response.data && response.data.hint]
          .filter(Boolean).join(' ');
        if (/SIN_PERMISO/i.test(detail)) showToast('No tienes permiso para marcar esta cita.');
        else if (/CITA_YA_ATENDIDA/i.test(detail)) showToast('La cita ya estaba marcada como atendida.');
        else if (/CITA_NO_ACTIVA/i.test(detail)) showToast('Solo las citas confirmadas pueden marcarse como atendidas.');
        else showToast('No se pudo marcar la cita. Intenta nuevamente.');
        return;
      }
      booking.status = 'attended';
      booking.attended_at = (response.data && response.data.attended_at) || new Date().toISOString();
      state.confirmAttendId = null;
      state.confirmRewardId = null;
      await fetchLoyalty();
      const summary = state.loyalty[booking.customer_dni];
      if (summary && Number(summary.available_rewards) > 0) {
        showToast(`Cita marcada como atendida. ¡Corte gratis disponible (${summary.attended_count} citas)!`);
      } else if (summary) {
        showToast(`Cita marcada como atendida. Fidelidad: ${summary.progress}/9.`);
      } else {
        showToast('Cita marcada como atendida.');
      }
    } catch (error) {
      showToast('No se pudo marcar la cita. Revisa tu conexión.');
    } finally {
      state.busyId = null;
      render();
    }
  }

  async function redeemLoyaltyReward(id) {
    if (state.busyId) return;
    const booking = state.bookings.find((item) => item.id === id);
    if (!booking || booking.status !== 'confirmed') return;
    state.busyId = id;
    render();
    try {
      const response = await adminRequest('/rest/v1/rpc/redeem_loyalty_reward', {
        method: 'POST',
        body: { p_booking_id: id }
      });
      if (!response.ok) {
        const detail = [response.data && response.data.message, response.data && response.data.details, response.data && response.data.hint]
          .filter(Boolean).join(' ');
        if (/SIN_RECOMPENSA/i.test(detail)) showToast('El cliente aún no tiene un corte gratis disponible.');
        else if (/RECOMPENSA_YA_APLICADA/i.test(detail)) showToast('Esta cita ya tiene aplicado el corte gratis.');
        else if (/CITA_NO_ACTIVA/i.test(detail)) showToast('Solo las citas confirmadas pueden recibir el corte gratis.');
        else showToast('No se pudo aplicar el corte gratis.');
        return;
      }
      booking.price = 0;
      booking.is_reward = true;
      state.confirmRewardId = null;
      await fetchLoyalty();
      showToast('Corte gratis aplicado. Precio de la cita: S/ 0.');
    } catch (error) {
      showToast('No se pudo aplicar el corte gratis. Revisa tu conexión.');
    } finally {
      state.busyId = null;
      render();
    }
  }

  async function redeemReferralReward(id) {
    if (state.busyId) return;
    const booking = state.bookings.find((item) => item.id === id);
    if (!booking || booking.status !== 'confirmed') return;
    state.busyId = id;
    render();
    try {
      const response = await adminRequest('/rest/v1/rpc/redeem_referral_reward', {
        method: 'POST',
        body: { p_booking_id: id }
      });
      if (!response.ok) {
        const detail = [response.data && response.data.message, response.data && response.data.details, response.data && response.data.hint]
          .filter(Boolean).join(' ');
        if (/SIN_RECOMPENSA_REFERIDO/i.test(detail)) showToast('El cliente aún no tiene una afeitada gratis disponible.');
        else if (/RECOMPENSA_REFERIDO_NO_APLICA/i.test(detail)) showToast('La afeitada gratis solo aplica a servicios de Barba y cejas.');
        else if (/RECOMPENSA_YA_APLICADA/i.test(detail)) showToast('Esta cita ya tiene una recompensa aplicada.');
        else if (/CITA_NO_ACTIVA/i.test(detail)) showToast('Solo las citas confirmadas pueden recibir la afeitada gratis.');
        else showToast('No se pudo aplicar la afeitada gratis.');
        return;
      }
      booking.price = 0;
      booking.is_referral_reward = true;
      state.confirmReferralRewardId = null;
      await fetchLoyalty();
      showToast('Afeitada gratis aplicada. Precio de la cita: S/ 0.');
    } catch (error) {
      showToast('No se pudo aplicar la afeitada gratis. Revisa tu conexión.');
    } finally {
      state.busyId = null;
      render();
    }
  }

  async function updateClientPhone(bookingId) {
    if (state.role !== 'admin' || state.busyId) return;
    const booking = state.bookings.find((item) => item.id === bookingId);
    if (!booking) return;
    const input = els.agendaList.querySelector(`[data-phone-input="${CSS.escape(bookingId)}"]`);
    const digits = String((input && input.value) || '').replace(/\D/g, '');
    if (!/^9[0-9]{8}$/.test(digits)) {
      showToast('El celular debe tener 9 dígitos y empezar con 9.');
      if (input) input.focus();
      return;
    }
    state.busyId = bookingId;
    render();
    try {
      const response = await adminRequest('/rest/v1/rpc/admin_update_client_phone', {
        method: 'POST',
        body: { p_dni: booking.customer_dni, p_phone: digits }
      });
      if (!response.ok) {
        const detail = [response.data && response.data.message, response.data && response.data.details, response.data && response.data.hint]
          .filter(Boolean).join(' ');
        if (/SIN_PERMISO/i.test(detail)) showToast('Solo el administrador puede actualizar el celular.');
        else if (/TELEFONO_INVALIDO/i.test(detail)) showToast('El celular debe tener 9 dígitos y empezar con 9.');
        else showToast('No se pudo actualizar el celular. Intenta nuevamente.');
        return;
      }
      state.bookings.forEach((item) => {
        if (item.customer_dni === booking.customer_dni) item.customer_phone = digits;
      });
      state.editPhoneBookingId = null;
      showToast(`Celular actualizado para DNI ${booking.customer_dni}.`);
    } catch (error) {
      if (error && error.unauthorized) {
        logout();
        showLoginError('Tu sesión expiró. Ingresa nuevamente.');
      } else {
        showToast('No se pudo actualizar el celular. Revisa tu conexión.');
      }
    } finally {
      state.busyId = null;
      if (state.session) render();
    }
  }

  /* ---------- Render y paginación ---------- */
  function renderPager(container, total, page, pageSize, unitLabel) {
    if (!container) return 1;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
    if (!total) {
      container.innerHTML = '';
      container.hidden = true;
      return current;
    }
    container.hidden = false;
    const start = (current - 1) * pageSize + 1;
    const end = Math.min(total, current * pageSize);
    const from = Math.max(1, Math.min(current - 2, totalPages - 4));
    const to = Math.min(totalPages, from + 4);
    const buttons = [];
    if (from > 1) {
      buttons.push('<button type="button" class="pager__btn" data-page="1" aria-label="Página 1">1</button>');
      if (from > 2) buttons.push('<span class="pager__dots" aria-hidden="true">…</span>');
    }
    for (let p = from; p <= to; p += 1) {
      const currentAttr = p === current ? 'aria-current="page"' : `aria-label="Página ${p}"`;
      buttons.push(`<button type="button" class="pager__btn${p === current ? ' is-current' : ''}" data-page="${p}" ${currentAttr}>${p}</button>`);
    }
    if (to < totalPages) {
      if (to < totalPages - 1) buttons.push('<span class="pager__dots" aria-hidden="true">…</span>');
      buttons.push(`<button type="button" class="pager__btn" data-page="${totalPages}" aria-label="Página ${totalPages}">${totalPages}</button>`);
    }
    container.innerHTML = `
      <span class="pager__info">Mostrando ${start}–${end} de ${total} ${unitLabel}</span>
      <div class="pager__controls">
        <button type="button" class="pager__btn" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
        ${buttons.join('')}
        <button type="button" class="pager__btn" data-page="${current + 1}" ${current >= totalPages ? 'disabled' : ''} aria-label="Página siguiente">›</button>
      </div>
    `;
    return current;
  }

  function getFilteredBookings() {
    const today = limaDateKey();
    const term = state.search.trim().toLowerCase();
    let list = state.bookings.slice();

    if (state.filter === 'upcoming') list = list.filter((b) => b.status === 'confirmed' && b.booking_date >= today);
    else if (state.filter === 'today') list = list.filter((b) => b.booking_date === today);
    else if (state.filter === 'attended') list = list.filter((b) => b.status === 'attended');
    else if (state.filter === 'cancelled') list = list.filter((b) => b.status === 'cancelled');

    if (term) {
      list = list.filter((b) => [
        b.code, b.customer_name, b.customer_phone, b.customer_dni, b.service_name, barberName(b.barber_id)
      ].some((value) => String(value || '').toLowerCase().includes(term)));
    }

    const direction = (state.filter === 'all' || state.filter === 'cancelled' || state.filter === 'attended') ? -1 : 1;
    list.sort((a, b) => {
      const dateA = `${a.booking_date} ${String(a.start_time).slice(0, 5)}`;
      const dateB = `${b.booking_date} ${String(b.start_time).slice(0, 5)}`;
      return dateA < dateB ? -direction : dateA > dateB ? direction : 0;
    });
    return list;
  }

  function renderStats() {
    const today = limaDateKey();
    const active = state.bookings.filter((b) => b.status === 'confirmed' && b.booking_date >= today);
    const activeToday = active.filter((b) => b.booking_date === today);
    const activeUpcoming = active.filter((b) => b.booking_date > today);

    const attended = state.bookings.filter((b) => b.status === 'attended');
    const attendedToday = attended.filter((b) => {
      if (b.attended_at) {
        const dt = new Date(b.attended_at);
        if (!Number.isNaN(dt.getTime())) return limaDateKey(dt) === today;
      }
      return b.booking_date === today;
    });

    const pendingTotal = active.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
    const pendingToday = activeToday.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
    const earnedTotal = attended.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
    const earnedToday = attendedToday.reduce((sum, b) => sum + (Number(b.price) || 0), 0);

    els.statActive.textContent = String(active.length);
    if (els.statActiveSub) els.statActiveSub.textContent = `Hoy ${activeToday.length} · Próx. ${activeUpcoming.length}`;
    if (els.statAttended) els.statAttended.textContent = String(attended.length);
    if (els.statAttendedSub) els.statAttendedSub.textContent = `Hoy ${attendedToday.length}`;
    if (els.statRevenueToday) els.statRevenueToday.textContent = money(earnedToday);
    if (els.statRevenueTodaySub) {
      els.statRevenueTodaySub.textContent = pendingToday > 0 ? `Pend. ${money(pendingToday)}` : 'Sin pend. hoy';
    }
    els.statRevenue.textContent = money(earnedTotal);
    if (els.statRevenueSub) els.statRevenueSub.textContent = `Por cobrar ${money(pendingTotal)}`;
  }

  function buildBookingWhatsAppUrl(booking) {
    const digits = String(booking.customer_phone || '').replace(/\D/g, '');
    if (!/^9\d{8}$/.test(digits)) return '';
    const who = booking.customer_name ? ` ${booking.customer_name.split(/\s+/)[0]}` : '';
    const lines = [
      `Hola${who}, te recordamos tu cita en The Beta Flow.`,
      `Servicio: ${booking.service_name} · ${barberName(booking.barber_id)}`,
      `Fecha: ${groupHeading(booking.booking_date)} · ${time24(booking.start_time)}`,
      `Código: ${booking.code}`,
      '¡Te esperamos!'
    ];
    return `https://wa.me/51${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function buildBarberBookingUrl(barberId) {
    const id = String(barberId || '').trim();
    return id ? `${SITE_URL}/?barber=${encodeURIComponent(id)}` : `${SITE_URL}/`;
  }

  async function copyAgendaText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* fallback */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-9999px';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (error) {
      return false;
    }
  }

  let liveRefreshTimer = null;
  let liveRefreshBusy = false;

  function canRunLiveRefresh() {
    if (!state.session || document.visibilityState !== 'visible') return false;
    if (state.busyId || state.editPhoneBookingId || state.confirmAttendId || state.confirmRewardId || state.confirmReferralRewardId) return false;
    if (els.qrScannerDialog && els.qrScannerDialog.open) return false;
    if (document.querySelector('.form-view:not([hidden])')) return false;
    return true;
  }

  async function runAgendaLiveRefresh() {
    if (liveRefreshBusy || !canRunLiveRefresh()) return;
    liveRefreshBusy = true;
    const prevConfirmed = new Set(state.bookings.filter((b) => b.status === 'confirmed').map((b) => b.id));
    try {
      await fetchBookings();
      await fetchLoyalty();
      if (!state.session) return;
      const newCount = state.bookings.filter((b) => b.status === 'confirmed' && !prevConfirmed.has(b.id)).length;
      render();
      if (newCount > 0) {
        showToast(newCount === 1 ? 'Nueva cita recibida.' : `${newCount} nuevas citas recibidas.`);
      }
    } catch (error) {
      if (error && error.unauthorized) {
        stopAgendaLiveRefresh();
        logout();
        showLoginError('Tu sesión expiró. Ingresa nuevamente.');
      }
    } finally {
      liveRefreshBusy = false;
    }
  }

  function startAgendaLiveRefresh() {
    stopAgendaLiveRefresh();
    if (!state.session) return;
    liveRefreshTimer = window.setInterval(runAgendaLiveRefresh, LIVE_REFRESH_MS);
  }

  function stopAgendaLiveRefresh() {
    if (liveRefreshTimer) {
      window.clearInterval(liveRefreshTimer);
      liveRefreshTimer = null;
    }
  }

  function renderCard(booking) {
    const cancelled = booking.status === 'cancelled';
    const attended = booking.status === 'attended';
    const busy = state.busyId === booking.id;
    const isAdmin = state.role === 'admin';
    const canAttend = booking.status === 'confirmed'
      && (isAdmin || (state.role === 'barber' && booking.barber_id === state.barberId));
    const confirming = canAttend && state.confirmAttendId === booking.id;
    const badgeClass = cancelled ? ' badge--cancelled' : attended ? ' badge--attended' : '';
    const badgeLabel = cancelled ? 'Cancelada' : attended ? 'Atendida' : 'Confirmada';
    const cardState = cancelled ? ' is-cancelled' : attended ? ' is-attended' : '';
    const id = escapeHtml(booking.id);
    const loyalty = state.loyalty[booking.customer_dni] || null;
    const availableRewards = loyalty ? Number(loyalty.available_rewards) || 0 : 0;
    const referral = state.referrals[booking.customer_dni] || null;
    const availableRefRewards = referral ? Number(referral.available_rewards) || 0 : 0;
    const anyRewardApplied = Boolean(booking.is_reward || booking.is_referral_reward);
    const hasReward = isAdmin && booking.status === 'confirmed' && !anyRewardApplied && availableRewards > 0;
    const hasRefReward = isAdmin && booking.status === 'confirmed' && !anyRewardApplied && availableRefRewards > 0;
    const confirmingReward = hasReward && state.confirmRewardId === booking.id;
    const confirmingRefReward = hasRefReward && state.confirmReferralRewardId === booking.id;
    const editingPhone = isAdmin && state.editPhoneBookingId === booking.id;
    const confirmingAny = confirming || confirmingReward || confirmingRefReward || editingPhone;
    let sideActions = '';
    if (booking.status === 'confirmed' && !confirmingAny) {
      if (canAttend) {
        sideActions += `<button type="button" class="agenda-btn agenda-btn--light booking-card__action" data-action="attend-ask" data-id="${id}" ${busy ? 'disabled' : ''}>Marcar atendida</button>`;
      }
      const waUrl = buildBookingWhatsAppUrl(booking);
      if (waUrl) {
        sideActions += `<a class="agenda-btn agenda-btn--outline booking-card__action booking-card__wa" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp a ${escapeHtml(booking.customer_name || 'cliente')}">WhatsApp</a>`;
      }
      if (hasReward) {
        sideActions += `<button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="reward-ask" data-id="${id}" ${busy ? 'disabled' : ''}>Corte gratis</button>`;
      }
      if (hasRefReward) {
        sideActions += `<button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="ref-reward-ask" data-id="${id}" ${busy ? 'disabled' : ''}>Afeitada gratis</button>`;
      }
      if (isAdmin) {
        sideActions += `<button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="phone-ask" data-id="${id}" ${busy ? 'disabled' : ''}>Editar cel.</button>`;
        sideActions += `<button type="button" class="agenda-btn agenda-btn--danger booking-card__action" data-action="toggle" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Guardando…' : 'Cancelar'}</button>`;
      }
    } else if (cancelled && isAdmin && !confirmingAny) {
      sideActions += `<button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="toggle" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Guardando…' : 'Reactivar'}</button>`;
    }
    const loyaltyMeta = loyalty
      ? `<span class="loyalty-line">Fidelidad ${Number(loyalty.progress) || 0}/9${availableRewards > 0 ? ` · ${availableRewards} corte${availableRewards === 1 ? '' : 's'} gratis` : ''}</span>`
      : '';
    const refMeta = referral && (Number(referral.qualified_count) > 0 || Number(referral.pending_count) > 0 || availableRefRewards > 0)
      ? `<span class="loyalty-line">Referidos ${Number(referral.progress) || 0}/3${Number(referral.pending_count) > 0 ? ` · ${Number(referral.pending_count)} pend.` : ''}${availableRefRewards > 0 ? ` · ${availableRefRewards} afeitada${availableRefRewards === 1 ? '' : 's'} gratis` : ''}</span>`
      : '';
    const rewardApplied = booking.is_reward
      ? '<span class="loyalty-reward">Corte gratis aplicado</span>'
      : booking.is_referral_reward
        ? '<span class="loyalty-reward">Afeitada gratis (referidos)</span>'
        : '';
    const refOriginMeta = booking.referral_code_used
      ? `<span class="loyalty-line">Referido por ${escapeHtml(booking.referral_code_used)}</span>`
      : '';
    const confirmRow = confirming ? `
      <div class="booking-card__confirm" role="group" aria-label="Confirmar cita como atendida">
        <span>¿Marcar esta cita como atendida?</span>
        <div class="booking-card__confirm-actions">
          <button type="button" class="agenda-btn agenda-btn--light booking-card__action" data-action="attend-confirm" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Guardando…' : 'Sí, marcar'}</button>
          <button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="attend-dismiss" data-id="${id}" ${busy ? 'disabled' : ''}>No</button>
        </div>
      </div>
    ` : confirmingReward ? `
      <div class="booking-card__confirm" role="group" aria-label="Confirmar corte gratis">
        <span>¿Aplicar corte gratis a esta cita?</span>
        <div class="booking-card__confirm-actions">
          <button type="button" class="agenda-btn agenda-btn--light booking-card__action" data-action="reward-confirm" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Aplicando…' : 'Sí, aplicar'}</button>
          <button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="reward-dismiss" data-id="${id}" ${busy ? 'disabled' : ''}>No</button>
        </div>
      </div>
    ` : confirmingRefReward ? `
      <div class="booking-card__confirm" role="group" aria-label="Confirmar afeitada gratis">
        <span>¿Aplicar afeitada gratis (3 amigos) a esta cita?</span>
        <div class="booking-card__confirm-actions">
          <button type="button" class="agenda-btn agenda-btn--light booking-card__action" data-action="ref-reward-confirm" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Aplicando…' : 'Sí, aplicar'}</button>
          <button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="ref-reward-dismiss" data-id="${id}" ${busy ? 'disabled' : ''}>No</button>
        </div>
      </div>
    ` : editingPhone ? `
      <div class="booking-card__confirm" role="group" aria-label="Actualizar celular del cliente">
        <label class="phone-edit-field" for="phone-edit-${id}">
          <span>Nuevo celular para DNI ${escapeHtml(booking.customer_dni)}</span>
          <input id="phone-edit-${id}" class="phone-edit-input" type="tel" inputmode="numeric" maxlength="9" data-phone-input="${id}" value="${escapeHtml(booking.customer_phone)}" placeholder="999888777" ${busy ? 'disabled' : ''}>
        </label>
        <div class="booking-card__confirm-actions">
          <button type="button" class="agenda-btn agenda-btn--light booking-card__action" data-action="phone-save" data-id="${id}" ${busy ? 'disabled' : ''}>${busy ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" class="agenda-btn agenda-btn--outline booking-card__action" data-action="phone-dismiss" data-id="${id}" ${busy ? 'disabled' : ''}>Cancelar</button>
        </div>
      </div>
    ` : '';
    return `
      <article class="booking-card${cardState}" data-id="${id}">
        <div class="booking-card__time">
          <strong>${escapeHtml(time24(booking.start_time))}</strong>
          <span>hasta ${escapeHtml(time24(booking.end_time))}</span>
        </div>
        <div class="booking-card__main">
          <h3 class="booking-card__service">${escapeHtml(booking.service_name)}</h3>
          <p class="booking-card__meta"><span class="booking-card__code">${escapeHtml(booking.code)}</span> · ${escapeHtml(barberName(booking.barber_id))} · ${escapeHtml(booking.duration_min)} min · ${escapeHtml(money(booking.price))}</p>
        </div>
        <div class="booking-card__client">
          <strong class="booking-card__name">${escapeHtml(booking.customer_name || 'Sin nombre')}</strong>
          <strong>Cel. ${escapeHtml(booking.customer_phone)}</strong>
          <span>DNI ${escapeHtml(booking.customer_dni)}</span>
          ${loyaltyMeta}
          ${refMeta}
          ${refOriginMeta}
          ${rewardApplied}
        </div>
        <div class="booking-card__side">
          <span class="badge${badgeClass}">${badgeLabel}</span>
          ${sideActions ? `<div class="booking-card__side-actions">${sideActions}</div>` : ''}
        </div>
        ${confirmRow}
      </article>
    `;
  }

  function render() {
    renderStats();
    const list = getFilteredBookings();
    const pageSize = state.pageSize.bookings;
    state.pages.bookings = renderPager(els.bookingsPager, list.length, state.pages.bookings, pageSize, list.length === 1 ? 'cita' : 'citas');
    const pageItems = list.slice((state.pages.bookings - 1) * pageSize, state.pages.bookings * pageSize);
    const groups = [];
    const groupMap = new Map();
    pageItems.forEach((booking) => {
      if (!groupMap.has(booking.booking_date)) {
        const group = { date: booking.booking_date, items: [] };
        groupMap.set(booking.booking_date, group);
        groups.push(group);
      }
      groupMap.get(booking.booking_date).items.push(booking);
    });

    els.agendaList.innerHTML = groups.map((group) => `
      <section class="agenda-group">
        <header class="agenda-group__head">
          <h2>${escapeHtml(groupHeading(group.date))}</h2>
          <span>${group.items.length} ${group.items.length === 1 ? 'cita' : 'citas'}</span>
        </header>
        ${group.items.map(renderCard).join('')}
      </section>
    `).join('');

    if (!list.length) {
      els.emptyState.hidden = false;
      if (state.search.trim()) {
        els.emptyTitle.textContent = 'Sin resultados';
        els.emptyText.textContent = 'Prueba con otro nombre, código o DNI.';
      } else if (state.filter === 'attended') {
        els.emptyTitle.textContent = 'Sin citas atendidas';
        els.emptyText.textContent = 'Aquí verás las citas marcadas como atendidas.';
      } else if (state.filter === 'cancelled') {
        els.emptyTitle.textContent = 'Sin citas canceladas';
        els.emptyText.textContent = 'Aquí verás las citas canceladas.';
      } else if (state.filter === 'today') {
        els.emptyTitle.textContent = 'Sin citas para hoy';
        els.emptyText.textContent = 'Las reservas de hoy aparecerán aquí.';
      } else {
        els.emptyTitle.textContent = 'Sin citas por ahora';
        els.emptyText.textContent = 'Las reservas aparecerán aquí.';
      }
    } else {
      els.emptyState.hidden = true;
    }
  }

  /* ---------- Barberos y horarios (admin) ---------- */
  const SCHEDULE_DAYS = [
    { day: 1, label: 'Lunes' }, { day: 2, label: 'Martes' }, { day: 3, label: 'Miércoles' },
    { day: 4, label: 'Jueves' }, { day: 5, label: 'Viernes' }, { day: 6, label: 'Sábado' }, { day: 0, label: 'Domingo' }
  ];

  function describeSchedule(schedule) {
    if (!schedule) return 'Sin horario configurado';
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const order = [1, 2, 3, 4, 5, 6, 0];
    const entries = [];
    order.forEach((day, index) => {
      const item = schedule[day] || schedule[String(day)];
      if (item && item.open && item.close) entries.push({ index, label: labels[index], open: item.open, close: item.close });
    });
    const parts = [];
    for (let i = 0; i < entries.length;) {
      let j = i;
      while (j + 1 < entries.length && entries[j + 1].index === entries[j].index + 1 && entries[j + 1].open === entries[i].open && entries[j + 1].close === entries[i].close) j += 1;
      const label = j > i ? `${entries[i].label} – ${entries[j].label}` : entries[i].label;
      parts.push(`${label} ${entries[i].open}–${entries[i].close}`);
      i = j + 1;
    }
    return parts.length ? parts.join(' · ') : 'Sin días de atención';
  }

  function defaultSchedule() {
    const schedule = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
    [1, 2, 3, 4, 5, 6].forEach((day) => { schedule[day] = { open: '09:00', close: '22:00' }; });
    return schedule;
  }

  function slugify(text) {
    return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28) || 'barbero';
  }

  function showBarberError(message) { els.barberFormError.textContent = message; els.barberFormError.hidden = false; }
  function hideBarberError() { els.barberFormError.hidden = true; els.barberFormError.textContent = ''; }
  function showServiceError(message) { els.serviceFormError.textContent = message; els.serviceFormError.hidden = false; }
  function hideServiceError() { els.serviceFormError.hidden = true; els.serviceFormError.textContent = ''; }

  function moduleTitle(tab) {
    if (state.role === 'barber') {
      if (tab === 'barbers') return 'Mi horario';
      if (tab === 'blocks') return 'Ocupado';
      return 'Mis citas';
    }
    if (tab === 'barbers') return 'Barberos y horarios';
    if (tab === 'services') return 'Servicios y precios';
    if (tab === 'blocks') return 'Descansos';
    return 'Citas';
  }

  function switchTab(tab) {
    if (state.role === 'barber' && tab === 'services') tab = 'bookings';
    state.tab = tab;
    els.tabs.forEach((button) => {
      const active = button.dataset.tab === tab;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    els.tabPanels.forEach((panel) => { panel.hidden = panel.id !== `${tab}Tab`; });
    if (els.agendaTitle) els.agendaTitle.textContent = moduleTitle(tab);
    if (els.dashMicro) els.dashMicro.textContent = state.role === 'barber' ? 'Panel del barbero' : 'Panel privado';
    closeServiceForm();
    closeBlockForm();
    closeBarberForm();
    if (tab === 'barbers') {
      if (state.role === 'barber') renderBarberOverview();
      else renderBarbers();
    }
    if (tab === 'services') {
      populateServiceBarberSelect();
      renderServicesAdmin();
    }
    if (tab === 'blocks') {
      populateBlockBarberSelect();
      renderBlocks();
    }
    if (window.matchMedia('(max-width: 960px)').matches) setSidebarOpen(false);
  }

  function renderScheduleRows(schedule) {
    const source = schedule || defaultSchedule();
    els.scheduleRows.innerHTML = SCHEDULE_DAYS.map(({ day, label }) => {
      const item = source[day] || source[String(day)];
      const on = Boolean(item);
      const open = (item && item.open) || '09:00';
      const close = (item && item.close) || '22:00';
      return `
        <div class="schedule-row" data-day="${day}">
          <label class="schedule-day">
            <input type="checkbox" data-day-toggle ${on ? 'checked' : ''}>
            <span>${label}</span>
          </label>
          <div class="schedule-times${on ? '' : ' is-off'}">
            <label class="schedule-time">
              <span>Desde</span>
              <input type="time" data-open value="${escapeHtml(open)}" step="1800" aria-label="${label} desde (apertura)" ${on ? '' : 'disabled'}>
            </label>
            <label class="schedule-time">
              <span>Hasta</span>
              <input type="time" data-close value="${escapeHtml(close)}" step="1800" aria-label="${label} hasta (cierre)" ${on ? '' : 'disabled'}>
            </label>
          </div>
        </div>
      `;
    }).join('');
  }

  function readScheduleFromForm() {
    const schedule = {};
    for (const { day, label } of SCHEDULE_DAYS) {
      const row = els.scheduleRows.querySelector(`.schedule-row[data-day="${day}"]`);
      const on = row.querySelector('[data-day-toggle]').checked;
      if (!on) { schedule[day] = null; continue; }
      const open = row.querySelector('[data-open]').value;
      const close = row.querySelector('[data-close]').value;
      if (!open || !close) throw new Error(`Completa Desde y Hasta del ${label.toLowerCase()}.`);
      if (close <= open) throw new Error(`En ${label.toLowerCase()}, Hasta debe ser una hora mayor que Desde.`);
      schedule[day] = { open, close };
    }
    if (!Object.values(schedule).some(Boolean)) throw new Error('Selecciona al menos un día de atención.');
    return schedule;
  }

  function renderBarbers() {
    if (state.role !== 'admin') {
      els.barbersList.innerHTML = '';
      renderPager(els.barbersPager, 0, 1, state.pageSize.barbers, 'barberos');
      return;
    }
    const list = state.barbers.slice().sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    if (els.barbersCount) els.barbersCount.textContent = `${list.length} ${list.length === 1 ? 'barbero' : 'barberos'}`;
    state.pages.barbers = renderPager(els.barbersPager, list.length, state.pages.barbers, state.pageSize.barbers, list.length === 1 ? 'barbero' : 'barberos');
    const pageItems = list.slice((state.pages.barbers - 1) * state.pageSize.barbers, state.pages.barbers * state.pageSize.barbers);
    els.barbersList.innerHTML = pageItems.length ? pageItems.map((barber) => {
      const services = state.services.filter((item) => item.barber_id === barber.id);
      const activeServices = services.filter((item) => item.active).length;
      const subtitleMain = barber.specialty || barber.role || '';
      const subtitlePrefix = barber.specialty && barber.role ? `${barber.role} · ` : '';
      const subtitleFull = `${subtitlePrefix}${subtitleMain}`;
      const servicesLabel = services.length
        ? `${activeServices} de ${services.length} servicio${services.length === 1 ? '' : 's'}`
        : 'Sin servicios';
      const busyBarber = state.busyBarberId === barber.id;
      const safePhoto = isSafeMediaUrl(barber.photo) ? barber.photo : 'assets/img/logo.png';
      return `
        <article class="admin-card admin-card--barber${barber.active ? '' : ' is-inactive'}" data-barber-card="${escapeHtml(barber.id)}">
          <img class="admin-card__photo" src="${escapeHtml(safePhoto)}" alt="" loading="lazy">
          <div class="admin-card__main">
            <h3>${escapeHtml(barber.name)}</h3>
            ${subtitleMain ? `<p class="admin-card__sub" title="${escapeHtml(subtitleFull)}">${subtitlePrefix ? `<span class="admin-card__role">${escapeHtml(subtitlePrefix)}</span>` : ''}${escapeHtml(subtitleMain)}</p>` : ''}
          </div>
          <div class="admin-card__info">
            <span class="admin-card__schedule">${escapeHtml(describeSchedule(barber.schedule))}</span>
            <span class="admin-card__meta">${escapeHtml(servicesLabel)}</span>
          </div>
          <div class="admin-card__side">
            <span class="badge${barber.active ? '' : ' badge--cancelled'}">${barber.active ? 'Visible' : 'Oculto'}</span>
            <div class="admin-card__actions">
              <button type="button" class="agenda-btn agenda-btn--outline" data-barber-action="edit" data-id="${escapeHtml(barber.id)}" ${busyBarber ? 'disabled' : ''}>Editar</button>
              <button type="button" class="agenda-btn ${barber.active ? 'agenda-btn--danger' : 'agenda-btn--outline'}" data-barber-action="toggle" data-id="${escapeHtml(barber.id)}" ${busyBarber ? 'disabled' : ''}>${busyBarber ? 'Guardando…' : (barber.active ? 'Desactivar' : 'Activar')}</button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `
      <div class="empty-state">
        <strong>Sin barberos</strong>
        <p>Usa «Nuevo barbero» para crear el primero.</p>
      </div>
    `;
  }

  function showFormScreen(screen) {
    if (!screen) return;
    els.tabPanels.forEach((panel) => { panel.hidden = true; });
    document.querySelectorAll('.form-view').forEach((item) => { if (item !== screen) item.hidden = true; });
    screen.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function hideFormScreen(screen) {
    if (screen) screen.hidden = true;
    const anyOpen = Array.from(document.querySelectorAll('.form-view')).some((item) => !item.hidden);
    if (!anyOpen) {
      const panel = els.tabPanels.find((item) => item.id === `${state.tab}Tab`);
      if (panel) panel.hidden = false;
    }
  }

  function renderBarberOverview() {
    if (!els.barberScheduleOverviewList) return;
    const barber = state.barbers.find((item) => item.id === state.barberId);
    if (!barber) {
      els.barberScheduleOverviewList.innerHTML = '<p class="field-note">No se encontró tu perfil de barbero.</p>';
      return;
    }
    const labels = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 0: 'Domingo' };
    const order = [1, 2, 3, 4, 5, 6, 0];
    const schedule = barber.schedule || {};
    let activeDays = 0;
    els.barberScheduleOverviewList.innerHTML = order.map((day) => {
      const item = schedule[day] || schedule[String(day)];
      const on = Boolean(item && item.open && item.close);
      if (on) activeDays += 1;
      const hours = on ? `${time12(item.open)} – ${time12(item.close)}` : 'No atiende';
      return `<div class="schedule-overview__day${on ? '' : ' is-off'}"><strong>${labels[day]}</strong><span>${escapeHtml(hours)}</span></div>`;
    }).join('');
    if (els.overviewCount) {
      els.overviewCount.textContent = activeDays
        ? `${activeDays} ${activeDays === 1 ? 'día' : 'días'} de atención`
        : 'Sin días de atención';
    }
  }

  function closeBarberForm() {
    hideFormScreen(els.barberFormScreen);
    state.editingBarberId = null;
    els.barberForm.reset();
    hideBarberError();
  }

  function barberSaveLabel() {
    return state.role === 'barber' ? 'Guardar mi horario' : 'Guardar barbero';
  }

  function openBarberForm(id = null, { scroll = true } = {}) {
    const targetId = state.role === 'barber' ? state.barberId : id;
    const barber = targetId ? state.barbers.find((item) => item.id === targetId) : null;
    state.editingBarberId = barber ? barber.id : null;
    els.barberForm.hidden = false;
    els.barberFormTitle.textContent = state.role === 'barber'
      ? (barber ? `Mi horario · ${barber.name}` : 'Mi horario semanal')
      : (barber ? 'Editar barbero' : 'Nuevo barbero');
    els.barberEditId.value = barber ? barber.id : '';
    els.barberName.value = barber ? barber.name : '';
    els.barberSpecialty.value = barber && barber.specialty ? barber.specialty : '';
    els.barberDni.value = barber && barber.dni ? barber.dni : '';
    els.barberPassword.value = '';
    const isNewBarber = state.role !== 'barber' && !barber;
    els.barberPasswordReq.textContent = isNewBarber ? '*' : (state.role === 'barber' ? '' : '(opcional)');
    els.barberPasswordHelp.textContent = isNewBarber
      ? 'Mínimo 6 caracteres.'
      : 'Déjala vacía para conservar la actual.';
    els.barberPhotoUrl.value = barber ? barber.photo : '';
    els.barberPhotoPreview.src = barber && barber.photo ? barber.photo : 'assets/img/logo.png';
    els.photoUploadHint.textContent = 'JPG, PNG o WebP · máx. 5 MB';
    els.barberActive.checked = barber ? Boolean(barber.active) : true;
    els.barberSave.textContent = barberSaveLabel();
    renderScheduleRows(barber ? barber.schedule : defaultSchedule());
    hideBarberError();
    showFormScreen(els.barberFormScreen);
    if (scroll) {
      if (state.role === 'barber') els.scheduleRows.querySelector('input')?.focus({ preventScroll: true });
      else els.barberName.focus({ preventScroll: true });
    }
  }

  async function uploadBarberPhoto(file) {
    if (!file || state.uploadingPhoto) return;
    const MIME_EXTENSIONS = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp'
    };
    const extension = MIME_EXTENSIONS[file.type];
    if (!extension) {
      showBarberError('La foto debe ser JPG, PNG o WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showBarberError('La foto no puede superar los 5 MB.');
      return;
    }
    hideBarberError();
    state.uploadingPhoto = true;
    els.barberSave.disabled = true;
    els.photoUploadHint.textContent = 'Subiendo imagen…';
    try {
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const doUpload = (token) => fetch(`${SUPABASE_URL}/storage/v1/object/barber-photos/${path}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': file.type
        },
        body: file
      });
      let response = await doUpload(state.session.access_token);
      if (response.status === 401) {
        const refreshed = await refreshSession();
        if (refreshed) response = await doUpload(state.session.access_token);
      }
      if (!response.ok) throw new Error('upload');
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/barber-photos/${path}`;
      els.barberPhotoUrl.value = publicUrl;
      els.barberPhotoPreview.src = publicUrl;
      els.photoUploadHint.textContent = 'Imagen subida ✓';
    } catch (error) {
      els.photoUploadHint.textContent = 'JPG, PNG o WebP · máx. 5 MB';
      showBarberError('No se pudo subir la imagen. Revisa tu conexión e intenta nuevamente.');
    } finally {
      state.uploadingPhoto = false;
      els.barberSave.disabled = false;
      els.barberPhotoFile.value = '';
    }
  }

  async function syncBarberAccount(barberId, dni, password) {
    const host = window.location.hostname;
    const base = (window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0')
      ? SITE_URL
      : '';
    async function call() {
      return fetch(`${base}/api/barber-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.session.access_token}`
        },
        body: JSON.stringify({ barber_id: barberId, dni, password: password || '' })
      });
    }
    let response = await call();
    if (response.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) response = await call();
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || !data.ok) {
      const code = data && data.error;
      if (code === 'PASSWORD_REQUERIDA') throw new Error('Ingresa una contraseña para crear el acceso del barbero.');
      if (code === 'PASSWORD_INVALIDA') throw new Error('La contraseña debe tener entre 6 y 72 caracteres.');
      if (code === 'SOLO_ADMIN' || response.status === 401 || response.status === 403) throw new Error('Tu sesión expiró o no tienes permisos de administrador.');
      if (code === 'DNI_NO_COINCIDE') throw new Error('El DNI no coincide con el guardado. Intenta guardar nuevamente.');
      if (code === 'CORREO_YA_REGISTRADO') throw new Error('Ya existe una cuenta de acceso registrada para este identificador.');
      throw new Error('No se pudo guardar el acceso del barbero. Intenta nuevamente.');
    }
    return data;
  }

  async function saveBarber(event) {
    event.preventDefault();
    hideBarberError();
    if (state.role === 'barber') {
      let ownSchedule;
      try { ownSchedule = readScheduleFromForm(); } catch (error) { showBarberError(error.message); return; }
      els.barberSave.disabled = true;
      els.barberSave.textContent = 'Guardando…';
      try {
        const response = await adminRequest('/rest/v1/rpc/barber_update_own_schedule', {
          method: 'POST', body: { p_schedule: ownSchedule }
        });
        if (!response.ok) {
          const detail = String((response.data && (response.data.message || response.data.details)) || '');
          if (detail.includes('SIN_DIAS')) throw new Error('Selecciona al menos un día de atención.');
          if (detail.includes('NO_AUTORIZADO') || response.status === 401 || response.status === 403) throw new Error('Tu sesión expiró o no tienes permisos.');
          throw new Error('No se pudo guardar tu horario. Revisa los días y horas.');
        }
        await fetchCatalog();
        closeBarberForm();
        renderBarberOverview();
        renderBlocks();
        showToast('Horario actualizado.');
      } catch (error) {
        showBarberError(error.message || 'No se pudo guardar tu horario.');
      } finally {
        els.barberSave.disabled = false;
        els.barberSave.textContent = barberSaveLabel();
      }
      return;
    }
    const name = els.barberName.value.trim();
    const specialty = els.barberSpecialty.value.trim();
    const dni = els.barberDni.value.replace(/\D/g, '').slice(0, 8);
    if (els.barberDni.value !== dni) els.barberDni.value = dni;
    const password = els.barberPassword.value;
    if (state.uploadingPhoto) { showBarberError('Espera a que termine de subir la foto antes de guardar.'); return; }
    if (!name) { showBarberError('Ingresa el nombre del barbero.'); els.barberName.focus(); return; }
    if (!/^[0-9]{8}$/.test(dni)) { showBarberError('El DNI del barbero debe tener exactamente 8 dígitos.'); els.barberDni.focus(); return; }
    if (state.barbers.some((item) => item.dni === dni && item.id !== (state.editingBarberId || ''))) {
      showBarberError('Ya existe otro barbero con ese DNI.'); els.barberDni.focus(); return; }
    const editingId = state.editingBarberId;
    if (!editingId && !password) { showBarberError('Ingresa una contraseña de acceso para el nuevo barbero.'); els.barberPassword.focus(); return; }
    if (password && (password.length < 6 || password.length > 72)) { showBarberError('La contraseña debe tener entre 6 y 72 caracteres.'); els.barberPassword.focus(); return; }
    let schedule;
    try { schedule = readScheduleFromForm(); } catch (error) { showBarberError(error.message); return; }

    const existing = editingId ? state.barbers.find((item) => item.id === editingId) : null;
    const candidatePhoto = els.barberPhotoUrl.value.trim();
    const photo = isSafeMediaUrl(candidatePhoto)
      ? candidatePhoto
      : ((existing && isSafeMediaUrl(existing.photo)) ? existing.photo : 'assets/img/logo.png');
    const payload = { name, specialty, dni, photo, schedule, active: els.barberActive.checked };

    els.barberSave.disabled = true;
    els.barberSave.textContent = 'Guardando…';
    try {
      let response;
      let savedId = editingId;
      if (editingId) {
        response = await adminRequest(`/rest/v1/barbers?id=eq.${encodeURIComponent(editingId)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: payload
        });
      } else {
        let baseId = slugify(name);
        let newId = baseId;
        let suffix = 2;
        while (state.barbers.some((item) => item.id === newId)) newId = `${baseId}-${suffix++}`;
        const maxSort = state.barbers.reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0);
        response = await adminRequest('/rest/v1/barbers', {
          method: 'POST', headers: { Prefer: 'return=representation' }, body: Object.assign({}, payload, { id: newId, sort_order: maxSort + 1, role: 'Barbero' })
        });
        savedId = newId;
      }
      if (!response.ok) {
        const detail = response.data && (response.data.message || response.data.details) || '';
        if (response.status === 409 || /duplicate/i.test(detail) || /dni/i.test(detail)) throw new Error('Ya existe un barbero con ese DNI o identificador. Revisa los datos.');
        if (response.status === 401 || response.status === 403) throw new Error('Tu sesión expiró o no tienes permisos de administrador.');
        throw new Error('No se pudo guardar el barbero. Intenta nuevamente.');
      }
      let accountError = '';
      if (!editingId || password) {
        try {
          await syncBarberAccount(savedId, dni, password);
        } catch (error) {
          accountError = error.message || 'No se pudo guardar el acceso del barbero.';
        }
      }
      await fetchCatalog();
      if (accountError) {
        state.editingBarberId = savedId;
        els.barberEditId.value = savedId;
        els.barberFormTitle.textContent = 'Editar barbero';
        renderBarbers();
        populateServiceBarberSelect();
        renderServicesAdmin();
        populateBlockBarberSelect();
        renderBlocks();
        throw new Error(`Perfil guardado, pero ${accountError.charAt(0).toLowerCase()}${accountError.slice(1)}`);
      }
      closeBarberForm();
      renderBarbers();
      populateServiceBarberSelect();
      renderServicesAdmin();
      populateBlockBarberSelect();
      renderBlocks();
      showToast(editingId ? 'Barbero actualizado.' : 'Barbero agregado.');
    } catch (error) {
      showBarberError(error.message || 'No se pudo guardar el barbero.');
    } finally {
      els.barberSave.disabled = false;
      els.barberSave.textContent = barberSaveLabel();
    }
  }

  async function toggleBarber(id) {
    if (state.role !== 'admin' || state.busyBarberId) return;
    const barber = state.barbers.find((item) => item.id === id);
    if (!barber) return;
    const next = !barber.active;
    if (!next && !state.barbers.some((item) => item.id !== id && item.active)) {
      showToast('Debe quedar al menos un barbero activo en la web.');
      return;
    }
    state.busyBarberId = id;
    renderBarbers();
    try {
      const response = await adminRequest(`/rest/v1/barbers?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { active: next }
      });
      if (!response.ok) throw new Error('update');
      await fetchCatalog();
      populateServiceBarberSelect();
      renderServicesAdmin();
      populateBlockBarberSelect();
      renderBlocks();
      showToast(next ? 'Barbero visible.' : 'Barbero oculto.');
    } catch (error) {
      showToast('No se pudo actualizar el barbero. Intenta nuevamente.');
    } finally {
      state.busyBarberId = null;
      renderBarbers();
    }
  }

  /* ---------- Servicios y precios (admin) ---------- */
  function serviceCategories() {
    return state.categories.length ? state.categories : FALLBACK_CATEGORIES;
  }

  function serviceCategoryName(id) {
    const category = serviceCategories().find((item) => item.id === id);
    return category ? category.name : '';
  }

  function serviceCategoryGroups(services) {
    const counts = new Map();
    services.forEach((service) => {
      const id = service.category || 'cortes';
      counts.set(id, (counts.get(id) || 0) + 1);
    });
    const groups = [];
    serviceCategories().forEach((category) => {
      if (counts.has(category.id)) {
        groups.push({ id: category.id, name: category.name, count: counts.get(category.id) });
        counts.delete(category.id);
      }
    });
    counts.forEach((count, id) => {
      groups.push({ id, name: serviceCategoryName(id) || id, count });
    });
    return groups;
  }

  function populateServiceCategorySelect(selected) {
    const categories = serviceCategories();
    els.serviceCategory.innerHTML = categories.map((category) =>
      `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`
    ).join('');
    const preferred = selected && categories.some((item) => item.id === selected)
      ? selected
      : (state.serviceCategory !== 'all' && categories.some((item) => item.id === state.serviceCategory)
        ? state.serviceCategory
        : (categories[0] ? categories[0].id : ''));
    els.serviceCategory.value = preferred;
  }

  function populateServiceBarberSelect() {
    const previous = state.selectedServiceBarber;
    els.serviceBarberSelect.innerHTML = state.barbers.map((barber) =>
      `<option value="${escapeHtml(barber.id)}">${escapeHtml(barber.name)}${barber.active ? '' : ' (oculto)'}</option>`
    ).join('');
    if (previous && state.barbers.some((barber) => barber.id === previous)) {
      state.selectedServiceBarber = previous;
    } else {
      state.selectedServiceBarber = state.barbers.length ? state.barbers[0].id : null;
    }
    if (state.selectedServiceBarber) els.serviceBarberSelect.value = state.selectedServiceBarber;
  }

  function renderServicesAdmin() {
    if (state.role !== 'admin') {
      els.servicesList.innerHTML = '';
      if (els.serviceCategoryFilters) {
        els.serviceCategoryFilters.hidden = true;
        els.serviceCategoryFilters.innerHTML = '';
      }
      renderPager(els.servicesPager, 0, 1, state.pageSize.services, 'servicios');
      return;
    }
    const barberId = state.selectedServiceBarber;
    els.btnNewService.disabled = !barberId;
    if (!barberId) {
      els.servicesList.innerHTML = `
        <div class="empty-state"><strong>Sin barberos</strong><p>Crea un barbero para asignarle servicios.</p></div>
      `;
      if (els.serviceCategoryFilters) {
        els.serviceCategoryFilters.hidden = true;
        els.serviceCategoryFilters.innerHTML = '';
      }
      renderPager(els.servicesPager, 0, 1, state.pageSize.services, 'servicios');
      return;
    }
    const allServices = state.services.filter((service) => service.barber_id === barberId)
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const groups = serviceCategoryGroups(allServices);
    if (state.serviceCategory !== 'all' && !groups.some((group) => group.id === state.serviceCategory)) {
      state.serviceCategory = 'all';
    }
    if (els.serviceCategoryFilters) {
      const showFilters = groups.length > 1;
      els.serviceCategoryFilters.hidden = !showFilters;
      els.serviceCategoryFilters.innerHTML = showFilters
        ? [{ id: 'all', name: 'Todos', count: allServices.length }, ...groups].map((group) => `
            <button type="button" class="category-filter${group.id === state.serviceCategory ? ' is-active' : ''}" data-service-category="${escapeHtml(group.id)}" aria-pressed="${group.id === state.serviceCategory}">
              ${escapeHtml(group.name)}<span class="category-filter__count" aria-hidden="true">${group.count}</span>
            </button>
          `).join('')
        : '';
    }
    const list = state.serviceCategory === 'all'
      ? allServices
      : allServices.filter((service) => (service.category || 'cortes') === state.serviceCategory);
    state.pages.services = renderPager(els.servicesPager, list.length, state.pages.services, state.pageSize.services, list.length === 1 ? 'servicio' : 'servicios');
    const pageItems = list.slice((state.pages.services - 1) * state.pageSize.services, state.pages.services * state.pageSize.services);
    els.servicesList.innerHTML = pageItems.length ? pageItems.map((service) => {
      const categoryName = serviceCategoryName(service.category || 'cortes');
      const busyService = state.busyServiceId === service.id;
      return `
        <article class="admin-card admin-card--service${service.active ? '' : ' is-inactive'}" data-service-card="${escapeHtml(service.id)}">
          <div class="admin-card__main">
            <div class="admin-card__title-row">
              <h3>${escapeHtml(service.name)}</h3>
              ${categoryName ? `<span class="admin-card__cat">${escapeHtml(categoryName)}</span>` : ''}
            </div>
            ${service.description ? `<p title="${escapeHtml(service.description)}">${escapeHtml(service.description)}</p>` : ''}
          </div>
          <div class="admin-card__info">
            <span class="admin-card__price">${escapeHtml(money(service.price))}</span>
            <span class="admin-card__duration">${escapeHtml(service.duration_min)} min</span>
          </div>
          <div class="admin-card__side">
            <span class="badge${service.active ? '' : ' badge--cancelled'}">${service.active ? 'Activo' : 'Oculto'}</span>
            <div class="admin-card__actions">
              <button type="button" class="agenda-btn agenda-btn--outline" data-service-action="edit" data-id="${escapeHtml(service.id)}" ${busyService ? 'disabled' : ''}>Editar</button>
              <button type="button" class="agenda-btn ${service.active ? 'agenda-btn--danger' : 'agenda-btn--outline'}" data-service-action="toggle" data-id="${escapeHtml(service.id)}" ${busyService ? 'disabled' : ''}>${busyService ? 'Guardando…' : (service.active ? 'Desactivar' : 'Activar')}</button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `
      <div class="empty-state"><strong>${allServices.length ? 'Sin servicios en esta categoría' : 'Sin servicios'}</strong><p>${allServices.length ? 'Prueba con otra categoría.' : 'Usa «Nuevo servicio» para agregar el primero.'}</p></div>
    `;
  }

  function closeServiceForm() {
    hideFormScreen(els.serviceFormScreen);
    state.editingServiceId = null;
    els.serviceForm.reset();
    hideServiceError();
  }

  function openServiceForm(id = null) {
    const barberId = state.selectedServiceBarber;
    if (!barberId) return;
    const service = id ? state.services.find((item) => item.barber_id === barberId && item.id === id) : null;
    state.editingServiceId = service ? service.id : null;
    els.serviceForm.hidden = false;
    els.serviceFormTitle.textContent = service ? 'Editar servicio' : 'Nuevo servicio';
    els.serviceName.value = service ? service.name : '';
    els.serviceDesc.value = service ? service.description : '';
    els.serviceDuration.value = service ? service.duration_min : '45';
    els.servicePrice.value = service ? service.price : '50';
    populateServiceCategorySelect(service ? (service.category || 'cortes') : null);
    els.serviceActive.checked = service ? Boolean(service.active) : true;
    hideServiceError();
    showFormScreen(els.serviceFormScreen);
    els.serviceName.focus({ preventScroll: true });
  }

  async function saveService(event) {
    event.preventDefault();
    if (state.role !== 'admin') return;
    hideServiceError();
    const barberId = state.selectedServiceBarber;
    if (!barberId) { showServiceError('Selecciona un barbero.'); return; }
    const name = els.serviceName.value.trim();
    const desc = els.serviceDesc.value.trim();
    const category = els.serviceCategory.value;
    const duration = Number(els.serviceDuration.value);
    const price = Number(els.servicePrice.value);
    if (!name) { showServiceError('Ingresa el nombre del servicio.'); els.serviceName.focus(); return; }
    if (!category || !serviceCategories().some((item) => item.id === category)) { showServiceError('Elige una categoría.'); els.serviceCategory.focus(); return; }
    if (!Number.isFinite(duration) || duration < 10 || duration > 240) { showServiceError('La duración debe estar entre 10 y 240 minutos.'); els.serviceDuration.focus(); return; }
    if (!Number.isFinite(price) || price < 0 || price > 9999) { showServiceError('Ingresa un precio válido en soles.'); els.servicePrice.focus(); return; }

    const editingId = state.editingServiceId;
    const payload = { name, description: desc, category, duration_min: Math.round(duration), price, active: els.serviceActive.checked };
    els.serviceSave.disabled = true;
    els.serviceSave.textContent = 'Guardando…';
    try {
      let response;
      if (editingId) {
        response = await adminRequest(`/rest/v1/services?barber_id=eq.${encodeURIComponent(barberId)}&id=eq.${encodeURIComponent(editingId)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: payload
        });
      } else {
        const barberServices = state.services.filter((item) => item.barber_id === barberId);
        const baseId = slugify(name).slice(0, 24) || 'servicio';
        let newId = baseId;
        let suffix = 2;
        while (barberServices.some((item) => item.id === newId)) newId = `${baseId}-${suffix++}`;
        const maxSort = barberServices.reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0);
        response = await adminRequest('/rest/v1/services', {
          method: 'POST', headers: { Prefer: 'return=representation' }, body: Object.assign({}, payload, { barber_id: barberId, id: newId, sort_order: maxSort + 1 })
        });
      }
      if (!response.ok) {
        const detail = response.data && (response.data.message || response.data.details) || '';
        if (response.status === 409 || /duplicate/i.test(detail)) throw new Error('Ya existe un servicio con ese nombre para este barbero.');
        if (response.status === 401 || response.status === 403) throw new Error('Tu sesión expiró o no tienes permisos de administrador.');
        throw new Error('No se pudo guardar el servicio. Intenta nuevamente.');
      }
      await fetchCatalog();
      if (state.serviceCategory !== 'all' && state.serviceCategory !== category) state.serviceCategory = category;
      state.pages.services = 1;
      closeServiceForm();
      renderServicesAdmin();
      renderBarbers();
      showToast(editingId ? 'Servicio actualizado.' : 'Servicio agregado.');
    } catch (error) {
      showServiceError(error.message || 'No se pudo guardar el servicio.');
    } finally {
      els.serviceSave.disabled = false;
      els.serviceSave.textContent = 'Guardar servicio';
    }
  }

  async function toggleService(id) {
    if (state.role !== 'admin' || state.busyServiceId) return;
    const barberId = state.selectedServiceBarber;
    const service = state.services.find((item) => item.barber_id === barberId && item.id === id);
    if (!service) return;
    const next = !service.active;
    if (!next) {
      const remaining = state.services.filter((item) => item.barber_id === barberId && item.active && item.id !== id).length;
      if (!remaining) { showToast('El barbero debe conservar al menos un servicio activo.'); return; }
    }
    state.busyServiceId = id;
    renderServicesAdmin();
    try {
      const response = await adminRequest(`/rest/v1/services?barber_id=eq.${encodeURIComponent(barberId)}&id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { active: next }
      });
      if (!response.ok) throw new Error('update');
      await fetchCatalog();
      renderBarbers();
      showToast(next ? 'Servicio activado nuevamente.' : 'Servicio oculto de la web.');
    } catch (error) {
      showToast('No se pudo actualizar el servicio. Intenta nuevamente.');
    } finally {
      state.busyServiceId = null;
      renderServicesAdmin();
    }
  }

  /* ---------- Descansos (admin) ---------- */
  function populateBlockBarberSelect() {
    const previous = state.selectedBlockBarber;
    els.blockBarberSelect.innerHTML = state.barbers.map((barber) =>
      `<option value="${escapeHtml(barber.id)}">${escapeHtml(barber.name)}${barber.active ? '' : ' (oculto)'}</option>`
    ).join('');
    if (previous && state.barbers.some((barber) => barber.id === previous)) {
      state.selectedBlockBarber = previous;
    } else {
      state.selectedBlockBarber = state.barbers.length ? state.barbers[0].id : null;
    }
    if (state.selectedBlockBarber) els.blockBarberSelect.value = state.selectedBlockBarber;
  }

  function formatBlockDate(key) {
    const date = parseDateKey(key);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  function blockDateRange(block) {
    const start = block.start_date;
    const end = block.end_date || block.start_date;
    return start === end ? formatBlockDate(start) : `${formatBlockDate(start)} al ${formatBlockDate(end)}`;
  }

  function blockConflictCount(block) {
    const today = limaDateKey();
    return state.bookings.filter((booking) => {
      if (booking.status !== 'confirmed' || booking.barber_id !== block.barber_id) return false;
      if (block.recurring) {
        if (booking.booking_date < today) return false;
      } else if (booking.booking_date < block.start_date || booking.booking_date > block.end_date) {
        return false;
      }
      if (!block.start_time) return true;
      return time24(booking.start_time) < time24(block.end_time) && time24(booking.end_time) > time24(block.start_time);
    }).length;
  }

  function renderBlocks() {
    const barberId = state.role === 'barber' ? state.barberId : state.selectedBlockBarber;
    els.btnNewBlock.disabled = !barberId;
    if (!barberId) {
      els.blocksList.innerHTML = `
        <div class="empty-state"><strong>Sin barberos</strong><p>Crea un barbero para agregarle descansos.</p></div>
      `;
      renderPager(els.blocksPager, 0, 1, state.pageSize.blocks, 'descansos');
      return;
    }
    const today = limaDateKey();
    const isBarber = state.role === 'barber';
    const list = state.blocks.filter((block) => block.barber_id === barberId).sort((a, b) => {
      const aRecurring = Boolean(a.recurring);
      const bRecurring = Boolean(b.recurring);
      if (aRecurring !== bRecurring) return aRecurring ? -1 : 1;
      if (aRecurring) return String(a.start_time || '').localeCompare(String(b.start_time || ''));
      const aPast = a.end_date < today;
      const bPast = b.end_date < today;
      if (aPast !== bPast) return aPast ? 1 : -1;
      if (aPast) return b.start_date.localeCompare(a.start_date) || String(b.start_time || '').localeCompare(String(a.start_time || ''));
      return a.start_date.localeCompare(b.start_date) || String(a.start_time || '').localeCompare(String(b.start_time || ''));
    });
    const unit = isBarber ? (list.length === 1 ? 'bloqueo' : 'bloqueos') : (list.length === 1 ? 'descanso' : 'descansos');
    if (els.blocksCount) els.blocksCount.textContent = `${list.length} ${list.length === 1 ? 'bloqueo' : 'bloqueos'}`;
    state.pages.blocks = renderPager(els.blocksPager, list.length, state.pages.blocks, state.pageSize.blocks, unit);
    const pageItems = list.slice((state.pages.blocks - 1) * state.pageSize.blocks, state.pages.blocks * state.pageSize.blocks);
    els.blocksList.innerHTML = pageItems.length ? pageItems.map((block) => {
      const recurring = Boolean(block.recurring);
      const past = !recurring && block.end_date < today;
      const future = !recurring && block.start_date > today;
      const status = recurring ? 'Fijo' : past ? 'Finalizado' : future ? 'Programado' : 'Activo';
      const title = recurring ? 'Todos los días' : blockDateRange(block);
      const hours = block.start_time ? `${time12(block.start_time)} a ${time12(block.end_time)}` : 'Todo el día';
      const conflicts = blockConflictCount(block);
      const conflictText = conflicts
        ? `<p class="block-conflict">Coincide con ${conflicts} ${conflicts === 1 ? 'cita confirmada' : 'citas confirmadas'}.</p>`
        : '';
      const blockId = escapeHtml(block.id);
      const busyBlock = state.busyBlockId === block.id;
      const confirmingDelete = state.confirmBlockDeleteId === block.id;
      const confirmRow = confirmingDelete ? `
        <div class="booking-card__confirm" role="group" aria-label="Confirmar eliminación de bloqueo">
          <span>¿Quitar este ${isBarber ? 'bloqueo' : 'descanso'}?</span>
          <div class="booking-card__confirm-actions">
            <button type="button" class="agenda-btn agenda-btn--danger" data-block-action="confirm-delete" data-id="${blockId}" ${busyBlock ? 'disabled' : ''}>${busyBlock ? 'Quitando…' : 'Sí, quitar'}</button>
            <button type="button" class="agenda-btn agenda-btn--outline" data-block-action="dismiss-delete" data-id="${blockId}" ${busyBlock ? 'disabled' : ''}>No</button>
          </div>
        </div>
      ` : '';
      return `
        <article class="admin-card admin-card--block${past ? ' is-inactive' : ''}" data-block-card="${blockId}">
          <div class="admin-card__main">
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(hours)}</p>
            ${conflictText}
          </div>
          <div class="admin-card__side">
            <span class="badge${past ? ' badge--cancelled' : ''}">${status}</span>
            ${confirmingDelete ? '' : `<div class="admin-card__actions">
              <button type="button" class="agenda-btn agenda-btn--danger" data-block-action="ask-delete" data-id="${blockId}" ${busyBlock ? 'disabled' : ''}>Quitar</button>
            </div>`}
          </div>
          ${confirmRow}
        </article>
      `;
    }).join('') : `
      <div class="empty-state"><strong>${isBarber ? 'Sin horas ocupadas' : 'Sin descansos'}</strong><p>${isBarber ? 'Usa «Marcar ocupado» para bloquear días u horas.' : 'Usa «Agregar descanso» para bloquear días u horas.'}</p></div>
    `;
  }

  function showBlockError(message) { els.blockFormError.textContent = message; els.blockFormError.hidden = false; }
  function hideBlockError() { els.blockFormError.hidden = true; els.blockFormError.textContent = ''; }

  function syncBlockTypeUI() {
    const type = els.blockType.value;
    const daily = type === 'daily';
    const hourly = type === 'hours' || daily;
    els.blockDateFields.forEach((field) => { field.hidden = daily; });
    els.blockTimeFields.forEach((field) => { field.hidden = !hourly; });
    els.blockFormNote.textContent = daily
      ? 'Se repite todos los días con horario de atención.'
      : type === 'hours'
        ? 'Bloquea ese rango de horas en las fechas indicadas.'
        : 'Bloquea esos días completos.';
  }

  function closeBlockForm() {
    hideFormScreen(els.blockFormScreen);
    els.blockForm.reset();
    hideBlockError();
  }

  function openBlockForm() {
    const barberId = state.role === 'barber' ? state.barberId : state.selectedBlockBarber;
    if (!barberId) return;
    const today = limaDateKey();
    const isBarber = state.role === 'barber';
    els.blockForm.hidden = false;
    els.blockFormTitle.textContent = isBarber ? 'Marcar ocupado' : 'Agregar descanso';
    els.blockSave.textContent = isBarber ? 'Guardar bloqueo' : 'Guardar descanso';
    els.blockType.value = isBarber ? 'hours' : 'daily';
    els.blockStartDate.value = today;
    els.blockEndDate.value = today;
    els.blockStartTime.value = '13:00';
    els.blockEndTime.value = '15:00';
    hideBlockError();
    syncBlockTypeUI();
    showFormScreen(els.blockFormScreen);
    if (els.blockType.value === 'daily') els.blockStartTime.focus({ preventScroll: true });
    else els.blockStartDate.focus({ preventScroll: true });
  }

  async function saveBlock(event) {
    event.preventDefault();
    hideBlockError();
    const barberId = state.role === 'barber' ? state.barberId : state.selectedBlockBarber;
    if (!barberId) { showBlockError('Selecciona un barbero.'); return; }
    const type = els.blockType.value;
    const daily = type === 'daily';
    let startDate = els.blockStartDate.value;
    let endDate = els.blockEndDate.value;
    if (daily) {
      startDate = limaDateKey();
      endDate = startDate;
    } else {
      if (!startDate || !endDate) { showBlockError('Completa las fechas Desde y Hasta.'); return; }
      if (endDate < startDate) { showBlockError('La fecha Hasta no puede ser anterior a Desde.'); els.blockEndDate.focus(); return; }
    }
    let startTime = null;
    let endTime = null;
    if (type === 'hours' || daily) {
      startTime = els.blockStartTime.value;
      endTime = els.blockEndTime.value;
      if (!startTime || !endTime) { showBlockError('Completa las horas Desde y Hasta del descanso.'); return; }
      if (endTime <= startTime) { showBlockError('La hora Hasta debe ser mayor que la hora Desde.'); els.blockEndTime.focus(); return; }
    }
    const payload = { barber_id: barberId, start_date: startDate, end_date: endDate, start_time: startTime, end_time: endTime, recurring: daily };
    els.blockSave.disabled = true;
    els.blockSave.textContent = 'Guardando…';
    try {
      const response = await adminRequest('/rest/v1/barber_blocks', {
        method: 'POST', headers: { Prefer: 'return=representation' }, body: payload
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error('Tu sesión expiró o no tienes permisos para este bloqueo.');
        throw new Error('No se pudo guardar el bloqueo. Intenta nuevamente.');
      }
      const savedId = Array.isArray(response.data) && response.data[0] ? response.data[0].id : null;
      await fetchCatalog();
      const savedBlock = savedId ? state.blocks.find((block) => block.id === savedId) : null;
      const conflicts = savedBlock ? blockConflictCount(savedBlock) : 0;
      closeBlockForm();
      populateBlockBarberSelect();
      renderBlocks();
      const isBarber = state.role === 'barber';
      showToast(conflicts
        ? `${isBarber ? 'Bloqueo guardado' : 'Descanso guardado'}. Tiene ${conflicts} ${conflicts === 1 ? 'cita confirmada' : 'citas confirmadas'} en ese rango; ${conflicts === 1 ? 'revísala' : 'revísalas'} en «Citas».`
        : `${isBarber ? 'Bloqueo guardado' : 'Descanso guardado'}. Los cupos de la web se actualizaron.`);
    } catch (error) {
      showBlockError(error.message || 'No se pudo guardar el bloqueo.');
    } finally {
      els.blockSave.disabled = false;
      els.blockSave.textContent = state.role === 'barber' ? 'Guardar bloqueo' : 'Guardar descanso';
    }
  }

  async function deleteBlock(id) {
    if (!id || state.busyBlockId) return;
    state.busyBlockId = id;
    renderBlocks();
    try {
      const response = await adminRequest(`/rest/v1/barber_blocks?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      if (!response.ok) throw new Error('delete');
      state.confirmBlockDeleteId = null;
      await fetchCatalog();
      showToast(state.role === 'barber' ? 'Bloqueo eliminado. Los cupos vuelven a estar disponibles.' : 'Descanso eliminado. Los cupos vuelven a estar disponibles.');
    } catch (error) {
      showToast('No se pudo quitar el descanso. Intenta nuevamente.');
    } finally {
      state.busyBlockId = null;
      renderBlocks();
    }
  }

  /* ---------- Sesión / vistas ---------- */
  function setSidebarOpen(open) {
    if (!els.sidebar) return;
    els.sidebar.classList.toggle('is-open', Boolean(open));
    if (els.sidebarScrim) els.sidebarScrim.classList.toggle('is-open', Boolean(open));
    if (els.sidebarToggle) els.sidebarToggle.setAttribute('aria-expanded', String(Boolean(open)));
    document.body.classList.toggle('sidebar-open', Boolean(open));
  }

  function applyRoleUI() {
    const isBarber = state.role === 'barber';
    document.body.classList.toggle('role-admin', !isBarber);
    document.body.classList.toggle('role-barber', isBarber);

    els.tabs.forEach((button) => {
      const tab = button.dataset.tab;
      const label = $('.side-link__label', button);
      const sub = $('.side-link__sub', button);
      if (isBarber) {
        if (tab === 'bookings') { label.textContent = 'Mis citas'; sub.textContent = 'Tus reservas asignadas'; button.hidden = false; }
        else if (tab === 'barbers') { label.textContent = 'Mi horario'; sub.textContent = 'Edita tus días y horas'; button.hidden = false; }
        else if (tab === 'services') { button.hidden = true; }
        else if (tab === 'blocks') { label.textContent = 'Ocupado'; sub.textContent = 'Bloquea horas en que no atiendes'; button.hidden = false; }
      } else {
        button.hidden = false;
        if (tab === 'bookings') { label.textContent = 'Citas'; sub.textContent = 'Agenda y reservas'; }
        else if (tab === 'barbers') { label.textContent = 'Barberos y horarios'; sub.textContent = 'Perfiles y horarios'; }
        else if (tab === 'services') { label.textContent = 'Servicios y precios'; sub.textContent = 'Tarifas y duración'; }
        else if (tab === 'blocks') { label.textContent = 'Descansos'; sub.textContent = 'Días y horas bloqueadas'; }
      }
    });

    const ownBarber = state.barbers.find((item) => item.id === state.barberId);
    const displayName = isBarber ? (state.barberName || (ownBarber && ownBarber.name) || 'Barbero') : 'Administrador';
    els.sidebarUserName.textContent = displayName;
    els.sidebarUserRole.textContent = isBarber ? 'Barbero' : 'Administrador';
    els.sidebarAvatar.textContent = (displayName || 'A').trim().charAt(0).toUpperCase();
    els.adminEmail.textContent = isBarber ? `DNI ${state.dni || '—'}` : (state.email || (state.session && state.session.email) || '');

    if (els.btnScanQr) els.btnScanQr.hidden = !isBarber;

    if (isBarber) {
      els.btnNewBlock.textContent = '+ Marcar ocupado';
      state.selectedBlockBarber = state.barberId;
      populateBlockBarberSelect();
      renderBlocks();
      renderBarberOverview();
    } else {
      els.btnNewBlock.textContent = '+ Agregar descanso';
    }
  }

  async function enterApp(session) {
    state.session = session;
    const context = await fetchDashboardContext();
    state.role = context.role;
    state.barberId = context.barber_id || null;
    state.barberName = context.barber_name || '';
    state.dni = context.dni || '';
    state.email = context.email || session.email || '';
    state.pages = { bookings: 1, barbers: 1, services: 1, blocks: 1 };
    await loadAll();
    if (!state.session) return;
    applyRoleUI();
    switchTab('bookings');
    els.loginView.hidden = true;
    els.appView.hidden = false;
    els.btnLogout.hidden = false;
    document.documentElement.classList.remove('has-session');
    startAgendaLiveRefresh();
  }

  function logout() {
    stopAgendaLiveRefresh();
    closeQrScanner();
    clearSession();
    document.documentElement.classList.remove('has-session');
    setSidebarOpen(false);
    state.session = null;
    state.role = null;
    state.barberId = null;
    state.barberName = '';
    state.dni = '';
    state.email = '';
    state.bookings = [];
    state.barbers = [];
    state.services = [];
    state.categories = [];
    state.blocks = [];
    state.filter = 'upcoming';
    state.search = '';
    state.busyId = null;
    state.busyBarberId = null;
    state.busyServiceId = null;
    state.busyBlockId = null;
    state.uploadingPhoto = false;
    state.confirmAttendId = null;
    state.confirmRewardId = null;
    state.confirmReferralRewardId = null;
    state.confirmBlockDeleteId = null;
    state.editPhoneBookingId = null;
    state.loyalty = {};
    state.referrals = {};
    state.tab = 'bookings';
    state.selectedServiceBarber = null;
    state.serviceCategory = 'all';
    state.selectedBlockBarber = null;
    state.editingBarberId = null;
    state.editingServiceId = null;
    state.pages = { bookings: 1, barbers: 1, services: 1, blocks: 1 };
    [els.barberFormScreen, els.serviceFormScreen, els.blockFormScreen].forEach((screen) => { if (screen) screen.hidden = true; });
    document.body.classList.remove('role-admin', 'role-barber', 'sidebar-open');
    els.appView.hidden = true;
    els.loginView.hidden = false;
    els.btnLogout.hidden = true;
    els.loginForm.reset();
    restoreRememberedCredentials();
    els.searchInput.value = '';
    els.agendaList.innerHTML = '';
    els.barbersList.innerHTML = '';
    els.servicesList.innerHTML = '';
    els.blocksList.innerHTML = '';
    if (els.bookingsPager) els.bookingsPager.innerHTML = '';
    if (els.barbersPager) els.barbersPager.innerHTML = '';
    if (els.servicesPager) els.servicesPager.innerHTML = '';
    if (els.blocksPager) els.blocksPager.innerHTML = '';
    els.agendaTitle.textContent = 'Citas';
    els.dashMicro.textContent = 'Panel privado';
    els.filters.forEach((button) => {
      const active = button.dataset.filter === 'upcoming';
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    els.tabs.forEach((button) => {
      const active = button.dataset.tab === 'bookings';
      button.classList.toggle('is-active', active);
      button.hidden = false;
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    els.tabPanels.forEach((panel) => { panel.hidden = panel.id !== 'bookingsTab'; });
    hideLoginError();
  }

  function bindEvents() {
    if (els.togglePassword) {
      els.togglePassword.addEventListener('click', () => {
        setPasswordVisibility(els.loginPassword.type === 'password');
      });
    }
    if (els.rememberCredentials) {
      els.rememberCredentials.addEventListener('change', () => {
        if (!els.rememberCredentials.checked) clearRememberedCredentials();
      });
    }
    els.loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = els.loginEmail.value.trim();
      const password = els.loginPassword.value;
      hideLoginError();
      if (!email || !password) {
        showLoginError('Ingresa tu correo y contraseña.');
        return;
      }
      els.loginBtn.disabled = true;
      els.loginBtn.textContent = 'Ingresando…';
      try {
        const session = await login(email, password);
        if (els.rememberCredentials && els.rememberCredentials.checked) {
          saveRememberedCredentials(email);
        } else {
          clearRememberedCredentials();
        }
        els.loginPassword.value = '';
        setPasswordVisibility(false);
        await enterApp(session);
      } catch (error) {
        if (error && error.forbidden) {
          showLoginError('Tu cuenta no tiene acceso al panel de agenda. Usa una cuenta de administrador o barbero.');
        } else {
          showLoginError('DNI/correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.');
        }
        els.loginPassword.focus();
      } finally {
        els.loginBtn.disabled = false;
        els.loginBtn.textContent = 'Ingresar';
      }
    });

    els.btnLogout.addEventListener('click', logout);
    if (els.btnScanQr) els.btnScanQr.addEventListener('click', openQrScanner);
    if (els.qrScannerClose) els.qrScannerClose.addEventListener('click', closeQrScanner);
    if (els.qrScannerDialog) {
      els.qrScannerDialog.addEventListener('click', (event) => {
        if (event.target === els.qrScannerDialog) closeQrScanner();
      });
      els.qrScannerDialog.addEventListener('close', stopQrCamera);
    }
    if (els.qrScanAgain) {
      els.qrScanAgain.addEventListener('click', () => {
        resetQrScannerUI();
        startQrCamera();
      });
    }
    if (els.qrManualForm) {
      els.qrManualForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const value = els.qrManualInput ? els.qrManualInput.value : '';
        if (!value.trim()) return;
        processQrToken(value);
      });
    }
    if (els.bootRetry) els.bootRetry.addEventListener('click', () => window.location.reload());

    els.btnRefresh.addEventListener('click', async () => {
      els.btnRefresh.disabled = true;
      await loadAll();
      if (state.role) applyRoleUI();
      els.btnRefresh.disabled = false;
      showToast('Datos actualizados.');
    });

    els.tabs.forEach((button) => {
      button.addEventListener('click', () => switchTab(button.dataset.tab));
    });

    const pagerBindings = [
      [els.bookingsPager, 'bookings', render],
      [els.barbersPager, 'barbers', renderBarbers],
      [els.servicesPager, 'services', renderServicesAdmin],
      [els.blocksPager, 'blocks', renderBlocks]
    ];
    pagerBindings.forEach(([container, key, renderFn]) => {
      if (!container) return;
      container.addEventListener('click', (event) => {
        const button = event.target.closest('[data-page]');
        if (!button || button.disabled) return;
        const page = Number(button.dataset.page);
        if (!Number.isFinite(page)) return;
        state.pages[key] = page;
        if (key === 'bookings') { state.confirmAttendId = null; state.confirmRewardId = null; state.editPhoneBookingId = null; }
        if (key === 'blocks') { state.confirmBlockDeleteId = null; }
        renderFn();
      });
    });

    els.filters.forEach((button) => {
      button.addEventListener('click', () => {
        state.filter = button.dataset.filter;
        state.pages.bookings = 1;
        state.confirmAttendId = null;
        state.confirmRewardId = null;
        state.editPhoneBookingId = null;
        els.filters.forEach((item) => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        render();
      });
    });

    els.searchInput.addEventListener('input', () => {
      state.search = els.searchInput.value;
      state.pages.bookings = 1;
      state.confirmAttendId = null;
      state.confirmRewardId = null;
      state.editPhoneBookingId = null;
      render();
    });

    els.agendaList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      const bookingId = button.dataset.id;
      if (action === 'toggle') {
        toggleBooking(bookingId);
      } else if (action === 'attend-ask') {
        state.confirmAttendId = bookingId;
        state.confirmRewardId = null;
        state.confirmReferralRewardId = null;
        state.editPhoneBookingId = null;
        render();
        const confirm = els.agendaList.querySelector('[data-action="attend-confirm"]');
        if (confirm) confirm.focus({ preventScroll: true });
      } else if (action === 'attend-dismiss') {
        state.confirmAttendId = null;
        render();
        const ask = Array.from(els.agendaList.querySelectorAll('[data-action="attend-ask"]'))
          .find((item) => item.dataset.id === bookingId);
        if (ask) ask.focus({ preventScroll: true });
      } else if (action === 'attend-confirm') {
        markBookingAttended(bookingId);
      } else if (action === 'reward-ask') {
        state.confirmRewardId = bookingId;
        state.confirmAttendId = null;
        state.confirmReferralRewardId = null;
        state.editPhoneBookingId = null;
        render();
        const confirm = els.agendaList.querySelector('[data-action="reward-confirm"]');
        if (confirm) confirm.focus({ preventScroll: true });
      } else if (action === 'reward-dismiss') {
        state.confirmRewardId = null;
        render();
        const ask = Array.from(els.agendaList.querySelectorAll('[data-action="reward-ask"]'))
          .find((item) => item.dataset.id === bookingId);
        if (ask) ask.focus({ preventScroll: true });
      } else if (action === 'reward-confirm') {
        redeemLoyaltyReward(bookingId);
      } else if (action === 'ref-reward-ask') {
        state.confirmReferralRewardId = bookingId;
        state.confirmAttendId = null;
        state.confirmRewardId = null;
        state.editPhoneBookingId = null;
        render();
        const confirm = els.agendaList.querySelector('[data-action="ref-reward-confirm"]');
        if (confirm) confirm.focus({ preventScroll: true });
      } else if (action === 'ref-reward-dismiss') {
        state.confirmReferralRewardId = null;
        render();
        const ask = Array.from(els.agendaList.querySelectorAll('[data-action="ref-reward-ask"]'))
          .find((item) => item.dataset.id === bookingId);
        if (ask) ask.focus({ preventScroll: true });
      } else if (action === 'ref-reward-confirm') {
        redeemReferralReward(bookingId);
      } else if (action === 'phone-ask') {
        state.editPhoneBookingId = bookingId;
        state.confirmAttendId = null;
        state.confirmRewardId = null;
        state.confirmReferralRewardId = null;
        render();
        const input = els.agendaList.querySelector(`[data-phone-input="${CSS.escape(bookingId)}"]`);
        if (input) { input.focus({ preventScroll: true }); input.select(); }
      } else if (action === 'phone-dismiss') {
        state.editPhoneBookingId = null;
        render();
        const ask = Array.from(els.agendaList.querySelectorAll('[data-action="phone-ask"]'))
          .find((item) => item.dataset.id === bookingId);
        if (ask) ask.focus({ preventScroll: true });
      } else if (action === 'phone-save') {
        updateClientPhone(bookingId);
      }
    });

    /* Barberos */
    els.btnNewBarber.addEventListener('click', () => openBarberForm());
    if (els.btnCopyBarberLink) {
      els.btnCopyBarberLink.addEventListener('click', async () => {
        const url = buildBarberBookingUrl(state.barberId);
        const ok = await copyAgendaText(url);
        showToast(ok ? 'Link personal copiado.' : url);
      });
    }
    if (els.btnEditBarberSchedule) els.btnEditBarberSchedule.addEventListener('click', () => openBarberForm(state.barberId));
    els.barberBack.addEventListener('click', closeBarberForm);
    els.barberCancel.addEventListener('click', closeBarberForm);
    els.barberDni.addEventListener('input', () => {
      const digits = els.barberDni.value.replace(/\D/g, '').slice(0, 8);
      if (els.barberDni.value !== digits) els.barberDni.value = digits;
    });
    els.barberForm.addEventListener('submit', saveBarber);
    els.barbersList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-barber-action]');
      if (!button) return;
      if (button.dataset.barberAction === 'edit') openBarberForm(button.dataset.id);
      else if (button.dataset.barberAction === 'toggle') toggleBarber(button.dataset.id);
    });
    els.scheduleRows.addEventListener('change', (event) => {
      const checkbox = event.target.closest('[data-day-toggle]');
      if (!checkbox) return;
      const row = checkbox.closest('.schedule-row');
      const times = row.querySelector('.schedule-times');
      const enabled = checkbox.checked;
      times.classList.toggle('is-off', !enabled);
      times.querySelectorAll('input').forEach((input) => { input.disabled = !enabled; });
    });
    els.barberPhotoPreview.addEventListener('error', () => {
      if (!els.barberPhotoPreview.src.endsWith('assets/img/logo.png')) els.barberPhotoPreview.src = 'assets/img/logo.png';
    });
    els.barberPhotoFile.addEventListener('change', () => {
      uploadBarberPhoto(els.barberPhotoFile.files && els.barberPhotoFile.files[0]);
    });

    /* Servicios */
    els.serviceBarberSelect.addEventListener('change', () => {
      state.selectedServiceBarber = els.serviceBarberSelect.value;
      state.serviceCategory = 'all';
      state.pages.services = 1;
      closeServiceForm();
      renderServicesAdmin();
    });
    if (els.serviceCategoryFilters) {
      els.serviceCategoryFilters.addEventListener('click', (event) => {
        const button = event.target.closest('[data-service-category]');
        if (!button) return;
        state.serviceCategory = button.dataset.serviceCategory;
        state.pages.services = 1;
        renderServicesAdmin();
        const active = Array.from(els.serviceCategoryFilters.querySelectorAll('.category-filter'))
          .find((item) => item.dataset.serviceCategory === state.serviceCategory);
        if (active) active.focus({ preventScroll: true });
      });
    }
    els.btnNewService.addEventListener('click', () => openServiceForm());
    els.serviceBack.addEventListener('click', closeServiceForm);
    els.serviceCancel.addEventListener('click', closeServiceForm);
    els.serviceForm.addEventListener('submit', saveService);
    els.servicesList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-service-action]');
      if (!button) return;
      if (button.dataset.serviceAction === 'edit') openServiceForm(button.dataset.id);
      else if (button.dataset.serviceAction === 'toggle') toggleService(button.dataset.id);
    });

    /* Descansos */
    els.blockBarberSelect.addEventListener('change', () => {
      state.selectedBlockBarber = els.blockBarberSelect.value;
      state.pages.blocks = 1;
      state.confirmBlockDeleteId = null;
      closeBlockForm();
      renderBlocks();
    });
    els.btnNewBlock.addEventListener('click', openBlockForm);
    els.blockBack.addEventListener('click', closeBlockForm);
    els.blockCancel.addEventListener('click', closeBlockForm);
    els.blockType.addEventListener('change', syncBlockTypeUI);
    els.blockForm.addEventListener('submit', saveBlock);
    els.blocksList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-block-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.blockAction;
      const blockId = button.dataset.id;
      if (action === 'ask-delete' || action === 'delete') {
        state.confirmBlockDeleteId = blockId;
        renderBlocks();
        const confirmBtn = els.blocksList.querySelector('[data-block-action="confirm-delete"]');
        if (confirmBtn) confirmBtn.focus({ preventScroll: true });
      } else if (action === 'dismiss-delete') {
        state.confirmBlockDeleteId = null;
        renderBlocks();
        const askBtn = Array.from(els.blocksList.querySelectorAll('[data-block-action="ask-delete"]'))
          .find((item) => item.dataset.id === blockId);
        if (askBtn) askBtn.focus({ preventScroll: true });
      } else if (action === 'confirm-delete') {
        deleteBlock(blockId);
      }
    });

    /* Sidebar responsive */
    if (els.sidebarToggle) {
      els.sidebarToggle.addEventListener('click', () => {
        setSidebarOpen(!els.sidebar.classList.contains('is-open'));
      });
    }
    if (els.sidebarClose) els.sidebarClose.addEventListener('click', () => setSidebarOpen(false));
    if (els.sidebarScrim) els.sidebarScrim.addEventListener('click', () => setSidebarOpen(false));
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (document.body.classList.contains('sidebar-open')) { setSidebarOpen(false); return; }
      const openScreen = document.querySelector('.form-view:not([hidden])');
      if (openScreen) {
        const back = openScreen.querySelector('.form-back');
        if (back) back.click();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.session) {
        runAgendaLiveRefresh();
      }
    });
  }

  async function init() {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      document.documentElement.classList.remove('has-session');
      restoreRememberedCredentials();
      els.loginView.hidden = false;
      showLoginError('Falta configurar la conexión con Supabase.');
      return;
    }
    bindEvents();
    const saved = loadSession();
    if (saved && saved.access_token) {
      state.session = saved;
      try {
        await enterApp(saved);
        return;
      } catch (error) {
        if (error && error.forbidden) {
          clearSession();
          state.session = null;
          document.documentElement.classList.remove('has-session');
          restoreRememberedCredentials();
          els.loginView.hidden = false;
          showLoginError('Tu cuenta no tiene acceso al panel de agenda.');
          return;
        }
        if (error && error.unauthorized) {
          clearSession();
          state.session = null;
          document.documentElement.classList.remove('has-session');
          restoreRememberedCredentials();
          els.loginView.hidden = false;
          showLoginError('Tu sesión expiró. Ingresa nuevamente.');
          return;
        }
        showBootError();
        return;
      }
    }
    document.documentElement.classList.remove('has-session');
    restoreRememberedCredentials();
    els.loginView.hidden = false;
  }

  init();
})();
