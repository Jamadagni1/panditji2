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
-- Category Commission Rules (server-only access; admin editable).
create table if not exists public.commission_rules (
    id uuid primary key default gen_random_uuid(),
    category text not null unique check (char_length(category) between 1 and 60),
    percent numeric(5, 2) not null check (percent >= 0 and percent <= 100),
    updated_at timestamptz not null default now()
);
alter table public.commission_rules enable row level security;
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

-- ===== upgrade path: every column of every table, for databases that already hold an older shape =====
-- Each line is a no-op when the column exists. NOT NULL columns without a safe value are added with a
-- neutral default (and their CHECK is skipped for that legacy add); uuid links are added nullable.
alter table public.bookings add column if not exists created_at timestamptz not null default now();
alter table public.bookings add column if not exists full_name text not null default '';
alter table public.bookings add column if not exists phone text not null default '';
alter table public.bookings add column if not exists pooja_type text not null default '';
alter table public.bookings add column if not exists address text not null default '';
alter table public.bookings add column if not exists pooja_date date;
alter table public.bookings add column if not exists lang text not null default 'hi' check (char_length(lang) = 2);
alter table public.bookings add column if not exists status text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled'));
alter table public.profiles add column if not exists full_name text check (char_length(full_name) <= 100);
alter table public.profiles add column if not exists phone text check (char_length(phone) <= 16);
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.pandits add column if not exists created_at timestamptz not null default now();
alter table public.pandits add column if not exists updated_at timestamptz not null default now();
alter table public.pandits add column if not exists name text not null default '';
alter table public.pandits add column if not exists city text check (char_length(city) <= 100);
alter table public.pandits add column if not exists languages text[] not null default '{}';
alter table public.pandits add column if not exists specialties text[] not null default '{}';
alter table public.pandits add column if not exists experience_years int check (experience_years between 0 and 80);
alter table public.pandits add column if not exists photo_url text;
alter table public.pandits add column if not exists bio text check (char_length(bio) <= 2000);
alter table public.pandits add column if not exists active boolean not null default true;
alter table public.pandits add column if not exists sort_order int not null default 0;
alter table public.enquiries add column if not exists created_at timestamptz not null default now();
alter table public.enquiries add column if not exists updated_at timestamptz not null default now();
alter table public.enquiries add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.enquiries add column if not exists full_name text not null default '';
alter table public.enquiries add column if not exists phone text check (char_length(phone) between 10 and 16);
alter table public.enquiries add column if not exists email text check (char_length(email) <= 200);
alter table public.enquiries add column if not exists topic text not null default 'general' check (char_length(topic) <= 50);
alter table public.enquiries add column if not exists message text check (char_length(message) <= 2000);
alter table public.enquiries add column if not exists lang text not null default 'hi' check (char_length(lang) = 2);
alter table public.enquiries add column if not exists status text not null default 'new' check (status in ('new', 'replied', 'closed'));
alter table public.enquiries add column if not exists notes text check (char_length(notes) <= 2000);
alter table public.reviews add column if not exists created_at timestamptz not null default now();
alter table public.reviews add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.reviews add column if not exists booking_id uuid references public.bookings (id) on delete set null;
alter table public.reviews add column if not exists name text not null default '';
alter table public.reviews add column if not exists city text check (char_length(city) <= 100);
alter table public.reviews add column if not exists rating int not null default 0;
alter table public.reviews add column if not exists body text not null default '';
alter table public.reviews add column if not exists lang text not null default 'hi' check (char_length(lang) = 2);
alter table public.reviews add column if not exists approved boolean not null default false;
alter table public.site_settings add column if not exists value jsonb not null default 'null'::jsonb;
alter table public.site_settings add column if not exists updated_at timestamptz not null default now();
alter table public.astrologers add column if not exists created_at timestamptz not null default now();
alter table public.astrologers add column if not exists updated_at timestamptz not null default now();
alter table public.astrologers add column if not exists slug text not null default '';
alter table public.astrologers add column if not exists cat text not null default '';
alter table public.astrologers add column if not exists avatar text not null default 'fas fa-eye' check (char_length(avatar) <= 60);
alter table public.astrologers add column if not exists name text not null default '';
alter table public.astrologers add column if not exists role text not null default '';
alter table public.astrologers add column if not exists exp text not null default '' check (char_length(exp) <= 500);
alter table public.astrologers add column if not exists fee text not null default '' check (char_length(fee) <= 60);
alter table public.astrologers add column if not exists active boolean not null default true;
alter table public.astrologers add column if not exists sort_order int not null default 0;
alter table public.shastra_books add column if not exists created_at timestamptz not null default now();
alter table public.shastra_books add column if not exists updated_at timestamptz not null default now();
alter table public.shastra_books add column if not exists slug text not null default '';
alter table public.shastra_books add column if not exists cat text not null default '';
alter table public.shastra_books add column if not exists cat_label text not null default '';
alter table public.shastra_books add column if not exists icon text not null default 'fas fa-book' check (char_length(icon) <= 60);
alter table public.shastra_books add column if not exists title text not null default '';
alter table public.shastra_books add column if not exists descr text not null default '' check (char_length(descr) <= 2000);
alter table public.shastra_books add column if not exists structure text not null default '' check (char_length(structure) <= 2000);
alter table public.shastra_books add column if not exists sample text not null default '' check (char_length(sample) <= 2000);
alter table public.shastra_books add column if not exists active boolean not null default true;
alter table public.shastra_books add column if not exists sort_order int not null default 0;
alter table public.admin_users add column if not exists password_hash text not null default '';
alter table public.admin_users add column if not exists created_at timestamptz not null default now();
alter table public.home_puja_cards add column if not exists created_at timestamptz not null default now();
alter table public.home_puja_cards add column if not exists updated_at timestamptz not null default now();
alter table public.home_puja_cards add column if not exists tag text not null default '' check (char_length(tag) <= 100);
alter table public.home_puja_cards add column if not exists name text not null default '';
alter table public.home_puja_cards add column if not exists descr text not null default '' check (char_length(descr) <= 500);
alter table public.home_puja_cards add column if not exists active boolean not null default true;
alter table public.home_puja_cards add column if not exists sort_order int not null default 0;
alter table public.home_sanskaars add column if not exists created_at timestamptz not null default now();
alter table public.home_sanskaars add column if not exists updated_at timestamptz not null default now();
alter table public.home_sanskaars add column if not exists name text not null default '';
alter table public.home_sanskaars add column if not exists descr text not null default '' check (char_length(descr) <= 500);
alter table public.home_sanskaars add column if not exists active boolean not null default true;
alter table public.home_sanskaars add column if not exists sort_order int not null default 0;
alter table public.temples add column if not exists created_at timestamptz not null default now();
alter table public.temples add column if not exists updated_at timestamptz not null default now();
alter table public.temples add column if not exists slug text not null default '';
alter table public.temples add column if not exists name text not null default '';
alter table public.temples add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.temples add column if not exists state text not null default '' check (char_length(state) <= 100);
alter table public.temples add column if not exists deity text not null default '' check (char_length(deity) <= 150);
alter table public.temples add column if not exists descr text not null default '' check (char_length(descr) <= 2000);
alter table public.temples add column if not exists photo_url text check (photo_url is null or char_length(photo_url) <= 500);
alter table public.temples add column if not exists icon text not null default 'fas fa-gopuram' check (char_length(icon) <= 60);
alter table public.temples add column if not exists active boolean not null default true;
alter table public.temples add column if not exists sort_order int not null default 0;
alter table public.online_puja_packages add column if not exists created_at timestamptz not null default now();
alter table public.online_puja_packages add column if not exists updated_at timestamptz not null default now();
alter table public.online_puja_packages add column if not exists slug text not null default '';
alter table public.online_puja_packages add column if not exists temple_id uuid references public.temples (id) on delete set null;
alter table public.online_puja_packages add column if not exists temple_slug text not null default '' check (char_length(temple_slug) <= 80);
alter table public.online_puja_packages add column if not exists name text not null default '';
alter table public.online_puja_packages add column if not exists tag text not null default '' check (char_length(tag) <= 100);
alter table public.online_puja_packages add column if not exists descr text not null default '' check (char_length(descr) <= 2000);
alter table public.online_puja_packages add column if not exists duration text not null default '' check (char_length(duration) <= 100);
alter table public.online_puja_packages add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.online_puja_packages add column if not exists includes text[] not null default '{}';
alter table public.online_puja_packages add column if not exists excludes text[] not null default '{}';
alter table public.online_puja_packages add column if not exists prasad_available boolean not null default true;
alter table public.online_puja_packages add column if not exists prasad_fee_paise int not null default 0 check (prasad_fee_paise >= 0);
alter table public.online_puja_packages add column if not exists cancellation_policy text not null default '' check (char_length(cancellation_policy) <= 1000);
alter table public.online_puja_packages add column if not exists active boolean not null default true;
alter table public.online_puja_packages add column if not exists sort_order int not null default 0;
alter table public.service_catalog add column if not exists created_at timestamptz not null default now();
alter table public.service_catalog add column if not exists updated_at timestamptz not null default now();
alter table public.service_catalog add column if not exists slug text not null default '';
alter table public.service_catalog add column if not exists category text not null default '';
alter table public.service_catalog add column if not exists name text not null default '';
alter table public.service_catalog add column if not exists tag text not null default '' check (char_length(tag) <= 100);
alter table public.service_catalog add column if not exists descr text not null default '' check (char_length(descr) <= 3000);
alter table public.service_catalog add column if not exists duration text not null default '' check (char_length(duration) <= 100);
alter table public.service_catalog add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.service_catalog add column if not exists cities text[] not null default '{}';
alter table public.service_catalog add column if not exists languages text[] not null default '{}';
alter table public.service_catalog add column if not exists service_type text not null default 'both' check (service_type in ('online', 'offline', 'both'));
alter table public.service_catalog add column if not exists includes text[] not null default '{}';
alter table public.service_catalog add column if not exists excludes text[] not null default '{}';
alter table public.service_catalog add column if not exists samagri_provider text not null default '' check (char_length(samagri_provider) <= 300);
alter table public.service_catalog add column if not exists provider_name text not null default '' check (char_length(provider_name) <= 200);
alter table public.service_catalog add column if not exists rating numeric(3,2) not null default 4.8 check (rating >= 0 and rating <= 5);
alter table public.service_catalog add column if not exists cancellation_policy text not null default '' check (char_length(cancellation_policy) <= 1000);
alter table public.service_catalog add column if not exists active boolean not null default true;
alter table public.service_catalog add column if not exists sort_order int not null default 0;
alter table public.vendors add column if not exists created_at timestamptz not null default now();
alter table public.vendors add column if not exists updated_at timestamptz not null default now();
alter table public.vendors add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.vendors add column if not exists name text not null default '';
alter table public.vendors add column if not exists phone text not null default '';
alter table public.vendors add column if not exists email text check (email is null or char_length(email) <= 200);
alter table public.vendors add column if not exists address text not null default '' check (char_length(address) <= 500);
alter table public.vendors add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.vendors add column if not exists pincode text not null default '' check (char_length(pincode) <= 12);
alter table public.vendors add column if not exists category text not null default '';
alter table public.vendors add column if not exists experience_years int check (experience_years is null or experience_years between 0 and 80);
alter table public.vendors add column if not exists languages text[] not null default '{}';
alter table public.vendors add column if not exists service_area text not null default '' check (char_length(service_area) <= 300);
alter table public.vendors add column if not exists kyc_doc_url text check (kyc_doc_url is null or char_length(kyc_doc_url) <= 500);
alter table public.vendors add column if not exists bank_account_name text check (bank_account_name is null or char_length(bank_account_name) <= 150);
alter table public.vendors add column if not exists bank_ifsc text check (bank_ifsc is null or char_length(bank_ifsc) <= 20);
alter table public.vendors add column if not exists bank_account_last4 text check (bank_account_last4 is null or char_length(bank_account_last4) <= 4);
alter table public.vendors add column if not exists status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended'));
alter table public.vendors add column if not exists rating numeric(3,2) not null default 0 check (rating >= 0 and rating <= 5);
alter table public.vendors add column if not exists active boolean not null default false;
alter table public.vendors add column if not exists bio text not null default '' check (char_length(bio) <= 2000);
alter table public.events add column if not exists created_at timestamptz not null default now();
alter table public.events add column if not exists updated_at timestamptz not null default now();
alter table public.events add column if not exists slug text not null default '';
alter table public.events add column if not exists name text not null default '';
alter table public.events add column if not exists event_type text not null default '' check (char_length(event_type) <= 80);
alter table public.events add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.events add column if not exists venue text not null default '' check (char_length(venue) <= 250);
alter table public.events add column if not exists event_date date;
alter table public.events add column if not exists descr text not null default '' check (char_length(descr) <= 3000);
alter table public.events add column if not exists duration text not null default '' check (char_length(duration) <= 100);
alter table public.events add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.events add column if not exists organizer text not null default '' check (char_length(organizer) <= 200);
alter table public.events add column if not exists active boolean not null default true;
alter table public.events add column if not exists sort_order int not null default 0;
alter table public.pilgrimage_packages add column if not exists created_at timestamptz not null default now();
alter table public.pilgrimage_packages add column if not exists updated_at timestamptz not null default now();
alter table public.pilgrimage_packages add column if not exists slug text not null default '';
alter table public.pilgrimage_packages add column if not exists name text not null default '';
alter table public.pilgrimage_packages add column if not exists temple_city text not null default '' check (char_length(temple_city) <= 120);
alter table public.pilgrimage_packages add column if not exists state text not null default '' check (char_length(state) <= 100);
alter table public.pilgrimage_packages add column if not exists duration_days int not null default 1 check (duration_days >= 1);
alter table public.pilgrimage_packages add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.pilgrimage_packages add column if not exists includes text[] not null default '{}';
alter table public.pilgrimage_packages add column if not exists excludes text[] not null default '{}';
alter table public.pilgrimage_packages add column if not exists descr text not null default '' check (char_length(descr) <= 3000);
alter table public.pilgrimage_packages add column if not exists active boolean not null default true;
alter table public.pilgrimage_packages add column if not exists sort_order int not null default 0;
alter table public.coupons add column if not exists created_at timestamptz not null default now();
alter table public.coupons add column if not exists code text not null default '';
alter table public.coupons add column if not exists discount_type text not null default '';
alter table public.coupons add column if not exists discount_value int not null default 0;
alter table public.coupons add column if not exists min_order_paise int not null default 0 check (min_order_paise >= 0);
alter table public.coupons add column if not exists max_discount_paise int check (max_discount_paise is null or max_discount_paise >= 0);
alter table public.coupons add column if not exists active boolean not null default true;
alter table public.coupons add column if not exists expires_at timestamptz;
alter table public.commission_rules add column if not exists category text not null default '';
alter table public.commission_rules add column if not exists percent numeric(5,2) not null default 0;
alter table public.commission_rules add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists created_at timestamptz not null default now();
alter table public.orders add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.orders add column if not exists full_name text not null default '';
alter table public.orders add column if not exists phone text not null default '';
alter table public.orders add column if not exists address text not null default '';
alter table public.orders add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.orders add column if not exists pincode text not null default '' check (char_length(pincode) <= 12);
alter table public.orders add column if not exists items jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists subtotal_paise int not null default 0 check (subtotal_paise >= 0);
alter table public.orders add column if not exists service_charge_paise int not null default 0 check (service_charge_paise >= 0);
alter table public.orders add column if not exists delivery_charge_paise int not null default 0 check (delivery_charge_paise >= 0);
alter table public.orders add column if not exists discount_paise int not null default 0 check (discount_paise >= 0);
alter table public.orders add column if not exists total_paise int not null default 0 check (total_paise >= 0);
alter table public.orders add column if not exists coupon_code text check (coupon_code is null or char_length(coupon_code) <= 40);
alter table public.orders add column if not exists payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded'));
alter table public.orders add column if not exists status text not null default 'requested' check (status in ('requested', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'));
alter table public.orders add column if not exists lang text not null default 'hi' check (char_length(lang) = 2);
alter table public.account_deletion_requests add column if not exists created_at timestamptz not null default now();
alter table public.account_deletion_requests add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.account_deletion_requests add column if not exists email text check (email is null or char_length(email) <= 200);
alter table public.account_deletion_requests add column if not exists phone text check (phone is null or char_length(phone) <= 20);
alter table public.account_deletion_requests add column if not exists reason text not null default '' check (char_length(reason) <= 1000);
alter table public.account_deletion_requests add column if not exists status text not null default 'pending' check (status in ('pending', 'completed', 'rejected'));
alter table public.audit_logs add column if not exists created_at timestamptz not null default now();
alter table public.audit_logs add column if not exists actor text not null default '';
alter table public.audit_logs add column if not exists action text not null default '';
alter table public.audit_logs add column if not exists target_type text not null default '' check (char_length(target_type) <= 80);
alter table public.audit_logs add column if not exists target_id text not null default '' check (char_length(target_id) <= 120);
alter table public.audit_logs add column if not exists meta jsonb;
alter table public.pandit_listings add column if not exists created_at timestamptz not null default now();
alter table public.pandit_listings add column if not exists updated_at timestamptz not null default now();
alter table public.pandit_listings add column if not exists pandit_id uuid references public.pandits (id) on delete cascade;
alter table public.pandit_listings add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.pandit_listings add column if not exists kind text not null default '';
alter table public.pandit_listings add column if not exists title text not null default '';
alter table public.pandit_listings add column if not exists descr text not null default '' check (char_length(descr) <= 2000);
alter table public.pandit_listings add column if not exists city text not null default '';
alter table public.pandit_listings add column if not exists temple_slug text not null default '';
alter table public.pandit_listings add column if not exists duration text not null default '';
alter table public.pandit_listings add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.pandit_listings add column if not exists languages text[] not null default '{}';
alter table public.pandit_listings add column if not exists samagri_included boolean not null default false;
alter table public.pandit_listings add column if not exists prasad_available boolean not null default false;
alter table public.pandit_listings add column if not exists prasad_fee_paise int not null default 0 check (prasad_fee_paise >= 0);
alter table public.pandit_listings add column if not exists includes text[] not null default '{}';
alter table public.pandit_listings add column if not exists excludes text[] not null default '{}';
alter table public.pandit_listings add column if not exists cancellation_policy text not null default '';
alter table public.pandit_listings add column if not exists approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected'));
alter table public.pandit_listings add column if not exists rejection_reason text;
alter table public.pandit_listings add column if not exists active boolean not null default false;
alter table public.pandit_listings add column if not exists sort_order int not null default 0;
alter table public.pandit_details add column if not exists created_at timestamptz not null default now();
alter table public.pandit_details add column if not exists updated_at timestamptz not null default now();
alter table public.pandit_details add column if not exists father_name text;
alter table public.pandit_details add column if not exists date_of_birth date;
alter table public.pandit_details add column if not exists gender text;
alter table public.pandit_details add column if not exists whatsapp text;
alter table public.pandit_details add column if not exists alt_phone text;
alter table public.pandit_details add column if not exists address text;
alter table public.pandit_details add column if not exists state text;
alter table public.pandit_details add column if not exists pincode text;
alter table public.pandit_details add column if not exists service_areas text[] not null default '{}';
alter table public.pandit_details add column if not exists qualification text;
alter table public.pandit_details add column if not exists gurukul text;
alter table public.pandit_details add column if not exists sampradaya text;
alter table public.pandit_details add column if not exists gotra text;
alter table public.pandit_details add column if not exists available_days text[] not null default '{}';
alter table public.pandit_details add column if not exists travel_radius_km int check (travel_radius_km between 0 and 5000);
alter table public.pandit_details add column if not exists online_puja boolean not null default false;
alter table public.pandit_details add column if not exists starting_dakshina_paise int check (starting_dakshina_paise >= 0);
alter table public.pandit_details add column if not exists id_type text;
alter table public.pandit_details add column if not exists id_last4 text;
alter table public.pandit_details add column if not exists account_holder text;
alter table public.pandit_details add column if not exists account_number text;
alter table public.pandit_details add column if not exists ifsc text;
alter table public.pandit_details add column if not exists consent_at timestamptz;
alter table public.pandit_details add column if not exists admin_notes text;
alter table public.payments add column if not exists created_at timestamptz not null default now();
alter table public.payments add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.payments add column if not exists target_type text not null default '';
alter table public.payments add column if not exists target_id uuid;
alter table public.payments add column if not exists amount_paise int not null default 0;
alter table public.payments add column if not exists gateway text not null default 'razorpay';
alter table public.payments add column if not exists gateway_order_id text not null default '';
alter table public.payments add column if not exists gateway_payment_id text;
alter table public.payments add column if not exists status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded'));
alter table public.refund_requests add column if not exists created_at timestamptz not null default now();
alter table public.refund_requests add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.refund_requests add column if not exists target_type text not null default '';
alter table public.refund_requests add column if not exists target_id uuid;
alter table public.refund_requests add column if not exists reason text not null default '' check (char_length(reason) <= 1000);
alter table public.refund_requests add column if not exists status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'refunded'));
alter table public.refund_requests add column if not exists admin_note text not null default '' check (char_length(admin_note) <= 1000);
alter table public.payouts add column if not exists created_at timestamptz not null default now();
alter table public.payouts add column if not exists vendor_id uuid references public.vendors (id) on delete cascade;
alter table public.payouts add column if not exists amount_paise int not null default 0;
alter table public.payouts add column if not exists commission_paise int not null default 0 check (commission_paise >= 0);
alter table public.payouts add column if not exists booking_ids uuid[] not null default '{}';
alter table public.payouts add column if not exists status text not null default 'pending' check (status in ('pending', 'paid'));
alter table public.payouts add column if not exists reference text not null default '' check (char_length(reference) <= 200);
alter table public.payouts add column if not exists paid_at timestamptz;
alter table public.categories add column if not exists slug text not null default '';
alter table public.categories add column if not exists name text not null default '';
alter table public.categories add column if not exists descr text not null default '' check (char_length(descr) <= 500);
alter table public.categories add column if not exists image_url text;
alter table public.categories add column if not exists active boolean not null default true;
alter table public.categories add column if not exists sort_order int not null default 0;
alter table public.categories add column if not exists created_at timestamptz not null default now();
alter table public.banners add column if not exists kind text not null default 'banner' check (kind in ('banner', 'festival', 'announcement'));
alter table public.banners add column if not exists title text not null default '';
alter table public.banners add column if not exists subtitle text not null default '' check (char_length(subtitle) <= 300);
alter table public.banners add column if not exists image_url text;
alter table public.banners add column if not exists link text not null default '' check (char_length(link) <= 300);
alter table public.banners add column if not exists starts_at date;
alter table public.banners add column if not exists ends_at date;
alter table public.banners add column if not exists active boolean not null default true;
alter table public.banners add column if not exists sort_order int not null default 0;
alter table public.banners add column if not exists created_at timestamptz not null default now();
alter table public.courses add column if not exists slug text not null default '';
alter table public.courses add column if not exists name text not null default '';
alter table public.courses add column if not exists subject text not null default '' check (char_length(subject) <= 80);
alter table public.courses add column if not exists mode text not null default 'online' check (mode in ('online', 'offline', 'both'));
alter table public.courses add column if not exists descr text not null default '' check (char_length(descr) <= 3000);
alter table public.courses add column if not exists duration text not null default '' check (char_length(duration) <= 100);
alter table public.courses add column if not exists schedule text not null default '' check (char_length(schedule) <= 200);
alter table public.courses add column if not exists teacher text not null default '' check (char_length(teacher) <= 150);
alter table public.courses add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.courses add column if not exists price_paise int not null default 0 check (price_paise >= 0);
alter table public.courses add column if not exists image_url text;
alter table public.courses add column if not exists active boolean not null default true;
alter table public.courses add column if not exists sort_order int not null default 0;
alter table public.courses add column if not exists created_at timestamptz not null default now();
alter table public.referral_codes add column if not exists code text not null default '';
alter table public.referral_codes add column if not exists owner_name text not null default '' check (char_length(owner_name) <= 150);
alter table public.referral_codes add column if not exists reward_paise int not null default 0 check (reward_paise >= 0);
alter table public.referral_codes add column if not exists uses int not null default 0;
alter table public.referral_codes add column if not exists active boolean not null default true;
alter table public.referral_codes add column if not exists created_at timestamptz not null default now();
alter table public.seo_meta add column if not exists title text not null default '' check (char_length(title) <= 200);
alter table public.seo_meta add column if not exists descr text not null default '' check (char_length(descr) <= 400);
alter table public.saved_addresses add column if not exists created_at timestamptz not null default now();
alter table public.saved_addresses add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.saved_addresses add column if not exists label text not null default '' check (char_length(label) <= 60);
alter table public.saved_addresses add column if not exists full_name text not null default '';
alter table public.saved_addresses add column if not exists phone text not null default '';
alter table public.saved_addresses add column if not exists address text not null default '';
alter table public.saved_addresses add column if not exists city text not null default '' check (char_length(city) <= 100);
alter table public.saved_addresses add column if not exists pincode text not null default '' check (char_length(pincode) <= 12);
alter table public.login_events add column if not exists created_at timestamptz not null default now();
alter table public.login_events add column if not exists actor text not null default '';
alter table public.login_events add column if not exists kind text not null default '';
alter table public.login_events add column if not exists success boolean not null default false;
alter table public.login_events add column if not exists ip text not null default '' check (char_length(ip) <= 64);
alter table public.error_logs add column if not exists created_at timestamptz not null default now();
alter table public.error_logs add column if not exists path text not null default '' check (char_length(path) <= 500);
alter table public.error_logs add column if not exists message text not null default '' check (char_length(message) <= 2000);
alter table public.error_logs add column if not exists digest text not null default '' check (char_length(digest) <= 100);

