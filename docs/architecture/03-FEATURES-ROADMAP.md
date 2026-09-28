# Features Roadmap

This is the single source of truth for what exists, what's next, and what's a future
differentiator. Update the status column as work lands — don't let this drift from
reality.

## Phase 0 — Planning & design

- [x] Full database schema (`prisma/contract.prisma`)
- [x] Wireframes: public profile, send-message form, inbox
- [x] Stack finalized, environments provisioned (Neon PostgreSQL, Upstash Redis, Neon Auth)

## Phase 1 — Project scaffolding

- [x] Next.js App Router project and base layout
- [x] Prisma 8 contract, emitted artifacts, and initial migration snapshot
- [x] RTL/LTR locale infrastructure (Arabic primary, English secondary)

## Phase 2 — Core MVP

- [x] Auth: register/login with Neon Auth (Credentials & Google OAuth)
- [x] Public profile page (SSR) with shareable link
- [x] Send-message form with responsive UX
- [x] Basic inbox: list, filter, and delete

## Phase 3 — Abuse protection

- [x] Fingerprint generation (IP + UA + daily salt, hashed, no raw IP stored)
- [x] Redis-based sliding-window rate limiting per fingerprint/recipient
- [x] Synchronous keyword filter (system blocklist + user custom words)
- [x] Block sender by fingerprint with instant message isolation

## Phase 4 — Moderation & notifications

- [x] BullMQ moderation queue + standalone worker process
- [x] AI toxicity-classification integration (Perspective API & Gemini AI fallback)
- [x] Web Push notifications via Service Worker (`public/sw.js` + VAPID)
- [x] Email notification system on new approved messages (Resend)
- [x] "Reported" view in inbox + manual review action

## Phase 5 — Social layer & engagement

- [x] Reply to a message (private or public)
- [x] Public replies shown on the profile page
- [x] One-click share (Web Share API / platform links)
- [x] Suggested-question prompts for senders (reduces blank-box friction)
- [x] **Interactive Emoji Reactions**: Visitors and recipients react with ❤️, 😂, 😮, 😢, 🔥, 👍 (Redis-backed atomic counters with optimistic UI)
- [x] **Custom Profile Prompts**: Pinned topic banners ("اسألني عن...") managed by user
- [x] **Dynamic Social Cards**: Automated OpenGraph preview card generation for viral social sharing
- [x] **Sent Messages Outbox**: Authenticated users can view messages they sent to other profiles, delete for themselves only or for everyone, while recipient deletes are soft-deletes preserving the sender's outbox view.

## Phase 6 — Analytics, privacy & safe sender clues

- [x] Visitor/sender counters, peak-time stats for the recipient
- [x] Privacy levels (including a followers-only delivery guard)
- [x] Trust score helper for anonymous senders, derived from fingerprint history
- [x] **Safe Sender Clues**: Non-identifying device category, browser engine, sending hour, country code, and recurrence frequency cached in Redis for 30 days
- [x] **Social Insights Story Mode**: Full-screen Instagram/Snapchat-style visual analytics story for sharing on social media
- [x] **Profile Themes**: Customizable color palettes (Classic, Sunset, Midnight, Emerald, Rose, Minimalist)

## Phase 7 — Platform maturity & differentiators

- [x] Neon Auth migration with Google profile avatar synchronization
- [x] Progressive Web App (PWA) manifest, service worker, and mobile home-screen install prompt
- [x] Decoupled Redis architecture: dedicated BullMQ queue connection vs. resilient application caching with offline queueing
- [x] Voice/video short-reply storage foundation (Neon Object Storage / S3)
- [x] Full bilingual UI (Arabic RTL primary, English LTR secondary)
- [ ] Direct audio voice-note recordings for anonymous senders
- [ ] Public message wall & pinned favorite replies
- [ ] Export inbox archive to JSON / PDF

## Guide for adding a new feature idea

When a new feature request comes in (from the user or as an AI suggestion), evaluate
it against these questions before scoping it:

1. **Does it touch the anonymity guarantee?** Anything that could let a recipient or
   a third party de-anonymize a sender needs explicit, careful design — don't bolt it
   on casually. Sender clues must remain coarse and non-identifying.
2. **Does it need a schema change?** If yes, it belongs in this file as its own
   checklist item with the migration named, and `02-ARCHITECTURE.md` updated if it
   changes the folder structure.
3. **Does it need real-time behavior?** Most of this app is fine as request/response
   SSR + Server Actions. Only add WebSockets/streaming if a feature genuinely
   requires live updates — don't introduce that complexity speculatively.
4. **Which phase does it belong to?** Add it under the right phase above rather than
   inventing a new "misc" section — keeps the roadmap scannable.
