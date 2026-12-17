# Oul (قول) — Anonymous Messaging Platform

A modern, production-grade anonymous messaging platform built with **Next.js 16.3.4 (App Router)**, **React 19.2.8**, **Neon Auth**, **Prisma 8 (PostgreSQL)**, **Redis / BullMQ**, **S3-compatible object storage**, and **Web Push / PWA**.

Users register, claim a public profile link (`/<username>`), and receive anonymous messages. Recipient privacy, safe sender clues, abuse mitigation, bilingual RTL/LTR UX, and viral social sharing are built directly into the core architecture.

> **App version:** `0.1.0` (`package.json`) · **Design system:** Nocturne · **Docs updated:** December 17, 2026
>
> **Latest release highlights:** Nocturne UI redesign + shared component library + motion primitives · Inbox search, sorting, and public/sent tabs · Reply media attachments (audio/video/image) · Profile pinning and public visibility toggles · Username change cooldown + avatar upload/restore flows · Push subscription controls and test notifications · Comprehensive Vitest + React Testing Library suite.

---

## 🆕 Recent Updates

### Nocturne design system & component library
- Rebuilt the visual language around a dark-first **"Ink canvas · violet signal · ember warmth"** palette with a daylight mode and five profile-owner themes.
- Added shared UI primitives in `components/ui/`: `Button`, `Card` (with header/content/footer/eyebrow), `Badge`, `Input`, `Textarea`, `Select`, `Label`, `EmptyState`, `PageHeader`, `BrandMark`, `ConfirmDialog`, `Toast/toast()`, and `LocaleSwitcher`.
- Added motion primitives in `components/motion/`: `Reveal`, `Tilt`, `Magnetic`, `CursorGlow`, `Marquee`, `Counter`, and `ScrollProgress`. All respect `prefers-reduced-motion` and degrade gracefully without JavaScript.
- Rebuilt the landing page with an interactive typed-message `MessageStage` demo, feature grid, process timeline, story-card showcase, prompt marquee, and responsive navigation.

### Inbox, search & replies
- Six inbox views: **All**, **Sent**, **Starred**, **Public**, **Replied**, and **Reported**.
- Client-side **search** with Arabic normalization (tashkeel removal, alef/taa marbuta/yaa normalization) and match highlighting.
- Sorting by **newest, oldest, highest trust, lowest trust, longest, shortest**; URL state persists `?q=`, `?sort=`, and `?tab=`.
- Pinned messages stay at the top of the default view; trust badges only surface unusual trust scores (`>= 70` or `<= 35`).
- Replies support plain text plus **audio, video, or image attachments** up to 15 MB, validated by MIME type and magic-byte signatures before upload to S3-compatible storage.
- **Sent messages outbox**: authenticated senders can review messages they sent, delete for themselves only, or hard-delete for everyone (cascading reports).

### Settings & profile management
- Tabbed settings: **Profile**, **Username**, **Word Filters**, **Privacy**, and **Blocked Senders**.
- **Username changes** limited to once every 30 days, with debounced availability checks and reserved-username protection.
- **Avatar pipeline**: upload JPG/PNG/WebP/GIF up to 5 MB (signature-validated), remove, or restore the original Google account picture.
- **Privacy controls**: accept messages toggle, email notification toggle, **Web Push** enable/disable, send-test-notification, and PWA install prompt with iOS instructions.
- **Profile themes**: Nocturne Violet (default), Midnight Emerald, Warm Sunset, Cyberpunk Neon, Clean Minimal.
- **Custom profile prompts** ("اسألني عن..."): activate, clear, copy a direct `?prompt=` link, and auto-attach the prompt context to submissions.
- Public profile owner view explicitly blocks self-messaging and points to inbox/settings.

### PWA, push & landing experience
- Localized PWA manifest (`app/manifest.ts`): standalone display, 192/512 maskable icons, Inbox and Settings shortcuts, theme/background `#08070d`.
- Service worker (`public/sw.js`) handles push payloads, notification clicks, and `skipWaiting`/`clients.claim`.
- Install prompt supports Chromium `beforeinstallprompt` and tailored iOS instructions; an auto push prompt asks for notification permission once when it is still `default`.
- Landing page rebuilt around a live typed-message `MessageStage` demo, feature bento grid, editorial process timeline, prompt marquee, story-card showcase, and a minimal typographic footer.

