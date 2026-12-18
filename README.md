# Swaply

React + Vite marketplace connected to Supabase Free for real accounts and products.

## What is ready

- Accounts use Supabase Auth; passwords are never stored by the frontend.
- Products are loaded from and saved to the Supabase `posts` table.
- There are no demo products in the production flow: every listing belongs to its authenticated creator.
- No paid server is required: use GitHub Pages for the frontend and Supabase Free for PostgreSQL/API.

## Free Supabase setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the complete contents of `supabase/schema.sql`, and run it once.
3. Open **Project Settings > API** and copy the Project URL and the `anon` public key.
4. For local development, copy `.env.example` to `.env.local` and fill in:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_PUBLIC_KEY
```

5. For GitHub Pages, put these two values in the repository's Actions variables/secrets and expose them in the deploy workflow as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` before running `npm run build`.

The anon key is intended for browser use. Never put a Supabase `service_role` key in this repository or in Vite variables.

## Run locally

```bash
npm install
npm run dev
```

## Current demo behavior

- New visitors are sent to `/login` before accessing marketplace pages.
- Use **Create an account** to register. Each account has its own email/password and profile.
- Log out to switch accounts. Accounts and posts are stored in this browser using `localStorage` for demo purposes.
- The marketplace starts with four sample posts. Create a post from one account, then sign in with another account in the same browser to see it.
- Post ownership is associated with the account ID in the demo.
- Login/register visual transitions and the home hero are part of the UI demo.

## Build and test

```bash
npm run test
npm run build
```

## Important production note

Authentication and product writes use Supabase Auth, PostgreSQL, and Row Level Security. Reports and a few moderation-only UI details still need their own production tables if you want a complete moderation center. The rules in `docs/backend-post-authorization.md` must remain enforced on the server, not just in React.

## GitHub Pages

GitHub Pages hosts the static frontend for free. Enable Pages from the repository's Actions workflow or configure a Vite deployment workflow. Set the two Vite variables in the workflow environment so the deployed build can read Supabase.
