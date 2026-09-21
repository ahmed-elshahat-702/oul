# Features Roadmap

This is the single source of truth for what exists, what's next, and what's a future
differentiator. Update the status column as work lands — don't let this drift from
reality.

## Phase 0 — Planning & design

- [ ] Full database schema (`prisma/contract.prisma`)
- [ ] Wireframes: public profile, send-message form, inbox
- [ ] Stack finalized, environments provisioned

## Phase 1 — Project scaffolding

- [x] Next.js App Router project and base layout
- [x] Prisma contract, emitted artifacts, and initial migration snapshot
- [x] RTL/LTR locale infrastructure

## Phase 2 — Core MVP

- [x] Auth: register/login (Credentials)
- [x] Public profile page (SSR) with shareable link
- [x] Send-message form (no protection layer yet)
- [x] Basic inbox: list + delete

## Phase 3 — Abuse protection

- [x] Fingerprint generation (IP + UA + daily salt, hashed, no raw IP stored)
- [x] Redis-based rate limiting per fingerprint/recipient
- [x] Synchronous keyword filter
- [x] Block sender by fingerprint

## Phase 4 — Moderation & notifications

- [x] BullMQ moderation queue + standalone worker process
- [ ] External toxicity-classification API integration (deferred: to be integrated later)
- [x] Email notification on new (approved) message
- [x] "Reported" view in inbox + manual review action

## Phase 5 — Social layer

- [x] Reply to a message (private or public)
- [x] Public replies shown on the profile page
- [x] One-click share (Web Share API / platform links)
- [x] Suggested-question prompts for senders (reduces blank-box friction)

## Phase 6 — Analytics & privacy

- [x] Visitor/sender counters, peak-time stats for the recipient
- [x] Privacy levels (including a followers-only delivery guard)
- [x] Trust score helper for anonymous senders, derived from fingerprint history

## Phase 7 — Differentiators (ongoing, post-launch)

- [x] Voice/video short-reply storage foundation (Neon Object Storage)
- [x] Full bilingual UI (Arabic RTL primary, English LTR secondary)
- [x] Google auth (see `auth.ts`)
- [ ] Performance: caching public profiles, horizontal scaling of the moderation
      worker under load

## Guide for adding a new feature idea

When a new feature request comes in (from the user or as an AI suggestion), evaluate
it against these questions before scoping it:

1. **Does it touch the anonymity guarantee?** Anything that could let a recipient or
   a third party de-anonymize a sender needs explicit, careful design — don't bolt it
   on casually.
2. **Does it need a schema change?** If yes, it belongs in this file as its own
   checklist item with the migration named, and `02-ARCHITECTURE.md` updated if it
   changes the folder structure.
3. **Does it need real-time behavior?** Most of this app is fine as request/response
   SSR + Server Actions. Only add WebSockets/streaming if a feature genuinely
   requires live updates (e.g. a live inbox counter) — don't introduce that
   complexity speculatively.
4. **Which phase does it belong to?** Add it under the right phase above rather than
   inventing a new "misc" section — keeps the roadmap scannable.
