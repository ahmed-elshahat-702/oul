# Design System — Nocturne (قول)

Single source of truth for tokens, themes, components, and motion. Implemented in `app/globals.css` and `components/ui/`.

> App version `0.1.0` · Updated December 17, 2026

---

## 1. Identity

**Nocturne** is an intimate, cinematic identity for anonymous conversation:
**ink canvas · violet signal · ember warmth · editorial typography · purposeful motion.**

- Dark-first, with a faithful daylight mode via `prefers-color-scheme: light`.
- Five profile-owner themes override semantic tokens through `[data-theme="..."]`.
- The message is the hero: `.oul-message-text` is always the most readable text on screen.
- Motion is subtle, pointer-aware, and disabled when `prefers-reduced-motion` is set.
- A whisper of film grain (`body::after`, `--grain-opacity`) makes flat surfaces feel printed.

---

## 2. Color Tokens

All tokens live in `app/globals.css` and are bridged into Tailwind via `@theme inline`.

### Light / Dark Canvas

| Token | Dark (default) | Light | Usage |
|---|---|---|---|
| `--background` | `#08070d` | `#f8f6fc` | Page canvas |
| `--background-deep` | `#050409` | `#efebf7` | Deep wells / footer |
| `--foreground` | `#f5f2ff` | `#16101f` | Primary text |
| `--card` | `#100d18` | `#ffffff` | Cards, panels |
| `--elevated` | `#181322` | `#fbfaff` | Raised surfaces, menus, chips |
| `--muted` | `#1a1624` | `#f1edf8` | Secondary surfaces, hover fills |
| `--muted-foreground` | `#9c95b0` | `#6b6280` | Secondary text |
| `--subtle-foreground` | `#6f6884` | `#8b829d` | Metadata, captions |
| `--border` | `#292335` | `#e5dff0` | Default borders/dividers |
| `--border-strong` | `#3a3149` | `#d3c9e4` | Emphasized borders |
| `--input` | `#14101d` | `#f4f0fa` | Input backgrounds |
| `--ring` | `#a78bfa` | `#7c3aed` | Focus ring |

In light mode `--primary` becomes `#6d28d9` so solid primary buttons keep AA contrast on white.

### Signal Violet (Primary)

| Token | Value | Usage |
|---|---|---|
| `primary-600` | `#7c3aed` | Primary actions, solid buttons, active states |
| `primary-500` | `#8b5cf6` | Hover, highlights, ambient glow |
| `primary-400` | `#a77dff` | Icons/active text on dark, focus accents |
| `primary-300` | `#bf9dff` | Eyebrows, links, active labels |
| `primary-200` | `#d8c4ff` | Soft accent text |
| `primary-950` | `#2e1065` | Deep violet atmosphere |

Full scale: `primary-50` through `primary-950`. `--primary` aliases `primary-600` in dark mode.

### Ember Warmth (Accent)

| Token | Value | Usage |
|---|---|---|
| `accent-300` | `#fdca5c` | Warm labels, gradient edges |
| `accent-400` | `#f8b83c` (`--accent`) | Accent button, warm highlights |
| `accent-500` | `#ee9d1d` | Hover/ambient warm glow |

Full scale: `accent-50` through `accent-950`.

### Semantic

| Token | Value | Usage |
|---|---|---|
| `success` | `#2dd4a7` | Success, high trust, presence dot |
| `warning` | `#f5a524` | Warnings, starred, low trust |
| `error` / `destructive` | `#fb5a5a` | Errors, destructive actions |
| `info` | `#60a5fa` | Informational states |

Semantic colors are fixed in `@theme inline` (not theme-swapped), so they stay legible on every profile theme.

### Compatibility Neutrals
`navy-50` … `navy-950` remain mapped for legacy classes, with `navy-800 = #292335`, `navy-900 = #181322`, `navy-950 = #0b0910`.

> **Rule:** Primary violet marks the single most important action or brand moment. Ember accent is secondary. At most two accent colors should compete on one screen. Never use raw palette classes for new surfaces when a semantic token exists.

---

## 3. Profile-Owner Themes

Applied via `data-theme` on the public profile layout/page; each theme owns its surfaces so it is independent of the visitor's system color scheme. `default` sets no attribute (the base Nocturne tokens apply).

