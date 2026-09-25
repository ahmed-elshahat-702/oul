# Arabic & RTL Rules — قول

## Language Priority

Arabic is the primary language. English is secondary.

## RTL Layout

### Use Logical Properties
```css
/* ❌ Bad */
margin-left: 1rem;
padding-right: 0.5rem;

/* ✅ Good */
margin-inline-start: 1rem;
padding-inline-end: 0.5rem;
```

### Tailwind Logical Properties
```tsx
// ❌ Bad
className="ml-4 pr-2 left-0 text-left"

// ✅ Good
className="ms-4 pe-2 inset-s-0 text-start"
```

### Directional Icons
Arrows and directional icons must flip in RTL:
```tsx
className="rtl:rotate-180"
```

## Typography

### Arabic Text
- Cairo font at all sizes
- Minimum body size: 14px (`text-sm`)
- Line height: `leading-relaxed` (1.625) for Arabic readability
- Letter spacing: `tracking-normal` or `tracking-tight` — never `tracking-wide` for Arabic

### Mixed Content
- Arabic text inherits `dir="rtl"`
- URLs, usernames, code: always `dir="ltr"`
- Email inputs: always `dir="ltr"`

### Number Formatting
- Use `Intl.NumberFormat` with `ar-EG` locale
- Dates: `Intl.DateTimeFormat` with `ar-EG`

## Testing Checklist

- [ ] Text wraps correctly in Arabic
- [ ] No horizontal overflow
- [ ] Icons flip where needed
- [ ] Forms are usable in RTL
- [ ] Numbers display correctly
- [ ] Navigation order is correct in RTL
- [ ] Focus order follows RTL flow
