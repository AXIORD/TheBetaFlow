-- =========================================================
-- The Beta Flow · esquema de agenda (Supabase / PostgreSQL)
-- Ejecutar en el SQL Editor de Supabase o con psql.
-- =========================================================

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------- Catálogo ----------
create table if not exists public.barbers (
  id text primary key,
  name text not null,
  role text not null,
  specialty text not null,
  photo text not null,
  rating numeric(2, 1) not null default 5.0,
  experience integer not null default 0,
  schedule jsonb not null,
  tag text,
  sort_order integer not null default 0,
  active boolean not null default true,
  dni text,
  created_at timestamptz not null default now()
);

alter table public.barbers add column if not exists tag text;
alter table public.barbers add column if not exists sort_order integer not null default 0;
alter table public.barbers add column if not exists dni text;
alter table public.barbers drop constraint if exists barbers_dni_check;
alter table public.barbers add constraint barbers_dni_check check (dni is null or dni ~ '^[0-9]{8}$');
create unique index if not exists barbers_dni_unique on public.barbers (dni) where dni is not null;

-- ---------- Categorías de servicios ----------
create table if not exists public.service_categories (
  id text primary key,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.service_categories (id, name, sort_order) values
  ('cortes', 'Cortes', 1),
  ('combos', 'Combos', 2),
  ('barba', 'Barba y cejas', 3),
  ('color', 'Color y estilo', 4)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

create table if not exists public.services (
  barber_id text not null references public.barbers(id) on delete cascade,
  id text not null,
  name text not null,
  description text not null,
  category text not null default 'cortes',
  duration_min integer not null check (duration_min between 10 and 240),
  price numeric(8, 2) not null check (price >= 0),
  icon text not null default 'scissors',
  tag text,
  sort_order integer not null default 0,
  active boolean not null default true,
  primary key (barber_id, id)
);

-- Categoría de servicios (columna + FK + índice para filtros en backend y web)
alter table public.services add column if not exists category text;
update public.services s
set category = v.category
from (values
  ('mateo', 'clasico', 'cortes'),
  ('mateo', 'degradado', 'cortes'),
  ('mateo', 'corte-barba', 'combos'),
  ('mateo', 'ritual', 'barba'),
  ('mateo', 'padre-hijo', 'combos'),
  ('thiago', 'taper', 'cortes'),
  ('thiago', 'mid-fade', 'cortes'),
  ('thiago', 'crop-lineas', 'cortes'),
  ('thiago', 'barba-urbana', 'combos'),
  ('thiago', 'freestyle', 'color'),
  ('bruno', 'clasico-raya', 'cortes'),
  ('bruno', 'caballero', 'combos'),
  ('bruno', 'navaja', 'barba'),
  ('bruno', 'pompadour', 'cortes'),
  ('bruno', 'ritual-completo', 'combos'),
  ('diego', 'rizos', 'cortes'),
  ('diego', 'mid-fade-linea', 'cortes'),
  ('diego', 'corte-barba', 'combos'),
  ('diego', 'cejas', 'barba'),
  ('diego', 'completo', 'combos'),
  ('luca', 'texturizado', 'cortes'),
  ('luca', 'shag-mullet', 'cortes'),
  ('luca', 'barba-creativa', 'combos'),
  ('luca', 'color', 'color'),
  ('luca', 'asesoria', 'color')
) as v(barber_id, service_id, category)
where s.barber_id = v.barber_id
  and s.id = v.service_id
  and s.category is null;
update public.services set category = 'cortes' where category is null;
alter table public.services alter column category set default 'cortes';
alter table public.services alter column category set not null;
alter table public.services drop constraint if exists services_category_fk;
alter table public.services add constraint services_category_fk
  foreign key (category) references public.service_categories(id) on update cascade on delete restrict;
create index if not exists services_category_idx on public.services (category);
create index if not exists services_barber_category_idx on public.services (barber_id, category);

-- ---------- Citas ----------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  barber_id text not null,
  service_id text not null,
  service_name text not null,
  duration_min integer not null check (duration_min between 10 and 240),
  price numeric(8, 2) not null check (price >= 0),
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  customer_phone text not null,
  customer_dni text not null,
  customer_name text,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'attended')),
  attended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_service_fk foreign key (barber_id, service_id)
    references public.services (barber_id, id),
  constraint bookings_time_check check (end_time > start_time),
  constraint bookings_phone_check check (customer_phone ~ '^9[0-9]{8}$'),
  constraint bookings_dni_check check (customer_dni ~ '^[0-9]{8}$')
);

-- Evita que dos citas confirmadas se crucen para el mismo barbero.
alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    barber_id with =,
    tsrange((booking_date + start_time), (booking_date + end_time), '[)') with &&
  ) where (status = 'confirmed');

alter table public.bookings add column if not exists customer_name text;
alter table public.bookings add column if not exists attended_at timestamptz;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('confirmed', 'cancelled', 'attended'));

create index if not exists bookings_barber_date_idx on public.bookings (barber_id, booking_date);
create index if not exists bookings_date_idx on public.bookings (booking_date);
create index if not exists bookings_customer_dni_idx on public.bookings (customer_dni);

-- DNIs iniciales para las cuentas de barberos existentes (editables desde el panel)
update public.barbers b
set dni = v.dni
from (values
  ('mateo', '10000001'),
  ('thiago', '10000002'),
  ('bruno', '10000003'),
  ('diego', '10000004'),
  ('luca', '10000005')
) as v(id, dni)
where b.id = v.id and b.dni is null;

-- ---------- Caché de consulta DNI (uso exclusivo del backend) ----------
create table if not exists public.dni_cache (
  dni text primary key check (dni ~ '^[0-9]{8}$'),
  full_name text not null,
  fetched_at timestamptz not null default now()
);

alter table public.dni_cache enable row level security;
revoke all on table public.dni_cache from anon, authenticated;