### Reliability, security & testing
- Synchronous moderation runs immediately on send, with BullMQ enqueueing as an async worker path; Perspective API and Gemini API classification with graceful no-op fallback.
- Added Unicode-aware keyword filtering, reaction rate limiting (25/min per fingerprint/message), and upload magic-byte validation.
- Added a full Vitest + React Testing Library unit/component suite with an in-memory fake Prisma 8 DB and fake Redis, plus optional PostgreSQL integration tests.

---

## ✨ Features & Capabilities

### 🔒 Privacy & Anonymity Guarantee

- **No Sender Accounts**: Completely anonymous submission with no sign-up or cookies required for visitors.
- **HMAC Daily-Salted Fingerprinting**: Sender abuse protection and visit deduplication derive from daily rotating HMAC hashes of client headers and IP addresses. Raw IP addresses are **never** persisted to database or logs.
- **Recipient Ownership Security**: Every recipient-side mutation (viewing clues, replying, deleting, starring, publishing, reporting, pinning, blocking) strictly enforces `message.recipientId === session.user.id`. Sender-side outbox deletion verifies `message.senderId === session.user.id`.
- **Self-Message Prevention**: Authenticated users cannot send anonymous messages to their own profile.

### 🕵️ Safe Sender Clues (تلميحات المرسل)

- **Privacy-Preserving Sender Hints**: Recipients can optionally reveal safe hints about anonymous senders without compromising identity:
  - Device category (iPhone, iPad, Android, Mac, Windows, Linux).
  - Browser engine (Chrome, Safari, Firefox, Edge).
  - Approximate sending time of day (late night, early morning, noon, evening, before bed).
  - Approximate country/region from edge headers (`cf-ipcountry`, `x-vercel-ip-country`, `x-country-code`).
  - Recurring visitor indicator and message count from the same sender fingerprint.
- **Resilient Redis Caching**: Clues are captured at submission and cached with a 30-day TTL (`message:clues:<id>`), falling back to database history heuristics.

### ❤️ Interactive Emoji Reactions

- Visitors and recipients react with ❤️, 🔥, 😂, 👏, 😮.
- Optimistic client-side counters; per-message reaction memory in `localStorage`.
- Stored as Redis hashes (`reactions:<messageId>`) with atomic `HINCRBY` and pipeline batch fetching.
- Rate-limited to 25 reactions per minute per fingerprint/message; in-memory fallback when Redis is unavailable.

### 📌 Custom Profile Prompts ("اسألني عن...")

- Pin a featured question/topic banner on the public profile.
- Profile visitors can answer directly from the banner; submissions are stored with the question context.
- Direct prompt links via `/[username]?prompt=...`; recipients can copy a prompt-specific link from settings.

### 🎨 Profile Themes & Public Profile

- Five curated themes: **Nocturne Violet** (default), **Midnight Emerald**, **Warm Sunset**, **Cyberpunk Neon**, and **Clean Minimal**.
- Theme configuration is stored in `privacySettings.theme` and applied through `data-theme` tokens across the public profile and themed components.
- Public profile includes avatar, handle, bio, member-since metadata, online-style presence indicator, share bar, public replies (with reactions and pinned item first), custom prompt banner, and the anonymous composer.
- Profile metadata and dynamic OpenGraph image route (`/[username]/opengraph-image`) produce rich social previews.

### 📬 Inbox, Search & Sent Outbox

- **Tabs**: All, Sent, Starred, Public on Profile, Replied, Reported.
- **Search**: Arabic-aware normalization + match highlighting; empty-state and result-count feedback.
- **Sorting**: Newest, oldest, trust score (high/low), message length (long/short).
- **Message actions**: copy text, star/unstar, pin/unpin profile, show/hide on profile, reply (public or private), edit/delete reply, attach/remove media, report, dismiss report/restore, approve flagged, block sender fingerprint, delete.
- **Overflow menu**: viewport- and safe-area-aware menu that opens upward/downward around sticky headers and mobile navigation.
- **Soft delete for recipients**: preserves rows for the sender's outbox; sender can hard-delete for everyone.

