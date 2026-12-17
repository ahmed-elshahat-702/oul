# Anti-AI UI Rules — قول (Nocturne)

> Updated December 17, 2026

This checklist keeps قول visually distinctive and intentional. Nocturne deliberately uses atmosphere, gradients, and motion in a few controlled places — the goal is **intent**, not banning all color or depth.

## Before Adding ANY UI Element

### 1. Does this need to be a card?
- Static section separated by border/spacing → NO card
- Message list item / interactive group → YES, use `Card`/`rounded-2xl`
- Already inside a card → avoid nested cards unless the inner item is a quoted message/reply or distinct control group

### 2. Does this need rounded corners?
- Controls/buttons/inputs → `rounded-xl` (or `rounded-lg` compact)
- Cards → `rounded-2xl`
- Signature panels/modals → `.oul-panel` / `rounded-3xl`
- Story art → `rounded-4xl` allowed
- Avatars/status dots → `rounded-full` only

### 3. Does this need a gradient?
- Primary button → NO, solid `bg-primary-600`
- Hero headline highlight / brand moment → `.oul-gradient-text` YES
- Signature panel rim / story art → YES, within the existing Nocturne language
- Every card background → NO

### 4. Does this need a shadow?
- Signature panel / featured card / dropdown → `shadow-oul` YES
- Modal / toast / mobile dock → `shadow-oul-lg` YES
- Default card → `shadow-oul-sm` (or none)
- Chip/badge/small control → NO

### 5. Does this need a badge/pill?
- Count or status that helps scanning → maybe, prefer inline icon + text
- Purely decorative or repeating information → REMOVE
- Don't create a colored pill for every state (pinned, public, starred, flagged); `MessageCard` uses quiet inline labels

### 6. Does this need an icon?
- It adds meaning text alone cannot → YES, inline SVG
- It repeats the adjacent label decoratively → REMOVE
- Emoji as UI icon → NO (use SVG)

### 7. Does this need an emoji?
- User content (reactions, message text, emoji picker) → YES
- UI heading/feature icon/empty state → NO

### 8. Is this pattern already used elsewhere?
Check `components/ui/`, `components/motion/`, and screens before inventing a new pattern.

### 9. Does it add meaning or just decoration?
If removing it changes understanding → keep. If it only adds sparkle → remove or gate it behind reduced-motion.

### 10. Does this make the product look more generic?
- Could this exact screen belong to any project-management SaaS? → Redesign.
- Does it feel specifically like قول — intimate, Arabic-first, message-centric, Nocturne? → Good.

---

## Banned / Restricted Patterns

| Pattern | Rule |
|---|---|
| Triple gradient buttons (`from-primary-600 via-purple-600 to-pink-600`) | Banned on buttons; use `Button` primary |
| Raw `shadow-xl shadow-primary-600/30` buttons | Use built-in soft elevation |
| Glassmorphism on every surface | Restrict `oul-glass`/blur to sticky headers, modals, toasts, overlays |
| Decorative `animate-ping` | Only `.live-dot` presence motif where it communicates state |
| Perpetual bounce/pulse/spin decoration | Remove; honor `prefers-reduced-motion` |
| Emoji as UI icons | Inline SVG |
| Full-screen ambient blobs on every page | Confine `.oul-aurora`, `CursorGlow`, and large glows to landing hero, empty states, story art |
| Gradient text everywhere | `.oul-gradient-text` for hero highlight / brand moments only |
| Hover-lift + scale + colored shadow on every card | Use border tint + `shadow-oul` on genuinely interactive cards only |
| Five accent colors competing on one screen | Primary + one accent/semantic color max |
| Hardcoded hex colors in components | Use theme tokens & CSS variables |
| `rounded-full` on cards/buttons/containers | Rounded-xl/2xl/3xl; full only for avatars/dots/reaction pills |
| Decorative badge for every metadata field | Inline icon/text only when it aids comprehension |
| Motion ignoring user preference | Check `prefers-reduced-motion` and no-JS visibility |

---

## The Test

After modifying any screen, screenshot it (dark + light, AR + EN, mobile + desktop) and ask:

1. **"Without the logo, would someone recognize this as قول?"** If no, the design is too generic.
2. **"Does the message still feel like the most important thing on screen?"** If no, reduce chrome.
3. **"Did I add a pattern that isn't in Nocturne?"** If yes, justify it in the design system or reuse existing primitives.
4. **"Does it still work in RTL, reduced motion, and warm profile themes?"** If no, fix before shipping.
