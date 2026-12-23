# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Website for Conventus, the Model United Nations society of NIET, Greater Noida (conventusmun.com). Next.js 14 using the **Pages Router** (`pages/`, not `app/` — `app/` only holds the favicon). Plain JavaScript (`strict: false`, `allowJs`), Tailwind CSS 3, Framer Motion for animation. Path alias `@/*` maps to the repo root.

## Commands

```bash
npm run dev      # dev server on localhost:3000
npm run build    # production build — use this to verify changes compile
npm start        # serve production build
```

There is no test framework and no ESLint config (`npm run lint` will prompt for first-time setup). Verification is `npm run build` plus exercising pages in the dev server.

Do not re-enable webpack disk caching in `next.config.mjs`; it is deliberately disabled in dev to avoid HMR filesystem lock races.

## Architecture

Mostly a content site: each page in `pages/` composes `components/Header.js` + page sections + `components/Footer.js`. Content (committee lists, leadership, event details) is hardcoded inline in page/component files — there is no CMS or database in this repo. Components live flat in `components/`; files prefixed `mun2.0*` belong to the CMUN 2.0 event page (`pages/mun2.0.js`).

Design system (Tailwind theme in `tailwind.config.js`): institutional/diplomatic look — primary red `#AA172C`, muted gold `accent`, warm `ink` neutrals instead of pure black/gray, ivory `paper` backgrounds. Match this palette in new UI.

### Server-side API routes (`pages/api/`)

- `chat.js` — chatbot proxy to OpenRouter. **Only free models (ids ending `:free`) may be used** — the key must not incur paid usage. It falls through an ordered model list on 429s. The chatbot's knowledge base is `lib/conventus-context.js`; edit that file (not the prompt in `chat.js`) to change what the bot knows.
- `register/send-otp.js`, `register/verify-otp.js`, `register/submit.js` — the CMUN Connect registration flow (page: `pages/cmun-connect.js`). Email verification is stateless: `send-otp` HMAC-signs the OTP into a 10-min JWT (`REGISTRATION_SECRET`) and emails the code; `verify-otp` checks it and issues a "verified" token; `submit` requires that token, then forwards the registration + base64 payment screenshot to `REGISTRATION_WEBHOOK_URL` (a Google Apps Script that emails OTPs, saves screenshots to Drive, and appends rows to a Sheet). Editable conference config (fee, UPI, committees, QR path) lives in `lib/registration-config.js` (client-safe, no secrets). Setup: `docs/registration-setup.md`. Payments are verified manually (no Razorpay). The old waitlist was removed.
- `cmun3/register.js`: CMUN 3.0 registration, one form for every committee (page: `pages/cmun-3/register.js`; overview `pages/cmun-3/index.js` and info pages `pages/cmun-3/[committee].js`, whose register buttons open `/cmun-3/register?committee=<slug>` to put that committee first; nav: the CMUN 3.0 dropdown). The pages follow the main site's look, not a look of their own: Conventus palette and serif, a photo header like the home page (`components/Cmun3Hero.js`), and photo strips moving right to left (`components/PhotoMarquee.js`, still under reduced motion). Committees differ only in photographs (`components/cmun3Theme.js`). The form (`components/CommitteeRegistrationForm.js`, controls in `components/cmun3Fields.js`) is laid out like the old CMUN Connect form: labelled boxed fields, then personal details typed in (school or college, class or year, city, state: open to school and college students), then up to 3 committee preferences as dropdowns, each with a typed portfolio preference and that committee's extra questions. Portfolios are on `pages/cmun-3/matrix.js`, which embeds the team's Google Sheet read-only (Google's `htmlview`, plus an "Open in Google Sheets" link), so the team marks availability in the Sheet itself; the Sheet ID is the `CMUN3_MATRIX_SHEET_ID` env var (the repo is public) and the Sheet must stay "Anyone with the link: Viewer". International Press is on the form as its own track: a flat ₹799 for everyone (`feeCategory: 'press'`), not rankable with delegate committees (`canRankTogether`), and `noPortfolio: true`: the form asks no portfolio for it (the API sends `N/A`, because the Apps Script refuses an empty portfolio) and it can be chosen only once. Keep help text to what a registrant needs; keep corners square and motion behind reduced-motion; check phones at 320px and in WebKit (iPhones zoom into inputs under 16px). Every email is verified with a Brevo OTP (`cmun3/send-otp.js`, `cmun3/verify-otp.js`, ported from CMUN Connect; they reuse `REGISTRATION_SECRET` and `BREVO_API_KEY` with CMUN 3.0-only token purposes, and `register.js` requires the verified token). Their tokens are signed by `lib/cmun3-token.js` (Node `crypto`), not `jsonwebtoken`: its dependency chain crashes on load under Node 26, which also breaks the existing `admin/*` routes there. The delegate fee is NIET (verified `@niet.co.in`) or outside NIET, school students included; a committee with `feeCategory` sets its own flat fee. Fees and Razorpay payment-page links are `FEES` in `lib/cmun3-config.js`; the site shows each person only their own amount (no NIET/outside labels or fee list, chatbot included), and the register page ends with a "Get in touch" block from `CONTACTS` (names and numbers, no titles); registrants pay on Razorpay and upload a confirmation screenshot (`components/PaymentSection.js`, re-encoded as JPEG in the browser to stay under Vercel's 4.5 MB body limit), and payments are verified by hand (no Razorpay API). A committee with `comingSoon: true` (none at present) is shown but cannot be chosen. Committees, test portfolios, extra questions and the validation shared by form and API live in `lib/cmun3-config.js`. Forwards to `CMUN3_WEBHOOK_URL` / `CMUN3_WEBHOOK_SECRET`; the Apps Script saves the screenshot to a private Drive folder and writes one row per registration to a single `Registrations` tab (`Committee 1..3` / `Portfolio 1..3`, fee and payment columns, IDs `C3-001`…). One registration per inbox (the script's `emailKey_` ignores case, `+tags` and Gmail dots), checked by `verify-otp.js` through the script's `check` action before the fee is shown, and again inside the script's lock on save. Setup + script: `docs/cmun3-registration-setup.md`.
- `admin/login|logout|verify.js` — admin auth via JWT in an httpOnly `adminToken` cookie (1h expiry). Credentials come from `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `JWT_SECRET`.

### External backends (not in this repo)

Several pages call third-party-hosted Django-style APIs directly from the client:

- `https://conventus.pythonanywhere.com/api` — contact form (`pages/ContactForm.js`), delegate/OC registration (`pages/DelegateRegis.js`, `pages/OCregis.js`), admin contact panel (`pages/admin/contact.js`).
- `https://conventus-interview-api.onrender.com/api` — interview flow (`pages/interview.js`, `pages/admin/interviews/`).
- `pages/admin/questions/ask/questions.js` still points at `http://localhost:8000` (a local dev backend).

These backends' contracts (trailing-slash endpoints, field names) cannot be changed from this repo.

### Environment variables

`.env.example` documents `OPENROUTER_API_KEY` (chatbot), `REGISTRATION_WEBHOOK_URL` and `REGISTRATION_SECRET` (registration flow), and `CMUN3_WEBHOOK_URL` / `CMUN3_WEBHOOK_SECRET` / `CMUN3_MATRIX_SHEET_ID` (CMUN 3.0 form and matrix page; the form also needs `REGISTRATION_SECRET` and `BREVO_API_KEY` for its email codes). The admin auth routes additionally need `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `JWT_SECRET`, which are not in `.env.example`. An earlier key was committed to git history; never commit `.env*` values.
