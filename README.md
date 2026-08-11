# Call Sheet — Cold Call Lead Tracker

A real-time, mobile-friendly system for logging job postings (graphic design, social
media, content, video editing, digital marketing), tracking phone numbers, and
recording call status. Everyone on the team sees updates instantly — no refresh needed.

## Stack
- Node.js + Express (REST API, serves the frontend)
- PostgreSQL (stores the leads)
- Socket.io (pushes live updates to every connected phone/browser)

## Deploy on Render

### 1. Push this folder to GitHub
Render deploys from a git repo, so create a new repo and push these files
(`server.js`, `package.json`, `render.yaml`, `public/index.html`, etc.) to it.

```bash
git init
git add .
git commit -m "Call sheet app"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. One-step deploy with the Blueprint (recommended)
This repo includes a `render.yaml`, which defines both the web service and a
free Postgres database, and wires the connection automatically.

1. Go to the Render dashboard → **New +** → **Blueprint**.
2. Connect your GitHub repo.
3. Render reads `render.yaml` and provisions:
   - `call-sheet-db` — a free Postgres database
   - `call-sheet` — the web service, with `DATABASE_URL` pre-filled from the database
4. Click **Apply**. First deploy takes a couple of minutes.
5. Once live, open the service URL — that's your app.

### 3. Manual setup (if you'd rather not use the Blueprint)
1. **New +** → **PostgreSQL** → create a free database. Copy its **Internal Database URL**.
2. **New +** → **Web Service** → connect your repo.
   - Build command: `npm install`
   - Start command: `npm start`
   - Add an environment variable: `DATABASE_URL` = the internal database URL from step 1.
3. Deploy.

## Using it
- Share the Render URL with your team — everyone opens the same link.
- Tap **+** to log a new job posting (role, company, where you saw it, requirements, phone).
- Update **call status** right from the table (Not called, OK/Interested, Wait, No answer,
  Callback later, Rejected) — it syncs to every open screen within a second or two.
- Tap a row to add notes on what they said, edit details, or delete a lead.
- Works on phones as the primary layout; scales up cleanly on desktop.

## Notes
- Render's free web service tier spins down after inactivity — the first request after
  idle time takes ~30–50 seconds to wake up. Leads themselves are safe either way since
  they live in Postgres, not on the web service.
- Free Postgres databases on Render expire after 90 days unless upgraded — for a
  system you plan to rely on long-term, consider moving to a paid database plan.
- To run locally: set `DATABASE_URL` to a local or hosted Postgres instance, then
  `npm install && npm start`, and open `http://localhost:3000`.