-- unique columns (needed by on conflict upserts and seed rows)
create unique index if not exists astrologers_slug_key on public.astrologers (slug);
create unique index if not exists shastra_books_slug_key on public.shastra_books (slug);
create unique index if not exists temples_slug_key on public.temples (slug);
create unique index if not exists online_puja_packages_slug_key on public.online_puja_packages (slug);
create unique index if not exists service_catalog_slug_key on public.service_catalog (slug);
create unique index if not exists events_slug_key on public.events (slug);
create unique index if not exists pilgrimage_packages_slug_key on public.pilgrimage_packages (slug);
create unique index if not exists coupons_code_key on public.coupons (code);
create unique index if not exists commission_rules_category_key on public.commission_rules (category);
create unique index if not exists payments_gateway_order_id_key on public.payments (gateway_order_id);
create unique index if not exists payments_gateway_payment_id_key on public.payments (gateway_payment_id);
create unique index if not exists categories_slug_key on public.categories (slug);
create unique index if not exists courses_slug_key on public.courses (slug);
create unique index if not exists referral_codes_code_key on public.referral_codes (code);
create unique index if not exists refund_requests_target_type_target_id_key on public.refund_requests (target_type, target_id);
alter table public.bookings add column if not exists course_id uuid;
do $$
begin
    if not exists (select 1 from pg_constraint where conrelid = 'public.bookings'::regclass and conname = 'bookings_course_id_fkey') then
        alter table public.bookings add constraint bookings_course_id_fkey foreign key (course_id) references public.courses (id) on delete set null not valid;
    end if;
