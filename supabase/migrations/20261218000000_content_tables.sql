-- Admin-editable site content. Safe to re-run. Public can read active rows; only the server's secret key writes.
create table if not exists public.astrologers (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 60),
    cat text not null check (cat in ('vedic', 'marriage', 'numerology')),
    avatar text not null default 'fas fa-eye' check (char_length(avatar) <= 60),
    name text not null check (char_length(name) between 1 and 150),
    role text not null check (char_length(role) <= 200),
    exp text not null default '' check (char_length(exp) <= 500),
    fee text not null default '' check (char_length(fee) <= 60),
    active boolean not null default true,
    sort_order int not null default 0
);

create table if not exists public.shastra_books (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    slug text not null unique check (char_length(slug) between 1 and 60),
    cat text not null check (cat in ('vedas', 'upanishads', 'itihasa_gita', 'puranas', 'darshana', 'sahitya')),
    cat_label text not null check (char_length(cat_label) <= 100),
    icon text not null default 'fas fa-book' check (char_length(icon) <= 60),
    title text not null check (char_length(title) between 1 and 200),
    descr text not null default '' check (char_length(descr) <= 2000),
    structure text not null default '' check (char_length(structure) <= 2000),
    sample text not null default '' check (char_length(sample) <= 2000),
    active boolean not null default true,
    sort_order int not null default 0
);

do $$
declare t text;
begin
    foreach t in array array['astrologers', 'shastra_books'] loop
        execute format('alter table public.%I enable row level security', t);
        execute format('drop policy if exists "%1$s: public read active" on public.%1$I', t);
        execute format('create policy "%1$s: public read active" on public.%1$I for select using (active)', t);
        execute format('drop trigger if exists %1$s_set_updated_at on public.%1$I', t);
        execute format('create trigger %1$s_set_updated_at before update on public.%1$I for each row execute function public.set_updated_at()', t);
    end loop;
end $$;
