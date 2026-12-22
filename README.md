# Panditji Seva (पंडितजी सेवा)

A bilingual (Hindi / English) web app for booking Vedic pujas and sanskaars with certified pandits, at home or live online. It also bundles a set of devotional tools: panchang, daily horoscope, astrology consultation, puja samagri kits, yoga training, scripture study and more.

Built with **Next.js 15 (App Router)**, **React 19** and **TypeScript**. Bookings are saved to Supabase through `/api/bookings` and handed off to WhatsApp; enquiries go to WhatsApp only.

## Database setup

1. Run `supabase/migrations/final_run.sql` (all migrations in one file, safe to re-run: it skips what exists and adds what is missing) in the Supabase SQL editor. New migrations go in `supabase/migrations/` and get added to it.
2. Set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY` in `.env.local` (and in the host's environment variables). See `.env.example`.

## Features

| Route | What it does |
| --- | --- |
| `/` | Landing page: hero, popular pujas, the 16 sanskaars (षोडश संस्कार), pandit profiles and a booking form |
| `/naamin` | Naamin, the naming-ceremony (नामकरण) service |
| `/shastra` | Shastra training and scripture learning |
| `/yoga` | Personal yoga trainer booking |
| `/samagri` | Puja samagri (ritual material) kits with ordering |
| `/panchang` | Panchang 2026 |
| `/horoscope` | Daily rashifal by zodiac sign |
| `/astrology` | Astrology consultation |
| `/books` | Dharma granth (sacred book) library |
| `/gallery` | Puja and kit image gallery |
| `/tools` | Puja tools: checklist, budget planner, sankalp, Q&A, audio and companion panels |
| `/anubhav` | Experience: family panel, timeline, myth panel, Sanskrit panel, post-puja guidance |

Highlights:

- **Hindi / English toggle.** The choice is saved in `localStorage` (`panditji_lang`). Strings live in `lib/translations.ts`.
- **WhatsApp booking flow.** Forms build a pre-filled message and open `wa.me`.
- **Locate me.** The booking form can auto-fill the user's location.
- **PWA basics.** A service worker is served from `public/sw.js`.
- **Visual polish.** Ambient particles, a video background and scroll-reveal animations.

## Tech stack

- Next.js 15.1.6 (App Router, React Strict Mode)
- React 19.0.0
- TypeScript 5.7
- Plain CSS, with a global stylesheet plus one stylesheet per page
- No runtime dependencies beyond Next.js and React

## Getting started

Requirements: Node.js 18.18 or newer (20+ recommended) and npm.

```bash
git clone https://github.com/Jamadagni1/Panditji.git
cd Panditji
npm install
npm run dev
```

The dev server starts at <http://localhost:3000>.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |

## Project structure

```
app/            Routes (one folder per page, each with its own CSS), root layout, globals.css
components/     UI components, grouped by feature (home, tools, yoga, samagri, ...)
lib/            Static data (pujas, panchang, horoscope, books, ...), translations, language context, utils
public/         Static assets: gallery and samagri images, home video, audio, service worker
```

Key files:

- `app/layout.tsx`: root layout, fonts (Inter, Noto Sans Devanagari), `LangProvider`, particles background
- `lib/lang.tsx`: language context and persistence
- `lib/translations.ts`: all Hindi and English UI strings
- `components/BookingForm.tsx`: booking form that hands off to WhatsApp
- `lib/*-data.ts`: content for each feature area, kept separate from the UI

## Configuration

- **WhatsApp number.** Booking, samagri, yoga, horoscope and panchang enquiries all open `wa.me` with a shared `WHATSAPP_NUMBER`. Update that constant to route enquiries to your own number.
- **Content.** Edit the matching `lib/*-data.ts` file to change pujas, books, horoscope text, gallery items and so on.
- **Translations.** Add or edit keys in both the `hi` and `en` blocks of `lib/translations.ts`.

## Deployment

### CI

`.github/workflows/ci.yml` runs on every push and pull request to `main`: `npm ci`, `npm run typecheck`, then `npm run build`.

### Vercel (recommended)

Pick one of the two options below.

**Option A: Vercel Git integration (simplest).**

1. In Vercel, choose *Add New, Project* and import `Jamadagni1/Panditji`.
2. Keep the detected framework (Next.js). `vercel.json` already sets the install and build commands plus security and cache headers.
3. Under *Settings, Environment Variables*, add these for Production and Preview:
   - `SUPABASE_URL`, `SUPABASE_SECRET_KEY`: bookings, orders, admin and content
   - `SUPABASE_PUBLISHABLE_KEY`: user login and signup
   - `NEXT_PUBLIC_SITE_URL`: the public URL, for canonical, sitemap and robots links
   - `ADMIN_SESSION_SECRET` (recommended): a random string that signs admin sessions
4. Deploy, and redeploy after changing any variable. Every push to `main` then deploys to production and every other branch gets a preview URL.

If you use this option, the GitHub Actions deploy job stays inactive because it has no secrets.

**Option B: GitHub Actions CD.**

1. Create a Vercel project (`vercel link` locally gives you `.vercel/project.json` with the IDs) and a Vercel access token.
2. In the GitHub repo, go to *Settings, Secrets and variables, Actions* and add `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
3. Push to `main`. `.github/workflows/deploy.yml` typechecks, builds and deploys to production. You can also run it by hand from the Actions tab.

Use only one of the two options, or each push will deploy twice.

### Docker / self-hosted

The build uses Next.js standalone output, so the image is small and runs without `node_modules`:

```bash
docker build -t panditji-seva .
docker run -p 3000:3000 panditji-seva
```

Without Docker, run the `build` script and then the `start` script on any Node 18.18+ host.

## Contributing

1. Fork the repo and create a feature branch.
2. Keep Hindi and English strings in sync when adding UI text.
3. Open a pull request describing the change.

## License

No license has been specified yet. All rights reserved by the repository owner until one is added.

## Languages

14 languages under `/<lang>/...` (`lib/i18n/config.ts`). UI text is wrapped in `tr("source text")` or `<T>`; translations live in `lib/i18n/dict/<lang>.json`, keyed by that source text. After adding text, add it to every dictionary and run `npm run check:i18n`. Translations other than the original Hindi are machine-made and not yet reviewed by native speakers. Set `NEXT_PUBLIC_SITE_URL` for correct `hreflang` links.
