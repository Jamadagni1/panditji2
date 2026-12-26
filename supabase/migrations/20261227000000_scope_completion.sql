-- Scope of work completion: payments, payouts, vendor services, content, accounts, admin roles. Safe to re-run.
-- Run after 20261224000000_pandit_details.sql. Tables without policies are server-only (secret key).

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