end $$;

-- Vendor assignment. pandit_id references pandits, so a vendor needs its own column.
alter table public.bookings add column if not exists vendor_id uuid references public.vendors (id) on delete set null;
create index if not exists bookings_vendor_id_idx on public.bookings (vendor_id);

-- ===== seed rows: only data already in the repo (lib/*.ts, app/*/data.ts). on conflict do nothing: never overwrites an admin edit =====
insert into public.categories (slug, name, descr, sort_order) values
    ('pandit', 'Pandit Booking', 'Verified Vedic Pandits for Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Havan, and Sanskaars at your home.', 1),
    ('online_puja', 'Online Puja', 'Join live-guided Vedic rituals performed by experienced Acharyas with personalized name and gotra Sankalp.', 2),
    ('temple_puja', 'Temple Puja', 'Book authentic Sankalp Archana and Dosha Nivaran pujas at revered Jyotirlingas and iconic temples with Prasad option.', 3),
    ('astrology', 'Astrology', 'Private Vedic Jyotish consultations for career, marriage, health, Vastu guidance, and muhurat selection.', 4),
    ('kundli', 'Kundli Matching', 'Detailed Janam Patri analysis and Ashtakoot Guna Milan for marriage compatibility with complete privacy.', 5),
    ('samagri', 'Puja Samagri', 'Pure, curated puja kits, brass idols, incense, havan herbs, and festival essentials delivered to your doorstep.', 6),
    ('events', 'Religious Events', 'Organize Ramkatha, Shrimad Bhagwat, Sundarkand, Shiv Puran, bhajan sandhya, and community satsangs.', 7),
    ('pilgrimage', 'Pilgrimage', 'Curated Kashi, Ayodhya, Ujjain, Char Dham, and Tirupati yatra packages with guided darshan assistance.', 8),
    ('courses', 'Religious Courses', 'Structured online learning for Bhagavad Gita, Sanskrit chanting, stotras, and Sanatana Dharma fundamentals.', 9),
    ('yoga', 'Yoga', 'Traditional Hatha Yoga, Pranayama, and guided Dhyana sessions by certified Indian yoga acharyas.', 10)
