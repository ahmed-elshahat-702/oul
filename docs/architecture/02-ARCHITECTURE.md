# Architecture

> **App version:** `0.1.0` · **Design system:** Nocturne · **Updated:** December 17, 2026

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | Next.js `16.3.4` (App Router, Turbopack) | SSR-first, Server Actions for type-safe mutations, streaming, proxy.ts for route protection |
| UI runtime | React `19.2.8`, TypeScript 5 | Server Components by default; Client Components where interactivity is needed |
| Styling | Tailwind CSS 4 + `app/globals.css` | Nocturne tokens, utilities, profile themes, reduced-motion handling |
| Animation | CSS keyframes/transitions + `components/motion/` wrappers | No animation library; pointer-aware effects disabled on touch/reduced motion |
| State | React `useState`/`useTransition` + URL search params + server-returned initial data | Inbox filters/search/sort and tab state; no global store dependency |
| Database | PostgreSQL (Neon Serverless) | Relational integrity (users → messages → reports/blocks/filters), JSONB for settings |
| ORM | Prisma 8 (`prisma` `8.0.0-rc.15`, `@prisma/orm-postgres` `8.0.0-rc.11`) | Contract-based schema (`contract.prisma`), type-safe queries (`db.orm.public.<Model>`), contract emit + migrations |
| Auth | Neon Auth (`@neondatabase/auth` `0.5.0-beta`) | Managed auth: email/password + Google OAuth; session sync with the `users` table in `auth.ts` |
| Caching, rate limiting, reactions | Redis (`ioredis` `6.0.0`) via `lib/redis.ts` | Sliding-window counters, safe clues cache (30-day TTL), reaction hashes (`HINCRBY`), offline queueing enabled |
| Background jobs | BullMQ (`6.3.8`) via `lib/queue.ts` + `worker/moderation-worker.ts` | Async moderation retries/scale-out with isolated Redis connection |
| Push notifications | `web-push` `3.6.7` (VAPID) + `public/sw.js` | Native browser notifications via service worker; PWA install support |
| Email | `resend` `6.28.1` | Optional new-message email when `RESEND_API_KEY` is set and recipient opts in |
| Object storage | S3-compatible (`@aws-sdk/client-s3` `3.1136.0`) | Avatars (≤5 MB) and reply media (audio/video/image ≤15 MB) |
| AI moderation | Perspective API + Gemini fallback | Optional toxicity classification; clean approval when neither key is configured |
| i18n | Cookie-based locale, `i18n/dictionaries/{ar,en}.json` | Arabic RTL default, English LTR secondary |
| Testing | Vitest `5.1.2`, `@testing-library/react` `16.3.3`, jsdom `31.3.0` | Unit, component, and optional PostgreSQL integration tests; 80% coverage thresholds |
| Linting | ESLint 9 + `eslint-config-next` `16.3.4` | |

---

## Folder structure

