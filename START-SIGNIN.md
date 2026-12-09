# Synq — Google sign-in and automatic refresh

This patch is for the combined Person A + Person B project with Date Parser V2. It adds Google sign-in, encrypted Gmail offline access in an HttpOnly cookie, automatic refresh when the dashboard opens and every five minutes while visible, and a manual Refresh button. It replaces the old Import mail panel. No new dependencies, database tables or paid plans are required.

## 1. Copy the patch
Stop the dev server with Ctrl+C. Extract this ZIP, then copy its contents into your existing `D:\Synq\Synq_Person_A_Frontend` directory, merging app and lib folders and replacing matching files. Do not delete your current project or `.env.local`. This patch does not include any real credentials. Your previous anonymous cloud workspace remains in the database; a Google login creates or opens its own user workspace. Demo mode uses separate local sample records.

## 2. Enable Google provider in Supabase
Open your existing Synq Supabase project. Authentication > Sign In / Providers > Google. Enable Google and enter the existing Google OAuth Web Client ID and Client Secret from Google Auth Platform > Clients > your Synq Web Client. Copy the callback URL displayed by Supabase (normally `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`). Save the Google provider.

In Supabase Authentication > URL Configuration, set Site URL to `http://localhost:3000` while testing locally. Add `http://localhost:3000/` to Redirect URLs. If deploying, use the production URL for Site URL and allow both localhost and the exact production URL in Redirect URLs.

## 3. Add Supabase callback to your existing Google OAuth client
Open https://console.cloud.google.com/auth/clients and select the same Synq Web Client. Under Authorized redirect URIs (not JavaScript origins), add the exact Supabase callback URL from Step 2. Save. Keep the existing localhost JavaScript origins. Keep the application in Testing mode with authorized test users and the Gmail read-only scope. Do not bypass account or institutional restrictions.

## 4. Add server-only settings
Open the existing `.env.local` in VS Code. Keep all three current NEXT_PUBLIC values. Add these new lines:

```
GOOGLE_CLIENT_SECRET=your_existing_google_client_secret
SYNQ_TOKEN_KEY=your_64_character_random_hex_key
SYNQ_APPROVED_SENDERS=
```

Generate the random key in your VS Code terminal with:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output as SYNQ_TOKEN_KEY. Keep the same key across restarts; rotating it requires reconnecting Gmail. Never expose it or GOOGLE_CLIENT_SECRET with NEXT_PUBLIC_ or commit them to GitHub. Do not add Supabase service-role credentials. Check `.gitignore` already excludes `.env.local`. The Google secret is used by server-side token refresh and Supabase Google OAuth, not the client.

## 5. Test no-label mode
Leave SYNQ_APPROVED_SENDERS blank for a privacy-preserving live API test. In your authorized test Gmail account, send yourself an invented message with subject `[SYNQ-DEMO] Campus Coding Challenge`. Body:

```
Event: Campus Coding Challenge
Event Date: 20 December 2026
Registration Deadline: 18 December 2026
Team Size: 2–4 members
```

No Gmail label is needed. The safe default checks recent self-sent messages with this subject marker. It never fetches full content of nonmatching senders. The marker is only needed in this synthetic test mode.

Run `npm test` (17 tests expected) and `npm run dev`. Open http://localhost:3000. Select the consent checkbox and Continue with Google. Choose the approved test Gmail account. If Google permits, authorize read-only access. Synq should automatically sync and populate the dashboard. Refresh the browser: the existing Supabase login should persist and the server should renew Gmail access without requesting the Google popup again. Click Refresh to sync new mail. Test starring an event, setting participation status, and refreshing. Demo mode is available on the sign-in page if cloud authorization fails.

## 6. Optional approved campus sources
Only when authorized by the institution and users, configure the comma-separated exact sender email addresses in SYNQ_APPROVED_SENDERS, for example `events@example.edu,academics@example.edu`. Prefer specific announcement addresses; `@example.edu` also supports a whole approved domain if appropriate. Restart the server after changes. In approved sender mode, no subject marker or manual Gmail labels are required. Synq checks sender metadata, then locally extracts relevant campus/academic messages; unrelated messages from other senders are excluded. Sender header matching is a content filter, not a verification of sender identity. Limit: 25 recent candidate messages in a 30-day window per refresh; not a complete inbox import. Dates still need review when ambiguous. Raw mail and access tokens are not stored in the database, but derived titles, dates and details are stored under existing RLS. Google provider refresh tokens are encrypted in an HttpOnly browser cookie, bound to the signed-in user, and are not stored in localStorage. Supabase session tokens are stored by its auth client in the browser. Logout clears the local Gmail cookie; Disconnect Gmail also attempts Google token revocation. Existing extracted records remain after disconnection.

## 7. Commit only after local verification
```
git status
npm test
npm run build
git add app/page.js app/globals.css app/api/mail/route.js lib/store.js lib/account.js lib/mail-policy.js lib/mail-crypto.js lib/mail-server.js tests/mail.test.js .env.example START-SIGNIN.md
git commit -m "Add persistent Google sign-in and automatic Gmail refresh"
git push origin HEAD
```

No `.env.local` in the commit. If the dev server is still running, stop it before `npm run build`. For Vercel add the three existing public environment variables and the three new server settings in its environment settings, then redeploy. The new code uses a Next.js server route, not a static-only export. Supabase needs the deployed origin in its Redirect URLs; Google still uses Supabase's callback URI. Test the deployed login separately.

## Limits
Google external Testing refresh tokens with Gmail scopes generally expire after seven days. Google can also revoke access; Synq then displays Reconnect Gmail. Sync runs on open/refresh and every five minutes while visible, not when the website is closed. The patch passes mocked Gmail, crypto and extraction tests, and JSX syntax was checked; live OAuth, database, and the production build must be verified with your accounts and dependencies. A broad public release using restricted Gmail scopes requires Google policy compliance and potentially verification/security assessment. Keep this prototype restricted to approved users. No new billing or infrastructure is required for the intended free-tier test, subject to eligibility and quotas.
