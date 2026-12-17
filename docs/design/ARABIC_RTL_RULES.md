# Arabic & RTL Rules — قول (Nocturne)

> Updated December 17, 2026

## Language Priority

Arabic is the primary language and the default locale. English is secondary.
- `i18n/config.ts`: `locales = ["ar", "en"]`, `defaultLocale = "ar"`
- Directions: `ar → rtl`, `en → ltr`
- Locale is stored in a `locale` cookie (1 year, `path=/`) and switched via `LocaleSwitcher`
- `<html lang dir>` is set in `app/layout.tsx`; `manifest.ts` also emits `lang`/`dir`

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

### Tailwind Logical Utilities
```tsx
// ❌ Bad
className="ml-4 pr-2 left-0 text-left"

// ✅ Good
className="ms-4 pe-2 inset-s-0 text-start"
```

Use `inset-s-`, `inset-e-`, `start-`, `end-`, `border-s`, `border-e`, `text-start`, `text-end`, `ps-`, `pe-`, `ms-`, `me-`.

### Directional Icons & Motion
Arrows and directional icons must flip in RTL:
```tsx
<ArrowIcon className="rtl:rotate-180" />
```
Existing RTL-aware components already handle this:
- `Marquee` switches animation name/direction in RTL
- `sheen` reverses sweep direction in RTL
- Inbox tab scroll direction and arrow keys adapt to `locale === "ar"`
- `send` icon mirrors in RTL within inbox tabs

## Typography

### Arabic Text
- **Cairo** font at all sizes (primary); Geist for Latin; Geist Mono for numbers/URLs/code
- Minimum body size: 14px (`text-sm`); message content uses `.oul-message-text` (17px, 1.7 line height)
- Line height: `leading-relaxed` for Arabic readability
- Letter spacing: `tracking-normal` or `tracking-tight` — never `tracking-wide` for Arabic
- Use `text-balance` for headings and `text-pretty` for paragraphs

### Mixed Content
- Arabic text inherits `dir="rtl"`
- URLs, usernames, code, timestamps, and profile links always use `dir="ltr"`
- Email inputs and password fields use `dir="ltr"`
- Example: handle `@username` renders in `dir="ltr"` even inside the RTL profile header

### Number & Date Formatting
- Use `Intl.NumberFormat` / `Intl.DateTimeFormat` with `ar-EG` for Arabic and `en-US` for English
- `MessageCard` formats dates with `Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", ...)`
- `Counter` formats numbers with `Intl.NumberFormat`
- Analytics peak hour is currently reported in UTC (documented in UI copy)

### Arabic Search Normalization
Inbox search normalizes text with:
- `normalize("NFD")`
- Removes tashkeel/harakat (`\u064B-\u065F\u0670`)
- Unifies `أ إ آ ٱ → ا`, `ة → ه`, `ى → ي`
- Highlights matches using a tolerant regex with the same equivalences
- Searches message content, reply content, and (in the Sent tab) recipient usernames

Keyword filtering is separate and uses `String.prototype.normalize("NFKC")` + lowercasing + tashkeel removal (see `lib/keyword-filter.ts`).

## Bilingual Copy

- All UI strings live in `i18n/dictionaries/ar.json` and `en.json`; both files must have the same keys (tests enforce structural parity).
- Client components receive `dict` props; server components call `getDictionary(await getLocale())`.
- Server actions return error/message **keys** (e.g., `"rateLimited"`, `"usernameTaken"`), which components map through dictionaries.
- Keep Arabic and English keys/tests in sync when adding features.

## Testing Checklist

- [ ] Text wraps correctly in Arabic
- [ ] No horizontal overflow at 360px
- [ ] Icons/arrows flip where needed
- [ ] Forms are usable in RTL
- [ ] Numbers and dates display correctly
- [ ] Navigation and tab order follow RTL reading flow
- [ ] English LTR screen verified as secondary
- [ ] Search handles Arabic variants (hamza/taa marbuta/yaa/tashkeel)
