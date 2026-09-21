This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Required protection configuration

Anonymous messaging is disabled unless both variables below are configured. Use a
long random value for `FINGERPRINT_SECRET`; it is used only to HMAC the request's
IP and user-agent with a daily rotation, and neither raw value is stored.

```env
REDIS_URL="redis://..."
FINGERPRINT_SECRET="long-random-secret"
# Optional comma-separated system keywords, e.g. BLOCKED_KEYWORDS="word1,word2"
BLOCKED_KEYWORDS=""
```

### Neon Object Storage for avatars

Provision a public-read bucket (for example, `assets`) in Neon, then use its
S3-compatible credentials. The AWS SDK reads `AWS_ACCESS_KEY_ID` and
`AWS_SECRET_ACCESS_KEY` automatically.

```env
S3_BUCKET="assets"
S3_ENDPOINT="https://your-neon-s3-endpoint"
S3_PUBLIC_BASE_URL="https://your-public-assets-endpoint/assets"
AWS_REGION="us-east-1"
```

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
