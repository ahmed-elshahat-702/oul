# AI Agent Guide

Read this before writing or modifying code in this repo. It captures the conventions
and hard rules decided for this project — follow them even if a more "generic" Next.js
pattern would also work.

## Server Actions vs. Route Handlers

- **Default to Server Actions** for anything triggered from a page/component you're
  already rendering: sending a message, replying, blocking, deleting, updating
  settings, completing a profile.
- **Use a Route Handler** (`app/api/.../route.ts`) only when the caller is outside
  Next.js itself: the Auth.js OAuth callback, a webhook from an external service
  (e.g. an async toxicity-classification callback), or a future non-web client.
- Don't create a Route Handler "just in case" — it adds an unnecessary API surface
  and loses the automatic type safety Server Actions give you.

## Database & naming

- All Prisma field names are `camelCase` in code, mapped to `snake_case` columns via
  `@map` — keep this consistent for any new field.
- Every new model needs a `@@map("plural_snake_case")` table name.
- Any new query that filters/sorts by more than one column on `Message` should get a
  composite index — check `prisma/contract.prisma` for the existing pattern before adding a
  redundant one.
- Never hand-edit the database. Every schema change ships as a Prisma migration:
  `npx prisma migrate dev --name <description>`.

## Security invariants (non-negotiable)

- **Ownership check on every message mutation**: before reading, replying to,
  deleting, starring, or reporting a `Message`, verify
  `message.recipientId === session.user.id`. Never trust a client-supplied ID alone.
- **No raw IP storage, anywhere** — not in the database, not in logs. Only store the
  hashed fingerprint (see `lib/fingerprint.ts`).
- **Rate limit before anything else** on any new endpoint that accepts anonymous
  input. If you add a new way for an anonymous visitor to write data, it needs a
  rate-limit check before it needs anything else.
- **Passwords**: hash with bcrypt (`bcrypt.hash(password, 10)`) at registration; the
  `authorize()` callback only ever compares, never hashes.
- **Google users without a username**: any protected route/layout must check for
  `session.user.username === null` and redirect to `/complete-profile` — don't assume
  every authenticated session has a complete profile.

## RTL / bilingual requirements

- Arabic (RTL) is the primary language — build and test every new UI in RTL first,
  then verify LTR (English) as the secondary layout, not the other way around.
- Don't hardcode directional CSS (`margin-left`, `text-align: left`) — use logical
  properties (`margin-inline-start`, etc.) so RTL/LTR both work without duplicated
  styles.

## Workflow expectations

When implementing a feature from `03-FEATURES-ROADMAP.md`:

1. Check off the schema change first (if any) and run the migration.
2. Write the Server Action / Route Handler with the ownership + rate-limit checks
   from this guide.
3. Build the UI, SSR by default.
4. Update `03-FEATURES-ROADMAP.md` (mark it done) and `02-ARCHITECTURE.md` if the
   folder structure changed.
5. Note in your summary which of the security invariants above the new code enforces
   — if it touches user input and doesn't enforce at least ownership + rate limiting,
   that's a bug, not a style choice.
