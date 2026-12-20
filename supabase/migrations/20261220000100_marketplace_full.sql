-- Full Sanatan Marketplace schema (Wave 2). Idempotent & safe to re-run.
-- Run after 20261220000000_pandit_and_online_puja.sql.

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
drop policy if exists "service_catalog: public read active" on public.service_catalog;
create policy "service_catalog: public read active" on public.service_catalog for select using (active);
drop trigger if exists service_catalog_set_updated_at on public.service_catalog;
create trigger service_catalog_set_updated_at before update on public.service_catalog
    for each row execute function public.set_updated_at();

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
drop policy if exists "vendors: read own" on public.vendors;
create policy "vendors: read own" on public.vendors for select using (auth.uid() = user_id);
drop policy if exists "vendors: public read approved active" on public.vendors;
create policy "vendors: public read approved active" on public.vendors for select using (status = 'approved' and active);
drop trigger if exists vendors_set_updated_at on public.vendors;
create trigger vendors_set_updated_at before update on public.vendors
    for each row execute function public.set_updated_at();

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
drop policy if exists "events: public read active" on public.events;
create policy "events: public read active" on public.events for select using (active);
drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at before update on public.events
    for each row execute function public.set_updated_at();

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
drop policy if exists "pilgrimage_packages: public read active" on public.pilgrimage_packages;
create policy "pilgrimage_packages: public read active" on public.pilgrimage_packages for select using (active);
drop trigger if exists pilgrimage_packages_set_updated_at on public.pilgrimage_packages;
create trigger pilgrimage_packages_set_updated_at before update on public.pilgrimage_packages
    for each row execute function public.set_updated_at();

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
drop trigger if exists commission_rules_set_updated_at on public.commission_rules;
create trigger commission_rules_set_updated_at before update on public.commission_rules
    for each row execute function public.set_updated_at();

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
drop policy if exists "orders: read own" on public.orders;
create policy "orders: read own" on public.orders for select using (auth.uid() = user_id);
drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
    for each row execute function public.set_updated_at();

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

-- Expand bookings.booking_kind and add 7-step tracking_stage (PRD Page 12).
alter table public.bookings drop constraint if exists bookings_booking_kind_check;
alter table public.bookings add constraint bookings_booking_kind_check
    check (booking_kind in ('home', 'pandit', 'online_puja', 'kundli', 'event', 'pilgrimage', 'astrology', 'course', 'yoga'));

alter table public.bookings add column if not exists tracking_stage text not null default 'requested';
alter table public.bookings drop constraint if exists bookings_tracking_stage_check;
alter table public.bookings add constraint bookings_tracking_stage_check
    check (tracking_stage in ('requested', 'payment_confirmed', 'provider_assigned', 'accepted', 'scheduled', 'completed', 'cancelled'));

create index if not exists bookings_tracking_stage_idx on public.bookings (tracking_stage);

notify pgrst, 'reload schema';
