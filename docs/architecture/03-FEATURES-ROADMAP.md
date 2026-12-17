# Features Roadmap

This is the single source of truth for what exists, what's next, and what's a future
differentiator. Update the status column as work lands — don't let this drift from
reality.

> **App version:** `0.1.0` · **Design system:** Nocturne · **Updated:** December 17, 2026
> The app is built through Phase 7. All items below marked `[x]` are implemented in the current codebase.

## Phase 0 — Planning & design

- [x] Full database schema (`prisma/contract.prisma`)
- [x] Wireframes: public profile, send-message form, inbox
- [x] Stack finalized, environments provisioned (Neon PostgreSQL, Redis, Neon Auth)

## Phase 1 — Project scaffolding

- [x] Next.js 16 App Router project and base layout (Cairo + Geist fonts)
- [x] Prisma 8 contract, emitted artifacts, and migration snapshots
- [x] RTL/LTR locale infrastructure (Arabic primary, English secondary)

## Phase 2 — Core MVP

- [x] Auth: register/login with Neon Auth (email/password & Google OAuth)
- [x] `/complete-profile` username completion for new OAuth users; debounced availability check; reserved usernames
- [x] Public profile page (SSR) with shareable link and dynamic OpenGraph image
- [x] Send-message form with suggestion prompts, quick emojis, and 1000-char limit
- [x] Basic inbox: list, filter, and delete; self-messaging prevention

## Phase 3 — Abuse protection

- [x] Fingerprint generation (IP + request headers + daily salt, HMAC-hashed, no raw IP stored)
- [x] Redis sliding-window rate limiting (5 messages/hour per fingerprint + recipient, timeout + memory fallback)
- [x] Synchronous NFKC-normalized keyword filter (system `BLOCKED_KEYWORDS` + recipient word filters)
- [x] Block sender by fingerprint and unblock from settings
- [x] Upload validation: MIME allowlist + magic-byte signatures

## Phase 4 — Moderation & notifications

- [x] BullMQ moderation queue + standalone worker process (`pnpm worker`, concurrency 5)
- [x] Inline moderation on send + idempotent queue processing
- [x] AI toxicity classification (Perspective API, Gemini fallback, clean approval when unconfigured)
- [x] Web Push notifications via service worker (`public/sw.js` + VAPID), subscription pruning, test notification
- [x] Optional email notification on new approved messages (Resend, opt-in)
- [x] "Reported" view in inbox + dismiss report / restore / approve flagged actions
- [x] Auto push permission prompt on first visit

## Phase 5 — Social layer & engagement

- [x] Reply to a message (private or public), edit/delete reply
- [x] Reply media attachments: audio/video/image up to 15 MB (magic-byte validated, old media cleaned up)
- [x] Public replies shown on the profile page (30 most recent, pinned first)
- [x] One-click share: copy link, native share, WhatsApp / X / Telegram fallbacks
- [x] Suggested-question prompts and profile prompt banners ("اسألني عن...") with `?prompt=` deep links
- [x] Interactive emoji reactions (❤️, 🔥, 😂, 👏, 😮): Redis `HINCRBY`, 25/min rate limit, memory fallback, localStorage memory
- [x] Custom Profile Prompts manager (set/clear/copy link)
- [x] Dynamic OpenGraph preview image
- [x] Sent Messages Outbox: signed-in senders see sent items, delete for me only (`senderDeleted`) or for everyone (hard delete)

## Phase 6 — Analytics, privacy & safe sender clues

- [x] Visitor counters: one `ProfileVisit` per fingerprint/day, 30-day analytics
- [x] Unique senders, reply/response rate, conversion rate, 14-day trend, peak UTC visit hour, time-of-day breakdown
- [x] Trust score helper for anonymous senders from fingerprint history; unusual trust badges (`>=70` / `<=35`) shown in UI
- [x] Privacy settings: `acceptMessages`, `emailNotifications`, push toggles, followers-only guard field
- [x] Safe Sender Clues: coarse device, browser, time bucket, country, recurrence; cached in Redis 30 days
- [x] Social Story Mode: 1080×1920 canvas cards for messages/profiles and analytics insights (Cosmic Violet, Warm Sunset, Calm Emerald)
- [x] Profile themes (5): Nocturne Violet (`default`), Midnight Emerald (`midnight`), Warm Sunset (`sunset`), Cyberpunk Neon (`cyberpunk`), Clean Minimal (`minimal`)
- [x] Message pinning, public/hide toggle, starring, copying, reporting, blocking

## Phase 7 — Platform maturity & differentiators

- [x] Neon Auth migration with Google profile avatar sync; avatar upload (≤5 MB), remove, restore Google avatar
- [x] Username change once per 30 days with cooldown messaging
- [x] Progressive Web App: localized manifest, 192/512 icons, shortcuts (Inbox, Settings), service worker, install prompt (Chromium + iOS instructions)
- [x] Decoupled Redis architecture: dedicated BullMQ queue connection vs. resilient application client with offline queueing
- [x] Reply media storage foundation (audio/video/image on S3-compatible storage)
- [x] Full bilingual UI (Arabic RTL primary, English LTR secondary)
- [x] Nocturne design system: tokens, component primitives (`components/ui/`), motion primitives (`components/motion/`), redesigned landing page
- [x] Inbox search with Arabic normalization, six sort orders, URL-synced state
- [x] Vitest + React Testing Library unit/component suite (80% coverage thresholds) with fake Prisma/Redis and optional PostgreSQL integration tests
- [x] Security headers (`next.config.ts`), server action body limit 16 MB, robots/sitemap
- [ ] Direct audio voice-note recordings for anonymous senders
- [ ] Inbox archive export (JSON / PDF)

## Planned / Requested (tracked in `tasks.md`)

- [ ] Follow system between users
- [ ] Dedicated in-app notifications page
- [ ] Expanded in-app search beyond inbox
- [ ] Further settings page enhancements
- [ ] Support/help information page
- [ ] Users' last-seen and online state (public profile currently shows a static presence-style indicator)
- [ ] Admin dashboard

## Guide for adding a new feature idea

When a new feature request comes in (from the user or as an AI suggestion), evaluate
it against these questions before scoping it:

1. **Does it touch the anonymity guarantee?** Anything that could let a recipient or
   a third party de-anonymize a sender needs explicit, careful design — don't bolt it
   on casually. Sender clues must remain coarse and non-identifying.
2. **Does it need a schema change?** If yes, it belongs in this file as its own
   checklist item with the migration named, and `02-ARCHITECTURE.md` updated if it
   changes the folder structure.
3. **Does it need real-time behavior?** Most of this app is fine as request/response
   SSR + Server Actions. Only add WebSockets/streaming if a feature genuinely
   requires live updates — don't introduce that complexity speculatively.
4. **Which phase does it belong to?** Add it under the right phase above rather than
   inventing a new "misc" section — keeps the roadmap scannable.
5. **Does it require new copy?** Every new string must be added to both `ar.json` and `en.json`, and UI must be designed RTL-first (see `docs/design/ARABIC_RTL_RULES.md`).
