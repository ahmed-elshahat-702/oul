# Project Overview

## What this is

An anonymous messaging platform, conceptually similar to sarhne.com. Any registered
user gets a public link to their profile. Anyone who opens that link — no account
needed — can send them a private, anonymous text message. The recipient reads
messages in a private inbox and can choose to reply, and optionally make that reply
public on their profile.

## Core user journey

1. **Recipient** signs up (email/password or Google), gets a unique `username`, and
   is given a shareable link: `domain.com/<username>`.
2. **Sender** (anonymous, no account) opens that link, writes a message, and submits
   it. No identifying information is requested or stored about them beyond an
   anti-abuse fingerprint.
3. The message passes a fast keyword filter, then a deeper async toxicity check
   before it becomes visible to the recipient.
4. **Recipient** reviews the message in their inbox, and can reply, star, block the
   sender, delete, or report it.
5. If the recipient replies and marks the reply public, it appears on their public
   profile page (without exposing anything about who sent the original message).

## Why the architecture is shaped this way

- **No sender accounts** — the entire value proposition is anonymity, so the
  system is designed around identifying _abuse patterns_ (via fingerprinting) without
  ever identifying _people_.
- **Async moderation** — external toxicity-classification calls are too slow to sit
  in the request/response cycle, so they're offloaded to a queue; the sender gets an
  instant "sent" confirmation, and the recipient only ever sees content that passed
  moderation.
- **SSR-first** — public profile pages and the inbox are read-heavy and benefit from
  server rendering (fast first paint, good SEO for public profiles); client-side
  interactivity is reserved for things that are genuinely interactive (filter/select
  state in the inbox, live counters on the compose box).

## Where to look next

| Doc                      | Purpose                                                                      |
| ------------------------ | ---------------------------------------------------------------------------- |
| `00-AI-BUILD-PROMPT.md`  | Full prompt to hand to an AI coding agent to build/extend this project       |
| `02-ARCHITECTURE.md`     | Tech stack, folder structure, data flow                                      |
| `03-FEATURES-ROADMAP.md` | Phase-by-phase feature breakdown, current status, future differentiators     |
| `04-AI-AGENT-GUIDE.md`   | Conventions and rules an AI agent must follow when writing code in this repo |
| `prisma/contract.prisma` | Source of truth for the database schema                                      |
| `auth.ts`                | Reference Auth.js configuration (Credentials + Google)                       |
