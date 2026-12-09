# PERSON A — Frontend + Supabase + deployment

## 1. Together, first five minutes
- Agree A owns app/, lib/store.js, lib/frontend-fixture.js, supabase/, tests/fixture.test.js. B owns components/ImportPanel.js after baseline, lib/gmail.js, lib/extract.js, lib/samples.js, tests/extract.test.js.
- Read INTEGRATION.md. Use one private GitHub repository named synq. Add your teammate as collaborator. Create the repository EMPTY (no README, license or gitignore). Use your own permitted accounts.
- Extract Person A ZIP into an empty folder called synq. Open that folder in VS Code. Terminal > New Terminal. Check that package.json is visible.
- Install eligible Node.js 22 LTS, Git and VS Code if missing. Check `node -v`, `npm -v`, `git --version`.

## 2. Run the base and make the first real commit
```
npm install
npm test
npm run dev
```
Open http://localhost:3000; click Load sample emails. Four records should appear. Star an event, change its status, use the calendar and click Simulate deadline update. Refresh and verify preferences remain. Stop the server with Ctrl+C if you need the same terminal.

```
git init -b main
git status
git add .
git diff --cached --stat
git commit -m "Initialize Synq workspace with frontend test fixture"
git remote add origin https://github.com/YOUR-USERNAME/synq.git
git push -u origin main
git switch -c frontend
```
Replace YOUR-USERNAME with the actual repo owner. If Git asks for identity, use your own name and GitHub verified or no-reply email. Sign in via GitHub's official flow; do not paste secrets in chat. Send the repository URL to B as soon as main is pushed. If a repo already exists, clone it and coordinate with B before copying files; do not initialize an unrelated history.

## 3. Improve and test your actual frontend
- app/page.js: Overview, Opportunities, Academics, Important, Participation, Calendar, workload and event cards.
- app/globals.css: cinematic black/gold theme, responsive styles.
- lib/frontend-fixture.js: synthetic data only; do not modify the common data contract.
- lib/store.js: local storage and optional Supabase persistence.
- supabase/schema.sql: tables and row-level policies. Never disable RLS to fix errors.
- Do not edit components/ImportPanel.js after baseline; B owns it.
- Test stars, participation, filtering, sorting, timeline navigation, busy dates and refresh. Try a narrow browser window. Make meaningful improvements and commit them only after testing.
```
git status
git add app/page.js app/globals.css
git diff --cached --stat
git commit -m "Refine cinematic dashboard and responsive event cards"
git push -u origin frontend
```
Use a message that matches what actually changed. If no changes, skip the commit.

## 4. Optional free Supabase setup (eligible accounts only)
1. Open https://supabase.com/dashboard and create a Free project, if permitted. Do not upgrade or enable paid billing.
2. Open SQL Editor > New query. Paste supabase/schema.sql, then Run once. It creates items and preferences, with separate per-user RLS. If policies already exist, do not repeatedly run the script blindly.
3. In Authentication settings, enable anonymous sign-ins for this test project if permitted. Anonymous accounts are prototype sessions, not full cross-device Google login. Do not use real private emails.
4. Find Project URL and Publishable key (Connect or project API keys). Copy .env.example to .env.local using VS Code. Fill the two Supabase variables. Keep the Google field empty until B configures it. Never use the secret/service-role key.
5. Restart npm run dev. Import samples into the Cloud workspace. Refresh and verify the same records and preferences. If cloud fails, switch to Local workspace; local and cloud data are separate.
6. Check a second private browser session cannot see the first session's records. If RLS fails, stop cloud demo and use local.

Docs: https://supabase.com/docs/guides/auth/auth-anonymous ; https://supabase.com/docs/guides/database/postgres/row-level-security

## 5. Merge and deploy
Push your branch and open a GitHub pull request frontend -> main. Review changed files. B does the same for backend -> main. Merge both only when tests pass. On both laptops:
```
git switch main
git pull --ff-only origin main
npm install
npm test
npm run build
npm run dev
```
Use a separate terminal if dev is running. After B's merge there should be seven Node tests. Verify actual integrated Gmail test mode locally; A's temporary fixture panel should now be gone.

For optional free non-commercial deployment: open https://vercel.com, import the GitHub repository, select Hobby if eligible, add the exact NEXT_PUBLIC environment variables, deploy main. Send the resulting HTTPS origin to B for OAuth allowed origins; if Google client ID or cloud variables change, redeploy. Do not publicly expose private emails. If Vercel is unavailable, demo localhost.

## 6. Final checklist
- Four sample records; one stable update changes registration date, not count.
- Star and registration status persist after update and reload.
- Calendar has separate event and registration dates; busy dates are only same-day workload.
- Gmail test path (if authorized) imports only synthetic labelled messages.
- No secrets or real mail in git status/diff; test/build results recorded honestly.
- Demo both fallback and live features only if actually verified. Disclose AI-generated code and local classifier limitations. Chrome extension is optional future work.