| Theme | ID | Mood | Primary | Background / Card |
|---|---|---|---|---|
| Nocturne Violet | `default` | Signature look | `#7c3aed` | `#08070d` / `#100d18` |
| Midnight Emerald | `midnight` | Deep emerald | `#10b981` | `#020908` / `#071a16` |
| Warm Sunset | `sunset` | Warm & inviting | `#f43f5e` | `#140806` / `#22100a` |
| Cyberpunk Neon | `cyberpunk` | Futuristic fuchsia | `#d946ef` | `#04010c` / `#100424` |
| Clean Minimal | `minimal` | Light monochrome | `#18181b` | `#fbfbfa` / `#ffffff` |

Each theme also overrides `--elevated`, `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, the full `primary-*` scale, and `--accent` (`#fbbf24` for midnight/sunset, `#22d3ee` for cyberpunk, `#b45309` for minimal). Logo swap rules exist for `.theme-logo-light` / `.theme-logo-dark` so the brand stays crisp on every theme.

Theme picker labels come from `dict.settings.profileThemes` and `components/theme-picker.tsx` (`PROFILE_THEMES`) renders a miniature realistic preview of each. Story cards have their own three canvas themes (Cosmic Violet, Warm Sunset, Calm Emerald).

---

## 4. Typography

### Font Stack
- **Arabic (primary):** Cairo — `var(--font-cairo)`, weights via Google Fonts, subsets `arabic`, `latin`
- **Latin:** Geist Sans — `var(--font-geist-sans)`
- **Monospace:** Geist Mono — `var(--font-geist-mono)`
- `--font-sans: var(--font-cairo), var(--font-geist-sans), ...`
- `--font-mono: var(--font-geist-mono), ...`

### Scale in Practice

| Role | Classes | Notes |
|---|---|---|
| Hero H1 | `text-[clamp(2.5rem,6vw,4.35rem)] font-bold leading-[1.04]` | Landing hero, `text-balance` |
| Page title | `text-[27px] sm:text-[33px] font-bold tracking-[-0.02em]` | `PageHeader` |
| Section H2 | `text-2xl`–`text-[2.85rem] font-bold tracking-tight` | Landing sections |
| Card title | `text-base sm:text-lg font-semibold tracking-tight` | `CardTitle` |
| Eyebrow | `text-[12px] font-medium text-primary-300` | `CardEyebrow`, `PageHeader` eyebrow |
| Body | `text-sm leading-relaxed text-muted-foreground` | Supporting copy |
| Message content | `.oul-message-text` → `1.0625rem / 1.7` | Highest priority, `white-space: pre-wrap` |
| Metadata | `text-[10px]`–`text-xs text-muted-foreground/subtle-foreground font-mono` | Dates, counters, URLs |
| Buttons | `text-sm font-semibold` (or `Button` sizes) | `Button` handles hierarchy |

> Arabic body text must remain at least `text-sm` with `leading-relaxed`. Do not apply `tracking-wide` to Arabic.

---

## 5. Spacing, Radius, Elevation

### Spacing
Base unit `4px`. Component padding commonly `p-5 sm:p-6`; controls `px-4 py-2.5` / `px-3.5 py-3`; section rhythm `py-16`–`py-28`. Prefer standard scale steps; avoid arbitrary values unless part of an intentional clamp.

### Radius

| Class / Token | Value | Usage |
|---|---|---|
| `rounded-lg` | 0.5rem | Compact controls, chips, icons |
| `rounded-xl` | `--radius-xl: 0.875rem` | Buttons, inputs, medium panels |
| `rounded-2xl` | `--radius-2xl: 1.25rem` | Cards, dialogs, message cards |
| `rounded-3xl` | `--radius-3xl: 1.75rem` | Signature panels, large modals |
| `.oul-panel` | 1.5rem | The signature surface |
| `rounded-4xl` | 2rem | Reserved for story-card/share art |
| `rounded-full` | 9999px | Avatars, status dots, reaction pills only |

### Elevation

| Token | Value / intent | Usage |
|---|---|---|
| `--shadow-oul-sm` | inner top light + soft down shadow | Default cards |
| `--shadow-oul` | inner light + deep ambient shadow | Signature panels, menus, featured cards |
| `--shadow-oul-lg` | inner light + very deep shadow | Modals, toasts, mobile dock |
| `--glow-signal` | violet ring + ambient glow | Reserved for signal moments (hero, live states) |

