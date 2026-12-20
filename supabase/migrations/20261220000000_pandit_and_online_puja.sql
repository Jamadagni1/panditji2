-- Pandit Booking & Online/Temple Puja schema. Safe to re-run.
-- Run after 20261218000200_home_content.sql.

-- Temples available for Online / Temple Puja bookings. Public can read active rows.
create table if not exists public.temples (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 80),
    name text not null check (char_length(name) between 1 and 200),
    city text not null default '' check (char_length(city) <= 100),
    state text not null default '' check (char_length(state) <= 100),
    deity text not null default '' check (char_length(deity) <= 150),
    descr text not null default '' check (char_length(descr) <= 2000),
    photo_url text check (photo_url is null or char_length(photo_url) <= 500),
    icon text not null default 'fas fa-gopuram' check (char_length(icon) <= 60),
    active boolean not null default true,
    sort_order int not null default 0
);
alter table public.temples enable row level security;
drop policy if exists "temples: public read active" on public.temples;
create policy "temples: public read active" on public.temples for select using (active);
drop trigger if exists temples_set_updated_at on public.temples;
create trigger temples_set_updated_at before update on public.temples
    for each row execute function public.set_updated_at();

-- Online / Temple Puja packages linked to temples. Public can read active rows.
create table if not exists public.online_puja_packages (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 80),
    temple_id uuid references public.temples (id) on delete set null,
    temple_slug text not null default '' check (char_length(temple_slug) <= 80),
    name text not null check (char_length(name) between 1 and 200),
    tag text not null default '' check (char_length(tag) <= 100),
    descr text not null default '' check (char_length(descr) <= 2000),
    duration text not null default '' check (char_length(duration) <= 100),
    price_paise int not null default 0 check (price_paise >= 0),
    includes text[] not null default '{}',
    excludes text[] not null default '{}',
    prasad_available boolean not null default true,
    prasad_fee_paise int not null default 0 check (prasad_fee_paise >= 0),
    cancellation_policy text not null default '' check (char_length(cancellation_policy) <= 1000),
    active boolean not null default true,
    sort_order int not null default 0
);
create index if not exists online_puja_packages_temple_id_idx on public.online_puja_packages (temple_id);
create index if not exists online_puja_packages_temple_slug_idx on public.online_puja_packages (temple_slug);
alter table public.online_puja_packages enable row level security;
drop policy if exists "online_puja_packages: public read active" on public.online_puja_packages;
create policy "online_puja_packages: public read active" on public.online_puja_packages for select using (active);
drop trigger if exists online_puja_packages_set_updated_at on public.online_puja_packages;
create trigger online_puja_packages_set_updated_at before update on public.online_puja_packages
    for each row execute function public.set_updated_at();

-- Extend bookings for Pandit Booking & Online/Temple Puja requests.
alter table public.bookings add column if not exists booking_kind text not null default 'home';
alter table public.bookings drop constraint if exists bookings_booking_kind_check;
alter table public.bookings add constraint bookings_booking_kind_check
    check (booking_kind in ('home', 'pandit', 'online_puja'));

alter table public.bookings add column if not exists city text check (city is null or char_length(city) <= 100);
alter table public.bookings add column if not exists time_slot text check (time_slot is null or char_length(time_slot) <= 60);
alter table public.bookings add column if not exists preferred_language text check (preferred_language is null or char_length(preferred_language) <= 60);
alter table public.bookings add column if not exists samagri_needed boolean;
alter table public.bookings add column if not exists special_instructions text check (special_instructions is null or char_length(special_instructions) <= 1000);
alter table public.bookings add column if not exists temple_id uuid references public.temples (id) on delete set null;
alter table public.bookings add column if not exists online_puja_id uuid references public.online_puja_packages (id) on delete set null;
alter table public.bookings add column if not exists devotee_name text check (devotee_name is null or char_length(devotee_name) <= 150);
alter table public.bookings add column if not exists gotra text check (gotra is null or char_length(gotra) <= 100);
alter table public.bookings add column if not exists sankalp_details text check (sankalp_details is null or char_length(sankalp_details) <= 1000);
alter table public.bookings add column if not exists prasad_needed boolean;

create index if not exists bookings_booking_kind_idx on public.bookings (booking_kind);
create index if not exists bookings_temple_id_idx on public.bookings (temple_id);
create index if not exists bookings_online_puja_id_idx on public.bookings (online_puja_id);

notify pgrst, 'reload schema';
