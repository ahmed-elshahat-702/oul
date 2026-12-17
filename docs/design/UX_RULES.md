# UX Rules — قول (Nocturne)

> Updated December 17, 2026

## Core Principle

Every interaction should serve the core user journey:

1. Create an account and choose a username (or complete Google OAuth profile)
2. Customize profile (bio, avatar, theme, pinned prompt)
3. Share the profile link (`/<username>`)
4. Receive anonymous messages pushed to inbox
5. Read, search, filter, react, reply, pin, and share public replies
6. Track visits in analytics and generate story cards

---

## Mobile First

- Design for 360px width first
- Test at: 360, 375, 390, 412, 768, 1024, 1280+
- Touch targets: minimum 44x44px on primary controls
- No horizontal overflow
- No tiny text below 11px

---

## Information Hierarchy

### Landing
1. **Primary**: Hero headline + interactive message demo + primary CTA
2. **Secondary**: Feature bento grid, how-it-works timeline, story card showcase
3. **Tertiary**: Prompt marquee, final CTA, minimal footer

### Inbox
1. **Primary**: Message content (`.oul-message-text`)
2. **Secondary**: Reply composer, reply media, public/pin actions
3. **Tertiary**: Date, trust score (only unusual), clues, moderation/report actions

### Public Profile
1. **Primary**: Message composer (or owner notice)
2. **Secondary**: Handle, bio, avatar, active prompt, share controls
3. **Tertiary**: Public replies, reactions, member-since metadata

### Analytics
1. **Primary**: One key insight (visitors / senders)
2. **Secondary**: 14-day activity chart + time-of-day breakdown
3. **Tertiary**: Story export

### Settings
1. **Primary**: Active tab content + save actions
2. **Secondary**: Tab navigation (Profile, Username, Word Filters, Privacy, Blocked)
3. **Tertiary**: Account metadata, installation/PWA assistance

---

## Interaction Patterns

### Inbox Search & Tabs
- Search updates results live, highlights matches, persists in URL (`?q=`, `?sort=`, `?tab=`), and supports Arabic normalization.
- Tabs support keyboard arrows/Home/End, drag-to-scroll on touch, and wheel scrolling on desktop.
- Pinned item stays at top only in default newest view with no active search.

### Optimistic Feedback
- Star, pin, public toggle, delete, and reactions update UI optimistically with rollback + toast on failure.
- Reply save updates the card immediately and revalidates the public profile.
- Confirm destructive actions (delete message, delete reply, delete sent for everyone, username change, remove avatar) with `ConfirmDialog`.

### Loading States
- Route-level `loading.tsx` skeleton in dashboard
- Inline spinners/disabled states for async actions
- No full-page blocking spinners for quick mutations

### Empty States
- Use `EmptyState` with clear explanation and one primary action
- No emoji decoration in new empty states
- Clear descriptions for search-no-results, sent-empty, starred-empty, blocked-empty, and no-word-filters states

### Error Handling
- Inline error near the relevant input/section
- Toast for transient/global errors
- User-facing errors are mapped from dictionary keys (never raw stack/internal errors)
- Clear retry/refresh actions (inbox refresh button, push test, etc.)

### Notifications & Permissions
- Push permission is requested in context: auto-prompt once when permission is `default` (dismissible per session), or manually from Settings with explicit toggle + test button.
- PWA install prompt appears only when browser signals installability or on iOS with tailored instructions.
- Email notification is opt-in in Privacy settings.

---

## Accessibility & Input Modalities

- Full keyboard support for tabs, dialogs (Escape to close), menus, and focus-visible states.
- Pointer effects (tilt, magnetic, cursor glow) only respond to mouse input; disabled for reduced motion.
- Right-to-left is the default reading direction; all new layouts must be verified in RTL first, then LTR.
- Announce dynamic updates via toasts/ARIA regions where practical.
