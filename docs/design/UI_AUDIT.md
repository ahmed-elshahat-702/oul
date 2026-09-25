# UI Audit — قول

Comprehensive screen-by-screen analysis of the current UI, identifying generic patterns and establishing design decisions.

---

## Landing Page (`app/page.tsx`)

### Current Problems
- Generic SaaS hero pattern: large heading + gradient text + centered CTA
- 3 ambient glow blobs creating a generic "modern" feel
- 6 identical feature cards with emoji icons in rounded containers
- Every section uses `rounded-3xl` cards with `shadow-2xs`
- Purple/pink gradient used on: brand text, CTA buttons, step badges, CTA banner, story preview
- Announcement badge with pulsing dot — common AI pattern
- Feature cards all have identical hover animations (`hover:-translate-y-1`)
- "How it works" section is 3 identical cards with gradient number badges
- Suggested prompts are 4 identical cards with emoji decorations
- CTA banner is a full-width purple gradient rectangle
- Footer uses glassmorphism (`backdrop-blur-md`)

### Root Cause
Every section follows the same template: badge → heading → description → grid of cards. No visual hierarchy. Everything has equal weight because everything is inside a rounded, bordered, shadowed container.

### Design Decision
1. Remove ambient glow blobs — they add nothing recognizable
2. Make the product interaction itself the hero — show a real message being sent
3. Reduce feature cards from 6 to 3 key differentiators, using varied layouts
4. Replace "How it works" cards with an inline numbered list (editorial style)
5. Remove the suggested prompts section from landing (it belongs on the profile page)
6. Replace the giant gradient CTA banner with a typographic CTA
7. Brand name uses solid purple, not gradient text
8. CTA buttons use solid `bg-primary-600`, not triple gradients
9. Reduce footer to minimal text

---

## Dashboard Header / Navigation (`components/dashboard-header.tsx`)

### Current Problems
- Mobile bottom nav is a floating pill (`rounded-full`) centered at bottom — very common AI pattern
- Active indicator uses a "glow line" at the top — decorative without purpose
- Desktop nav links use `rounded-xl` pills with `shadow-2xs` when active
- Brand text uses gradient (`bg-linear-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent`)
- Header uses glassmorphism (`bg-card/85 backdrop-blur-xl`)
- User avatar has a `ring-2 ring-primary-500/20` — unnecessary decoration

### Root Cause
The navigation tries too hard to look "premium" with blur, rings, gradients, and glow effects. It should feel native and fast.

### Design Decision
1. Mobile: Use a simple bottom bar with border-top, no floating pill, no blur
2. Active state: bold text + underline indicator, not pill background
3. Brand text: solid color, not gradient
4. Remove backdrop-blur from header (causes performance issues on low-end mobile)
5. Simplify avatar — remove ring decorations
6. Remove the glow line active indicator

---

## Inbox Page (`app/(dashboard)/inbox/page.tsx`)

### Current Problems
- Share profile banner is a heavily decorated card with ambient glow, gradient story button, glassmorphism
- Message cards (`message-card.tsx` — 1572 lines!) are extremely complex:
  - Each card has: avatar, trust badge pill, pinned pill, public pill, flagged pill, date with icon, copy button, star button, question prompt badge, message content, saved reply box with gradient border, reply composer, footer action bar, moderation buttons
  - Every action is a `rounded-xl` pill button with icon
  - Trust badges use `rounded-full` pills with colored backgrounds
  - Reply section uses `bg-linear-to-br from-primary-500/4 to-purple-500/2`
- The entire inbox has no visual hierarchy — every message gets the same treatment

### Root Cause
Message card is over-engineered. It tries to surface every possible action and metadata simultaneously, making each card visually overwhelming.

