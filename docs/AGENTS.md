# AGENTS.md — قول (Oul)

This file defines rules that AI coding agents MUST follow when modifying this project.

> **Current version:** 0.1.0 · **Design system:** Nocturne (see `docs/design/DESIGN_SYSTEM.md`) · **Updated:** December 17, 2026

---

## Product Identity

**قول (Oul)** is an Arabic-first anonymous messaging platform. Users create profiles and share links (`/<username>`) to receive anonymous messages. The product is social, personal, youthful, and slightly mysterious.

### The Core Concept
"Someone is saying something about you that you don't know."

This concept drives the **Nocturne** design language: *ink canvas · violet signal · ember warmth · editorial typography · purposeful motion*. It should feel like discovery and quiet intimacy, not a corporate dashboard.

---

## Critical Rules

### 1. Do NOT Rebuild Existing Functionality
- Never rewrite a working component from scratch
- Make targeted edits to existing files
- Preserve all business logic, routes, authentication, and data fetching

### 2. Inspect Before Modifying
- Read the existing code before making changes
- Understand the component's purpose, props, and state
- Check how the component is used across the app

### 3. Reuse Before Creating
- Check `components/ui/`, `components/motion/`, and product components before creating new ones
- Check the design system docs at `docs/design/` before making visual decisions
- Extend existing patterns rather than inventing new ones
- All user-facing strings must use both `i18n/dictionaries/ar.json` and `en.json` (TypeScript types come from the dictionaries)

### 4. Avoid Generic AI UI
Before adding any visual element, ask:
1. Does this need to be a card?
2. Does this need rounded corners?
3. Does this need a gradient?
4. Does this need a shadow?
5. Does this need a badge?
6. Does this need an icon?
7. Does this need a pill?
8. Does this make the product look more generic?

See `docs/design/ANTI_AI_UI_RULES.md` for the complete checklist.

---

## Design Rules (Nocturne)

### Colors
- Canvas is dark-first: `--background: #08070d`, `--background-deep: #050409`, `--card: #100d18`, `--elevated: #181322`, `--muted: #1a1624`, `--border: #292335`
- Signal violet primary: `primary-600: #7c3aed`; light accents use `primary-300/400`
- Ember accent: `accent-400: #f8b83c`; use sparingly for secondary highlights and warm edges
- Semantic tokens: success `#2dd4a7`, warning `#f5a524`, error/destructive `#fb5a5a`, info `#60a5fa`
- Light mode is a faithful light token set via `prefers-color-scheme: light`; five profile themes (`midnight`, `sunset`, `cyberpunk`, `minimal`, plus the default) override tokens via `[data-theme="..."]` on the public profile
- Do NOT use raw Tailwind color palette classes for new surfaces/text when a semantic/theme token exists
- Maximum 2 accent colors per screen; primary remains the single most important action

### Typography
- Arabic: Cairo (primary) — `var(--font-cairo)`
- Latin: Geist Sans — `var(--font-geist-sans)`
- Monospace: Geist Mono — `var(--font-geist-mono)`
- Message content uses `.oul-message-text` (`text-base`/17px, 1.7 line height) and is the most readable text on screen
- Use weight and size to create hierarchy; avoid making every heading `font-extrabold text-3xl`

### Spacing
- Use Tailwind's default 4px scale (multiples of 4)
- Avoid arbitrary fractional values like `p-3.5`, `gap-2.5`, `mb-1.5` where a clean step exists; existing legacy usages are tolerated during targeted edits

### Border Radius
- Controls/inputs/buttons: `rounded-xl` (`--radius-xl: 0.875rem`) or `rounded-lg` for compact controls
- Cards: `rounded-2xl` (`--radius-2xl: 1.25rem`)
- Signature panels/hero/modals: `rounded-3xl` (`--radius-3xl: 1.75rem`) / `.oul-panel` (1.5rem)
- Avatars and status dots: `rounded-full` ONLY
- Story-card mockups/cards may use `rounded-4xl` as an intentional share-art treatment

### Shadows
- Default: no shadow or `shadow-oul-sm`
- Signature cards/panels: `shadow-oul`
- Floating nav/dropdowns: `shadow-oul` / `shadow-oul-lg`
- Modals/toasts: `shadow-oul-lg`
- Use the custom elevation tokens (`--shadow-oul-sm`, `--shadow-oul`, `--shadow-oul-lg`), not raw huge Tailwind shadows

