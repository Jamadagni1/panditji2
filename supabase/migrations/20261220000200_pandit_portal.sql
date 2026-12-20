-- Pandit Portal: self-serve pandit profiles, service listings & superadmin approval queue.
-- Safe to re-run (idempotent). Run after 20261220000000_pandit_and_online_puja.sql.

-- 1. Extend public.pandits for self-serve portal accounts and approval workflow.
alter table public.pandits add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.pandits add column if not exists phone text;
alter table public.pandits add column if not exists email text;
alter table public.pandits add column if not exists approval_status text not null default 'approved';
alter table public.pandits add column if not exists rejection_reason text;
alter table public.pandits add column if not exists available_slots text[] not null default '{}';
alter table public.pandits add column if not exists upi_id text;

alter table public.pandits drop constraint if exists pandits_approval_status_check;
alter table public.pandits add constraint pandits_approval_status_check
    check (approval_status in ('pending', 'approved', 'rejected', 'suspended'));

create unique index if not exists pandits_user_id_uidx
    on public.pandits (user_id)
    where user_id is not null;

drop policy if exists "pandits: public read active" on public.pandits;
create policy "pandits: public read active" on public.pandits
    for select using (active and approval_status = 'approved');

drop policy if exists "pandits: read own" on public.pandits;
create policy "pandits: read own" on public.pandits
    for select using (auth.uid() = user_id);

-- 2. Pandit service listings (Pandit Puja & Online Puja). Hidden from public until approved + active.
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

drop policy if exists "pandit_listings: public read approved active" on public.pandit_listings;
create policy "pandit_listings: public read approved active" on public.pandit_listings
    for select using (approval_status = 'approved' and active = true);

drop policy if exists "pandit_listings: read own" on public.pandit_listings;
create policy "pandit_listings: read own" on public.pandit_listings
    for select using (auth.uid() = user_id);

drop trigger if exists pandit_listings_set_updated_at on public.pandit_listings;
create trigger pandit_listings_set_updated_at before update on public.pandit_listings
    for each row execute function public.set_updated_at();

-- 3. Link bookings to specific pandit service listings when booked through one.
alter table public.bookings add column if not exists listing_id uuid references public.pandit_listings (id) on delete set null;
create index if not exists bookings_listing_id_idx on public.bookings (listing_id);

notify pgrst, 'reload schema';
