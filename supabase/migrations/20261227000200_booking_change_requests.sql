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
