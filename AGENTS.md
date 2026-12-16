# Panditji Seva (panji-next)
Bilingual (Hindi/English) Vedic puja booking + devotional tools. Next.js 15 App Router, React 19, TypeScript, Supabase.

## Commands
- dev: `npm run dev` · build: `npm run build` · Install: `npm ci`
- Node version: .nvmrc

## Context
- Bookings: /api/bookings -> Supabase -> WhatsApp handoff. Enquiries: WhatsApp only.
- DB: supabase/migrations/*.sql, run in Supabase SQL editor.
- Env: .env.local (copy of .env.example): SUPABASE_URL, SUPABASE_SECRET_KEY. Never commit.
- Docs: DOCS/.

## Handoff (shared by every agent)
- Record decisions and unfinished work in DOCS/, not in chat. Read first, update last.