```text
oul/
├── actions/                        # Server Actions ("use server")
│   ├── messages.ts                 # sendMessage, replyToMessage, deleteReply, toggleMessagePublic,
│   │                               # toggleStarMessage, reportMessage, uploadReplyMedia, blockSender,
│   │                               # deleteMessage, fetchMessageCluesAction, fetchSentMessagesAction,
│   │                               # deleteSentForMe, deleteSentForEveryone
│   ├── moderation.ts               # dismissReportAction, approveFlaggedMessageAction
│   ├── push-notifications.ts       # saveSubscription, removeSubscription, togglePushNotifications,
│   │                               # sendTestNotificationAction
│   ├── reactions.ts                # addReactionAction, getReactionsAction, getMultipleReactionsAction
│   ├── settings.ts                 # updateProfile, updateUsername, uploadAvatar, restoreGoogleAvatar,
│   │                               # removeAvatar, updatePrivacySettings, addWordFilter,
│   │                               # deleteWordFilter, unblockSender, updateProfileTheme,
│   │                               # updateActivePrompt, togglePinMessage
│   └── users.ts                    # registerUser, signInWithCredentials, signInWithGoogle,
│                                   # signOutAction, completeUsername, checkUsernameAvailable
├── app/
│   ├── layout.tsx                  # Root layout: fonts (Cairo, Geist), html lang/dir, ToastProvider, SWRegister
│   ├── template.tsx                # Page enter transition wrapper
│   ├── page.tsx                    # Landing page (Nocturne hero, MessageStage demo, bento, marquee)
│   ├── globals.css                 # Nocturne tokens, themes, utilities, keyframes, reduced-motion rules
│   ├── manifest.ts                 # Localized PWA manifest (icons, shortcuts)
│   ├── robots.ts, sitemap.ts       # SEO routes (sitemap includes public profiles)
│   ├── icon0.svg, apple-icon.png, favicon.ico
│   ├── error.tsx, not-found.tsx
│   ├── api/auth/[...path]/route.ts # Neon Auth catch-all handler
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── login/                  # login page + form
│   │   ├── register/               # register page + form
│   │   └── complete-profile/       # username completion for new OAuth users
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Auth-guarded dashboard shell + header/dock
│   │   ├── loading.tsx
│   │   ├── inbox/page.tsx          # Inbox SSR shell → InboxClient
│   │   ├── analytics/page.tsx      # 30-day metrics, charts, insight story trigger
│   │   └── settings/page.tsx       # Tabbed settings → SettingsClient
│   └── (public)/
│       ├── layout.tsx
│       └── [username]/
│           ├── layout.tsx          # Themed shell (data-theme), sticky navbar, footer
│           ├── page.tsx            # SSR profile: avatar, bio, prompt, replies, composer/owner notice
│           └── opengraph-image.tsx # Dynamic OpenGraph image
├── components/
│   ├── ui/                         # Button, Card*, Badge, Field primitives, EmptyState, PageHeader,
│   │                               # BrandMark, ConfirmDialog, Toast/toast, LocaleSwitcher, index.ts
│   ├── motion/                     # Reveal, Tilt, Magnetic, CursorGlow, Marquee, Counter, ScrollProgress
│   ├── landing/message-stage.tsx   # Interactive typed-message hero demo
│   ├── inbox-client.tsx            # Tabs, Arabic-aware search, sort, URL sync, drag/wheel tabs
│   ├── inbox-refresh-button.tsx
│   ├── message-card.tsx            # Message actions, reply composer, media upload, modals
│   ├── sent-message-card.tsx       # Sent outbox card (delete for me / for everyone)
│   ├── send-message-form.tsx       # Prompt chips, quick emojis, 1000-char composer
│   ├── emoji-reactions.tsx         # Reaction bar with optimistic counters
│   ├── sender-clues-modal.tsx      # Two-step safe clues reveal
│   ├── custom-prompt-banner.tsx    # Pinned question banner on public profile
│   ├── custom-prompt-manager.tsx   # Settings manager for active prompt
│   ├── theme-picker.tsx            # Five profile themes with miniature previews
│   ├── story-card-modal.tsx        # 1080×1920 message/profile story generator
│   ├── insights-story-modal.tsx    # 1080×1920 analytics story generator
│   ├── analytics-story-button.tsx
│   ├── profile-share-bar.tsx, share-profile.tsx, copy-button.tsx
│   ├── profile-not-found.tsx
│   ├── dashboard-header.tsx        # Sticky top bar + desktop tabs + mobile bottom dock
│   ├── settings-client.tsx         # Tabbed settings (profile, username, filters, privacy, blocked)
│   ├── push-notification-toggle.tsx, auto-push-prompt.tsx, install-prompt.tsx, sw-register.tsx
├── i18n/
│   ├── config.ts                   # locales [ar, en], defaultLocale ar, directions, names
│   ├── get-dictionary.ts           # Typed dictionary loader
│   └── dictionaries/ar.json, en.json
├── lib/
│   ├── redis.ts                    # Application Redis client (offline queue, retries, timeouts)
│   ├── queue.ts                    # BullMQ moderation queue + isolated Redis connection + enqueue helper
│   ├── moderation.ts               # Perspective/Gemini classification + idempotent processModerationJob
│   ├── clues.ts                    # Safe sender clue capture/retrieval (Redis cache 30 days + fallbacks)
│   ├── fingerprint.ts              # Daily-salted HMAC fingerprint
│   ├── rate-limit.ts               # Sliding-window limiter (5/hour) with timeout + memory fallback
│   ├── keyword-filter.ts           # NFKC-normalized system + recipient keyword filter
│   ├── trust-score.ts              # 0–100 sender trust score from recipient history
│   ├── analytics.ts                # recordProfileVisit (one per fingerprint/day)
│   ├── upload-validation.ts        # MIME allowlist + magic-byte validation
│   ├── s3-client.ts                # uploadPublicAsset / deletePublicAsset (S3-compatible)
│   ├── web-push.ts                 # VAPID push delivery + expired subscription pruning
│   ├── email.ts                    # Resend new-message email
│   ├── auth/client.ts, auth/server.ts # Neon Auth clients
│   ├── auth-helpers.ts             # requireAuth, requireCompleteProfile, getOptionalSession
│   ├── get-user.ts, get-locale.ts, prisma.ts, constants.ts
├── prisma/
│   ├── contract.prisma             # Prisma 8 schema: User, Message, ProfileVisit, BlockedFingerprint,
│   │                               # WordFilter, Report + Neon Auth tables
│   ├── contract.json, contract.d.ts# Emitted artifacts (commit both)
│   └── db.ts                       # Prisma 8 database client (db.orm.public.*)
├── migrations/                     # Prisma 8 migration history/snapshots
├── public/
│   ├── sw.js                       # Service worker (push, notification click)
│   ├── web-app-manifest-192x192.png, web-app-manifest-512x512.png
│   └── logo-dark.svg, logo-light.png
├── tests/
│   ├── setup.ts, smoke.test.ts
│   ├── helpers/                    # fake-db, fake-redis, fixtures, dictionaries loader
│   ├── stubs/empty.ts              # Stubs for server-only/client-only in tests
│   ├── unit/                       # actions, lib, components, i18n, app routes, helpers
│   └── integration/                # postgres.integration.test.ts (gated on TEST_DATABASE_URL)
├── worker/moderation-worker.ts     # BullMQ Worker (concurrency 5, graceful shutdown)
├── auth.ts                         # Session sync with Neon Auth + avatar sync
├── proxy.ts                        # Next 16 route protection (inbox, settings, analytics, complete-profile)
├── prisma.config.ts, next.config.ts, eslint.config.mjs, vitest.config.ts, postcss.config.mjs
└── package.json, pnpm-lock.yaml, pnpm-workspace.yaml
```

