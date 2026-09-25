# UX Rules — قول

## Core Principle

Every interaction should serve the core user journey:

1. Share your profile link
2. Receive anonymous messages
3. Read and react to messages
4. Reply and share publicly

## Mobile First

- Design for 360px width first
- Test at: 360, 375, 390, 412, 768, 1024, 1280+
- Touch targets: minimum 44x44px
- No horizontal overflow
- No tiny text below 11px

## Information Hierarchy

### Inbox

1. **Primary**: Message content
2. **Secondary**: Reply action, share action
3. **Tertiary**: Date, trust score, moderation

### Profile

1. **Primary**: Message composer (textarea)
2. **Secondary**: Username, bio
3. **Tertiary**: Public replies, share link

### Analytics

1. **Primary**: One key insight (total messages or visitors)
2. **Secondary**: Activity chart
3. **Tertiary**: Detailed breakdowns

## Loading States

- Skeleton loading for content areas
- Inline spinner for buttons
- No full-page loading screens

## Empty States

- Clear message explaining what will appear
- Single CTA action
- No emoji decoration
- No dashed borders

## Error Handling

- Inline error messages near the relevant input
- Toast for transient errors
- Clear retry actions
- No emoji in error messages

## Feedback

- Toast notifications for actions (reply sent, link copied)
- Button loading state for async actions
- Optimistic updates where safe