### 📊 Analytics, Story Cards & Social Sharing

- **Analytics dashboard**: 30-day profile visitors, unique senders, total messages, reply/response rate, visitor→sender conversion, 14-day visit trend, time-of-day breakdown, peak visit hour (UTC), and story export.
- **Instagram / Snapchat Story Mode**: 9:16 (1080×1920) canvas-generated stat cards with download/copy flow.
- **Message & Profile Story Cards**: Canvas-generated 1080×1920 story cards in three visual themes (Cosmic Violet, Warm Sunset, Calm Emerald), with fullscreen preview, share, and download.
- **Share bar**: Web Share API with WhatsApp, X (Twitter), Telegram, copy-link, and native-share fallbacks.
- **PWA**: installable manifest, 192/512 maskable icons, app shortcuts (Inbox, Settings), service worker, and standalone display mode.

### 🔔 Notifications

- **Web Push** via VAPID and the service worker (`public/sw.js`); subscriptions stored per user in `privacySettings.pushSubscriptions`.
- **Email notifications** via Resend when enabled and `RESEND_API_KEY` is configured.
- **Auto push prompt** on first visit when notification permission is still `default`; manual toggle + test notification in settings.
- Expired push endpoints (404/410) are pruned automatically.

### 🛡️ Multi-Tier Abuse Protection

- **Sliding-Window Rate Limiting**: Redis-backed limits per fingerprint and recipient (default: 5 messages per hour), with a 2-second fail-fast timeout and in-memory fallback.
- **Synchronous Keyword Filtering**: NFKC-normalized blocklist matching against `BLOCKED_KEYWORDS` and per-user word filters.
- **Fingerprint Blocklist**: Recipients can block malicious sender fingerprints with one click and unblock them from settings.
- **Moderation Pipeline**: Keyword filtering runs inline; toxicity classification runs inline on send **and** is enqueued on a BullMQ queue drained by `pnpm worker` (idempotent, so either path can finish first), with automatic approval/flagging and push/email notification on approval.
- **Upload Validation**: MIME allowlist + magic-byte signature verification for avatars and reply media.

---

## 🎨 Design System — Nocturne

Nocturne is an intimate, cinematic identity for anonymous conversation: **ink canvas, violet signal, ember warmth, editorial typography, purposeful motion**. It is dark-first with a faithful daylight mode (`prefers-color-scheme: light`) and five profile-owner themes applied through `data-theme` on the public profile. See [`docs/design/DESIGN_SYSTEM.md`](docs/design/DESIGN_SYSTEM.md) for the full token reference.

| Token group | Core values |
|---|---|
| Canvas | `--background: #08070d`, `--card: #100d18`, `--elevated: #181322`, `--muted: #1a1624` |
| Text | `--foreground: #f5f2ff`, `--muted-foreground: #9c95b0`, `--subtle-foreground: #6f6884` |
| Signal violet (primary) | `primary-600: #7c3aed`, `primary-500: #8b5cf6`, `primary-400: #a77dff`, `primary-300: #bf9dff` |
| Ember warmth (accent) | `accent-400: #f8b83c`, `accent-300: #fdca5c`, `accent-500: #ee9d1d` |
| Semantic | success `#2dd4a7`, warning `#f5a524`, error/destructive `#fb5a5a`, info `#60a5fa` |
| Typography | Cairo (Arabic-first) + Geist Sans (Latin) + Geist Mono (mono) |
| Radii | controls `rounded-xl` (token `0.875rem`), cards `rounded-2xl` (1.25rem), signature panels `rounded-3xl` (1.75rem) / `.oul-panel` (1.5rem) |
| Profile themes | `default` Nocturne Violet · `midnight` Midnight Emerald · `sunset` Warm Sunset · `cyberpunk` Cyberpunk Neon · `minimal` Clean Minimal |
| Elevation | `shadow-oul-sm`, `shadow-oul`, `shadow-oul-lg` (soft inner light + deep ambient shadow) |

