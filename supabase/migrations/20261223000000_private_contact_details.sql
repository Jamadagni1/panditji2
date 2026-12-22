-- Vendor and pandit rows hold phone, email, UPI and bank details, so the public key must not read them.
-- Public pages get the safe fields from the server. Owners can still read their own row. Safe to re-run.
drop policy if exists "vendors: public read approved active" on public.vendors;
drop policy if exists "pandits: public read active" on public.pandits;

notify pgrst, 'reload schema';
