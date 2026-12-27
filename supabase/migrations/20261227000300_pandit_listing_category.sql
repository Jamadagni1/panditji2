-- Pandit listings: category tag shown on the puja detail card. Idempotent; safe to re-run.
alter table public.pandit_listings add column if not exists category text not null default '';
alter table public.pandit_listings drop constraint if exists pandit_listings_category_len;
alter table public.pandit_listings add constraint pandit_listings_category_len check (char_length(category) <= 60);

create index if not exists pandit_listings_pandit_approval_idx on public.pandit_listings (pandit_id, approval_status, active);
create index if not exists pandits_approval_active_idx on public.pandits (approval_status, active);
