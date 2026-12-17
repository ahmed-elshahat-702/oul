# Project Overview

> **App version:** `0.1.0` · **Design system:** Nocturne · **Updated:** December 17, 2026

## What this is

**قول (Oul)** is an Arabic-first anonymous messaging platform. Any registered user receives a public profile link (`/<username>`). Anyone who opens that link — no account required — can send them an anonymous message. The recipient reads messages in a private inbox, unlocks safe sender clues, receives web push/email notifications, reacts with emojis, and can reply privately or publish answers to their public profile. Visitors can also react, view public replies, and share the profile or generated story cards.

## Core user journey

1. **Recipient registration & personalization**
   - Signs up via Neon Auth (email/password or Google OAuth with automatic avatar synchronization). Google users without a username are routed to `/complete-profile`.
   - Picks a username (`^[a-zA-Z0-9_]{3,20}$`, reserved names blocked; changes limited to once every 30 days).
   - Customizes bio (≤300 chars), avatar (upload JPG/PNG/WebP/GIF ≤5 MB, remove, or restore Google avatar), profile theme (Nocturne Violet, Midnight Emerald, Warm Sunset, Cyberpunk Neon, Clean Minimal), and optionally pins a Custom Prompt banner ("اسألني عن...").
   - Shareable link `domain.com/<username>` with metadata and a dynamic OpenGraph image for rich social previews.

2. **Sender interaction (zero-account experience)**
   - Visitor opens the public link and sees the owner's avatar, bio, active prompt, public replies, and the composer. The owner visiting their own profile sees a notice with links to the inbox/settings instead of the composer.
   - Visitor types a message (≤1000 chars), taps a suggested prompt, or arrives via a `?prompt=...` link. Prompt submissions are stored with the prompt context prefix `[سؤال: ...]`.
   - No identifying credentials or cookies are required. A daily-salted HMAC fingerprint is derived from request headers/IP for abuse prevention and visit deduplication.
   - At submission, non-identifying **Safe Sender Clues** (device category, browser engine, approximate time-of-day category, country code, recurrence) are cached in Redis with a 30-day TTL.

3. **Multi-tier abuse filtering & moderation**
   - Sliding-window rate limit: 5 messages per hour per fingerprint + recipient (Redis with a 2-second timeout and in-memory fallback).
   - Synchronous NFKC-normalized keyword filter (system `BLOCKED_KEYWORDS` + recipient's word filters).
   - Recipient's blocked-fingerprint list is checked; blocked senders are rejected.
   - Message is saved and moderated synchronously on send (Perspective API, then Gemini fallback; clean approval when neither key is configured). The job is also enqueued on the BullMQ `moderation-queue` for the worker; processing is idempotent.
   - Toxic messages become `flagged` without notifying the recipient. Approved messages trigger Web Push (if subscribed) and optional Resend email (if enabled).

4. **Recipient inbox management & engagement**
   - **Inbox** with tabs **All, Sent, Starred, Public, Replied, Reported**; search normalized for Arabic (tashkeel, alef/taa marbuta/yaa variants) with match highlighting; sorting by newest, oldest, trust (high/low), or length (long/short); state persisted in the URL (`?q=`, `?sort=`, `?tab=`).
   - **Safe Sender Clues**: two-step reveal of coarse hints (device, browser, time of day, country, recurring visitor).
   - **Reactions**: visitors and the owner react with ❤️, 🔥, 😂, 👏, 😮 (Redis hashes with optimistic UI; 25 reactions/min per fingerprint/message; in-memory fallback).
   - **Actions**: star/unstar, pin/unpin to profile, publish/hide reply on profile, copy text, delete (soft delete for the recipient), report with reason, dismiss report / approve flagged message, block sender fingerprint.
   - **Replies**: private or public, with edit/delete and optional audio/video/image attachment up to 15 MB (MIME + magic-byte validated).
   - **Sent outbox**: signed-in senders can review messages they sent, delete them for themselves (`senderDeleted`), or delete for everyone (hard delete, cascading reports).

5. **Viral social loop & analytics**
   - **Story cards**: 9:16 (1080×1920) canvas cards for messages/profiles and analytics insights, in three visual themes (Cosmic Violet, Warm Sunset, Calm Emerald), with preview, share, and download.
   - **Analytics**: 30-day profile visitors (unique per fingerprint/day), unique senders, total messages, reply/response rate, 14-day visit chart, time-of-day breakdown, and peak UTC hour.
   - **Sharing**: Web Share API with WhatsApp/X/Telegram, copy-link, and native-share fallbacks.
   - **PWA**: localized manifest (standalone, shortcuts to Inbox/Settings), service worker, install prompt (Chromium `beforeinstallprompt` + iOS instructions), auto push prompt.

## Why the architecture is shaped this way

- **No sender accounts** — the core value proposition is frictionless anonymity. Abuse prevention relies on daily rotating HMAC fingerprints, not permanent identities.
- **Privacy-preserving clues** — users enjoy guessing who sent a message, but anonymity must be preserved. Clues are coarse categories (e.g., iPhone, Chrome, late night, country) and never expose IPs, full user agents, or exact timestamps.
- **Two Redis connections** — application caching, clues, rate limiting, reactions, and analytics run on a resilient ioredis client with offline queueing enabled (`lib/redis.ts`), while BullMQ uses an isolated connection (`lib/queue.ts`) that satisfies its blocking requirements.
- **SSR-first with progressive enhancement** — public profiles and dashboard shells are server-rendered for fast first paint and SEO. Client components add search, tabs, optimistic actions, and motion. The service worker provides push notifications and PWA behavior.
- **Arabic-first design** — the default locale is Arabic (RTL), with English as a complete secondary locale; all copy lives in dictionaries and the Nocturne design system is tuned for Cairo typography.

## Where to look next

| Doc | Purpose |
| --- | --- |
| `00-AI-BUILD-PROMPT.md` | Full prompt to hand to an AI coding agent to extend this project |
| `02-ARCHITECTURE.md` | Tech stack, folder structure, data flows |
| `03-FEATURES-ROADMAP.md` | Phase-by-phase feature breakdown, current status, future work |
| `04-AI-AGENT-GUIDE.md` | Conventions and rules an AI agent must follow when writing code in this repo |
| `../design/DESIGN_SYSTEM.md` | Nocturne design system: tokens, themes, components, motion |
| `../AGENTS.md` | Mandatory UI/design rules for AI agents |
| `prisma/contract.prisma` | Source of truth for the database schema (Prisma 8) |
| `auth.ts` | Neon Auth session helpers and Prisma 8 profile sync |
