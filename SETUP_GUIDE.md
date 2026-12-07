# WING KONG — Supabase & Vercel Setup Guide

## 1. Create Your Supabase Project & Run the SQL Schema
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
3. This creates all tables (`profiles`, `menu_items`, `festival_offers`, `orders`, `order_items`, `loyalty_transactions`, `settings`, `site_activity`), triggers, Row Level Security (RLS) policies, Realtime publications, and seeds the official **WING KONG** menu.

## 2. Configure Environment Variables
1. In Supabase Dashboard, go to **Project Settings → API**.
2. Copy **Project URL** and **anon public** key (never use `service_role` in frontend code).
3. Create a `.env` file locally (or add them in Vercel **Project Settings → Environment Variables**):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

## 3. Enable Email OTP & Google OAuth Providers
### Email 6-Digit OTP
1. Go to **Authentication → Providers → Email**.
2. Enable **Email** and ensure **Confirm email** / **Enable Email OTP** is turned on.
3. Under **Authentication → Email Templates → Magic Link / One-Time Password**, include `{{ .Token }}` in the email body so users receive their 6-digit OTP code directly.

### Custom SMTP (Recommended for Production Reliability)
1. Go to **Project Settings → Authentication → SMTP Settings**.
2. Toggle **Enable Custom SMTP** and enter your provider details (Resend, Brevo, AWS SES, or Postmark).
3. Set sender email (e.g., `orders@wingkong.in`) and sender name (`WING KONG`).

### Google OAuth
1. In Google Cloud Console, create an **OAuth 2.0 Client ID** (Web application).
2. Add your Supabase callback URL to **Authorized redirect URIs**:
   `https://<your-project-id>.supabase.co/auth/v1/callback`
3. In Supabase Dashboard → **Authentication → Providers → Google**, toggle **Enabled** and paste your Google Client ID and Client Secret.

## 4. Create the First Owner (`admin`) & Staff Accounts
1. Sign up once via `/signup` (or create a user in Supabase **Authentication → Users → Add user** with email & password so the owner can sign in at `/admin/login`).
2. In Supabase **SQL Editor**, promote that user to `admin` (Owner):
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'owner@wingkong.in';
   ```
3. You can also promote team members to `staff` either in the **Admin Dashboard → Customers & Team** tab or via SQL:
   ```sql
   update public.profiles
   set role = 'staff'
   where email = 'staff@wingkong.in';
   ```
   - `admin` (Owner): Full access (Orders, Menu Availability/CRUD, Shop Open/Closed, Festival Offers, Customers & Staff Roles, Loyalty & Traffic Settings).
   - `staff`: Kitchen & Counter access (Orders status updates, Menu Availability toggle, Shop Open/Closed toggle, Festival Offers).

## 5. Deploy to Vercel & Configure Redirect URLs
1. Push your repository to GitHub and import it in [vercel.com](https://vercel.com) (free tier).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables and deploy. (`vercel.json` is already included so `/admin`, `/login`, and `/orders` work on browser refresh.)
3. Copy your deployed domain (e.g., `https://wing-kong.vercel.app`).
4. In Supabase Dashboard → **Authentication → URL Configuration**:
   - **Site URL**: `https://wing-kong.vercel.app`
   - **Redirect URLs**: Add both:
     - `https://wing-kong.vercel.app/**`
     - `http://localhost:3000/**`
