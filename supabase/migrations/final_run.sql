-- Whole database setup in one file. Paste it into the Supabase SQL editor and run it.
-- Safe to run any number of times: whatever already exists is skipped, only what is missing is added.
-- No table, column or row is ever deleted. It is one transaction: if anything fails, nothing is applied.
-- Combines every migration in this folder. When you add a migration, add it here too.

begin;

-- ===== 20261216000000_create_bookings.sql =====
create table if not exists public.bookings (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    full_name text not null check (char_length(full_name) between 1 and 100),
    phone text not null check (char_length(phone) between 10 and 16),
    pooja_type text not null check (char_length(pooja_type) between 1 and 200),
    address text not null check (char_length(address) between 1 and 500),
    pooja_date date,
    lang text not null default 'hi' check (char_length(lang) = 2),
    status text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled'))
);

-- No policies on purpose: the public anon key can neither read nor write.
-- Only the server, using the secret key, can access bookings.
alter table public.bookings enable row level security;

-- ===== 20261216000100_admin_panel.sql =====
alter table public.bookings add column if not exists notes text check (char_length(notes) <= 2000);
alter table public.bookings add column if not exists updated_at timestamptz not null default now();
create index if not exists bookings_created_at_idx on public.bookings (created_at desc);
create index if not exists bookings_status_idx on public.bookings (status);
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

-- ===== 20261216000200_user_accounts.sql =====
create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    full_name text check (char_length(full_name) <= 100),
    phone text check (char_length(phone) <= 16),
    created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Every new signup gets a profile row from the name and phone sent at signup.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into public.profiles (id, full_name, phone)
    values (new.id, left(new.raw_user_meta_data ->> 'full_name', 100), left(new.raw_user_meta_data ->> 'phone', 16))
    on conflict (id) do nothing;
    return new;
end;
$$;
insert into public.profiles (id, full_name, phone)
select id, left(raw_user_meta_data ->> 'full_name', 100), left(raw_user_meta_data ->> 'phone', 16) from auth.users
on conflict (id) do nothing;

-- Bookings belong to a user. Inserts and admin changes still go through the server's secret key.
alter table public.bookings add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists bookings_user_id_idx on public.bookings (user_id, created_at desc);

-- ===== 20261216000300_future_tables.sql =====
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

-- Editable site settings (banner text, contact numbers, flags). Public readable: never store secrets here.
create table if not exists public.site_settings (
    key text primary key check (char_length(key) <= 100),
    value jsonb not null,
    updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;

-- Public storage bucket for images uploaded from the admin panel (uploads need the secret key).
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;

-- ===== 20261218000000_content_tables.sql =====
create table if not exists public.astrologers (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 60),
    cat text not null check (cat in ('vedic', 'marriage', 'numerology')),
    avatar text not null default 'fas fa-eye' check (char_length(avatar) <= 60),
    name text not null check (char_length(name) between 1 and 150),
    role text not null check (char_length(role) <= 200),
    exp text not null default '' check (char_length(exp) <= 500),
    fee text not null default '' check (char_length(fee) <= 60),
    active boolean not null default true,
    sort_order int not null default 0
);

create table if not exists public.shastra_books (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 60),
    cat text not null check (cat in ('vedas', 'upanishads', 'itihasa_gita', 'puranas', 'darshana', 'sahitya')),
    cat_label text not null check (char_length(cat_label) <= 100),
    icon text not null default 'fas fa-book' check (char_length(icon) <= 60),
    title text not null check (char_length(title) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 2000),
    structure text not null default '' check (char_length(structure) <= 2000),
    sample text not null default '' check (char_length(sample) <= 2000),
    active boolean not null default true,
    sort_order int not null default 0
);

