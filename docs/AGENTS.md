# AGENTS.md — قول (Oul)

This file defines rules that AI coding agents MUST follow when modifying this project.

---

## Product Identity

**قول** is an Arabic-first anonymous messaging platform. Users create profiles and share links to receive anonymous messages. The product is social, personal, youthful, and slightly mysterious.

### The Core Concept
"Someone is saying something about you that you don't know."

This concept influences the design language — it should feel like discovery, not corporate dashboards.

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
- Check existing components before creating new ones
- Check the design system docs at `/docs/design/` before making visual decisions
- Extend existing patterns rather than inventing new ones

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

See `/docs/design/ANTI_AI_UI_RULES.md` for the complete checklist.

---

## Design Rules

### Colors
- Primary: `#9333ea` (purple-600) — used sparingly for primary actions and brand moments
- Do NOT use purple/pink gradients as backgrounds
- Do NOT paint every component with the brand color
- Maximum 2 semantic accent colors per screen
- See `/docs/design/DESIGN_SYSTEM.md` for the full palette

### Typography
- Arabic: Cairo font (primary)
- Latin: Geist Sans
- Monospace: Geist Mono
- Message content is the most important text — `text-base leading-relaxed`
- Do NOT make every heading `font-extrabold text-3xl`
- Use weight and size to create hierarchy

### Spacing
- Use Tailwind's default spacing scale (multiples of 4px)
- Avoid arbitrary fractional values like `p-3.5`, `gap-2.5`, `mb-1.5`
- Prefer `p-4`, `gap-2`, `mb-2`

### Border Radius
- Buttons/inputs: `rounded-md` (8px)
- Cards: `rounded-lg` (12px) maximum
- Avatars: `rounded-full` only
- Do NOT use `rounded-3xl` on cards
- Do NOT use `rounded-full` on buttons or containers

### Shadows
- Most elements: NO shadow
- Cards (if needed): `shadow-sm`
- Navigation: `shadow-md`
- Modals: `shadow-lg`
- Do NOT use colored shadows like `shadow-primary-600/30`

### Buttons
- Primary: `bg-primary-600 hover:bg-primary-700 text-white rounded-md`
- Secondary: `bg-muted hover:bg-muted/80 text-foreground border border-border rounded-md`
- Do NOT use gradient buttons
- Do NOT add shadows to buttons

---

## Banned Patterns

| Pattern | Replacement |
|---|---|
| `bg-linear-to-r from-primary-600 via-purple-600 to-pink-600` | `bg-primary-600` |
| `rounded-3xl` on cards | `rounded-lg` |
| `shadow-xl shadow-primary-600/30` on buttons | Remove shadow |
| `backdrop-blur-xl bg-card/75` everywhere | `bg-card` or `bg-background` |
| `hover:-translate-y-1` on cards | Remove |
| `animate-ping` decorative dots | Remove |
| Emoji as UI icons (🔒, 📸, 📊) | Use SVG icons |
| `blur-3xl` ambient background blobs | Remove |
| Triple gradient text (`from-primary via-purple to-pink bg-clip-text`) | `text-primary-600` |

---

## RTL Rules

- Use logical properties: `ms-`, `me-`, `ps-`, `pe-`, `inset-s-`, `text-start`
- Do NOT use `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`
- Directional icons must include `rtl:rotate-180`
- URLs, emails, and code always use `dir="ltr"`

---

## Responsive Rules

- Mobile-first: design for 360px, then scale up
- Touch targets: minimum 44x44px
- No horizontal overflow
- Test at: 360, 375, 390, 412, 768, 1024, 1280+
- Arabic text wrapping must be tested

---

## Accessibility Rules

- All interactive elements must have visible focus states
- Use semantic HTML (`button`, `a`, `nav`, `main`, `article`)
- All images need `alt` text
- All icon buttons need `aria-label`
- Maintain WCAG AA contrast ratios
- Touch targets: minimum 44x44px

---

## File References

- Design System: `/docs/design/DESIGN_SYSTEM.md`
- UI Audit: `/docs/design/UI_AUDIT.md`
- Component Rules: `/docs/design/COMPONENT_RULES.md`
- UX Rules: `/docs/design/UX_RULES.md`
- Arabic/RTL: `/docs/design/ARABIC_RTL_RULES.md`
- Copy Rules: `/docs/design/COPY_RULES.md`
- Anti-AI UI: `/docs/design/ANTI_AI_UI_RULES.md`
