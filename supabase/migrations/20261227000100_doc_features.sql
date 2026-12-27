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
