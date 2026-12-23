-- Full pandit registration details. Private: RLS is on with no policies, so only the server's secret key can read or write.
-- Safe to re-run. Run after 20261220000200_pandit_portal.sql.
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

notify pgrst, 'reload schema';
