-- Tables for planned features, created now so nothing needs a new SQL run later. Safe to re-run.
-- Run after 20261216000200_user_accounts.sql.

-- Pandits (profiles shown on the site, assignable to bookings). Public can read active ones.
create table if not exists public.pandits (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    name text not null check (char_length(name) between 1 and 100),
    city text check (char_length(city) <= 100),
    languages text[] not null default '{}',
    specialties text[] not null default '{}',
    experience_years int check (experience_years between 0 and 80),
    photo_url text,
    bio text check (char_length(bio) <= 2000),
    active boolean not null default true,
    sort_order int not null default 0
);
alter table public.pandits enable row level security;
drop policy if exists "pandits: public read active" on public.pandits;
create policy "pandits: public read active" on public.pandits for select using (active);
drop trigger if exists pandits_set_updated_at on public.pandits;
create trigger pandits_set_updated_at before update on public.pandits
    for each row execute function public.set_updated_at();

-- Bookings: pandit assignment and payment tracking.
alter table public.bookings add column if not exists pandit_id uuid references public.pandits (id) on delete set null;
alter table public.bookings add column if not exists amount_paise int check (amount_paise >= 0);
alter table public.bookings add column if not exists payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded'));
create index if not exists bookings_pandit_id_idx on public.bookings (pandit_id);

-- Enquiries (astrology, samagri, contact form). Server writes; a user can read their own.
create table if not exists public.enquiries (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    full_name text not null check (char_length(full_name) between 1 and 100),
    phone text check (char_length(phone) between 10 and 16),
    email text check (char_length(email) <= 200),
    topic text not null default 'general' check (char_length(topic) <= 50),
    message text check (char_length(message) <= 2000),
    lang text not null default 'hi' check (char_length(lang) = 2),
    status text not null default 'new' check (status in ('new', 'replied', 'closed')),
    notes text check (char_length(notes) <= 2000)
);
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_user_id_idx on public.enquiries (user_id);
alter table public.enquiries enable row level security;
drop policy if exists "enquiries: read own" on public.enquiries;
create policy "enquiries: read own" on public.enquiries for select using (auth.uid() = user_id);
drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at before update on public.enquiries
    for each row execute function public.set_updated_at();

-- Reviews / experiences. Hidden until approved in the admin panel.
create table if not exists public.reviews (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    booking_id uuid references public.bookings (id) on delete set null,
    name text not null check (char_length(name) between 1 and 100),
    city text check (char_length(city) <= 100),
    rating int not null check (rating between 1 and 5),
    body text not null check (char_length(body) between 1 and 1000),
    lang text not null default 'hi' check (char_length(lang) = 2),
    approved boolean not null default false
);
create index if not exists reviews_approved_idx on public.reviews (approved, created_at desc);
alter table public.reviews enable row level security;
drop policy if exists "reviews: public read approved" on public.reviews;
create policy "reviews: public read approved" on public.reviews for select using (approved);

-- Editable site settings (banner text, contact numbers, flags). Public readable: never store secrets here.
create table if not exists public.site_settings (
    key text primary key check (char_length(key) <= 100),
    value jsonb not null,
    updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "site_settings: public read" on public.site_settings;
create policy "site_settings: public read" on public.site_settings for select using (true);
drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at before update on public.site_settings
    for each row execute function public.set_updated_at();

-- Public storage bucket for images uploaded from the admin panel (uploads need the secret key).
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
