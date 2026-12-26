# ZEVRN Deployment & Operations Guide

## 1. Environment Variables (`.env`)

Copy `.env.example` to `.env` and configure:

- `APP_URL=https://zevrn.in`
- `ADMIN_EMAIL=zevrn74@gmail.com` *(recommended)*: Authorized administrator email used when `ADMIN_PASSCODE` is set.
- `ADMIN_PASSCODE` *(recommended for Vercel)*: Server-side administrator passcode. If omitted on first launch, visit `/admin` to claim your administrator credentials once via the First-Run Setup screen.
- `SESSION_SECRET` *(recommended for Vercel)*: Strong random string (32+ characters) used to sign admin and customer session tokens consistently across serverless cold starts.
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` *(required for persistent Vercel production)*: Connects PostgreSQL as the primary database and automatically creates the public `zevrn-assets` Storage bucket for permanent image uploads.
- `RESEND_API_KEY` *(optional)*: Add your Resend API key (`re_...`) to send live transactional emails to customers and `zevrn74@gmail.com` for every COD order and status transition.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` *(optional alternative to Resend)*: Configure any standard SMTP relay or Gmail App Password to dispatch live order emails via Nodemailer.
- `EMAIL_FROM`: Verified sender address, e.g. `ZEVRN <orders@zevrn.in>`.
- `VITE_GA_ID` & `VITE_META_PIXEL_ID` *(optional)*: Analytics IDs (also editable live in `/admin` -> Website CMS Editor).

## 2. Running Locally / Full-Stack Server

```bash
npm install
npm run dev       # Development server on port 3000
npm run build     # Production client bundle in dist/
npm run start     # Production Express + API + SPA server on port 3000
```

## 3. Deploying to Vercel (`zevrn.in`)

1. Export/push this repository to GitHub and import into Vercel (Node 22+ is configured automatically via `package.json`).
2. Vercel detects `vercel.json` automatically (`npm run build` -> `dist/`), and routes `/admin` and `/admin/*` directly to the SPA without 404 errors.
3. For persistent multi-region production database, auth sessions, and permanent image uploads on Vercel:
   - Run `supabase/schema.sql` in your Supabase SQL editor.
   - Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSCODE`, `SESSION_SECRET`, and `RESEND_API_KEY` (or `SMTP_*`) in Vercel Project Settings -> Environment Variables.
   - Trigger a **Redeploy** so the updated environment variables take effect.
   - Image uploads from `/admin` automatically create and use the public Supabase Storage bucket `zevrn-assets`.
4. Connect your custom domain `zevrn.in` in Vercel -> Domains.

## 4. Administrator Setup

1. Open `/admin` in your browser (deep links like `/admin/orders`, `/admin/products`, and `/admin/cms` also work directly).
2. If `ADMIN_PASSCODE` is not set in environment variables, complete the **Claim Administrator Access** form once (pre-filled with `zevrn74@gmail.com`) to lock the dashboard with a hashed password.
3. Inside `/admin`, you can manage all **COD Orders**, **Products & Multi-Angle Images**, **Coupons**, **Customers & Order History**, **Email Notifications**, **Database & SQL Editor**, and edit **all live website banners, copy, About Us sections, Instagram gallery, social links, policies, FAQs, and checkout settings** without writing code.
