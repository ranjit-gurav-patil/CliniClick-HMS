# ANTIGRAVITY.md — Dysonway HMS Permanent Context

> Read this file before every development task and update existing sections after every meaningful change. Keep it concise, accurate, and free of hardcoded secrets.

## 1. Project Overview
- **Product Name:** Dysonway HMS (Enterprise Hospital Management System)
- **Model:** Single-hospital deployable instance per client server (each client hospital gets its own database, config, branding/logo, users, and operational data).
- **Current Phase:** Phase 1 & 2 Foundation (Architecture, DB initialization, Landing page, Auth/RBAC, Superadmin dashboard, Dynamic module management, Hospital branding/logo upload).
- **Branding:** Custom geometric SVG Dysonway HMS emblem (`BrandLogo`), automatically overridable by the hospital's uploaded custom logo stored in MongoDB (`Hospital.branding.logoDataUrl`).

## 2. Technology Stack
- **Frontend (`client/`):** React 18, Vite 6, React Router v6, Redux Toolkit, Axios (Bearer token + refresh queue), Tailwind CSS v3, Lucide React, Recharts.
- **Backend (`server/`):** Node.js (ESM, `>=20`), Express 4, Mongoose 8, JWT (`jsonwebtoken`) + refresh token persistence, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `cookie-parser`, `morgan`.
- **Database:** MongoDB Atlas / local compatible, DB name `dyson_hms`, cluster host template `livepp.pgtxqhh.mongodb.net`. All models auto-create collections and indexes on init.

## 3. Folder Structure
```
dy-hms/
├── ANTIGRAVITY.md
├── CHANGELOG.md
├── README.md
├── .env.example
├── package.json
├── docs/API.md
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js, server.js
│       ├── config/        (env.js, database.js, moduleRegistry.js)
│       ├── constants/     (roles.js)
│       ├── models/        (34 Mongoose models + index.js)
│       ├── middleware/    (auth.js, rbac.js, moduleGuard.js, validate.js, rateLimiter.js, errorHandler.js)
│       ├── utils/         (tokens.js, logger.js, pagination.js)
│       ├── services/      (initService.js, moduleService.js, auditService.js, healthService.js)
│       ├── controllers/   (auth, module, superadmin, hospital, role, user, dashboard, audit, enquiry, health)
│       ├── validators/    (auth, module, user, enquiry)
│       ├── routes/        (index.js + 10 resource routers)
│       └── scripts/       (initDb.js, syncIndexes.js)
└── client/
    ├── index.html, package.json, vite.config.js, tailwind.config.js, postcss.config.js
    ├── public/            (dysonway-logo.svg, favicon.svg)
    └── src/
        ├── App.jsx, main.jsx, index.css
        ├── app/store.js
        ├── api/           (axios.js + resource API clients)
        ├── features/      (authSlice, modulesSlice, uiSlice)
        ├── constants/     (roles.js, navigation.js)
        ├── components/    (brand/, ui/, routing/)
        ├── layouts/       (PublicLayout.jsx, DashboardLayout.jsx)
        └── pages/         (public/, auth/, superadmin/, dashboard/, modules/, errors/)
```

## 4. Architecture Decisions
1. **Dynamic Module Registry:** `server/src/config/moduleRegistry.js` defines all 22 hospital modules, categories, dependencies, default roles, and metadata. On DB init, entries are upserted safely into `SystemModule` without overwriting admin toggles.
2. **Hard Enforcement When Module Disabled:**
   - Backend `requireModule(key)` returns HTTP `403 MODULE_DISABLED`.
   - Frontend hides sidebar items, redirects disabled routes to `/module-disabled`, and preserves all historical DB records (never deletes data).
   - Dependency guard blocks disabling any module that an active enabled module depends on; enabling checks/reports required dependencies.
3. **Auth & Session Flow:**
   - Short-lived JWT access token (`15m`, held in memory/Redux + optional sessionStorage refresh on reload via HttpOnly refresh cookie).
   - Long-lived refresh token (`7d`) hashed with SHA-256 and stored in `RefreshToken` collection; rotated on refresh and revoked on logout/password change.
   - Failed login tracking locks account after `MAX_FAILED_LOGIN_ATTEMPTS` for `ACCOUNT_LOCK_MINUTES`.
   - Initial Superadmin created via `INITIAL_SUPERADMIN_*` env vars with `mustChangePassword: true` (forced redirect to `/change-password`).
4. **Ephemeral Hosting Friendly Storage:** `STORAGE_DRIVER=database` stores validated custom hospital logos (<=512KB PNG/JPG/WebP/SVG) as Data URLs in MongoDB so free hosts without persistent disks retain branding. Pluggable for S3/R2 later.
5. **No Hardcoded Secrets or Demo Credentials:** Zero passwords or Atlas credentials live in source code.

