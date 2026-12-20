# Dysonway HMS — Enterprise Hospital Management System

Modular, single-hospital-deployable enterprise HMS built with **React**, **Redux Toolkit**, **Tailwind CSS**, **Node.js**, **Express**, and **MongoDB (Mongoose)**.

## Features Implemented
- **Custom Branding:** Crisp Dysonway HMS vector logo & favicon, plus Hospital Admin custom logo upload (stored safely in MongoDB for free-host compatibility).
- **Public Landing Page:** Enterprise marketing site, module showcase, security highlights, architecture overview, and working contact/enquiry form backed by MongoDB.
- **Security & Auth:** Bcrypt password hashing, JWT access tokens + rotated SHA-256 hashed refresh cookies, failed-login account lockout, forced password change on initial bootstrap, rate limiting, Helmet security headers, and strict CORS.
- **RBAC & Dynamic Modules:** 12 system roles, granular `module:action` permissions, centralized registry of 22 hospital modules with dependency protection, backend route blocking (`403 MODULE_DISABLED`), and dynamic navigation rendering.
- **Superadmin Control Panel:** Live KPIs, Module Management (enable/disable with dependency checks & role visibility), Hospital Settings & Logo Upload, User Management, Role & Permission Matrix, Audit Logs, System Health & Collection Inspector, and Public Enquiries.
- **Role-Based Dashboards:** Dedicated authenticated dashboards redirecting users based on role.

## Quick Start

### 1. Prerequisites
- Node.js >= 20
- MongoDB Atlas cluster or local MongoDB instance

### 2. Configure Environment
Copy example files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Edit `server/.env`:
- Set `MONGODB_URI` with your Atlas password (`mongodb+srv://2y0y7BR88iFoU0ko:<YOUR_PASSWORD>@livepp.pgtxqhh.mongodb.net/dyson_hms`)
- Generate strong random `JWT_SECRET` and `JWT_REFRESH_SECRET` values:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- Set `INITIAL_SUPERADMIN_EMAIL` and `INITIAL_SUPERADMIN_PASSWORD` (you will be forced to change this password on first login).

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Initialize Database (Safe to Rerun)
```bash
npm run db:init
```
This creates all 34 collections, syncs indexes, seeds the 22 system modules, permissions, 12 roles, default hospital configuration, and the initial Superadmin (if none exists).

### 5. Run Development Servers
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
- Health Check: `http://localhost:5000/api/v1/health`

### 6. MongoDB Compass
Connect Compass using your `MONGODB_URI` and open database **`dyson_hms`**. All collections and indexes will be visible automatically after `npm run db:init` or server startup.

## Production Build & Low-Cost Deployment
1. Build frontend: `npm run build` (outputs static assets to `client/dist`).
2. Host `client/dist` on Cloudflare Pages, Vercel, or Netlify with `VITE_API_BASE_URL` pointing to your backend URL.
3. Host `server/` on Render, Railway, Fly.io, or a VPS with `NODE_ENV=production`, `STORAGE_DRIVER=database`, and `CORS_ORIGINS` set to your frontend origin.
4. Ensure `INITIAL_SUPERADMIN_PASSWORD` is removed from env after initial setup and password change.

## Backup & Restore
Use MongoDB Atlas automated snapshots or `mongodump` / `mongorestore`:
```bash
mongodump --uri="mongodb+srv://<user>:<pass>@livepp.pgtxqhh.mongodb.net/dyson_hms" --out=./backup
mongorestore --uri="mongodb+srv://<user>:<pass>@livepp.pgtxqhh.mongodb.net/dyson_hms" ./backup/dyson_hms
```

## Documentation
- [ANTIGRAVITY.md](ANTIGRAVITY.md) — Permanent project architecture & context
- [docs/API.md](docs/API.md) — REST API endpoint reference
- [CHANGELOG.md](CHANGELOG.md) — Version history