**Signature utilities:** `.oul-panel` (gradient rim + deep shadow), `.oul-glass`, `.oul-hairline`, `.oul-grid`, `.oul-noise`, `.oul-aurora`, `.oul-gradient-text`, `.oul-quote`, `.oul-message-text`, `.sheen`, `.link-draw`, `.reveal`, `.tilt`, `.magnetic`, `.live-dot`, `.marquee`, `.float-slow`, `.shimmer`.

**Motion & accessibility:** IntersectionObserver reveals with reduced-motion and no-JS fallbacks; pointer-driven tilt/magnetic/cursor glow disabled on touch and reduced motion; visible focus rings; logical RTL properties; 44px minimum touch targets on primary mobile controls; toast announcements and ARIA dialog roles.

---

## 🛠️ Tech Stack

| Layer | Technology (version) |
|---|---|
| **Framework** | Next.js `16.3.4` (App Router, Turbopack, Server Actions) |
| **UI runtime** | React `19.2.8`, React DOM `19.2.8` |
| **Language** | TypeScript 5 |
| **Authentication** | Neon Auth (`@neondatabase/auth` `0.5.0-beta`) + Prisma session sync |
| **Database** | PostgreSQL (Neon Serverless Postgres) |
| **ORM** | Prisma 8 (`prisma` `8.0.0-rc.15`, `@prisma/orm-postgres` `8.0.0-rc.11`, contract-based workflow; queries via `db.orm.public.*` from `@/prisma/db` — `@prisma/client` remains installed for compatibility only) |
| **Caching & rate limiting** | Redis / Upstash Redis (`ioredis` `6.0.0`) with offline queueing + in-memory fallback |
| **Background queue** | BullMQ (`6.3.8`) + standalone worker (`tsx`) |
| **Object storage** | S3-compatible storage (`@aws-sdk/client-s3` `3.1136.0`; Neon Object Storage / R2 / AWS S3) |
| **Push & email** | `web-push` `3.6.7` (VAPID) + Resend `6.28.1` |
| **Styling & motion** | Tailwind CSS 4, custom Nocturne CSS utilities/keyframes, inline SVG icon set |
| **i18n** | Arabic (RTL, default) + English (LTR), cookie-based locale, JSON dictionaries |
| **Testing** | Vitest `5.1.2`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, jsdom `31.3.0` |
| **Linting** | ESLint 9 + `eslint-config-next` `16.3.4` |

---

## 🚀 Getting Started

### 1. Environment Configuration

Create a `.env` file in the project root:

```env
# App URL (used for absolute profile links, OAuth callbacks, and emails)
AUTH_URL="http://localhost:3000"

# Database (Neon PostgreSQL)
DATABASE_URL="postgres://user:password@endpoint.neon.tech/neondb?sslmode=require"

# Neon Auth
NEON_AUTH_BASE_URL="https://auth.neon.tech"
NEON_AUTH_COOKIE_SECRET="your-32-character-secret"

# Redis (Upstash Redis or standard Redis) — required for worker and distributed limits
REDIS_URL="rediss://default:token@your-redis-host.upstash.io:6379"

# Anti-abuse & fingerprinting
FINGERPRINT_SECRET="long-random-secret-for-daily-hmac-fingerprinting"
BLOCKED_KEYWORDS="prohibited_word1,prohibited_word2"

# Object storage (S3-compatible) for avatars and reply media
S3_BUCKET="assets"
S3_ENDPOINT="https://your-s3-endpoint"
S3_PUBLIC_BASE_URL="https://your-public-cdn-endpoint/assets"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"
# Alternative endpoint variables supported by lib/s3-client.ts:
# AWS_ENDPOINT_URL_S3="..."

# Transactional email (optional — Resend)
RESEND_API_KEY=""
EMAIL_FROM="Oul <notifications@your-domain.com>"

# Web Push notifications (VAPID)
NEXT_PUBLIC_VAPID_PUBLIC_KEY="your-vapid-public-key"
VAPID_PRIVATE_KEY="your-vapid-private-key"
VAPID_SUBJECT="mailto:support@example.com"

# Moderation & AI (optional — falls back to clean approval)
PERSPECTIVE_API_KEY=""
GEMINI_API_KEY=""

# Integration tests only (never used by the app at runtime)
TEST_DATABASE_URL="postgresql://postgres:password@localhost:5432/oul_test_db?schema=public"
```

