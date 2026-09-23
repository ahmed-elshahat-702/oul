# Project Overview

## What this is

An anonymous messaging platform, conceptually similar to sarhne.com, elevated with modern interactive social features, privacy-preserving hints, and high-performance abuse safeguards. Any registered user receives a public profile link (`/<username>`). Anyone who opens that link — no account required — can send them an anonymous text message. The recipient reads messages in a private inbox, unlocks safe sender clues, receives instant web push notifications, reacts with emojis, and can choose to reply privately or publish answers to their public profile.

## Core user journey

1. **Recipient Registration & Personalization**:
   - Signs up via Neon Auth (email/password or Google OAuth with automatic avatar synchronization).
   - Selects a unique `username`, personalizes profile themes (Sunset, Midnight, Emerald, Rose, Minimalist), and optionally pins a **Custom Prompt** banner ("اسألني عن...").
   - Shareable link generated: `domain.com/<username>`, with dynamic OpenGraph cards for rich social previews.

2. **Sender Interaction (Zero-Account Experience)**:
   - Visitor opens the public link. They see the user's bio, custom prompt banner, and recent public Q&As.
   - Visitor types a message or taps a suggested prompt.
   - No identifying credentials or cookies are stored. A daily-salted HMAC fingerprint is calculated for abuse prevention.
   - At submission, non-identifying **Safe Sender Clues** (device type, browser engine, approximate time category, and country code) are cached in Redis with a 30-day expiration.

3. **Multi-Tier Abuse Filtering & Moderation**:
   - Instant rate-limiting check in Redis (sliding window per fingerprint/recipient).
   - Real-time keyword filter (system blocklist + user's custom filter words).
   - Passed messages are saved with `status = "pending"` and enqueued in BullMQ.
   - Automated moderation worker analyzes content via Perspective API / Gemini AI.
   - Upon approval, the message status is updated to `approved` and a **Web Push Notification** is immediately dispatched to the recipient's devices.

4. **Recipient Inbox Management & Engagement**:
   - Recipient accesses their inbox (SSR-powered with client-side filter tabs).
   - **Safe Sender Clues**: Recipient can inspect the safe sender hints drawer to see device type, sending hour, country, and whether the sender is a recurring visitor.
   - **Interactive Emoji Reactions**: Recipient and visitors can react to messages (❤️, 😂, 😮, 😢, 🔥, 👍) with animated counts stored in Redis hashes.
   - **Actions**: Recipient can star, delete, report, or permanently block the sender's fingerprint.
   - **Replies**: Recipient can reply privately or mark the reply public so it displays on their public profile page.

5. **Viral Social Loop & Analytics**:
   - **Social Insights Story Mode**: Recipient can open a full-screen story experience summarizing message statistics, top reactions, and interaction hours to download or share directly to Instagram, Snapchat, or WhatsApp stories.
   - **PWA Experience**: Users can install Oul directly to their smartphone home screen with native push alerts.

## Why the architecture is shaped this way

- **No sender accounts** — the core value proposition is frictionless anonymity. Abuse prevention relies on daily rotating HMAC fingerprints, not permanent identities.
- **Privacy-preserving clues** — users love guessing who sent a message, but true anonymity must be preserved. Clues expose coarse categorization (e.g. "iPhone 📱", "Late night 🌙", "Saudi Arabia 🇸🇦") without leaking IPs, exact timestamps, or unique hardware IDs.
- **Dedicated Redis layers** — standard caching, clues, rate-limiting, and emoji reactions run on a resilient ioredis client with offline queueing enabled (`enableOfflineQueue: true`), while BullMQ background queues use isolated queue connections to prevent connection blocking.
- **SSR-first with Progressive Web App** — public profile pages and the inbox shell are server-rendered for rapid first paint and SEO. The Service Worker provides instant web push notifications and offline fallbacks.

## Where to look next

| Doc                      | Purpose                                                                      |
| ------------------------ | ---------------------------------------------------------------------------- |
| `00-AI-BUILD-PROMPT.md`  | Full prompt to hand to an AI coding agent to build/extend this project       |
| `02-ARCHITECTURE.md`     | Tech stack, folder structure, data flow                                      |
| `03-FEATURES-ROADMAP.md` | Phase-by-phase feature breakdown, current status, future differentiators     |
| `04-AI-AGENT-GUIDE.md`   | Conventions and rules an AI agent must follow when writing code in this repo |
| `prisma/contract.prisma` | Source of truth for the database schema (Prisma 8)                           |
| `auth.ts`                | Neon Auth session helpers and Prisma 8 integration                           |

