# Putting Paw Town online (free Cloudflare plan)

The whole game runs as one free Cloudflare Worker: it serves the game pages and the save API (`/api/*`), and keeps saves in a free D1 database. No card needed. It takes about 20 minutes, all in a web browser.

You need: the GitHub account that owns `stacey-k/paw-town`, and an email address for Cloudflare.

## 1. Create the Cloudflare account

1. Go to https://dash.cloudflare.com/sign-up, sign up with email and password, and click the link in the confirmation email.
2. If it asks what you want to do, skip it or pick the Free plan. You don't need a domain name.

## 2. Create the database

1. In the Cloudflare dashboard, open **Storage & Databases → D1 SQL Database → Create**.
2. Name it `paw-town`, leave the location on automatic, click **Create**.
3. Copy the **Database ID** shown (a long code like `3f2a…-…`).
4. On GitHub, open `wrangler.toml` in the repo, click the pencil (edit), replace `PASTE-YOUR-DATABASE-ID-HERE` with the ID, and **Commit changes** to `main`.

You don't need to create tables: the Worker makes them the first time it runs (they are listed in `api/schema.sql`).

## 3. Deploy from GitHub (recommended)

1. In the dashboard, open **Workers & Pages → Create → Import a repository** (under the Workers tab).
2. Connect GitHub when asked, allow access to `stacey-k/paw-town`, and pick it.
3. Settings:
   - Project name: `paw-town` (must match `name` in `wrangler.toml`)
   - Production branch: `main`
   - Build command: leave empty
   - Deploy command: `npx wrangler deploy`
4. Click **Save and Deploy**. When it finishes you get an address like `https://paw-town.<your-name>.workers.dev`.

From now on every push to `main` redeploys by itself. Each deploy first runs `node api/deploy/copy-content.js` (set in `wrangler.toml`), which copies `content/` into `public/content/` so the game can load its pets, items and quests. That copy is not in Git; never edit it.

## 4. Lock the setup with a code (do this before step 5)

So nobody else who finds the address can set up the family first:

1. Open the Worker (**Workers & Pages → paw-town**) → **Settings → Variables and Secrets → Add**.
2. Type: **Secret**. Name: `SETUP_CODE`. Value: any word you'll remember for 5 minutes (for example `pohutukawa-25`). **Deploy**.

## 5. Set up the family (on the iPad)

1. Open the `workers.dev` address in Safari on the iPad. You'll see "A grown-up needs to set up Paw Town first". Tap **Grown-up: set up**.
2. Type the setup code from step 4.
3. Choose a 4-digit grown-up PIN (twice). It opens the grown-ups page.
4. Terry picks 3 secret pictures, then taps them again. Then Jackson does the same. Help them remember (a little drawing on the fridge works).
5. Tap **Start playing**. In Safari tap **Share → Add to Home Screen** so it opens like an app.

To check it's working: open `https://paw-town.<your-name>.workers.dev/api/health`. It should say `"app":"paw-town"` and `"setup":true`.

## Things that can go wrong

- **A child forgets their pictures:** a grown-up resets them from the grown-ups page (PIN), once that page has the button. Until then, use the forgot-the-PIN steps below and set up again. Saves are not affected.
- **"Time for a little rest":** 5 wrong tries in 10 minutes pauses that child's sign-in for 10 minutes. Wait, then try again.
- **You forget the PIN:** dashboard → D1 → `paw-town` → **Console**, run `DELETE FROM family;` then open the game and do step 5 again. Saves and pets are kept.
- **Internet drops while playing:** the game keeps going with the saves on the iPad and sends them next time a save works. Opening the page needs internet. If the internet is out on the day, run it at home instead: `npm start` on the Mac, then open the address it prints on the iPad (same wifi). That copy uses the iPad's own saves for that address.
- **A save went wrong:** one backup per child per day is kept for 14 days (restore is in the API, `POST /api/parent/restore`; ask the developer).

## Alternative: deploy from the Mac with wrangler

Needs Node.js 18 or later.

```sh
npx wrangler login                    # opens the browser to sign in to Cloudflare
npx wrangler d1 create paw-town       # prints the database_id: paste it into wrangler.toml
npx wrangler secret put SETUP_CODE    # type the setup code
npx wrangler deploy                   # prints the workers.dev address
```

Then do step 5.

## Free plan limits (check current numbers at developers.cloudflare.com)

| Thing | Free allowance | Paw Town use |
| --- | --- | --- |
| Worker requests | 100,000 a day | a few hundred a day per child |
| CPU per request | 10 ms | password hashing is tuned to stay under it |
| Static files (the game) | free, not counted; up to 20,000 files, 25 MiB each | about 100 files |
| D1 storage | 5 GB | well under 1 MB |
| D1 reads / writes | 5 million rows read, 100,000 rows written a day | saves are sent at most once every 5 seconds |

If a limit is ever reached, the API stops for the rest of the day and the game carries on with the saves on the iPad. Nothing is charged: the free plan has no card and never bills.

## Privacy

The database holds first names (inside saves), pet data, learning results, family settings and salted hashes of the pictures and PIN. No emails, photos, locations, IP addresses or tracking.

## Trying the online version at home first (optional)

`node api/dev/serve.js` runs the game and the real API on http://localhost:8787 with a local database file (`api/dev/dev-api.sqlite`, not in Git). Delete that file to start setup again.