-- ===== 20261218000100_admin_users.sql =====
-- Admin panel logins (id + scrypt password hash). RLS on, no policies: only the server's secret key can read it.
create table if not exists public.admin_users (
    username text primary key check (username = lower(username) and char_length(username) between 1 and 100),
    password_hash text not null,
    created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

-- ===== 20261218000200_home_content.sql =====
create table if not exists public.home_puja_cards (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    tag text not null default '' check (char_length(tag) <= 100),
    name text not null check (char_length(name) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 500),
    active boolean not null default true,
    sort_order int not null default 0
);

create table if not exists public.home_sanskaars (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    name text not null check (char_length(name) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 500),
    active boolean not null default true,
    sort_order int not null default 0
);
alter table public.pandits add column if not exists avatar text not null default 'fas fa-om' check (char_length(avatar) <= 60);
alter table public.pandits add column if not exists rating text not null default '' check (char_length(rating) <= 40);

-- ===== 20261220000000_pandit_and_online_puja.sql =====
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

-- Extend bookings for Pandit Booking & Online/Temple Puja requests.
alter table public.bookings add column if not exists booking_kind text not null default 'home';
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

-- ===== 20261220000100_marketplace_full.sql =====
-- Service catalog (all 10 PRD categories). Public can read active rows.
create table if not exists public.service_catalog (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 120),
    category text not null check (char_length(category) between 1 and 60),
    name text not null check (char_length(name) between 1 and 200),
    tag text not null default '' check (char_length(tag) <= 100),
    descr text not null default '' check (char_length(descr) <= 3000),
    duration text not null default '' check (char_length(duration) <= 100),
    price_paise int not null default 0 check (price_paise >= 0),
    cities text[] not null default '{}',
    languages text[] not null default '{}',
    service_type text not null default 'both' check (service_type in ('online', 'offline', 'both')),
    includes text[] not null default '{}',
    excludes text[] not null default '{}',
    samagri_provider text not null default '' check (char_length(samagri_provider) <= 300),
    provider_name text not null default '' check (char_length(provider_name) <= 200),
    rating numeric(3, 2) not null default 4.8 check (rating >= 0 and rating <= 5),
    cancellation_policy text not null default '' check (char_length(cancellation_policy) <= 1000),
    active boolean not null default true,
    sort_order int not null default 0
);
create index if not exists service_catalog_category_idx on public.service_catalog (category);
create index if not exists service_catalog_service_type_idx on public.service_catalog (service_type);
alter table public.service_catalog enable row level security;

-- Vendors / Service Providers (KYC & admin approval required before going live).
create table if not exists public.vendors (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    name text not null check (char_length(name) between 1 and 150),
    phone text not null check (char_length(phone) between 10 and 20),
    email text check (email is null or char_length(email) <= 200),
    address text not null default '' check (char_length(address) <= 500),
    city text not null default '' check (char_length(city) <= 100),
    pincode text not null default '' check (char_length(pincode) <= 12),
    category text not null check (char_length(category) between 1 and 80),
    experience_years int check (experience_years is null or experience_years between 0 and 80),
    languages text[] not null default '{}',
    service_area text not null default '' check (char_length(service_area) <= 300),
    kyc_doc_url text check (kyc_doc_url is null or char_length(kyc_doc_url) <= 500),
    bank_account_name text check (bank_account_name is null or char_length(bank_account_name) <= 150),
    bank_ifsc text check (bank_ifsc is null or char_length(bank_ifsc) <= 20),
    bank_account_last4 text check (bank_account_last4 is null or char_length(bank_account_last4) <= 4),
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
    rating numeric(3, 2) not null default 0 check (rating >= 0 and rating <= 5),
    active boolean not null default false,
    bio text not null default '' check (char_length(bio) <= 2000)
);
create index if not exists vendors_user_id_idx on public.vendors (user_id);
create index if not exists vendors_status_idx on public.vendors (status);
create index if not exists vendors_city_idx on public.vendors (city);
alter table public.vendors enable row level security;

-- Religious Katha & Events. Public can read active rows.
create table if not exists public.events (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 120),
    name text not null check (char_length(name) between 1 and 200),
    event_type text not null default '' check (char_length(event_type) <= 80),
    city text not null default '' check (char_length(city) <= 100),
    venue text not null default '' check (char_length(venue) <= 250),
    event_date date,
    descr text not null default '' check (char_length(descr) <= 3000),
    duration text not null default '' check (char_length(duration) <= 100),
    price_paise int not null default 0 check (price_paise >= 0),
    organizer text not null default '' check (char_length(organizer) <= 200),
    active boolean not null default true,
    sort_order int not null default 0
);
create index if not exists events_city_idx on public.events (city);
create index if not exists events_event_date_idx on public.events (event_date);
alter table public.events enable row level security;