on conflict (slug) do nothing;

insert into public.coupons (code, discount_type, discount_value, min_order_paise, max_discount_paise, active) values
    ('SANATAN10', 'percent', 10, 50000, 50000, true),
    ('PUJA101', 'flat', 10100, 99900, null, true)
on conflict (code) do nothing;

insert into public.commission_rules (category, percent) values
    ('pandit', 15), ('online_puja', 15), ('astrology', 20), ('samagri', 15),
    ('events', 15), ('pilgrimage', 12), ('courses', 15), ('yoga', 15)
on conflict (category) do nothing;

insert into public.temples (slug, name, city, state, deity, descr, icon, sort_order) values
    ('kashi-vishwanath', 'Shri Kashi Vishwanath Dham', 'Varanasi', 'Uttar Pradesh', 'Lord Shiva', 'One of the twelve sacred Jyotirlingas on the banks of the holy Ganga, revered for Rudrabhishek, Mahamrityunjaya Jaap, and liberation blessings.', 'fas fa-gopuram', 1),
    ('mahakaleshwar', 'Shri Mahakaleshwar Jyotirlinga', 'Ujjain', 'Madhya Pradesh', 'Lord Shiva (Mahakal)', 'The iconic Dakshinamurti Jyotirlinga in sacred Ujjain, renowned for Kaal Sarp Dosh, Mangal Dosh, and Mahakal Rudrabhishek rituals.', 'fas fa-om', 2),
    ('somnath', 'Shri Somnath Jyotirlinga', 'Veraval (Somnath)', 'Gujarat', 'Lord Shiva', 'The first among the twelve Adi Jyotirlingas on the Arabian Sea coast, offering serene Vedic Laghu Rudra and family Sankalp pujas.', 'fas fa-gopuram', 3),
    ('sri-venkateswara-tirupati', 'Sri Venkateswara Temple', 'Tirupati', 'Andhra Pradesh', 'Lord Vishnu (Balaji)', 'Sacred Tirumala shrine dedicated to Lord Venkateswara, celebrated for family prosperity Sankalp, Archana, and Kalyanotsavam prayers.', 'fas fa-hands-praying', 4),
    ('siddhivinayak', 'Shree Siddhivinayak Temple', 'Mumbai', 'Maharashtra', 'Lord Ganesha', 'Beloved shrine of Vighnaharta Ganesha in Mumbai for Sankalp Archana, new business blessings, and obstacle removal.', 'fas fa-gopuram', 5),
    ('meenakshi-amman', 'Arulmigu Meenakshi Amman Temple', 'Madurai', 'Tamil Nadu', 'Goddess Meenakshi & Lord Sundareswarar', 'Historic Dravidian temple known for divine Devi Archana, marital harmony prayers, and Kumkum Archanai blessings.', 'fas fa-gopuram', 6)