-- ---------- Descansos / bloqueos ----------
-- start_time y end_time en null = día(s) completo(s).
-- Con horas = bloqueo diario de ese rango (ej. almuerzo) en todas las fechas del rango.
create table if not exists public.barber_blocks (
  id uuid primary key default gen_random_uuid(),
  barber_id text not null references public.barbers(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  start_time time,
  end_time time,
  recurring boolean not null default false,
  created_at timestamptz not null default now(),
  constraint barber_blocks_dates_check check (end_date >= start_date),
  constraint barber_blocks_times_pair_check check ((start_time is null) = (end_time is null)),
  constraint barber_blocks_times_order_check check (start_time is null or end_time > start_time),
  constraint barber_blocks_recurring_times_check check (not recurring or (start_time is not null and end_time is not null))
);

alter table public.barber_blocks add column if not exists recurring boolean not null default false;
alter table public.barber_blocks drop constraint if exists barber_blocks_recurring_times_check;
alter table public.barber_blocks add constraint barber_blocks_recurring_times_check
  check (not recurring or (start_time is not null and end_time is not null));

create index if not exists barber_blocks_barber_dates_idx
  on public.barber_blocks (barber_id, start_date, end_date);

-- ---------- Administradores ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

-- Cuentas de barberos (Supabase Auth -> barbero)
create table if not exists public.barber_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  barber_id text not null unique references public.barbers(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.set_booking_attended_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'attended' and old.status is distinct from 'attended' then
    new.attended_at = coalesce(new.attended_at, now());
  elsif new.status <> 'attended' then
    new.attended_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_set_attended_at on public.bookings;
create trigger bookings_set_attended_at
before update of status on public.bookings
for each row execute function public.set_booking_attended_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

create or replace function public.current_barber_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select ba.barber_id from public.barber_accounts ba where ba.user_id = auth.uid() limit 1;
$$;

-- ---------- Seguridad (RLS) ----------
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.service_categories enable row level security;
alter table public.bookings enable row level security;
alter table public.barber_blocks enable row level security;
alter table public.admins enable row level security;
alter table public.barber_accounts enable row level security;

drop policy if exists "barbers_public_read" on public.barbers;
create policy "barbers_public_read" on public.barbers
  for select to anon using (active = true);

drop policy if exists "barbers_authenticated_read" on public.barbers;
create policy "barbers_authenticated_read" on public.barbers
  for select to authenticated using (active = true or public.is_admin() or id = public.current_barber_id());

drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
  for select to anon, authenticated using (true);

drop policy if exists "service_categories_public_read" on public.service_categories;
create policy "service_categories_public_read" on public.service_categories
  for select to anon, authenticated using (true);

drop policy if exists "service_categories_admin_insert" on public.service_categories;
create policy "service_categories_admin_insert" on public.service_categories
  for insert to authenticated with check (public.is_admin());

drop policy if exists "service_categories_admin_update" on public.service_categories;
create policy "service_categories_admin_update" on public.service_categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "service_categories_admin_delete" on public.service_categories;
create policy "service_categories_admin_delete" on public.service_categories
  for delete to authenticated using (public.is_admin());

drop policy if exists "barbers_admin_insert" on public.barbers;
create policy "barbers_admin_insert" on public.barbers
  for insert to authenticated with check (public.is_admin());

drop policy if exists "barbers_admin_update" on public.barbers;
create policy "barbers_admin_update" on public.barbers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "services_admin_insert" on public.services;
create policy "services_admin_insert" on public.services
  for insert to authenticated with check (public.is_admin());

drop policy if exists "services_admin_update" on public.services;
create policy "services_admin_update" on public.services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bookings_admin_select" on public.bookings;
create policy "bookings_admin_select" on public.bookings
  for select to authenticated using (public.is_admin());

drop policy if exists "bookings_admin_update" on public.bookings;
create policy "bookings_admin_update" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "barber_blocks_admin_select" on public.barber_blocks;
create policy "barber_blocks_admin_select" on public.barber_blocks
  for select to authenticated using (public.is_admin());

drop policy if exists "barber_blocks_admin_insert" on public.barber_blocks;
create policy "barber_blocks_admin_insert" on public.barber_blocks
  for insert to authenticated with check (public.is_admin());

drop policy if exists "barber_blocks_admin_delete" on public.barber_blocks;
create policy "barber_blocks_admin_delete" on public.barber_blocks
  for delete to authenticated using (public.is_admin());

-- Políticas para barberos: solo sus propias citas, descansos y cuenta
drop policy if exists "bookings_barber_select" on public.bookings;
create policy "bookings_barber_select" on public.bookings
  for select to authenticated using (barber_id = public.current_barber_id());

drop policy if exists "barber_blocks_barber_select" on public.barber_blocks;
create policy "barber_blocks_barber_select" on public.barber_blocks
  for select to authenticated using (barber_id = public.current_barber_id());

drop policy if exists "barber_blocks_barber_insert" on public.barber_blocks;
create policy "barber_blocks_barber_insert" on public.barber_blocks
  for insert to authenticated with check (barber_id = public.current_barber_id());

drop policy if exists "barber_blocks_barber_delete" on public.barber_blocks;
create policy "barber_blocks_barber_delete" on public.barber_blocks
  for delete to authenticated using (barber_id = public.current_barber_id());

drop policy if exists "barber_accounts_self_select" on public.barber_accounts;
create policy "barber_accounts_self_select" on public.barber_accounts
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "barber_accounts_admin_insert" on public.barber_accounts;
create policy "barber_accounts_admin_insert" on public.barber_accounts
  for insert to authenticated with check (public.is_admin());

drop policy if exists "barber_accounts_admin_update" on public.barber_accounts;
create policy "barber_accounts_admin_update" on public.barber_accounts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "barber_accounts_admin_delete" on public.barber_accounts;
create policy "barber_accounts_admin_delete" on public.barber_accounts
  for delete to authenticated using (public.is_admin());

revoke all on table public.bookings from anon, authenticated;
grant select, update on table public.bookings to authenticated;
revoke all on table public.barbers, public.services, public.service_categories from anon, authenticated;
grant select (id, name, role, specialty, photo, rating, experience, schedule, tag, sort_order, active, created_at)
  on table public.barbers to anon;
grant select on table public.barbers to authenticated;
grant select on table public.services, public.service_categories to anon, authenticated;
grant insert, update on table public.barbers, public.services to authenticated;
grant insert, update, delete on table public.service_categories to authenticated;
revoke all on table public.admins from anon, authenticated;
revoke all on table public.barber_accounts from anon, authenticated;
grant select, insert, update, delete on table public.barber_accounts to authenticated;
revoke all on table public.barber_blocks from anon, authenticated;
grant select, insert, delete on table public.barber_blocks to authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.current_barber_id() from public;
grant execute on function public.current_barber_id() to authenticated;

-- ---------- Fotos de barberos (Supabase Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('barber-photos', 'barber-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "barber_photos_public_read" on storage.objects;
create policy "barber_photos_public_read" on storage.objects
  for select to public using (bucket_id = 'barber-photos');

drop policy if exists "barber_photos_admin_insert" on storage.objects;
create policy "barber_photos_admin_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'barber-photos' and public.is_admin());

drop policy if exists "barber_photos_admin_update" on storage.objects;
create policy "barber_photos_admin_update" on storage.objects
  for update to authenticated using (bucket_id = 'barber-photos' and public.is_admin()) with check (bucket_id = 'barber-photos' and public.is_admin());

drop policy if exists "barber_photos_admin_delete" on storage.objects;
create policy "barber_photos_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'barber-photos' and public.is_admin());

-- ---------- Disponibilidad ----------
create or replace function public.get_availability(
  p_barber_id text,
  p_date date,
  p_service_id text
)
returns table (slot_time text, end_time text, minutes integer)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_service public.services%rowtype;
  v_schedule jsonb;
  v_open time;
  v_close time;
  v_now timestamp := (now() at time zone 'America/Lima');
  v_now_min integer;
  v_min_start integer := 0;
  v_open_min integer;
  v_close_min integer;
  v_duration integer;
  v_min integer;
begin
  select * into v_service
  from public.services
  where barber_id = p_barber_id and id = p_service_id and active;
  if not found then
    return;
  end if;

  select b.schedule -> (extract(dow from p_date)::int)::text
  into v_schedule
  from public.barbers b
  where b.id = p_barber_id and b.active;
  if v_schedule is null or jsonb_typeof(v_schedule) = 'null' then
    return;
  end if;

  v_open := (v_schedule ->> 'open')::time;
  v_close := (v_schedule ->> 'close')::time;
  v_duration := v_service.duration_min;

  if p_date < v_now::date then
    return;
  end if;

  if p_date = v_now::date then
    v_now_min := extract(hour from v_now)::int * 60 + extract(minute from v_now)::int;
    v_min_start := (floor(v_now_min / 30.0)::int + 1) * 30;
  end if;

  v_open_min := extract(hour from v_open)::int * 60 + extract(minute from v_open)::int;
  v_close_min := extract(hour from v_close)::int * 60 + extract(minute from v_close)::int;

  for v_min in select generate_series(v_open_min, v_close_min - 1, 30) loop
    if v_min < v_min_start then
      continue;
    end if;
    if v_min + v_duration >= 24 * 60 then
      continue;
    end if;
    if exists (
      select 1 from public.bookings b
      where b.barber_id = p_barber_id
        and b.booking_date = p_date
        and b.status = 'confirmed'
        and b.start_time < (v_min + v_duration) * interval '1 minute'
        and b.end_time > v_min * interval '1 minute'
    ) then
      continue;
    end if;
    if exists (
      select 1 from public.barber_blocks bl
      where bl.barber_id = p_barber_id
        and (bl.recurring or p_date between bl.start_date and bl.end_date)
        and (
          bl.start_time is null
          or (
            bl.start_time < (v_min + v_duration) * interval '1 minute'
            and bl.end_time > v_min * interval '1 minute'
          )
        )
    ) then
      continue;
    end if;
    slot_time := lpad((v_min / 60)::text, 2, '0') || ':' || lpad((v_min % 60)::text, 2, '0');
    end_time := lpad(((v_min + v_duration) / 60)::text, 2, '0') || ':' || lpad(((v_min + v_duration) % 60)::text, 2, '0');
    minutes := v_min;
    return next;
  end loop;
end;
$$;

revoke all on function public.get_availability(text, date, text) from public;
grant execute on function public.get_availability(text, date, text) to anon, authenticated;

-- ---------- Crear cita ----------
drop function if exists public.create_booking(text, text, date, text, text, text);
drop function if exists public.create_booking(text, text, date, text, text, text, text);
drop function if exists public.create_booking(text, text, date, text, text, text, text, boolean);
drop function if exists public.create_booking(text, text, date, text, text, text, text, boolean, text, boolean);

create or replace function public.create_booking(
  p_barber_id text,
  p_service_id text,
  p_date date,
  p_start_time text,
  p_phone text,
  p_dni text,
  p_customer_name text default null,
  p_use_reward boolean default false,
  p_referral_code text default null,
  p_use_referral_reward boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service public.services%rowtype;
  v_schedule jsonb;
  v_open time;
  v_close time;
  v_start time;
  v_end time;
  v_now timestamp := (now() at time zone 'America/Lima');
  v_now_min integer;
  v_min_start integer := 0;
  v_start_min integer;
  v_end_min integer;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_customer_name text := nullif(left(trim(coalesce(p_customer_name, '')), 120), '');
  v_cached_name text;
  v_code text;
  v_id uuid;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_attempt integer;
  v_char integer;
  v_use_reward boolean := coalesce(p_use_reward, false);
  v_use_referral_reward boolean := coalesce(p_use_referral_reward, false);
  v_ref_code text := upper(trim(coalesce(p_referral_code, '')));
  v_referrer_dni text;
  v_applied_ref_code text;
  v_attended integer;
  v_redeemed integer;
  v_ref_qualified integer;
  v_ref_redeemed integer;
  v_price numeric;
  v_registered_phone text;
begin
  if not exists (select 1 from public.barbers where id = p_barber_id and active) then
    raise exception 'BARBERO_NO_DISPONIBLE';
  end if;

  select * into v_service
  from public.services
  where barber_id = p_barber_id and id = p_service_id and active;
  if not found then
    raise exception 'SERVICIO_NO_DISPONIBLE';
  end if;

  if v_phone !~ '^9[0-9]{8}$' then
    raise exception 'TELEFONO_INVALIDO';
  end if;
  if v_dni !~ '^[0-9]{8}$' then
    raise exception 'DNI_INVALIDO';
  end if;
  if v_use_reward and v_use_referral_reward then
    raise exception 'SOLO_UNA_RECOMPENSA';
  end if;

  -- Serializa operaciones simultáneas por DNI (citas activas, contacto y fidelidad).
  perform pg_advisory_xact_lock(hashtextextended('betaflow:dni:' || v_dni, 0));

  -- Prefiere el nombre verificado en dni_cache cuando exista.
  select dc.full_name into v_cached_name
  from public.dni_cache dc
  where dc.dni = v_dni;
  if nullif(trim(coalesce(v_cached_name, '')), '') is not null then
    v_customer_name := left(trim(v_cached_name), 120);
  end if;

  select cc.phone into v_registered_phone
  from public.client_contacts cc
  where cc.dni = v_dni;
  if v_registered_phone is not null and v_registered_phone <> v_phone then
    raise exception 'TELEFONO_NO_COINCIDE';
  end if;

  if v_use_reward then
    if v_service.category <> 'cortes' then
      raise exception 'RECOMPENSA_NO_APLICA';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_dni, 0));
    select count(*) into v_attended from public.bookings where customer_dni = v_dni and status = 'attended';
    select count(*) into v_redeemed from public.loyalty_redemptions where customer_dni = v_dni;
    if (v_attended / 9) <= v_redeemed then
      raise exception 'SIN_RECOMPENSA';
    end if;
  end if;

  if v_use_referral_reward then
    if v_service.category <> 'barba' then
      raise exception 'RECOMPENSA_REFERIDO_NO_APLICA';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('referral:' || v_dni, 0));
    select count(*) into v_ref_qualified from public.referrals where referrer_dni = v_dni and status = 'qualified';
    select count(*) into v_ref_redeemed from public.referral_redemptions where customer_dni = v_dni;
    if (v_ref_qualified / 3) <= v_ref_redeemed then
      raise exception 'SIN_RECOMPENSA_REFERIDO';
    end if;
  end if;

  -- Un cliente no puede tener más de una cita confirmada vigente.
  if exists (
    select 1 from public.bookings b
    where b.customer_dni = v_dni
      and b.status = 'confirmed'
      and (b.booking_date + b.end_time) > v_now
  ) then
    raise exception 'CITA_ACTIVA';
  end if;

  if p_date < v_now::date then
    raise exception 'FECHA_PASADA';
  end if;
  if p_start_time is null or p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'HORARIO_INVALIDO';
  end if;

  v_start := p_start_time::time;

  select b.schedule -> (extract(dow from p_date)::int)::text
  into v_schedule
  from public.barbers b
  where b.id = p_barber_id;
  if v_schedule is null or jsonb_typeof(v_schedule) = 'null' then
    raise exception 'NO_ATIENDE';
  end if;

  v_open := (v_schedule ->> 'open')::time;
  v_close := (v_schedule ->> 'close')::time;
  v_start_min := extract(hour from v_start)::int * 60 + extract(minute from v_start)::int;
  v_end_min := v_start_min + v_service.duration_min;
  if v_end_min >= 24 * 60 then
    raise exception 'FUERA_DE_HORARIO';
  end if;
  v_end := v_start + (v_service.duration_min * interval '1 minute');

  if (v_start_min % 30) <> 0 then
    raise exception 'HORARIO_INVALIDO';
  end if;
  if v_start < v_open then
    raise exception 'FUERA_DE_HORARIO';
  end if;
  if v_start >= v_close then
    raise exception 'FUERA_DE_HORARIO';
  end if;

  if p_date = v_now::date then
    v_now_min := extract(hour from v_now)::int * 60 + extract(minute from v_now)::int;
    v_min_start := (floor(v_now_min / 30.0)::int + 1) * 30;
    if v_start_min < v_min_start then
      raise exception 'HORARIO_PASADO';
    end if;
  end if;

  -- Serializa reservas simultáneas del mismo barbero y fecha.
  perform pg_advisory_xact_lock(hashtextextended('betaflow:' || p_barber_id || ':' || p_date::text, 0));

  if exists (
    select 1 from public.barber_blocks bl
    where bl.barber_id = p_barber_id
      and (bl.recurring or p_date between bl.start_date and bl.end_date)
      and (
        bl.start_time is null
        or (bl.start_time < v_end and bl.end_time > v_start)
      )
  ) then
    raise exception 'DESCANSO';
  end if;

  if exists (
    select 1 from public.bookings b
    where b.barber_id = p_barber_id
      and b.booking_date = p_date
      and b.status = 'confirmed'
      and b.start_time < v_end
      and b.end_time > v_start
  ) then
    raise exception 'HORARIO_OCUPADO';
  end if;

  for v_attempt in 1..40 loop
    v_code := 'BF-';
    for v_char in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.bookings where code = v_code);
    v_code := null;
  end loop;
  if v_code is null then
    raise exception 'NO_SE_PUDO_GENERAR_CODIGO';
  end if;

  -- Valida código de referido (best-effort: si es inválido o ya usado, no bloquea la reserva).
  if v_ref_code ~ '^TBF-[A-Z0-9]{6}$' then
    select rc.dni into v_referrer_dni
    from public.referral_codes rc
    where rc.code = v_ref_code
    limit 1;
    if v_referrer_dni is not null
       and v_referrer_dni <> v_dni
       and not exists (
         select 1 from public.referrals r
         where r.referred_dni = v_dni and r.status in ('pending', 'qualified')
       ) then
      v_applied_ref_code := v_ref_code;
    end if;
  end if;

  v_price := case when v_use_reward or v_use_referral_reward then 0 else v_service.price end;

  insert into public.bookings (
    code, barber_id, service_id, service_name, duration_min, price,
    booking_date, start_time, end_time, customer_phone, customer_dni, customer_name,
    is_reward, is_referral_reward, referral_code_used
  ) values (
    v_code, p_barber_id, p_service_id, v_service.name, v_service.duration_min, v_price,
    p_date, v_start, v_end, v_phone, v_dni, v_customer_name,
    v_use_reward, v_use_referral_reward, v_applied_ref_code
  ) returning id into v_id;

  if v_registered_phone is null then
    insert into public.client_contacts (dni, phone, full_name)
    values (v_dni, v_phone, v_customer_name)
    on conflict (dni) do update
      set full_name = coalesce(nullif(excluded.full_name, ''), public.client_contacts.full_name),
          updated_at = now();
  end if;

  if v_use_reward then
    insert into public.loyalty_redemptions (customer_dni, booking_id, booking_code)
    values (v_dni, v_id, v_code);
  end if;

  if v_use_referral_reward then
    insert into public.referral_redemptions (customer_dni, booking_id, booking_code)
    values (v_dni, v_id, v_code);
  end if;

  if v_applied_ref_code is not null and v_referrer_dni is not null then
    insert into public.referrals (referrer_dni, referred_dni, referral_code, booking_id, status)
    values (v_referrer_dni, v_dni, v_applied_ref_code, v_id, 'pending')
    on conflict (referred_dni) do update
      set referrer_dni = excluded.referrer_dni,
          referral_code = excluded.referral_code,
          booking_id = excluded.booking_id,
          status = 'pending',
          qualified_at = null,
          created_at = now()
      where public.referrals.status = 'cancelled';
  end if;

  -- Asegura que el cliente tenga su propio código de referido tras reservar.
  perform public.get_or_create_referral_code(v_dni);

  return jsonb_build_object(
    'id', v_id,
    'code', v_code,
    'barber_id', p_barber_id,
    'service_id', p_service_id,
    'service_name', v_service.name,
    'duration_min', v_service.duration_min,
    'price', v_price,
    'is_reward', v_use_reward,
    'is_referral_reward', v_use_referral_reward,
    'referral_code_used', v_applied_ref_code,
    'date', p_date,
    'start_time', p_start_time,
    'end_time', lpad((v_end_min / 60)::text, 2, '0') || ':' || lpad((v_end_min % 60)::text, 2, '0'),
    'status', 'confirmed',
    'customer_name', v_customer_name
  );
exception
  when exclusion_violation then
    raise exception 'HORARIO_OCUPADO';
  when unique_violation then
    raise exception 'HORARIO_OCUPADO';
end;
$$;

revoke all on function public.create_booking(text, text, date, text, text, text, text, boolean, text, boolean) from public, anon, authenticated;
grant execute on function public.create_booking(text, text, date, text, text, text, text, boolean, text, boolean) to anon, authenticated;

-- ---------- Consulta de citas del cliente (portal "Mis citas") ----------
-- ---------- Verificación cliente: DNI + últimos 4 dígitos del celular ----------
create or replace function public.client_matches_last4(p_dni text, p_last4 text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_last4 text := regexp_replace(coalesce(p_last4, ''), '[^0-9]', '', 'g');
  v_contact_phone text;
begin
  if v_dni !~ '^[0-9]{8}$' or v_last4 !~ '^[0-9]{4}$' then
    return false;
  end if;
  select cc.phone into v_contact_phone
  from public.client_contacts cc
  where cc.dni = v_dni
  limit 1;
  if v_contact_phone is not null then
    return right(v_contact_phone, 4) = v_last4;
  end if;
  return exists (
    select 1 from public.bookings b
    where b.customer_dni = v_dni
      and right(b.customer_phone, 4) = v_last4
  );
end;
$$;

revoke all on function public.client_matches_last4(text, text) from public, anon, authenticated;

-- ---------- Consultar citas del cliente (DNI + últimos 4 dígitos o código BF-XXXXXX) ----------
drop function if exists public.get_client_bookings(text);
create or replace function public.get_client_bookings(p_query text, p_last4 text default null)
returns table (
  code text,
  barber_id text,
  barber_name text,
  service_name text,
  duration_min integer,
  price numeric,
  booking_date date,
  start_time time,
  end_time time,
  status text,
  customer_name text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_query text := upper(trim(coalesce(p_query, '')));
  v_last4 text := regexp_replace(coalesce(p_last4, ''), '[^0-9]', '', 'g');
begin
  if v_query ~ '^[0-9]{8}$' then
    if v_last4 !~ '^[0-9]{4}$' or not public.client_matches_last4(v_query, v_last4) then
      raise exception 'VERIFICACION_INVALIDA';
    end if;
    return query
      select b.code, b.barber_id, coalesce(bar.name, 'Barbero') as barber_name,
             b.service_name, b.duration_min, b.price, b.booking_date,
             b.start_time, b.end_time, b.status, b.customer_name
      from public.bookings b
      left join public.barbers bar on bar.id = b.barber_id
      where b.customer_dni = v_query
      order by b.booking_date desc, b.start_time desc;
  elsif v_query ~ '^BF-[A-Z0-9]{6}$' then
    return query
      select b.code, b.barber_id, coalesce(bar.name, 'Barbero') as barber_name,
             b.service_name, b.duration_min, b.price, b.booking_date,
             b.start_time, b.end_time, b.status, b.customer_name
      from public.bookings b
      left join public.barbers bar on bar.id = b.barber_id
      where b.code = v_query
      order by b.booking_date desc, b.start_time desc;
  end if;
end;
$$;

revoke all on function public.get_client_bookings(text, text) from public;
grant execute on function public.get_client_bookings(text, text) to anon, authenticated;

-- ---------- Cancelar cita desde el portal del cliente ----------
drop function if exists public.cancel_client_booking(text, text);
create or replace function public.cancel_client_booking(p_query text, p_code text, p_last4 text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_query text := upper(trim(coalesce(p_query, '')));
  v_code text := upper(trim(coalesce(p_code, '')));
  v_last4 text := regexp_replace(coalesce(p_last4, ''), '[^0-9]', '', 'g');
  v_booking public.bookings%rowtype;
  v_now timestamp := (now() at time zone 'America/Lima');
begin
  if v_query !~ '^[0-9]{8}$' and v_query !~ '^BF-[A-Z0-9]{6}$' then
    raise exception 'CONSULTA_INVALIDA';
  end if;
  if v_code !~ '^BF-[A-Z0-9]{6}$' then
    raise exception 'CODIGO_INVALIDO';
  end if;
  if v_query ~ '^[0-9]{8}$' and (v_last4 !~ '^[0-9]{4}$' or not public.client_matches_last4(v_query, v_last4)) then
    raise exception 'VERIFICACION_INVALIDA';
  end if;

  select * into v_booking
  from public.bookings b
  where b.code = v_code
    and (
      (v_query ~ '^[0-9]{8}$' and b.customer_dni = v_query)
      or (v_query = b.code)
    )
  for update;

  if not found then
    raise exception 'CITA_NO_ENCONTRADA';
  end if;
  if v_booking.status <> 'confirmed' then
    raise exception 'CITA_NO_ACTIVA';
  end if;
  if (v_booking.booking_date + v_booking.start_time) <= v_now then
    raise exception 'CITA_YA_INICIADA';
  end if;

  update public.bookings
  set status = 'cancelled', updated_at = now()
  where id = v_booking.id;

  return jsonb_build_object('code', v_booking.code, 'status', 'cancelled');
end;
$$;

revoke all on function public.cancel_client_booking(text, text, text) from public;
grant execute on function public.cancel_client_booking(text, text, text) to anon, authenticated;


-- ---------- Marcar cita como atendida (panel admin / barbero) ----------
create or replace function public.mark_booking_attended(p_booking_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_attended_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'SIN_SESION';
  end if;

  select * into v_booking
  from public.bookings b
  where b.id = p_booking_id
  for update;

  if not found then
    raise exception 'CITA_NO_ENCONTRADA';
  end if;

  if not public.is_admin() and v_booking.barber_id is distinct from public.current_barber_id() then
    raise exception 'SIN_PERMISO';
  end if;

  if v_booking.status = 'attended' then
    raise exception 'CITA_YA_ATENDIDA';
  end if;
  if v_booking.status <> 'confirmed' then
    raise exception 'CITA_NO_ACTIVA';
  end if;

  update public.bookings
  set status = 'attended', updated_at = now()
  where id = v_booking.id
  returning attended_at into v_attended_at;

  return jsonb_build_object(
    'id', v_booking.id,
    'code', v_booking.code,
    'status', 'attended',
    'attended_at', v_attended_at
  );
end;
$$;

revoke all on function public.mark_booking_attended(uuid) from public, anon, authenticated;
grant execute on function public.mark_booking_attended(uuid) to authenticated;


-- ---------- Panel: contexto de rol y horario del barbero ----------
create or replace function public.get_dashboard_context()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_barber_id text;
  v_name text;
  v_dni text;
begin
  if auth.uid() is null then
    return jsonb_build_object('role', null);
  end if;
  if public.is_admin() then
    return jsonb_build_object(
      'role', 'admin',
      'email', coalesce(auth.jwt() ->> 'email', '')
    );
  end if;
  select ba.barber_id, b.name, b.dni into v_barber_id, v_name, v_dni
  from public.barber_accounts ba
  join public.barbers b on b.id = ba.barber_id
  where ba.user_id = auth.uid()
  limit 1;
  if v_barber_id is not null then
    return jsonb_build_object(
      'role', 'barber',
      'barber_id', v_barber_id,
      'barber_name', v_name,
      'dni', coalesce(v_dni, ''),
      'email', coalesce(auth.jwt() ->> 'email', '')
    );
  end if;
  return jsonb_build_object('role', null);
end;
$$;

revoke all on function public.get_dashboard_context() from public;
grant execute on function public.get_dashboard_context() to authenticated;

create or replace function public.barber_update_own_schedule(p_schedule jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_barber_id text := public.current_barber_id();
  v_day integer;
  v_days integer := 0;
  v_item jsonb;
  v_open text;
  v_close text;
begin
  if v_barber_id is null then
    raise exception 'NO_AUTORIZADO';
  end if;
  if p_schedule is null or jsonb_typeof(p_schedule) <> 'object' then
    raise exception 'HORARIO_INVALIDO';
  end if;
  if exists (
    select 1 from jsonb_object_keys(p_schedule) as t(k) where k !~ '^[0-6]$'
  ) then
    raise exception 'HORARIO_INVALIDO';
  end if;
  for v_day in 0..6 loop
    v_item := p_schedule -> (v_day::text);
    if v_item is null or jsonb_typeof(v_item) = 'null' then
      continue;
    end if;
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'HORARIO_INVALIDO';
    end if;
    v_open := v_item ->> 'open';
    v_close := v_item ->> 'close';
    if v_open is null or v_close is null
       or v_open !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or v_close !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'HORARIO_INVALIDO';
    end if;
    if v_open::time >= v_close::time then
      raise exception 'HORARIO_INVALIDO';
    end if;
    v_days := v_days + 1;
  end loop;
  if v_days = 0 then
    raise exception 'SIN_DIAS';
  end if;

  update public.barbers set schedule = p_schedule where id = v_barber_id;

  return jsonb_build_object(
    'id', v_barber_id,
    'schedule', p_schedule,
    'active', (select active from public.barbers where id = v_barber_id)
  );
end;
$$;

revoke all on function public.barber_update_own_schedule(jsonb) from public;
grant execute on function public.barber_update_own_schedule(jsonb) to authenticated;


-- ---------- Login de barberos por DNI ----------
create or replace function public.resolve_login_email(p_identifier text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_value text := trim(coalesce(p_identifier, ''));
  v_email text;
begin
  if v_value ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return lower(v_value);
  end if;
  if v_value ~ '^[0-9]{8}$' then
    select ba.email into v_email
    from public.barbers b
    join public.barber_accounts ba on ba.barber_id = b.id
    where b.dni = v_value
    limit 1;
    if v_email is not null then
      return v_email;
    end if;
  end if;
  raise exception 'CREDENCIALES_INVALIDAS';
end;
$$;

revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;

-- ---------- Fidelidad por DNI (9 citas atendidas = el 10º corte es gratis) ----------
create table if not exists public.loyalty_redemptions (
  id uuid primary key default gen_random_uuid(),
  customer_dni text not null check (customer_dni ~ '^[0-9]{8}$'),
  booking_id uuid references public.bookings(id) on delete set null,
  booking_code text,
  redeemed_at timestamptz not null default now()
);
create index if not exists loyalty_redemptions_dni_idx on public.loyalty_redemptions (customer_dni);

alter table public.bookings add column if not exists is_reward boolean not null default false;

alter table public.loyalty_redemptions enable row level security;
revoke all on table public.loyalty_redemptions from anon, authenticated;

-- ---------- Tokens QR únicos por tarjeta de cliente ----------
create table if not exists public.card_tokens (
  dni text primary key check (dni ~ '^[0-9]{8}$'),
  token text not null unique check (token ~ '^TBFQ-[A-Z0-9]{12}$'),
  created_at timestamptz not null default now()
);
alter table public.card_tokens enable row level security;
revoke all on table public.card_tokens from anon, authenticated;

create or replace function public.get_or_create_card_token(p_dni text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_token text;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_attempt integer;
  v_char integer;
begin
  if v_dni !~ '^[0-9]{8}$' then
    return '';
  end if;
  select ct.token into v_token from public.card_tokens ct where ct.dni = v_dni;
  if v_token is not null then
    return v_token;
  end if;
  for v_attempt in 1..40 loop
    v_token := 'TBFQ-';
    for v_char in 1..12 loop
      v_token := v_token || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    begin
      insert into public.card_tokens (dni, token) values (v_dni, v_token);
      return v_token;
    exception
      when unique_violation then
        select ct.token into v_token from public.card_tokens ct where ct.dni = v_dni;
        if v_token is not null then
          return v_token;
        end if;
    end;
  end loop;
  raise exception 'NO_SE_PUDO_GENERAR_TOKEN_QR';
end;
$$;
revoke all on function public.get_or_create_card_token(text) from public, anon;
grant execute on function public.get_or_create_card_token(text) to authenticated;

drop function if exists public.get_loyalty_summary(text);
create or replace function public.get_loyalty_summary(p_dni text, p_last4 text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_last4 text := regexp_replace(coalesce(p_last4, ''), '[^0-9]', '', 'g');
  v_attended integer := 0;
  v_redeemed integer := 0;
  v_available integer := 0;
  v_qr_token text := '';
  v_is_staff boolean := auth.uid() is not null and (public.is_admin() or public.current_barber_id() is not null);
begin
  if v_dni !~ '^[0-9]{8}$' then
    return jsonb_build_object('dni', '', 'attended_count', 0, 'progress', 0, 'remaining', 9, 'available_rewards', 0, 'qr_token', '');
  end if;
  if not v_is_staff and not public.client_matches_last4(v_dni, v_last4) then
    return jsonb_build_object('dni', '', 'attended_count', 0, 'progress', 0, 'remaining', 9, 'available_rewards', 0, 'qr_token', '', 'locked', true);
  end if;
  select count(*) into v_attended from public.bookings where customer_dni = v_dni and status = 'attended';
  select count(*) into v_redeemed from public.loyalty_redemptions where customer_dni = v_dni;
  v_available := greatest((v_attended / 9) - v_redeemed, 0);
  v_qr_token := public.get_or_create_card_token(v_dni);
  return jsonb_build_object(
    'dni', v_dni,
    'attended_count', v_attended,
    'progress', v_attended % 9,
    'remaining', case when v_available > 0 then 0 else 9 - (v_attended % 9) end,
    'available_rewards', v_available,
    'qr_token', coalesce(v_qr_token, '')
  );
end;
$$;
revoke all on function public.get_loyalty_summary(text, text) from public;
grant execute on function public.get_loyalty_summary(text, text) to anon, authenticated;

-- ---------- Validar corte escaneando QR de la tarjeta (barbero / admin) ----------
create or replace function public.scan_card_mark_attended(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_raw text := upper(trim(coalesce(p_token, '')));
  v_barber_id text := public.current_barber_id();
  v_dni text;
  v_booking public.bookings%rowtype;
  v_attended_at timestamptz;
  v_loyalty jsonb;
  v_referral jsonb;
begin
  if auth.uid() is null then
    raise exception 'SIN_SESION';
  end if;
  if v_barber_id is null then
    raise exception 'SOLO_BARBERO';
  end if;

  -- Soporta token QR (TBFQ-XXXXXXXXXXXX), código de cita (BF-XXXXXX) o QR de tarjeta TBF-QR:<dni>.
  if v_raw ~ '^TBFQ-[A-Z0-9]{12}$' then
    select ct.dni into v_dni from public.card_tokens ct where ct.token = v_raw limit 1;
    if v_dni is null then
      raise exception 'QR_NO_VALIDO';
    end if;
  elsif v_raw ~ '^TBF-QR:[0-9]{8}$' then
    v_dni := substr(v_raw, 8, 8);
  elsif v_raw ~ '^BF-[A-Z0-9]{6}$' then
    select * into v_booking
    from public.bookings b
    where b.code = v_raw
      and b.barber_id = v_barber_id
    for update;
    if not found then
      raise exception 'SIN_CITA_CONFIRMADA';
    end if;
  else
    raise exception 'QR_NO_VALIDO';
  end if;

  if v_booking.id is null then
    select * into v_booking
    from public.bookings b
    where b.customer_dni = v_dni
      and b.status = 'confirmed'
      and b.barber_id = v_barber_id
    order by
      (b.booking_date = (now() at time zone 'America/Lima')::date) desc,
      abs(b.booking_date - (now() at time zone 'America/Lima')::date) asc,
      b.start_time asc
    limit 1
    for update;
    if not found then
      raise exception 'SIN_CITA_CONFIRMADA';
    end if;
  end if;

  if v_booking.status = 'attended' then
    raise exception 'CITA_YA_ATENDIDA';
  end if;
  if v_booking.status <> 'confirmed' then
    raise exception 'CITA_NO_ACTIVA';
  end if;

  update public.bookings
  set status = 'attended', updated_at = now()
  where id = v_booking.id
  returning attended_at into v_attended_at;

  select public.get_loyalty_summary(v_booking.customer_dni) into v_loyalty;
  select public.get_referral_summary(v_booking.customer_dni) into v_referral;

  return jsonb_build_object(
    'id', v_booking.id,
    'code', v_booking.code,
    'barber_id', v_booking.barber_id,
    'service_name', v_booking.service_name,
    'price', v_booking.price,
    'customer_dni', v_booking.customer_dni,
    'customer_name', coalesce(v_booking.customer_name, ''),
    'status', 'attended',
    'attended_at', v_attended_at,
    'loyalty', v_loyalty,
    'referral', v_referral
  );
end;
$$;
revoke all on function public.scan_card_mark_attended(text) from public, anon, authenticated;
grant execute on function public.scan_card_mark_attended(text) to authenticated;

create or replace function public.get_loyalty_overview()
returns table(customer_dni text, attended_count integer, available_rewards integer, progress integer)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_barber text;
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then
    v_barber := public.current_barber_id();
    if v_barber is null then raise exception 'SIN_PERMISO'; end if;
  end if;
  return query
  with clients as (
    select distinct b.customer_dni as dni
    from public.bookings b
    where v_barber is null or b.barber_id = v_barber
  ), attended as (
    select b.customer_dni as dni, count(*)::int as cnt
    from public.bookings b
    where b.status = 'attended'
    group by b.customer_dni
  ), redeemed as (
    select r.customer_dni as dni, count(*)::int as cnt
    from public.loyalty_redemptions r
    group by r.customer_dni
  )
  select c.dni,
         coalesce(a.cnt, 0),
         greatest((coalesce(a.cnt, 0) / 9) - coalesce(r.cnt, 0), 0),
         coalesce(a.cnt, 0) % 9
  from clients c
  left join attended a on a.dni = c.dni
  left join redeemed r on r.dni = c.dni;
end;
$$;
revoke all on function public.get_loyalty_overview() from public, anon, authenticated;
grant execute on function public.get_loyalty_overview() to authenticated;

create or replace function public.redeem_loyalty_reward(p_booking_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_attended integer;
  v_redeemed integer;
  v_summary jsonb;
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then raise exception 'SIN_PERMISO'; end if;
  select * into v_booking from public.bookings b where b.id = p_booking_id for update;
  if not found then raise exception 'CITA_NO_ENCONTRADA'; end if;
  if v_booking.status <> 'confirmed' then raise exception 'CITA_NO_ACTIVA'; end if;
  if v_booking.is_reward then raise exception 'RECOMPENSA_YA_APLICADA'; end if;
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_booking.customer_dni, 0));
  select count(*) into v_attended from public.bookings where customer_dni = v_booking.customer_dni and status = 'attended';
  select count(*) into v_redeemed from public.loyalty_redemptions where customer_dni = v_booking.customer_dni;
  if (v_attended / 9) <= v_redeemed then raise exception 'SIN_RECOMPENSA'; end if;
  update public.bookings set price = 0, is_reward = true, updated_at = now() where id = v_booking.id;
  insert into public.loyalty_redemptions (customer_dni, booking_id, booking_code) values (v_booking.customer_dni, v_booking.id, v_booking.code);
  select public.get_loyalty_summary(v_booking.customer_dni) into v_summary;
  return jsonb_build_object('booking_id', v_booking.id, 'code', v_booking.code, 'status', v_booking.status, 'price', 0, 'is_reward', true, 'loyalty', v_summary);
end;
$$;
revoke all on function public.redeem_loyalty_reward(uuid) from public, anon, authenticated;
grant execute on function public.redeem_loyalty_reward(uuid) to authenticated;


-- ---------- Contacto único por DNI (DNI ↔ teléfono) ----------
create table if not exists public.client_contacts (
  dni text primary key check (dni ~ '^[0-9]{8}$'),
  phone text not null check (phone ~ '^9[0-9]{8}$'),
  full_name text,
  updated_at timestamptz not null default now()
);
alter table public.client_contacts enable row level security;
revoke all on table public.client_contacts from anon, authenticated;

insert into public.client_contacts (dni, phone, full_name)
select distinct on (b.customer_dni) b.customer_dni, b.customer_phone, b.customer_name
from public.bookings b
where b.customer_dni ~ '^[0-9]{8}$' and b.customer_phone ~ '^9[0-9]{8}$'
order by b.customer_dni, b.created_at desc
on conflict (dni) do nothing;

create or replace function public.get_client_phone(p_dni text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select cc.phone
  from public.client_contacts cc
  where cc.dni = regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g')
    and (auth.uid() is not null and (public.is_admin() or public.current_barber_id() is not null))
  limit 1;
$$;
revoke all on function public.get_client_phone(text) from public, anon;
grant execute on function public.get_client_phone(text) to authenticated;

create or replace function public.get_client_phone_verified(p_dni text, p_last4 text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select cc.phone
  from public.client_contacts cc
  where cc.dni = regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g')
    and public.client_matches_last4(p_dni, p_last4)
  limit 1;
$$;
revoke all on function public.get_client_phone_verified(text, text) from public;
grant execute on function public.get_client_phone_verified(text, text) to anon, authenticated;

-- ---------- Actualizar celular registrado de un cliente (solo admin) ----------
create or replace function public.admin_update_client_phone(p_dni text, p_phone text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then raise exception 'SIN_PERMISO'; end if;
  if v_dni !~ '^[0-9]{8}$' then raise exception 'DNI_INVALIDO'; end if;
  if v_phone !~ '^9[0-9]{8}$' then raise exception 'TELEFONO_INVALIDO'; end if;

  perform pg_advisory_xact_lock(hashtextextended('betaflow:dni:' || v_dni, 0));

  insert into public.client_contacts (dni, phone, updated_at)
  values (v_dni, v_phone, now())
  on conflict (dni) do update
    set phone = excluded.phone,
        updated_at = now();

  update public.bookings
  set customer_phone = v_phone,
      updated_at = now()
  where customer_dni = v_dni;

  return jsonb_build_object('dni', v_dni, 'phone', v_phone);
end;
$$;
revoke all on function public.admin_update_client_phone(text, text) from public, anon, authenticated;
grant execute on function public.admin_update_client_phone(text, text) to authenticated;

-- ---------- Devolver recompensas si se cancela una cita con corte o afeitada gratis ----------
create or replace function public.refund_loyalty_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price numeric;
begin
  if old.status = 'confirmed' and new.status = 'cancelled' and (old.is_reward or old.is_referral_reward) then
    if old.is_reward then
      delete from public.loyalty_redemptions where booking_id = new.id;
      new.is_reward := false;
    end if;
    if old.is_referral_reward then
      delete from public.referral_redemptions where booking_id = new.id;
      new.is_referral_reward := false;
    end if;
    select s.price into v_price from public.services s where s.barber_id = new.barber_id and s.id = new.service_id;
    new.price := coalesce(v_price, new.price);
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_refund_loyalty_cancel on public.bookings;
create trigger bookings_refund_loyalty_cancel
before update of status on public.bookings
for each row execute function public.refund_loyalty_on_cancel();

-- ---------- Programa de referidos (3 amigos atendidos = 1 afeitada/barba gratis) ----------
alter table public.bookings add column if not exists is_referral_reward boolean not null default false;
alter table public.bookings add column if not exists referral_code_used text;
alter table public.bookings drop constraint if exists bookings_single_reward_check;
alter table public.bookings add constraint bookings_single_reward_check
  check (not (is_reward and is_referral_reward));

create table if not exists public.referral_codes (
  dni text primary key check (dni ~ '^[0-9]{8}$'),
  code text not null unique check (code ~ '^TBF-[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
revoke all on table public.referral_codes from anon, authenticated;

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_dni text not null check (referrer_dni ~ '^[0-9]{8}$'),
  referred_dni text not null unique check (referred_dni ~ '^[0-9]{8}$'),
  referral_code text not null check (referral_code ~ '^TBF-[A-Z0-9]{6}$'),
  booking_id uuid references public.bookings(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'qualified', 'cancelled')),
  qualified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint referrals_no_self check (referrer_dni <> referred_dni)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_dni, status);
create index if not exists referrals_booking_idx on public.referrals (booking_id);
alter table public.referrals enable row level security;
revoke all on table public.referrals from anon, authenticated;

create table if not exists public.referral_redemptions (
  id uuid primary key default gen_random_uuid(),
  customer_dni text not null check (customer_dni ~ '^[0-9]{8}$'),
  booking_id uuid references public.bookings(id) on delete set null,
  booking_code text,
  redeemed_at timestamptz not null default now()
);
create index if not exists referral_redemptions_dni_idx on public.referral_redemptions (customer_dni);
alter table public.referral_redemptions enable row level security;
revoke all on table public.referral_redemptions from anon, authenticated;

create or replace function public.get_or_create_referral_code(p_dni text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_code text;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_attempt integer;
  v_char integer;
begin
  if v_dni !~ '^[0-9]{8}$' then
    return '';
  end if;
  select rc.code into v_code from public.referral_codes rc where rc.dni = v_dni;
  if v_code is not null then
    return v_code;
  end if;
  for v_attempt in 1..40 loop
    v_code := 'TBF-';
    for v_char in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    begin
      insert into public.referral_codes (dni, code) values (v_dni, v_code);
      return v_code;
    exception
      when unique_violation then
        select rc.code into v_code from public.referral_codes rc where rc.dni = v_dni;
        if v_code is not null then
          return v_code;
        end if;
    end;
  end loop;
  raise exception 'NO_SE_PUDO_GENERAR_CODIGO_REFERIDO';
end;
$$;
revoke all on function public.get_or_create_referral_code(text) from public;
revoke all on function public.get_or_create_referral_code(text) from public, anon;
grant execute on function public.get_or_create_referral_code(text) to authenticated;

drop function if exists public.get_referral_summary(text);
create or replace function public.get_referral_summary(p_dni text, p_last4 text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_dni text := regexp_replace(coalesce(p_dni, ''), '[^0-9]', '', 'g');
  v_last4 text := regexp_replace(coalesce(p_last4, ''), '[^0-9]', '', 'g');
  v_code text := '';
  v_has_bookings boolean := false;
  v_qualified integer := 0;
  v_pending integer := 0;
  v_redeemed integer := 0;
  v_available integer := 0;
  v_is_staff boolean := auth.uid() is not null and (public.is_admin() or public.current_barber_id() is not null);
begin
  if v_dni !~ '^[0-9]{8}$' then
    return jsonb_build_object(
      'dni', '', 'code', '', 'qualified_count', 0, 'pending_count', 0,
      'progress', 0, 'remaining', 3, 'redeemed_count', 0, 'available_rewards', 0
    );
  end if;
  if not v_is_staff and not public.client_matches_last4(v_dni, v_last4) then
    return jsonb_build_object(
      'dni', '', 'code', '', 'qualified_count', 0, 'pending_count', 0,
      'progress', 0, 'remaining', 3, 'redeemed_count', 0, 'available_rewards', 0, 'locked', true
    );
  end if;
  select rc.code into v_code from public.referral_codes rc where rc.dni = v_dni;
  if v_code is null then
    select exists (select 1 from public.bookings b where b.customer_dni = v_dni) into v_has_bookings;
    if v_has_bookings then
      v_code := public.get_or_create_referral_code(v_dni);
    else
      v_code := '';
    end if;
  end if;
  select count(*) into v_qualified from public.referrals where referrer_dni = v_dni and status = 'qualified';
  select count(*) into v_pending from public.referrals where referrer_dni = v_dni and status = 'pending';
  select count(*) into v_redeemed from public.referral_redemptions where customer_dni = v_dni;
  v_available := greatest((v_qualified / 3) - v_redeemed, 0);
  return jsonb_build_object(
    'dni', v_dni,
    'code', coalesce(v_code, ''),
    'qualified_count', v_qualified,
    'pending_count', v_pending,
    'progress', v_qualified % 3,
    'remaining', case when v_available > 0 then 0 else 3 - (v_qualified % 3) end,
    'redeemed_count', v_redeemed,
    'available_rewards', v_available
  );
end;
$$;
revoke all on function public.get_referral_summary(text, text) from public;
grant execute on function public.get_referral_summary(text, text) to anon, authenticated;

create or replace function public.sync_referral_on_booking_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'confirmed' and new.status = 'attended' then
    update public.referrals
    set status = 'qualified',
        qualified_at = coalesce(qualified_at, now())
    where booking_id = new.id
      and status = 'pending';
  elsif old.status = 'confirmed' and new.status = 'cancelled' then
    update public.referrals
    set status = 'cancelled'
    where booking_id = new.id
      and status = 'pending';
  elsif old.status = 'cancelled' and new.status = 'confirmed' then
    update public.referrals
    set status = 'pending'
    where booking_id = new.id
      and status = 'cancelled';
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_sync_referral_status on public.bookings;
create trigger bookings_sync_referral_status
after update of status on public.bookings
for each row execute function public.sync_referral_on_booking_status();

create or replace function public.get_referral_overview()
returns table(customer_dni text, qualified_count integer, pending_count integer, available_rewards integer, progress integer)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_barber text;
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then
    v_barber := public.current_barber_id();
    if v_barber is null then raise exception 'SIN_PERMISO'; end if;
  end if;
  return query
  with clients as (
    select distinct b.customer_dni as dni
    from public.bookings b
    where v_barber is null or b.barber_id = v_barber
  ), qual as (
    select r.referrer_dni as dni, count(*)::int as cnt
    from public.referrals r
    where r.status = 'qualified'
    group by r.referrer_dni
  ), pend as (
    select r.referrer_dni as dni, count(*)::int as cnt
    from public.referrals r
    where r.status = 'pending'
    group by r.referrer_dni
  ), red as (
    select rr.customer_dni as dni, count(*)::int as cnt
    from public.referral_redemptions rr
    group by rr.customer_dni
  )
  select c.dni,
         coalesce(q.cnt, 0),
         coalesce(p.cnt, 0),
         greatest((coalesce(q.cnt, 0) / 3) - coalesce(rd.cnt, 0), 0),
         coalesce(q.cnt, 0) % 3
  from clients c
  left join qual q on q.dni = c.dni
  left join pend p on p.dni = c.dni
  left join red rd on rd.dni = c.dni;
end;
$$;
revoke all on function public.get_referral_overview() from public, anon, authenticated;
grant execute on function public.get_referral_overview() to authenticated;

create or replace function public.redeem_referral_reward(p_booking_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_category text;
  v_qualified integer;
  v_redeemed integer;
  v_summary jsonb;
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then raise exception 'SIN_PERMISO'; end if;
  select * into v_booking from public.bookings b where b.id = p_booking_id for update;
  if not found then raise exception 'CITA_NO_ENCONTRADA'; end if;
  if v_booking.status <> 'confirmed' then raise exception 'CITA_NO_ACTIVA'; end if;
  if v_booking.is_reward or v_booking.is_referral_reward then raise exception 'RECOMPENSA_YA_APLICADA'; end if;
  select s.category into v_category from public.services s where s.barber_id = v_booking.barber_id and s.id = v_booking.service_id;
  if v_category <> 'barba' then raise exception 'RECOMPENSA_REFERIDO_NO_APLICA'; end if;
  perform pg_advisory_xact_lock(hashtextextended('referral:' || v_booking.customer_dni, 0));
  select count(*) into v_qualified from public.referrals where referrer_dni = v_booking.customer_dni and status = 'qualified';
  select count(*) into v_redeemed from public.referral_redemptions where customer_dni = v_booking.customer_dni;
  if (v_qualified / 3) <= v_redeemed then raise exception 'SIN_RECOMPENSA_REFERIDO'; end if;
  update public.bookings set price = 0, is_referral_reward = true, updated_at = now() where id = v_booking.id;
  insert into public.referral_redemptions (customer_dni, booking_id, booking_code) values (v_booking.customer_dni, v_booking.id, v_booking.code);
  select public.get_referral_summary(v_booking.customer_dni) into v_summary;
  return jsonb_build_object(
    'booking_id', v_booking.id, 'code', v_booking.code, 'status', v_booking.status,
    'price', 0, 'is_referral_reward', true, 'referral', v_summary
  );
end;
$$;
revoke all on function public.redeem_referral_reward(uuid) from public, anon, authenticated;
grant execute on function public.redeem_referral_reward(uuid) to authenticated;

-- También impide aplicar corte gratis si la cita ya tiene afeitada gratis de referidos.
create or replace function public.redeem_loyalty_reward(p_booking_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_attended integer;
  v_redeemed integer;
  v_summary jsonb;
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not public.is_admin() then raise exception 'SIN_PERMISO'; end if;
  select * into v_booking from public.bookings b where b.id = p_booking_id for update;
  if not found then raise exception 'CITA_NO_ENCONTRADA'; end if;
  if v_booking.status <> 'confirmed' then raise exception 'CITA_NO_ACTIVA'; end if;
  if v_booking.is_reward or v_booking.is_referral_reward then raise exception 'RECOMPENSA_YA_APLICADA'; end if;
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_booking.customer_dni, 0));
  select count(*) into v_attended from public.bookings where customer_dni = v_booking.customer_dni and status = 'attended';
  select count(*) into v_redeemed from public.loyalty_redemptions where customer_dni = v_booking.customer_dni;
  if (v_attended / 9) <= v_redeemed then raise exception 'SIN_RECOMPENSA'; end if;
  update public.bookings set price = 0, is_reward = true, updated_at = now() where id = v_booking.id;
  insert into public.loyalty_redemptions (customer_dni, booking_id, booking_code) values (v_booking.customer_dni, v_booking.id, v_booking.code);
  select public.get_loyalty_summary(v_booking.customer_dni) into v_summary;
  return jsonb_build_object('booking_id', v_booking.id, 'code', v_booking.code, 'status', v_booking.status, 'price', 0, 'is_reward', true, 'loyalty', v_summary);
end;
$$;
revoke all on function public.redeem_loyalty_reward(uuid) from public, anon, authenticated;
grant execute on function public.redeem_loyalty_reward(uuid) to authenticated;
