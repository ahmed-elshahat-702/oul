# Copy Rules — قول

> Updated December 17, 2026

## Where Copy Lives

All user-facing copy is defined in `i18n/dictionaries/ar.json` and `en.json` (same structure; TypeScript types come from the dictionaries). Sections include `common`, `nav`, `auth`, `profile`, `prompts`, `social`, `inbox`, `landing`, `settings`, `analytics`, `clues`, and `manifest`. Server actions return message/error **keys** that the UI maps through these dictionaries.

## Voice & Tone

- **Direct**: Say what you mean
- **Casual Egyptian Arabic**: Not formal MSA, not slang
- **Friendly**: Like a friend explaining something
- **Brief**: Short sentences, clear actions

## Banned Phrases

Do NOT use these generic AI-generated phrases:

| ❌ Banned | ✅ Alternative |
|---|---|
| "تجربة سلسة" | (don't describe the experience, let it be experienced) |
| "أطلق العنان" | (just say what the feature does) |
| "اكتشف قوة..." | "استخدم..." |
| "حلول متكاملة" | (describe the specific solution) |
| "Unlock your potential" | (not our voice) |
| "Seamless experience" | (not our voice) |
| "Powerful insights" | "إحصائياتك" |
| "Next-generation" | (just describe the feature) |

## Button Labels

| Action | Arabic | English |
|---|---|---|
| Submit message | "أرسل" | "Send" |
| Copy link | "انسخ الرابط" | "Copy link" |
| Share | "شارك" | "Share" |
| Reply | "رد" | "Reply" |
| Delete | "حذف" | "Delete" |
| Cancel | "إلغاء" | "Cancel" |
| Save | "حفظ" | "Save" |
| Star | "نجمة" | "Star" |
| Pin to profile | "ثبّت على الملف" | "Pin to profile" |

## Empty States

Keep empty state text actionable:

```
// ❌ Bad
📭 لا توجد رسائل حتى الآن! شارك رابطك واستقبل رسائل مجهولة من أصدقائك!

// ✅ Good
لا توجد رسائل بعد. شارك رابطك لاستقبال أول رسالة.
```

## Error Messages

Be specific and helpful, and always come from dictionary keys:

```
// ❌ Bad
حدث خطأ ما

// ✅ Good
لم يتم إرسال الرسالة. حاول مرة أخرى.
```

## Numbered / Counted Copy

- Use placeholders for counts and names (`{username}`, `{count}`) instead of string concatenation.
- Arabic pluralization stays inside the dictionary value; don't assemble sentences in components.
- Never ship an English string as a fallback inside Arabic UI (and vice versa); add the key to both dictionaries.