on conflict (slug) do nothing;

insert into public.online_puja_packages (slug, temple_id, temple_slug, name, tag, descr, duration, price_paise, includes, excludes, prasad_available, prasad_fee_paise, cancellation_policy, sort_order) values
    ('kashi-rudrabhishek', (select id from public.temples where slug = 'kashi-vishwanath'), 'kashi-vishwanath', 'Kashi Rudrabhishek Sankalp', 'Shiva Ritual', 'Dedicated Rudrabhishek performed in your name and gotra by Kashi Vedic Acharyas with sacred Ganga Jal and Panchamrit.', '45 - 60 mins', 210000, array['Personalized Sankalp with devotee name & gotra', 'Complete Rudrabhishek chanting by temple pandit', 'Short video confirmation clip on WhatsApp', 'Digital Sankalp receipt']::text[], array['Courier delivery of Prasad (optional add-on)', 'Special gold/silver vessel offerings']::text[], true, 25100, 'Full refund or free reschedule up to 24 hours before the puja date.', 1),
    ('kashi-mahamrityunjaya-jaap', (select id from public.temples where slug = 'kashi-vishwanath'), 'kashi-vishwanath', 'Mahamrityunjaya Jaap (11,000 Chants)', 'Health & Peace', 'Powerful Vedic Mahamrityunjaya mantra recitation in Kashi for recovery, longevity, and protection from adversities.', '3 - 4 hours', 510000, array['11,000 authentic Vedic chants by trained Acharyas', 'Individual family Sankalp & Dashansh Havan', 'WhatsApp video clips of Sankalp & Purnahuti', 'Digital completion certificate']::text[], array['Prasad box shipping (optional add-on)']::text[], true, 25100, 'Rescheduling allowed up to 48 hours before commencement.', 2),
    ('mahakal-rudra-shanti', (select id from public.temples where slug = 'mahakaleshwar'), 'mahakaleshwar', 'Mahakal Rudra & Kaal Sarp Shanti', 'Dosha Nivaran', 'Specialized Ujjain temple-style Kaal Sarp and Graha Shanti Sankalp performed by Ujjain Karmakand Pandits.', '60 - 90 mins', 310000, array['Personalized Sankalp with devotee & family names', 'Kaal Sarp & Navgraha Shanti vidhi', 'Short video update on WhatsApp']::text[], array['Prasad shipping charges (optional add-on)']::text[], true, 29900, 'Free rescheduling up to 24 hours before the selected slot.', 3),
    ('ujjain-mangal-dosh-puja', (select id from public.temples where slug = 'mahakaleshwar'), 'mahakaleshwar', 'Mangal Dosh Shanti Sankalp', 'Marriage & Harmony', 'Traditional Mangal Bhat Pujan inspired ritual in Ujjain to ease Mangal dosha effects and bless marriage prospects.', '60 mins', 250000, array['Devotee name & gotra Sankalp', 'Mangal Shanti mantra jaap & puja', 'WhatsApp confirmation clip']::text[], array['Prasad box courier (optional add-on)']::text[], true, 29900, 'Free cancellation up to 24 hours prior to puja.', 4),
    ('somnath-laghu-rudra', (select id from public.temples where slug = 'somnath'), 'somnath', 'Somnath Bilva & Rudra Puja', 'Shiva Ritual', 'Auspicious Somnath-style Bilvapatra Archana and Rudra Sankalp offered for mental peace, prosperity, and family protection.', '45 mins', 180000, array['Personalized Sankalp in devotee''s name', '108 Bilva Patra offering & Rudra Path', 'WhatsApp confirmation photo/video']::text[], array['Prasad courier delivery (optional add-on)']::text[], true, 25100, 'Full refund up to 24 hours before the scheduled slot.', 5),
    ('tirupati-sankalp-archana', (select id from public.temples where slug = 'sri-venkateswara-tirupati'), 'sri-venkateswara-tirupati', 'Sri Venkateswara Prosperity Archana', 'Wealth & Family', 'Sacred Sahasranama Archana Sankalp seeking Lord Balaji''s grace for career growth, financial stability, and family harmony.', '45 mins', 210000, array['Individual & family Sankalp with gotra', 'Vishnu Sahasranama Archana chanting', 'Digital confirmation & blessings message']::text[], array['Temple laddu/dry prasad courier (optional add-on)', 'Official TTD darshan tickets']::text[], true, 30100, 'Free rescheduling up to 24 hours before the scheduled slot.', 6),
    ('siddhivinayak-ganesh-archana', (select id from public.temples where slug = 'siddhivinayak'), 'siddhivinayak', 'Siddhivinayak Sankalp & Durva Archana', 'New Beginnings', 'Auspicious Ganesh Archana performed with 21 Durva grass strands to remove hurdles before exams, business launches, or major milestones.', '30 - 45 mins', 150000, array['Personalized Sankalp with devotee name & purpose', 'Ganesh Atharvashirsha & Durva Archana', 'WhatsApp confirmation clip']::text[], array['Prasad box delivery (optional add-on)']::text[], true, 20100, 'Free cancellation up to 24 hours before the scheduled slot.', 7),
    ('meenakshi-kumkum-archana', (select id from public.temples where slug = 'meenakshi-amman'), 'meenakshi-amman', 'Meenakshi Devi Kumkum Archanai', 'Devi Grace', 'Sacred Lalitha Sahasranama Kumkum Archanai invoking Goddess Meenakshi for marital bliss, inner strength, and household wellbeing.', '45 mins', 165000, array['Individual Sankalp with nakshatra/gotra', 'Devi Kumkum Archanai recitation', 'WhatsApp photo/video update']::text[], array['Energized kumkum prasad courier (optional add-on)']::text[], true, 25100, 'Free cancellation up to 24 hours before the scheduled slot.', 8)
on conflict (slug) do nothing;

