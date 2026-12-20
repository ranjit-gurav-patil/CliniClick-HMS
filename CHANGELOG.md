# Changelog

All notable changes to Dysonway HMS are documented here.

## [1.0.0-alpha.1] - 2026-12-19
### Added
- Root documentation (`ANTIGRAVITY.md`, `README.md`, `.env.example`, `docs/API.md`, `CHANGELOG.md`).
- Dysonway HMS custom vector logo (`dysonway-logo.svg`, `favicon.svg`) and `BrandLogo` component supporting custom uploaded hospital logos.
- Backend architecture (`server/`) with Express 4, Mongoose 8, ESM, Helmet, CORS, rate limiting, JWT + rotated refresh cookies, bcrypt, and centralized error handling.
- 34 Mongoose schemas with indexes and relationships covering all hospital modules.
- Centralized registry of 22 hospital modules with dependency protection and `requireModule` guard middleware.
- Idempotent database initialization and index sync scripts (`npm run db:init`, `npm run db:indexes`).
- REST APIs for Health, Public Branding, Public Enquiries, Auth, Modules, Superadmin Dashboard, Hospital Settings/Logo Upload, Users, Roles/Permissions, Audit Logs, and Role Dashboards.
- Frontend architecture (`client/`) with React 18, Vite, React Router v6, Redux Toolkit, Axios refresh interceptor, Tailwind CSS, and reusable UI kit.
- Premium Dysonway HMS public landing page with live enquiry submission.
- Authentication portal (Login + forced Change Password) with automatic role-based redirection.
- Superadmin Control Panel (Overview, Dynamic Module Management, Users, Roles & Permissions, Hospital Settings & Custom Logo Upload, Audit Logs, System Health, Enquiries).
- Role-specific authenticated dashboards and dynamic module workspace shells.