-- Pilgrimage & Temple Yatra Packages. Public can read active rows.
create table if not exists public.pilgrimage_packages (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 120),
    name text not null check (char_length(name) between 1 and 200),
    temple_city text not null default '' check (char_length(temple_city) <= 120),
    state text not null default '' check (char_length(state) <= 100),
    duration_days int not null default 1 check (duration_days >= 1),
    price_paise int not null default 0 check (price_paise >= 0),
    includes text[] not null default '{}',
    excludes text[] not null default '{}',
    descr text not null default '' check (char_length(descr) <= 3000),
    active boolean not null default true,
    sort_order int not null default 0
);
create index if not exists pilgrimage_packages_state_idx on public.pilgrimage_packages (state);
alter table public.pilgrimage_packages enable row level security;

-- Promotional Coupons (server-only access; RLS enabled with no public policies).
create table if not exists public.coupons (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    code text not null unique check (char_length(code) between 2 and 40),
    discount_type text not null check (discount_type in ('percent', 'flat')),
    discount_value int not null check (discount_value >= 0),
    min_order_paise int not null default 0 check (min_order_paise >= 0),
    max_discount_paise int check (max_discount_paise is null or max_discount_paise >= 0),
    active boolean not null default true,
    expires_at timestamptz
);
alter table public.coupons enable row level security;
insert into public.coupons (code, discount_type, discount_value, min_order_paise, max_discount_paise, active)
values
    ('SANATAN10', 'percent', 10, 50000, 50000, true),
    ('PUJA101', 'flat', 10100, 99900, null, true)
on conflict (code) do nothing;

-- Category Commission Rules (server-only access; admin editable).
create table if not exists public.commission_rules (
    id uuid primary key default gen_random_uuid(),
    category text not null unique check (char_length(category) between 1 and 60),
    percent numeric(5, 2) not null check (percent >= 0 and percent <= 100),
    updated_at timestamptz not null default now()
);
alter table public.commission_rules enable row level security;
insert into public.commission_rules (category, percent)
values
    ('pandit', 15),
    ('online_puja', 15),
    ('astrology', 20),
    ('samagri', 15),
    ('events', 15),
    ('pilgrimage', 12),
    ('courses', 15),
    ('yoga', 15)
on conflict (category) do nothing;

