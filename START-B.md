# PERSON B — Gmail + intelligence engine

## 1. Start in parallel
Install eligible Node.js 22 LTS, Git and VS Code if needed. While A initializes the shared repo, read the Gmail setup below and prepare synthetic emails. You can inspect these files now, but don't create a separate Git repository. B's ZIP is an overlay, not a full second Next.js app.

When A sends the shared GitHub repository URL, run in VS Code terminal:
```
git clone https://github.com/YOUR-TEAM/synq.git
cd synq
git switch -c backend
```
Replace YOUR-TEAM with actual repo owner. A must have added you as a collaborator. Extract the contents of this ZIP INTO that cloned synq directory. Allow replacing components/ImportPanel.js only (A's temporary sample importer). Keep A's app/, package.json, lib/store.js and supabase/ intact. Open the cloned folder in VS Code.

```
npm install
npm test
npm run dev
```
Open http://localhost:3000. Use Load sample emails. Expect seven Node tests after overlay (two fixture + five extraction). Verify Simulate deadline update changes existing hackathon date from 15 to 17 December without creating a fifth record. Confirm starred/registered preferences survive.

## 2. Your files
- lib/gmail.js: Google Identity Services token client, read-only Gmail API, synthetic labelled mail retrieval and body decoding.
- lib/extract.js: small supervised word classifier + structured field parser. Currently accepts ISO dates on labelled lines only. No external AI key. Do not claim general natural-language date understanding.
- lib/samples.js: invented test messages and one revision.
- components/ImportPanel.js: sample/Gmail import and error feedback. Calls A's `onImport(rows)` contract. Do not change app/page.js or database files.
- tests/extract.test.js: five extraction tests. Add tests for any improvement you make.

## 3. Set up Gmail, only if permitted
Use an eligible Google account and an independent authorised test Cloud project. Do not circumvent university restrictions, and do not use real institutional mail or forward restricted messages. If account settings or age eligibility prevent access, stick with sample mode.
1. Open https://console.cloud.google.com/ and select/create Synq. No paid billing or trial. If using No organization is permitted, select it for the independent project.
2. APIs & Services > Library > Gmail API > Enable.
3. Google Auth Platform: configure Branding (app name, support and developer email), Audience (External for permitted independent test account, Testing), add the test Gmail address under Test users. Data Access: request `https://www.googleapis.com/auth/gmail.readonly`. The scope is restricted and grants mailbox read access broadly, even though our code only retrieves the SYNQ-DEMO label. Never share access tokens.
4. Clients > Create client > Web application. Name it Synq Web. Under Authorized JavaScript origins, add `http://localhost:3000` (exact origin). If deploying, add the actual HTTPS Vercel origin once A gives it to you. No redirect URI required for this browser token model. Do not copy a client secret into the app.
5. Copy the OAuth client ID, not the secret, into `.env.local`:
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID
```
Keep A's existing Supabase entries if present. `.env.local` must never be committed. Restart npm run dev. A also needs the same public client ID in local/Vercel configuration after integration.

Official docs: https://developers.google.com/identity/oauth2/web/guides/use-token-model ; https://developers.google.com/workspace/gmail/api/auth/scopes

## 4. Create live synthetic test messages
In your authorised test Gmail, create the label SYNQ-DEMO. Send the invented test messages to yourself (do not use real announcements) and apply that label to the received messages. The importer queries only this label, newer_than:30d, up to 20 messages. Example email subject: Campus Hackathon. Body:
```
Event ID: hackathon-26
Title: Campus Hackathon
Event date: 2026-12-19
Register by: 2026-12-15 11:59 PM IST
Registration URL: https://example.com/register
Team size: 2-4
```
Second email subject: Linear Algebra Quiz. Body:
```
Task ID: math-quiz
Title: Linear Algebra Quiz
Due: 2026-12-15 10:00 AM IST
```
Click Connect Gmail & sync, select permitted test account and approve read-only access. Check dashboard for two Gmail records. To test an update, send a new labelled message with the SAME Event ID, title and event date, but change Register by to `2026-12-17 11:59 PM IST`. Sync again. Record identity should stay stable; status and star remain. Sample records and Gmail records are distinct sources, so test on a clean local session if needed.

## 5. Debugging
- Google button disabled: client ID missing, script not loaded or another import running. Restart server; check network and env spelling.
- origin_mismatch: use exact browser origin, e.g. http://localhost:3000, not a different port.
- access_denied / admin_policy_enforced / app blocked: check test-user setup and institutional rules. Never try to bypass policy. Use sample mode.
- Gmail HTTP 403: verify API enabled, account authorised and requested scope allowed. If unresolved, use sample mode.
- No messages: confirm exact SYNQ-DEMO label and recent synthetic mail.
- Missing dates: use ISO dates and exact labelled fields. Unknown date should remain null.
- No external AI API, no tokens in local storage or database, no raw email bodies in logs or repo.

## 6. Commit real progress
After verifying the imported B code, stage only your files. Review before committing; never stage .env.local. Example:
```
git status
git add lib/extract.js lib/samples.js tests/extract.test.js
git commit -m "Add local email classification and extraction tests"
git add lib/gmail.js components/ImportPanel.js START-B.md
git commit -m "Connect authorized Gmail test importer"
git push -u origin backend
```
These two commits describe the actual file groups. Don't manufacture timestamps or claim independently written code that was supplied by AI. Further commits should follow real changes and tests. If the event prohibits pre-event code, use only allowed material and disclose its provenance.

Open PR backend -> main. A reviews and merges after both branches are ready. Pull main, run npm test and npm run build, then jointly test the full workflow. If A's branch changed the shared import component, resolve with A instead of overwriting their work blindly.