## 5. Database Collections (34 Mongoose Models)
Core & Security: `users`, `roles`, `permissions`, `refresh_tokens`, `audit_logs`, `system_modules`, `hospital_settings`, `hospitals`, `enquiries`
Clinical & Operations: `departments`, `patients`, `doctors`, `employees`, `appointments`, `admissions`, `medical_records`, `prescriptions`, `lab_orders`, `lab_results`, `radiology_orders`
Finance & Supply Chain: `bills`, `payments`, `medicines`, `pharmacy_transactions`, `inventory`, `suppliers`, `purchase_orders`
HR & Comms: `attendance`, `shifts`, `shift_assignments`, `leave_requests`, `payroll`, `notifications`, `documents`

Key relationships:
- `User.role` -> `Role.code` (plus `Role.permissions` -> `Permission.code[]`)
- `User.hospital` -> `Hospital._id`, `User.department` -> `Department._id`
- `Patient` / `Doctor` / `Employee` optionally link to `User._id` for portal access
- `AuditLog.actor` -> `User._id`, `AuditLog.module` -> `SystemModule.key`
- `SystemModule.dependencies` -> array of `SystemModule.key`

## 6. User Roles (12 System Roles)
`SUPERADMIN`, `HOSPITAL_ADMIN`, `DOCTOR`, `PATIENT`, `RECEPTIONIST`, `NURSE`, `PHARMACIST`, `LAB_TECH`, `RADIOLOGIST`, `ACCOUNTANT`, `HR_MANAGER`, `STAFF`.
Each maps to a default dashboard path and granular `module:action` permissions stored in `Permission` and `Role`.

## 7. Module Registry (22 Modules)
| Key | Name | Critical | Dependencies |
| --- | --- | --- | --- |
| `hospital_admin` | Hospital Administration | Yes | — |
| `patients` | Patient Management | Yes | `hospital_admin` |
| `appointments` | Appointment Management | No | `patients` |
| `opd` | OPD Management | No | `patients`, `doctors` |
| `ipd` | IPD Management | No | `patients`, `doctors`, `hospital_admin` |
| `doctors` | Doctor Management | No | `hospital_admin` |
| `pharmacy` | Pharmacy Management | No | `inventory` |
| `laboratory` | Laboratory Management | No | `patients` |
| `radiology` | Radiology Management | No | `patients` |
| `billing` | Billing & Finance | Yes | `patients` |
| `hr` | HR Management | No | `hospital_admin` |
| `attendance` | Attendance Management | No | `hr` |
| `shifts` | Shift Rotation | No | `hr` |
| `payroll` | Payroll Management | No | `hr`, `attendance` |
| `inventory` | Inventory & Procurement | No | `hospital_admin` |
| `nursing` | Nursing Management | No | `patients`, `ipd` |
| `emergency` | Emergency Management | No | `patients`, `doctors` |
| `ot` | Operation Theatre | No | `patients`, `doctors`, `ipd` |
| `reports` | Reports & Analytics | No | `hospital_admin` |
| `notifications` | Notifications | No | — |
| `documents` | Document Management | No | `hospital_admin` |
| `audit_security` | Audit & Security | Yes | — |

## 8. Implementation Status
- **Implemented (Phase 1 & 2):**
  - Full project scaffolding, docs, `.env.example`, brand SVG logo & `BrandLogo` component.
  - All 34 Mongoose schemas with indexes & relationships.
  - Idempotent DB initialization (`initService.js`, `npm run db:init`, `npm run db:indexes`).
  - Secure JWT + refresh cookie auth, account lockout, forced password change, RBAC, module guard middleware.
  - REST APIs for Auth, Public Branding/Enquiry, Health, Modules, Superadmin Overview, Hospital Branding/Logo Upload, Users, Roles/Permissions, Audit Logs, Role Dashboards.
  - Premium public Dysonway HMS landing page with working Enquiry submission.
  - Login & forced Change Password pages with role-based redirection.
  - Superadmin Portal (Overview, Dynamic Module Management with dependency checks, Users, Roles & Permissions, Hospital Settings & Logo Upload, Audit Logs, System Health, Enquiries).
  - Real-data role dashboards & dynamic module workspace shells.
- **Pending (Phases 3–7):**
  - Phase 3: Full CRUD workflows for Patients, OPD, IPD, Appointments, Doctors.
  - Phase 4: Pharmacy, Laboratory, Radiology, Billing & Payments, Inventory & POs.
  - Phase 5: HR, Attendance, Shifts, Payroll, Nursing.
  - Phase 6: Emergency, OT, Advanced Reports/Exports (PDF/Excel), Notifications, Document Center.
  - Phase 7: Automated test suite, security audit, production deployment guide & tuning.