-- Customer Cart / Samagri / Service Orders. Server writes; user reads own.
create table if not exists public.orders (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    full_name text not null check (char_length(full_name) between 1 and 150),
    phone text not null check (char_length(phone) between 10 and 20),
    address text not null check (char_length(address) between 1 and 500),
    city text not null default '' check (char_length(city) <= 100),
    pincode text not null default '' check (char_length(pincode) <= 12),
    items jsonb not null,
    subtotal_paise int not null default 0 check (subtotal_paise >= 0),
    service_charge_paise int not null default 0 check (service_charge_paise >= 0),
    delivery_charge_paise int not null default 0 check (delivery_charge_paise >= 0),
    discount_paise int not null default 0 check (discount_paise >= 0),
    total_paise int not null default 0 check (total_paise >= 0),
    coupon_code text check (coupon_code is null or char_length(coupon_code) <= 40),
    payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
    status text not null default 'requested' check (status in ('requested', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
    lang text not null default 'hi' check (char_length(lang) = 2)
);
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
alter table public.orders enable row level security;

-- Account Deletion Requests (DPDP / PRD Section 11). Server-only.
create table if not exists public.account_deletion_requests (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    email text check (email is null or char_length(email) <= 200),
    phone text check (phone is null or char_length(phone) <= 20),
    reason text not null default '' check (char_length(reason) <= 1000),
    status text not null default 'pending' check (status in ('pending', 'completed', 'rejected'))
);
create index if not exists account_deletion_requests_created_at_idx on public.account_deletion_requests (created_at desc);
alter table public.account_deletion_requests enable row level security;

-- Audit Logs (Admin & Vendor critical actions). Server-only.
create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    actor text not null check (char_length(actor) between 1 and 200),
    action text not null check (char_length(action) between 1 and 120),
    target_type text not null default '' check (char_length(target_type) <= 80),
    target_id text not null default '' check (char_length(target_id) <= 120),
    meta jsonb
);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
alter table public.audit_logs enable row level security;
alter table public.bookings add column if not exists tracking_stage text not null default 'requested';
create index if not exists bookings_tracking_stage_idx on public.bookings (tracking_stage);

-- ===== 20261220000200_pandit_portal.sql =====
-- Pandit Portal: self-serve pandit profiles, service listings & superadmin approval queue.
-- Extend public.pandits for self-serve portal accounts and approval workflow.
alter table public.pandits add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.pandits add column if not exists phone text;
alter table public.pandits add column if not exists email text;
alter table public.pandits add column if not exists approval_status text not null default 'approved';
alter table public.pandits add column if not exists rejection_reason text;
alter table public.pandits add column if not exists available_slots text[] not null default '{}';
alter table public.pandits add column if not exists upi_id text;
create unique index if not exists pandits_user_id_uidx
    on public.pandits (user_id)
    where user_id is not null;

-- Pandit service listings (Pandit Puja & Online Puja). Hidden from public until approved + active.
create table if not exists public.pandit_listings (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    pandit_id uuid not null references public.pandits (id) on delete cascade,
    user_id uuid not null references auth.users (id) on delete cascade,
    kind text not null check (kind in ('pandit_puja', 'online_puja')),
    title text not null check (char_length(title) between 2 and 200),
    descr text not null default '' check (char_length(descr) <= 2000),
    city text not null default '',
    temple_slug text not null default '',
    duration text not null default '',
    price_paise int not null default 0 check (price_paise >= 0),
    languages text[] not null default '{}',
    samagri_included boolean not null default false,
    prasad_available boolean not null default false,
    prasad_fee_paise int not null default 0 check (prasad_fee_paise >= 0),
    includes text[] not null default '{}',
    excludes text[] not null default '{}',
    cancellation_policy text not null default '',
    approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
    rejection_reason text,
    active boolean not null default false,
    sort_order int not null default 0
);
create index if not exists pandit_listings_pandit_id_idx on public.pandit_listings (pandit_id);
create index if not exists pandit_listings_user_id_idx on public.pandit_listings (user_id);
create index if not exists pandit_listings_kind_approval_active_idx on public.pandit_listings (kind, approval_status, active);
alter table public.pandit_listings enable row level security;

-- Link bookings to specific pandit service listings when booked through one.
alter table public.bookings add column if not exists listing_id uuid references public.pandit_listings (id) on delete set null;
create index if not exists bookings_listing_id_idx on public.bookings (listing_id);

-- ===== rules on existing columns =====
-- Added when missing. An older, narrower version of the same rule is replaced by the current one.
do $$
declare r record;
begin
    for r in select * from (values
        ('bookings', 'bookings_booking_kind_check', 'yoga',
            $c$booking_kind in ('home', 'pandit', 'online_puja', 'kundli', 'event', 'pilgrimage', 'astrology', 'course', 'yoga')$c$),
        ('bookings', 'bookings_tracking_stage_check', 'provider_assigned',
            $c$tracking_stage in ('requested', 'payment_confirmed', 'provider_assigned', 'accepted', 'scheduled', 'completed', 'cancelled')$c$),
        ('pandits', 'pandits_approval_status_check', 'suspended',
            $c$approval_status in ('pending', 'approved', 'rejected', 'suspended')$c$)
    ) as v(tbl, rule, newest_value, condition) loop
        if not exists (
            select 1 from pg_constraint
            where conrelid = format('public.%I', r.tbl)::regclass and conname = r.rule
              and position(r.newest_value in pg_get_constraintdef(oid)) > 0
        ) then
            execute format('alter table public.%I drop constraint if exists %I', r.tbl, r.rule);
            execute format('alter table public.%I add constraint %I check (%s)', r.tbl, r.rule, r.condition);
        end if;
    end loop;
end $$;

-- ===== row level security for the content tables =====
alter table public.astrologers enable row level security;
alter table public.shastra_books enable row level security;
alter table public.home_puja_cards enable row level security;
alter table public.home_sanskaars enable row level security;

-- ===== triggers (skipped when they exist) =====
do $$
declare t text;
begin
    foreach t in array array[
        'bookings', 'pandits', 'enquiries', 'site_settings',
        'astrologers', 'shastra_books', 'home_puja_cards', 'home_sanskaars',
        'temples', 'online_puja_packages', 'service_catalog', 'vendors',
        'events', 'pilgrimage_packages', 'commission_rules', 'orders',
        'pandit_listings'
    ] loop
        if not exists (select 1 from pg_trigger where tgrelid = format('public.%I', t)::regclass and tgname = t || '_set_updated_at') then
            execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
        end if;
    end loop;

    if not exists (select 1 from pg_trigger where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created') then
        create trigger on_auth_user_created after insert on auth.users
            for each row execute function public.handle_new_user();
    end if;
end $$;

-- ===== read policies (skipped when they exist) =====
do $$
declare p record;
begin
    for p in select * from (values
        ('profiles', 'profiles: read own', 'auth.uid() = id'),
        ('bookings', 'bookings: read own', 'auth.uid() = user_id'),
        ('enquiries', 'enquiries: read own', 'auth.uid() = user_id'),
        ('reviews', 'reviews: public read approved', 'approved'),
        ('site_settings', 'site_settings: public read', 'true'),
        ('astrologers', 'astrologers: public read active', 'active'),
        ('shastra_books', 'shastra_books: public read active', 'active'),
        ('home_puja_cards', 'home_puja_cards: public read active', 'active'),
        ('home_sanskaars', 'home_sanskaars: public read active', 'active'),
        ('temples', 'temples: public read active', 'active'),
        ('online_puja_packages', 'online_puja_packages: public read active', 'active'),
        ('service_catalog', 'service_catalog: public read active', 'active'),
        ('vendors', 'vendors: read own', 'auth.uid() = user_id'),
        ('events', 'events: public read active', 'active'),
        ('pilgrimage_packages', 'pilgrimage_packages: public read active', 'active'),
        ('orders', 'orders: read own', 'auth.uid() = user_id'),
        ('pandits', 'pandits: read own', 'auth.uid() = user_id'),
        ('pandit_listings', 'pandit_listings: public read approved active', 'approval_status = ''approved'' and active = true'),
        ('pandit_listings', 'pandit_listings: read own', 'auth.uid() = user_id')
    ) as v(tbl, policy, condition) loop
        if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = p.tbl and policyname = p.policy) then
            execute format('create policy %I on public.%I for select using (%s)', p.policy, p.tbl, p.condition);
        end if;
    end loop;

    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles: update own') then
        create policy "profiles: update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
    end if;

    -- From 20261223000000_private_contact_details.sql: these rows hold phone, email, UPI and bank details,
    -- so older public access is removed. Public pages get the safe fields from the server.
    drop policy if exists "vendors: public read approved active" on public.vendors;
    drop policy if exists "pandits: public read active" on public.pandits;
end $$;

-- From 20261224000000_pandit_details.sql
create table if not exists public.pandit_details (
    pandit_id uuid primary key references public.pandits (id) on delete cascade,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    father_name text,
    date_of_birth date,
    gender text,
    whatsapp text,
    alt_phone text,
    address text,
    state text,
    pincode text,
    service_areas text[] not null default '{}',
    qualification text,
    gurukul text,
    sampradaya text,
    gotra text,
    available_days text[] not null default '{}',
    travel_radius_km int check (travel_radius_km between 0 and 5000),
    online_puja boolean not null default false,
    starting_dakshina_paise int check (starting_dakshina_paise >= 0),
    id_type text,
    id_last4 text,
    account_holder text,
    account_number text,
    ifsc text,
    consent_at timestamptz,
    admin_notes text
);

alter table public.pandit_details enable row level security;

drop trigger if exists pandit_details_set_updated_at on public.pandit_details;
create trigger pandit_details_set_updated_at before update on public.pandit_details
    for each row execute function public.set_updated_at();

-- ===== 20261227000000_scope_completion.sql =====

-- Vendor panel. A vendor service is a service_catalog row; it stays active=false until the admin approves it.
alter table public.service_catalog add column if not exists vendor_id uuid references public.vendors (id) on delete cascade;
alter table public.service_catalog add column if not exists approval_status text not null default 'approved'
    check (approval_status in ('pending', 'approved', 'rejected'));
alter table public.service_catalog add column if not exists photo_url text check (photo_url is null or char_length(photo_url) <= 500);
alter table public.service_catalog add column if not exists time_slots text[] not null default '{}';
create index if not exists service_catalog_vendor_id_idx on public.service_catalog (vendor_id);
alter table public.vendors add column if not exists photo_url text check (photo_url is null or char_length(photo_url) <= 500);
-- {"days":["mon",...],"slots":["09:00-11:00",...],"offDates":["2026-12-31",...]}
alter table public.vendors add column if not exists availability jsonb not null default '{}';
alter table public.vendors add column if not exists featured boolean not null default false;

-- Payments, refunds, payouts.
alter table public.bookings add column if not exists price_verified boolean not null default false;
alter table public.bookings add column if not exists service_id uuid references public.service_catalog (id) on delete set null;
alter table public.bookings add column if not exists course_id uuid;
create table if not exists public.payments (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    target_type text not null check (target_type in ('order', 'booking')),
    target_id uuid not null,
    amount_paise int not null check (amount_paise > 0),
    gateway text not null default 'razorpay',
    gateway_order_id text not null unique,
    gateway_payment_id text unique,
    status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded'))
);
create index if not exists payments_target_idx on public.payments (target_type, target_id);
alter table public.payments enable row level security;

create table if not exists public.refund_requests (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    user_id uuid references auth.users (id) on delete set null,
    target_type text not null check (target_type in ('order', 'booking')),
    target_id uuid not null,
    reason text not null default '' check (char_length(reason) <= 1000),
    status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'refunded')),
    admin_note text not null default '' check (char_length(admin_note) <= 1000),
    unique (target_type, target_id)
);
alter table public.refund_requests enable row level security;

