# AI Agent Guide

Read this before writing or modifying code in this repo. It captures the conventions
and hard rules decided for this project — follow them even if a more "generic" Next.js
pattern would also work.

> **App version:** `0.1.0` · **Design system:** Nocturne (`docs/design/DESIGN_SYSTEM.md`) · **Updated:** December 17, 2026
> See also: `docs/AGENTS.md` (mandatory UI/design rules), `docs/design/COMPONENT_RULES.md`,
> `docs/design/ANTI_AI_UI_RULES.md`, `docs/design/ARABIC_RTL_RULES.md`.

## Server Actions vs. Route Handlers

- **Default to Server Actions** (`actions/*.ts` with `"use server"`) for anything triggered from a page/component you're already rendering: sending a message, replying, blocking, deleting, updating settings, fetching clues, reacting, or completing a profile.
- **Use a Route Handler** (`app/api/.../route.ts`) only when the caller is outside Next.js itself: the Neon Auth API catch-all (`app/api/auth/[...path]/route.ts`), a webhook from an external service, or a future non-web client.
- Don't create a Route Handler "just in case" — it adds an unnecessary API surface and loses the automatic type safety Server Actions give you.
- Server Actions return **dictionary keys** in `error`/`message` (e.g. `"unauthorized"`, `"rateLimited"`, `"usernameTaken"`), never raw error text. UI components map those keys through the dictionaries.

## Auth & routing

- `proxy.ts` (Next 16 replacement for middleware) protects `/inbox`, `/settings`, `/analytics`, and `/complete-profile`, redirecting unauthenticated users to `/login`.
- Server code should use `requireAuth()` / `requireCompleteProfile()` from `lib/auth-helpers.ts` or `getOptionalSession()` when auth is optional.
- `auth()` from `@/auth` synchronizes the Neon Auth session with the `users` table and Google avatar. Never rely on client-supplied user IDs.
- If an authenticated user has no username yet, redirect them to `/complete-profile`.

## Redis connection rules (Strict)

- **NEVER use `getBullMQRedisConnection()` for application data or caching!**
  BullMQ requires `maxRetriesPerRequest: null`, `lazyConnect: true`, and `enableOfflineQueue: false`.
  Calling standard Redis commands (`.set()`, `.get()`, `.hincrby()`) on it causes:
  `Error: Stream isn't writeable and enableOfflineQueue options is false`.
- **ALWAYS use `import { redis } from "@/lib/redis"`** for all general application caching,
  rate limiting, emoji reactions (`reactions:*`), and safe sender clues (`message:clues:*`).
  `lib/redis.ts` has `enableOfflineQueue: true`, connection timeouts, retry strategies,
  and error listeners pre-configured. Code with `import "server-only"` modules must handle
  a `null` Redis client with the in-memory fallback (see `lib/rate-limit.ts`, `actions/reactions.ts`).

## Database & Prisma 8 contract

- Query through `db.orm.public.<Model>` from `@/prisma/db` (Prisma 8, `@prisma/orm-postgres`).
  The `@prisma/client` dependency is legacy/compatibility only — do not write new queries with it.
- All contract fields are `camelCase` in code, mapped to `snake_case` columns via
  `@map` — keep this consistent for any new field.
- Every new model needs a `@@map("plural_snake_case")` table name.
- Any new query that filters/sorts by more than one column on `Message` should get a
  composite index — check `prisma/contract.prisma` for the existing pattern.
- After any contract change run: `pnpm contract:emit` (equivalent to `pnpm exec prisma contract emit`).
  Commit `prisma/contract.json` and `prisma/contract.d.ts`.
- Migrations live under `migrations/`; never hand-edit the database.

## Security invariants (Non-negotiable)

- **Ownership check on every message mutation**: before reading, replying to,
  deleting, starring, publishing, reporting, pinning, or viewing sender clues on a
  `Message`, verify `message.recipientId === session.user.id`. Never trust a client-supplied ID alone.
- **Sent outbox ownership**: sender-side mutations (`deleteSentForMe`, `deleteSentForEveryone`)
  must verify `message.senderId === session.user.id` and `recipientId !== session.user.id` rules as coded.
  Delete-for-everyone is a hard delete and cascades reports; recipient delete is a soft delete (`recipientDeleted`).
