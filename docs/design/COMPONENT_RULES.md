# Component Rules — قول

## Before Creating a Component

1. Check if an existing component already handles this pattern
2. Check if this can be achieved with a simple HTML element + Tailwind
3. Only create a component if the pattern is used 3+ times

## Component Hierarchy

### Primitive Components (reusable atoms)
- `Button` — primary, secondary, ghost, destructive variants
- `Input` — text input with label
- `Textarea` — multi-line input
- `Badge` — small status indicator
- `IconButton` — icon-only button with tooltip

### Product Components (domain-specific)
- `MessageCard` — displays a received anonymous message
- `MessageComposer` — form for sending anonymous messages
- `ProfileHeader` — user avatar, username, bio
- `ShareBar` — profile link copy and social share
- `StoryCard` — shareable Instagram/story image
- `StatDisplay` — single analytics metric

## Component Rules

### 1. No Excessive Wrapping
```tsx
// ❌ Bad
<div className="rounded-3xl border bg-card p-6 shadow-xl">
  <div className="rounded-2xl border bg-muted p-4">
    <p>Content</p>
  </div>
</div>

// ✅ Good
<div className="border-b border-border py-4">
  <p>Content</p>
</div>
```

### 2. No Gradient Decoration
```tsx
// ❌ Bad
<div className="bg-linear-to-r from-primary-600 via-purple-600 to-pink-600">

// ✅ Good
<div className="bg-primary-600">
```

### 3. Use Semantic HTML
```tsx
// ❌ Bad
<div onClick={...} className="cursor-pointer">

// ✅ Good
<button type="button" onClick={...}>
```

### 4. SVG Icons over Emojis
```tsx
// ❌ Bad (emoji as UI icon)
<span>🔒</span> Settings

// ✅ Good (SVG icon)
<LockIcon className="w-4 h-4" /> Settings

// ✅ OK (emoji as content)
<span>❤️</span> // User reaction - this IS content
```

### 5. Consistent Spacing
Use Tailwind's default spacing scale. Avoid fractional values.
```tsx
// ❌ Bad
className="p-3.5 gap-2.5 mb-1.5"

// ✅ Good
className="p-4 gap-2 mb-2"
```

### 6. Limit Visual States
A component should have maximum 3 visual states:
- Default
- Active/Selected
- Disabled/Error

Do not create unique visual treatments for: starred, pinned, public, flagged, reported — use subtle text labels instead of colored pill badges for each.