create table if not exists public.payouts (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    vendor_id uuid not null references public.vendors (id) on delete cascade,
    amount_paise int not null check (amount_paise >= 0),
    commission_paise int not null default 0 check (commission_paise >= 0),
    booking_ids uuid[] not null default '{}',
    status text not null default 'pending' check (status in ('pending', 'paid')),
    reference text not null default '' check (char_length(reference) <= 200),
    paid_at timestamptz
);
create index if not exists payouts_vendor_id_idx on public.payouts (vendor_id);
alter table public.payouts enable row level security;

-- Admin-managed content.
create table if not exists public.categories (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique check (char_length(slug) between 1 and 60),
    name text not null check (char_length(name) between 1 and 100),
    descr text not null default '' check (char_length(descr) <= 500),
    image_url text,
    active boolean not null default true,
    sort_order int not null default 0,
    created_at timestamptz not null default now()
);
alter table public.categories enable row level security;
insert into public.categories (slug, name, sort_order) values
    ('pandit', 'Pandit Booking', 1), ('online_puja', 'Online & Temple Puja', 2), ('astrology', 'Astrology', 3),
    ('samagri', 'Puja Samagri', 4), ('events', 'Katha & Events', 5), ('pilgrimage', 'Pilgrimage', 6),
    ('courses', 'Classes & Education', 7), ('yoga', 'Yoga', 8)