## 9. API Base Path
`/api/v1` — See `docs/API.md` for complete endpoint documentation.

## 10. Environment Variables
See `.env.example` and `server/.env.example` / `client/.env.example`. Never hardcode credentials or commit `.env`.

## 11. Database Setup
1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` (replace `<db_username>` and `<db_password>`), `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `INITIAL_SUPERADMIN_*`.
2. Run `npm run db:init` (safe to rerun; creates collections, indexes, 22 modules, 12 roles, permissions, default hospital, and initial Superadmin).
3. Inspect collections in MongoDB Compass under database `dyson_hms`.

## 12. Known Issues & Notes
- Live MongoDB Atlas password is not stored in the workspace; DB connection testing requires the user to populate `server/.env` with the real Atlas password (or local MongoDB URI) and run `npm run db:init`.
- SVG logo uploads are sanitized/rejected if they contain `<script>`, inline event handlers, or executable tags.
- `recharts` 2.x shows an upstream deprecation warning during `npm install` (works cleanly; upgrading to v3 can be done in Phase 7).

## 13. Latest Changes
- **2026-12-19:** Initial full-stack architecture, `ANTIGRAVITY.md`, 34 Mongoose schemas, backend APIs, Dysonway HMS SVG branding, public landing page, auth/RBAC, Superadmin console, and dynamic module management created.
- **2026-12-19:** Verified 34 models, 22 modules (0 dependency/cycle errors), 12 roles, 141 permissions, backend API auth/health guards, and fixed relative imports in `DashboardLayout.jsx`. Production Vite build passed (`2098` modules, zero errors, lazy-loaded chunks).
- **2026-12-20:** Updated `server/src/config/env.js` to always load `server/.env` regardless of working directory. Prepared `server/.env` (with generated JWT secrets; awaiting real `<db_password>` and `INITIAL_SUPERADMIN_PASSWORD`) and `client/.env` (both gitignored).
- **2026-12-20:** Enhanced `ChangePasswordPage.jsx` with password visibility toggles, live validation checklist (8+ chars, uppercase, lowercase, number, differs from current, matches confirm), and full server `errors[]` display. Rebuilt frontend cleanly.
- **2026-12-20:** Rewrote all user-facing UI labels across Landing, Login, Sidebar, Hospital Overview, Features, Branding, Staff & Logins, Access Rights, Activity History, System Status, and Error pages into doctor- and hospital-friendly terminology (removed technical jargon). Upgraded `dashboardController.js` & `ModuleWorkspacePage.jsx` to display live, privacy-scoped MongoDB tables per department. Added idempotent `server/src/scripts/seedDemoData.js` (`npm run db:seed`, blocked in production) and seeded live MongoDB Atlas `dyson_hms` with 13 demo role logins and realistic clinical, pharmacy, diagnostic, billing, and HR records. Rebuilt frontend cleanly (`2098` modules, 0 errors).
- **2026-12-20:** Implemented complete end-to-end hospital workflow requested by client: hospital-branded Landing Page (powered by `GET /api/v1/hospital/public-showcase` showing hospital logo, emergency hotline, departments & doctors — subtle "Powered by Dysonway HMS" footer), Receptionist Patient Registration with optional inline/later Patient Login creation (`/patients`), Patient & Receptionist Appointment Booking (`/appointments`), Doctor Diagnosis/Notes/Medicines/Tests/Doctor Discount + Printable Prescription (`/consultations`), IPD Admission Tracking with room rate, sister notes/vitals, medicine/test charges, doctor discount & Discharge Final Bill (`/admissions`), Billing/Payment Collection & Printable Hospital-Logo Receipts (`/billing`), Unified Patient Health Summary (`/patients/:id` & `/my-health`), and simplified role-focused sidebars & quick-action dashboards. Verified `/api/v1/clinical/*` auth guards and production build (`2104` modules, 0 errors).

## 14. Next Development Tasks
1. Populate `server/.env` with the live MongoDB Atlas password, JWT secrets, and initial Superadmin credentials; run `npm run db:init` to verify all 34 collections and indexes in MongoDB Compass under `dyson_hms`.
2. Verify live login, forced initial password change, custom hospital logo upload, and dynamic module enable/disable enforcement against MongoDB Atlas.
3. Begin Phase 3: Full Patient Management (MRN generator, profile, history, documents, timeline), Appointments calendar, OPD queue/token & consultation, IPD admissions/beds, and Doctor portal clinical workflows.
