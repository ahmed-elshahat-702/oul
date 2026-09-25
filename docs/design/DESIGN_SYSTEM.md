# Design System — قول

Single source of truth for all design tokens, patterns, and component specifications.

---

## Color Palette

### Primary
| Token | Value | Usage |
|---|---|---|
| `primary-600` | `#9333ea` | Primary actions, brand moments, active states |
| `primary-700` | `#7e22ce` | Hover state for primary actions |
| `primary-500` | `#a855f7` | Light accents, badge backgrounds (at 10% opacity) |
| `primary-400` | `#c084fc` | Dark mode primary text |

> **Rule**: Primary purple appears on maximum 2-3 elements per screen. It marks the most important action.

### Neutrals
| Token | Light | Dark | Usage |
|---|---|---|---|
| `background` | `#ffffff` | `#0a0a0a` | Page background |
| `foreground` | `#0a0a0a` | `#fafafa` | Primary text |
| `card` | `#ffffff` | `#171717` | Elevated surfaces |
| `muted` | `#f5f5f5` | `#262626` | Secondary backgrounds |
| `muted-foreground` | `#737373` | `#a3a3a3` | Secondary text |
| `border` | `#e5e5e5` | `#262626` | Borders, dividers |

### Semantic
| Color | Usage |
|---|---|
| `emerald-600` | Success, trust-high |
| `amber-500` | Warning, starred |
| `red-600` | Error, destructive actions |
| `sky-600` | Information |

> **Anti-rule**: Do NOT use sky, purple, emerald, amber, AND pink simultaneously on one screen. Maximum 2 semantic colors per view.

---

## Typography

### Font Stack
- **Arabic**: Cairo (Google Fonts) — `var(--font-cairo)`
- **Latin**: Geist Sans — `var(--font-geist-sans)`
- **Monospace**: Geist Mono — `var(--font-geist-mono)`

### Scale
| Name | Size | Weight | Usage |
|---|---|---|---|
| Display | `text-3xl` / `text-4xl` | `font-extrabold` | Page titles, hero text |
| H1 | `text-2xl` | `font-bold` | Section headings |
| H2 | `text-lg` / `text-xl` | `font-bold` | Sub-section headings |
| H3 | `text-base` | `font-semibold` | Component headings |
| Body | `text-sm` / `text-base` | `font-normal` | Paragraph text, message content |
| Small | `text-xs` | `font-medium` | Labels, badges, metadata |
| Caption | `text-[11px]` | `font-medium` | Timestamps, hints |
| Mono | `text-sm font-mono` | `font-medium` | URLs, numbers, code |

> **Rule**: Message content uses `text-base` on mobile and desktop. It should be the most readable text on the page.

> **Anti-rule**: Do NOT make every heading `font-extrabold text-3xl`. Use weight and size to create hierarchy.

---

## Spacing

Base unit: `4px`

| Token | Value | Usage |
|---|---|---|
| `1` | 4px | Tight gaps between related elements |
| `2` | 8px | Icon-text gaps, inline spacing |
| `3` | 12px | Small component padding |
| `4` | 16px | Standard component padding, form gaps |
| `5` | 20px | Card padding (mobile) |
| `6` | 24px | Card padding (desktop), section gaps |
| `8` | 32px | Section spacing |
| `10` | 40px | Major section separation |
| `12` | 48px | Page section padding |
| `16` | 64px | Landing page section spacing |

> **Rule**: Use Tailwind's spacing scale consistently. Do NOT use arbitrary values like `py-7`, `gap-3.5`, `mb-2.5`.

---

## Border Radius

| Token | Value | Usage |
|---|---|---|
| `rounded-sm` | 4px | Small controls (checkboxes, tags) |
| `rounded` | 6px | Badges, small pills |
| `rounded-md` | 8px | Buttons, inputs |
| `rounded-lg` | 12px | Cards, containers, modals |
| `rounded-xl` | 16px | Major containers (message cards, form panels) |
| `rounded-full` | 9999px | Avatars, status dots ONLY |

> **Anti-rule**: Do NOT use `rounded-2xl` (16px) or `rounded-3xl` (24px) on cards. Maximum card radius is `rounded-xl` (16px).

> **Anti-rule**: Do NOT use `rounded-full` on cards, buttons, or containers. Only avatars and circular indicators.

---

## Shadows

| Token | Usage |
|---|---|
| `shadow-none` | Default for most elements |
| `shadow-sm` | Cards that need subtle elevation |
| `shadow-md` | Floating navigation, dropdowns |
| `shadow-lg` | Modals |

> **Rule**: Most UI elements should have NO shadow. Use borders, spacing, and background contrast instead.

> **Anti-rule**: Do NOT use `shadow-xs`, `shadow-2xs`, `shadow-xl`, `shadow-2xl` as they add noise.

---

## Buttons

### Primary Button
```
bg-primary-600 hover:bg-primary-700 text-white
rounded-md px-4 py-2 text-sm font-semibold
transition-colors
```

### Secondary Button
```
bg-muted hover:bg-muted/80 text-foreground
border border-border
rounded-md px-4 py-2 text-sm font-medium
transition-colors
```

### Ghost Button
```
text-muted-foreground hover:text-foreground hover:bg-muted
rounded-md px-3 py-1.5 text-sm font-medium
transition-colors
```

### Destructive Button
```
bg-red-600 hover:bg-red-700 text-white
rounded-md px-4 py-2 text-sm font-semibold
transition-colors
```

> **Anti-rule**: Do NOT use gradient backgrounds on buttons. `bg-linear-to-r from-primary-600 via-purple-600 to-pink-600` is banned.

> **Anti-rule**: Do NOT use `shadow-lg hover:shadow-xl shadow-primary-600/30` on buttons. Buttons do not need colored shadows.

---

## Cards

Cards should be used only when content needs clear separation from its surroundings.

### Standard Card
```
bg-card border border-border rounded-lg p-4
```

### Elevated Card (for modals, popovers)
```
bg-card border border-border rounded-lg p-4 shadow-lg
```

> **Rule**: Not every section needs a card. Use cards when grouping related interactive content.

> **Anti-rule**: Do NOT wrap every section in a card. Use headings, dividers, and spacing for hierarchy.

---

## Messages

The message is the core product object.

### Message Container
```
border-b border-border py-4
```
NOT a card. Messages are separated by bottom borders, not wrapped in individual cards.

### Message Content
```
text-base leading-relaxed text-foreground
```
The message text has the highest visual priority.

### Message Metadata (date, trust)
```
text-xs text-muted-foreground
```
Subtle, secondary.

---

## Navigation

### Desktop
- Horizontal tabs in header
- Active: `font-semibold text-foreground` + bottom border indicator
- Inactive: `text-muted-foreground hover:text-foreground`

### Mobile
- Fixed bottom bar with border-top
- 3 tabs: Inbox, Analytics, Settings
- Active: filled icon + `font-semibold text-primary-600`
- Inactive: outline icon + `text-muted-foreground`
- NO floating pill, NO blur, NO glow

---

## Animation

| Use Case | Animation |
|---|---|
| Button press | `active:scale-95` |
| Page transitions | `animate-in fade-in duration-150` |
| Toast notifications | `animate-in slide-in-from-top duration-200` |
| Loading spinner | Simple rotating circle |

> **Anti-rule**: Do NOT use `hover:-translate-y-1` on cards. Do NOT use `group-hover:scale-110` on icons. These are decorative animations that add no meaning.

> **Anti-rule**: Do NOT use `animate-pulse`, `animate-ping`, or `animate-bounce` for decoration.
```