on conflict (slug) do nothing;

-- kind: banner (home hero strip), festival (offers), announcement (site-wide notice).
create table if not exists public.banners (
    id uuid primary key default gen_random_uuid(),
    kind text not null default 'banner' check (kind in ('banner', 'festival', 'announcement')),
    title text not null check (char_length(title) between 1 and 200),
    subtitle text not null default '' check (char_length(subtitle) <= 300),
    image_url text,
    link text not null default '' check (char_length(link) <= 300),
    starts_at date,
    ends_at date,
    active boolean not null default true,
    sort_order int not null default 0,
    created_at timestamptz not null default now()
);
alter table public.banners enable row level security;

create table if not exists public.courses (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique check (char_length(slug) between 1 and 120),
    name text not null check (char_length(name) between 1 and 200),
    subject text not null default '' check (char_length(subject) <= 80),
    mode text not null default 'online' check (mode in ('online', 'offline', 'both')),
    descr text not null default '' check (char_length(descr) <= 3000),
    duration text not null default '' check (char_length(duration) <= 100),
    schedule text not null default '' check (char_length(schedule) <= 200),
    teacher text not null default '' check (char_length(teacher) <= 150),
    city text not null default '' check (char_length(city) <= 100),
    price_paise int not null default 0 check (price_paise >= 0),
    image_url text,
    active boolean not null default true,
    sort_order int not null default 0,
    created_at timestamptz not null default now()
);
alter table public.courses enable row level security;

