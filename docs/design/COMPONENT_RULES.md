# Component Rules — قول (Nocturne)

> Updated December 17, 2026 · App version `0.1.0`

## Before Creating a Component

1. Check `components/ui/` (primitives), `components/motion/` (motion wrappers), and existing product components.
2. Check whether a plain semantic HTML element + Tailwind tokens solves the need.
3. Only create a new reusable component when the pattern is used 3+ times or represents a distinct domain concept.
4. Never rewrite working business logic to fit a visual refactor.

---

## Component Inventory

### UI Primitives — `components/ui/`
Named imports come from `components/ui` (`index.ts`); `ConfirmDialog`, `Toast`/`toast`, and `LocaleSwitcher` are imported from their own files.

| Component | Import | Key API |
|---|---|---|
| `Button` | `{ Button } from "@/components/ui"` | `variant: primary \| accent \| secondary \| outline \| ghost \| danger`, `size: sm \| md \| lg \| icon \| icon-sm` |
| `BrandMark` | `{ BrandMark } from "@/components/ui"` | `size: sm \| md \| lg`, optional `label` for accessible name |
| `Card` | `{ Card, CardHairline, CardHeader, CardEyebrow, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui"` | optional `glass` on `Card` |
| `Badge` | `{ Badge } from "@/components/ui"` | `variant: neutral \| primary \| accent \| success \| warning \| danger \| info` |
| `Input`, `Textarea`, `Select`, `Label` | `{ Input, Textarea, Select, Label } from "@/components/ui"` | forwarded refs; shared `controlBase` styling |
| `EmptyState` | `{ EmptyState } from "@/components/ui"` | `icon`, `title`, `description`, `action`, `className` |
| `PageHeader` | `{ PageHeader } from "@/components/ui"` | `eyebrow`, `title`, `description`, `icon`, `action` |
| `ConfirmDialog` | `import ConfirmDialog from "@/components/ui/confirm-dialog"` | `isOpen`, `title`, `description`, `confirmLabel`, `cancelLabel`, `isDestructive`, `isLoading`, `onConfirm`, `onCancel` |
| `ToastProvider`, `useToast`, `toast` | `import { ToastProvider } from "@/components/ui/toast"` · `import { toast } from "@/components/ui/toast"` | `toast.success/error/info/warning(message, duration?)` |
| `LocaleSwitcher` | `import LocaleSwitcher from "@/components/ui/locale-switcher"` | `currentLocale`, writes `locale` cookie and refreshes |

### Motion Primitives — `components/motion/`
| Component | Purpose |
|---|---|
| `Reveal` | IntersectionObserver reveal (`as`, `delay`, `y`, `once`, `threshold`); no-JS/reduced-motion safe |
| `Tilt` | Pointer tilt card (`max`, optional `glare`); mouse-only, disabled for reduced motion |
| `Magnetic` | Subtle pointer-following wrapper (`strength`) |
| `CursorGlow` | Radial spotlight inside positioned parent; rAF-throttled |
| `Marquee` | Infinite ribbon; duplicate content is `aria-hidden`; pauses on hover; RTL-aware |
| `Counter` | Eased count-up formatted with `Intl.NumberFormat` |
| `ScrollProgress` | 2px fixed reading-progress filament |

### Landing
- `components/landing/message-stage.tsx` — interactive typed-message hero demo with story-style progress segments, safe clue chip, trust chip, owner reply, reactions, and manual advance. Honors reduced motion.

