# Oul (قول) — Anonymous Messaging Platform

A modern, production-grade anonymous messaging platform built with **Next.js 16 (App Router)**, **Neon Auth**, **Prisma 8 (PostgreSQL)**, **Upstash Redis**, **BullMQ**, and **Web Push / PWA**.

Users register, receive a customizable public profile link (`/<username>`), and receive anonymous messages. Recipient privacy, safe sender hints, abuse mitigation, and viral social sharing are built directly into the core architecture.

---

## ✨ Features & Capabilities

### 🔒 Privacy & Anonymity Guarantee

- **No Sender Accounts**: Completely anonymous submission with no sign-up or cookies required for visitors.
- **HMAC Daily-Salted Fingerprinting**: Sender abuse protection is derived from daily rotating HMAC hashes of client headers and IP addresses. Raw IP addresses are **never** persisted to database or logs.
- **Recipient Ownership Security**: Every mutation (viewing, deleting, starring, reporting, reacting) strictly enforces session ownership checks against the recipient ID.

### 🕵️ Safe Sender Clues (تلميحات المرسل)

- **Privacy-Preserving Sender Hints**: Recipient can optionally view safe hints about anonymous senders without compromising user identity:
  - Device category (iPhone 📱, Android 📱, Mac 💻, Windows 🖥️, Linux 🐧).
  - Browser engine (Chrome, Safari, Firefox, Edge).
  - General sending time of day (Early morning ☀️, Afternoon 🌤️, Evening 🌆, Late night 🌙).
  - Origin country / region (from edge headers like Cloudflare / Vercel `x-country-code`).
  - Recurring visitor indicator & message count from the same sender fingerprint.
- **Resilient Redis Caching**: Clues are captured at submission and cached in Redis with a 30-day TTL (`message:clues:<id>`), falling back gracefully to database heuristics.

### ❤️ Interactive Emoji Reactions

- Visitors and recipients can react to messages using curated emojis (❤️, 😂, 😮, 😢, 🔥, 👍).
- Real-time animated counters with optimistic client-side updates.
- Stored as Redis hashes (`reactions:<messageId>`) with atomic increments and pipeline batch fetching.
- Automatic in-memory fallback if Redis is temporarily unreachable.

### 📌 Custom Profile Prompts ("اسألني عن...")

- Users can pin custom featured questions or prompt topics to their public profile (e.g., _"What is your favorite memory with me?"_ or _"Give me honest feedback"_).
- Profile visitors can answer directly from the banner, automatically attaching the question context to their anonymous submission.

### 🎨 Profile Themes & Customization

- Multiple curated visual themes (Classic, Sunset, Midnight, Emerald, Rose, Minimalist).
- Theme configuration saved directly to user profile settings and applied dynamically to the public profile and card interfaces.

### 📊 Social Insights Story & Dynamic OG Cards

- **Instagram / Snapchat Story Mode**: Full-screen interactive story modal generating shareable visual stat slides (total messages, peak interaction times, top reactions, visitor count).
- **Dynamic OpenGraph Cards**: Automated social preview images generated dynamically at `/[username]/opengraph-image` for rich cards when sharing links on WhatsApp, X (Twitter), Instagram, and Telegram.

### 🔔 PWA & Web Push Notifications

- **Progressive Web App (PWA)**: Web App Manifest, responsive mobile-first UI, service worker (`public/sw.js`), and installable to Android / iOS home screens.
- **Instant Web Push**: Native browser notifications delivered to recipient devices immediately upon message approval.

### 🛡️ Multi-Tier Abuse Protection

- **Sliding-Window Rate Limiting**: Redis-backed limits per sender fingerprint and recipient (default: 5 messages per hour).
- **Synchronous Keyword Filtering**: Real-time blocking of prohibited phrases and custom user-defined blocked keywords.
- **Fingerprint Blocklist**: Recipients can block malicious sender fingerprints with a single click.
- **Async Moderation Queue**: Messages pass through a BullMQ background queue with AI toxicity classification (Perspective API / Gemini fallback).

---

## 🛠️ Tech Stack

| Layer                       | Technology                                                           |
| --------------------------- | -------------------------------------------------------------------- |
| **Framework**               | Next.js 16 (Turbopack, App Router, Server Actions)                   |
| **Authentication**          | Neon Auth (`@neondatabase/auth`) + Prisma 8 Session Sync             |
| **Database**                | PostgreSQL via Neon Serverless Postgres                              |
| **ORM**                     | Prisma 8 (`@prisma/orm-postgres`, contract-based workflow)           |
| **Caching & Rate Limiting** | Upstash Redis / Redis (`ioredis` with offline queueing)              |
| **Background Queue**        | BullMQ (`bullmq` queue + separate worker process)                    |
| **Object Storage**          | S3-Compatible Storage (Neon Object Storage / Cloudflare R2 / AWS S3) |
| **Notifications**           | Web Push (`web-push` + VAPID) & Transactional Email (Resend)         |
| **Styling & Icons**         | Tailwind CSS 4, Lucide React, Canvas Confetti                        |

---

## 🚀 Getting Started

