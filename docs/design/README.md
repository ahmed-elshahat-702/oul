# قول — Design System (Nocturne)

This directory contains the design system documentation for **قول (Oul)**, an Arabic-first anonymous messaging platform.

> **Current release:** app `0.1.0` · **Design system:** Nocturne · **Updated:** December 17, 2026

## Purpose

These documents establish a deliberate visual identity for قول — keeping the UI cohesive, distinctive, bilingual, accessible, and resistant to generic AI-generated SaaS patterns.

## Files

| Document | Purpose |
|---|---|
| `DESIGN_SYSTEM.md` | Single source of truth for Nocturne tokens, themes, typography, components, and motion |
| `COMPONENT_RULES.md` | Component library inventory and composition rules |
| `ANTI_AI_UI_RULES.md` | Checklist to prevent generic, noisy interfaces |
| `UI_AUDIT.md` | Post-redesign audit status and remaining polish items |
| `UX_RULES.md` | Interaction design, hierarchy, states, and feedback |
| `ARABIC_RTL_RULES.md` | Arabic typography, RTL logical properties, bilingual behavior |
| `COPY_RULES.md` | Microcopy, voice, and dictionary conventions |

## Design Philosophy

قول should feel like: **youthful, social, slightly mysterious, personal, playful, modern, Arabic-native, confident, memorable**.

قول should NOT feel like: a generic SaaS dashboard, a startup landing page template, an AI-generated admin panel.

The design communicates: *"Someone is saying something about you that you don't know."*

## Brand Identity — Nocturne

> Ink canvas · violet signal · ember warmth · editorial typography · purposeful motion.

- **Canvas**: dark-first ink (`#08070d`) with a faithful daylight mode; profile owners can switch themes
- **Primary**: Signal Violet (`#7c3aed` / `primary-600`) for primary actions and brand moments
- **Accent**: Ember Warmth (`#f8b83c` / `accent-400`) for warm edges, story art, and secondary highlights
- **Typography**: Cairo for Arabic-first UI, Geist Sans for Latin, Geist Mono for numbers/URLs/technical labels
- **Signature surfaces**: `.oul-panel` (gradient rim + deep shadow), `.oul-glass`, `.oul-hairline`, `.oul-grid`, `.oul-noise`
- **Voice**: Direct, casual Egyptian Arabic — not corporate, not childish
- **Visual concept**: secrets, curiosity, discovery — conveyed through atmosphere, typography, and message-focused composition rather than literal illustrations

## Implementation Sources

- Tokens, themes, utilities, keyframes: `app/globals.css`
- Primitives: `components/ui/`
- Motion: `components/motion/`
- Interactive hero demo: `components/landing/message-stage.tsx`
- Bilingual copy: `i18n/dictionaries/ar.json` and `en.json`
- Mandatory agent rules: `docs/AGENTS.md`
