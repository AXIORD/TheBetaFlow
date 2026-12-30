(() => {
  'use strict';

  /* =========================================================
     Utilidades
     ========================================================= */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad2 = (value) => String(value).padStart(2, '0');
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SERVICE_ICONS = ['scissors', 'clipper', 'beard', 'razor', 'sparkles', 'eye', 'users', 'palette'];

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function safeIcon(icon) {
    return SERVICE_ICONS.includes(icon) ? icon : 'scissors';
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

  const TIME_ZONE = 'America/Lima';

  function limaDateKey(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  }

  const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const WEEKDAYS_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
  const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

  function toDateKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function parseDateKey(key) {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }

  function addDays(date, amount) {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    copy.setDate(copy.getDate() + amount);
    return copy;
  }

  function formatTime12(hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const suffix = hours >= 12 ? 'p. m.' : 'a. m.';
    const hour12 = hours % 12 || 12;
    return `${hour12}:${pad2(minutes)} ${suffix}`;
  }

  function formatDuration(totalMinutes) {
    if (totalMinutes < 60) return `${totalMinutes} min`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
  }

  function formatLongDate(key) {
    const date = parseDateKey(key);
    const text = `${WEEKDAYS_LONG[date.getDay()]} ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]}`;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function formatShortDate(key) {
    const date = parseDateKey(key);
    return `${WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()].toLowerCase()}`;
  }

  function shortHour(hhmm) {
    const [hours, minutes] = hhmm.split(':');
    return minutes === '00' ? String(Number(hours)) : `${Number(hours)}:${minutes}`;
  }

  function firstName(name) {
    return String(name).split(' ')[0];
  }

  /* =========================================================
     Datos: barberos, servicios y horarios
     ========================================================= */
  const DEFAULT_SERVICE_CATEGORIES = [
    { id: 'cortes', name: 'Cortes', sort_order: 1 },
    { id: 'combos', name: 'Combos', sort_order: 2 },
    { id: 'barba', name: 'Barba y cejas', sort_order: 3 },
    { id: 'color', name: 'Color y estilo', sort_order: 4 }
  ];
  let SERVICE_CATEGORIES = DEFAULT_SERVICE_CATEGORIES.slice();

  const FALLBACK_SERVICE_CATEGORY = {
    'mateo/clasico': 'cortes',
    'mateo/degradado': 'cortes',
    'mateo/corte-barba': 'combos',
    'mateo/ritual': 'barba',
    'mateo/padre-hijo': 'combos',
    'thiago/taper': 'cortes',
    'thiago/mid-fade': 'cortes',
    'thiago/crop-lineas': 'cortes',
    'thiago/barba-urbana': 'combos',
    'thiago/freestyle': 'color',
    'bruno/clasico-raya': 'cortes',
    'bruno/caballero': 'combos',
    'bruno/navaja': 'barba',
    'bruno/pompadour': 'cortes',
    'bruno/ritual-completo': 'combos',
    'diego/rizos': 'cortes',
    'diego/mid-fade-linea': 'cortes',
    'diego/corte-barba': 'combos',
    'diego/cejas': 'barba',
    'diego/completo': 'combos',
    'luca/texturizado': 'cortes',
    'luca/shag-mullet': 'cortes',
    'luca/barba-creativa': 'combos',
    'luca/color': 'color',
    'luca/asesoria': 'color'
  };

  const BARBERS = [
    {
      id: 'mateo',
      name: 'Mateo Ríos',
      role: 'Master Barber · Fundador',
      specialty: 'Fades & barba clásica',
      tag: 'Fundador',
      photo: 'assets/img/barber-mateo.jpg',
      rating: 4.9,
      reviews: 312,
      experience: 9,
      scheduleSummary: 'Mar – Jue 10:00–20:00 · Vie 10:00–21:00 · Sáb 09:00–18:00',
      schedule: {
        0: null, 1: null,
        2: { open: '10:00', close: '20:00' }, 3: { open: '10:00', close: '20:00' }, 4: { open: '10:00', close: '20:00' },
        5: { open: '10:00', close: '21:00' }, 6: { open: '09:00', close: '18:00' }
      },
      services: [
        { id: 'clasico', name: 'Corte clásico a tijera', desc: 'Diseño a medida, lavado y peinado con acabado natural.', duration: 40, price: 45, icon: 'scissors', tag: 'Favorito' },
        { id: 'degradado', name: 'Degradado de precisión', desc: 'Fade alto, medio o bajo con transiciones impecables.', duration: 45, price: 55, icon: 'clipper', tag: 'Más pedido' },
        { id: 'corte-barba', name: 'Corte + perfilado de barba', desc: 'Corte a medida y barba esculpida con navaja y toalla caliente.', duration: 65, price: 75, icon: 'beard' },
        { id: 'ritual', name: 'Ritual de afeitado', desc: 'Navaja, espuma caliente, bálsamo y masaje facial.', duration: 50, price: 60, icon: 'razor' },
        { id: 'padre-hijo', name: 'Corte padre e hijo', desc: 'Dos cortes completos en una misma cita, cada uno con su estilo.', duration: 70, price: 80, icon: 'users' }
      ]
    },
    {
      id: 'thiago',
      name: 'Thiago Vargas',
      role: 'Barbero urbano',
      specialty: 'Fades & texturas',
      tag: 'Nuevo flow',
      photo: 'assets/img/barber-thiago.jpg',
      rating: 4.8,
      reviews: 186,
      experience: 5,
      scheduleSummary: 'Lun – Vie 11:00–21:00 · Sáb 10:00–19:00',
      schedule: {
        0: null,
        1: { open: '11:00', close: '21:00' }, 2: { open: '11:00', close: '21:00' }, 3: { open: '11:00', close: '21:00' }, 4: { open: '11:00', close: '21:00' }, 5: { open: '11:00', close: '21:00' },
        6: { open: '10:00', close: '19:00' }
      },
      services: [
        { id: 'taper', name: 'Taper fade', desc: 'Degradado suave en patillas y nuca, ideal para un look limpio.', duration: 35, price: 40, icon: 'clipper' },
        { id: 'mid-fade', name: 'Mid fade texturizado', desc: 'Degradado medio con textura arriba y acabado mate.', duration: 45, price: 50, icon: 'clipper', tag: 'Más pedido' },
        { id: 'crop-lineas', name: 'Crop + diseño de líneas', desc: 'Corte crop con líneas a navaja y detalles a medida.', duration: 50, price: 55, icon: 'scissors', tag: 'Trend' },
        { id: 'barba-urbana', name: 'Corte + barba urbana', desc: 'Fade limpio y barba desvanecida con contorno definido.', duration: 60, price: 70, icon: 'beard' },
        { id: 'freestyle', name: 'Freestyle personalizado', desc: 'Diseño libre de líneas y texturas. Trae tu idea y la aterrizamos.', duration: 55, price: 65, icon: 'sparkles' }
      ]
    },
    {
      id: 'bruno',
      name: 'Bruno Salazar',
      role: 'Maestro barbero',
      specialty: 'Clásicos & navaja',
      tag: 'Navaja de oro',
      photo: 'assets/img/barber-bruno.jpg',
      rating: 5.0,
      reviews: 241,
      experience: 16,
      scheduleSummary: 'Mar – Sáb 09:00–18:00',
      schedule: {
        0: null, 1: null,
        2: { open: '09:00', close: '18:00' }, 3: { open: '09:00', close: '18:00' }, 4: { open: '09:00', close: '18:00' }, 5: { open: '09:00', close: '18:00' }, 6: { open: '09:00', close: '18:00' }
      },
      services: [
        { id: 'clasico-raya', name: 'Corte clásico con raya', desc: 'Tijera, máquina y peinado con raya marcada al estilo de siempre.', duration: 40, price: 45, icon: 'scissors' },
        { id: 'caballero', name: 'Corte + barba de caballero', desc: 'Corte tradicional y barba esculpida con aceites calientes.', duration: 65, price: 75, icon: 'beard', tag: 'Favorito' },
        { id: 'navaja', name: 'Afeitado a navaja', desc: 'Espuma caliente, navaja, piedra de alumbre y bálsamo calmante.', duration: 45, price: 55, icon: 'razor', tag: 'Clásico' },
        { id: 'pompadour', name: 'Pompadour & peinado clásico', desc: 'Volumen, fijación y brillo para un peinado de revista.', duration: 45, price: 50, icon: 'sparkles' },
        { id: 'ritual-completo', name: 'Ritual completo Bruno', desc: 'Corte, barba y afeitado a navaja con toalla caliente y masaje.', duration: 80, price: 95, icon: 'sparkles' }
      ]
    },
    {
      id: 'diego',
      name: 'Diego Herrera',
      role: 'Especialista en fades',
      specialty: 'Rizos, fades & línea',
      tag: 'Rizos & fades',
      photo: 'assets/img/barber-diego.jpg',
      rating: 4.9,
      reviews: 208,
      experience: 7,
      scheduleSummary: 'Lun – Vie 10:00–20:00 · Sáb 09:00–17:00',
      schedule: {
        0: null,
        1: { open: '10:00', close: '20:00' }, 2: { open: '10:00', close: '20:00' }, 3: { open: '10:00', close: '20:00' }, 4: { open: '10:00', close: '20:00' }, 5: { open: '10:00', close: '20:00' },
        6: { open: '09:00', close: '17:00' }
      },
      services: [
        { id: 'rizos', name: 'Corte para cabello rizado', desc: 'Corte en seco para rizos, con forma, volumen y movimiento.', duration: 45, price: 50, icon: 'scissors', tag: 'Especialidad' },
        { id: 'mid-fade-linea', name: 'Mid fade + línea', desc: 'Degradado medio con línea definida y acabado limpio.', duration: 45, price: 55, icon: 'clipper' },
        { id: 'corte-barba', name: 'Corte + barba', desc: 'Corte a medida y barba perfilada con acabado natural.', duration: 60, price: 70, icon: 'beard' },
        { id: 'cejas', name: 'Diseño de cejas', desc: 'Perfilado y limpieza de cejas para enmarcar tu mirada.', duration: 20, price: 20, icon: 'eye', tag: 'Express' },
        { id: 'completo', name: 'Servicio completo', desc: 'Corte, barba y diseño de cejas. Sale renovado de pies a cabeza.', duration: 75, price: 85, icon: 'sparkles', tag: 'Más pedido' }
      ]
    },
    {
      id: 'luca',
      name: 'Luca Mendoza',
      role: 'Barbero creativo',
      specialty: 'Cortes de autor & color',
      tag: 'Cortes de autor',
      photo: 'assets/img/barber-luca.jpg',
      rating: 4.8,
      reviews: 154,
      experience: 6,
      scheduleSummary: 'Mié – Dom 12:00–21:00',
      schedule: {
        0: { open: '12:00', close: '21:00' }, 1: null, 2: null,
        3: { open: '12:00', close: '21:00' }, 4: { open: '12:00', close: '21:00' }, 5: { open: '12:00', close: '21:00' }, 6: { open: '12:00', close: '21:00' }
      },
      services: [
        { id: 'texturizado', name: 'Corte texturizado en capas', desc: 'Capas y movimiento para un look relajado y con carácter.', duration: 45, price: 50, icon: 'scissors' },
        { id: 'shag-mullet', name: 'Shag / mullet moderno', desc: 'Corte de autor con capas rebeldes y degradado suave.', duration: 50, price: 60, icon: 'clipper', tag: 'Trend' },
        { id: 'barba-creativa', name: 'Corte + barba creativa', desc: 'Corte a medida y barba con forma y textura a tu estilo.', duration: 70, price: 80, icon: 'beard' },
        { id: 'color', name: 'Coloración o platinado', desc: 'Diseño de color, decoloración y tono con productos de cuidado.', duration: 90, price: 120, icon: 'palette', tag: 'Color' },
        { id: 'asesoria', name: 'Asesoría de imagen + corte', desc: 'Analizamos tu rostro, estilo y rutina para diseñar tu próximo look.', duration: 60, price: 70, icon: 'sparkles' }
      ]
    }
  ];

  BARBERS.forEach((barber) => {
    barber.services.forEach((service) => {
      if (!service.category) service.category = FALLBACK_SERVICE_CATEGORY[`${barber.id}/${service.id}`] || 'cortes';
    });
  });

  const DAYS_AHEAD = 12;

  function categoryLabel(id) {
    const found = SERVICE_CATEGORIES.find((item) => item.id === id);
    return found ? found.name : '';
  }

  function getCategoryGroups(services) {
    const counts = new Map();
    services.forEach((service) => {
      const id = service.category || 'cortes';
      counts.set(id, (counts.get(id) || 0) + 1);
    });
    const groups = [];
    SERVICE_CATEGORIES.forEach((category) => {
      if (counts.has(category.id)) {
        groups.push({ id: category.id, name: category.name, count: counts.get(category.id) });
        counts.delete(category.id);
      }
    });
    counts.forEach((count, id) => {
      groups.push({ id, name: categoryLabel(id) || id, count });
    });
    return groups;
  }

  function categoryChipsHtml(services, active) {
    const groups = getCategoryGroups(services);
    const all = [{ id: 'all', name: 'Todos', count: services.length }, ...groups];
    return all.map((category) => `
      <button type="button" class="category-chip${category.id === active ? ' is-active' : ''}" data-category="${escapeHtml(category.id)}" aria-pressed="${category.id === active}">
        ${escapeHtml(category.name)}<span class="category-chip__count" aria-hidden="true">${category.count}</span>
      </button>
    `).join('');
  }

  function getBarber(barberId) {
    return BARBERS.find((barber) => barber.id === barberId) || null;
  }

  /* =========================================================
     Supabase · disponibilidad y reservas
     ========================================================= */
  const SUPABASE_URL = ((window.BETA_SUPABASE && window.BETA_SUPABASE.url) || '').replace(/\/+$/, '');
  const SUPABASE_KEY = (window.BETA_SUPABASE && window.BETA_SUPABASE.publishableKey) || '';

  async function supabaseRequest(path, { method = 'GET', body, headers = {} } = {}) {
    if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('SUPABASE_NO_CONFIGURADO');
    const response = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (error) { data = text; }
    if (!response.ok) {
      const message = (data && (data.message || data.error_description || data.msg || data.error)) || `Error ${response.status}`;
      const error = new Error(message);
      error.status = response.status;
      error.details = data;
      throw error;
    }
    return data;
  }

  async function fetchAvailability(barberId, dateKey, serviceId) {
    const data = await supabaseRequest('/rest/v1/rpc/get_availability', {
      method: 'POST',
      body: { p_barber_id: barberId, p_date: dateKey, p_service_id: serviceId }
    });
    if (!Array.isArray(data)) return [];
    return data.map((row) => ({
      time: String(row.slot_time || '').slice(0, 5),
      end: String(row.end_time || '').slice(0, 5),
      minutes: Number(row.minutes) || 0
    })).filter((slot) => slot.time && slot.end);
  }

  async function createBookingRemote({ barberId, serviceId, date, time, phone, dni, customerName, useReward = false, referralCode = null, useReferralReward = false }) {
    const body = {
      p_barber_id: barberId,
      p_service_id: serviceId,
      p_date: date,
      p_start_time: time,
      p_phone: phone,
      p_dni: dni,
      p_customer_name: customerName || null,
      p_use_reward: Boolean(useReward),
      p_referral_code: referralCode || null,
      p_use_referral_reward: Boolean(useReferralReward)
    };
    try {
      return await supabaseRequest('/rest/v1/rpc/create_booking', { method: 'POST', body });
    } catch (error) {
      const msg = String((error && error.message) || '');
      if (!useReferralReward && (error && error.status === 404 || /PGRST202|Could not find the function/i.test(msg))) {
        return supabaseRequest('/rest/v1/rpc/create_booking', {
          method: 'POST',
          body: {
            p_barber_id: barberId,
            p_service_id: serviceId,
            p_date: date,
            p_start_time: time,
            p_phone: phone,
            p_dni: dni,
            p_customer_name: customerName || null,
            p_use_reward: Boolean(useReward)
          }
        });
      }
      throw error;
    }
  }

  function describeSchedule(schedule) {
    if (!schedule) return '';
    const order = [1, 2, 3, 4, 5, 6, 0];
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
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
    return parts.join(' · ');
  }

  async function loadCatalogFromSupabase() {
    try {
      const [barbersData, servicesData, categoriesData] = await Promise.all([
        supabaseRequest('/rest/v1/barbers?select=id,name,role,specialty,photo,rating,experience,schedule,tag,sort_order,active&active=eq.true&order=sort_order.asc,created_at.asc'),
        supabaseRequest('/rest/v1/services?select=*&active=eq.true&order=sort_order.asc'),
        supabaseRequest('/rest/v1/service_categories?select=id,name,sort_order&order=sort_order.asc').catch(() => null)
      ]);
      if (!Array.isArray(barbersData) || !barbersData.length) return false;
      const services = Array.isArray(servicesData) ? servicesData : [];
      if (Array.isArray(categoriesData) && categoriesData.length) {
        SERVICE_CATEGORIES = categoriesData
          .map((category) => ({ id: String(category.id), name: String(category.name || category.id), sort_order: Number(category.sort_order) || 0 }))
          .sort((a, b) => a.sort_order - b.sort_order);
      }
      const mapped = barbersData.map((barber) => ({
        id: barber.id,
        name: barber.name,
        role: barber.role,
        specialty: barber.specialty,
        tag: barber.tag || '',
        photo: isSafeMediaUrl(barber.photo) ? barber.photo : 'assets/img/logo.png',
        rating: Number(barber.rating) || 0,
        reviews: 0,
        experience: Number(barber.experience) || 0,
        schedule: barber.schedule || {},
        scheduleSummary: describeSchedule(barber.schedule || {}),
        services: services
          .filter((service) => service.barber_id === barber.id)
          .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
          .map((service) => ({
            id: service.id,
            name: service.name,
            desc: service.description,
            duration: Number(service.duration_min),
            price: Number(service.price),
            icon: safeIcon(service.icon),
            tag: service.tag || '',
            category: service.category || 'cortes'
          }))
      }));
      BARBERS.length = 0;
      BARBERS.push(...mapped);
      return true;
    } catch (error) {
      return false;
    }
  }

  function getDaysForBarber(barber) {
    const todayKey = limaDateKey();
    const todayDate = parseDateKey(todayKey);
    const tomorrowKey = toDateKey(addDays(todayDate, 1));

    return Array.from({ length: DAYS_AHEAD }, (_, index) => {
      const date = addDays(todayDate, index);
      const key = toDateKey(date);
      const schedule = barber.schedule[date.getDay()] || null;
      const open = Boolean(schedule);
      const isToday = key === todayKey;
      const isTomorrow = key === tomorrowKey;

      let label = 'Descansa';
      if (open) {
        if (isToday) label = 'Hoy';
        else if (isTomorrow) label = 'Mañana';
        else label = `${shortHour(schedule.open)}–${shortHour(schedule.close)}`;
      }

      return {
        key,
        dow: WEEKDAYS_SHORT[date.getDay()],
        day: date.getDate(),
        month: MONTHS_SHORT[date.getMonth()],
        open,
        label,
        isToday,
        schedule
      };
    });
  }

  /* =========================================================
     Sonido de clic
     ========================================================= */
  const SOUND_STORAGE_KEY = 'thebetaflow.sound';
  let clickAudio = null;
  let soundEnabled = true;

  try {
    soundEnabled = window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch (error) {
    soundEnabled = true;
  }

  function playClickSound() {
    if (!soundEnabled || !clickAudio) return;
    try {
      clickAudio.currentTime = 0;
      const playback = clickAudio.play();
      if (playback && typeof playback.catch === 'function') playback.catch(() => {});
    } catch (error) { /* El navegador puede bloquear el audio hasta la primera interacción. */ }
  }

  function initSound() {
    clickAudio = new Audio('assets/audio/click.mp3');
    clickAudio.preload = 'auto';
    clickAudio.volume = 0.5;

    const toggle = $('#soundToggle');
    const syncToggle = () => {
      if (!toggle) return;
      toggle.textContent = soundEnabled ? 'Sonido: activado' : 'Sonido: desactivado';
      toggle.setAttribute('aria-pressed', String(soundEnabled));
    };
    syncToggle();

    if (toggle) {
      toggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        try {
          window.localStorage.setItem(SOUND_STORAGE_KEY, soundEnabled ? 'on' : 'off');
        } catch (error) { /* sin persistencia */ }
        syncToggle();
        if (soundEnabled) playClickSound();
      });
    }

    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element
        ? event.target.closest('button, a[href], [role="button"], label, [data-sound]')
        : null;
      if (!target || target.id === 'soundToggle') return;
      playClickSound();
    });
  }

  /* =========================================================
     Intro · liquid fill monocromo
     ========================================================= */
  const SPLASH_HOLD = 480;
  const SPLASH_DURATION = prefersReducedMotion ? 450 : 2350;
  const SPLASH_TOP = 1.18;
  const SPLASH_RANGE = 1.44;

  const splash = $('#splash');
  const splashStage = $('#splashStage');
  const splashWavePath = $('#liquidWavePath');
  const splashWaveLine = $('#splashWaveLine');
  const splashPercent = $('#splashPercent');
  const splashBar = $('#splashBar');
  const splashStatus = $('#splashStatus');
  const skipSplash = $('#skipSplash');
  const site = $('#site');

  let splashLeaving = false;
  let splashAnimation = 0;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function waveY(x, level, seconds) {
    if (prefersReducedMotion) return level;
    return (
      level +
      0.024 * Math.sin((x * 1.45 - seconds * 0.62) * Math.PI * 2) +
      0.01 * Math.sin((x * 3.0 + seconds * 0.9) * Math.PI * 2) +
      0.004 * Math.sin((x * 5.2 - seconds * 1.3) * Math.PI * 2)
    );
  }

  function buildLiquidPaths(level, seconds) {
    const steps = 44;
    let clip = '';
    let line = '';
    for (let i = 0; i <= steps; i += 1) {
      const x = i / steps;
      const y = waveY(x, level, seconds);
      clip += `${i === 0 ? 'M' : 'L'} ${x.toFixed(4)} ${y.toFixed(4)} `;
      line += `${i === 0 ? 'M' : 'L'} ${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)} `;
    }
    return { clip: `${clip}L 1 1.35 L 0 1.35 Z`, line };
  }

  function drawSplash(level, seconds) {
    const paths = buildLiquidPaths(level, seconds);
    splashWavePath.setAttribute('d', paths.clip);
    splashWaveLine.setAttribute('d', paths.line);
    const progress = clamp((SPLASH_TOP - level) / SPLASH_RANGE, 0, 1);
    splashPercent.textContent = `${Math.round(progress * 100)}%`;
    splashBar.style.width = `${progress * 100}%`;
    splashWaveLine.style.opacity = String(clamp((level + 0.2) / 0.08, 0, 1));
    return Math.round(progress * 100);
  }

  function finishSplash() {
    if (splashLeaving) return;
    splashLeaving = true;
    cancelAnimationFrame(splashAnimation);
    skipSplash.disabled = true;
    if (site) {
      site.inert = false;
      site.removeAttribute('inert');
    }
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    splash.classList.add('is-leaving');
    window.setTimeout(() => {
      splash.hidden = true;
      maybeOpenPromo();
    }, prefersReducedMotion ? 60 : 800);
  }

  function runSplash(now) {
    if (splashLeaving) return;
    if (!runSplash.startedAt) runSplash.startedAt = now;
    const elapsed = now - runSplash.startedAt;
    const t = clamp(elapsed / SPLASH_DURATION, 0, 1);
    const level = SPLASH_TOP - SPLASH_RANGE * easeInOutCubic(t);
    const percent = drawSplash(level, elapsed / 1000);
    if (percent > 70) splashStatus.textContent = 'Buscando tu mejor ángulo';
    else if (percent > 35) splashStatus.textContent = 'Llenando el flow';
    if (t < 1) {
      splashAnimation = requestAnimationFrame(runSplash);
      return;
    }
    drawSplash(SPLASH_TOP - SPLASH_RANGE, elapsed / 1000);
    splashStage.classList.add('is-full');
    splashStatus.textContent = 'Tu flow está listo';
    splashPercent.textContent = '100%';
    splashBar.style.width = '100%';
    splashWaveLine.style.opacity = '0';
    window.setTimeout(finishSplash, prefersReducedMotion ? 320 : SPLASH_HOLD);
  }

  function initSplash() {
    skipSplash.addEventListener('click', finishSplash);
    if (prefersReducedMotion) {
      drawSplash(SPLASH_TOP - SPLASH_RANGE, 0);
      splashStage.classList.add('is-full');
      splashStatus.textContent = 'Tu flow está listo';
      splashPercent.textContent = '100%';
      splashWaveLine.style.opacity = '0';
      window.setTimeout(finishSplash, 650);
      return;
    }
    const logo = $('.splash__logo');
    const waitForLogo = logo && typeof logo.decode === 'function' ? logo.decode().catch(() => {}) : Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 550));
    Promise.race([waitForLogo, timeout]).then(() => {
      if (!splashLeaving) splashAnimation = requestAnimationFrame(runSplash);
    });
  }

  /* =========================================================
     Barra superior y menú
     ========================================================= */
  const topbarEl = $('#siteHeader');
  const menuEl = $('#siteMenu');
  const menuScrimEl = $('#menuScrim');
  const menuToggleEl = $('#menuToggle');
  const bottomNavCardEl = $('#bottomNavCard');
  const menuCloseEl = $('#menuClose');
  const menuBookEl = $('#menuBook');
  const menuRegions = [topbarEl, $('main'), $('.footer'), $('#bottomNav')];

  function setMenuToggleState(expanded) {
    const val = expanded ? 'true' : 'false';
    const label = expanded ? 'Cerrar mi tarjeta' : 'Abrir mi tarjeta';
    if (menuToggleEl) {
      menuToggleEl.setAttribute('aria-expanded', val);
      menuToggleEl.setAttribute('aria-label', label);
    }
    if (bottomNavCardEl) {
      bottomNavCardEl.setAttribute('aria-expanded', val);
    }
  }

  function closeMenu({ returnFocus = false } = {}) {
    if (!menuEl || !menuEl.classList.contains('is-open')) return;
    menuEl.classList.remove('is-open');
    menuEl.setAttribute('aria-hidden', 'true');
    if (menuScrimEl) menuScrimEl.classList.remove('is-open');
    setMenuToggleState(false);
    menuRegions.forEach((region) => { if (region) region.inert = false; });
    document.body.classList.remove('menu-open');
    syncClientLivePolling();
    if (returnFocus) {
      const target = (menuToggleEl && menuToggleEl.offsetParent !== null) ? menuToggleEl : bottomNavCardEl;
      if (target) target.focus({ preventScroll: true });
    }
  }

  function openMenu() {
    menuEl.classList.add('is-open');
    menuEl.setAttribute('aria-hidden', 'false');
    if (menuScrimEl) menuScrimEl.classList.add('is-open');
    setMenuToggleState(true);
    menuRegions.forEach((region) => { if (region) region.inert = true; });
    document.body.classList.add('menu-open');
    syncClientLivePolling();
    window.setTimeout(() => {
      if (!menuEl.classList.contains('is-open')) return;
      playCardEntrance(homeCardEls.mount);
      const focusTarget = $('#menuClose', menuEl);
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }, 60);
  }

  function initBottomNavSpy() {
    const links = $$('.bottom-nav__item[data-nav]');
    if (!links.length) return;
    const setActive = (key) => {
      links.forEach((el) => el.classList.toggle('is-active', el.dataset.nav === key));
    };
    const pricesSection = $('#tarifario');
    if ('IntersectionObserver' in window && pricesSection) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          setActive(entry.isIntersecting ? 'tarifario' : 'inicio');
        });
      }, { rootMargin: '-35% 0px -45% 0px', threshold: 0.01 });
      io.observe(pricesSection);
    }
    links.forEach((link) => {
      link.addEventListener('click', () => {
        closeMenu();
        setActive(link.dataset.nav);
      });
    });
  }

  function initHeader() {
    const toggle = () => {
      if (menuEl.classList.contains('is-open')) closeMenu({ returnFocus: true });
      else openMenu();
    };
    if (menuToggleEl) menuToggleEl.addEventListener('click', toggle);
    if (bottomNavCardEl) bottomNavCardEl.addEventListener('click', toggle);
    menuCloseEl.addEventListener('click', () => closeMenu({ returnFocus: true }));
    if (menuScrimEl) menuScrimEl.addEventListener('click', () => closeMenu({ returnFocus: true }));
    $$('.menu__link', menuEl).forEach((link) => link.addEventListener('click', () => closeMenu()));
    menuBookEl.addEventListener('click', () => {
      closeMenu();
      openBooking(BARBERS[activeIndex].id);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuEl.classList.contains('is-open')) closeMenu({ returnFocus: true });
    });
    initBottomNavSpy();
    let ticking = false;
    const onScroll = () => {
      topbarEl.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(onScroll);
    }, { passive: true });
    onScroll();
  }

  function initReveals() {
    const elements = $$('.reveal');
    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      elements.forEach((element) => element.classList.add('in-view'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    elements.forEach((element) => observer.observe(element));
  }

  /* =========================================================
     Hero · carrusel de barberos + tarifario dinámico
     ========================================================= */
  const heroEl = $('.hero');
  const lineupEl = $('#lineup');
  const numsEl = $('#barberNums');
  const countEl = $('#carouselCount');
  const heroNameEl = $('#heroBarberName');
  const heroRoleEl = $('#heroBarberRole');
  const heroMetaEl = $('#heroBarberMeta');
  const heroBookBtn = $('#heroBookBtn');
  const priceListEl = $('#priceList');
  const priceFiltersEl = $('#priceFilters');
  const pricesBarberLabel = $('#pricesBarberLabel');

  let activeIndex = 0;
  let priceCategory = 'all';
  let lineupDrag = null;
  let suppressLineupClick = false;
  let suppressLineupTimer = 0;

  function cardOffset(index, active, total) {
    let diff = index - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  }

  function renderPriceList() {
    const barber = BARBERS[activeIndex];
    pricesBarberLabel.textContent = `Precios de ${barber.name}.`;
    const services = barber.services || [];
    if (!services.length) {
      if (priceFiltersEl) {
        priceFiltersEl.hidden = true;
        priceFiltersEl.innerHTML = '';
      }
      priceListEl.innerHTML = '<p class="price-empty">Este barbero aún no tiene servicios publicados. Elige otro barbero o vuelve pronto.</p>';
      return;
    }
    const groups = getCategoryGroups(services);
    if (priceCategory !== 'all' && !groups.some((group) => group.id === priceCategory)) priceCategory = 'all';
    if (priceFiltersEl) {
      const showFilters = groups.length > 1;
      priceFiltersEl.hidden = !showFilters;
      priceFiltersEl.innerHTML = showFilters ? categoryChipsHtml(services, priceCategory) : '';
    }
    const visible = priceCategory === 'all'
      ? services
      : services.filter((service) => (service.category || 'cortes') === priceCategory);
    if (!visible.length) {
      priceListEl.innerHTML = '<p class="price-empty">No hay servicios en esta categoría.</p>';
      return;
    }
    priceListEl.innerHTML = visible.map((service, index) => `
      <button type="button" class="price-row" data-service="${escapeHtml(service.id)}" style="--i:${index}">
        <span class="price-row__icon" aria-hidden="true"><svg class="icon"><use href="#i-${safeIcon(service.icon)}"></use></svg></span>
        <span class="price-row__main">
          <span class="price-row__cat">${escapeHtml(categoryLabel(service.category) || '')}</span>
          <span class="price-row__name display">${escapeHtml(service.name)}</span>
          <span class="price-row__desc">${escapeHtml(service.desc)}</span>
        </span>
        <span class="price-row__right">
          <span class="price-row__price">S/ ${escapeHtml(service.price)}</span>
          <span class="price-row__time">${formatDuration(service.duration)}</span>
        </span>
        <span class="sr-only">. Agendar con ${escapeHtml(barber.name)}.</span>
      </button>
    `).join('');
  }

  function applyActiveBarber(index, { animate = true } = {}) {
    const total = BARBERS.length;
    const next = ((index % total) + total) % total;
    const changed = next !== activeIndex;
    activeIndex = next;
    if (changed) priceCategory = 'all';
    const barber = BARBERS[activeIndex];

    $$('.lineup__card', lineupEl).forEach((card, i) => {
      const diff = cardOffset(i, activeIndex, total);
      const item = BARBERS[i];
      card.dataset.pos = String(diff);
      const isHidden = Math.abs(diff) > 1;
      card.tabIndex = isHidden ? -1 : 0;
      if (isHidden) card.setAttribute('aria-hidden', 'true');
      else card.removeAttribute('aria-hidden');
      if (diff === 0) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
      card.setAttribute('aria-label', diff === 0
        ? `${item.name}, ${item.role}. Seleccionado. Toca para ver sus cortes y agendar.`
        : `Elegir a ${item.name}, ${item.role}. Especialidad: ${item.specialty}.`);
    });
    $$('.num', numsEl).forEach((button, i) => {
      const active = i === activeIndex;
      button.setAttribute('aria-pressed', String(active));
      if (active && changed && numsEl && numsEl.scrollWidth > numsEl.clientWidth + 2) {
        const targetLeft = button.offsetLeft - (numsEl.clientWidth - button.offsetWidth) / 2;
        numsEl.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      }
    });
    countEl.textContent = `${pad2(activeIndex + 1)} / ${pad2(total)}`;
    heroNameEl.textContent = barber.name;
    heroRoleEl.textContent = barber.role;
    heroMetaEl.innerHTML = escapeHtml(barber.specialty || 'The Beta Flow · Lima');
    if (changed && animate) {
      heroNameEl.classList.remove('is-swapping');
      void heroNameEl.offsetWidth;
      heroNameEl.classList.add('is-swapping');
    }
    renderPriceList();
  }

  function scrollToPrices() {
    const target = $('#tarifario');
    if (target) target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function focusSelector() {
    closeMenu();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    window.setTimeout(() => {
      const current = $('.lineup__card[data-pos="0"]', lineupEl);
      if (current) current.focus({ preventScroll: true });
    }, prefersReducedMotion ? 60 : 600);
  }

  function updateHeroNextSlot() {
    const target = $('#heroNextSlot');
    if (target) target.textContent = 'cupos reales en tiempo real';
  }

  function applyInitialQuery() {
    const params = new URLSearchParams(window.location.search);
    const barberParam = (params.get('barber') || '').toLowerCase();
    const barberIndex = BARBERS.findIndex((item) => item.id === barberParam);
    if (barberIndex >= 0) applyActiveBarber(barberIndex, { animate: false });
    const refParam = String(params.get('ref') || '').trim().toUpperCase();
    if (/^TBF-[A-Z0-9]{6}$/.test(refParam)) {
      saveActiveReferralCode(refParam);
    }
    const legacyParams = params.has('agendar') || params.has('book') || params.has('barber') || params.has('service') || params.has('ref');
    if (legacyParams && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }

  function renderHeroLineup() {
    lineupEl.innerHTML = BARBERS.map((barber, index) => `
      <button type="button" class="lineup__card" data-index="${index}" data-barber="${escapeHtml(barber.id)}">
        <img src="${escapeHtml(barber.photo)}" alt="" width="800" height="1000" decoding="async" draggable="false">
      </button>
    `).join('');
    numsEl.innerHTML = BARBERS.map((barber, index) => `
      <button type="button" class="num" data-index="${index}">${index + 1}<span class="sr-only">: ver a ${escapeHtml(barber.name)} y sus servicios</span></button>
    `).join('');
  }

  function initHero() {
    renderHeroLineup();
    applyActiveBarber(0, { animate: false });

    numsEl.addEventListener('click', (event) => {
      const button = event.target.closest('.num');
      if (!button) return;
      applyActiveBarber(Number(button.dataset.index));
    });

    lineupEl.addEventListener('click', (event) => {
      if (suppressLineupClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressLineupClick = false;
        window.clearTimeout(suppressLineupTimer);
        return;
      }
      const card = event.target.closest('.lineup__card');
      if (!card) return;
      const index = Number(card.dataset.index);
      if (index === activeIndex) openBooking(BARBERS[activeIndex].id);
      else applyActiveBarber(index);
    }, true);

    lineupEl.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      lineupDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, mode: null };
    });
    window.addEventListener('pointermove', (event) => {
      if (!lineupDrag || event.pointerId !== lineupDrag.id) return;
      const dx = event.clientX - lineupDrag.x;
      const dy = event.clientY - lineupDrag.y;
      if (!lineupDrag.mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy)) lineupDrag.mode = 'x';
        else { lineupDrag = null; return; }
      }
      lineupDrag.dx = dx;
    }, { passive: true });
    window.addEventListener('pointerup', (event) => {
      if (!lineupDrag || event.pointerId !== lineupDrag.id) return;
      const drag = lineupDrag;
      lineupDrag = null;
      if (drag.mode === 'x' && Math.abs(drag.dx) > 38) {
        suppressLineupClick = true;
        window.clearTimeout(suppressLineupTimer);
        suppressLineupTimer = window.setTimeout(() => { suppressLineupClick = false; }, 120);
        applyActiveBarber(activeIndex + (drag.dx < 0 ? 1 : -1));
      }
    });
    window.addEventListener('pointercancel', () => { lineupDrag = null; });

    heroEl.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const focused = document.activeElement;
      if (!focused || !focused.closest('.lineup__card, .num')) return;
      event.preventDefault();
      const inNums = focused.classList.contains('num');
      applyActiveBarber(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
      const target = inNums ? $$('.num', numsEl)[activeIndex] : $$('.lineup__card', lineupEl)[activeIndex];
      if (target) target.focus({ preventScroll: true });
    });

    priceListEl.addEventListener('click', (event) => {
      const row = event.target.closest('.price-row');
      if (!row) return;
      openBooking(BARBERS[activeIndex].id, { serviceId: row.dataset.service });
    });

    if (priceFiltersEl) {
      priceFiltersEl.addEventListener('click', (event) => {
        const chip = event.target.closest('.category-chip');
        if (!chip) return;
        priceCategory = chip.dataset.category;
        renderPriceList();
        const active = Array.from(priceFiltersEl.querySelectorAll('.category-chip')).find((item) => item.dataset.category === priceCategory);
        if (active) active.focus({ preventScroll: true });
      });
    }

    heroBookBtn.addEventListener('click', () => openBooking(BARBERS[activeIndex].id));
    $('#heroDown').addEventListener('click', scrollToPrices);
    $('#heroToPrices').addEventListener('click', scrollToPrices);
    updateHeroNextSlot();
  }

  /* =========================================================
     Reserva a pantalla completa
     ========================================================= */
  const els = {
    dialog: $('#bookingDialog'),
    layout: $('.booking__layout'),
    left: $('#bookingLeft'),
    close: $('#bookingClose'),
    avatar: $('#bookingAvatar'),
    barberName: $('#bookingBarberName'),
    changeBarber: $('#changeBarber'),
    title: $('#bookingTitle'),
    sub: $('#bookingSub'),
    alert: $('#bookingAlert'),
    panel: $('#bookingPanel'),
    serviceFilters: $('#serviceFilters'),
    serviceList: $('#serviceList'),
    actions: $('#bookingActions'),
    btnBack: $('#btnBack'),
    btnNext: $('#btnNext'),
    miniStep2: $('#miniStep2'),
    scheduleDateTitle: $('#scheduleDateTitle'),
    scheduleNote: $('#scheduleNote'),
    dayPicker: $('#dayPicker'),
    slotsArea: $('#slotsArea'),
    miniStep3: $('#miniStep3'),
    form: $('#detailsForm'),
    fieldPhone: $('#fieldPhone'),
    fieldDni: $('#fieldDni'),
    phone: $('#phone'),
    dni: $('#dni'),
    phoneError: $('#phoneError'),
    dniError: $('#dniError'),
    dniName: $('#dniName'),
    dniLoyalty: $('#dniLoyalty'),
    rewardOption: $('#rewardOption'),
    useReward: $('#useReward'),
    referralRewardOption: $('#referralRewardOption'),
    useReferralReward: $('#useReferralReward'),
    referralBanner: $('#referralBanner'),
    referralBannerText: $('#referralBannerText'),
    referralBannerClear: $('#referralBannerClear'),
    successReferral: $('#successReferral'),
    successRefCode: $('#successRefCode'),
    copySuccessRef: $('#copySuccessRef'),
    shareSuccessRef: $('#shareSuccessRef'),
    summaryTitle: $('#summaryTitle'),
    summarySub: $('#summarySub'),
    sumBarber: $('#sumBarber'),
    sumService: $('#sumService'),
    sumDuration: $('#sumDuration'),
    sumDate: $('#sumDate'),
    sumTime: $('#sumTime'),
    sumPrice: $('#sumPrice'),
    sumCodeRow: $('#sumCodeRow'),
    sumCode: $('#sumCode'),
    successCode: $('#successCode'),
    copyCode: $('#copyCode'),
    successAvatar: $('#successAvatar'),
    successBarber: $('#successBarber'),
    successService: $('#successService'),
    successDate: $('#successDate'),
    successTime: $('#successTime'),
    successDuration: $('#successDuration'),
    successName: $('#successName'),
    successTotal: $('#successTotal'),
    btnMyBookings: $('#btnMyBookings'),
    btnAddCalendar: $('#btnAddCalendar'),
    btnDone: $('#btnDone')
  };
  const stepPanels = $$('.wizard-step', els.panel);

  /* =========================================================
     DNI (nombre automático) + portal "Mis citas"
     ========================================================= */
  const SITE_CFG = window.BETA_FLOW_SITE || {};
  const CLIENT_SESSION_KEY = 'thebetaflow.client.v1';
  const REFERRAL_STORAGE_KEY = 'thebetaflow.ref.v1';
  const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const PUBLIC_SITE_URL = String(SITE_CFG.siteUrl || 'https://the-beta-flow.vercel.app').replace(/\/+$/, '');
  const WHATSAPP_NUMBER = String(SITE_CFG.whatsappNumber || '51902165829').replace(/\D/g, '') || '51902165829';
  const LOCATION_LABEL = String(SITE_CFG.locationLabel || 'Miraflores, Lima');
  const DNI_CACHE_KEY = 'thebetaflow.dni.cache.v1';
  const DNI_CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
  const DNI_API_FALLBACK = PUBLIC_SITE_URL;

  function readActiveReferralCode() {
    try {
      const raw = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
      if (!raw) return '';
      const data = JSON.parse(raw);
      if (!data || !/^TBF-[A-Z0-9]{6}$/.test(String(data.code || ''))) return '';
      if (Date.now() - Number(data.savedAt || 0) > REFERRAL_TTL_MS) {
        window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
        return '';
      }
      return String(data.code);
    } catch (error) { return ''; }
  }

  function saveActiveReferralCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!/^TBF-[A-Z0-9]{6}$/.test(clean)) return;
    try {
      window.localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify({ code: clean, savedAt: Date.now() }));
    } catch (error) { /* sin persistencia */ }
  }

  function clearActiveReferralCode() {
    try { window.localStorage.removeItem(REFERRAL_STORAGE_KEY); } catch (error) { /* sin persistencia */ }
  }

  function buildReferralUrl(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!/^TBF-[A-Z0-9]{6}$/.test(clean)) return `${PUBLIC_SITE_URL}/`;
    return `${PUBLIC_SITE_URL}/?ref=${encodeURIComponent(clean)}`;
  }

  function buildReferralWhatsAppUrl(code) {
    const link = buildReferralUrl(code);
    const message = `¡Ven a cortarte a The Beta Flow! Agenda con mi link y ambos sumamos beneficios:\n${link}`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  function syncReferralBanner() {
    if (!els.referralBanner) return;
    const code = readActiveReferralCode();
    els.referralBanner.hidden = !code;
    if (code && els.referralBannerText) {
      els.referralBannerText.textContent = `Vienes por recomendación (${code}). Al atenderte sumarás para la afeitada gratis de tu amigo.`;
    }
  }

  const clientEls = {
    dialog: $('#myBookingsDialog'),
    layout: $('.client-modal__layout', $('#myBookingsDialog') || document),
    close: $('#myBookingsClose'),
    modalTag: $('#clientModalTag'),
    lookup: $('#clientLookup'),
    results: $('#clientResults'),
    title: $('#myBookingsTitle'),
    resultsTitle: $('#clientResultsTitle'),
    lookupForm: $('#clientLookupForm'),
    lookupField: $('#clientLookupField'),
    lookupInput: $('#lookupInput'),
    lookupLast4Field: $('#lookupLast4Field'),
    lookupLast4: $('#lookupLast4'),
    lookupError: $('#lookupError'),
    lookupBtn: $('#lookupBtn'),
    lookupBtnLabel: $('#lookupBtnLabel'),
    resultsSub: $('#clientResultsSub'),
    tabs: $('#clientTabs'),
    countUpcoming: $('#clientCountUpcoming'),
    countHistory: $('#clientCountHistory'),
    notice: $('#clientNotice'),
    list: $('#clientList'),
    empty: $('#clientEmpty'),
    emptyTitle: $('#clientEmptyTitle'),
    emptyText: $('#clientEmptyText'),
    refreshBtn: $('#clientRefresh'),
    switchBtn: $('#clientSwitch'),
    logoutBtn: $('#clientLogout'),
    resultsFoot: $('#clientResultsFoot'),
    activeNote: $('#clientActiveNote'),
    bookBtn: $('#clientBookAnother'),
    openers: [$('#openMyBookings'), ...$$('[data-open-my-bookings]')].filter(Boolean)
  };
  const homeCardEls = {
    mount: $('#homeCardMount'),
    cardHint: $('#cardLockedHint'),
    cardActions: $('#cardUnlockedActions'),
    cardLockBtn: $('#cardLockBtn')
  };
  const clientState = {
    loading: false, reqId: 0, query: '', last4: '', kind: 'dni', name: '', bookings: [],
    activeTab: 'upcoming',
    cancelCode: '', cancelBusy: '', loyaltyReq: 0, referralReq: 0, referralCode: '',
    cardFlipped: false, cardDni: '', loyaltySummary: null, referralSummary: null,
    lockFormOpen: false
  };

  function isMissingRpcSignature(error) {
    const msg = String((error && error.message) || '');
    return /PGRST202|Could not find the function|404/i.test(msg);
  }

  async function rpcGetClientBookings(query, last4 = '') {
    const isDni = /^[0-9]{8}$/.test(String(query || ''));
    const body = isDni ? { p_query: query, p_last4: last4 || '' } : { p_query: query };
    try {
      return await supabaseRequest('/rest/v1/rpc/get_client_bookings', { method: 'POST', body });
    } catch (error) {
      if (isDni && isMissingRpcSignature(error)) {
        return supabaseRequest('/rest/v1/rpc/get_client_bookings', { method: 'POST', body: { p_query: query } });
      }
      throw error;
    }
  }

  async function rpcWithOptionalLast4(path, dni, last4 = '') {
    try {
      return await supabaseRequest(path, { method: 'POST', body: { p_dni: dni, p_last4: last4 || '' } });
    } catch (error) {
      if (isMissingRpcSignature(error)) {
        return supabaseRequest(path, { method: 'POST', body: { p_dni: dni } });
      }
      throw error;
    }
  }

  function hasGsap() {
    return typeof gsap !== 'undefined' && !prefersReducedMotion;
  }

  function playCardEntrance(container) {
    if (!hasGsap() || !container) return;
    const scene = container.querySelector('.vcard-scene');
    if (!scene) return;
    const chains = scene.querySelectorAll('.vcard-chain');
    const padlock = scene.querySelector('.vcard-lock__badge');
    gsap.fromTo(scene,
      { opacity: 0, y: 20, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.72, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    if (chains.length) {
      gsap.fromTo(chains,
        { opacity: 0, scale: 1.08 },
        { opacity: 1, scale: 1, duration: 0.55, delay: 0.14, stagger: 0.08, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
    if (padlock) {
      gsap.fromTo(padlock,
        { opacity: 0, scale: 0.75, rotation: -8 },
        { opacity: 1, scale: 1, rotation: 0, duration: 0.45, delay: 0.24, ease: 'back.out(1.7)', clearProps: 'transform,opacity' }
      );
    }
  }

  function playCirclesCascade(container) {
    if (!hasGsap() || !container) return;
    const activeFace = clientState.cardFlipped
      ? container.querySelector('.vcard__face--back')
      : container.querySelector('.vcard__face--front');
    if (!activeFace) return;
    const circles = activeFace.querySelectorAll('.vcircle');
    if (!circles.length) return;
    gsap.fromTo(circles,
      { opacity: 0, scale: 0.65, y: 6 },
      { opacity: 1, scale: 1, y: 0, duration: 0.36, stagger: 0.032, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }
    );
  }

  function playPadlockRattle(badge) {
    if (!hasGsap() || !badge) return;
    gsap.killTweensOf(badge);
    gsap.timeline()
      .to(badge, { rotation: -7, scale: 1.05, duration: 0.06, ease: 'power1.inOut' })
      .to(badge, { rotation: 6, duration: 0.07, ease: 'power1.inOut' })
      .to(badge, { rotation: -4, duration: 0.06, ease: 'power1.inOut' })
      .to(badge, { rotation: 0, scale: 1.04, duration: 0.08, ease: 'power2.out' });
  }

  function playCardUnlockSequence(container, onComplete) {
    if (!hasGsap() || !container) {
      onComplete();
      return;
    }
    const lock = container.querySelector('.vcard-lock');
    const card = container.querySelector('.vcard');
    const chainA = container.querySelector('.vcard-chain--a');
    const chainB = container.querySelector('.vcard-chain--b');
    const form = container.querySelector('[data-vcard-unlock-form]');
    const badge = container.querySelector('[data-vcard-unlock]');
    const shackle = container.querySelector('.padlock-shackle');
    if (!lock || !card) {
      onComplete();
      return;
    }
    const tl = gsap.timeline({ onComplete });
    if (form && !form.hidden) {
      tl.to(form, { opacity: 0, scale: 0.9, duration: 0.18, ease: 'power2.in' }, 0);
    }
    if (shackle) {
      tl.to(shackle, { y: -11, rotation: -18, duration: 0.22, ease: 'back.out(2)' }, 0);
    }
    if (badge && !badge.hidden) {
      tl.to(badge, { y: 26, rotation: 10, opacity: 0, duration: 0.36, ease: 'power2.in' }, 0.08);
    }
    if (chainA) {
      tl.to(chainA, { x: -120, y: -76, opacity: 0, duration: 0.44, ease: 'power3.in' }, 0.08);
    }
    if (chainB) {
      tl.to(chainB, { x: 120, y: -76, opacity: 0, duration: 0.44, ease: 'power3.in' }, 0.08);
    }
    tl.to(card, { filter: 'blur(0px) grayscale(0) brightness(1)', scale: 1.02, duration: 0.42, ease: 'power3.out' }, 0.18)
      .to(card, { scale: 1, duration: 0.22, ease: 'power2.out' }, 0.6);
  }

  function buildForgedChainLine(x1, y1, x2, y2, prefix, extraClass = '') {
    // Cadena metálica con eslabones intercalados (plano + canto) y gradiente de acero cepillado.
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const step = 20;
    const count = Math.ceil(length / step) + 1;
    const flatLinks = [];
    const edgeLinks = [];
    for (let i = 0; i < count; i += 1) {
      const lx = i * step;
      if (i % 2 === 0) {
        flatLinks.push(`
          <g transform="translate(${lx} 0)">
            <rect x="-15" y="-6.8" width="30" height="13.6" rx="6.8" fill="none" stroke="url(#${prefix}-steel)" stroke-width="4.2"/>
            <rect x="-15" y="-6.8" width="30" height="13.6" rx="6.8" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="1"/>
            <path d="M -9 -5.4 L 9 -5.4" stroke="rgba(255,255,255,0.55)" stroke-width="1.1" stroke-linecap="round"/>
          </g>
        `);
      } else {
        edgeLinks.push(`
          <g transform="translate(${lx} 0)">
            <rect x="-11.5" y="-2.5" width="23" height="5" rx="2.5" fill="url(#${prefix}-edge)"/>
            <line x1="-8.5" y1="-1.1" x2="8.5" y2="-1.1" stroke="rgba(255,255,255,0.62)" stroke-width="0.85" stroke-linecap="round"/>
            <line x1="-8.5" y1="1.3" x2="8.5" y2="1.3" stroke="rgba(0,0,0,0.65)" stroke-width="0.9" stroke-linecap="round"/>
          </g>
        `);
      }
    }
    return `
      <g class="vcard-chain ${extraClass}">
        <g transform="translate(${x1} ${y1}) rotate(${angle.toFixed(2)})" filter="url(#${prefix}-shadow)">
          ${flatLinks.join('')}
          ${edgeLinks.join('')}
        </g>
      </g>
    `;
  }

  function buildChainLockOverlayHtml() {
    const uid = 'tbfLock';
    const open = clientState.lockFormOpen;
    const chainA = buildForgedChainLine(-22, -14, 502, 314, uid, 'vcard-chain--a');
    const chainB = buildForgedChainLine(502, -14, -22, 314, uid, 'vcard-chain--b');
    return `
      <div class="vcard-lock${open ? ' is-open' : ''}">
        <svg class="vcard-lock__chains" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}-steel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#d7d7dd"/>
              <stop offset="28%" stop-color="#8b8b93"/>
              <stop offset="62%" stop-color="#35353a"/>
              <stop offset="100%" stop-color="#76767f"/>
            </linearGradient>
            <linearGradient id="${uid}-edge" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#e8e8ee"/>
              <stop offset="48%" stop-color="#6b6b73"/>
              <stop offset="100%" stop-color="#27272c"/>
            </linearGradient>
            <filter id="${uid}-shadow" x="-10%" y="-40%" width="120%" height="200%">
              <feDropShadow dx="0" dy="6" stdDeviation="4.5" flood-color="#000" flood-opacity="0.82"/>
            </filter>
          </defs>
          ${chainA}
          ${chainB}
        </svg>
        <button type="button" class="vcard-lock__badge" data-vcard-unlock aria-label="Desbloquear tarjeta con tu DNI" ${open ? 'hidden' : ''}>
          <svg class="vcard-lock__padlock" viewBox="0 0 64 78" aria-hidden="true">
            <defs>
              <linearGradient id="pad-shackle" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#7c7c85"/>
                <stop offset="30%" stop-color="#e5e5ec"/>
                <stop offset="65%" stop-color="#66666f"/>
                <stop offset="100%" stop-color="#b5b5be"/>
              </linearGradient>
              <linearGradient id="pad-body" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#34343a"/>
                <stop offset="38%" stop-color="#1d1d21"/>
                <stop offset="100%" stop-color="#0e0e11"/>
              </linearGradient>
              <linearGradient id="pad-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="rgba(255,255,255,0.45)"/>
                <stop offset="100%" stop-color="rgba(255,255,255,0.08)"/>
              </linearGradient>
            </defs>
            <g class="padlock-shackle">
              <path d="M18 33 V22 A14 14 0 0 1 46 22 V33" fill="none" stroke="url(#pad-shackle)" stroke-width="7.5" stroke-linecap="round"/>
              <path d="M21 22 A11 11 0 0 1 43 22" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2" stroke-linecap="round"/>
            </g>
            <rect x="8" y="30" width="48" height="41" rx="7" fill="url(#pad-body)" stroke="url(#pad-rim)" stroke-width="1.4"/>
            <rect x="11" y="33" width="42" height="35" rx="5" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
            <circle cx="15" cy="37" r="1.6" fill="rgba(255,255,255,0.22)"/>
            <circle cx="49" cy="37" r="1.6" fill="rgba(255,255,255,0.22)"/>
            <circle cx="15" cy="64" r="1.6" fill="rgba(255,255,255,0.22)"/>
            <circle cx="49" cy="64" r="1.6" fill="rgba(255,255,255,0.22)"/>
            <circle cx="32" cy="48.5" r="4.6" fill="#070709" stroke="rgba(255,255,255,0.18)" stroke-width="0.9"/>
            <path d="M29.6 51.5 L34.4 51.5 L33.5 60.5 L30.5 60.5 Z" fill="#070709" stroke="rgba(255,255,255,0.14)" stroke-width="0.8"/>
          </svg>
        </button>
        <form class="vcard-unlock-pop" data-vcard-unlock-form novalidate ${open ? '' : 'hidden'}>
          <label class="sr-only" for="vcardUnlockInput">DNI de 8 dígitos</label>
          <div class="vcard-unlock-pop__row">
            <input id="vcardUnlockInput" data-vcard-unlock-input type="text" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="DNI (8 dígitos)">
            <input id="vcardUnlockLast4" data-vcard-unlock-last4 class="vcard-unlock-pop__last4" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 últ." aria-label="Últimos 4 dígitos del celular">
            <button type="submit" class="vcard-unlock-pop__go">Ver</button>
            <button type="button" class="vcard-unlock-pop__close" data-vcard-unlock-close aria-label="Cerrar">×</button>
          </div>
          <p class="vcard-unlock-pop__error" data-vcard-unlock-error role="alert" hidden></p>
        </form>
      </div>
    `;
  }

  function syncGsapCardAngle(container, flipped = clientState.cardFlipped) {
    if (!hasGsap() || !container) return;
    const card = container.querySelector('.vcard');
    if (!card) return;
    gsap.set(card, {
      transformPerspective: 1200,
      rotationY: flipped ? 180 : 0,
      rotationX: 0,
      scale: 1
    });
  }

  function setVirtualCardFlipped(flipped) {
    clientState.cardFlipped = Boolean(flipped);
    const container = homeCardEls.mount;
    if (!container) return;
    const card = container.querySelector('.vcard');
    if (card) {
      card.classList.remove('is-tilting');
      card.classList.toggle('is-flipped', clientState.cardFlipped);
      const front = card.querySelector('.vcard__face--front');
      const back = card.querySelector('.vcard__face--back');
      if (front) front.setAttribute('aria-hidden', String(clientState.cardFlipped));
      if (back) back.setAttribute('aria-hidden', String(!clientState.cardFlipped));
      if (hasGsap()) {
        const currentY = Number(gsap.getProperty(card, 'rotationY')) || 0;
        const targetY = clientState.cardFlipped ? 180 : 0;
        gsap.killTweensOf(card);
        gsap.set(card, { transformPerspective: 1400, rotationY: currentY });
        gsap.timeline()
          .to(card, {
            transformPerspective: 1400,
            rotationX: 0,
            rotationY: targetY,
            duration: 0.62,
            ease: 'power3.inOut'
          }, 0)
          .to(card, { scale: 0.93, duration: 0.24, ease: 'power2.out' }, 0)
          .to(card, { scale: 1, duration: 0.34, ease: 'power2.inOut' }, 0.26);
      } else {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      }
    }
  }

  function shortHolderName(name) {
    const clean = String(name || '').replace(/\s+/g, ' ').trim();
    if (!clean) return 'Beta Member';
    return clean;
  }

  function buildQrSvg(payload) {
    const text = String(payload || '').trim();
    if (!text || typeof qrcode !== 'function') return '';
    try {
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
    } catch (error) {
      return '';
    }
  }

  function getCardQrToken(_dni, loyalty) {
    const token = loyalty && loyalty.qr_token ? String(loyalty.qr_token).trim().toUpperCase() : '';
    if (/^TBFQ-[A-Z0-9]{12}$/.test(token)) return token;
    return '';
  }

  function findUpcomingBookingCode() {
    const items = decorateClientBookings(Array.isArray(clientState.bookings) ? clientState.bookings : []);
    const upcoming = items.find((item) => item && item._upcoming && /^BF-[A-Z0-9]{6}$/.test(String(item.code || '')));
    return upcoming ? String(upcoming.code) : '';
  }

  function openQrZoomModal({ token: overrideToken = '', holder: overrideHolder = '', label = '' } = {}) {
    const dialog = $('#qrZoomDialog');
    const target = $('#qrZoomCanvas');
    const titleEl = $('#qrZoomTitle');
    const doneEl = $('#qrZoomDone');
    const holder = $('#qrZoomHolder');
    const tokenEl = $('#qrZoomToken');
    if (!dialog || !target) return;
    const token = overrideToken || getCardQrToken(clientState.cardDni, clientState.loyaltySummary) || findUpcomingBookingCode();
    if (!token) return;
    const svg = buildQrSvg(token);
    target.innerHTML = svg || `<span class="qr-dialog__fallback">${escapeHtml(token)}</span>`;
    target.hidden = false;
    if (titleEl) titleEl.textContent = 'Muestra este QR al barbero';
    if (doneEl) { doneEl.hidden = true; doneEl.innerHTML = ''; }
    if (holder) holder.textContent = overrideHolder || shortHolderName(clientState.name);
    if (tokenEl) tokenEl.textContent = label || (token.startsWith('TBFQ-') ? token : `Cita ${token}`);
    qrConfirmedShown = false;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    syncPageModalClass();
    syncClientLivePolling();
  }

  function closeQrZoomModal() {
    const dialog = $('#qrZoomDialog');
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    syncPageModalClass();
    syncClientLivePolling();
  }

  function initQrZoomModal() {
    const dialog = $('#qrZoomDialog');
    const closeBtn = $('#qrZoomClose');
    if (!dialog) return;
    if (closeBtn) closeBtn.addEventListener('click', closeQrZoomModal);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeQrZoomModal();
    });
    dialog.addEventListener('close', () => {
      syncPageModalClass();
      syncClientLivePolling();
    });
  }

  let livePollTimer = null;
  let livePollBusy = false;
  let livePollInterval = 0;
  let qrConfirmedShown = false;

  function stopClientLivePolling() {
    if (livePollTimer) {
      window.clearInterval(livePollTimer);
      livePollTimer = null;
      livePollInterval = 0;
    }
  }

  function showQrScanConfirmed(loy) {
    const dialog = $('#qrZoomDialog');
    const target = $('#qrZoomCanvas');
    const titleEl = $('#qrZoomTitle');
    const doneEl = $('#qrZoomDone');
    if (!dialog || !dialog.open || !doneEl) return;
    qrConfirmedShown = true;
    const attended = loy ? Number(loy.attended_count) || 0 : 0;
    const rewards = loy ? Number(loy.available_rewards) || 0 : 0;
    const prog = rewards > 0 ? 9 : (attended % 9);
    const line = loy
      ? (rewards > 0 ? '★ ¡10º corte gratis desbloqueado!' : `Sello registrado: ${prog}/9 cortes`)
      : 'Tu corte quedó validado.';
    if (target) target.hidden = true;
    if (titleEl) titleEl.textContent = '¡Corte confirmado!';
    doneEl.innerHTML = `<span class="qr-dialog__check" aria-hidden="true">✓</span><strong>Sello acreditado</strong><small>${escapeHtml(line)}</small>`;
    doneEl.hidden = false;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([40, 30, 60]); } catch (error) { /* sin vibración */ }
    }
  }

  async function pollClientLiveState() {
    if (livePollBusy || document.visibilityState !== 'visible') return;
    const saved = readClientSession();
    const query = clientState.query || (saved && saved.query) || '';
    const kind = clientState.query ? clientState.kind : ((saved && saved.kind) || 'dni');
    const last4 = clientState.last4 || (saved && saved.last4) || '';
    if (!query || (kind === 'dni' && !/^[0-9]{4}$/.test(String(last4)))) return;

    livePollBusy = true;
    try {
      const prevAttended = clientState.loyaltySummary ? Number(clientState.loyaltySummary.attended_count) || 0 : 0;
      const prevRewards = clientState.loyaltySummary ? Number(clientState.loyaltySummary.available_rewards) || 0 : 0;
      const prevRefQual = clientState.referralSummary ? Number(clientState.referralSummary.qualified_count) || 0 : 0;
      const prevStatusMap = new Map(clientState.bookings.map((b) => [b.code, b.status]));

      const bookingsData = await rpcGetClientBookings(query, last4);
      const nextBookings = Array.isArray(bookingsData) ? bookingsData : [];

      let newlyAttended = false;
      nextBookings.forEach((b) => {
        if (b.status === 'attended' && prevStatusMap.get(b.code) === 'confirmed') newlyAttended = true;
      });
      const statusChanged = nextBookings.length !== clientState.bookings.length ||
        nextBookings.some((b) => prevStatusMap.get(b.code) !== b.status);

      let nextLoy = clientState.loyaltySummary;
      let nextRef = clientState.referralSummary;
      if (kind === 'dni') {
        const [loyRes, refRes] = await Promise.all([
          rpcWithOptionalLast4('/rest/v1/rpc/get_loyalty_summary', query, last4).catch(() => null),
          rpcWithOptionalLast4('/rest/v1/rpc/get_referral_summary', query, last4).catch(() => null)
        ]);
        if (loyRes && !loyRes.locked) nextLoy = loyRes;
        if (refRes && !refRes.locked) nextRef = refRes;
      }

      const nextAttended = nextLoy ? Number(nextLoy.attended_count) || 0 : 0;
      const nextRewards = nextLoy ? Number(nextLoy.available_rewards) || 0 : 0;
      const nextRefQual = nextRef ? Number(nextRef.qualified_count) || 0 : 0;
      const loyaltyChanged = nextAttended !== prevAttended || nextRewards !== prevRewards || nextRefQual !== prevRefQual;

      if (nextAttended > prevAttended) newlyAttended = true;

      if (statusChanged || loyaltyChanged) {
        clientState.bookings = nextBookings;
        clientState.loyaltySummary = nextLoy;
        clientState.referralSummary = nextRef;
        renderClientVirtualCard();

        if (clientEls.dialog && clientEls.dialog.open && !clientEls.results.hidden) {
          if (newlyAttended) {
            const hasUpcoming = decorateClientBookings(nextBookings).some((i) => i._upcoming);
            if (!hasUpcoming) clientState.activeTab = 'history';
            const prog = nextRewards > 0 ? 9 : (nextAttended % 9);
            showClientNotice(
              nextRewards > 0
                ? '✓ ¡Corte confirmado! Tienes tu 10º corte gratis disponible.'
                : `✓ ¡Corte confirmado! Sello actualizado: ${prog}/9 cortes.`,
              'success'
            );
          }
          renderClientList();
        }

        if (newlyAttended && !qrConfirmedShown) {
          showQrScanConfirmed(nextLoy);
        }
      }
    } catch (error) {
      /* reintento silencioso en el próximo ciclo */
    } finally {
      livePollBusy = false;
    }
  }

  function syncClientLivePolling() {
    const qrDialog = $('#qrZoomDialog');
    const qrOpen = Boolean(qrDialog && qrDialog.open && !qrConfirmedShown);
    const bookingsOpen = Boolean(clientEls.dialog && clientEls.dialog.open);
    const walletOpen = Boolean(menuEl && menuEl.classList.contains('is-open'));
    const hasSession = Boolean(clientState.query || readClientSession());
    const visible = document.visibilityState === 'visible';
    const shouldPoll = visible && hasSession && (qrOpen || bookingsOpen || walletOpen);
    if (!shouldPoll) {
      stopClientLivePolling();
      return;
    }
    const desired = qrOpen ? 2500 : 5000;
    if (livePollTimer && livePollInterval === desired) return;
    stopClientLivePolling();
    livePollInterval = desired;
    livePollTimer = window.setInterval(pollClientLiveState, desired);
  }

  function buildVirtualCardHtml({ locked = false } = {}) {
    const loyalty = locked ? null : clientState.loyaltySummary;
    const referral = locked ? null : clientState.referralSummary;
    const dni = locked ? '' : (clientState.cardDni || '');
    const holderName = locked ? 'Beta Member' : shortHolderName(clientState.name);

    const lAttended = loyalty ? Number(loyalty.attended_count) || 0 : 0;
    const lRewards = loyalty ? Number(loyalty.available_rewards) || 0 : 0;
    const lUnlocked = lRewards > 0;
    // Normaliza progreso a ciclo de 9 -> el 10º corte es gratis.
    const lProgress = lUnlocked ? 9 : (lAttended % 9);

    const rCode = referral ? String(referral.code || '').trim() : '';
    const rPending = referral ? Number(referral.pending_count) || 0 : 0;
    const rRewards = referral ? Number(referral.available_rewards) || 0 : 0;
    const rProgress = referral ? Number(referral.progress) || 0 : 0;
    const rUnlocked = rRewards > 0;

    const flipped = locked ? false : clientState.cardFlipped;
    const qrToken = locked ? '' : getCardQrToken(dni, loyalty);
    const qrSvg = qrToken ? buildQrSvg(qrToken) : '';

    const cutCircles = [];
    for (let i = 1; i <= 9; i += 1) {
      const done = lUnlocked || i <= lProgress;
      cutCircles.push(`<span class="vcircle${done ? ' is-filled' : ''}" aria-hidden="true">${done ? '<svg class="icon"><use href="#i-check"></use></svg>' : i}</span>`);
    }
    cutCircles.push(`<span class="vcircle vcircle--gift${lUnlocked ? ' is-unlocked' : ''}" aria-hidden="true">${lUnlocked ? '✓' : '10'}</span>`);

    const friendFilled = rUnlocked ? 3 : Math.min(rProgress, 3);
    const friendPending = rUnlocked ? 0 : Math.min(rPending, 3 - friendFilled);
    const friendCircles = [];
    for (let i = 1; i <= 3; i += 1) {
      const done = i <= friendFilled;
      const pend = !done && i <= friendFilled + friendPending;
      friendCircles.push(`<span class="vcircle vcircle--lg${done ? ' is-filled' : pend ? ' is-pending' : ''}" aria-hidden="true">${done ? '<svg class="icon"><use href="#i-check"></use></svg>' : pend ? '•' : i}</span>`);
    }
    friendCircles.push(`<span class="vcircle vcircle--lg vcircle--gift${rUnlocked ? ' is-unlocked' : ''}" aria-hidden="true">${rUnlocked ? '✓' : '★'}</span>`);

    return `
      <div class="vcard-scene${locked ? ' is-locked' : ''}">
        <div class="vcard${flipped ? ' is-flipped' : ''}" tabindex="${locked ? '-1' : '0'}" role="group" aria-label="Tarjeta virtual 3D">
          <article class="vcard__face vcard__face--front${lUnlocked ? ' is-reward' : ''}" aria-hidden="${flipped}">
            <span class="vcard__glare" aria-hidden="true"></span>
            <header class="vc-top">
              <div class="vc-brand">
                <img class="vc-logo" src="assets/img/logo.png" alt="" width="28" height="24">
                <strong class="display">The Beta Flow</strong>
              </div>
              <span class="vc-count">${lUnlocked ? '10º GRATIS' : `${lProgress}/9`}</span>
            </header>

            <div class="vc-circles" role="img" aria-label="${lUnlocked ? '9 de 9 cortes completados, el décimo es gratis' : `${lProgress} de 9 cortes completados`}">
              ${cutCircles.join('')}
            </div>

            <footer class="vc-foot">
              <div class="vc-holder-qr">
                ${qrSvg ? `<button type="button" class="vc-qr-btn" data-vcard-qr aria-label="Ampliar código QR para escanear">${qrSvg}</button>` : ''}
                <span class="vc-holder">${escapeHtml(holderName)}</span>
              </div>
              <div class="vc-actions">
                ${lUnlocked ? `<button type="button" class="client-pill client-pill--reward vc-pill" data-client-action="claim-reward" data-dni="${escapeHtml(dni)}">Reclamar 10º</button>` : ''}
                <button type="button" class="vc-flip" data-vcard-flip aria-label="Voltear tarjeta para ver referidos">
                  <svg class="icon" aria-hidden="true"><use href="#i-refresh"></use></svg>
                </button>
              </div>
            </footer>
          </article>

          <article class="vcard__face vcard__face--back${rUnlocked ? ' is-reward' : ''}" aria-hidden="${!flipped}">
            <span class="vcard__glare" aria-hidden="true"></span>
            <header class="vc-top">
              <div class="vc-brand">
                <strong class="display">3 Amigos · Barba gratis</strong>
              </div>
              <span class="vc-count">${rUnlocked ? 'GRATIS' : `${rProgress}/3`}</span>
            </header>

            <div class="vc-circles vc-circles--friends" role="img" aria-label="${rUnlocked ? '3 de 3 amigos completados, afeitada gratis disponible' : `${rProgress} de 3 amigos completados`}">
              ${friendCircles.join('')}
            </div>

            <footer class="vc-foot vc-foot--back">
              <div class="vc-ref-stack">
                ${referral && rCode ? `
                  <span class="vc-ref-code">${escapeHtml(rCode)}</span>
                  <div class="vc-ref-btns">
                    <button type="button" class="client-pill vc-pill" data-ref-action="copy" data-ref-code="${escapeHtml(rCode)}">Copiar</button>
                    <a class="client-pill client-pill--wa vc-pill" href="${escapeHtml(buildReferralWhatsAppUrl(rCode))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                  </div>
                ` : '<span class="vc-holder">Link activo al reservar</span>'}
              </div>
              <div class="vc-actions">
                ${rUnlocked ? `<button type="button" class="client-pill client-pill--reward vc-pill" data-client-action="claim-referral" data-dni="${escapeHtml(dni)}">Reclamar</button>` : ''}
                <button type="button" class="vc-flip" data-vcard-flip aria-label="Voltear tarjeta para ver cortes">
                  <svg class="icon" aria-hidden="true"><use href="#i-refresh"></use></svg>
                </button>
              </div>
            </footer>
          </article>
        </div>
        ${locked ? buildChainLockOverlayHtml() : ''}
      </div>
    `;
  }

  function renderHomeVirtualCard() {
    if (!homeCardEls.mount) return;
    const saved = readClientSession();
    const activeDni = (clientState.cardDni && /^[0-9]{8}$/.test(clientState.cardDni))
      ? clientState.cardDni
      : (saved && saved.kind === 'dni' && /^[0-9]{8}$/.test(String(saved.query || '')) ? String(saved.query) : '');
    const locked = !activeDni;
    if (!locked) clientState.lockFormOpen = false;
    if (homeCardEls.cardHint) homeCardEls.cardHint.hidden = !locked;
    if (homeCardEls.cardActions) homeCardEls.cardActions.hidden = locked;
    homeCardEls.mount.innerHTML = buildVirtualCardHtml({ locked });
    syncGsapCardAngle(homeCardEls.mount, locked ? false : clientState.cardFlipped);
  }

  function renderClientVirtualCard() {
    clientState.referralCode = clientState.referralSummary ? String(clientState.referralSummary.code || '').trim() : '';
    renderHomeVirtualCard();
  }

  async function loadClientLoyalty(kind, query, explicitLast4 = '') {
    const dni = String(query || '').replace(/\D/g, '');
    // Consultar un código de reserva (BF-XXXXXX) no debe bloquear ni borrar la tarjeta DNI desbloqueada.
    if (kind !== 'dni' || !/^[0-9]{8}$/.test(dni)) {
      return;
    }
    const saved = readClientSession();
    const last4 = String(explicitLast4 || clientState.last4 || (saved && saved.query === dni ? saved.last4 : '') || '').replace(/\D/g, '').slice(-4);
    const req = ++clientState.loyaltyReq;
    const refReq = ++clientState.referralReq;
    clientState.loyaltySummary = null;
    clientState.referralSummary = null;
    clientState.referralCode = '';
    clientState.cardFlipped = false;
    clientState.cardDni = dni;
    if (last4) clientState.last4 = last4;
    renderHomeVirtualCard();
    rpcWithOptionalLast4('/rest/v1/rpc/get_loyalty_summary', dni, last4)
      .then((summary) => {
        if (req !== clientState.loyaltyReq) return;
        clientState.loyaltySummary = (summary && !summary.locked) ? summary : null;
        renderClientVirtualCard();
      })
      .catch(() => { /* sin fidelidad visible */ });
    rpcWithOptionalLast4('/rest/v1/rpc/get_referral_summary', dni, last4)
      .then((summary) => {
        if (refReq !== clientState.referralReq) return;
        clientState.referralSummary = (summary && !summary.locked) ? summary : null;
        renderClientVirtualCard();
      })
      .catch(() => { /* backend aún sin referidos */ });
  }

  function setLockFormOpen(open) {
    clientState.lockFormOpen = Boolean(open);
    const lock = homeCardEls.mount && homeCardEls.mount.querySelector('.vcard-lock');
    if (!lock) return;
    lock.classList.toggle('is-open', clientState.lockFormOpen);
    const badge = lock.querySelector('[data-vcard-unlock]');
    const form = lock.querySelector('[data-vcard-unlock-form]');
    const err = lock.querySelector('[data-vcard-unlock-error]');
    const input = lock.querySelector('[data-vcard-unlock-input]');
    if (badge) badge.hidden = clientState.lockFormOpen;
    if (form) form.hidden = !clientState.lockFormOpen;
    if (err) { err.hidden = true; err.textContent = ''; }
    if (clientState.lockFormOpen && form && hasGsap()) {
      gsap.fromTo(form,
        { opacity: 0, scaleX: 0.88, y: 6 },
        { opacity: 1, scaleX: 1, y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }
    if (clientState.lockFormOpen && input) {
      window.requestAnimationFrame(() => input.focus({ preventScroll: true }));
    } else if (!clientState.lockFormOpen && badge) {
      window.requestAnimationFrame(() => badge.focus({ preventScroll: true }));
    }
  }

  function bindVirtualCardContainer(container) {
    if (!container) return;
    container.addEventListener('click', async (event) => {
      if (event.target.closest('[data-vcard-unlock-close]')) {
        setLockFormOpen(false);
        return;
      }
      if (event.target.closest('[data-vcard-unlock-form]')) {
        return;
      }
      if (event.target.closest('[data-vcard-qr]')) {
        openQrZoomModal();
        return;
      }
      if (event.target.closest('[data-vcard-unlock]')) {
        setLockFormOpen(true);
        return;
      }
      const faceBtn = event.target.closest('[data-vcard-face]');
      if (faceBtn) {
        setVirtualCardFlipped(faceBtn.dataset.vcardFace === 'back');
        return;
      }
      const claimBtn = event.target.closest('[data-client-action="claim-reward"]');
      if (claimBtn) {
        const dni = claimBtn.dataset.dni || '';
        closeClientPortal();
        const barber = BARBERS[activeIndex] || BARBERS[0];
        if (barber) openBooking(barber.id, { claimReward: true, rewardDni: dni });
        return;
      }
      const claimRefBtn = event.target.closest('[data-client-action="claim-referral"]');
      if (claimRefBtn) {
        const dni = claimRefBtn.dataset.dni || '';
        closeClientPortal();
        const barber = BARBERS[activeIndex] || BARBERS[0];
        if (barber) openBooking(barber.id, { claimReferral: true, rewardDni: dni });
        return;
      }
      const copyBtn = event.target.closest('[data-ref-action="copy"]');
      if (copyBtn) {
        const code = copyBtn.dataset.refCode || '';
        const ok = await copyText(buildReferralUrl(code));
        copyBtn.textContent = ok ? '¡Copiado!' : 'Error';
        window.setTimeout(() => { copyBtn.textContent = 'Copiar link'; }, 2200);
        return;
      }
      const flipBtn = event.target.closest('[data-vcard-flip]');
      if (flipBtn) {
        setVirtualCardFlipped(!clientState.cardFlipped);
        return;
      }
      const card = event.target.closest('.vcard');
      if (card && !event.target.closest('button, a') && !card.closest('.vcard-scene.is-locked')) {
        setVirtualCardFlipped(!clientState.cardFlipped);
      }
    });

    container.addEventListener('input', (event) => {
      if (event.target.matches && event.target.matches('[data-vcard-unlock-input]')) {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
        if (event.target.value !== digits) event.target.value = digits;
        const err = container.querySelector('[data-vcard-unlock-error]');
        if (err) { err.hidden = true; err.textContent = ''; }
      } else if (event.target.matches && event.target.matches('[data-vcard-unlock-last4]')) {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
        if (event.target.value !== digits) event.target.value = digits;
        const err = container.querySelector('[data-vcard-unlock-error]');
        if (err) { err.hidden = true; err.textContent = ''; }
      }
    });

    container.addEventListener('submit', async (event) => {
      const form = event.target.closest('[data-vcard-unlock-form]');
      if (!form) return;
      event.preventDefault();
      const input = form.querySelector('[data-vcard-unlock-input]');
      const last4Input = form.querySelector('[data-vcard-unlock-last4]');
      const btn = form.querySelector('.vcard-unlock-pop__go');
      const err = form.querySelector('[data-vcard-unlock-error]');
      const dni = String((input && input.value) || '').replace(/\D/g, '');
      const last4 = String((last4Input && last4Input.value) || '').replace(/\D/g, '');
      if (!/^[0-9]{8}$/.test(dni)) {
        if (err) { err.textContent = 'Ingresa un DNI de 8 dígitos.'; err.hidden = false; }
        if (input) input.focus();
        return;
      }
      if (!/^[0-9]{4}$/.test(last4)) {
        if (err) { err.textContent = 'Ingresa los últimos 4 dígitos de tu celular.'; err.hidden = false; }
        if (last4Input) last4Input.focus();
        return;
      }
      if (btn) btn.disabled = true;
      if (input) input.disabled = true;
      if (last4Input) last4Input.disabled = true;
      try {
        const data = await rpcGetClientBookings(dni, last4);
        const bookings = Array.isArray(data) ? data : [];
        const named = bookings.find((item) => item.customer_name);
        clientState.query = dni;
        clientState.last4 = last4;
        clientState.kind = 'dni';
        clientState.name = named ? String(named.customer_name) : '';
        clientState.bookings = bookings;
        clientState.lockFormOpen = false;
        saveClientSession({ query: dni, last4, kind: 'dni', name: clientState.name });
        playCardUnlockSequence(container, () => {
          loadClientLoyalty('dni', dni, last4);
          window.requestAnimationFrame(() => playCirclesCascade(homeCardEls.mount));
        });
      } catch (error) {
        const msg = String((error && error.message) || '');
        if (err) {
          err.textContent = msg.includes('VERIFICACION_INVALIDA')
            ? 'DNI o últimos 4 dígitos incorrectos. Si aún no tienes citas, haz tu primera reserva.'
            : 'Sin conexión. Intenta otra vez.';
          err.hidden = false;
        }
        if (btn) btn.disabled = false;
        if (input) input.disabled = false;
        if (last4Input) { last4Input.disabled = false; if (msg.includes('VERIFICACION_INVALIDA')) last4Input.focus(); }
      }
    });

    container.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && clientState.lockFormOpen) {
        event.preventDefault();
        setLockFormOpen(false);
        return;
      }
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.target.classList && event.target.classList.contains('vcard') && !event.target.closest('.vcard-scene.is-locked')) {
        event.preventDefault();
        setVirtualCardFlipped(!clientState.cardFlipped);
      }
    });

    if (!prefersReducedMotion) {
      container.addEventListener('pointerover', (event) => {
        const badge = event.target.closest('[data-vcard-unlock]');
        if (badge && (!event.relatedTarget || !badge.contains(event.relatedTarget))) {
          playPadlockRattle(badge);
        }
      });
      container.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        const card = event.target.closest('.vcard');
        if (!card || card.closest('.vcard-scene.is-locked')) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const ry = (px - 0.5) * 14;
        const rx = (0.5 - py) * 12;
        if (hasGsap()) {
          const base = clientState.cardFlipped ? 180 : 0;
          gsap.to(card, {
            transformPerspective: 1200,
            rotationX: rx,
            rotationY: base + ry,
            duration: 0.32,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        } else {
          card.classList.add('is-tilting');
          card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
          card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        }
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      container.addEventListener('pointerleave', () => {
        const card = container.querySelector('.vcard');
        if (!card) return;
        if (hasGsap()) {
          const base = clientState.cardFlipped ? 180 : 0;
          gsap.to(card, { transformPerspective: 1200, rotationX: 0, rotationY: base, duration: 0.55, ease: 'power3.out', overwrite: 'auto' });
        } else {
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        }
        card.style.setProperty('--mx', '30%');
        card.style.setProperty('--my', '24%');
      });
    }
  }

  function lockVirtualCardEverywhere() {
    stopClientLivePolling();
    clearClientSession();
    clientState.query = '';
    clientState.last4 = '';
    clientState.name = '';
    clientState.bookings = [];
    clientState.cardDni = '';
    clientState.cardFlipped = false;
    clientState.lockFormOpen = false;
    clientState.loyaltySummary = null;
    clientState.referralSummary = null;
    clientState.referralCode = '';
    renderHomeVirtualCard();
  }

  function initHomeCard() {
    if (hasGsap()) document.documentElement.classList.add('has-gsap');
    bindVirtualCardContainer(homeCardEls.mount);
    if (homeCardEls.cardLockBtn) {
      homeCardEls.cardLockBtn.addEventListener('click', () => {
        lockVirtualCardEverywhere();
        if (clientEls.dialog && clientEls.dialog.open) showClientLookupView({ clear: true });
      });
    }
    const saved = readClientSession();
    if (saved && saved.kind === 'dni' && /^[0-9]{8}$/.test(String(saved.query || ''))) {
      clientState.query = String(saved.query);
      clientState.last4 = String(saved.last4 || '').replace(/\D/g, '').slice(-4);
      clientState.kind = 'dni';
      clientState.name = String(saved.name || '');
      loadClientLoyalty('dni', String(saved.query), clientState.last4);
    } else {
      renderHomeVirtualCard();
    }
  }

  function readDniCache() {
    try {
      const raw = window.localStorage.getItem(DNI_CACHE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return data && typeof data === 'object' ? data : {};
    } catch (error) { return {}; }
  }

  function readDniCacheName(dni) {
    const cache = readDniCache();
    const entry = cache[dni];
    if (!entry || !entry.name || Date.now() - Number(entry.ts || 0) > DNI_CACHE_TTL) return '';
    return String(entry.name);
  }

  function writeDniCacheName(dni, name) {
    try {
      const cache = readDniCache();
      cache[dni] = { name, ts: Date.now() };
      const keys = Object.keys(cache);
      if (keys.length > 40) {
        keys.sort((a, b) => Number(cache[a].ts || 0) - Number(cache[b].ts || 0));
        keys.slice(0, keys.length - 40).forEach((key) => { delete cache[key]; });
      }
      window.localStorage.setItem(DNI_CACHE_KEY, JSON.stringify(cache));
    } catch (error) { /* sin caché local */ }
  }

  function dniApiUrl(dni) {
    const relative = `/api/dni?dni=${encodeURIComponent(dni)}`;
    const host = window.location.hostname;
    if (window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') {
      return `${DNI_API_FALLBACK}${relative}`;
    }
    return relative;
  }

  const dniRequests = new Map();

  function lookupDniName(rawDni) {
    const dni = String(rawDni || '').replace(/\D/g, '');
    if (!/^[0-9]{8}$/.test(dni)) return Promise.resolve(null);
    const cached = readDniCacheName(dni);
    if (cached) return Promise.resolve(cached);
    if (dniRequests.has(dni)) return dniRequests.get(dni);
    const promise = (async () => {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 9000);
        let response;
        try {
          response = await fetch(dniApiUrl(dni), { headers: { Accept: 'application/json' }, signal: controller.signal });
        } finally {
          window.clearTimeout(timer);
        }
        const data = await response.json().catch(() => null);
        if (!response.ok || !data || !data.ok || !data.name) return null;
        const name = String(data.name).replace(/\s+/g, ' ').trim().slice(0, 120);
        if (!name) return null;
        writeDniCacheName(dni, name);
        return name;
      } catch (error) {
        return null;
      }
    })().then((name) => {
      if (!name) dniRequests.delete(dni);
      return name;
    });
    dniRequests.set(dni, promise);
    return promise;
  }

  let dniLookup = { dni: '', name: '', status: 'idle', promise: null };
  let loyaltyReq = 0;
  let referralReq = 0;
  let phoneReq = 0;
  let lastLoyaltySummary = null;
  let lastReferralSummary = null;
  let lastDniDigits = '';

  function isUsingReward() {
    return Boolean(els.useReward && els.rewardOption && !els.rewardOption.hidden && els.useReward.checked);
  }

  function isUsingReferralReward() {
    return Boolean(els.useReferralReward && els.referralRewardOption && !els.referralRewardOption.hidden && els.useReferralReward.checked);
  }

  function isUsingAnyReward() {
    return isUsingReward() || isUsingReferralReward();
  }

  function syncRewardOption() {
    const field = els.rewardOption;
    const input = els.useReward;
    const refField = els.referralRewardOption;
    const refInput = els.useReferralReward;
    const service = booking.service;
    const dni = (els.dni && els.dni.value ? els.dni.value : '').replace(/\D/g, '');

    if (field && input) {
      const summaryMatches = Boolean(lastLoyaltySummary && lastLoyaltySummary.dni === dni && Number(lastLoyaltySummary.available_rewards) > 0);
      const eligible = Boolean(service && service.category === 'cortes');
      const show = Boolean(eligible && summaryMatches);
      field.hidden = !show;
      if (!show) input.checked = false;
      else if (booking.claimReward) { input.checked = true; booking.claimReward = false; if (refInput) refInput.checked = false; }
    }

    if (refField && refInput) {
      const refMatches = Boolean(lastReferralSummary && lastReferralSummary.dni === dni && Number(lastReferralSummary.available_rewards) > 0);
      const refEligible = Boolean(service && service.category === 'barba');
      const showRef = Boolean(refEligible && refMatches);
      refField.hidden = !showRef;
      if (!showRef) refInput.checked = false;
      else if (booking.claimReferral) { refInput.checked = true; booking.claimReferral = false; if (input) input.checked = false; }
    }

    updateSummary();
    renderMiniTicket();
  }

  function renderDniPhone(dni) {
    const digits = String(dni || '').replace(/\D/g, '');
    const req = ++phoneReq;
    if (!/^[0-9]{8}$/.test(digits)) return;
    const saved = readClientSession();
    const last4 = String(
      (clientState.cardDni === digits ? clientState.last4 : '') ||
      (saved && saved.query === digits ? saved.last4 : '') ||
      ''
    ).replace(/\D/g, '').slice(-4);
    if (!/^[0-9]{4}$/.test(last4)) return;
    supabaseRequest('/rest/v1/rpc/get_client_phone_verified', { method: 'POST', body: { p_dni: digits, p_last4: last4 } })
      .catch((error) => {
        if (isMissingRpcSignature(error)) {
          return supabaseRequest('/rest/v1/rpc/get_client_phone', { method: 'POST', body: { p_dni: digits } });
        }
        return null;
      })
      .then((phone) => {
        if (req !== phoneReq || !els.dni || els.dni.value.replace(/\D/g, '') !== digits) return;
        if (phone && /^9[0-9]{8}$/.test(String(phone))) {
          els.phone.value = formatPhoneInput(String(phone));
          if (els.fieldPhone.classList.contains('has-error')) validatePhone(false);
          if (booking.step === 3) updateActions();
        }
      })
      .catch(() => {});
  }

  function paintDniLoyaltyBox() {
    const el = els.dniLoyalty;
    if (!el) return;
    if (!lastLoyaltySummary && !lastReferralSummary) {
      el.hidden = true;
      el.innerHTML = '';
      el.className = 'dni-loyalty';
      return;
    }
    const parts = [];
    let isReward = false;
    if (lastLoyaltySummary) {
      const attended = Number(lastLoyaltySummary.attended_count) || 0;
      const available = Number(lastLoyaltySummary.available_rewards) || 0;
      const progress = available > 0 ? 9 : (attended % 9);
      const remaining = available > 0 ? 0 : (9 - progress);
      if (available > 0) isReward = true;
      const stamps = [];
      for (let i = 1; i <= 9; i += 1) {
        const done = available > 0 || i <= progress;
        stamps.push(`<span class="mini-stamp${done ? ' is-filled' : ''}" aria-hidden="true">${done ? '✓' : ''}</span>`);
      }
      stamps.push(`<span class="mini-stamp is-gift${available > 0 ? ' is-unlocked' : ''}" aria-hidden="true">${available > 0 ? 'GRATIS' : '10º'}</span>`);
      const text = available > 0
        ? `¡Tienes ${available} corte${available === 1 ? '' : 's'} gratis disponible${available === 1 ? '' : 's'}!`
        : `${progress}/9 cortes · te faltan ${remaining} para el 10º gratis`;
      parts.push(`<div>${escapeHtml(text)}</div><div class="dni-loyalty__stamps" aria-hidden="true">${stamps.join('')}</div>`);
    }
    if (lastReferralSummary) {
      const rAvail = Number(lastReferralSummary.available_rewards) || 0;
      const rProg = Number(lastReferralSummary.progress) || 0;
      const rPend = Number(lastReferralSummary.pending_count) || 0;
      if (rAvail > 0) isReward = true;
      const rStamps = [];
      const filled = rAvail > 0 ? 3 : Math.min(rProg, 3);
      const pendingSlots = rAvail > 0 ? 0 : Math.min(rPend, 3 - filled);
      for (let i = 1; i <= 3; i += 1) {
        if (i <= filled) rStamps.push('<span class="mini-stamp is-filled" aria-hidden="true">✓</span>');
        else if (i <= filled + pendingSlots) rStamps.push('<span class="mini-stamp is-pending" aria-hidden="true">•</span>');
        else rStamps.push('<span class="mini-stamp" aria-hidden="true"></span>');
      }
      rStamps.push(`<span class="mini-stamp is-gift${rAvail > 0 ? ' is-unlocked' : ''}" aria-hidden="true">${rAvail > 0 ? 'BARBA GRATIS' : 'AFEI.'}</span>`);
      const rText = rAvail > 0
        ? `Referidos: ¡${rAvail} afeitada${rAvail === 1 ? '' : 's'} gratis disponible${rAvail === 1 ? '' : 's'}!`
        : `Referidos: ${rProg}/3 amigos${rPend > 0 ? ` (${rPend} pend.)` : ''}`;
      parts.push(`<div style="margin-top:6px">${escapeHtml(rText)}</div><div class="dni-loyalty__stamps" aria-hidden="true">${rStamps.join('')}</div>`);
    }
    el.hidden = false;
    el.className = `dni-loyalty${isReward ? ' is-reward' : ''}`;
    el.innerHTML = parts.join('');
  }

  function renderDniLoyalty(dni) {
    const el = els.dniLoyalty;
    if (!el) return;
    const digits = String(dni || '').replace(/\D/g, '');
    const req = ++loyaltyReq;
    const rReq = ++referralReq;
    if (!/^[0-9]{8}$/.test(digits)) {
      lastLoyaltySummary = null;
      lastReferralSummary = null;
      paintDniLoyaltyBox();
      syncRewardOption();
      return;
    }
    const saved = readClientSession();
    const typedPhoneLast4 = (els.phone && els.phone.value ? els.phone.value.replace(/\D/g, '') : '').length === 9
      ? els.phone.value.replace(/\D/g, '').slice(-4)
      : '';
    const last4 = String(
      (clientState.cardDni === digits ? clientState.last4 : '') ||
      (saved && saved.query === digits ? saved.last4 : '') ||
      typedPhoneLast4 ||
      ''
    ).replace(/\D/g, '').slice(-4);
    rpcWithOptionalLast4('/rest/v1/rpc/get_loyalty_summary', digits, last4).then((summary) => {
      if (req !== loyaltyReq || !els.dni || els.dni.value.replace(/\D/g, '') !== digits) return;
      lastLoyaltySummary = (summary && !summary.locked) ? summary : null;
      paintDniLoyaltyBox();
      syncRewardOption();
    }).catch(() => {
      if (req === loyaltyReq) { lastLoyaltySummary = null; paintDniLoyaltyBox(); syncRewardOption(); }
    });
    rpcWithOptionalLast4('/rest/v1/rpc/get_referral_summary', digits, last4).then((summary) => {
      if (rReq !== referralReq || !els.dni || els.dni.value.replace(/\D/g, '') !== digits) return;
      lastReferralSummary = (summary && !summary.locked) ? summary : null;
      paintDniLoyaltyBox();
      syncRewardOption();
    }).catch(() => {
      if (rReq === referralReq) { lastReferralSummary = null; paintDniLoyaltyBox(); syncRewardOption(); }
    });
  }

  function renderDniLookup() {
    if (!els.dniName) return;
    if (dniLookup.status === 'idle') {
      els.dniName.hidden = true;
      els.dniName.textContent = '';
      els.dniName.className = 'dni-name';
      return;
    }
    els.dniName.hidden = false;
    els.dniName.className = `dni-name${dniLookup.status === 'loading' ? ' is-loading' : dniLookup.status === 'error' ? ' is-error' : ''}`;
    if (dniLookup.status === 'loading') els.dniName.textContent = 'Consultando nombre por DNI…';
    else if (dniLookup.status === 'found') els.dniName.textContent = `Cliente: ${dniLookup.name}`;
    else els.dniName.textContent = 'No se pudo obtener el nombre automáticamente. Puedes continuar.';
    syncSavedDniUi();
  }

  function resetDniLookup() {
    dniLookup = { dni: '', name: '', status: 'idle', promise: null };
    renderDniLookup();
    renderDniLoyalty('');
  }

  function resolveDniName(rawDni) {
    const dni = String(rawDni || '').replace(/\D/g, '');
    if (!/^[0-9]{8}$/.test(dni)) return Promise.resolve(null);
    if (dniLookup.dni === dni && dniLookup.status === 'found') return Promise.resolve(dniLookup.name);
    if (dniLookup.dni === dni && dniLookup.promise) return dniLookup.promise;
    const entry = { dni, name: '', status: 'loading', promise: null };
    dniLookup = entry;
    renderDniLookup();
    const promise = lookupDniName(dni).then((name) => {
      if (dniLookup === entry) {
        entry.name = name || '';
        entry.status = name ? 'found' : 'error';
        entry.promise = null;
        renderDniLookup();
      }
      return name || null;
    });
    entry.promise = promise;
    return promise;
  }

  function readClientSession() {
    try {
      const raw = window.localStorage.getItem(CLIENT_SESSION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.query) return null;
      if (Date.now() - Number(data.savedAt || 0) > 90 * 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(CLIENT_SESSION_KEY);
        return null;
      }
      if ((data.kind || 'dni') === 'dni' && !/^[0-9]{4}$/.test(String(data.last4 || ''))) {
        window.localStorage.removeItem(CLIENT_SESSION_KEY);
        return null;
      }
      return data;
    } catch (error) { return null; }
  }

  function saveClientSession(session) {
    try {
      window.localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify({
        query: session.query,
        last4: String(session.last4 || '').replace(/\D/g, '').slice(-4),
        kind: session.kind || 'dni',
        name: session.name || '',
        savedAt: Date.now()
      }));
    } catch (error) { /* sin persistencia */ }
  }

  function clearClientSession() {
    try { window.localStorage.removeItem(CLIENT_SESSION_KEY); } catch (error) { /* sin persistencia */ }
  }

  function normalizeClientQuery(raw) {
    const value = String(raw || '').replace(/\s+/g, '').toUpperCase();
    if (/^[0-9]{8}$/.test(value)) return { query: value, kind: 'dni' };
    if (/^BF-?[A-Z0-9]{6}$/.test(value)) {
      return { query: value.startsWith('BF-') ? value : `BF-${value.slice(2)}`, kind: 'code' };
    }
    return null;
  }

  function limaDateTimeKey() {
    const now = new Date();
    const datePart = limaDateKey(now);
    const timePart = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
    return `${datePart}T${timePart}`;
  }

  function formatClientDate(dateKey) {
    const date = parseDateKey(dateKey);
    return `${formatShortDate(dateKey)} ${date.getFullYear()}`;
  }

  function formatClientMoney(value) {
    const amount = Number(value) || 0;
    return `S/ ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
  }

  function showClientLookupError(message) {
    clientEls.lookupError.textContent = message;
    clientEls.lookupError.hidden = false;
    clientEls.lookupField.classList.add('has-error');
  }

  function clearClientLookupError() {
    clientEls.lookupError.hidden = true;
    clientEls.lookupError.textContent = '';
    clientEls.lookupField.classList.remove('has-error');
  }

  function setClientLookupLoading(loading) {
    clientState.loading = loading;
    clientEls.lookupBtn.disabled = loading;
    clientEls.lookupInput.disabled = loading;
    if (clientEls.lookupLast4) clientEls.lookupLast4.disabled = loading;
    clientEls.lookupBtnLabel.textContent = loading ? 'Buscando…' : 'Ver mis citas';
  }

  function clearClientNotice() {
    if (!clientEls.notice) return;
    clientEls.notice.hidden = true;
    clientEls.notice.textContent = '';
    clientEls.notice.className = 'client-notice';
  }

  function showClientNotice(message, type = 'success') {
    if (!clientEls.notice) return;
    clientEls.notice.textContent = message;
    clientEls.notice.className = `client-notice${type === 'error' ? ' is-error' : ''}`;
    clientEls.notice.hidden = false;
  }

  function showClientLookupView({ clear = false } = {}) {
    clientEls.lookup.hidden = false;
    clientEls.results.hidden = true;
    if (clientEls.refreshBtn) clientEls.refreshBtn.hidden = true;
    if (clientEls.modalTag) clientEls.modalTag.textContent = 'Mis citas';
    clientEls.dialog.setAttribute('aria-labelledby', 'myBookingsTitle');
    clearClientLookupError();
    clearClientNotice();
    clientState.cancelCode = '';
    clientState.cancelBusy = '';
    if (clear) clientEls.lookupInput.value = '';
  }

  function decorateClientBookings(bookings) {
    const nowKey = limaDateTimeKey();
    return bookings.map((item) => {
      const start = String(item.start_time || '').slice(0, 5);
      const end = String(item.end_time || '').slice(0, 5);
      const key = `${item.booking_date}T${start}`;
      const upcoming = item.status === 'confirmed' && key >= nowKey;
      return {
        ...item,
        _start: start,
        _end: end,
        _key: key,
        _upcoming: upcoming,
        _cancellable: item.status === 'confirmed' && key > nowKey
      };
    }).sort((a, b) => {
      if (a._upcoming !== b._upcoming) return a._upcoming ? -1 : 1;
      return a._upcoming ? a._key.localeCompare(b._key) : b._key.localeCompare(a._key);
    });
  }

  function renderClientCard(item) {
    const cancelled = item.status === 'cancelled';
    const attended = item.status === 'attended';
    const badge = cancelled ? 'Cancelada' : attended ? 'Atendida' : item._upcoming ? 'Confirmada' : 'Finalizada';
    const when = `${formatClientDate(item.booking_date)} · ${formatTime12(item._start)} a ${formatTime12(item._end)}`;
    const meta = `${item.barber_name || 'Barbero'} · ${formatDuration(Number(item.duration_min) || 0)} · ${formatClientMoney(item.price)}`;
    const busy = clientState.cancelBusy === item.code;
    const isConfirming = item._cancellable && clientState.cancelCode === item.code;
    let bottomRight = '';
    if (isConfirming) {
      bottomRight = `
        <div class="client-card__cancel-confirm" role="group" aria-label="Confirmar cancelación de la cita">
          <span>¿Cancelar?</span>
          <button type="button" class="client-pill client-pill--danger" data-client-action="confirm" data-code="${escapeHtml(item.code)}" ${busy ? 'disabled' : ''}>${busy ? '…' : 'Sí'}</button>
          <button type="button" class="client-pill" data-client-action="dismiss" data-code="${escapeHtml(item.code)}" ${busy ? 'disabled' : ''}>No</button>
        </div>
      `;
    } else if (item._upcoming) {
      bottomRight = `
        <div class="client-card__quick">
          <button type="button" class="client-pill client-pill--qr" data-client-action="show-qr" data-code="${escapeHtml(item.code)}">
            <svg class="icon" aria-hidden="true"><use href="#i-qr"></use></svg>
            <span>Mostrar QR</span>
          </button>
          <button type="button" class="client-pill client-pill--calendar" data-client-action="calendar" data-code="${escapeHtml(item.code)}">
            <svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>
            <span>Calendario</span>
          </button>
          ${item._cancellable ? `<button type="button" class="client-pill client-pill--danger" data-client-action="ask" data-code="${escapeHtml(item.code)}">Cancelar</button>` : ''}
        </div>
      `;
    }
    return `
      <article class="client-card${item._upcoming ? ' is-upcoming' : ''}${cancelled ? ' is-cancelled' : ''}${attended ? ' is-attended' : ''}" data-client-card="${escapeHtml(item.code || '')}">
        <div class="client-card__top">
          <span class="client-card__date">${escapeHtml(when)}</span>
          <span class="client-badge${cancelled ? ' is-cancelled' : ''}${attended ? ' is-attended' : ''}">${badge}</span>
        </div>
        <h3 class="client-card__service">${escapeHtml(item.service_name || 'Servicio')}</h3>
        <p class="client-card__meta">${escapeHtml(meta)}</p>
        <div class="client-card__bottom">
          <span class="client-card__code">${escapeHtml(item.code || '')}</span>
          ${bottomRight}
        </div>
      </article>
    `;
  }

  function updateClientBookButton(hasAny, hasUpcoming) {
    if (clientEls.activeNote) clientEls.activeNote.hidden = !hasUpcoming;
    clientEls.bookBtn.hidden = hasUpcoming;
    if (hasUpcoming) return;
    clientEls.bookBtn.textContent = hasAny ? 'Agendar otra cita' : 'Agendar cita';
    const bookIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    bookIcon.setAttribute('class', 'icon');
    bookIcon.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-arrow-right');
    bookIcon.appendChild(use);
    clientEls.bookBtn.appendChild(bookIcon);
  }

  function renderClientTabs(upcomingCount, historyCount) {
    if (!clientEls.tabs) return;
    if (clientEls.countUpcoming) clientEls.countUpcoming.textContent = String(upcomingCount);
    if (clientEls.countHistory) clientEls.countHistory.textContent = String(historyCount);
    $$('[data-client-tab]', clientEls.tabs).forEach((btn) => {
      const active = btn.dataset.clientTab === clientState.activeTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function renderClientList() {
    const allItems = decorateClientBookings(clientState.bookings);
    const upcoming = allItems.filter((item) => item._upcoming);
    const history = allItems.filter((item) => !item._upcoming);
    const tab = clientState.activeTab === 'history' ? 'history' : 'upcoming';
    const visible = tab === 'upcoming' ? upcoming : history;

    renderClientTabs(upcoming.length, history.length);
    clientEls.list.innerHTML = visible.map(renderClientCard).join('');
    clientEls.list.hidden = visible.length === 0;
    clientEls.empty.hidden = visible.length > 0;
    if (visible.length === 0 && clientEls.emptyTitle && clientEls.emptyText) {
      if (allItems.length === 0) {
        clientEls.emptyTitle.textContent = 'Sin citas registradas';
        clientEls.emptyText.textContent = clientState.kind === 'dni'
          ? 'No hay citas con este DNI. Agenda tu primera cita cuando quieras.'
          : 'No encontramos una cita con ese código. Revisa que esté completo.';
      } else if (tab === 'upcoming') {
        clientEls.emptyTitle.textContent = 'No tienes próximas citas';
        clientEls.emptyText.textContent = 'Revisa la pestaña Historial o agenda una nueva cita.';
      } else {
        clientEls.emptyTitle.textContent = 'Sin historial todavía';
        clientEls.emptyText.textContent = 'Tus citas atendidas o canceladas aparecerán aquí.';
      }
    }
    updateClientBookButton(allItems.length > 0, upcoming.length > 0);
    return visible;
  }

  function renderClientResults(bookings, { query, kind }, { focus = true } = {}) {
    clientEls.lookup.hidden = true;
    clientEls.results.hidden = false;
    if (clientEls.refreshBtn) clientEls.refreshBtn.hidden = false;
    clientEls.dialog.setAttribute('aria-labelledby', 'clientResultsTitle');
    clientState.bookings = bookings;
    clientState.cancelCode = '';
    clientState.cancelBusy = '';
    clearClientNotice();
    const decorated = decorateClientBookings(bookings);
    const hasUpcoming = decorated.some((item) => item._upcoming);
    clientState.activeTab = hasUpcoming ? 'upcoming' : (decorated.length ? 'history' : 'upcoming');
    const shortName = shortHolderName(clientState.name || '');
    if (clientEls.modalTag) {
      clientEls.modalTag.textContent = shortName && shortName !== 'Beta Member' ? shortName : 'Mis citas';
    }
    clientEls.resultsTitle.textContent = kind === 'code' ? 'Tu cita' : 'Mis citas';
    clientEls.resultsSub.textContent = kind === 'dni' ? `DNI ${query}` : query;
    renderClientList();
    loadClientLoyalty(kind, query);
    if (focus) window.requestAnimationFrame(() => clientEls.resultsTitle.focus({ preventScroll: true }));
    syncClientLivePolling();
  }

  async function cancelClientBooking(code) {
    if (!code || clientState.cancelBusy) return;
    clientState.cancelBusy = code;
    renderClientList();
    try {
      const body = clientState.kind === 'dni'
        ? { p_query: clientState.query, p_code: code, p_last4: clientState.last4 || '' }
        : { p_query: clientState.query, p_code: code };
      try {
        await supabaseRequest('/rest/v1/rpc/cancel_client_booking', { method: 'POST', body });
      } catch (cancelErr) {
        if (clientState.kind === 'dni' && isMissingRpcSignature(cancelErr)) {
          await supabaseRequest('/rest/v1/rpc/cancel_client_booking', {
            method: 'POST',
            body: { p_query: clientState.query, p_code: code }
          });
        } else {
          throw cancelErr;
        }
      }
      const data = await rpcGetClientBookings(clientState.query, clientState.last4);
      clientState.bookings = Array.isArray(data) ? data : [];
      clientState.cancelCode = '';
      clientState.cancelBusy = '';
      renderClientList();
      loadClientLoyalty(clientState.kind, clientState.query, clientState.last4);
      showClientNotice('Cita cancelada. El horario quedó libre.', 'success');
    } catch (error) {
      const message = String((error && error.message) || '');
      clientState.cancelCode = '';
      clientState.cancelBusy = '';
      try {
        const data = await rpcGetClientBookings(clientState.query, clientState.last4);
        clientState.bookings = Array.isArray(data) ? data : [];
      } catch (refreshError) { /* mantener lista actual */ }
      renderClientList();
      loadClientLoyalty(clientState.kind, clientState.query, clientState.last4);
      if (message.includes('VERIFICACION_INVALIDA')) showClientNotice('Verifica los últimos 4 dígitos de tu celular.', 'error');
      else if (message.includes('CITA_YA_INICIADA')) showClientNotice('Esta cita ya inició y no se puede cancelar.', 'error');
      else if (message.includes('CITA_NO_ACTIVA')) showClientNotice('La cita ya no estaba activa.', 'error');
      else showClientNotice('No se pudo cancelar la cita. Revisa tu conexión e inténtalo de nuevo.', 'error');
    }
  }

  function syncLookupLast4Visibility() {
    if (!clientEls.lookupLast4Field || !clientEls.lookupInput) return;
    const raw = String(clientEls.lookupInput.value || '').trim().toUpperCase();
    const looksLikeDni = /^[0-9]+$/.test(raw);
    clientEls.lookupLast4Field.hidden = !looksLikeDni;
  }

  async function handleClientLookup(rawQuery, { last4: explicitLast4 = '', auto = false } = {}) {
    const normalized = normalizeClientQuery(rawQuery);
    if (!normalized) {
      showClientLookupView();
      if (!auto) {
        showClientLookupError('Ingresa un DNI de 8 dígitos o un código como BF-ABC123.');
        clientEls.lookupInput.focus();
      }
      return;
    }
    const saved = readClientSession();
    const rawLast4 = normalized.kind === 'dni'
      ? String(
        explicitLast4 ||
        (clientEls.lookupLast4 && clientEls.lookupLast4.value) ||
        (saved && saved.query === normalized.query ? saved.last4 : '') ||
        ''
      ).replace(/\D/g, '').slice(0, 4)
      : '';
    if (normalized.kind === 'dni' && !/^[0-9]{4}$/.test(rawLast4)) {
      showClientLookupView();
      clientEls.lookupInput.value = normalized.query;
      syncLookupLast4Visibility();
      if (!auto) {
        showClientLookupError('Ingresa los últimos 4 dígitos del celular con el que reservaste.');
        if (clientEls.lookupLast4) clientEls.lookupLast4.focus();
      }
      return;
    }
    clearClientLookupError();
    const reqId = ++clientState.reqId;
    setClientLookupLoading(true);
    try {
      const data = await rpcGetClientBookings(normalized.query, rawLast4);
      if (reqId !== clientState.reqId) return;
      const bookings = Array.isArray(data) ? data : [];
      const named = bookings.find((item) => item.customer_name);
      clientState.query = normalized.query;
      clientState.last4 = normalized.kind === 'dni' ? rawLast4 : clientState.last4;
      clientState.kind = normalized.kind;
      clientState.name = named ? String(named.customer_name) : '';
      clientState.bookings = bookings;
      if (bookings.length) {
        saveClientSession({
          query: normalized.query,
          last4: normalized.kind === 'dni' ? rawLast4 : '',
          kind: normalized.kind,
          name: clientState.name
        });
      } else if (normalized.kind === 'dni') {
        clearClientSession();
      }
      renderClientResults(bookings, normalized);
    } catch (error) {
      if (reqId !== clientState.reqId) return;
      const msg = String((error && error.message) || '');
      showClientLookupView();
      clientEls.lookupInput.value = normalized.query;
      syncLookupLast4Visibility();
      if (msg.includes('VERIFICACION_INVALIDA')) {
        showClientLookupError('DNI o últimos 4 dígitos incorrectos. Si aún no tienes citas, agenda tu primera reserva.');
        if (clientEls.lookupLast4) clientEls.lookupLast4.focus();
      } else {
        showClientLookupError('No se pudieron cargar tus citas. Revisa tu conexión e inténtalo de nuevo.');
      }
    } finally {
      if (reqId === clientState.reqId) setClientLookupLoading(false);
    }
  }

  function openClientPortal() {
    closeMenu();
    if (els.dialog && els.dialog.open) closeBooking();
    if (!clientEls.dialog) return;
    clearClientLookupError();
    const saved = readClientSession();
    if (!clientEls.dialog.open) {
      if (typeof clientEls.dialog.showModal === 'function') clientEls.dialog.showModal();
      else clientEls.dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('is-modal-open');
    syncClientLivePolling();
    if (saved && saved.query) {
      showClientLookupView();
      clientEls.lookupInput.value = saved.query;
      if (clientEls.lookupLast4) clientEls.lookupLast4.value = saved.last4 || '';
      syncLookupLast4Visibility();
      handleClientLookup(saved.query, { last4: saved.last4 || '', auto: true });
    } else {
      showClientLookupView({ clear: true });
      if (clientEls.lookupLast4) clientEls.lookupLast4.value = '';
      syncLookupLast4Visibility();
      window.requestAnimationFrame(() => clientEls.title.focus({ preventScroll: true }));
    }
  }

  function closeClientPortal() {
    if (!clientEls.dialog || !clientEls.dialog.open) return;
    if (typeof clientEls.dialog.close === 'function') clientEls.dialog.close();
    else clientEls.dialog.removeAttribute('open');
    syncPageModalClass();
    syncClientLivePolling();
  }

  function initClientPortal() {
    if (!clientEls.dialog) return;
    clientEls.openers.forEach((button) => button.addEventListener('click', openClientPortal));
    clientEls.close.addEventListener('click', closeClientPortal);
    clientEls.lookupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      handleClientLookup(clientEls.lookupInput.value, { last4: clientEls.lookupLast4 ? clientEls.lookupLast4.value : '' });
    });
    clientEls.lookupInput.addEventListener('input', () => {
      clearClientLookupError();
      syncLookupLast4Visibility();
    });
    if (clientEls.lookupLast4) {
      clientEls.lookupLast4.addEventListener('input', () => {
        const digits = clientEls.lookupLast4.value.replace(/\D/g, '').slice(0, 4);
        if (clientEls.lookupLast4.value !== digits) clientEls.lookupLast4.value = digits;
        clearClientLookupError();
      });
    }
    clientEls.switchBtn.addEventListener('click', () => {
      const current = clientState.query || '';
      showClientLookupView();
      clientEls.lookupInput.value = current;
      if (clientEls.lookupLast4) clientEls.lookupLast4.value = clientState.kind === 'dni' ? (clientState.last4 || '') : '';
      syncLookupLast4Visibility();
      clientEls.lookupInput.focus();
      clientEls.lookupInput.select();
    });
    clientEls.logoutBtn.addEventListener('click', () => {
      lockVirtualCardEverywhere();
      showClientLookupView({ clear: true });
      clientEls.title.focus({ preventScroll: true });
    });
    if (clientEls.refreshBtn) {
      clientEls.refreshBtn.addEventListener('click', async () => {
        if (!clientState.query || clientEls.refreshBtn.disabled) return;
        clientEls.refreshBtn.disabled = true;
        clientEls.refreshBtn.classList.add('is-refreshing');
        try {
          await handleClientLookup(clientState.query, { auto: true });
          await loadClientLoyalty(clientState.kind, clientState.query);
          showClientNotice('Datos actualizados.', 'success');
        } finally {
          clientEls.refreshBtn.disabled = false;
          clientEls.refreshBtn.classList.remove('is-refreshing');
        }
      });
    }
    if (clientEls.tabs) {
      clientEls.tabs.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-client-tab]');
        if (!btn) return;
        clientState.activeTab = btn.dataset.clientTab === 'history' ? 'history' : 'upcoming';
        clientState.cancelCode = '';
        renderClientList();
      });
    }
    clientEls.bookBtn.addEventListener('click', () => {
      closeClientPortal();
      const barber = BARBERS[activeIndex] || BARBERS[0];
      if (barber) openBooking(barber.id);
    });
    clientEls.list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-client-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.clientAction;
      const code = button.dataset.code || '';
      if (action === 'ask') {
        clientState.cancelCode = code;
        clearClientNotice();
        renderClientList();
        const confirm = clientEls.list.querySelector('[data-client-action="confirm"]');
        if (confirm) confirm.focus({ preventScroll: true });
      } else if (action === 'dismiss') {
        clientState.cancelCode = '';
        renderClientList();
        const ask = clientEls.list.querySelector(`[data-client-action="ask"][data-code="${CSS.escape(code)}"]`);
        if (ask) ask.focus({ preventScroll: true });
      } else if (action === 'confirm') {
        cancelClientBooking(code);
      } else if (action === 'show-qr') {
        const cardToken = getCardQrToken(clientState.cardDni, clientState.loyaltySummary);
        if (cardToken) {
          openQrZoomModal({ token: cardToken });
        } else if (code) {
          openQrZoomModal({
            token: code,
            holder: shortHolderName(clientState.name || ''),
            label: `Cita ${code}`
          });
        }
      } else if (action === 'calendar') {
        const items = decorateClientBookings(Array.isArray(clientState.bookings) ? clientState.bookings : []);
        const item = items.find((entry) => entry && entry.code === code);
        if (item) {
          downloadBookingIcs({
            code: item.code,
            date: item.booking_date,
            time: item._start,
            endTime: item._end,
            serviceDuration: Number(item.duration_min) || 45,
            serviceName: item.service_name || 'Cita',
            barberName: item.barber_name || 'Barbero',
            price: item.price
          });
        }
      }
    });
    clientEls.dialog.addEventListener('click', (event) => {
      if (event.target === clientEls.dialog || event.target === clientEls.layout) closeClientPortal();
    });
    clientEls.dialog.addEventListener('close', () => {
      syncPageModalClass();
      syncClientLivePolling();
    });
    document.addEventListener('visibilitychange', syncClientLivePolling);
  }


  const STEP_META = {
    1: {
      title: 'Elige tu corte',
      sub: (barber) => `Elige el servicio de ${firstName(barber.name)} y revisa el tiempo estimado y el precio.`
    },
    2: {
      title: 'Elige tu hora',
      sub: () => 'Elige el día y luego un horario libre para tu servicio.'
    },
    3: {
      title: 'Tus datos',
      sub: () => 'Solo necesitamos tu celular y DNI para confirmar tu cita.'
    },
    4: {
      title: 'Cita exitosa',
      sub: (barber) => `Te esperamos en The Beta Flow. ${firstName(barber.name)} ya tiene tu silla reservada.`
    }
  };

  function createEmptyBooking(barber) {
    return {
      barber,
      service: null,
      category: 'all',
      claimReward: false,
      claimReferral: false,
      rewardDni: '',
      date: null,
      time: null,
      step: 1,
      days: [],
      slots: [],
      pendingDate: null,
      slotReq: 0,
      confirmed: null,
      customerName: '',
      submitting: false,
      submitStage: 'idle'
    };
  }

  let booking = createEmptyBooking(null);

  function focusStepTitle() {
    if (els.title) els.title.focus({ preventScroll: true });
  }

  function openBooking(barberId, { serviceId = null, claimReward = false, claimReferral = false, rewardDni = '' } = {}) {
    const barber = getBarber(barberId);
    if (!barber) return;
    closeMenu();
    booking = createEmptyBooking(barber);
    booking.days = getDaysForBarber(barber);
    booking.claimReward = Boolean(claimReward);
    booking.claimReferral = Boolean(claimReferral);
    booking.rewardDni = String(rewardDni || '');
    if (claimReward) booking.category = 'cortes';
    else if (claimReferral) booking.category = 'barba';
    if (serviceId) {
      const service = barber.services.find((item) => item.id === serviceId);
      if (service) {
        booking.service = service;
        booking.step = 2;
      }
    }
    hideAlert();
    syncReferralBanner();
    resetDetailsForm();
    fillBookingChrome(barber);
    renderServices();

    if (!els.dialog.open) {
      if (typeof els.dialog.showModal === 'function') els.dialog.showModal();
      else els.dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('is-modal-open');
    renderStep({ focus: false, resetScroll: true });
    requestAnimationFrame(focusStepTitle);
  }

  function closeBooking() {
    if (!els.dialog.open) return;
    booking.slotReq += 1;
    booking.submitting = false;
    if (typeof els.dialog.close === 'function') els.dialog.close();
    else els.dialog.removeAttribute('open');
    syncPageModalClass();
  }

  function backToSelector() {
    closeBooking();
    focusSelector();
  }

  function fillBookingChrome(barber) {
    els.avatar.src = barber.photo;
    els.barberName.textContent = barber.name;
    els.sumBarber.textContent = barber.name;
  }

  function renderServices() {
    if (!booking.barber) return;
    const services = booking.barber.services || [];
    if (!services.length) {
      if (els.serviceFilters) {
        els.serviceFilters.hidden = true;
        els.serviceFilters.innerHTML = '';
      }
      els.serviceList.innerHTML = '<p class="booking-empty">Este barbero aún no tiene servicios disponibles. Elige otro barbero.</p>';
      return;
    }
    const groups = getCategoryGroups(services);
    if (booking.category !== 'all' && !groups.some((group) => group.id === booking.category)) booking.category = 'all';
    if (els.serviceFilters) {
      const showFilters = groups.length > 1;
      els.serviceFilters.hidden = !showFilters;
      els.serviceFilters.innerHTML = showFilters ? categoryChipsHtml(services, booking.category) : '';
    }
    const visible = booking.category === 'all'
      ? services
      : services.filter((service) => (service.category || 'cortes') === booking.category);
    if (!visible.length) {
      els.serviceList.innerHTML = '<p class="booking-empty">No hay servicios en esta categoría.</p>';
      return;
    }
    els.serviceList.innerHTML = visible.map((service) => {
      const selected = Boolean(booking.service && booking.service.id === service.id);
      const category = categoryLabel(service.category);
      return `
        <button type="button" class="service-option${selected ? ' is-selected' : ''}" data-service="${escapeHtml(service.id)}" aria-pressed="${selected}">
          <span class="service-option__icon" aria-hidden="true"><svg class="icon"><use href="#i-${safeIcon(service.icon)}"></use></svg></span>
          <span class="service-option__main">
            <span class="service-option__name">${escapeHtml(service.name)}</span>
            <span class="service-option__desc">${escapeHtml(service.desc)}</span>
            <span class="service-option__meta">
              ${category ? `<span class="service-option__cat">${escapeHtml(category)}</span>` : ''}
              <span>${formatDuration(service.duration)}</span>
              ${service.tag ? `<span class="service-option__tag">${escapeHtml(service.tag)}</span>` : ''}
            </span>
          </span>
          <span class="service-option__price">S/ ${escapeHtml(service.price)}</span>
          <span class="service-option__check" aria-hidden="true"><svg class="icon"><use href="#i-check"></use></svg></span>
        </button>
      `;
    }).join('');
  }

  function selectService(serviceId) {
    if (!booking.barber) return;
    const service = booking.barber.services.find((item) => item.id === serviceId);
    if (!service) return;
    booking.service = service;
    booking.date = null;
    booking.time = null;
    booking.slots = [];
    booking.pendingDate = null;
    booking.slotReq += 1;
    hideAlert();
    $$('.service-option', els.serviceList).forEach((option) => {
      const selected = option.dataset.service === serviceId;
      option.classList.toggle('is-selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
    updateSummary();
    updateActions();
  }

  function updateSummary() {
    const service = booking.service;
    const date = booking.date;
    const time = booking.time;
    const step = booking.step;
    const hasSlot = Boolean(service && date && time);

    els.sumBarber.textContent = booking.barber ? booking.barber.name : '—';
    els.sumService.textContent = service ? service.name : '—';
    els.sumDuration.textContent = service ? formatDuration(service.duration) : '—';
    els.sumDate.textContent = date ? formatShortDate(date) : '—';
    els.sumTime.textContent = time ? formatTime12(time) : '—';
    els.sumPrice.textContent = service ? (isUsingAnyReward() ? 'S/ 0' : `S/ ${service.price}`) : '—';

    const showCode = step === 4 && booking.confirmed;
    els.sumCodeRow.hidden = !showCode;
    if (showCode) els.sumCode.textContent = booking.confirmed.code;

    if (step === 1) {
      els.summaryTitle.textContent = 'Tu servicio';
      els.summarySub.textContent = service ? 'Ahora elige el día y la hora.' : 'Aparece cuando lo elijas.';
    } else if (step === 2) {
      els.summaryTitle.textContent = 'Tu hora';
      if (hasSlot) els.summarySub.textContent = `${formatShortDate(date)} · ${formatTime12(time)}`;
      else els.summarySub.textContent = date ? 'Ahora elige un horario libre.' : 'Aparece cuando la elijas.';
    } else if (step === 3) {
      els.summaryTitle.textContent = 'Tu cita';
      els.summarySub.textContent = hasSlot ? `${formatShortDate(date)} · ${formatTime12(time)}` : 'Revisa que todo esté correcto.';
    } else {
      els.summaryTitle.textContent = 'Confirmada';
      els.summarySub.textContent = hasSlot
        ? `${formatShortDate(date)} · ${formatTime12(time)}. ¡Todo listo!`
        : '¡Todo listo! Guarda tu código de cita.';
    }
  }

  function getKnownClientDni() {
    if (booking.rewardDni && /^[0-9]{8}$/.test(String(booking.rewardDni))) return String(booking.rewardDni);
    if (clientState.cardDni && /^[0-9]{8}$/.test(String(clientState.cardDni))) return String(clientState.cardDni);
    const saved = readClientSession();
    if (saved && saved.kind === 'dni' && /^[0-9]{8}$/.test(String(saved.query || ''))) return String(saved.query);
    return '';
  }

  let editingSavedDni = false;

  function syncSavedDniUi() {
    const chip = $('#savedDniChip');
    const wrap = $('#dniInputWrap');
    const help = $('#dniHelp');
    const val = $('#savedDniValue');
    const nameEl = $('#savedDniName');
    const dniDigits = (els.dni && els.dni.value ? els.dni.value : '').replace(/\D/g, '');
    const showChip = Boolean(!editingSavedDni && /^[0-9]{8}$/.test(dniDigits) && getKnownClientDni() === dniDigits);
    if (chip) chip.hidden = !showChip;
    if (wrap) wrap.hidden = showChip;
    if (help) help.hidden = showChip;
    if (showChip) {
      if (val) val.textContent = `DNI ${dniDigits}`;
      const knownName = (dniLookup.status === 'found' && dniLookup.name)
        ? dniLookup.name
        : (clientState.name || '');
      if (nameEl) nameEl.textContent = knownName || 'DNI guardado en tu cuenta';
      if (els.dniName) els.dniName.hidden = true;
    }
  }

  function updateActions() {
    const step = booking.step;
    els.actions.hidden = step === 4;
    if (step === 4) return;
    els.btnBack.hidden = step === 1;
    els.btnBack.disabled = booking.submitting;
    els.btnNext.classList.remove('is-loading');

    if (step === 3 && booking.submitting) {
      els.btnNext.disabled = true;
      els.btnNext.classList.add('is-loading');
      const loadingLabel = booking.submitStage === 'dni' ? 'Verificando DNI…' : 'Confirmando cita…';
      els.btnNext.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${loadingLabel}</span>`;
      return;
    }

    let label = 'Ver horarios disponibles';
    let icon = 'arrow-right';
    let disabled = false;
    if (step === 1) {
      label = 'Ver horarios disponibles';
      disabled = !booking.service;
    } else if (step === 2) {
      label = 'Continuar';
      disabled = !(booking.date && booking.time);
    } else if (step === 3) {
      label = 'Confirmar cita';
      icon = 'check';
      const phoneOk = /^9[0-9]{8}$/.test((els.phone && els.phone.value ? els.phone.value : '').replace(/\D/g, ''));
      const dniOk = /^[0-9]{8}$/.test((els.dni && els.dni.value ? els.dni.value : '').replace(/\D/g, ''));
      disabled = !(phoneOk && dniOk);
    }
    els.btnNext.disabled = disabled || booking.submitting;
    els.btnNext.innerHTML = `<span>${label}</span><svg class="icon" aria-hidden="true"><use href="#i-${icon}"></use></svg>`;
  }

  function renderStep({ focus = true, resetScroll = true } = {}) {
    if (!booking.barber) return;
    const meta = STEP_META[booking.step];
    els.title.textContent = meta.title;
    els.sub.textContent = meta.sub(booking.barber);

    stepPanels.forEach((panel) => {
      panel.hidden = Number(panel.dataset.step) !== booking.step;
    });
    const successPanel = stepPanels.find((panel) => panel.dataset.step === '4');
    els.dialog.classList.toggle('is-success', booking.step === 4);
    if (booking.step !== 4 && successPanel) successPanel.classList.remove('is-celebrating');
    if (booking.step === 2) renderStep2();
    if (booking.step === 3) {
      const knownDni = getKnownClientDni();
      if (knownDni && !els.dni.value) {
        editingSavedDni = false;
        els.dni.value = knownDni;
        els.dni.dispatchEvent(new Event('input', { bubbles: true }));
      }
      syncSavedDniUi();
      renderMiniTicket();
      syncRewardOption();
    }
    updateSummary();
    updateActions();

    if (resetScroll) {
      els.left.scrollTop = 0;
      els.layout.scrollTop = 0;
    }
    if (focus) requestAnimationFrame(focusStepTitle);
  }

  function goToStep(step, { keepAlert = false } = {}) {
    if (!keepAlert) hideAlert();
    booking.step = step;
    renderStep();
  }

  function showAlert(message, { actionLabel = '', onAction = null } = {}) {
    els.alert.textContent = '';
    const text = document.createElement('span');
    text.textContent = message;
    els.alert.appendChild(text);
    if (actionLabel && typeof onAction === 'function') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'booking__alert-btn';
      button.textContent = actionLabel;
      button.addEventListener('click', onAction);
      els.alert.appendChild(button);
    }
    els.alert.hidden = false;
  }

  function hideAlert() {
    els.alert.hidden = true;
    els.alert.textContent = '';
  }

  /* ---------- Paso 2: días y horarios ---------- */
  function renderStep2() {
    if (!booking.barber || !booking.service) return;
    const service = booking.service;

    els.miniStep2.innerHTML = `<span><strong>${escapeHtml(service.name)}</strong> · ${formatDuration(service.duration)}</span><span class="panel-mini__price">S/ ${escapeHtml(service.price)}</span>`;
    els.scheduleNote.textContent = booking.barber.scheduleSummary;

    if (booking.date && !booking.days.some((day) => day.key === booking.date && day.open)) {
      booking.date = null;
      booking.time = null;
      booking.slots = [];
    }
    els.scheduleDateTitle.textContent = booking.date ? formatLongDate(booking.date) : 'Elige un día';
    renderDayChips();

    if (booking.date) loadSlots(booking.date, { instant: booking.slots.length > 0 || prefersReducedMotion });
    else renderSlotsIdle();
  }

  function renderDayChips() {
    els.dayPicker.innerHTML = booking.days.map((day) => {
      const selected = day.key === booking.date;
      const top = day.open && (day.label === 'Hoy' || day.label === 'Mañana') ? day.label : day.dow;
      const suffix = day.open
        ? `, ${day.dow} ${day.day} de ${day.month}: atiende de ${formatTime12(day.schedule.open)} a ${formatTime12(day.schedule.close)}`
        : `, ${day.dow} ${day.day} de ${day.month}: no atiende`;
      return `
        <button type="button" class="day-btn${day.isToday ? ' is-today' : ''}" data-date="${day.key}"${day.open ? '' : ' disabled'} aria-pressed="${selected}">
          <span class="day-btn__dow">${top}</span>
          <span class="day-btn__num">${day.day}</span>
          <span class="sr-only">${suffix}</span>
        </button>
      `;
    }).join('');
  }

  function syncDayChips() {
    $$('.day-btn', els.dayPicker).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.date === booking.date));
    });
  }

  function selectDay(dateKey) {
    if (!booking.barber || !booking.service) return;
    const day = booking.days.find((item) => item.key === dateKey && item.open);
    if (!day) return;
    if (booking.date === dateKey && (booking.slots.length || booking.pendingDate === dateKey)) return;

    booking.date = dateKey;
    booking.time = null;
    booking.pendingDate = dateKey;
    booking.slots = [];
    hideAlert();
    syncDayChips();
    els.scheduleDateTitle.textContent = formatLongDate(dateKey);
    updateSummary();
    updateActions();
    loadSlots(dateKey, { instant: false });
  }

  function renderSlotsIdle() {
    els.slotsArea.removeAttribute('aria-busy');
    els.slotsArea.innerHTML = `
      <div class="slots-placeholder">
        <svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>
        <div><strong>Elige un día para ver los horarios libres</strong><span>Los cupos de ${escapeHtml(firstName(booking.barber.name))} se calculan según su horario, el servicio y las citas ya tomadas.</span></div>
      </div>
    `;
  }

  function slotsSkeleton() {
    return `<div class="sk sk--title" aria-hidden="true"></div><div class="sk-grid" aria-hidden="true">${Array.from({ length: 8 }, () => '<div class="sk sk--slot"></div>').join('')}</div><span class="sr-only">Consultando horarios disponibles…</span>`;
  }

  function slotSummaryHTML() {
    if (!booking.date || !booking.time || !booking.service) return '';
    const slot = booking.slots.find((item) => item.time === booking.time);
    if (!slot) return '';
    return `
      <div class="slot-summary" role="status">
        <svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>
        <span>Cita el <strong>${formatShortDate(booking.date)}</strong> de <strong>${formatTime12(slot.time)}</strong> a <strong>${formatTime12(slot.end)}</strong> (${formatDuration(booking.service.duration)}).</span>
      </div>
    `;
  }

  function slotButtonHTML(slot) {
    const selected = booking.time === slot.time;
    return `<button type="button" class="slot${selected ? ' is-selected' : ''}" data-time="${slot.time}" aria-pressed="${selected}">${formatTime12(slot.time)}<span class="sr-only"> hasta ${formatTime12(slot.end)}</span></button>`;
  }

  function renderSlots() {
    if (!booking.date || !booking.service) { renderSlotsIdle(); return; }
    const slots = booking.slots;
    if (!slots.length) {
      const isToday = booking.date === limaDateKey();
      els.slotsArea.innerHTML = `
        <div class="slots-placeholder slots-placeholder--empty">
          <svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>
          <div><strong>No hay cupos disponibles para este día</strong><span>${isToday ? 'Ya no hay horarios disponibles hoy para este servicio. Elige otro día.' : `Puede ser el día de descanso de ${escapeHtml(firstName(booking.barber.name))} o que la agenda esté completa. Prueba con otra fecha.`}</span></div>
        </div>
      `;
      return;
    }
    const morning = slots.filter((slot) => slot.minutes < 13 * 60);
    const afternoon = slots.filter((slot) => slot.minutes >= 13 * 60 && slot.minutes < 19 * 60);
    const evening = slots.filter((slot) => slot.minutes >= 19 * 60);
    const groups = [
      { label: 'Mañana', items: morning },
      { label: 'Tarde', items: afternoon },
      { label: 'Noche', items: evening }
    ].filter((group) => group.items.length);

    els.slotsArea.innerHTML = `
      <div class="slots-head">
        <strong>${slots.length} ${slots.length === 1 ? 'horario libre' : 'horarios libres'}</strong>
        <span>Turno de ${formatDuration(booking.service.duration)}</span>
      </div>
      ${groups.map((group) => `
        <div class="slot-group">
          <p class="slot-group__label">${group.label}</p>
          <div class="slot-grid">${group.items.map(slotButtonHTML).join('')}</div>
        </div>
      `).join('')}
      ${booking.time ? slotSummaryHTML() : ''}
    `;
  }

  function renderSlotsError() {
    els.slotsArea.removeAttribute('aria-busy');
    els.slotsArea.innerHTML = `
      <div class="slots-placeholder slots-placeholder--empty">
        <svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>
        <div><strong>No se pudieron cargar los horarios</strong><span>Revisa tu conexión e intenta nuevamente.</span></div>
      </div>
    `;
  }

  async function loadSlots(dateKey, { instant = false } = {}) {
    if (!booking.barber || !booking.service) return;
    booking.slotReq += 1;
    const requestId = booking.slotReq;
    els.slotsArea.setAttribute('aria-busy', 'true');
    if (!instant) els.slotsArea.innerHTML = slotsSkeleton();
    try {
      const slots = await fetchAvailability(booking.barber.id, dateKey, booking.service.id);
      if (requestId !== booking.slotReq) return;
      if (!booking.barber || !booking.service) return;
      booking.slots = slots;
      booking.pendingDate = null;
      els.slotsArea.removeAttribute('aria-busy');
      if (booking.time && !booking.slots.some((slot) => slot.time === booking.time)) booking.time = null;
      renderSlots();
      updateSummary();
      updateActions();
    } catch (error) {
      if (requestId !== booking.slotReq) return;
      booking.slots = [];
      booking.pendingDate = null;
      renderSlotsError();
      updateSummary();
      updateActions();
    }
  }

  function selectSlot(time) {
    const slot = booking.slots.find((item) => item.time === time);
    if (!slot) return;
    booking.time = time;
    hideAlert();
    $$('.slot', els.slotsArea).forEach((button) => {
      const selected = button.dataset.time === time;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const oldSummary = $('.slot-summary', els.slotsArea);
    if (oldSummary) oldSummary.remove();
    els.slotsArea.insertAdjacentHTML('beforeend', slotSummaryHTML());
    updateSummary();
    updateActions();
  }

  function renderMiniTicket() {
    if (!booking.service || !booking.date || !booking.time) return;
    const service = booking.service;
    els.miniStep3.innerHTML = `
      <div><strong>${escapeHtml(service.name)}</strong><br>${formatShortDate(booking.date)} · ${formatTime12(booking.time)} · ${formatDuration(service.duration)}</div>
      <span class="panel-mini__price">S/ ${isUsingAnyReward() ? '0' : escapeHtml(service.price)}</span>
    `;
  }

  /* ---------- Paso 3: validación, confirmación y éxito ---------- */
  function formatPhoneInput(raw) {
    let digits = String(raw).replace(/\D/g, '');
    if (digits.length > 9 && digits.startsWith('51')) digits = digits.slice(2);
    digits = digits.slice(0, 9);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }

  function setFieldError(field, input, errorEl, message) {
    field.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearFieldError(field, input, errorEl) {
    field.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
    errorEl.hidden = true;
    errorEl.textContent = '';
  }

  function validatePhone(requireValue = true) {
    const digits = els.phone.value.replace(/\D/g, '');
    let message = '';
    if (!digits) {
      if (requireValue) message = 'Ingresa tu número de celular.';
    } else if (digits.length !== 9) {
      message = 'El celular debe tener 9 dígitos. Ejemplo: 999 888 777.';
    } else if (!digits.startsWith('9')) {
      message = 'El celular debe empezar con 9.';
    }
    if (message) {
      setFieldError(els.fieldPhone, els.phone, els.phoneError, message);
      return false;
    }
    clearFieldError(els.fieldPhone, els.phone, els.phoneError);
    return Boolean(digits);
  }

  function validateDni(requireValue = true) {
    const digits = els.dni.value.replace(/\D/g, '');
    let message = '';
    if (!digits) {
      if (requireValue) message = 'Ingresa tu número de DNI.';
    } else if (digits.length !== 8) {
      message = 'El DNI debe tener exactamente 8 dígitos.';
    }
    if (message) {
      setFieldError(els.fieldDni, els.dni, els.dniError, message);
      return false;
    }
    clearFieldError(els.fieldDni, els.dni, els.dniError);
    return Boolean(digits);
  }

  function resetDetailsForm() {
    editingSavedDni = false;
    els.form.reset();
    els.phone.value = '';
    els.dni.value = '';
    lastLoyaltySummary = null;
    lastReferralSummary = null;
    lastDniDigits = '';
    if (els.rewardOption) els.rewardOption.hidden = true;
    if (els.useReward) els.useReward.checked = false;
    if (els.referralRewardOption) els.referralRewardOption.hidden = true;
    if (els.useReferralReward) els.useReferralReward.checked = false;
    if (els.dniLoyalty) { els.dniLoyalty.hidden = true; els.dniLoyalty.innerHTML = ''; }
    if (els.successReferral) els.successReferral.hidden = true;
    clearFieldError(els.fieldPhone, els.phone, els.phoneError);
    clearFieldError(els.fieldDni, els.dni, els.dniError);
    resetDniLookup();
    syncSavedDniUi();
  }

  async function handleConfirm() {
    if (booking.submitting || !booking.barber || !booking.service || !booking.date || !booking.time) return;
    const phoneOk = validatePhone(true);
    const dniOk = validateDni(true);
    if (!phoneOk || !dniOk) {
      (phoneOk ? els.dni : els.phone).focus();
      return;
    }
    hideAlert();
    const session = booking;
    const barber = session.barber;
    const service = session.service;
    const phoneDigits = els.phone.value.replace(/\D/g, '');
    const dniDigits = els.dni.value.replace(/\D/g, '');
    session.submitting = true;
    session.submitStage = 'dni';
    updateActions();

    try {
      const customerName = await resolveDniName(dniDigits);
      if (booking !== session || !els.dialog.open) return;
      session.customerName = customerName || '';
      session.submitStage = 'booking';
      updateActions();
      const rewardChecked = Boolean(els.useReward && !els.rewardOption.hidden && els.useReward.checked);
      const referralRewardChecked = Boolean(els.useReferralReward && els.referralRewardOption && !els.referralRewardOption.hidden && els.useReferralReward.checked);
      const activeRefCode = readActiveReferralCode();
      const data = await createBookingRemote({
        barberId: barber.id,
        serviceId: service.id,
        date: session.date,
        time: session.time,
        phone: phoneDigits,
        dni: dniDigits,
        customerName: session.customerName,
        useReward: rewardChecked,
        referralCode: activeRefCode || null,
        useReferralReward: referralRewardChecked
      });
      if (booking !== session || !els.dialog.open) return;
      const result = data || {};
      if (activeRefCode && result.referral_code_used) clearActiveReferralCode();
      const record = {
        id: result.id || '',
        code: result.code || '',
        barberId: barber.id,
        serviceId: service.id,
        serviceName: result.service_name || service.name,
        serviceDuration: Number(result.duration_min) || service.duration,
        price: Number(result.price ?? service.price),
        date: session.date,
        time: String(result.start_time || session.time).slice(0, 5),
        endTime: String(result.end_time || '').slice(0, 5),
        status: result.status || 'confirmed',
        customerName: result.customer_name || session.customerName || '',
        createdAt: new Date().toISOString()
      };
      session.submitting = false;
      session.submitStage = 'idle';
      session.confirmed = Object.assign({}, record, { barberName: barber.name, barberPhoto: barber.photo });
      if (dniDigits) {
        const last4 = phoneDigits.slice(-4);
        saveClientSession({ query: dniDigits, last4, kind: 'dni', name: record.customerName });
        clientState.query = dniDigits;
        clientState.last4 = last4;
        clientState.kind = 'dni';
        clientState.name = record.customerName || '';
        loadClientLoyalty('dni', dniDigits, last4);
      }
      fillSuccess();
      if (dniDigits && els.successReferral) {
        supabaseRequest('/rest/v1/rpc/get_referral_summary', { method: 'POST', body: { p_dni: dniDigits } })
          .then((summary) => {
            if (booking !== session || !els.dialog.open) return;
            const code = summary && summary.code ? String(summary.code) : '';
            if (!code) { els.successReferral.hidden = true; return; }
            els.successRefCode.textContent = code;
            els.copySuccessRef.dataset.refCode = code;
            els.copySuccessRef.textContent = 'Copiar link';
            if (els.shareSuccessRef) els.shareSuccessRef.href = buildReferralWhatsAppUrl(code);
            els.successReferral.hidden = false;
          })
          .catch(() => { if (els.successReferral) els.successReferral.hidden = true; });
      }
      goToStep(4);
      celebrateSuccess();
      copyText(record.code).then((copied) => {
        if (booking !== session || !els.dialog.open) return;
        if (copied) flashCopiedState();
      });
    } catch (error) {
      if (booking !== session || !els.dialog.open) return;
      session.submitting = false;
      session.submitStage = 'idle';
      const message = String((error && error.message) || '');
      const slotIssue = ['HORARIO_OCUPADO', 'HORARIO_PASADO', 'FUERA_DE_HORARIO', 'NO_ATIENDE', 'FECHA_PASADA', 'HORARIO_INVALIDO', 'DESCANSO'].some((code) => message.includes(code));
      if (message.includes('CITA_ACTIVA')) {
        updateActions();
        // No guardamos sesión nueva aquí porque el teléfono aún no fue verificado contra la cita existente.
        showAlert('Ya tienes una cita activa. Podrás reservar otra cuando termine la cita actual.', {
          actionLabel: 'Ver mi cita',
          onAction: () => {
            closeBooking();
            openClientPortal();
          }
        });
      } else if (slotIssue) {
        session.time = null;
        session.slots = [];
        session.pendingDate = null;
        goToStep(2);
        showAlert(message.includes('DESCANSO')
          ? 'El barbero descansa en ese horario. Elige otro día u horario.'
          : message.includes('HORARIO_OCUPADO')
            ? 'Ese horario acaba de ocuparse. Elige otro de los horarios disponibles.'
            : 'Ese horario ya no está disponible. Elige otro día u horario.');
      } else if (message.includes('TELEFONO_NO_COINCIDE')) {
        updateActions();
        showAlert('El celular no coincide con el DNI registrado. Usa el número con el que reservaste antes o pide actualizarlo en el local.');
      } else if (message.includes('RECOMPENSA_NO_APLICA')) {
        updateActions();
        showAlert('Tu corte gratis solo aplica a servicios de la categoría Cortes. Elige otro servicio o desmarca la recompensa.');
      } else if (message.includes('SIN_RECOMPENSA_REFERIDO')) {
        updateActions();
        showAlert('Tu afeitada gratis ya no está disponible. Revisa tu tarjeta de referidos en «Mis citas».');
      } else if (message.includes('RECOMPENSA_REFERIDO_NO_APLICA')) {
        updateActions();
        showAlert('Tu afeitada gratis solo aplica a servicios de la categoría Barba y cejas.');
      } else if (message.includes('SOLO_UNA_RECOMPENSA')) {
        updateActions();
        showAlert('Solo puedes aplicar una recompensa por cita.');
      } else if (message.includes('SIN_RECOMPENSA')) {
        updateActions();
        showAlert('Tu corte gratis ya no está disponible. Revisa tu fidelidad en «Mis citas».');
      } else if (message.includes('SERVICIO_NO_DISPONIBLE') || message.includes('BARBERO_NO_DISPONIBLE')) {
        updateActions();
        showAlert('El servicio ya no está disponible. Vuelve a intentarlo.');
      } else {
        updateActions();
        showAlert('No se pudo guardar la cita. Revisa tu conexión e inténtalo de nuevo.');
      }
    }
  }

  let copyResetTimer = 0;

  function escapeIcsText(value) {
    return String(value == null ? '' : value)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function toIcsUtc(dateKey, hhmm) {
    const [year, month, day] = String(dateKey || '').split('-').map(Number);
    const [hour, minute] = String(hhmm || '09:00').slice(0, 5).split(':').map(Number);
    if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return '';
    // America/Lima is UTC-5 year-round (no DST)
    const utc = new Date(Date.UTC(year, month - 1, day, hour + 5, minute, 0));
    return `${utc.getUTCFullYear()}${pad2(utc.getUTCMonth() + 1)}${pad2(utc.getUTCDate())}T${pad2(utc.getUTCHours())}${pad2(utc.getUTCMinutes())}00Z`;
  }

  function addMinutesToIcsUtc(dateKey, hhmm, minutesToAdd) {
    const [year, month, day] = String(dateKey || '').split('-').map(Number);
    const [hour, minute] = String(hhmm || '09:00').slice(0, 5).split(':').map(Number);
    if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return '';
    const utc = new Date(Date.UTC(year, month - 1, day, hour + 5, minute + (Number(minutesToAdd) || 45), 0));
    return `${utc.getUTCFullYear()}${pad2(utc.getUTCMonth() + 1)}${pad2(utc.getUTCDate())}T${pad2(utc.getUTCHours())}${pad2(utc.getUTCMinutes())}00Z`;
  }

  function downloadBookingIcs(data) {
    if (!data || !data.date || !data.time) return;
    const dtStart = toIcsUtc(data.date, data.time);
    const dtEnd = data.endTime
      ? toIcsUtc(data.date, data.endTime)
      : addMinutesToIcsUtc(data.date, data.time, Number(data.serviceDuration) || 45);
    if (!dtStart || !dtEnd) return;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const summary = `${data.serviceName || 'Cita'} · The Beta Flow`;
    const descParts = [
      data.code ? `Código: ${data.code}` : '',
      data.barberName ? `Barbero: ${data.barberName}` : '',
      data.price !== undefined && data.price !== null ? `Total: S/ ${data.price}` : '',
      `Reserva: ${PUBLIC_SITE_URL}/`
    ].filter(Boolean);
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//The Beta Flow//Agenda//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${escapeIcsText(data.code || `tbf-${dtStart}`)}@thebetaflow`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      `LOCATION:${escapeIcsText(`The Beta Flow · ${LOCATION_LABEL}`)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    const blob = new window.Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cita-${String(data.code || data.date).replace(/[^A-Za-z0-9_-]/g, '')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildBookingWhatsAppUrl(data) {
    const lines = [
      'Hola, acabo de agendar mi cita en The Beta Flow.',
      `Código: ${data.code}`,
      data.customerName ? `Cliente: ${data.customerName}` : null,
      `Servicio: ${data.serviceName} · ${data.barberName}`,
      `Día: ${formatShortDate(data.date)} · ${formatTime12(data.time)}`,
      `Total: S/ ${data.price}`
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function fillSuccess() {
    const data = booking.confirmed;
    if (!data) return;
    els.successCode.textContent = data.code;
    els.successAvatar.src = data.barberPhoto;
    els.successBarber.textContent = data.barberName;
    els.successService.textContent = data.serviceName;
    els.successDate.textContent = formatShortDate(data.date);
    els.successTime.textContent = formatTime12(data.time);
    els.successDuration.textContent = formatDuration(data.serviceDuration);
    els.successName.textContent = data.customerName || '—';
    els.successTotal.textContent = `S/ ${data.price}`;
    window.clearTimeout(copyResetTimer);
    els.copyCode.textContent = 'Copiar';
    els.copyCode.classList.remove('is-copied');
    els.copyCode.removeAttribute('aria-label');
    if (els.btnDone) els.btnDone.href = buildBookingWhatsAppUrl(data);
  }

  function flashCopiedState() {
    if (!els.copyCode) return;
    window.clearTimeout(copyResetTimer);
    els.copyCode.textContent = '¡Copiado!';
    els.copyCode.classList.add('is-copied');
    els.copyCode.setAttribute('aria-label', 'Código copiado al portapapeles');
    copyResetTimer = window.setTimeout(() => {
      els.copyCode.textContent = 'Copiar';
      els.copyCode.classList.remove('is-copied');
      els.copyCode.removeAttribute('aria-label');
    }, 2600);
  }

  function celebrateSuccess() {
    const successPanel = stepPanels.find((panel) => panel.dataset.step === '4');
    const burst = $('#successBurst');
    if (!successPanel) return;
    successPanel.classList.remove('is-celebrating');
    void successPanel.offsetWidth;
    successPanel.classList.add('is-celebrating');
    if (!burst) return;
    burst.innerHTML = '';
    if (prefersReducedMotion) return;
    const colors = ['#0b0b0b', '#4d4d55', '#8d8d90', '#1f7a4c', '#d8d8dc'];
    const count = 22;
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('i');
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const distance = 46 + Math.random() * 78;
      particle.style.setProperty('--dx', `${(Math.cos(angle) * distance).toFixed(1)}px`);
      particle.style.setProperty('--dy', `${(Math.sin(angle) * distance).toFixed(1)}px`);
      particle.style.setProperty('--rot', `${Math.round(Math.random() * 360)}deg`);
      particle.style.setProperty('--delay', `${Math.round(Math.random() * 90)}ms`);
      particle.style.setProperty('--size', `${(4 + Math.random() * 5).toFixed(1)}px`);
      particle.style.background = colors[i % colors.length];
      if (i % 3 === 0) particle.classList.add('is-bar');
      burst.appendChild(particle);
    }
    window.setTimeout(() => {
      if (successPanel.classList.contains('is-celebrating')) burst.innerHTML = '';
    }, 1400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* método alternativo */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function goNext() {
    if (booking.submitting) return;
    if (booking.step === 1) { if (booking.service) goToStep(2); }
    else if (booking.step === 2) { if (booking.date && booking.time) goToStep(3); }
    else if (booking.step === 3) handleConfirm();
  }

  function goBack() {
    if (booking.submitting) return;
    if (booking.step === 2) goToStep(1);
    else if (booking.step === 3) goToStep(2);
  }

  function initBooking() {
    if (els.serviceFilters) {
      els.serviceFilters.addEventListener('click', (event) => {
        const chip = event.target.closest('.category-chip');
        if (!chip) return;
        booking.category = chip.dataset.category;
        renderServices();
        const active = Array.from(els.serviceFilters.querySelectorAll('.category-chip')).find((item) => item.dataset.category === booking.category);
        if (active) active.focus({ preventScroll: true });
      });
    }
    els.serviceList.addEventListener('click', (event) => {
      const option = event.target.closest('.service-option');
      if (option) selectService(option.dataset.service);
    });
    els.dayPicker.addEventListener('click', (event) => {
      const button = event.target.closest('.day-btn');
      if (button && !button.disabled) selectDay(button.dataset.date);
    });
    els.slotsArea.addEventListener('click', (event) => {
      const slot = event.target.closest('.slot');
      if (slot) selectSlot(slot.dataset.time);
    });

    els.phone.addEventListener('input', () => {
      const formatted = formatPhoneInput(els.phone.value);
      if (els.phone.value !== formatted) els.phone.value = formatted;
      if (els.fieldPhone.classList.contains('has-error')) validatePhone(false);
      if (booking.step === 3) updateActions();
    });
    els.phone.addEventListener('blur', () => {
      if (els.phone.value.trim() || els.fieldPhone.classList.contains('has-error')) validatePhone(false);
    });
    els.dni.addEventListener('input', () => {
      const digits = els.dni.value.replace(/\D/g, '').slice(0, 8);
      if (els.dni.value !== digits) els.dni.value = digits;
      if (els.fieldDni.classList.contains('has-error')) validateDni(false);
      if (dniLookup.dni && dniLookup.dni !== digits) resetDniLookup();
      else if (digits.length < 8 && dniLookup.status !== 'idle') resetDniLookup();
      if (digits !== lastDniDigits) {
        lastDniDigits = digits;
        renderDniLoyalty(digits);
        renderDniPhone(digits);
      }
      syncSavedDniUi();
      if (booking.step === 3) updateActions();
    });
    const savedDniEditBtn = $('#savedDniEdit');
    if (savedDniEditBtn) {
      savedDniEditBtn.addEventListener('click', () => {
        editingSavedDni = true;
        syncSavedDniUi();
        if (els.dni) {
          els.dni.focus();
          els.dni.select();
        }
      });
    }
    els.dni.addEventListener('blur', () => {
      if (els.dni.value.trim() || els.fieldDni.classList.contains('has-error')) validateDni(false);
    });
    if (els.useReward) {
      els.useReward.addEventListener('change', () => {
        if (els.useReward.checked && els.useReferralReward) els.useReferralReward.checked = false;
        updateSummary();
        renderMiniTicket();
      });
    }
    if (els.useReferralReward) {
      els.useReferralReward.addEventListener('change', () => {
        if (els.useReferralReward.checked && els.useReward) els.useReward.checked = false;
        updateSummary();
        renderMiniTicket();
      });
    }
    if (els.referralBannerClear) {
      els.referralBannerClear.addEventListener('click', () => {
        clearActiveReferralCode();
        syncReferralBanner();
      });
    }
    if (els.copySuccessRef) {
      els.copySuccessRef.addEventListener('click', async () => {
        const code = els.copySuccessRef.dataset.refCode || '';
        const ok = await copyText(buildReferralUrl(code));
        els.copySuccessRef.textContent = ok ? '¡Link copiado!' : 'No se pudo copiar';
        window.setTimeout(() => { els.copySuccessRef.textContent = 'Copiar link'; }, 2200);
      });
    }
    els.form.addEventListener('submit', (event) => {
      event.preventDefault();
      handleConfirm();
    });

    els.btnNext.addEventListener('click', goNext);
    els.btnBack.addEventListener('click', goBack);
    els.close.addEventListener('click', closeBooking);
    els.changeBarber.addEventListener('click', backToSelector);

    els.dialog.addEventListener('click', (event) => {
      if (event.target === els.dialog) closeBooking();
    });
    els.dialog.addEventListener('close', () => {
      syncPageModalClass();
      booking.slotReq += 1;
      booking.submitting = false;
      booking.submitStage = 'idle';
      updateHeroNextSlot();
    });

    els.copyCode.addEventListener('click', async () => {
      if (!booking.confirmed) return;
      const copied = await copyText(booking.confirmed.code);
      if (copied) {
        flashCopiedState();
      } else {
        els.copyCode.textContent = 'No se pudo copiar';
        window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(() => {
          els.copyCode.textContent = 'Copiar';
          els.copyCode.classList.remove('is-copied');
        }, 1900);
      }
    });

    if (els.btnAddCalendar) {
      els.btnAddCalendar.addEventListener('click', () => {
        if (!booking.confirmed) return;
        downloadBookingIcs(booking.confirmed);
      });
    }
    els.btnMyBookings.addEventListener('click', () => {
      closeBooking();
      openClientPortal();
    });
    els.btnDone.addEventListener('click', (event) => {
      if (!booking.confirmed) {
        event.preventDefault();
        return;
      }
      const url = buildBookingWhatsAppUrl(booking.confirmed);
      els.btnDone.href = url;
      // No cerramos el modal en 160ms para no interrumpir la apertura de WhatsApp ni perder el código.
    });
  }

  /* =========================================================
     Actualizar datos públicos (barberos, servicios, precios)
     ========================================================= */
  function initRefreshSite() {
    const button = $('#refreshSite');
    const label = $('#refreshSiteLabel');
    if (!button) return;
    let busy = false;
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      button.classList.add('is-refreshing');
      if (label) label.textContent = 'Actualizando…';
      try {
        const currentId = BARBERS[activeIndex] ? BARBERS[activeIndex].id : '';
        const ok = await loadCatalogFromSupabase();
        if (ok) {
          const idx = BARBERS.findIndex((barber) => barber.id === currentId);
          activeIndex = idx >= 0 ? idx : 0;
          renderHeroLineup();
          applyActiveBarber(activeIndex, { animate: false });
        }
        if (label) label.textContent = ok ? 'Actualizado' : 'Sin conexión';
      } catch (error) {
        if (label) label.textContent = 'Sin conexión';
      } finally {
        window.setTimeout(() => {
          busy = false;
          button.disabled = false;
          button.classList.remove('is-refreshing');
          if (label) label.textContent = 'Actualizar';
        }, 1400);
      }
    });
  }

  /* =========================================================
     Promoción de fidelidad (ventana al inicio)
     ========================================================= */
  const PROMO_KEY = 'thebetaflow.promo.corteGratis';
  const promoDialog = $('#promoDialog');
  let promoBound = false;

  function markPromoClosed() {
    try { window.sessionStorage.setItem(PROMO_KEY, '1'); } catch (error) { /* sin persistencia */ }
  }

  function syncPageModalClass() {
    const qrDialog = $('#qrZoomDialog');
    const anyOpen = Boolean(
      (promoDialog && promoDialog.open) ||
      (qrDialog && qrDialog.open) ||
      (clientEls.dialog && clientEls.dialog.open) ||
      (els.dialog && els.dialog.open)
    );
    document.documentElement.classList.toggle('is-modal-open', anyOpen);
  }

  function closePromo() {
    if (!promoDialog || !promoDialog.open) return;
    if (typeof promoDialog.close === 'function') promoDialog.close();
    else promoDialog.removeAttribute('open');
    markPromoClosed();
    syncPageModalClass();
  }

  function initPromo() {
    if (!promoDialog || promoBound) return;
    promoBound = true;
    const closeBtn = $('#promoClose');
    const dismiss = $('#promoDismiss');
    const cta = $('#promoCta');
    if (closeBtn) closeBtn.addEventListener('click', closePromo);
    if (dismiss) dismiss.addEventListener('click', closePromo);
    if (cta) cta.addEventListener('click', () => {
      closePromo();
      const barber = BARBERS[activeIndex] || BARBERS[0];
      if (barber) openBooking(barber.id, { claimReward: true });
    });
    promoDialog.addEventListener('click', (event) => {
      if (event.target === promoDialog) closePromo();
    });
    promoDialog.addEventListener('close', () => {
      markPromoClosed();
      syncPageModalClass();
    });
  }

  function maybeOpenPromo() {
    // Desactivado: la tarjeta 3D ahora es accesible desde la barra inferior ("Tarjeta").
  }

  /* =========================================================
     Inicio
     ========================================================= */
  async function init() {
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
    initSound();
    initPromo();
    initRefreshSite();
    initSplash();
    initHeader();
    initClientPortal();
    initQrZoomModal();
    initHomeCard();
    initReveals();
    await loadCatalogFromSupabase();
    initHero();
    applyInitialQuery();
    initBooking();
    updateHeroNextSlot();
  }

  init();
})();
