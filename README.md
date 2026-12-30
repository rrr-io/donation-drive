# Donation drive

Donation form and public record of verified donations. Donors send their payment details and a screenshot; admins confirm the amount that arrived; only confirmed amounts are published.

React + Vite static site on rio-server. Data, screenshots and emails are handled by a Google Apps Script in the project's own Google account. **The server stores no donation data.**

```
browser ── static files ──> Caddy, /srv/donation-drive
   └────── JSON ──────────> Apps Script web app ──> Google Sheet (private)
                                                └─> Google Drive (screenshots, artwork)
```

## Run locally

```bash
npm install
npm run dev     # :5173, demo with sample data
npm test        # vitest, a few seconds
```

Without `VITE_API_URL` the site is a demo: every page works, including `/admin`, and nothing is saved. Put the web app URL in `.env.local` to use the real data.

## Layout

- `src/pages/`: overview, donations, form, tracking, admin shell
- `src/lib/defaults.js`: the look of a new site; `apps-script/Settings.js` holds the same values
- `src/admin/`: review queue, drives, appearance, team
- `src/api/`: `client.js` talks to the script, `demo.js` stands in for it
- `apps-script/`: the Google side. `Http.js` is the entry point, `Repository.js` the only file that touches the sheet
- `apps-script/Mail.js` sends the emails; their words are edited in Admin > Appearance > Emails and `src/lib/emails.js` previews them
- `tests/`: `fakeGoogle.js` runs the real `apps-script/` files against in-memory Google services

Never edit the script in the Google editor: the next deploy overwrites it.

## Deploy the site

Push to `main`: tests, build, then `rsync` of `dist/` to `/srv/donation-drive/`. It needs the usual `SSH_HOST`, `SSH_USER` and `SSH_KEY` secrets.

Once only: point the DNS of `donate.enhypenvoting.com` to the server and add the block in `deploy/Caddyfile` to `/srv/caddy/Caddyfile`. For another hostname, change it there, in `SITE_URL` and in the OAuth client below.

The site is now online as a demo. Continue below to connect the real data.

## Connect Google (once)

Do all of this signed in with the project's Google account, ideally in its own Chrome profile.

1. **Turn on the Apps Script API** at https://script.google.com/home/usersettings.
2. **Create the script** at https://script.new. Copy the Script ID from Project Settings.
3. **Push the code.** Create `.clasp.json` (it is git-ignored) with your Script ID:

   ```json
   { "scriptId": "YOUR_SCRIPT_ID", "rootDir": "apps-script" }
   ```

   ```bash
   npm run script:login     # choose the project's account
   npm run script:push
   ```

4. **Run `setup`.** Reload the script editor, open `Setup.gs`, choose `setup` and press Run. Google warns that the app is not verified, because it is your own: Advanced, then Go to the project. This creates the sheet, the Drive folders and the first owner.
5. **Create the sign-in client** at https://console.cloud.google.com: new project, configure the consent screen (External; home page is the site, privacy policy is `/privacy`; then publish the app), and create an OAuth client of type Web application. Authorized JavaScript origins: `https://donate.enhypenvoting.com`, `http://localhost`, `http://localhost:5173`.
6. **Add two script properties** in Project Settings: `GOOGLE_CLIENT_ID` (from step 5) and `SITE_URL` (`https://donate.enhypenvoting.com`).
7. **Create the deployment:** `npm run script:create-deployment`. The web app URL is `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`. Opened in a private window it should show JSON with `"ok":true`.
8. **Tell GitHub** (Settings, Secrets and variables, Actions):

   | Kind | Name | Value |
   |---|---|---|
   | Secret | `CLASPRC_JSON` | contents of `~/.clasprc.json` |
   | Variable | `APPS_SCRIPT_ID` | Script ID |
   | Variable | `APPS_SCRIPT_DEPLOYMENT_ID` | Deployment ID |
   | Variable | `VITE_API_URL` | web app URL |

   `CLASPRC_JSON` is a login to the Google account: secret, never a variable, never in Git.

9. Run the workflow again, open `/admin`, sign in, add payment details to a drive and open it.

If a later change needs a new permission in `appsscript.json`, run `setup` again from the editor to approve it.

## How the data is kept

- **Donations** is the only copy of each donation. Each drive also gets its own tab, a live filtered view: read it, don't type in it.
- The spreadsheet and both Drive folders must stay private. The script publishes only tracking number, date, drive and verified amount.
- Every review and change is listed in the **Log** tab with who made it.
- A free Google account sends about 100 emails a day and holds 15 GB. Every donation sends a confirmation and every review a result; the last 30 of the day are kept for confirmations. When emails run out, donations still work and the tracking number is shown on screen.
- The site accepts 200 donations an hour (`LIMITS` in `apps-script/Config.js`).
