# UI Audit — قول (Post-Nocturne Redesign)

> Updated December 17, 2026 · App version `0.1.0` · Design system: **Nocturne**

The original audit documented a generic purple-gradient SaaS template. That redesign has shipped: the Nocturne token system (`app/globals.css`), shared UI primitives (`components/ui/`), motion primitives (`components/motion/`), landing `MessageStage`, and restyled dashboard/settings/auth/profile screens now replace the old patterns. This document tracks the **current state** and remaining polish.

---

## Landing Page (`app/page.tsx`)

### Current State
- Hero pairs editorial typography with an interactive typed-message `MessageStage` (story progress segments, clue/trust chips, owner reply, reactions, manual advance).
- Signature `.oul-panel` surfaces with gradient rim, film grain, grid, aurora atmosphere, cursor glow, and scroll progress.
- Features are a varied 12-column bento grid with meaning-bearing SVG icons and contextual mini-visuals (privacy checklist, story mockup, analytics chart).
- "How it works" uses an editorial numbered timeline instead of identical cards; story cards section uses a 9:16 mockup; prompts run as RTL-aware marquee ribbons; closing CTA is a centered panel.
- Header is sticky glass; footer is minimal typographic with product/account links.

### Remaining Polish
- Keep hero motion balanced on low-end Android; verify aurora/cursor-glow performance at 360px.
- Audit feature-grid copy density in English vs Arabic (Arabic strings are longer).

---

## Dashboard Header / Navigation (`components/dashboard-header.tsx`)

### Current State
- Sticky blurred top bar with brand mark, desktop segmented tab nav, locale switcher, avatar/settings link, and sign-out.
- Mobile bottom dock: rounded-2xl translucent bar with three tabs, active violet tint + top indicator. No pulsing glow line.
- Active desktop tab uses elevated background + subtle gradient underline.

### Remaining Polish
- Confirm safe-area padding on iOS devices with home indicator (currently uses `env(safe-area-inset-bottom)`).
- Keep tab labels legible at 360px in Arabic.

---

## Inbox (`app/(dashboard)/inbox/page.tsx`, `components/inbox-client.tsx`)

### Current State
- `PageHeader` with refresh button; horizontal tab strip (All, Sent, Starred, Public, Replied, Reported) with counts, keyboard arrows, drag-to-scroll and wheel support.
- Search input normalizes Arabic (tashkeel, alef, taa marbuta, yaa) and persists `q`/`sort`/`tab` in URL; sort dropdown supports six orders.
- Pinned message floats to top in default newest view; unusual trust badges only (`>=70` green, `<=35` warning); flagged messages sit in destructive tint.
- Message cards are message-first articles with accent rail, quiet inline status labels, copy/star quick actions, and viewport-aware overflow menu.

### Remaining Polish
- Main inbox search matches message body + reply (the Sent list also matches recipient usernames); consider debouncing for very large inboxes.
- Verify `MessageCard` menu placement near small mobile viewports.

---

## Message Card (`components/message-card.tsx`)

### Current State
- Content-first layout: `.oul-message-text`, parsed custom-prompt prefix shown as context, editorial reply block instead of gradient card.
- Actions: copy text, star, overflow menu (report, pin/unpin, public toggle, block sender, delete), reply composer with public/private choice, media upload (audio/video/image ≤15MB), clues modal, story card modal, report/restore.
- Trust, pinned, public, flagged states are inline icon + text.

### Remaining Polish
- Reply media preview styling for audio vs video vs image (ensure consistent heights and controls).
- Review long Arabic messages with URLs for wrapping.

---

## Send Message Form (`components/send-message-form.tsx`)

### Current State
- Suggested prompts (3 visible, shuffleable), quick emoji row, textarea with counter, privacy note, solid primary submit button.
- Success state: animated check with "send another" button and toast confirmation; errors use inline destructive banner with SVG icon.

### Remaining Polish
- Emoji strip scroll affordance in RTL on narrow screens.
- Success confirmation uses an `animate-ping` ring — evaluate whether to replace with a calmer `.oul-signal` motif.

---

## Public Profile (`app/(public)/[username]/page.tsx`)

### Current State
- Themed `data-theme` wrapper with five themes and tokenized atmosphere.
- Centered identity header: avatar with soft glow (not blur aura), handle, bio, presence-style indicator, member-since, public reply count, share bar.
- Pinned prompt banner; `.oul-panel` composer for visitors; owner view shows "This is your profile" notice with Inbox/Edit Profile actions (self-messaging blocked).
- Public replies are cards with `.oul-quote` typography, reactions, media attachments, and reactions footer.
- Public profiles show the 30 most recent public replies with the pinned item first.
- Owner view replaces the composer with a "your own profile" panel linking to Inbox and Settings; self-messaging is blocked server-side.

### Remaining Polish
- Presence dot is currently a static online-style indicator; real last-seen/online state is roadmap work.
- Add theme contrast tests for all five themes (especially `minimal` on mobile).

---

## Analytics (`app/(dashboard)/analytics/page.tsx`)

### Current State
- Hero panel: 30-day visitors with animated `Counter`, "Live" badge, and a 14-day visit bar chart (`oul-bar` animation, hover value tooltips).
- `MiniStat` tiles: unique senders (with visitor→sender conversion rate), total messages (with replied count and response rate), and additional engagement stats.
- Time-of-day breakdown (night / morning / afternoon / evening) derived from `visitedHour` (UTC), plus peak hour.
- All numbers use `Intl`-based formatting via `Counter` and locale-aware dates; story export produces a 9:16 canvas card.

### Remaining Polish
- Replace remaining emoji accents inside the generated insights canvas labels with typographic/SVG marks if desired.
- Verify chart and time-of-day labels wrap in Arabic at 360px.

---

## Settings (`components/settings-client.tsx`)

### Current State
- Tabbed settings in this order: `profile`, `username`, `filters` (word filters), `privacy`, `blocked` — using `Card`, `PageHeader`, `Badge`, field primitives, and toast feedback.
- Avatar upload/preview/remove/restore Google; bio editor; username change with 30-day cooldown and live availability; privacy toggles; word filters; blocked senders; theme picker; custom prompt manager; push toggle + test notification; PWA install prompt.

### Remaining Polish
- Consolidate repeated success/error copy mapping (some fallbacks remain inline).
- Confirm all tab labels wrap cleanly in English at 360px.

---

## Auth Screens (`app/(auth)/**`)

### Current State
- Reduced visual noise versus original gradients; standard form fields, Google sign-in button, locale switcher in root layout, toast/inline errors.

### Remaining Polish
- Verify loading/disabled states and Arabic error copy for every Neon Auth failure path.

---

## Shared Components & Motion

### Current State
- `components/ui/` primitives use semantic tokens and consistent focus rings.
- `ConfirmDialog`, `ToastProvider`, `EmptyState`, `PageHeader` are reused across inbox/settings/analytics.
- Motion primitives check reduced motion and pointer type; no-JS fallback keeps `.reveal` content visible.

### Remaining Polish
- Some legacy utility classes (`text-[11px]`, arbitrary spacing) remain from earlier iterations; replace opportunistically when touching those files.
- Run a dedicated dark/light contrast sweep for muted text on `--elevated`.
