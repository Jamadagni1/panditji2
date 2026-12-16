-- User accounts: profiles + bookings owned by users. Run in the Supabase SQL editor (safe to re-run).
-- Run after 20261216000000_create_bookings.sql and 20261216000100_admin_panel.sql.

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    full_name text check (char_length(full_name) <= 100),
    phone text check (char_length(phone) <= 16),
    created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
    for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, phone)
select id, left(raw_user_meta_data ->> 'full_name', 100), left(raw_user_meta_data ->> 'phone', 16) from auth.users
on conflict (id) do nothing;

-- Bookings belong to a user. Inserts and admin changes still go through the server's secret key.
alter table public.bookings add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists bookings_user_id_idx on public.bookings (user_id, created_at desc);

drop policy if exists "bookings: read own" on public.bookings;
create policy "bookings: read own" on public.bookings for select using (auth.uid() = user_id);