> `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, and `FINGERPRINT_SECRET` are required. `FINGERPRINT_SECRET` gates rate limiting and visit deduplication (no fingerprint is produced without it). Redis, S3, VAPID, Resend, and AI keys are optional: missing Redis falls back to in-memory limits, missing storage surfaces a user-facing "storage unavailable" error for uploads, and missing push/email/AI keys disable those features instead of crashing.

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Database Contract & Schema

```bash
# Emit Prisma 8 contract artifacts (contract.json / contract.d.ts)
pnpm exec prisma contract emit

# Create tables on a fresh database, or sync the contract with an existing one
pnpm exec prisma db init
# pnpm exec prisma db update
```

### 4. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Dashboard routes (`/inbox`, `/analytics`, `/settings`, `/complete-profile`) are protected by `proxy.ts` and redirect unauthenticated visitors to `/login`.

### 5. Run Moderation Worker (Separate Process)

```bash
pnpm worker
```

> The send action also processes moderation inline for immediate feedback; the worker drains the BullMQ `moderation-queue` asynchronously for retries and scale-out. `REDIS_URL` is required to start the worker.

### Available Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | Start Next.js dev server |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint` | Run ESLint |
| `pnpm contract:emit` | Re-emit Prisma 8 contract artifacts |
| `pnpm worker` | Start the BullMQ moderation worker |
| `pnpm test` | Run Vitest unit/component suite (integration auto-skips without DB) |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm test:coverage` | Coverage run with 80% thresholds |
| `pnpm test:integration` | PostgreSQL integration suite |
| `pnpm postinstall` | Runs `prisma skills sync` after install (non-fatal) |

---

## 🧪 Testing

The project uses **Vitest**, **React Testing Library**, and **jest-dom** with jsdom. No E2E browser runner is required.

```bash
# Full unit/component suite (integration tests skip automatically)
pnpm test

# Watch mode
pnpm test:watch

# Coverage with enforced 80% minimum thresholds (statements, branches, functions, lines)
pnpm test:coverage

