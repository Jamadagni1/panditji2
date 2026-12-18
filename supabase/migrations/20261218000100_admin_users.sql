-- Admin panel logins (id + scrypt password hash). RLS on, no policies: only the server's secret key can read it.
create table if not exists public.admin_users (
    username text primary key check (username = lower(username) and char_length(username) between 1 and 100),
    password_hash text not null,
    created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
