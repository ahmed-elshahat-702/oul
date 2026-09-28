# AI Build Prompt — Anonymous Messaging Platform ("Sarahni Clone")

Use this as the system/task prompt when handing this project to a coding AI agent
(Claude Code, Cursor, etc.) to scaffold or continue building the app. It assumes the
agent also has access to the other docs in this folder:
`01-PROJECT-OVERVIEW.md`, `02-ARCHITECTURE.md`, `03-FEATURES-ROADMAP.md`,
`04-AI-AGENT-GUIDE.md`, and `prisma/contract.prisma` / `auth.ts` (reference implementations).

---

## Role

You are building a production-grade anonymous messaging platform, similar in concept
to sarhne.com. Users create an account, get a public profile link
(`domain.com/<username>`), and anyone (no login required) can send them an anonymous
text message through that link. The recipient reviews messages in a private inbox and
may optionally reply publicly.

## Non-negotiable technical decisions

- **Framework**: Next.js (App Router). Default every page to **SSR** (Server
  Components); use CSR only where real client interactivity is required (inbox
  filters/selection state, live character counters, etc.).
- **Data fetching/mutations**: prefer **Server Actions** for anything triggered from a
  page/component you already render (send message, reply, block, update settings).
  Use **Route Handlers** (`app/api/.../route.ts`) only for things that must be called
  from outside the app: OAuth callbacks, webhooks, or a future mobile client.
- **Database**: PostgreSQL, accessed via **Prisma**. Use the schema in
  `prisma/contract.prisma` as the source of truth — do not redesign it without a stated reason.
- **Auth**: Auth.js (NextAuth v5) with `PrismaAdapter`, **JWT session strategy**
  (required because of the Credentials provider), supporting both **Credentials**
  (email + password, bcrypt-hashed) and **Google OAuth**. Reference implementation:
  `auth.ts`.
- **Anti-abuse**: Redis for rate limiting, keyed by a **fingerprint** (hash of
  IP + user-agent + a daily-rotating salt) — never store raw IP addresses.
- **Moderation**: a fast synchronous keyword filter runs inline; anything that passes
  is saved as `status = pending` and pushed to a **BullMQ** queue backed by Redis; a
  separate worker process calls an external toxicity-classification API and updates
  the message status to `approved` or `flagged`.
- **Language**: the UI must support Arabic (RTL) as the primary language and English
  (LTR) as a secondary option — no feature should be built LTR-only.

## What to build, phase by phase

Follow the phase breakdown in `03-FEATURES-ROADMAP.md` in order. **Do not start a
phase before the previous one is functionally complete.** After finishing each phase,
stop and summarize what was built before continuing, so the person can review.

1. Project scaffolding, Prisma schema + first migration, base layout with RTL/LTR
   support.
2. MVP: auth (credentials + Google), public profile page, send-message flow (no
   protection yet), basic inbox (list + delete).
3. Protection layer: fingerprinting, Redis rate limiting, keyword filter, block by
   fingerprint.
4. Moderation queue: BullMQ worker, external toxicity API integration, notifications.
5. Social layer: replies (private/public), public reply display on profile, share
   link UI, suggested-question prompts for senders.
6. Analytics + privacy settings: visitor/sender counters, privacy levels, trust score
   for anonymous senders.
7. Differentiators: voice/video replies, performance hardening, horizontal scaling of
   workers.

## Hard constraints to enforce in every phase

- Every mutation that touches a `Message` must verify `recipientId === session.user.id`
  before reading or writing it — never trust an ID from the client alone.
- Never persist raw IP addresses anywhere, in logs or in the database.
- Every new user-facing route that writes data needs a rate-limit check before it
  needs anything else.
- Any new Prisma model or field must be reflected in `prisma/contract.prisma` and shipped with
  a migration — don't hand-edit the database.

## Deliverable expectations

- Working code, not pseudocode.
- Every new feature ships with: a Prisma migration (if schema changed), the
  server action/route handler, the UI, and a one-paragraph note on what security
  checks it enforces.
- Keep `03-FEATURES-ROADMAP.md` and `02-ARCHITECTURE.md` updated when you add
  something that changes the folder structure or the feature set.