### Product Components
- `DashboardHeader` — sticky blurred top bar, desktop tabs (Inbox/Analytics/Settings), mobile bottom dock, avatar/settings link, sign-out form, locale switcher.
- `InboxClient` — tabs (All/Sent/Starred/Public/Replied/Reported), Arabic-normalized search with highlighting, six sort orders, URL sync, drag/wheel/keyboard tab scrolling, optimistic callbacks.
- `InboxRefreshButton` — refresh with toast feedback.
- `MessageCard` — content-first article with accent rail, unusual-trust badges, inline status text, copy/star, overflow menu (viewport-aware placement), reply composer + media upload, public toggle, pin, report modal, clues modal, story modal, delete confirmation.
- `SentMessageCard` — sent outbox item with status, recipient link, reply preview, delete-for-me / delete-for-everyone confirmation.
- `SettingsClient` — tabbed settings (`profile`, `username`, `filters`, `privacy`, `blocked`), avatar upload/preview/restore/remove, debounced username availability, privacy toggles, word filters, blocked senders, theme picker, custom prompt manager, push toggle, install prompt.
- `SendMessageForm` — suggestion chips + shuffle, quick emojis, 1000-char textarea, privacy notice, success state with "send another".
- `EmojiReactions` — curated reaction pills with optimistic counts + localStorage memory.
- `SenderCluesModal` — two-step reveal (ready → hints) for safe sender clues.
- `CustomPromptBanner` / `CustomPromptManager` — pinned "اسألني عن..." question display and management.
- `ThemePicker` — five theme cards with miniature profile previews and active state.
- `StoryCardModal` / `InsightsStoryModal` / `AnalyticsStoryButton` — canvas 1080×1920 story generators with themes, fullscreen preview, share/download.
- `ProfileShareBar` / `ShareProfile` / `CopyButton` — copy link, native share, WhatsApp/X/Telegram fallbacks.
- `PushNotificationToggle`, `AutoPushPrompt`, `InstallPrompt`, `SWRegister` — PWA/push lifecycle UI.
- `ProfileNotFound` — themed empty/404 state for unknown usernames.

---

## Composition Rules

### 1. Use the Primitives
```tsx
// ✅ Preferred
import {
  Card, CardHairline, CardHeader, CardEyebrow, CardTitle, CardDescription, CardContent,
} from "@/components/ui";

<Card>
  <CardHairline />
  <CardHeader>
    <CardEyebrow>{dict.settings.appearance}</CardEyebrow>
    <CardTitle>{dict.settings.profileTheme}</CardTitle>
    <CardDescription>{dict.settings.profileThemeDesc}</CardDescription>
  </CardHeader>
  <CardContent>{children}</CardContent>
</Card>

// ❌ Avoid: bespoke gradient cards with arbitrary shadows for every block
<div className="rounded-3xl bg-gradient-to-br from-purple-600 to-pink-500 shadow-xl p-6">
```

### 2. Keep the Message Dominant
Message text uses `.oul-message-text`; metadata and actions stay visually quieter (`text-xs`, `text-muted-foreground`). Secondary message actions live in the overflow menu rather than a wall of buttons.

### 3. Semantic HTML
Use `button`/`a`/`article`/`nav`/`time`; use portal + `role="dialog"` for modals. Icon-only buttons require `aria-label`. All SVG icons use `aria-hidden="true"`.

### 4. SVG Icons over Emoji as UI
Emoji are allowed as **user content** (reaction emojis, message content) but never as UI iconography for headings, empty states, or feature bullets in new code.

### 5. Consistent Spacing
Prefer the 4px Tailwind scale (`p-4`, `p-5 sm:p-6`, `gap-2`, `gap-3`). Avoid introducing new arbitrary fractional spacing.

### 6. Cards Only When They Group Interactive Content
- Message list items are message cards because they are complex interactive units.
- Static sections use spacing, borders, and typography instead of nested cards.
- Avoid card-in-card nesting unless it represents a real visual hierarchy (e.g., quoted reply inside a message card).

### 7. Theme with Tokens
Use semantic utilities (`bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `text-primary-300`, `bg-success/10`, etc.) so dark mode, light mode, and profile themes work automatically. Avoid hardcoded hex values in components.

### 8. RTL-Safe Components
Use `inset-s-`/`inset-e-`/`ms-`/`me-`/`ps-`/`pe-`/`text-start`. Directional icons add `rtl:rotate-180`; URLs, handles, timestamps, and code use `dir="ltr"`.

### 9. Motion Must Be Optional
Every motion component must be mouse/touch aware and respect `prefers-reduced-motion`. Never hide essential content behind an animation without a no-JS fallback.

### 10. Bilingual Copy
Every visible string comes from `dict.*`, defined in both `i18n/dictionaries/ar.json` and `en.json`. Client components receive the dictionary as a prop; server components load it via `getDictionary(await getLocale())`.

---

## Visual State Limit

Keep component states clear and limited:
- **Default**
- **Active / Selected** (primary tint, border, or fill)
- **Disabled / Error** (opacity or destructive token)

Avoid unique decorative pills for starred/pinned/public/flagged — use small inline icon + text labels, as in `MessageCard`.
