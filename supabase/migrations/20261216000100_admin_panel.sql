-- Admin panel support for bookings. Run in the Supabase SQL editor (safe to re-run).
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

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at before update on public.bookings
    for each row execute function public.set_updated_at();

-- RLS stays on with no policies: only the server's secret key (the admin panel) can read or write bookings.
alter table public.bookings enable row level security;
