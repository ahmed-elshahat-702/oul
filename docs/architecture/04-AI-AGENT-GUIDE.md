# AI Agent Guide

Read this before writing or modifying code in this repo. It captures the conventions
and hard rules decided for this project — follow them even if a more "generic" Next.js
pattern would also work.

## Server Actions vs. Route Handlers

- **Default to Server Actions** for anything triggered from a page/component you're
  already rendering: sending a message, replying, blocking, deleting, updating
  settings, fetching clues, reacting, or completing a profile.
- **Use a Route Handler** (`app/api/.../route.ts`) only when the caller is outside
  Next.js itself: the Neon Auth API catch-all (`app/api/auth/[...path]/route.ts`),
  a webhook from an external service, or a future non-web client.
- Don't create a Route Handler "just in case" — it adds an unnecessary API surface
  and loses the automatic type safety Server Actions give you.

## Redis connection rules (Strict)

- **NEVER use `getBullMQRedisConnection()` for application data or caching!**
  BullMQ requires `maxRetriesPerRequest: null`, `lazyConnect: true`, and `enableOfflineQueue: false`.
  Calling standard Redis commands (`.set()`, `.get()`, `.hincrby()`) on it causes:
  `Error: Stream isn't writeable and enableOfflineQueue options is false`.
- **ALWAYS use `import { redis } from "@/lib/redis"`** for all general application caching,
  rate limiting, emoji reactions (`reactions:*`), and safe sender clues (`message:clues:*`).
  `lib/redis.ts` has `enableOfflineQueue: true`, connection timeouts, retry strategies,
  and error listeners pre-configured.

## Database & Prisma 8 contract

- All Prisma field names are `camelCase` in code, mapped to `snake_case` columns via
  `@map` — keep this consistent for any new field.
- Every new model needs a `@@map("plural_snake_case")` table name.
- Any new query that filters/sorts by more than one column on `Message` should get a
  composite index — check `prisma/contract.prisma` for the existing pattern.
- We use **Prisma 8** (`@prisma/orm-postgres`). Emit contract artifacts using:
  `pnpm exec prisma contract emit`.
- Never hand-edit the database directly.

## Security invariants (Non-negotiable)

- **Ownership check on every message mutation**: before reading, replying to,
  deleting, starring, reporting, or viewing sender clues on a `Message`, verify
  `message.recipientId === session.user.id`. Never trust a client-supplied ID alone.
- **Safe Sender Clues privacy guarantee**: Sender clues must remain non-identifying
  (coarse device type, browser engine, approximate time-of-day category, and country code).
  Never record, display, or leak raw IP addresses, user-agent strings, or exact timestamps.
- **No raw IP storage, anywhere** — not in the database, not in logs. Only store the
  hashed fingerprint (see `lib/fingerprint.ts`).
- **Rate limit before anything else** on any new endpoint that accepts anonymous
  input.
- **Neon Auth Session handling**: Protected server actions and pages inspect
  the session via `await auth()` from `@/auth`. If a user does not have a username set,
  redirect them to `/complete-profile`.

## RTL / bilingual requirements

- Arabic (RTL) is the primary language — build and test every new UI in RTL first,
  then verify LTR (English) as the secondary layout, not the other way around.
- Don't hardcode directional CSS (`margin-left`, `text-align: left`) — use logical
  properties (`margin-inline-start`, etc.) so RTL/LTR both work without duplicated
  styles.

## Workflow expectations

When implementing a feature from `03-FEATURES-ROADMAP.md`:

1. Check off the schema change first (if any) and run `pnpm exec prisma contract emit`.
2. Write the Server Action / Route Handler with the ownership + rate-limit checks
   from this guide.
3. Build the UI, SSR by default.
4. Update `03-FEATURES-ROADMAP.md` (mark it done) and `02-ARCHITECTURE.md` if the
   folder structure changed.
5. Note in your summary which of the security invariants above the new code enforces.