# Real PostgreSQL integration suite (requires a disposable database)
TEST_DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/oul_test_db?schema=public" pnpm test:integration
```

### Test layout

- `tests/unit/` — server actions, library helpers, route metadata, i18n dictionaries, UI primitives, motion components, inbox/search, message cards, sent cards, settings, push, and story modals.
- `tests/helpers/` — in-memory fake Prisma 8 DB, fake Redis, fixtures, and real dictionary loaders used by unit tests.
- `tests/integration/` — optional PostgreSQL tests gated on `TEST_DATABASE_URL`. The suite applies the current Prisma 8 contract with `prisma db update --no-interactive` before running and covers constraints, cascades, ordering, and the `sendMessage` happy path.
- `tests/stubs/empty.ts` — aliases the `server-only` / `client-only` virtual modules so server code can be imported in jsdom.

Coverage (Vitest v8 provider) is measured over `lib/`, `actions/`, `components/`, `i18n/`, `auth.ts`, and the `app/` metadata routes, with enforced 80% thresholds for statements, branches, functions, and lines.

When `TEST_DATABASE_URL` is not set, the integration suite is reported as skipped so the default `pnpm test` run stays self-contained.

---

## 📁 Project Structure

```text
oul/
├── actions/                     # Next.js Server Actions ("use server")
│   ├── messages.ts              # Send, reply, delete (soft/hard), report, block, media, clues, sent outbox
│   ├── moderation.ts            # Dismiss report / approve flagged message actions
│   ├── push-notifications.ts    # Save/remove/toggle subscriptions, send test push
│   ├── reactions.ts             # Emoji reaction mutations + batch queries (Redis/memory fallback)
│   ├── settings.ts              # Bio, username cooldown, avatar pipeline, privacy, filters, theme, prompt, pin
│   └── users.ts                 # Neon Auth register/login/Google/sign-out, username completion/availability
├── app/
│   ├── (auth)/                  # login, register, complete-profile
│   ├── (dashboard)/             # inbox, analytics, settings + dashboard layout
│   ├── (public)/[username]/     # SSR public profile, metadata, dynamic OpenGraph image
│   ├── api/auth/[...path]/      # Neon Auth catch-all route handler
│   ├── manifest.ts              # Localized PWA manifest (icons + shortcuts)
│   ├── globals.css              # Nocturne design tokens, utilities, themes, keyframes
│   └── layout.tsx, page.tsx     # Root layout + landing page
├── components/
│   ├── ui/                      # Button, Card*, Badge, Field primitives, EmptyState, PageHeader,
│   │                            # BrandMark, ConfirmDialog, Toast/toast, LocaleSwitcher
│   ├── motion/                  # Reveal, Tilt, Magnetic, CursorGlow, Marquee, Counter, ScrollProgress
│   ├── landing/message-stage.tsx# Interactive typed-message landing hero demo
│   ├── inbox-client.tsx         # Tabs, search, sort, URL sync, optimistic updates
│   ├── message-card.tsx         # Message actions, reply composer, media, report/clues/story modals
│   ├── sent-message-card.tsx    # Sent outbox card with delete-for-me / delete-for-everyone
│   ├── settings-client.tsx      # Tabbed settings dashboard
│   ├── emoji-reactions.tsx      # Reaction bar with optimistic counters
│   ├── sender-clues-modal.tsx   # Safe sender hints reveal dialog
│   ├── story-card-modal.tsx     # 1080×1920 message/profile story card generator
│   ├── insights-story-modal.tsx # Analytics story generator
│   ├── custom-prompt-*.tsx      # Pinned question banner + settings manager
│   ├── theme-picker.tsx         # Profile theme selector
│   ├── push-notification-toggle.tsx / auto-push-prompt.tsx / install-prompt.tsx / sw-register.tsx
│   └── dashboard-header.tsx     # Sticky top nav + mobile bottom dock
├── i18n/
│   ├── config.ts                # Locales ("ar" default RTL, "en" LTR), names, directions
│   ├── get-dictionary.ts        # Dictionary loader
│   └── dictionaries/ar.json, en.json
├── lib/
│   ├── redis.ts                 # Resilient Redis client for caching, clues, reactions
│   ├── queue.ts                 # BullMQ queue + isolated Redis connection
│   ├── moderation.ts            # Perspective/Gemini classification + approval/notification flow
│   ├── clues.ts                 # Safe sender heuristic capture/retrieval
│   ├── fingerprint.ts           # Daily-salted HMAC fingerprint
│   ├── rate-limit.ts            # Sliding-window limiter with timeout + memory fallback
│   ├── keyword-filter.ts        # NFKC-normalized system + recipient keyword filter
│   ├── trust-score.ts           # 0–100 sender trust signal from recipient history
│   ├── analytics.ts             # Unique daily profile visit recording
│   ├── upload-validation.ts     # MIME + magic-byte upload validation
│   ├── s3-client.ts             # Public asset upload/delete (S3-compatible)
│   ├── web-push.ts              # VAPID push delivery + expired subscription pruning
│   ├── email.ts                 # Resend new-message notification
│   ├── auth/, auth-helpers.ts, get-user.ts, get-locale.ts
│   └── constants.ts             # Reserved usernames, username regex, allowed reactions
├── migrations/                  # Prisma 8 migration snapshots/history
├── prisma/
│   ├── contract.prisma          # Prisma 8 schema contract (users, messages, visits, blocks, filters, reports, auth tables)
│   └── db.ts                    # Prisma 8 client entrypoint
├── public/
│   ├── sw.js                    # Service worker (push notifications + PWA)
│   └── web-app-manifest-*.png   # PWA icons
├── tests/                       # Vitest unit/component/integration suites + helpers
├── worker/
│   └── moderation-worker.ts     # Standalone BullMQ processor (concurrency 5, graceful shutdown)
├── auth.ts                      # Neon Auth session → users table sync + Google avatar sync
├── proxy.ts                     # Next 16 route protection (inbox, settings, analytics, complete-profile)
└── prisma.config.ts, next.config.ts, vitest.config.ts, eslint.config.mjs
```

---

## 🔒 Security Invariants

1. **Strict Session Ownership**: Every message mutation verifies ownership before writing (`recipientId === session.user.id` for recipient actions; `senderId === session.user.id` for sent-message deletion). Report dismissal also verifies ownership through the report's message.
2. **Zero Plaintext IP Storage**: IPs are combined with the daily secret and request headers, then HMAC-hashed before storage or rate-limiting. Raw IPs are never persisted or logged.
3. **Safe Clues Only**: Clues are coarse categories (device, browser, time-of-day bucket, country) — never full user agents, exact timestamps, or IPs.
4. **Input & Upload Validation**: Username `^[a-zA-Z0-9_]{3,20}$` with reserved-name blocking; bio ≤ 300 chars; messages ≤ 1000 chars; avatar ≤ 5 MB (JPG/PNG/WebP/GIF); reply media ≤ 15 MB (audio/video/image) validated by MIME **and** magic-byte signatures.
5. **Decoupled Queue & Cache**: Application caching uses `lib/redis.ts` (`enableOfflineQueue: true`, retries, timeouts), while BullMQ uses isolated connections in `lib/queue.ts`.
6. **Graceful Degradation**: Moderation, Redis, push, email, and storage failures degrade safely (memory fallbacks or explicit user-facing errors) without leaking internals.

---

## 🗺️ Roadmap / Planned Work

Tracked in `tasks.md` and `docs/architecture/03-FEATURES-ROADMAP.md`:

- Follow system between users.
- Dedicated in-app notifications page.
- Expanded in-app search beyond the inbox (inbox search is implemented).
- Further settings page enhancements.
- Support/help information page.
- Users' last-seen and online state (the public profile currently shows a static presence-style indicator).
- Admin dashboard.

---

## 📚 Documentation

| Document | Purpose |
|---|---|
| [`docs/design/README.md`](docs/design/README.md) | Design docs index and brand philosophy |
| [`docs/design/DESIGN_SYSTEM.md`](docs/design/DESIGN_SYSTEM.md) | Nocturne tokens, themes, typography, components, motion |
| [`docs/design/COMPONENT_RULES.md`](docs/design/COMPONENT_RULES.md) | Component library usage and composition rules |
| [`docs/design/ANTI_AI_UI_RULES.md`](docs/design/ANTI_AI_UI_RULES.md) | Checklist to keep UI distinctive and intentional |
| [`docs/design/UI_AUDIT.md`](docs/design/UI_AUDIT.md) | Post-redesign audit status and remaining polish |
| [`docs/design/UX_RULES.md`](docs/design/UX_RULES.md) | Interaction and information hierarchy rules |
| [`docs/design/ARABIC_RTL_RULES.md`](docs/design/ARABIC_RTL_RULES.md) | Arabic typography, RTL logical properties, bilingual behavior |
| [`docs/design/COPY_RULES.md`](docs/design/COPY_RULES.md) | Voice, microcopy, and dictionary conventions |
| [`docs/architecture/01-PROJECT-OVERVIEW.md`](docs/architecture/01-PROJECT-OVERVIEW.md) | Product overview and journeys |
| [`docs/architecture/02-ARCHITECTURE.md`](docs/architecture/02-ARCHITECTURE.md) | Stack, folder structure, data flows |
| [`docs/architecture/03-FEATURES-ROADMAP.md`](docs/architecture/03-FEATURES-ROADMAP.md) | Completed phases and planned work |
| [`docs/architecture/04-AI-AGENT-GUIDE.md`](docs/architecture/04-AI-AGENT-GUIDE.md) | Conventions and hard rules for contributors |
| [`docs/architecture/00-AI-BUILD-PROMPT.md`](docs/architecture/00-AI-BUILD-PROMPT.md) | Ready-to-use prompt for AI coding agents extending the project |
| [`docs/AGENTS.md`](docs/AGENTS.md) | Mandatory UI/design and engineering rules for AI agents |
| [`docs/prisma-8.md`](docs/prisma-8.md) | Prisma 8 contract workflow reference |
