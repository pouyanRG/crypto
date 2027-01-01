This is a Next.js crypto analytics dashboard. CoinGecko requests go through the
server-side `/api/coingecko` proxy so the API key is never shipped to the browser.

## Environment variables

Copy `.env.example` to `.env.local` for local development and set
`COINGECKO_API_KEY` to your CoinGecko Demo key. In Vercel, add the same variable
under **Project Settings →  Environment Variables** for Preview and Production.

Do not prefix this variable with `NEXT_PUBLIC_`, commit `.env.local`, or paste the
key into client-side code.

## Supabase Auth

Set these public variables locally and in each Vercel environment:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` for older projects)

The browser and server clients share Supabase auth cookies. `src/proxy.js`
refreshes the session and protects `/profile`; never put a service-role key in
a `NEXT_PUBLIC_` variable or browser code.

For email confirmation and Google sign-in, configure the Supabase Auth site URL
and redirect allowlist with the deployed origin's `/auth/callback` URL (and
`http://localhost:3000/auth/callback` for local development). Keep
**Confirm email** enabled and **Allow unverified email sign-ins** disabled so a
password session is never created before verification.

### Email OTP setup

Supabase sends a link by default. To let users enter the one-time code in the
app, add `{{ .Token }}` to both of these templates in
**Authentication → Email Templates**:

- **Confirm sign up** (used after `signUp`)
- **Reset password** (used after `resetPasswordForEmail`)

For example, the confirmation template can contain:

```html
<h2>Confirm your email address</h2>
<p>Your verification code is <strong>{{ .Token }}</strong>.</p>
<p>Enter this 6 or 8 digit code in Crypto. It expires in one hour.</p>
```

Use the same `{{ .Token }}` variable in the reset-password template. The app
verifies sign-up codes with `type: "email"` and recovery codes with
`type: "recovery"`, then updates the password with `updateUser`. You can also
keep a confirmation link in the template for link-based fallback; a link and
its code share the same one-time token, so opening the link consumes it.

The current project is configured for 8-digit codes with a one-hour expiry;
the input accepts both 6- and 8-digit codes. Code length and expiry can be
changed in **Authentication → Sign In / Providers → Email**. If template
editing is unavailable on the plan, configure a custom SMTP sender or use the
Supabase send-email hook as described in the Supabase documentation.

Google sign-in must be enabled separately in **Authentication → Sign In /
Providers → Google**. Existing Vercel environment variables are reused; no
service-role credential is required by this application.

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