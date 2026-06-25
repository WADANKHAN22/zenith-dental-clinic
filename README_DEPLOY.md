Deployment Steps — Frontend + Backend

Overview
- Goal: Deploy frontend (Vite/React) to Vercel and backend (Express + DB) to Render or Railway, producing a single public frontend URL to share.

Quick checklist
1. Push this repository to GitHub: `git init`, `git add .`, `git commit -m "deploy"`, `git branch -M main` (or keep `master` if preferred), `git remote add origin <your-github-repo-url>`, `git push -u origin main`.
2. Deploy backend (Render recommended) and obtain backend URL.
3. Deploy frontend (Vercel recommended) and set `VITE_API_BASE_URL` to the backend URL.
4. Use the frontend URL as your single share link.

Backend (Render) — simple path
1. Create a Render account and connect GitHub.
2. Create a new Web Service and select this repo and the `server` folder as the Root Directory.
3. Set the Build Command to `npm install` and the Start Command to `node server.js`.
4. Use `master` as the branch.
5. Add `DATABASE_URL` if you want hosted Postgres persistence in Render. Otherwise, the backend will use local SQLite and may be ephemeral on free cloud storage.
6. Deploy — Render will give you a backend URL like `https://my-backend.onrender.com`.

Backend (Railway) — alternative
- Similar flow: connect GitHub, deploy the `server` folder, add Postgres plugin, set env vars.

Frontend (Vercel)
1. Create a Vercel account and connect GitHub.
2. Import Project → choose this repo → set Project Root to `frontend`.
3. Build Command: `npm run build` (or `pnpm build` if applicable).
4. Output Directory: `dist`.
5. In Project Settings → Environment Variables add `VITE_API_BASE_URL` and set it to your backend URL (e.g. `https://my-backend.onrender.com`).
6. Deploy. Vercel returns a frontend URL like `https://your-app.vercel.app` — this is the single link to share.

Notes on SQLite vs Postgres
- SQLite is fine for quick demos but may not persist on many cloud hosts (ephemeral disks). For reliable demos, provision Postgres and set `DATABASE_URL` in Render.
- This repository now includes Postgres-ready support in `server/database.js` and can run with `DATABASE_URL` for hosted persistence.

Local test (before pushing)
- In `frontend` folder run:

```bash
# from repo root
cd frontend
VITE_API_BASE_URL=http://localhost:5000 npm run dev
```

- Start backend:

```bash
cd server
npm install
node server.js
```

Files I changed
- Patched `frontend/src/App.jsx` to use `VITE_API_BASE_URL`.
- Added this `README_DEPLOY.md` to the repo.

LinkedIn Post & Media Guidance
- Single share link: after you deploy, use the Vercel frontend URL (e.g. `https://your-app.vercel.app`).

Suggested LinkedIn post text (short):
"Launched a demo dental clinic management app — book appointments, manage patients, and simulate billing. Try it: https://your-app.vercel.app  
Built with React + Vite (frontend) and Node/Express + SQLite (backend). Feedback welcome! #webdev #react #nodejs #healthtech"

Longer LinkedIn description (use this in post body):
"Excited to share my demo project — Zenith Dental Portal: a lightweight clinic management system for appointments, patient records, and billing. It demonstrates a full-stack flow (React + Vite frontend, Express backend with SQLite/Postgres) and includes role-based access for patients, dentists, and admins.

Try it live: https://your-app.vercel.app

If you try it, note that demo data is anonymized; for persistent demos I recommend switching to Postgres (I can help migrate). Looking for feedback especially on UX and flow."

Recommended media (video + screenshots)
- Hero screenshot: App dashboard showing metrics and today's agenda (crop patient identifying data).
- Short screen recording (15–30s): register a new patient, book an appointment, view patient timeline — add captions and background music.
- Billing screenshot: invoices summary (redact patient names/emails if needed).
- Use 16:9 for video, 1200x627 for LinkedIn image preview.

Suggested CTA in post
- "Try the demo → [frontend URL] — let me know what you think in the comments or DM me for the source code."

I can now:
- Help push to GitHub (if you provide access or run the commands).
- Create a `render.yaml` or `Procfile` for one-click deploy buttons.
- This repository now supports Postgres via `DATABASE_URL` and can run on Render with a hosted database.

Which next step do you want me to take? (I can create deploy manifests, or prepare a one-click Render/Vercel config.)