> Note: older docs mentioned a `manifest.webmanifest` file and a MongoDB/NextAuth setup. The PWA manifest is now generated by `app/manifest.ts` and auth is Neon Auth. Ignore those older references.

---

## Data model summary (`prisma/contract.prisma`)

| Model | Key fields | Notes |
|---|---|---|
| `User` | `id` (uuid), `username?` unique, `email` unique, `passwordHash?`, `avatarUrl?`, `bio?`, `privacySettings` JSON | `privacySettings` stores theme, acceptMessages, emailNotifications, pushNotifications, pushSubscriptions, googleAvatarUrl, lastUsernameChange, activePrompt, pinnedMessageId |
| `Message` | `recipientId`, `senderId?`, `content`, `senderFingerprint`, `status` (pending/approved/flagged/read/starred), `senderDeleted`, `recipientDeleted`, `toxicityScore?`, `replyContent?`, `isReplyPublic`, `replyMediaUrl?`, `replyMediaType?` | Composite indexes for recipient/status/createdAt and sender outbox queries |
| `ProfileVisit` | `recipientId`, `visitorFingerprint`, `visitedDay`, `visitedHour` | Unique per recipient/fingerprint/day |
| `BlockedFingerprint` | `userId`, `fingerprint` | Unique per user/fingerprint |
| `WordFilter` | `userId`, `word` | Recipient-defined keywords |
| `Report` | `messageId`, `reason`, `status` (pending/reviewed), `reviewedAt?` | Cascades with message deletion |
| `Account`, `Session`, `VerificationToken` | — | Neon Auth / adapter-compatible tables |

---

## Data flows

### 1. Send message
1. Visitor loads `/[username]` (SSR). Owner is redirected to their own actions; self-messaging is blocked.
2. Submits via `sendMessage` Server Action (optionally with prompt context prefix).
3. System derives the daily HMAC fingerprint from IP + request headers + rotating salt.
4. **Rate limit**: Redis `INCR rate-limit:message:<hashed fp>:<hashed recipient>` (1-hour window, 5 messages; 2s timeout; memory fallback).
5. **Blocklist check**: rejects if fingerprint is in the recipient's `BlockedFingerprint`.
6. **Privacy check**: rejects if `acceptMessages === false`.
7. **Keyword check**: synchronous NFKC-normalized system (`BLOCKED_KEYWORDS`) + recipient `WordFilter`.
8. Message row created (`status = pending`, optional `senderId` if authenticated).
9. **Clues capture**: coarse hints (device, browser, time bucket, country, recurrence count) cached at `message:clues:<id>` for 30 days.
10. **Moderation**: `processModerationJob` runs inline; job also enqueued on BullMQ `moderation-queue` (idempotent).
11. Action returns success/error key to the sender.

