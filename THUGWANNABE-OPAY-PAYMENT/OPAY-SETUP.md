# THUGWANNABE — OPay payment setup

This build adds an OPay-hosted checkout flow to `checkout.html`.

## Important
The private OPay key must **never** be placed in HTML, JavaScript, or this ZIP.
The private key that was previously pasted into chat should be rotated before real payments.

## Supabase Edge Functions
Deploy:
- `supabase/functions/create-opay-payment`
- `supabase/functions/opay-callback`

Set these server-side secrets:
- `OPAY_MERCHANT_ID=256626092308264`
- `OPAY_PUBLIC_KEY=<your current OPay public key>`
- `OPAY_SECRET_KEY=<your rotated OPay private/secret key>`
- `OPAY_BASE_URL=https://sandboxapi.opaycheckout.com` for testing
- `SITE_URL=https://your-domain.example`
- `OPAY_CALLBACK_URL=https://your-domain.example/functions/v1/opay-callback`

The checkout calls the `create-opay-payment` Edge Function and redirects the customer to the `cashierUrl` returned by OPay.

## Verification
The callback function deliberately leaves orders as `pending`. Before production, configure OPay callback signature verification and/or the OPay payment-status API, then change the order to `paid` only after server-side verification.

Do not treat the browser return URL as proof of payment.