insert into public.events (slug, name, event_type, city, venue, event_date, descr, duration, price_paise, organizer, sort_order) values
    ('shri-ramkatha-saptah', 'Shri Ramkatha (7-Day Devotional Discourse)', 'Ramkatha', 'Ayodhya', 'Residential / Community Pandal or Temple Hall', '2027-01-15', 'Soulful seven-day Ramcharitmanas Katha led by learned Vyas Ji with traditional bhajan accompaniment and daily aarti.', '7 days (3 hrs/day)', 5100000, 'Avadh Katha Samiti', 1),
    ('shrimad-bhagwat-katha-saptah', 'Shrimad Bhagwat Katha Saptah', 'Bhagwat Katha', 'Delhi NCR', 'Host Venue / Society Lawn', '2027-02-02', 'Complete seven-day Shrimad Bhagwat Mahapuran discourse covering Krishna Leela, Gajendra Moksha, and Sudama Charitra.', '7 days (4 hrs/day)', 6500000, 'Vrindavan Vyas Parishad', 2),
    ('musical-sundarkand-path', 'Musical Sundarkand Path & Hanuman Chalisa', 'Sundarkand', 'Mumbai', 'Home / Residential Complex', '2027-01-24', 'Energetic devotional Sundarkand recitation with harmonium, dholak, and collective Hanuman Chalisa chanting.', '3 hours', 1100000, 'Shri Hanumat Bhajan Mandali', 3),
    ('shri-shiv-mahapuran-katha', 'Shri Shiv Mahapuran Katha', 'Shiv Puran', 'Ujjain', 'Temple Courtyard / Community Hall', '2027-03-04', 'Auspicious Mahashivratri-season Shiv Mahapuran katha celebrating Jyotirlinga glories, Shiva Parvati Vivah, and Rudra grace.', '5 days (3 hrs/day)', 4100000, 'Mahakal Katha Mandal', 4),
    ('bhajan-sandhya-satsang', 'Bhajan Sandhya & Family Satsang', 'Satsang', 'Hyderabad', 'Home / Banquet Hall', '2027-01-30', 'Serene evening of classical bhajans, kirtan, brief spiritual pravachan, and concluding Maha Aarti for families and corporates.', '2.5 hours', 1450000, 'Sanatan Kirtan Ensemble', 5),
    ('navratri-diwali-festival-mahotsav', 'Navratri / Diwali Community Mahotsav Setup', 'Festival Event', 'Jaipur', 'Society Clubhouse / Grounds', '2027-04-08', 'End-to-end festival ritual coordination including Pandit team, Kalash Sthapana, Maha Aarti, and group Havan management.', 'Full day', 2500000, 'Utsav Vedic Organizers', 6)
on conflict (slug) do nothing;

insert into public.pilgrimage_packages (slug, name, temple_city, state, duration_days, price_paise, includes, excludes, descr, sort_order) values
    ('kashi-ayodhya-prayagraj-yatra', 'Kashi – Ayodhya – Prayagraj Yatra', 'Varanasi, Ayodhya & Prayagraj', 'Uttar Pradesh', 4, 1450000, array['3 nights AC hotel accommodation (twin sharing)', 'Daily vegetarian breakfast & dinner', 'AC vehicle transfers & local guide', 'Kashi Vishwanath, Ganga Aarti & Ram Mandir orientation']::text[], array['Train or airfare to starting city', 'Personal donations, VIP tickets, and lunch']::text[], 'Experience the sacred triangle of Uttar Pradesh with serene Ganga Aarti, Triveni Sangam bath, and Shri Ram Janmabhoomi darshan.', 1),
    ('ujjain-omkareshwar-jyotirlinga', 'Ujjain Mahakal & Omkareshwar Jyotirlinga', 'Ujjain & Omkareshwar', 'Madhya Pradesh', 3, 990000, array['2 nights comfortable hotel stay', 'Pure vegetarian breakfast & dinner', 'AC cab for Ujjain local & Omkareshwar', 'Guided Narmada ghat aarti']::text[], array['Bhasma Aarti official temple pass fee', 'Flights/trains and personal expenses']::text[], 'Visit two sacred Shiva Jyotirlingas on the banks of Shipra and Narmada with smooth temple coordination.', 2),
    ('char-dham-yatra-uttarakhand', 'Uttarakhand Char Dham Sacred Yatra', 'Yamunotri, Gangotri, Kedarnath & Badrinath', 'Uttarakhand', 10, 3250000, array['9 nights clean mountain lodges/hotels', 'Daily breakfast & dinner (pure veg)', 'Dedicated mountain transport from Haridwar', 'Yatra registration guidance & tour leader']::text[], array['Helicopter, pony, or palki charges', 'Travel insurance & personal winter gear']::text[], 'Well-paced Himalayan pilgrimage across all four holy shrines with senior-friendly itinerary guidance.', 3),
    ('tirupati-srikalahasti-darshan', 'Tirupati Balaji & Srikalahasti Tour', 'Tirupati & Srikalahasti', 'Andhra Pradesh', 2, 750000, array['1 night hotel stay near Tirupati', 'AC cab for Tirumala, Padmavathi & Srikalahasti', 'Daily South Indian veg breakfast', 'Darshan timing coordination']::text[], array['Official TTD Special Entry Darshan ticket', 'Air/train fare and lunch/dinner']::text[], 'Focused two-day spiritual getaway seeking blessings of Lord Venkateswara, Goddess Padmavathi, and Vayu Linga.', 4),
    ('somnath-dwarka-nageshwar-yatra', 'Somnath – Dwarka – Nageshwar Yatra', 'Somnath & Dwarka', 'Gujarat', 4, 1380000, array['3 nights AC hotel stay', 'Pure veg sattvik breakfast & dinner', 'AC private transfer across Porbandar, Dwarka & Somnath', 'Local temple tour escort']::text[], array['Train/flight tickets to Rajkot or Ahmedabad', 'Boat ferry charges to Bet Dwarka']::text[], 'Journey across two revered Jyotirlingas and Lord Krishna''s sacred coastal kingdom of Dwarkadhish.', 5),
    ('madurai-rameshwaram-kanyakumari', 'Madurai – Rameshwaram – Kanyakumari', 'Madurai, Rameshwaram & Kanyakumari', 'Tamil Nadu', 4, 1520000, array['3 nights AC hotel stay', 'Vegetarian breakfast & dinner', 'AC coach/cab transfers between all three cities', 'Guidance for 22 sacred Theertham wells']::text[], array['Air/train travel to Madurai', 'Entry tickets and personal shopping']::text[], 'South India''s iconic pilgrimage combining Meenakshi Amman Temple, Ramanathaswamy Jyotirlinga, and Vivekananda Rock.', 6)
on conflict (slug) do nothing;

