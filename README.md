This is a Next.js crypto analytics dashboard. CoinGecko requests go through the
server-side `/api/coingecko` proxy so the API key is never shipped to the browser.

## Environment variables

Copy `.env.example` to `.env.local` for local development and set
`COINGECKO_API_KEY` to your CoinGecko Demo key. In Vercel, add the same variable
under **Project Settings →  Environment Variables** for Preview and Production.

Do not prefix this variable with `NEXT_PUBLIC_`, commit `.env.local`, or paste the
key into client-side code.

### Supabase Auth

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL` to your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your publishable key. The legacy
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is also supported.

Never put a service-role key in a `NEXT_PUBLIC_` variable or commit it. In
Supabase, enable the Email provider and email confirmation. Add this redirect
URL to the project's allowed redirect URLs, replacing the origin with the
environment you are using:

```text
https://your-domain.example/auth/callback
```

The app uses `@supabase/ssr` cookie sessions, refreshes them in `src/proxy.ts`,
and protects `/profile` and `/watchlist` on the server. The callback route also
handles the PKCE `code` flow and email `token_hash` confirmation.

For Vercel, add the same public variables under **Project Settings → Environment
Variables** for Preview and Production (or Development). Do not store the
service-role key there unless a separate server-only integration requires it.

## Getting Started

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

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.