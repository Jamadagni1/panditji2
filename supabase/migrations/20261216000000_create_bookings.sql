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