insert into public.service_catalog (slug, category, name, tag, descr, duration, price_paise, cities, languages, service_type, includes, excludes, samagri_provider, provider_name, rating, cancellation_policy, sort_order) values
    ('griha-pravesh-puja', 'pandit', 'Griha Pravesh Puja', 'Home & Vastu', 'Complete Vedic housewarming ceremony including Ganesh Puja, Kalash Sthapana, Vastu Shanti, Navgraha Puja, and Havan.', '3 - 4 hours', 510000, array['Delhi NCR', 'Mumbai', 'Hyderabad', 'Bengaluru', 'Pune', 'Varanasi', 'Jaipur']::text[], array['Hindi', 'Sanskrit', 'English', 'Telugu', 'Marathi']::text[], 'offline', array['Verified Vedic Pandit visit at your residence', 'Ganesh Puja, Kalash Sthapana, and Vastu Shanti', 'Navgraha Puja, Havan, and Purnahuti', 'Auspicious Griha Pravesh Sankalp and Aarti']::text[], array['Puja Samagri (optional add-on kit available)', 'Fresh flowers, fruits, milk, and sweets', 'Prasad distribution containers']::text[], 'Host can provide locally or opt for our verified Pandit Samagri kit add-on.', 'Kashi Vedic Karmakand Guild', 4.9, 'Free cancellation or rescheduling up to 24 hours before the scheduled slot.', 1),
    ('satyanarayan-katha', 'pandit', 'Satyanarayan Vrat Katha', 'Katha & Vrat', 'Sacred Lord Vishnu puja and five-chapter Satyanarayan Katha recited for gratitude, harmony, and new beginnings.', '2 - 2.5 hours', 250000, array['Delhi NCR', 'Mumbai', 'Hyderabad', 'Bengaluru', 'Ahmedabad', 'Kolkata', 'Lucknow']::text[], array['Hindi', 'Sanskrit', 'Gujarati', 'Bengali', 'Marathi']::text[], 'both', array['Qualified Pandit for full Katha and Puja vidhi', 'Ganesh, Kalash, and Navgraha invocation', 'Five-chapter Satyanarayan Katha recitation', 'Aarti and family Ashirvad']::text[], array['Panchamrit and Sooji Halwa / Panjiri Prasad', 'Fresh fruits, flowers, and tulsi leaves']::text[], 'Optional Samagri kit available; host prepares Panchamrit and Prasad.', 'Verified Sanatan Acharyas', 4.8, 'Free cancellation or rescheduling up to 24 hours before the scheduled slot.', 2),
    ('rudrabhishek-shiva-puja', 'pandit', 'Rudrabhishek Puja', 'Shiva Ritual', 'Vedic Rudrashtadhyayi chanting and sacred Shiva Abhishek for wellbeing, peace, and spiritual upliftment.', '1.5 - 2 hours', 310000, array['Varanasi', 'Ujjain', 'Delhi NCR', 'Hyderabad', 'Mumbai', 'Prayagraj']::text[], array['Hindi', 'Sanskrit', 'Telugu', 'English']::text[], 'both', array['Shukla Yajurveda trained Acharya', 'Personalized Sankalp and Shiva Aavahan', 'Full Rudrabhishek chanting', 'Bhasma Aarti and Ashirvad']::text[], array['Milk, curd, ghee, honey, sugarcane juice, and bilva leaves', 'Shivling setup']::text[], 'Host arranges Panchamrit liquids and bilva leaves; Samagri checklist provided.', 'Shri Rudra Vedic Parishad', 4.9, 'Free cancellation or rescheduling up to 24 hours before the scheduled slot.', 3),
    ('kashi-vishwanath-online-sankalp', 'online_puja', 'Kashi Vishwanath Online Rudrabhishek', 'Live Sankalp', 'Personalized Rudrabhishek performed in your name and gotra by Kashi Vedic Acharyas with WhatsApp video update.', '45 - 60 mins', 210000, array['Online', 'Varanasi']::text[], array['Hindi', 'Sanskrit', 'English']::text[], 'online', array['Personalized Sankalp with devotee name and gotra', 'Complete chanting by verified Kashi Acharya', 'Short video confirmation clip on WhatsApp', 'Digital Sankalp receipt']::text[], array['Prasad courier shipping (optional add-on ₹251)']::text[], 'Included — all temple puja samagri is arranged by our Kashi priest team.', 'Kashi Dham Temple Seva', 4.9, 'Full refund or free reschedule up to 24 hours prior to puja date.', 4),
    ('mahakal-kaal-sarp-shanti', 'temple_puja', 'Ujjain Mahakal Kaal Sarp Shanti', 'Temple Puja', 'Traditional Ujjain temple-style Kaal Sarp and Graha Shanti Sankalp performed by experienced Karmakand priests.', '60 - 90 mins', 310000, array['Online', 'Ujjain']::text[], array['Hindi', 'Sanskrit']::text[], 'online', array['Individual & family Sankalp chanting', 'Kaal Sarp & Navgraha Shanti vidhi', 'WhatsApp confirmation video clip']::text[], array['Prasad box delivery (optional add-on ₹299)']::text[], 'Included — temple puja samagri is provided by the assigned Ujjain pandit.', 'Avanti Jyotirlinga Seva Team', 4.8, 'Free rescheduling up to 24 hours before the selected slot.', 5),
    ('vedic-astrology-consultation', 'astrology', 'Vedic Astrology Consultation (30 Mins)', '1-on-1 Call', 'Personal Jyotish consultation covering career, finance, marriage timing, health trends, and practical Vedic remedies.', '30 mins', 79900, array['Online', 'Delhi NCR', 'Mumbai', 'Jaipur', 'Hyderabad', 'Bengaluru']::text[], array['Hindi', 'English', 'Sanskrit', 'Gujarati', 'Telugu']::text[], 'online', array['30-minute private phone or video consultation', 'Janam Kundli planetary & dasha review', 'Up to 3 focused personal questions answered', 'Actionable remedy summary over WhatsApp']::text[], array['Gemstone purchase cost', 'In-person home Vastu visit']::text[], 'Not applicable — digital consultation service.', 'Acharya Devendra Shastri & Panel', 4.8, 'Free reschedule up to 6 hours before your consultation slot.', 6),
    ('kundli-marriage-matching', 'kundli', 'Kundli Matching (Ashtakoot Guna Milan)', 'Marriage', 'Confidential horoscope compatibility report analyzing Guna Milan, Mangal Dosha, Nadi, and dasha alignment for marriage.', '45 mins', 99900, array['Online']::text[], array['Hindi', 'English', 'Marathi', 'Telugu', 'Tamil']::text[], 'online', array['Detailed Ashtakoot 36-Guna compatibility analysis', 'Mangal, Bhakoot & Nadi dosha evaluation', '1-on-1 explanation call with senior Jyotishi', 'Strict privacy — birth data used only with consent']::text[], array['Dosha Nivaran puja cost (booked separately if recommended)']::text[], 'Not applicable — digital report & consultation.', 'Sanatan Jyotish Peeth', 4.9, 'Full refund if cancelled before report preparation begins.', 7),
    ('complete-havan-puja-samagri-kit', 'samagri', 'Complete Griha Pravesh & Havan Samagri Kit', 'Pure Samagri', 'Curated 32-item Vedic samagri box with pure cow ghee, havan samidha, camphor, roli, kalawa, supari, and incense.', '2 - 4 days delivery', 149900, array['Delhi NCR', 'Mumbai', 'Hyderabad', 'Bengaluru', 'Pune', 'Jaipur', 'Ahmedabad', 'Kolkata']::text[], array['Hindi', 'English']::text[], 'offline', array['32 pure ritual items packed hygienically', 'Printed bilingual puja checklist', 'Moisture-sealed herbal havan samagri']::text[], array['Perishables (fresh flowers, fruits, milk, betel leaves)']::text[], 'Supplied directly by verified Sanatan Marketplace sellers.', 'Shubh Samagri Kendra', 4.7, 'Cancellable before dispatch; damaged items replaced within 7 days.', 8),
    ('sundarkand-path-group-event', 'events', 'Musical Sundarkand Path & Bhajan Sandhya', 'Katha & Bhajan', 'Devotional group recitation of Shri Sundarkand with harmonium, dholak, and uplifting Hanuman bhajans for home or society.', '3 hours', 1100000, array['Delhi NCR', 'Mumbai', 'Jaipur', 'Lucknow', 'Pune', 'Hyderabad']::text[], array['Hindi', 'Sanskrit']::text[], 'offline', array['5-member devotional mandali with lead singer', 'Traditional instruments (harmonium, dholak, manjira)', 'Hanuman Aarti and Sankalp']::text[], array['Sound system / mic setup for large gatherings (>50 guests)', 'Prasad and seating arrangements']::text[], 'Basic puja thali checklist shared with host prior to event.', 'Shri Hanumat Bhajan Mandali', 4.9, 'Free reschedule up to 72 hours before event date.', 9),
    ('kashi-ayodhya-prayagraj-yatra', 'pilgrimage', 'Kashi – Ayodhya – Prayagraj Spiritual Yatra', '4 Days / 3 Nights', 'Guided pilgrimage covering Shri Kashi Vishwanath, Ganga Aarti, Triveni Sangam, and Shri Ram Janmabhoomi Darshan.', '4 days', 1450000, array['Varanasi', 'Ayodhya', 'Prayagraj']::text[], array['Hindi', 'English', 'Gujarati', 'Marathi', 'Telugu']::text[], 'offline', array['Clean AC accommodation (twin sharing)', 'Daily vegetarian sattvik breakfast & dinner', 'Local AC transfers and experienced yatra coordinator', 'Assisted Ganga Aarti & temple orientation']::text[], array['Train / flight tickets to Varanasi', 'Personal expenses, donations, and special VIP darshan fees']::text[], 'Basic puja assistance available with local yatra guide.', 'Tirtha Yatra Seva Partners', 4.8, '75% refund up to 7 days before departure; 50% within 3-6 days.', 10),
    ('bhagavad-gita-foundations-course', 'courses', 'Bhagavad Gita & Daily Sloka Learning', '8-Week Batch', 'Interactive live online sessions exploring practical wisdom from the Bhagavad Gita and correct Sanskrit pronunciation.', '8 weeks (16 sessions)', 249900, array['Online']::text[], array['Hindi', 'English', 'Sanskrit']::text[], 'online', array['16 live interactive online classes', 'PDF notes with transliteration and meaning', 'Session recordings for 6 months', 'Completion certificate']::text[], array['Printed hardcopy Gita book']::text[], 'Digital study material included.', 'Vedanta Shiksha Academy', 4.9, 'Full refund within 48 hours of first live session.', 11),
    ('traditional-hatha-yoga-pranayama', 'yoga', 'Traditional Hatha Yoga & Pranayama (12 Sessions)', 'Wellness', 'Live guided morning sessions combining classical asanas, Surya Namaskar, Anulom-Vilom, and calming Dhyana practice.', '1 month (12 sessions)', 199900, array['Online', 'Bengaluru', 'Pune', 'Delhi NCR', 'Mumbai']::text[], array['Hindi', 'English']::text[], 'both', array['12 guided 60-minute live sessions', 'Posture correction & breathing basics', 'Daily home-practice routine guide']::text[], array['Yoga mat and personal props']::text[], 'Participants use their own yoga mat.', 'Rishikesh Yog Sadhana Collective', 4.8, 'Reschedule batch or full refund up to 24 hours before start.', 12)
