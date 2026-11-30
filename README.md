This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Environment Variables

Set these variables in `.env.local` for local development and in the Vercel
project settings for each deployment environment:

- `MONGODB_URI` — MongoDB connection string; required for database-backed pages
  and sign-in.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Google OAuth credentials.
- `FACEBOOK_CLIENT_ID` and `FACEBOOK_CLIENT_SECRET` — Facebook OAuth credentials.
- `NEXTAUTH_SECRET` — Auth.js session/JWT secret.
- `NEXT_PUBLIC_SITE_URL` — deployed site origin, used when creating moderator
  invitation links.
- `NEXT_PUBLIC_SUPPORT_EMAIL` — optional public email address; enables the Contact
  page email link.
- `NEXT_PUBLIC_SUPPORT_WHATSAPP` — optional public WhatsApp number in international
  format; enables the Contact page WhatsApp link.
- `BKASH_PAYMENT_NUMBER` and `NAGAD_PAYMENT_NUMBER` — public receiving numbers
  for manual payments. Each method is enabled only when its value is configured.
- `BANK_TRANSFER_BANK_NAME`, `BANK_TRANSFER_ACCOUNT_NAME`, and
  `BANK_TRANSFER_ACCOUNT_NUMBER` — required to enable bank transfer.
- `BANK_TRANSFER_BRANCH` and `BANK_TRANSFER_ROUTING_NUMBER` — optional bank
  transfer details.

The checkout and order confirmation page display these receiving details to
customers. Configure only public store payment destinations, never payment
passwords, PINs, OTPs, or API secrets. Cash on Delivery does not require these
variables. Add the values in Vercel's server-side environment settings and
redeploy; do not use `NEXT_PUBLIC_` prefixes for these variables.

For Google sign-in in production, add
`https://<your-domain>/api/auth/callback/google` as an authorized redirect URI
in the Google OAuth client configuration. Keep secrets in Vercel environment
variables; do not commit them.

For Facebook sign-in, configure the Facebook app's OAuth redirect URI as
`https://<your-domain>/api/auth/callback/facebook` and set the credentials above.
Facebook must provide an email address for account creation. Phone registration
is currently a UI demo only: it does not send an SMS, verify a number, or create
an account.

The Privacy Policy and Terms & Conditions pages contain starter drafts with
editable placeholders and must be reviewed before publication. The return and
exchange policy is intentionally marked as coming soon until its terms are finalized.

## Coupon Codes

Administrators with coupon-management permission can manage codes at
`/admin/coupons`. Codes support a percentage or fixed BDT discount and can be
activated or deactivated. Discounts apply to the merchandise subtotal before
delivery; percentage results are rounded to the nearest whole BDT and capped
at the subtotal. This simple coupon system does not impose expiry dates or
usage limits. Checkout previews use current catalogue prices, while the order
API independently revalidates the code and recalculates all item prices,
discounts, delivery, and the final total before saving an order. Orders retain
a snapshot of the applied coupon and discount.

## Wishlists and Reviews

Guest wishlists are kept in the browser. After sign-in, saved fragrances are
merged into the customer's account so they are available across devices.
Verified-purchase reviews are held for moderation; administrators can approve
or reject them at `/admin/reviews`. Existing reviews remain visible unless a
moderator changes their status.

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
