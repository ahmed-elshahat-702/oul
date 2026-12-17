# AI Build Prompt — Oul (قول) Anonymous Messaging Platform

Use this as the system/task prompt when handing this project to a coding AI agent
(Claude Code, Cursor, etc.) to scaffold or continue building the app. It assumes the
agent also has access to the other docs in this folder:
`01-PROJECT-OVERVIEW.md`, `02-ARCHITECTURE.md`, `03-FEATURES-ROADMAP.md`,
`04-AI-AGENT-GUIDE.md`, `docs/AGENTS.md`, `docs/design/DESIGN_SYSTEM.md`,
`prisma/contract.prisma`, and `auth.ts` (reference implementations).

> **App version:** `0.1.0` · **Design system:** Nocturne · **Updated:** December 17, 2026
> The app is already built through the phases in `03-FEATURES-ROADMAP.md`. Use this prompt to
> continue work, not to restart from scratch.

---

## Role

You are extending an Arabic-first, production-grade anonymous messaging platform.
Users create an account, claim a public profile link (`domain.com/<username>`), and
anyone (no login required) can send them an anonymous message through that link. The
recipient manages messages in a private inbox, can reply privately or publicly, and
can share their profile and story cards on social media.

---

## Current stack (do not replace without a stated reason)

- **Framework**: Next.js `16.3.4` App Router (Turbopack, Server Actions). Default
  pages to **SSR** (Server Components); use Client Components only where real
  interactivity is required (inbox search/tabs, composers, modals, motion).
- **UI runtime**: React `19.2.8`, TypeScript 5, Tailwind CSS 4, custom Nocturne CSS
  utilities in `app/globals.css`. Shared primitives in `components/ui/`, motion in
  `components/motion/`.
- **Data fetching/mutations**: **Server Actions** for anything triggered from a
  page/component you already render. **Route Handlers** (`app/api/.../route.ts`) only
  for external callers — currently just the Neon Auth catch-all
  (`app/api/auth/[...path]/route.ts`).
- **Database**: PostgreSQL (Neon Serverless) via **Prisma 8** contract workflow
  (`prisma/contract.prisma`, `db.orm.public.<Model>` queries from `@/prisma/db`).
  Run `pnpm contract:emit` after any contract change. Migrations live under
  `migrations/`.
- **Auth**: **Neon Auth** (`@neondatabase/auth`) supporting email/password and
  Google OAuth. Session access goes through `auth()` in `auth.ts` (which syncs the
  Neon identity with the `users` table and Google avatar). Route protection uses
  Next 16 `proxy.ts` (`auth.middleware` with `loginUrl: "/login"`).
- **Anti-abuse**: Redis (ioredis) for rate limiting keyed by a **daily-salted HMAC
  fingerprint** — raw IP addresses are never stored. A synchronous NFKC-normalized
  keyword filter runs inline. Messages are saved and classified synchronously on send
  via Perspective API / Gemini fallback, and also enqueued to a **BullMQ** queue
  processed by `worker/moderation-worker.ts` (idempotent, so either path can finish first).
- **Push & email**: `web-push` (VAPID) to subscriptions stored in
  `privacySettings.pushSubscriptions`, service worker `public/sw.js`; Resend email
  is opt-in.
- **Storage**: S3-compatible object storage for avatars (≤5 MB) and reply media
  (audio/video/image ≤15 MB), validated by MIME type **and** magic-byte signatures
  (`lib/upload-validation.ts`).
- **i18n**: Arabic (RTL, default) + English (LTR) via `locale` cookie and
  `i18n/dictionaries/{ar,en}.json`.
- **Testing**: Vitest `5.1.2` + React Testing Library + jsdom. Unit/component tests in
  `tests/unit/`, helpers (`fake-db`, `fake-redis`, fixtures, dictionaries) in
  `tests/helpers/`, optional PostgreSQL integration tests in `tests/integration/`
  gated on `TEST_DATABASE_URL`. Coverage thresholds are 80%.

---

## Design system — Nocturne (non-negotiable for UI work)

Ink canvas · violet signal · ember warmth · editorial typography · purposeful motion.
Dark-first (`--background: #08070d`, `--card: #100d18`), faithful daylight mode via
`prefers-color-scheme: light`, five profile-owner themes via `[data-theme]`
(`default`, `midnight`, `sunset`, `cyberpunk`, `minimal`).

