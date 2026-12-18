-- Editable home page content. Safe to re-run. Public can read active rows; only the server's secret key writes.
create table if not exists public.home_puja_cards (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    tag text not null default '' check (char_length(tag) <= 100),
    name text not null check (char_length(name) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 500),
    active boolean not null default true,
    sort_order int not null default 0
);

create table if not exists public.home_sanskaars (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    name text not null check (char_length(name) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 500),
    active boolean not null default true,
    sort_order int not null default 0
);

alter table public.pandits add column if not exists avatar text not null default 'fas fa-om' check (char_length(avatar) <= 60);
alter table public.pandits add column if not exists rating text not null default '' check (char_length(rating) <= 40);

do $$
declare t text;
begin
    foreach t in array array['home_puja_cards', 'home_sanskaars'] loop
        execute format('alter table public.%I enable row level security', t);
        execute format('drop policy if exists "%1$s: public read active" on public.%1$I', t);
        execute format('create policy "%1$s: public read active" on public.%1$I for select using (active)', t);
        execute format('drop trigger if exists %1$s_set_updated_at on public.%1$I', t);
        execute format('create trigger %1$s_set_updated_at before update on public.%1$I for each row execute function public.set_updated_at()', t);
    end loop;
end $$;

notify pgrst, 'reload schema';