### Design Decision
1. Message card should prioritize the MESSAGE CONTENT above all else
2. Remove the anonymous avatar icon (the user knows it's anonymous — the whole app is anonymous)
3. Trust badge: show only for unusual trust levels (high ≥70 or low ≤35), not for normal
4. Hide secondary actions (report, block, delete) behind a menu button instead of always showing
5. Reply section: use a simple indented text block, not a decorated card
6. Pin/public badges: show as small inline text, not pills
7. Share banner: simplify to a single-line "share link" bar
8. Remove ambient glow from share banner

---

## Message Card Component (`components/message-card.tsx`)

### Current Problems
- 1572 lines for a single component — too complex
- 15+ state variables
- Inline SVG icons repeated throughout (no icon component)
- Every button has `rounded-xl` or `rounded-lg` pill styling
- Colors: emerald, amber, red, purple, primary, indigo — too many accent colors per card
- Reply composer inside the card uses `border-2 border-primary-500/30 backdrop-blur-sm shadow-md`
- Footer action bar has 7+ buttons all visible at once

### Design Decision
1. Keep component functionality intact but reduce visual noise
2. Use a `...` overflow menu for secondary actions
3. Message content gets the most visual weight — larger text, more spacing
4. Time/date shown subtly, not with a clock icon
5. Maximum 3 visible action buttons; rest in overflow menu
6. Reduce border-radius from `rounded-2xl` to `rounded-lg` (14px max on cards)
7. Reply composer: clean border, no gradient, no backdrop-blur

---

## Send Message Form (`components/send-message-form.tsx`)

### Current Problems
- Suggested prompts are `rounded-full` pill buttons — generic
- Quick emoji toolbar has 10 emojis in a horizontal scroll
- Submit button uses triple gradient (`from-primary-600 via-purple-600 to-pink-600`)
- Success state is a large celebratory card with 🎉 emoji and `zoom-in-95` animation
- "Send Another" button uses gradient
- Error banner uses ⚠️ emoji as icon

### Design Decision
1. Prompts: show as plain text links or a stacked list, not pills
2. Quick emojis: keep but reduce to 6 most-used
3. Submit button: solid `bg-primary-600`, not gradient
4. Success state: simple inline confirmation, not a celebration card
5. Error banner: use proper SVG icon, not emoji

---

## Public Profile Page (`app/(public)/[username]/page.tsx`)

### Current Problems
- Avatar has animated aura ring (`blur-md`) behind it — decorative
- Accepting messages badge is a `rounded-full` pill
- Bio is in a `rounded-2xl` card with `backdrop-blur-xs`
- Message form card has a gradient top bar and `shadow-xl backdrop-blur-xl`
- Public replies section uses 💬 emoji as section icon
- Empty state uses 📭 emoji in a `rounded-3xl border-dashed` card
- Bottom CTA banner uses gradient background
- All reply cards use `rounded-3xl` with `shadow-sm`

### Design Decision
1. Profile header: clean, personal feel — remove aura glow
2. Avatar: simple ring or no ring, not glowing
3. Remove "accepting messages" badge — the form is visible, that's enough
4. Message form: remove gradient top bar, use a subtle border-top accent
5. Bio: display as plain text under username, no card wrapper
6. Public replies: use quotation marks or left-border style, not full cards
7. Empty state: text only, no emoji, no dashed border
8. CTA: text link, not a banner card

---

## Analytics Page (`app/(dashboard)/analytics/page.tsx`)

### Current Problems
- 4 stat cards in identical layout with colored accent corners (sky, purple, emerald, amber)
- Each card uses `bg-linear-to-br from-card via-card to-[color]/5`
- Bar chart for 14-day visits has hover tooltips and gradient bars
- Time-of-day distribution has progress bars with gradient fills
- Engagement summary at bottom is another card-in-card layout
- Section headings use 📊, 🕒, 💬 emojis
- Everything is in `rounded-2xl` or `rounded-3xl` cards

### Design Decision
1. Show ONE primary number prominently (total messages or visitors)
2. Reduce stat cards to 2-3 key metrics, inline or in a simple row
3. Keep the bar chart but simplify — single color, no gradient
4. Time-of-day: keep but simplify progress bars — single color
5. Remove emojis from section headings — use typography weight
6. Engagement summary: inline text stats, not a nested card

---

## Settings Page (`components/settings-client.tsx`)

### Current Problems (deferred to component audit)
- Settings typically use sectioned cards for each setting group
- Expected patterns: rounded cards, toggle switches, form inputs

### Design Decision
1. Use grouped sections with headings and dividers, not cards for each setting
2. Form inputs: consistent `rounded-lg` borders
3. Toggles: system-native style

---

## Auth Screens (`app/(auth)/layout.tsx` + forms)

### Current Problems
- Auth layout uses gradient background (`from-primary-50 via-white to-primary-100`)
- Auth card is centered with `rounded-2xl border shadow-lg`
- Google sign-in button is `rounded-xl`
- Standard form layout

### Design Decision
1. Auth background: plain white/dark, no gradient
2. Auth card: keep but reduce shadow to `shadow-sm`
3. Inputs: consistent `rounded-lg` (10px), not `rounded-xl` (16px)
4. Google button: add subtle branding, keep rounded-lg

---

## Story Card Modal (`components/story-card-modal.tsx`)

### Design Decision
1. Story card should have a distinctive قول visual identity
2. Use the brand purple as an accent, not the entire background
3. Typography-first design — the message content is the visual
4. Consistent logo placement and branding
5. Should be recognizable without seeing the logo

---

## Error & Empty States

### Current Problems
- 404 page uses emoji (🔍) with `text-8xl font-black`
- Error page uses ⚠️ emoji and 🔄 emoji
- Inbox empty state uses emojis and dashed borders

### Design Decision
1. Error states: use proper SVG illustrations or simple typography
2. Empty states: helpful text with clear action, no emoji decoration
3. Loading states: subtle skeleton or spinner, not animated celebrations
