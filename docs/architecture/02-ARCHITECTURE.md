# Architecture

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | Next.js 16 (App Router, Turbopack) | SSR-first, Server Actions for zero-boilerplate type-safe mutations, optimized streaming |
| State (client-side) | Zustand & React optimistic state | Lightweight, used for inbox tab/filter selection, story modal states, and emoji reaction counters |
| Database | PostgreSQL (Neon Serverless) | Relational integrity (users → messages → blocks/filters), JSONB for dynamic settings, branching support |
| ORM | Prisma 8 (`@prisma/orm-postgres`) | Contract-based schema definition (`contract.prisma`), type-safe ORM queries, schema migrations |
| Auth | Neon Auth (`@neondatabase/auth`) | Built-in managed auth for Neon Postgres, Google OAuth + email/password, session synchronization |
| Caching & Rate Limiting | Redis (`ioredis` via `lib/redis.ts`) | Fast sliding-window counters, safe clues cache (30-day TTL), atomic emoji reactions (`hincrby`), offline queueing enabled |
| Background Jobs | BullMQ (`bullmq` via `lib/queue.ts`) | Async content moderation queue with isolated Redis connection, processed by separate worker |
| Push Notifications | Web Push (`web-push` + VAPID) | Instant native browser notifications via Service Worker (`public/sw.js`), PWA install support |
| Object Storage | S3-Compatible (Neon Object Storage / R2) | Avatar uploads, Google avatar backups, and future audio/video reply assets |

## Folder structure

```
app/
  (public)/
    [username]/
      page.tsx                     → Public profile page (SSR), custom prompt banner, send form
      opengraph-image.tsx          → Dynamic OpenGraph preview card for social sharing
  (auth)/
    login/                         → Neon Auth sign-in
    register/                      → Neon Auth sign-up
    complete-profile/              → Enforces unique username selection for new OAuth users
  (dashboard)/
    inbox/                         → Recipient inbox (SSR shell, CSR filter tabs, message cards)
    analytics/                     → Profile visit metrics, peak-time charts, story modal trigger
    settings/                      → Privacy toggles, word filters, themes, prompt manager
  api/
    auth/[...path]/route.ts        → Neon Auth server catch-all handler

actions/
  messages.ts                      → sendMessage, deleteMessage, reportMessage, blockSender, fetchMessageCluesAction, fetchSentMessagesAction, deleteSentForMe, deleteSentForEveryone
  reactions.ts                     → addReactionAction, getReactionsAction, getMultipleReactionsAction
  settings.ts                      → updatePrivacySettings, addWordFilter, removeWordFilter, updateTheme, uploadAvatar
  users.ts                         → registerUser, loginUser, completeUsername, signOutUser

components/
  message-card.tsx                 → Message card with status badge, actions, clues drawer, reactions
  sent-message-card.tsx            → Sent message outbox card with dual deletion options (for me / for everyone)
  emoji-reactions.tsx              → Animated emoji reaction selector with optimistic counts
  sender-clues-modal.tsx           → Safe sender clues sheet (device, browser, time, region, frequency)
  custom-prompt-banner.tsx         → Pinned question banner displayed on public profile
  custom-prompt-manager.tsx        → Settings component to set or remove featured prompt
  insights-story-modal.tsx         → Full-screen Instagram/Snapchat-style analytics story
  analytics-story-button.tsx       → Header button triggering analytics story generator
  theme-picker.tsx                 → Visual profile theme switcher

lib/
  redis.ts                         → Application Redis client (with offline queueing, retry strategy, and error handler)
  queue.ts                         → BullMQ Queue definitions (isolated connection for moderation)
  clues.ts                         → Safe sender heuristics (device/browser parsing, 30-day Redis cache)
  rate-limit.ts                    → Sliding-window rate limiter per fingerprint and recipient
  fingerprint.ts                   → Daily-salted HMAC fingerprint derivation (no raw IPs stored)
  keyword-filter.ts                → Synchronous system and user-defined prohibited keyword filter
  web-push.ts                      → Web Push payload dispatch via VAPID keys
  s3-client.ts                     → S3 client for avatar storage and profile media
  auth/
    server.ts                      → Neon Auth server client
    client.ts                      → Neon Auth frontend client

prisma/
  contract.prisma                  → Source of truth for database schema
  migrations/                      → Versioned migration history
  db.ts                            → Prisma 8 client initialization

public/
  sw.js                            → Service worker for Web Push notifications & PWA caching
  manifest.webmanifest             → Progressive Web App manifest

worker/
  moderation-worker.ts             → Standalone BullMQ background job processor
```

## Data flow summary

### 1. Send Message Flow
1. Visitor loads `/[username]` (SSR).
2. Submits message via `sendMessage` Server Action (optionally answering a pinned custom prompt).
3. System derives daily HMAC fingerprint from IP + User-Agent + rotating salt.
4. **Rate Limit Check**: Redis increments `rate-limit:message:<fingerprint>:<recipient>` (window: 1 hour).
5. **Blocklist Check**: Verifies fingerprint is not in recipient's blocked list.
6. **Keyword Check**: Synchronous filter scans against system and user word blocklists.
7. Message row created in database with `status = "pending"`.
8. **Safe Clues Capture**: Non-blocking `captureAndSaveClues` derives coarse hints (device, browser, time category, country code, previous message count) and caches in Redis (`message:clues:<id>`) for 30 days.
9. Moderation job enqueued in BullMQ (`moderation-queue`).
10. Action returns immediate success confirmation to the sender.

### 2. Moderation & Notification Flow
1. `moderation-worker.ts` (or inline fallback) dequeues job from BullMQ.
2. Evaluates text toxicity via Perspective API or Gemini AI.
3. Updates `Message.status` to `approved` or `flagged`.
4. If `approved`, triggers instant **Web Push Notification** to recipient subscriptions stored in the database.

### 3. Safe Sender Clues Flow
1. Recipient clicks "عرض تلميحات المرسل" (View Sender Clues) on a message card.
2. Invokes `fetchMessageCluesAction(messageId)` Server Action.
3. Verifies session authentication and strictly validates `message.recipientId === session.user.id`.
4. Checks Redis cache `message:clues:<id>`.
5. If cache miss, computes fallback heuristics from fingerprint history.
6. Returns safe attributes (device icon, browser name, time category, country, recurring flag) to render in `SenderCluesModal`.

### 4. Interactive Emoji Reactions Flow
1. Visitor or recipient clicks an emoji reaction (❤️, 😂, 😮, 😢, 🔥, 👍).
2. Client updates state optimistically with pop animations.
3. Server Action `addReactionAction` executes atomic `redis.hincrby("reactions:<messageId>", emoji, 1)`.
4. Batch inbox views query reactions using `redis.pipeline()` for maximum performance.
5. In-memory map acts as zero-configuration fallback if Redis is offline.

### 5. Authentication & Session Sync Flow
1. User logs in with email/password or Google OAuth via Neon Auth.
2. Next.js middleware verifies session cookies.
3. If new OAuth user, extracts Google avatar and redirects to `/complete-profile` to pick unique `username`.
4. Session helper `auth()` synchronizes Neon Auth identity with Prisma 8 `users` table.

