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

  function toMinutes(hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    return hours * 60 + minutes;
  }

  function toHHMM(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    return `${pad2(hours)}:${pad2(minutes)}`;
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

  function hashString(text) {
    let hash = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) | 0;
      let t = Math.imul(value ^ (value >>> 15), 1 | value);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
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

  async function createBookingRemote({ barberId, serviceId, date, time, phone, dni, customerName, useReward = false }) {
    return supabaseRequest('/rest/v1/rpc/create_booking', {
      method: 'POST',
      body: { p_barber_id: barberId, p_service_id: serviceId, p_date: date, p_start_time: time, p_phone: phone, p_dni: dni, p_customer_name: customerName || null, p_use_reward: Boolean(useReward) }
    });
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
        supabaseRequest('/rest/v1/barbers?select=*&active=eq.true&order=sort_order.asc,created_at.asc'),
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
        photo: barber.photo,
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
    const now = new Date();
    const todayKey = toDateKey(now);
    const tomorrowKey = toDateKey(addDays(now, 1));

    return Array.from({ length: DAYS_AHEAD }, (_, index) => {
      const date = addDays(now, index);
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
  const menuCloseEl = $('#menuClose');
  const menuBookEl = $('#menuBook');
  const menuRegions = [topbarEl, $('main'), $('.footer')];

  function closeMenu({ returnFocus = false } = {}) {
    if (!menuEl || !menuEl.classList.contains('is-open')) return;
    menuEl.classList.remove('is-open');
    menuEl.setAttribute('aria-hidden', 'true');
    if (menuScrimEl) menuScrimEl.classList.remove('is-open');
    menuToggleEl.setAttribute('aria-expanded', 'false');
    menuToggleEl.setAttribute('aria-label', 'Abrir menú');
    menuRegions.forEach((region) => { if (region) region.inert = false; });
    document.body.classList.remove('menu-open');
    if (returnFocus) menuToggleEl.focus({ preventScroll: true });
  }

  function openMenu() {
    menuEl.classList.add('is-open');
    menuEl.setAttribute('aria-hidden', 'false');
    if (menuScrimEl) menuScrimEl.classList.add('is-open');
    menuToggleEl.setAttribute('aria-expanded', 'true');
    menuToggleEl.setAttribute('aria-label', 'Cerrar menú');
    menuRegions.forEach((region) => { if (region) region.inert = true; });
    document.body.classList.add('menu-open');
    window.setTimeout(() => {
      if (!menuEl.classList.contains('is-open')) return;
      const firstLink = $('.menu__link', menuEl);
      if (firstLink) firstLink.focus({ preventScroll: true });
    }, 40);
  }

  function initHeader() {
    menuToggleEl.addEventListener('click', () => {
      if (menuEl.classList.contains('is-open')) closeMenu({ returnFocus: true });
      else openMenu();
    });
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
    $$('.num', numsEl).forEach((button, i) => button.setAttribute('aria-pressed', String(i === activeIndex)));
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
    const legacyParams = params.has('agendar') || params.has('book') || params.has('barber') || params.has('service');
    if (legacyParams && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }

  function initHero() {
    lineupEl.innerHTML = BARBERS.map((barber, index) => `
      <button type="button" class="lineup__card" data-index="${index}" data-barber="${escapeHtml(barber.id)}">
        <img src="${escapeHtml(barber.photo)}" alt="" width="800" height="1000" decoding="async" draggable="false">
      </button>
    `).join('');
    numsEl.innerHTML = BARBERS.map((barber, index) => `
      <button type="button" class="num" data-index="${index}">${index + 1}<span class="sr-only">: ver a ${escapeHtml(barber.name)} y sus servicios</span></button>
    `).join('');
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
    btnDone: $('#btnDone')
  };
  const stepPanels = $$('.wizard-step', els.panel);
  const SLOT_DELAY = prefersReducedMotion ? 0 : 280;

  /* =========================================================
     DNI (nombre automático) + portal "Mis citas"
     ========================================================= */
  const CLIENT_SESSION_KEY = 'thebetaflow.client.v1';
  const DNI_CACHE_KEY = 'thebetaflow.dni.cache.v1';
  const DNI_CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
  const DNI_API_FALLBACK = 'https://the-beta-flow.vercel.app';

  const clientEls = {
    dialog: $('#myBookingsDialog'),
    layout: $('.client-modal__layout', $('#myBookingsDialog') || document),
    close: $('#myBookingsClose'),
    lookup: $('#clientLookup'),
    results: $('#clientResults'),
    title: $('#myBookingsTitle'),
    resultsTitle: $('#clientResultsTitle'),
    lookupForm: $('#clientLookupForm'),
    lookupField: $('#clientLookupField'),
    lookupInput: $('#lookupInput'),
    lookupError: $('#lookupError'),
    lookupBtn: $('#lookupBtn'),
    lookupBtnLabel: $('#lookupBtnLabel'),
    hello: $('#clientHello'),
    resultsSub: $('#clientResultsSub'),
    notice: $('#clientNotice'),
    loyalty: $('#clientLoyalty'),
    list: $('#clientList'),
    empty: $('#clientEmpty'),
    emptyText: $('#clientEmptyText'),
    refreshBtn: $('#clientRefresh'),
    refreshLabel: $('#clientRefreshLabel'),
    switchBtn: $('#clientSwitch'),
    logoutBtn: $('#clientLogout'),
    bookBtn: $('#clientBookAnother'),
    openers: [$('#openMyBookings'), ...$$('[data-open-my-bookings]')].filter(Boolean)
  };
  const clientState = { loading: false, reqId: 0, query: '', kind: 'dni', name: '', bookings: [], cancelCode: '', cancelBusy: '', loyaltyReq: 0 };

  function renderClientLoyalty(summary, dni) {
    const el = clientEls.loyalty;
    if (!el) return;
    if (!summary) { el.hidden = true; el.innerHTML = ''; return; }
    const rewards = Number(summary.available_rewards) || 0;
    const progress = Number(summary.progress) || 0;
    const remaining = Number(summary.remaining) || 0;
    el.hidden = false;
    if (rewards > 0) {
      el.innerHTML = `<div class="client-loyalty__card is-reward">
        <div class="client-loyalty__text">
          <span class="client-loyalty__kicker">Fidelidad · ${Number(summary.attended_count) || 0} citas atendidas</span>
          <strong>¡Tienes ${rewards} corte${rewards === 1 ? '' : 's'} gratis disponible${rewards === 1 ? '' : 's'}!</strong>
          <p>Puedes reclamarlo en tu próxima cita de corte. Se aplicará automáticamente al reservar.</p>
        </div>
        <button type="button" class="client-pill client-pill--reward" data-client-action="claim-reward" data-dni="${escapeHtml(dni)}">Reclamar corte gratis</button>
      </div>`;
    } else {
      el.innerHTML = `<div class="client-loyalty__card">
        <div class="client-loyalty__text">
          <span class="client-loyalty__kicker">Fidelidad</span>
          <strong>${progress}/10 citas</strong>
          <p>Te faltan ${remaining} ${remaining === 1 ? 'cita' : 'citas'} para tu próximo corte gratis.</p>
        </div>
      </div>`;
    }
  }

  async function loadClientLoyalty(kind, query) {
    const el = clientEls.loyalty;
    const req = ++clientState.loyaltyReq;
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
    const dni = String(query || '').replace(/\D/g, '');
    if (kind !== 'dni' || !/^[0-9]{8}$/.test(dni)) return;
    try {
      const summary = await supabaseRequest('/rest/v1/rpc/get_loyalty_summary', { method: 'POST', body: { p_dni: dni } });
      if (req !== clientState.loyaltyReq) return;
      renderClientLoyalty(summary, dni);
    } catch (error) { /* sin fidelidad visible */ }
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
  let phoneReq = 0;
  let lastLoyaltySummary = null;

  function isUsingReward() {
    return Boolean(els.useReward && els.rewardOption && !els.rewardOption.hidden && els.useReward.checked);
  }

  function syncRewardOption() {
    const field = els.rewardOption;
    const input = els.useReward;
    if (!field || !input) return;
    const service = booking.service;
    const dni = (els.dni && els.dni.value ? els.dni.value : '').replace(/\D/g, '');
    const summaryMatches = Boolean(lastLoyaltySummary && lastLoyaltySummary.dni === dni && Number(lastLoyaltySummary.available_rewards) > 0);
    const eligible = Boolean(service && service.category === 'cortes');
    const show = Boolean(eligible && summaryMatches);
    field.hidden = !show;
    if (!show) input.checked = false;
    else if (booking.claimReward) { input.checked = true; booking.claimReward = false; }
    updateSummary();
    renderMiniTicket();
  }

  function renderDniPhone(dni) {
    const digits = String(dni || '').replace(/\D/g, '');
    const req = ++phoneReq;
    if (!/^[0-9]{8}$/.test(digits)) return;
    supabaseRequest('/rest/v1/rpc/get_client_phone', { method: 'POST', body: { p_dni: digits } }).then((phone) => {
      if (req !== phoneReq || !els.dni || els.dni.value.replace(/\D/g, '') !== digits) return;
      if (phone && /^9[0-9]{8}$/.test(String(phone))) {
        els.phone.value = formatPhoneInput(String(phone));
        if (els.fieldPhone.classList.contains('has-error')) validatePhone(false);
      }
    }).catch(() => {});
  }

  function renderDniLoyalty(dni) {
    const el = els.dniLoyalty;
    if (!el) return;
    const digits = String(dni || '').replace(/\D/g, '');
    const req = ++loyaltyReq;
    if (!/^[0-9]{8}$/.test(digits)) {
      lastLoyaltySummary = null;
      el.hidden = true;
      el.textContent = '';
      syncRewardOption();
      return;
    }
    supabaseRequest('/rest/v1/rpc/get_loyalty_summary', { method: 'POST', body: { p_dni: digits } }).then((summary) => {
      if (req !== loyaltyReq || !els.dni || els.dni.value.replace(/\D/g, '') !== digits) return;
      if (!summary) { lastLoyaltySummary = null; el.hidden = true; syncRewardOption(); return; }
      lastLoyaltySummary = summary;
      const available = Number(summary.available_rewards) || 0;
      const progress = Number(summary.progress) || 0;
      const remaining = Number(summary.remaining) || 0;
      el.hidden = false;
      el.className = `dni-loyalty${available > 0 ? ' is-reward' : ''}`;
      el.textContent = available > 0
        ? `Tienes ${available} corte${available === 1 ? '' : 's'} gratis disponible${available === 1 ? '' : 's'} · Fidelidad: ${summary.attended_count} citas atendidas.`
        : `Fidelidad: ${progress}/10 · Te faltan ${remaining} ${remaining === 1 ? 'cita' : 'citas'} para tu corte gratis.`;
      syncRewardOption();
    }).catch(() => {
      if (req === loyaltyReq) { lastLoyaltySummary = null; el.hidden = true; el.textContent = ''; syncRewardOption(); }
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
      return data;
    } catch (error) { return null; }
  }

  function saveClientSession(session) {
    try {
      window.localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify({
        query: session.query,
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
    const datePart = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    const timePart = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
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
    let actions = '';
    if (item._cancellable) {
      if (clientState.cancelCode === item.code) {
        actions = `
          <div class="client-card__actions">
            <div class="client-card__cancel-confirm" role="group" aria-label="Confirmar cancelación de la cita">
              <span>¿Cancelar esta cita?</span>
              <button type="button" class="client-pill client-pill--danger" data-client-action="confirm" data-code="${escapeHtml(item.code)}" ${busy ? 'disabled' : ''}>${busy ? 'Cancelando…' : 'Sí, cancelar'}</button>
              <button type="button" class="client-pill" data-client-action="dismiss" data-code="${escapeHtml(item.code)}" ${busy ? 'disabled' : ''}>No</button>
            </div>
          </div>
        `;
      } else {
        actions = `
          <div class="client-card__actions">
            <button type="button" class="client-pill client-pill--danger" data-client-action="ask" data-code="${escapeHtml(item.code)}">Cancelar cita</button>
          </div>
        `;
      }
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
          ${item.customer_name ? `<span class="client-card__name">${escapeHtml(item.customer_name)}</span>` : ''}
        </div>
        ${actions}
      </article>
    `;
  }

  function updateClientBookButton(hasBookings) {
    clientEls.bookBtn.textContent = hasBookings ? 'Agendar otra cita' : 'Agendar cita';
    const bookIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    bookIcon.setAttribute('class', 'icon');
    bookIcon.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-arrow-right');
    bookIcon.appendChild(use);
    clientEls.bookBtn.appendChild(bookIcon);
  }

  function renderClientList() {
    const items = decorateClientBookings(clientState.bookings);
    clientEls.list.innerHTML = items.map(renderClientCard).join('');
    clientEls.list.hidden = items.length === 0;
    clientEls.empty.hidden = items.length > 0;
    updateClientBookButton(items.length > 0);
    return items;
  }

  function renderClientResults(bookings, { query, kind }, { focus = true } = {}) {
    clientEls.lookup.hidden = true;
    clientEls.results.hidden = false;
    clientEls.dialog.setAttribute('aria-labelledby', 'clientResultsTitle');
    clientState.bookings = bookings;
    clientState.cancelCode = '';
    clientState.cancelBusy = '';
    clearClientNotice();
    const name = clientState.name || '';
    clientEls.hello.textContent = name ? `Hola, ${name}` : (kind === 'code' ? 'Cita encontrada' : 'Tus reservas');
    clientEls.resultsTitle.textContent = kind === 'code' ? 'Tu cita' : 'Tus citas';
    clientEls.resultsSub.textContent = kind === 'dni'
      ? `Estas son las citas registradas con el DNI ${query}.`
      : `Reserva encontrada con el código ${query}.`;
    renderClientList();
    loadClientLoyalty(kind, query);
    clientEls.emptyText.textContent = kind === 'dni'
      ? 'No hay citas registradas con ese DNI. Revisa el número o agenda tu primera cita.'
      : 'No encontramos una cita con ese código. Revisa que esté completo (por ejemplo BF-ABC123).';
    if (focus) window.requestAnimationFrame(() => clientEls.resultsTitle.focus({ preventScroll: true }));
  }

  async function cancelClientBooking(code) {
    if (!code || clientState.cancelBusy) return;
    clientState.cancelBusy = code;
    renderClientList();
    try {
      await supabaseRequest('/rest/v1/rpc/cancel_client_booking', {
        method: 'POST',
        body: { p_query: clientState.query, p_code: code }
      });
      const data = await supabaseRequest('/rest/v1/rpc/get_client_bookings', {
        method: 'POST',
        body: { p_query: clientState.query }
      });
      clientState.bookings = Array.isArray(data) ? data : [];
      clientState.cancelCode = '';
      clientState.cancelBusy = '';
      renderClientList();
      loadClientLoyalty(clientState.kind, clientState.query);
      showClientNotice('Cita cancelada. El horario quedó libre.', 'success');
    } catch (error) {
      const message = String((error && error.message) || '');
      clientState.cancelCode = '';
      clientState.cancelBusy = '';
      try {
        const data = await supabaseRequest('/rest/v1/rpc/get_client_bookings', {
          method: 'POST',
          body: { p_query: clientState.query }
        });
        clientState.bookings = Array.isArray(data) ? data : [];
      } catch (refreshError) { /* mantener lista actual */ }
      renderClientList();
      loadClientLoyalty(clientState.kind, clientState.query);
      if (message.includes('CITA_YA_INICIADA')) showClientNotice('Esta cita ya inició y no se puede cancelar.', 'error');
      else if (message.includes('CITA_NO_ACTIVA')) showClientNotice('La cita ya no estaba activa.', 'error');
      else showClientNotice('No se pudo cancelar la cita. Revisa tu conexión e inténtalo de nuevo.', 'error');
    }
  }

  async function handleClientLookup(rawQuery, { auto = false } = {}) {
    const normalized = normalizeClientQuery(rawQuery);
    if (!normalized) {
      showClientLookupView();
      if (!auto) {
        showClientLookupError('Ingresa un DNI de 8 dígitos o un código como BF-ABC123.');
        clientEls.lookupInput.focus();
      }
      return;
    }
    clearClientLookupError();
    const reqId = ++clientState.reqId;
    setClientLookupLoading(true);
    try {
      const data = await supabaseRequest('/rest/v1/rpc/get_client_bookings', {
        method: 'POST',
        body: { p_query: normalized.query }
      });
      if (reqId !== clientState.reqId) return;
      const bookings = Array.isArray(data) ? data : [];
      const named = bookings.find((item) => item.customer_name);
      clientState.query = normalized.query;
      clientState.kind = normalized.kind;
      clientState.name = named ? String(named.customer_name) : '';
      clientState.bookings = bookings;
      if (bookings.length) saveClientSession({ query: normalized.query, kind: normalized.kind, name: clientState.name });
      else clearClientSession();
      renderClientResults(bookings, normalized);
    } catch (error) {
      if (reqId !== clientState.reqId) return;
      showClientLookupView();
      clientEls.lookupInput.value = normalized.query;
      showClientLookupError('No se pudieron cargar tus citas. Revisa tu conexión e inténtalo de nuevo.');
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
    if (saved && saved.query) {
      showClientLookupView();
      clientEls.lookupInput.value = saved.query;
      handleClientLookup(saved.query, { auto: true });
    } else {
      showClientLookupView({ clear: true });
      window.requestAnimationFrame(() => clientEls.title.focus({ preventScroll: true }));
    }
  }

  function closeClientPortal() {
    if (!clientEls.dialog || !clientEls.dialog.open) return;
    if (typeof clientEls.dialog.close === 'function') clientEls.dialog.close();
    else clientEls.dialog.removeAttribute('open');
    if (!els.dialog || !els.dialog.open) document.documentElement.classList.remove('is-modal-open');
  }

  function initClientPortal() {
    if (!clientEls.dialog) return;
    clientEls.openers.forEach((button) => button.addEventListener('click', openClientPortal));
    clientEls.close.addEventListener('click', closeClientPortal);
    clientEls.lookupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      handleClientLookup(clientEls.lookupInput.value);
    });
    clientEls.lookupInput.addEventListener('input', clearClientLookupError);
    clientEls.switchBtn.addEventListener('click', () => {
      const current = clientState.query || '';
      showClientLookupView();
      clientEls.lookupInput.value = current;
      clientEls.lookupInput.focus();
      clientEls.lookupInput.select();
    });
    clientEls.logoutBtn.addEventListener('click', () => {
      clearClientSession();
      clientState.query = '';
      clientState.name = '';
      clientState.bookings = [];
      showClientLookupView({ clear: true });
      clientEls.title.focus({ preventScroll: true });
    });
    if (clientEls.refreshBtn) {
      clientEls.refreshBtn.addEventListener('click', async () => {
        if (!clientState.query || clientEls.refreshBtn.disabled) return;
        clientEls.refreshBtn.disabled = true;
        clientEls.refreshBtn.classList.add('is-refreshing');
        if (clientEls.refreshLabel) clientEls.refreshLabel.textContent = 'Actualizando…';
        try {
          await handleClientLookup(clientState.query, { auto: true });
          await loadClientLoyalty(clientState.kind, clientState.query);
          showClientNotice('Datos actualizados.', 'success');
        } finally {
          clientEls.refreshBtn.disabled = false;
          clientEls.refreshBtn.classList.remove('is-refreshing');
          if (clientEls.refreshLabel) clientEls.refreshLabel.textContent = 'Actualizar';
        }
      });
    }
    clientEls.bookBtn.addEventListener('click', () => {
      closeClientPortal();
      const barber = BARBERS[activeIndex] || BARBERS[0];
      if (barber) openBooking(barber.id);
    });
    if (clientEls.loyalty) {
      clientEls.loyalty.addEventListener('click', (event) => {
        const button = event.target.closest('[data-client-action="claim-reward"]');
        if (!button) return;
        const dni = button.dataset.dni || '';
        closeClientPortal();
        const barber = BARBERS[activeIndex] || BARBERS[0];
        if (barber) openBooking(barber.id, { claimReward: true, rewardDni: dni });
      });
    }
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
      }
    });
    clientEls.dialog.addEventListener('click', (event) => {
      if (event.target === clientEls.dialog || event.target === clientEls.layout) closeClientPortal();
    });
    clientEls.dialog.addEventListener('close', () => {
      if (!els.dialog || !els.dialog.open) document.documentElement.classList.remove('is-modal-open');
    });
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

  function openBooking(barberId, { serviceId = null, claimReward = false, rewardDni = '' } = {}) {
    const barber = getBarber(barberId);
    if (!barber) return;
    closeMenu();
    booking = createEmptyBooking(barber);
    booking.days = getDaysForBarber(barber);
    booking.claimReward = Boolean(claimReward);
    booking.rewardDni = String(rewardDni || '');
    if (claimReward) booking.category = 'cortes';
    if (serviceId) {
      const service = barber.services.find((item) => item.id === serviceId);
      if (service) {
        booking.service = service;
        booking.step = 2;
      }
    }
    hideAlert();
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
    if (!clientEls.dialog || !clientEls.dialog.open) document.documentElement.classList.remove('is-modal-open');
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
    els.sumPrice.textContent = service ? (isUsingReward() ? 'S/ 0' : `S/ ${service.price}`) : '—';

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
      if (booking.claimReward && booking.rewardDni && !els.dni.value) {
        els.dni.value = booking.rewardDni;
        els.dni.dispatchEvent(new Event('input', { bubbles: true }));
      }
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
        <div><strong>Elige un día para ver los horarios libres</strong><span>Los cupos de ${firstName(booking.barber.name)} se calculan según su horario, el servicio y las citas ya tomadas.</span></div>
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
      const isToday = booking.date === toDateKey(new Date());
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
      <span class="panel-mini__price">S/ ${isUsingReward() ? '0' : escapeHtml(service.price)}</span>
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
    els.form.reset();
    els.phone.value = '';
    els.dni.value = '';
    lastLoyaltySummary = null;
    if (els.rewardOption) els.rewardOption.hidden = true;
    if (els.useReward) els.useReward.checked = false;
    if (els.dniLoyalty) { els.dniLoyalty.hidden = true; els.dniLoyalty.textContent = ''; }
    clearFieldError(els.fieldPhone, els.phone, els.phoneError);
    clearFieldError(els.fieldDni, els.dni, els.dniError);
    resetDniLookup();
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
      const data = await createBookingRemote({
        barberId: barber.id,
        serviceId: service.id,
        date: session.date,
        time: session.time,
        phone: phoneDigits,
        dni: dniDigits,
        customerName: session.customerName,
        useReward: rewardChecked
      });
      if (booking !== session || !els.dialog.open) return;
      const result = data || {};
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
      if (dniDigits) saveClientSession({ query: dniDigits, kind: 'dni', name: record.customerName });
      fillSuccess();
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
        if (dniDigits) saveClientSession({ query: dniDigits, kind: 'dni', name: session.customerName || '' });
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

  function buildBookingWhatsAppUrl(data) {
    const lines = [
      'Hola, acabo de agendar mi cita en The Beta Flow.',
      `Código: ${data.code}`,
      data.customerName ? `Cliente: ${data.customerName}` : null,
      `Servicio: ${data.serviceName} · ${data.barberName}`,
      `Día: ${formatShortDate(data.date)} · ${formatTime12(data.time)}`,
      `Total: S/ ${data.price}`
    ].filter(Boolean);
    return `https://wa.me/51902165829?text=${encodeURIComponent(lines.join('\n'))}`;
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
      renderDniLoyalty(digits);
      renderDniPhone(digits);
    });
    els.dni.addEventListener('blur', () => {
      if (els.dni.value.trim() || els.fieldDni.classList.contains('has-error')) validateDni(false);
    });
    if (els.useReward) {
      els.useReward.addEventListener('change', () => {
        updateSummary();
        renderMiniTicket();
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
      if (!clientEls.dialog || !clientEls.dialog.open) document.documentElement.classList.remove('is-modal-open');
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

    els.btnMyBookings.addEventListener('click', () => {
      closeBooking();
      openClientPortal();
    });
    els.btnDone.addEventListener('click', () => {
      window.setTimeout(() => {
        if (els.dialog.open) closeBooking();
      }, 160);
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

  function promoClosedAlready() {
    try { return window.sessionStorage.getItem(PROMO_KEY) === '1'; } catch (error) { return false; }
  }

  function markPromoClosed() {
    try { window.sessionStorage.setItem(PROMO_KEY, '1'); } catch (error) { /* sin persistencia */ }
  }

  function syncPageModalClass() {
    const anyOpen = Boolean(
      (promoDialog && promoDialog.open) ||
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

  function openPromo() {
    if (!promoDialog || promoDialog.open) return;
    if (typeof promoDialog.showModal === 'function') promoDialog.showModal();
    else promoDialog.setAttribute('open', '');
    syncPageModalClass();
    const title = $('#promoTitle');
    if (title) window.requestAnimationFrame(() => title.focus({ preventScroll: true }));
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
    if (!promoDialog || promoClosedAlready()) return;
    if ((els.dialog && els.dialog.open) || (clientEls.dialog && clientEls.dialog.open)) return;
    window.setTimeout(() => openPromo(), 250);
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
    initReveals();
    await loadCatalogFromSupabase();
    initHero();
    applyInitialQuery();
    initBooking();
    updateHeroNextSlot();
  }

  init();
})();