- **Safe Sender Clues privacy guarantee**: Sender clues must remain non-identifying
  (coarse device type, browser engine, approximate time-of-day category, country code, recurrence).
  Never record, display, or leak raw IP addresses, full user-agent strings, or exact timestamps.
- **No raw IP storage, anywhere** — not in the database, not in logs. Only store the
  hashed fingerprint (see `lib/fingerprint.ts`).
- **Rate limit before anything else** on any new endpoint that accepts anonymous input.
  Current send limit: 5 messages/hour per fingerprint + recipient.
- **Self-messaging prevention**: authenticated users cannot send a message to their own profile.
- **Upload validation**: always use `validateUploadFile` from `lib/upload-validation.ts`
  (MIME allowlist **and** magic-byte signature). Current limits: avatars 5 MB
  (JPEG/PNG/WebP/GIF); reply media 15 MB (audio MP3/M4A/WebM, video MP4/WebM, images).
- **Moderation**: synchronous keyword filter runs inline on send; toxicity classification
  runs inline and is also enqueued to BullMQ. `processModerationJob` is idempotent — status
  must be `pending` before updating or notifying. Toxic content becomes `flagged` without
  notifying the recipient.

## RTL / bilingual requirements

- Arabic (RTL) is the primary language — build and test every new UI in RTL first,
  then verify LTR (English) as the secondary layout, not the other way around.
- All visible strings come from `i18n/dictionaries/ar.json` and `en.json`. Add every
  new key to both files; dictionaries must stay structurally identical (tests enforce this).
- Server components: `getDictionary(await getLocale())`; client components receive `dict` as a prop.
- Don't hardcode directional CSS (`margin-left`, `text-align: left`) — use logical
  properties (`ms-`, `me-`, `ps-`, `pe-`, `inset-s-`, `text-start`, `border-s`) so
  RTL/LTR both work without duplicated styles. Directional icons add `rtl:rotate-180`.
- URLs, emails, usernames, code, and timestamps use `dir="ltr"`.

## UI & design system conventions

- Follow `docs/AGENTS.md` and `docs/design/DESIGN_SYSTEM.md`. Use primitives from
  `components/ui/` (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Select`, `Label`,
  `EmptyState`, `PageHeader`, `BrandMark`, `ConfirmDialog`, `toast`, `LocaleSwitcher`) and
  motion from `components/motion/` before creating new visual patterns.
- Use semantic theme tokens (`bg-card`, `text-muted-foreground`, `border-border`,
  `text-primary-300`, `bg-success/10`, etc.) — never hardcoded hex values where a token exists.
- Motion must respect `prefers-reduced-motion`, disable pointer effects on touch, and never
  hide essential content without a no-JS fallback.
- Keep the message content dominant (`.oul-message-text`); avoid decorative pills for states.

## Testing conventions

- Tests live in `tests/unit/` (actions, lib, components, i18n, app routes, helpers) and
  `tests/integration/` (PostgreSQL, gated on `TEST_DATABASE_URL`).
- Helpers: `tests/helpers/fake-db.ts`, `fake-redis.ts`, `fixtures.ts`, `dictionaries.ts`;
  `tests/stubs/empty.ts` aliases `server-only`/`client-only`.
- Vitest config enforces 80% coverage thresholds (lines, functions, branches, statements)
  over `lib/`, `actions/`, `components/`, `i18n/`, `auth.ts`, and selected `app/` metadata routes.
- Add or update tests for every logic change. Run `pnpm test` (and `pnpm test:coverage` for coverage).

## Workflow expectations

When implementing a feature from `03-FEATURES-ROADMAP.md` or `tasks.md`:

1. Check off the schema change first (if any) and run `pnpm contract:emit`.
2. Write the Server Action / Route Handler with the ownership + rate-limit checks
   from this guide.
3. Build the UI, SSR by default, RTL-first, using existing primitives and dictionary keys.
4. Add/update tests under `tests/unit/`.
5. Update `03-FEATURES-ROADMAP.md` (mark it done) and `02-ARCHITECTURE.md` if the
   folder structure changed; update `README.md`/`docs/` if user-facing behavior or design changed.
6. Note in your summary which of the security invariants above the new code enforces.
