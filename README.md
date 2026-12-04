# Tally: personal expense tracker

A full-stack expense tracker built with Next.js 14, TypeScript, Tailwind CSS and Supabase (PostgreSQL + Auth). Sign up, record expenses and income, set monthly budgets, and see where your money goes. Every user can only ever see their own records.

**Live demo:** https://tally-expense-tracker-sepia.vercel.app

## Features

- **Accounts:** sign up, sign in, sign out, and reset a forgotten password by email. Every page except the sign-in pages requires an account.
- **Expenses:** add, edit and delete (with undo) expenses that have a date, amount, category and description. Search, filter by category and date range, sort, and export to CSV, JSON or TSV.
- **Income:** record, edit and delete income, and see the total and this month's amount.
- **Dashboard:** total income, total expenses and remaining balance. Also this month's spending compared to last month, spending by category, a 6-month trend chart and budget progress. Every figure is calculated from your database records.
- **Budgets:** set an overall monthly limit and a limit per category. See how much is left, with progress bars that turn amber at 80% and red when you go over. You can copy last month's budgets.
- **Import:** expenses saved in the browser by the older browser-only version can be moved into your account in one click.
- **Other:** loading placeholders, clear error messages, a responsive layout, and keyboard-friendly dialogs.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS |
| Server logic | Next.js Server Actions and Route Handlers, with input validation by Zod |
| Database | Supabase PostgreSQL with Row Level Security |
| Auth | Supabase Auth with cookie sessions (`@supabase/ssr`) |
| Tests | Vitest |
| Hosting | Vercel |

## How it is put together

```
Browser (React pages and contexts)
   │  calls Server Actions (src/app/actions/*)
   ▼
runAction()  →  checks the session, validates input with Zod, catches errors
   │  uses the repository interfaces (src/lib/repositories/types.ts)
   ▼
Supabase repositories  →  PostgreSQL, where RLS allows only rows with user_id = auth.uid()
```

- **Security in depth.** Data is checked in three places:
  - The browser validates forms.
  - The server validates every action again with Zod.
  - The database enforces check constraints and Row Level Security, and every query also filters by the user's id.
- **No secret keys in the app.** It only uses the public anon key together with the signed-in user's session. The `service_role` key is never needed.
- **SOLID structure:**
  - Server actions depend on repository interfaces, not on Supabase.
  - A new table only needs a new `RowMapper`, not changes to the repository class.
  - UI state is split into small providers (toasts, expenses, income, budgets) and reusable hooks (`useRecordStore`, `useRecordManager`, `useDraftForm`).

## Run it locally

You need **Node.js 18.17 or newer** and a free **Supabase** account.

### 1. Create the Supabase project

1. Go to https://supabase.com, create a project, and wait for it to finish starting.
2. Open **SQL Editor**. Paste in the whole of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) and click **Run**. This creates:
   - the tables, constraints and indexes
   - the six categories
   - the profile trigger
   - all Row Level Security policies
3. Click **New query** again. Paste in [`supabase/migrations/0002_grants.sql`](supabase/migrations/0002_grants.sql) and click **Run**. This lets signed-in users use the tables; RLS still limits each user to their own rows. Then run [`supabase/migrations/0003_lock_down_functions.sql`](supabase/migrations/0003_lock_down_functions.sql) the same way, so the API can't call internal functions directly.
4. Open **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/confirm`
5. Optional: for local testing you can turn off **Authentication → Providers → Email → Confirm email**, so new accounts can sign in straight away.

### 2. Configure the app

```bash
cp .env.example .env.local
```

Fill in `.env.local` using the values from **Project Settings → API**:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key (or the newer publishable key) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

Never put the `service_role` or secret key in this file. The app does not need it.

### 3. Install, test and start

```bash
npm install
npm test          # unit tests
npm run typecheck # TypeScript
npm run dev
```

Open http://localhost:3000. You'll be sent to the sign-in page. Create an account and you're in.

For a production build, run `npm run build` and then `npm start`.

## Deploy to Vercel

1. Push the repository to GitHub, GitLab or Bitbucket.
2. In Vercel, click **Add New → Project** and import the repository. Vercel detects Next.js automatically.
3. Under **Environment Variables**, add the three variables from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to your Vercel URL, for example `https://tally-yourname.vercel.app`.
4. Click **Deploy**.
5. In Supabase, open **Authentication → URL Configuration**:
   - Set **Site URL** to your Vercel URL.
   - Add `https://<your-app>.vercel.app/auth/callback` and `https://<your-app>.vercel.app/auth/confirm` to **Redirect URLs**.
6. Sign up on the live site and check that the confirmation and password-reset emails work.

### Optional: bot protection with Cloudflare Turnstile

The sign-in, sign-up and forgot-password forms can show a Cloudflare Turnstile "I'm human" check. Supabase then verifies it before it creates an account, signs someone in or sends a reset email. Turn it on in this order, otherwise nobody can sign in:

1. In the Cloudflare dashboard, open **Turnstile → Add widget**. Add the hostnames `localhost` and your Vercel domain, choose **Managed**, and create it. You get a **site key** and a **secret key**.
2. Add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (the site key) to `.env.local` and to Vercel's environment variables, then redeploy.
3. Check that the widget appears on the live sign-in page.
4. In Supabase, open **Authentication → Attack Protection** and turn on **Enable CAPTCHA protection**. Choose **Turnstile**, paste the **secret key**, and save.

### Optional: email links that work in any browser

By default, Supabase email links use the `?code=` flow, which only works in the browser that asked for the email. To let people open the links in any browser or on any device, edit the templates in **Authentication → Email Templates**:

- **Confirm signup:** `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
- **Reset password:** `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`

Both link styles are supported by the app.

## Project structure

```
supabase/migrations/0001_init.sql   database schema, RLS policies, triggers
src/middleware.ts                   refreshes the session, protects pages
src/app/
  (auth)/login, signup, forgot-password    sign-in pages
  auth/callback, auth/confirm              email link handlers
  reset-password/                          choose a new password
  page.tsx                                 Overview dashboard
  expenses/, income/, budgets/             main pages
  shared/[id]/                             share-link viewer (browser-only demo)
  actions/                                 Server Actions: auth, expenses, income, budgets
src/components/                     UI, the providers (Expenses, Income, Budgets, Toast), dialogs
src/hooks/                          useRecordStore, useRecordManager, useDraftForm, useFormAction
src/lib/
  repositories/                     storage interfaces and their Supabase versions
  validation/                       Zod schemas and text sanitizing
  auth/                             route rules, session helpers, messages
  supabase/                         client factories and environment checks
  analytics.ts, budgets.ts          pure calculation functions (unit tested)
```

## Database

| Table | Purpose |
|---|---|
| `profiles` | One row per user, created automatically on sign-up |
| `categories` | The six shared categories and their colors (read-only for users) |
| `expenses` | date, amount in cents, category, description |
| `income` | date, amount in cents, source |
| `budgets` | month, optional category (empty means overall), amount in cents. One per user, month and category |

Amounts are stored as integer cents to avoid rounding errors. Every user-owned table has select, insert, update and delete policies limited to `auth.uid() = user_id`, and signed-out visitors have no access at all.

## Known limitations

- **Sharing is still the browser-only demo.** A share is a copy stored in the browser that created it, so links don't work on other devices. The plan is to rebuild it on Supabase later, behind the existing `CloudStore` interface in `src/lib/cloud.ts`.
- **Categories are fixed** to the six defaults.