### 2. Moderation & notifications
1. `worker/moderation-worker.ts` (or inline path) processes a job.
2. Skips if message status is no longer `pending` (idempotency).
3. Classifies content via Perspective API; falls back to Gemini (JSON response); clean approval if neither is configured.
4. Toxic → `flagged` + `toxicityScore` (no notification). Clean → `approved` + `toxicityScore`.
5. On approval: Web Push to all active subscriptions (`sendPushToUser`); expired endpoints (404/410) are pruned.
6. Optional Resend email if `RESEND_API_KEY` is set and `emailNotifications` is enabled.

### 3. Safe sender clues
1. Recipient taps "view sender clues" on a message card.
2. `fetchMessageCluesAction(messageId)` verifies session and `message.recipientId === session.user.id`.
3. Reads Redis cache `message:clues:<id>`; on miss, computes safe fallback heuristics.
4. Returns coarse categories to `SenderCluesModal`.

### 4. Emoji reactions
1. Visitor or recipient taps ❤️, 🔥, 😂, 👏, or 😮.
2. `addReactionAction` rate-limits (25/min per fingerprint/message) and runs `HINCRBY reactions:<messageId> <emoji> 1`.
3. Inbox/profile batch-load counts with `getMultipleReactionsAction` (Redis pipeline; memory fallback).
4. Client keeps per-message reaction memory in `localStorage` and shows optimistic counts.

### 5. Inbox & sent outbox
1. `app/(dashboard)/inbox/page.tsx` requires a complete profile and loads recipient messages (excluding recipient-deleted/flagged as appropriate) plus public replies.
2. `InboxClient` applies tab filtering, Arabic-normalized search, sorting, pin-first ordering, and URL sync.
3. `MessageCard` handles optimistic mutations via Server Actions and modals (clues, story, report, delete, reply, media).
4. Sent tab: `fetchSentMessagesAction` loads messages where `senderId === session.user.id` and `senderDeleted === false`; `deleteSentForMe` sets `senderDeleted`; `deleteSentForEveryone` hard-deletes (only for that sender's messages).

### 6. Authentication & session sync
1. User signs up/in via Neon Auth (email/password or Google OAuth).
2. `proxy.ts` protects `/inbox`, `/settings`, `/analytics`, `/complete-profile` and redirects unauthenticated visitors to `/login`.
3. `auth()` in `auth.ts` calls Neon Auth `getSession()`, finds or creates the `users` row by id/email, preserves `googleAvatarUrl`, and syncs the avatar when the user has no custom one.
4. New users without a username are redirected to `/complete-profile` (via `requireCompleteProfile` or the dashboard layout).
5. Sign-out calls Neon Auth `signOut()` and redirects to `/`.

### 7. Public profile & analytics
1. `/[username]` loads the user via cached `getUserByUsername`, applies `data-theme` from `privacySettings.theme`.
2. External visits are recorded at most once per fingerprint/day in `ProfileVisit` with `visitedHour` (UTC).
3. Public replies (isReplyPublic) are listed newest-first (limit 30) with the pinned message lifted to top, and their reactions are batch-fetched.
4. `/analytics` aggregates the last 30 days: visitors, unique senders, total/replied/public/starred counts, response rate, conversion rate, 14-day visit bars, and four time-of-day buckets; `InsightsStoryModal` renders a 1080×1920 canvas summary.

---

## Env var usage in code

| Variable | Used by |
|---|---|
| `DATABASE_URL` | `prisma/db.ts`, `prisma.config.ts` |
| `AUTH_URL` | OAuth callback URL, sitemap/robots base URL, email link |
| `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` | `lib/auth/server.ts` |
| `REDIS_URL` | `lib/redis.ts`, `lib/queue.ts`, worker |
| `FINGERPRINT_SECRET` | `lib/fingerprint.ts` |
| `BLOCKED_KEYWORDS` | `lib/keyword-filter.ts` |
| `S3_BUCKET`, `S3_ENDPOINT` / `AWS_ENDPOINT_URL_S3`, `S3_PUBLIC_BASE_URL`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | `lib/s3-client.ts` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | client subscription + `lib/web-push.ts` |
| `RESEND_API_KEY`, `EMAIL_FROM` | `lib/email.ts` |
| `PERSPECTIVE_API_KEY`, `GEMINI_API_KEY` | `lib/moderation.ts` |
| `TEST_DATABASE_URL` | integration tests |