on conflict (slug) do nothing;

insert into public.courses (slug, name, mode, descr, duration, teacher, city, price_paise, sort_order) values
    ('bhagavad-gita-foundations-course', 'Bhagavad Gita & Daily Sloka Learning', 'online', 'Interactive live online sessions exploring practical wisdom from the Bhagavad Gita and correct Sanskrit pronunciation.', '8 weeks (16 sessions)', 'Vedanta Shiksha Academy', 'Online', 249900, 1)
on conflict (slug) do nothing;

-- ===== 20261227000100_doc_features.sql =====
-- Content tables for the admin-controlled features (C2, C3, D8, G1). Idempotent. RLS on, no public policies:
-- the site reads them with the server secret key only.

-- Festival calendar (C2). Dates are entered and verified by the admin, never invented in code.
create table if not exists public.festivals (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    name_en text not null check (char_length(name_en) between 1 and 120),
    name_hi text not null check (char_length(name_hi) between 1 and 120),
    festival_date date not null,
    puja_slug text check (puja_slug is null or char_length(puja_slug) <= 80),
    verified boolean not null default false
);
create index if not exists festivals_date_idx on public.festivals (festival_date);
alter table public.festivals enable row level security;

-- Reminder opt-ins (C2). Contact details stay server-side.
create table if not exists public.festival_reminders (
    id uuid primary key default gen_random_uuid(),
    festival_id uuid not null references public.festivals (id) on delete cascade,
    phone text check (phone is null or char_length(phone) <= 20),
    email text check (email is null or char_length(email) <= 200),
    consent_at timestamptz not null default now(),
    constraint festival_reminders_contact check (phone is not null or email is not null)
);
create index if not exists festival_reminders_festival_idx on public.festival_reminders (festival_id);
alter table public.festival_reminders enable row level security;

-- Daily horoscope text per sign and language (C3). Shown only for its own day and only once reviewed.
create table if not exists public.daily_horoscopes (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    day date not null,
    sign text not null check (sign in ('aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces')),
    lang text not null check (char_length(lang) = 2),
    summary text not null check (char_length(summary) <= 2000),
    reviewed boolean not null default false,
    unique (day, sign, lang)
);
alter table public.daily_horoscopes enable row level security;

-- Panchang overrides per day (G1). `data` holds only the fields the admin sets.
create table if not exists public.panchang_overrides (
    day date primary key,
    data jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);
alter table public.panchang_overrides enable row level security;

-- Gallery photos (D8). Only published rows with family permission confirmed are shown.
create table if not exists public.gallery_items (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    title text not null check (char_length(title) <= 200),
    image_path text not null check (char_length(image_path) <= 500),
    event_name text check (event_name is null or char_length(event_name) <= 200),
    event_date date,
    permission_confirmed boolean not null default false,
    published boolean not null default false
);
alter table public.gallery_items enable row level security;

-- Booking, refund and settlement additions. Idempotent. 
-- The code works without these: missing columns or tables fall back to the older behaviour.

alter table public.bookings add column if not exists reference text check (reference is null or char_length(reference) <= 20);
create unique index if not exists bookings_reference_key on public.bookings (reference) where reference is not null;
alter table public.bookings add column if not exists package_id text check (package_id is null or char_length(package_id) <= 60);
alter table public.bookings add column if not exists customer_timezone text check (customer_timezone is null or char_length(customer_timezone) <= 60);
alter table public.bookings add column if not exists video_link text check (video_link is null or char_length(video_link) <= 500);

alter table public.refund_requests add column if not exists gateway_refund_id text check (gateway_refund_id is null or char_length(gateway_refund_id) <= 80);

-- One row per booking per payout. The unique booking_id stops the same booking being paid out twice.
create table if not exists public.payout_items (
    payout_id uuid not null references public.payouts (id) on delete cascade,
    booking_id uuid not null unique references public.bookings (id) on delete cascade,
    primary key (payout_id, booking_id)
);
alter table public.payout_items enable row level security;

-- Platform items from gaps.md: H1 (retention job) and F2 (analytics). Idempotent. 

-- H1: the retention job sets requests to 'approved' before anonymising them. The current check only allows
-- pending, completed and rejected, so this widens it.
alter table public.account_deletion_requests drop constraint if exists account_deletion_requests_status_check;
alter table public.account_deletion_requests add constraint account_deletion_requests_status_check
    check (status in ('pending', 'approved', 'completed', 'rejected'));

-- H1: the retention job purges error_logs older than 90 days. This index keeps that delete cheap.
create index if not exists error_logs_created_at_idx on public.error_logs (created_at);

-- ===== 20261227000200_booking_change_requests.sql =====
-- Account: customer reschedule requests for bookings. Idempotent.
create table if not exists public.booking_change_requests (
    id uuid primary key default gen_random_uuid(),
    booking_id uuid not null references public.bookings(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    kind text not null default 'reschedule' check (kind in ('reschedule')),
    requested_date date not null,
    requested_time_slot text,
    note text,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    created_at timestamptz not null default now()
);

create index if not exists booking_change_requests_booking_idx on public.booking_change_requests (booking_id);
create index if not exists booking_change_requests_user_idx on public.booking_change_requests (user_id);

alter table public.booking_change_requests enable row level security;

-- ===== 20261227000300_pandit_listing_category.sql =====
-- Pandit listings: category tag shown on the puja detail card. Idempotent; safe to re-run.
alter table public.pandit_listings add column if not exists category text not null default '';
alter table public.pandit_listings drop constraint if exists pandit_listings_category_len;
alter table public.pandit_listings add constraint pandit_listings_category_len check (char_length(category) <= 60);

create index if not exists pandit_listings_pandit_approval_idx on public.pandit_listings (pandit_id, approval_status, active);
create index if not exists pandits_approval_active_idx on public.pandits (approval_status, active);

notify pgrst, 'reload schema';

commit;