Do not scatter raw `shadow-2xl` or colored shadows; primary CTAs may carry the soft violet glow built into `Button variant="primary"`.

---

## 6. Signature Utilities (globals.css)

| Class | Purpose |
|---|---|
| `.oul-panel` | Signature surface: subtle top light, gradient rim (`::before`), deep shadow |
| `.oul-card` | Plain tokenized card surface (bg-card, border, radius, shadow-oul-sm) |
| `.oul-glass` | Translucent card with saturated blur — headers, overlays, toasts only |
| `.oul-hairline` | 1px gradient divider line |
| `.oul-divider` | Plain 1px top border divider |
| `.oul-grid` | Faint 72px grid with radial mask — hero/empty states |
| `.oul-noise` / `.oul-aurora` | Film grain overlay; drifting violet/ember atmosphere (landing/hero) |
| `.oul-gradient-text` / `.oul-text-glow` | Violet→lavender→warm brand gradient text; soft text glow — hero highlight only |
| `.oul-message-text` | Canonical anonymous message typography |
| `.oul-quote` | Editorial quotation treatment for profile replies |
| `.oul-signal` | Concentric "signal" pulse motif (children animate with 2s/4s delays) |
| `.sheen` | Pointer hover light sweep for primary CTAs (RTL-aware) |
| `.link-draw` | Underline that draws from inline-start |
| `.live-dot` | Presence dot with soft pulse ring (meaningful presence only) |
| `.shimmer` | Skeleton loading shimmer |
| `.reveal` / `.reveal-left` / `.reveal-right` (with `data-visible`) | IntersectionObserver entrance; hidden state blur+`translateY`; no-JS fallback reveals |
| `.tilt` / `.tilt-inner` / `.magnetic` | JS-driven pointer transforms (variables `--rx/--ry`, `--mx/--my`) |
| `.float-slow` / `.float-slower` | Gentle floating for decorative chips/story art |
| `.rim-spin` | Animated conic rim for special cards |
| `.caret` | Typing caret for the landing demo |
| `.marquee` / `.marquee-reverse` | Infinite ribbon motion (RTL variant uses `oul-marquee-rtl`) |
| `.snap-x` / `.snap-item` | Horizontal snap strips (tab rows, carousels) |
| `.scrollbar-none` | Hide scrollbars on horizontal tab strips |
| `.stagger > *` | Staggered entrance delays for the first 8 children |
| `.page-enter`, `.anim-fade`, `.anim-scale-in`, `.anim-slide-up`, `.anim-toast`, `.anim-pop`, `.anim-draw` | Entrance/micro-interaction animations |

---

## 7. Component System

### UI Primitives — `components/ui/`
Exported from `components/ui/index.ts` (except where noted):
- **Button** — variants: `primary | accent | secondary | outline | ghost | danger`; sizes: `sm | md | lg | icon | icon-sm`; active scale `0.98`, focus ring, disabled opacity 40%.
- **Card** — `rounded-2xl border border-border/70 shadow-oul-sm`, optional `glass`; subcomponents `CardHairline`, `CardHeader`, `CardEyebrow`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.
- **Badge** — variants `neutral | primary | accent | success | warning | danger | info`; `rounded-md`, `text-[10.5px]` compact labels (avoid as decoration).
- **Field** — `Input`, `Textarea`, `Select`, `Label` with `rounded-xl border-border/70 bg-input/80` and focus rings.
- **EmptyState** — grid + glow backdrop, optional SVG icon, title, description, action.
- **PageHeader** — eyebrow, H1, description, optional icon and action.
- **BrandMark** — inline SVG speech bubble with voice waveform in a rounded adaptive container; sizes `sm | md | lg`; optional `label` for the accessible name.
- **ConfirmDialog** — default import from `components/ui/confirm-dialog`; portal modal with Escape close, destructive/neutral states, loading state.
- **Toast** — `ToastProvider` from `components/ui/toast`, plus `toast.success/error/info/warning()` and `useToast()`; ARIA region, lifetime filament.
- **LocaleSwitcher** — default import from `components/ui/locale-switcher`; segmented `ar`/`en` control that writes the `locale` cookie and refreshes.

