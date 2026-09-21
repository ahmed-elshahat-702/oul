# Architecture

## Tech stack

| Layer                   | Choice                                         | Why                                                                                                      |
| ----------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Frontend framework      | Next.js (App Router)                           | SSR-first, Server Actions remove the need for a separate API layer for most mutations                    |
| State (client-side)     | Zustand                                        | Lightweight, used only where real client interactivity exists (inbox filters/selection)                  |
| Database                | PostgreSQL                                     | Relational data (users → messages → reports), `jsonb` for flexible settings, strong integrity guarantees |
| ORM                     | Prisma                                         | Type-safe queries, migrations, works cleanly with Next.js                                                |
| Auth                    | Auth.js (NextAuth v5) + `@auth/prisma-adapter` | Native Next.js integration, supports Credentials + OAuth side by side                                    |
| Rate limiting / caching | Redis                                          | Fast counters for fingerprint-based rate limiting                                                        |
| Background jobs         | BullMQ (on Redis)                              | Async moderation queue, runs as a separate long-running Node process (not on serverless Next.js)         |
| Hosting (DB)            | Neon or Supabase (managed Postgres)            | Serverless-friendly connection pooling, generous free tier for MVP                                       |

## Folder structure

```
app/
  (public)/
    [username]/            → public profile page (SSR), send-message form
  (auth)/
    login/
    register/
    complete-profile/      → forces new Google users to pick a username
  (dashboard)/
    inbox/                 → recipient's message list (SSR shell, CSR filters/selection)
    settings/
      privacy/
      blocked/
      filters/
  api/
    auth/[...nextauth]/route.ts
    moderation-webhook/route.ts   → only if the toxicity API is async/webhook-based

actions/
  messages.ts               → sendMessage, blockSender, replyToMessage, deleteMessage, reportMessage
  users.ts                  → updateProfile, completeUsername
  moderation.ts             → internal helpers called by the worker

lib/
  prisma.ts                 → Prisma client singleton
  redis.ts                  → Redis client singleton
  fingerprint.ts            → fingerprint generation + daily salt rotation
  rate-limit.ts             → rate-limit check helper
  keyword-filter.ts         → synchronous system + recipient keyword filter
  analytics.ts              → deduplicated anonymous profile-visit tracking
  s3-client.ts              → Neon Object Storage adapter for avatars and reply media
  queue.ts                  → BullMQ queue definitions

worker/
  moderation-worker.ts       → standalone long-running process, NOT deployed with Next.js

prisma/
  prisma/contract.prisma
  migrations/

auth.ts                      → Auth.js config (root of project)
middleware.ts                 → route protection + username-completion redirect
```

## Data flow summary

**Send flow**: visitor opens `[username]` page (SSR) → submits Server Action
`sendMessage` → derives a one-way daily fingerprint → Redis rate-limit check (fingerprint) →
block-list check → fast synchronous keyword check →
saved with `status = pending` → job pushed to BullMQ → Server Action returns
immediately to the sender.

**Moderation flow**: worker process pulls job from queue → calls external
toxicity-classification API → updates `Message.status` to `approved` or `flagged` →
on `approved`, triggers a notification (email) to the recipient.

**Receive flow**: recipient loads `/inbox` (SSR, filtered by `status`) → client-side
state (Zustand) handles tab filters and multi-select → actions (`reply`, `block`,
`delete`, `report`) are Server Actions that always re-verify `recipientId` against
the session before touching a row.

**Auth flow**: Credentials → `authorize()` checks Prisma + bcrypt → JWT issued.
Google → Auth.js + Prisma adapter creates/links the `User`/`Account` rows → JWT
issued with `username: null` if new → middleware redirects to `/complete-profile`
until a username is set.

See `prisma/contract.prisma` for the full data model and `auth.ts` for the full auth
configuration — both are the canonical references, this doc should stay in sync with
them but is not a substitute for reading the code.