create table if not exists public.referral_codes (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (char_length(code) between 2 and 40),
    owner_name text not null default '' check (char_length(owner_name) <= 150),
    reward_paise int not null default 0 check (reward_paise >= 0),
    uses int not null default 0,
    active boolean not null default true,
    created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
alter table public.orders add column if not exists referral_code text check (referral_code is null or char_length(referral_code) <= 40);

create table if not exists public.seo_meta (
    path text primary key check (char_length(path) <= 200), -- language-less path, e.g. "/services"
    title text not null default '' check (char_length(title) <= 200),
    descr text not null default '' check (char_length(descr) <= 400)
);
alter table public.seo_meta enable row level security;

-- Accounts.
alter table public.profiles add column if not exists city text check (char_length(city) <= 100);
alter table public.profiles add column if not exists pincode text check (char_length(pincode) <= 12);
alter table public.profiles add column if not exists preferred_lang text check (char_length(preferred_lang) = 2);
alter table public.profiles add column if not exists blocked boolean not null default false;
-- "profiles: update own" must not let a customer unblock themself.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, city, pincode, preferred_lang) on public.profiles to authenticated;

create table if not exists public.saved_addresses (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    user_id uuid not null references auth.users (id) on delete cascade,
    label text not null default '' check (char_length(label) <= 60),
    full_name text not null check (char_length(full_name) between 1 and 150),
    phone text not null check (char_length(phone) between 10 and 20),
    address text not null check (char_length(address) between 1 and 500),
    city text not null default '' check (char_length(city) <= 100),
    pincode text not null default '' check (char_length(pincode) <= 12)
);
create index if not exists saved_addresses_user_id_idx on public.saved_addresses (user_id);
alter table public.saved_addresses enable row level security;

-- Admin roles. super: everything. manager: catalogue, vendors, content. support: bookings, enquiries, customers. finance: payments.
alter table public.admin_users add column if not exists role text not null default 'super'
    check (role in ('super', 'manager', 'support', 'finance'));

-- Activity and error records.
create table if not exists public.login_events (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    actor text not null check (char_length(actor) <= 200),
    kind text not null check (kind in ('customer', 'admin')),
    success boolean not null,
    ip text not null default '' check (char_length(ip) <= 64)
);
create index if not exists login_events_created_at_idx on public.login_events (created_at desc);
alter table public.login_events enable row level security;

create table if not exists public.error_logs (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    path text not null default '' check (char_length(path) <= 500),
    message text not null default '' check (char_length(message) <= 2000),
    digest text not null default '' check (char_length(digest) <= 100)
);
alter table public.error_logs enable row level security;

-- Vendor assignment. pandit_id references pandits, so a vendor needs its own column.
alter table public.bookings add column if not exists vendor_id uuid references public.vendors (id) on delete set null;
create index if not exists bookings_vendor_id_idx on public.bookings (vendor_id);

notify pgrst, 'reload schema';

commit;
