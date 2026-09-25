# Anti-AI UI Rules — قول

This checklist prevents the UI from drifting toward generic AI-generated patterns.

## Before Adding ANY UI Element

Ask these questions:

### 1. Does this need to be a card?
- If the content can be separated by a border or spacing → NO card
- If the content is a list item → NO card, use border-bottom
- If the content needs click interaction as a group → MAYBE card

### 2. Does this need rounded corners?
- Is it a button or input? → `rounded-md` (8px)
- Is it a container or card? → `rounded-lg` (12px) maximum
- Is it an avatar? → `rounded-full` (yes)
- Is it anything else? → Probably not

### 3. Does this need a gradient?
- Is it the primary CTA button? → NO, use solid `bg-primary-600`
- Is it a background? → NO
- Is it brand text? → NO, use solid `text-primary-600`
- Is it a story card? → MAYBE, if part of the intentional share design

### 4. Does this need a shadow?
- Is it a modal or dropdown? → YES, `shadow-lg`
- Is it floating navigation? → YES, `shadow-md`
- Is it a card? → MAYBE, `shadow-sm` only if elevation is needed
- Is it a button? → NO
- Is it a badge? → NO
- Is it anything else? → NO

### 5. Does this need a badge/pill?
- Is it showing a count? → Maybe use inline text instead
- Is it showing a status? → Maybe use color-coded text instead
- Is it purely decorative? → REMOVE IT

### 6. Does this need an icon?
- Does the icon add meaning that text alone cannot? → YES
- Is the icon next to text that already explains the action? → PROBABLY NOT
- Is the icon decorative? → REMOVE IT

### 7. Does this need an emoji?
- Is the emoji user-generated content (reactions)? → YES, keep it
- Is the emoji being used as a UI icon? → NO, use SVG
- Is the emoji being used as decoration? → NO, remove it

### 8. Is this pattern already used elsewhere?
- Check existing components before creating new ones
- Reuse design patterns for consistency

### 9. Is this visually adding something or just decorating?
- Does removing this element change the user's understanding? → Keep
- Does removing this element only change the "prettiness"? → REMOVE

### 10. Does this make the product look more generic?
- Could this exact same UI be used for a project management tool? → YES → Redesign it
- Does it feel specifically like قول? → Good, keep it

## Banned Patterns

| Pattern | Why It's Banned |
|---|---|
| `bg-linear-to-r from-primary-600 via-purple-600 to-pink-600` | Triple gradient on buttons — generic AI pattern |
| `rounded-3xl` on cards | Excessive rounding — makes everything soft and generic |
| `shadow-xl shadow-primary-600/30` | Colored shadows on buttons — decorative noise |
| `backdrop-blur-xl bg-card/75` | Glassmorphism everywhere — overused |
| `hover:-translate-y-1` on cards | "Lifting" cards — common template pattern |
| `animate-ping` on dots | Pulsing indicators — usually decorative |
| `group-hover:scale-110` on icons | Icon bounce — adds no meaning |
| Emoji (🔒📸🕵️‍♂️) as feature icons | Use proper SVG icons |
| `blur-3xl` ambient background blobs | Generic "modern" pattern |
| Multiple colored accent borders per card | Visual noise |

## The Test

After modifying any screen, screenshot it and ask:

> "If I showed this to someone without the logo, would they know this is قول?"

If the answer is NO, the design is too generic.

> "Could this exact UI be an AI-generated SaaS template?"

If the answer is YES, redesign the distinctive elements.