### Buttons
- Use `Button` from `components/ui`:
  - primary: `bg-primary-600 hover:bg-primary-500 text-white` + soft violet glow shadow
  - accent: `bg-accent-400 text-[#2a1700] hover:bg-accent-300`
  - secondary: `bg-muted border border-border/70`
  - outline: `bg-card/50 border border-border`
  - ghost: `text-muted-foreground hover:bg-muted/60`
  - danger: `bg-destructive text-white`
- Do NOT use triple purple/pink gradient buttons
- Add `.sheen` only to primary conversion CTAs

---

## Banned Patterns

| Pattern | Replacement |
|---|---|
| `bg-linear-to-r from-primary-600 via-purple-600 to-pink-600` on buttons | `bg-primary-600` (or `Button variant="primary"`) |
| `rounded-3xl` used indiscriminately on every card | `rounded-2xl` cards; `oul-panel`/`rounded-3xl` reserved for signature surfaces |
| `shadow-xl shadow-primary-600/30` generic button shadows | Soft `shadow-oul-sm` or built-in Button styles |
| Glassmorphism (`backdrop-blur-xl bg-card/75`) on every surface | Solid `bg-card`; glass only on sticky headers, toasts, modals, or overlays |
| Decorative `animate-ping` dots | Only the `.live-dot` presence motif where it carries meaning |
| Emoji as UI icons (🔒, 📸, 📊) | Inline SVG icons with `aria-hidden` |
| Unbounded `blur-3xl` glow blobs on every section | Ambient `.oul-aurora` / CursorGlow confined to hero, empty states, or share art |
| Triple gradient text everywhere | `.oul-gradient-text` for hero highlight / brand moments only |
| Hover-lift + colored shadow + scale on every card | Subtle border tint + `shadow-oul` on interactive cards only |
| Animation ignoring user preference | Always respect `prefers-reduced-motion` and no-JS fallbacks |

---

## RTL Rules

- Use logical properties: `ms-`, `me-`, `ps-`, `pe-`, `inset-s-`, `inset-e-`, `text-start`, `border-s`, `start-`
- Do NOT use `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right` in new code
- Directional icons must include `rtl:rotate-180` (or equivalent RTL handling)
- URLs, emails, usernames, code, and timestamps use `dir="ltr"`
- Arabic is default (`i18n/config.ts`), English is secondary; additional locales are not currently supported

---

## Responsive Rules

- Mobile-first: design for 360px, then scale up
- Touch targets: minimum 44x44px on mobile controls
- No horizontal overflow
- Test at: 360, 375, 390, 412, 768, 1024, 1280+
- Arabic text wrapping must be tested; use `text-balance` / `text-pretty` where helpful

---

## Accessibility Rules

- All interactive elements must have visible focus states (`:focus-visible` uses `var(--ring)`)
- Use semantic HTML (`button`, `a`, `nav`, `main`, `article`, `dialog` roles for modals)
- All images need `alt` text; all icon buttons need `aria-label`
- Modals close on Escape and trap/restore body scroll appropriately
- Maintain WCAG AA contrast ratios
- Motion: skip/disable pointer effects on touch; honor `prefers-reduced-motion`; content must remain visible without JS (see `.reveal`/`@media (scripting: none)`)

---

## Engineering Conventions

- Next.js 16 App Router, React 19, TypeScript 5, Tailwind CSS 4
- Server Actions by default; Route Handlers only for external callers (Neon Auth catch-all, etc.)
- Prisma 8 contract at `prisma/contract.prisma`; run `pnpm exec prisma contract emit` after schema changes
- Redis: use `import { redis } from "@/lib/redis"` for app cache/reactions/clues; never reuse the BullMQ connection (`lib/queue.ts`) for general commands
- Add every new dictionary key to both `ar.json` and `en.json`
- Add or update Vitest tests under `tests/unit/` for logic changes (helpers: `tests/helpers/fake-db.ts`, `fake-redis.ts`; coverage thresholds 80%)
- Reuse existing product components before adding new ones; keep the landing page, dashboard, public profile, and settings visually consistent

---

## File References

- Design System: `docs/design/DESIGN_SYSTEM.md`
- UI Audit: `docs/design/UI_AUDIT.md`
- Component Rules: `docs/design/COMPONENT_RULES.md`
- UX Rules: `docs/design/UX_RULES.md`
- Arabic/RTL: `docs/design/ARABIC_RTL_RULES.md`
- Copy Rules: `docs/design/COPY_RULES.md`
- Anti-AI UI: `docs/design/ANTI_AI_UI_RULES.md`
- Architecture: `docs/architecture/01-PROJECT-OVERVIEW.md`, `02-ARCHITECTURE.md`, `03-FEATURES-ROADMAP.md`, `04-AI-AGENT-GUIDE.md`