### Motion Primitives — `components/motion/`
- `Reveal` — intersection reveal wrapper (`as`, `delay`, `y`, `once`, `threshold`).
- `Tilt` — pointer tilt card with optional glare.
- `Magnetic` — pointer-following wrapper for CTAs (`strength`).
- `CursorGlow` — quiet radial spotlight inside a positioned hero section.
- `Marquee` — infinite ribbon (duplicate pass `aria-hidden`, pauses on hover, RTL-aware).
- `Counter` — eased number count-up using `Intl.NumberFormat` on visibility.
- `ScrollProgress` — 2px reading filament pinned to viewport top.

### Product Components
`MessageCard`, `SentMessageCard`, `InboxClient`, `InboxRefreshButton`, `SendMessageForm`, `EmojiReactions`, `SenderCluesModal`, `CustomPromptBanner`, `CustomPromptManager`, `ThemePicker`, `StoryCardModal`, `InsightsStoryModal`, `AnalyticsStoryButton`, `ProfileShareBar`, `ShareProfile`, `CopyButton`, `ProfileNotFound`, `SettingsClient`, `DashboardHeader`, `PushNotificationToggle`, `AutoPushPrompt`, `InstallPrompt`, `SWRegister`, `MessageStage`.

---

## 8. Motion Choreography

| Token | Value |
|---|---|
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `--ease-in-out-soft` | `cubic-bezier(0.65, 0, 0.35, 1)` |
| `--dur-fast` / `--dur-base` / `--dur-slow` | `160ms` / `260ms` / `520ms` |
| Tailwind `--ease-apple` | `cubic-bezier(0.16, 1, 0.3, 1)` |

Utility animations: `.page-enter`, `.anim-fade`, `.anim-scale-in`, `.anim-slide-up`, `.anim-toast`, `.anim-pop`, `.anim-draw`, `.stagger`. Hover/press feedback uses `active:scale-[0.98]` and color transitions; avoid continuous decorative motion.

**Reduced motion:** `@media (prefers-reduced-motion: reduce)` collapses animation/transition durations, disables aurora/float/rim/marquee animations, and forces reveals visible. JS motion components check `matchMedia("(prefers-reduced-motion: reduce)")` and skip pointer effects. Content must remain visible when scripting is unavailable (`@media (scripting: none)`).

---

## 9. Accessibility & Responsive

- Focus ring: `*:focus-visible { outline: 2px solid var(--ring); outline-offset: 3px; }`; Button also uses Tailwind ring utilities.
- Touch targets: mobile controls target ≥44px (e.g., locale switcher buttons `min-h-11` on mobile, primary CTAs `py-3.5`).
- Semantic structure: `header`, `nav`, `main`, `article`, `button`, `a`, `time`; modals use `role="dialog"` + `aria-modal="true"` + Escape handling.
- Icons are inline SVG with `aria-hidden="true"`; icon-only buttons require `aria-label`.
- Responsive breakpoints in use: 360→640 (`sm`)→768 (`md`)→1024 (`lg`)→1280+; test Arabic wrapping and RTL overflow.
- Mobile dashboard navigation is a fixed bottom dock with three tabs (Inbox, Analytics, Settings), padded with `env(safe-area-inset-bottom)`; desktop uses sticky top tabs.

---

## 10. Do / Don't Quick Reference

| Do | Don't |
|---|---|
| Use `Button`, `Card`, `Badge`, `EmptyState`, `PageHeader` primitives | Hand-roll another sparkle/gradient card variant |
| Keep the message content visually dominant | Wrap every message action in glowing pill buttons |
| Use `oul-panel` for signature surfaces | Apply glassmorphism/blur to every container |
| Use logical properties (`ms-`, `pe-`, `inset-s-`) | Use `ml-`, `right-`, `text-left` in new code |
| Show trust badges only when unusual (≥70 / ≤35) | Show colored pills for every state |
| Honor `prefers-reduced-motion` | Ship perpetual bouncing/pulsing decoration |
| Use SVG icons | Use emoji as UI icons (reaction emojis are content) |
| Keep one primary + one accent emphasis per screen | Mix five semantic accent colors |
| Use dictionary strings in both languages | Hardcode UI copy in one language |

---

## File References

- `app/globals.css` — tokens, themes, utilities, keyframes, reduced-motion rules
- `components/ui/` — shared primitives
- `components/motion/` — motion wrappers
- `app/page.tsx` + `components/landing/message-stage.tsx` — landing composition
- `docs/design/` — companion rules for UX, RTL, copy, components, anti-AI audit