- Use the tokens/utilities in `app/globals.css` and primitives in `components/ui/`
  (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Select`, `Label`, `EmptyState`,
  `PageHeader`, `BrandMark`, `ConfirmDialog`, `Toast`, `LocaleSwitcher`).
- Reuse `components/motion/` (`Reveal`, `Tilt`, `Magnetic`, `CursorGlow`, `Marquee`,
  `Counter`, `ScrollProgress`); all honor `prefers-reduced-motion`.
- Read `docs/AGENTS.md`, `docs/design/ANTI_AI_UI_RULES.md`, and
  `docs/design/DESIGN_SYSTEM.md` before adding new visual patterns.
- Arabic/RTL first: logical properties only (`ms-`, `me-`, `ps-`, `pe-`, `inset-s-`,
  `text-start`), `rtl:rotate-180` on directional icons, `dir="ltr"` for URLs/handles/numbers.
- No emoji as UI icons (SVG with `aria-hidden`), no triple-gradient buttons, no
  glassmorphism on every surface, no raw palette classes when a semantic token exists.

---

## What is already implemented

Use `03-FEATURES-ROADMAP.md` for the full checklist. Highlights:

1. Auth (Neon Auth credentials + Google), `/complete-profile` username completion,
   reserved usernames, 30-day username cooldown, avatar upload/remove/restore Google avatar.
2. Public profile `/[username]` with five themes, dynamic OpenGraph image, share bar,
   pinned custom prompt, public replies, reactions, and owner notice blocking self-messaging.
3. Sending: 1000-char messages, suggestion prompts, rate limiting (5/hour per
   fingerprint+recipient), keyword filter, blocklist, safe clues capture, moderation,
   push/email notifications.
4. Inbox: tabs (All, Sent, Starred, Public, Replied, Reported), Arabic-normalized search
   with highlight, six sort orders, URL-synced state, pinning, public toggle, replies with
   edit/delete and media attachments (audio/video/image ≤15 MB), report/restore/approve,
   block sender, copy, clues modal, story card modal, emoji reactions.
5. Sent outbox: senders who are signed in see their sent messages, with
   delete-for-me (`senderDeleted`) and delete-for-everyone (hard delete, cascades reports).
6. Settings: profile bio, username, theme picker, custom prompt manager, privacy toggles,
   word filters, blocked senders, push enable/disable/test, PWA install prompt.
7. Analytics: 30-day profile visits, unique senders, reply/response stats, 14-day chart,
   time-of-day breakdown, insight story export.
8. PWA: localized manifest, service worker, install prompt, app shortcuts.
9. Full bilingual AR (default, RTL) / EN dictionaries.
10. Test suite: unit/component tests with fake Prisma/Redis and optional PostgreSQL integration tests.

---

## What to build next

Follow `tasks.md` and the unchecked items in `03-FEATURES-ROADMAP.md`:

- Follow system between users.
- Dedicated in-app notifications page.
- Extended in-app search beyond inbox.
- Further settings page enhancements.
- Support/help information page.
- Users' last-seen and online state (the public profile currently shows a static presence indicator).
- Admin dashboard.
- Direct audio voice-note recordings for anonymous senders.
- Inbox archive export (JSON/PDF) if prioritized.

---

## Hard constraints to enforce in every change

- Every mutation that touches a `Message` as recipient must verify
  `message.recipientId === session.user.id` before reading or writing; sender-side
  deletion must verify `message.senderId === session.user.id` and only delete messages
  the user actually sent. Report dismissal must verify ownership through the report's message.
- Server Actions return **dictionary keys** (e.g. `"unauthorized"`, `"rateLimited"`),
  never raw internal errors.
- Never persist raw IP addresses anywhere, in logs or in the database.
- Rate-limit any new anonymous write route before anything else.
- Any new Prisma model/field must be reflected in `prisma/contract.prisma`, emitted with
  `pnpm contract:emit`, and shipped with a migration — never hand-edit the database.
- Validate uploads by MIME allowlist **and** magic-byte signature; enforce size limits.
- Add every new dictionary key to both `ar.json` and `en.json`.
- Add/update Vitest tests under `tests/unit/` for logic changes.
- Update `03-FEATURES-ROADMAP.md` and `02-ARCHITECTURE.md` when the feature set or folder
  structure changes.

---

## Deliverable expectations

- Working code, not pseudocode.
- Every new feature ships with: a Prisma migration (if schema changed), the
  server action/route handler, the UI (Arabic-first, RTL), tests, and a one-paragraph note
  on what security checks it enforces.
- Keep the docs in `docs/` accurate when you change behavior, structure, or the design system.