### 1. Environment Configuration

Create a `.env` file in the project root with the following variables:

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgres://user:password@endpoint.neon.tech/neondb?sslmode=require"

# Neon Auth
NEON_AUTH_BASE_URL="https://auth.neon.tech"
NEON_AUTH_COOKIE_SECRET="your-32-character-secret"

# Redis (Upstash Redis or standard Redis)
REDIS_URL="rediss://default:token@your-redis-host.upstash.io:6379"

# Anti-Abuse & Fingerprinting
FINGERPRINT_SECRET="long-random-secret-for-daily-hmac-fingerprinting"
BLOCKED_KEYWORDS="prohibited_word1,prohibited_word2"

# Object Storage for Avatars and Media (S3-compatible)
S3_BUCKET="assets"
S3_ENDPOINT="https://your-s3-endpoint"
S3_PUBLIC_BASE_URL="https://your-public-cdn-endpoint/assets"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"

# Web Push Notifications (VAPID)
NEXT_PUBLIC_VAPID_PUBLIC_KEY="your-vapid-public-key"
VAPID_PRIVATE_KEY="your-vapid-private-key"
VAPID_SUBJECT="mailto:support@example.com"

# Moderation & AI (Optional)
PERSPECTIVE_API_KEY=""
GEMINI_API_KEY=""
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Database Migration

```bash
# Emit Prisma 8 contract artifacts and apply migrations
pnpm exec prisma contract emit
```

### 4. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### 5. Run Moderation Worker (Background Process)

In a separate terminal process:

```bash
pnpm worker
```

---

## 🧪 Testing

The project uses **Vitest**, **React Testing Library**, and **jest-dom**. No E2E browser runner is required.

```bash
# Run the full unit/component test suite (integration tests skip automatically)
pnpm test

# Watch mode
pnpm test:watch

# Coverage with enforced 80% minimum thresholds (statements, branches, functions, lines)
pnpm test:coverage

# Real PostgreSQL integration suite (requires a disposable database)
TEST_DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/oul_test_db?schema=public" pnpm test:integration
```

### Test layout

- `tests/unit/` — fast server action, library, route, and component tests.
- `tests/helpers/` — in-memory fake Prisma 8 DB, fake Redis, fixtures, and real dictionary loaders used by unit tests.
- `tests/integration/` — optional PostgreSQL tests gated on `TEST_DATABASE_URL`. The suite applies the current Prisma 8 contract with `prisma db update` before running and covers constraints, cascades, ordering, and the `sendMessage` happy path.

When `TEST_DATABASE_URL` is not set, the integration suite is reported as skipped so the default `pnpm test` run stays self-contained.

---

## 📁 Project Structure

```
oul/
├── actions/                  # Next.js Server Actions
│   ├── messages.ts           # Send, reply, block, delete, report, clues action
│   ├── reactions.ts          # Emoji reaction mutations and queries
│   ├── settings.ts           # Privacy, word filters, themes, profile prompts
│   └── users.ts              # Neon Auth integration and profile updates
├── app/
│   ├── (auth)/               # Login, register, complete-profile
│   ├── (dashboard)/          # Inbox, settings, analytics
│   ├── (public)/             # Public profile [username] & dynamic OG image
│   └── api/                  # Neon Auth catch-all & service routes
├── components/               # React components (Client & Server)
│   ├── emoji-reactions.tsx   # Interactive emoji bar with optimistic counts
│   ├── sender-clues-modal.tsx# Safe sender details drawer
│   ├── custom-prompt-*.tsx   # Pinned question banners and manager
│   ├── insights-story-modal.tsx # Instagram-style analytics story
│   ├── theme-picker.tsx      # Profile theme selector
│   └── message-card.tsx      # Inbox message card
├── lib/
│   ├── redis.ts              # Resilient Redis client (caching, clues, reactions)
│   ├── queue.ts              # BullMQ queue client (dedicated worker connection)
│   ├── clues.ts              # Safe sender heuristic capture and retrieval
│   ├── fingerprint.ts        # Privacy-preserving daily HMAC fingerprinting
│   ├── rate-limit.ts         # Sliding-window rate limiter
│   ├── web-push.ts           # Web push notification sender
│   └── keyword-filter.ts     # Content moderation filter
├── prisma/
│   └── contract.prisma       # Prisma 8 schema contract
├── public/
│   └── sw.js                 # Service worker for Web Push & PWA
└── worker/
    └── moderation-worker.ts  # Standalone BullMQ background job processor
```

---

## 🔒 Security Invariants

1. **Strict Session Ownership**: All message actions (`delete`, `reply`, `block`, `fetchMessageCluesAction`) explicitly verify `message.recipientId === session.user.id`.
2. **Zero Plaintext IP Storage**: IPs are combined with the daily secret and User-Agent, then hashed with SHA-256 before storage or rate-limiting.
3. **Decoupled Queue & Cache**: Application caching uses `lib/redis.ts` with offline queueing enabled (`enableOfflineQueue: true`), while BullMQ runs isolated connections (`lib/queue.ts`) to avoid connection collisions.
