# Dysonway HMS — REST API Documentation

Base URL: `/api/v1`

All protected endpoints require `Authorization: Bearer <accessToken>`.
Standard response envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```
Error envelope:
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Human readable message",
  "errors": []
}
```

## Public Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Basic API and database connectivity status |
| `GET` | `/hospital/public-branding` | Active hospital display name, tagline, custom logo & theme colors |
| `POST` | `/enquiries` | Submit public demo/contact enquiry from landing page |

## Authentication (`/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Authenticate email/password, return access token + set HttpOnly refresh cookie |
| `POST` | `/auth/refresh` | Cookie | Rotate refresh token and issue new access token |
| `POST` | `/auth/logout` | Cookie / Bearer | Revoke refresh token and clear cookie |
| `GET` | `/auth/me` | Bearer | Current user profile, role, effective permissions, and enabled modules |
| `POST` | `/auth/change-password` | Bearer | Change password (clears `mustChangePassword` and revokes old refresh tokens) |

## Modules (`/modules`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/modules/active` | Bearer | Enabled modules accessible to the current user |
| `GET` | `/modules` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Full module registry with dependency metadata & status |
| `PATCH` | `/modules/:key/toggle` | `SUPERADMIN` | Enable or disable a module (enforces dependency protection) |
| `PATCH` | `/modules/:key` | `SUPERADMIN` | Update module visibility, roles, features, and metadata |

## Superadmin (`/superadmin`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/superadmin/overview` | `SUPERADMIN` | System-wide KPIs, role distribution, module stats, recent audits |
| `GET` | `/superadmin/health` | `SUPERADMIN` | Detailed DB collection counts, indexes status, memory, uptime |
| `POST` | `/superadmin/db/sync-indexes` | `SUPERADMIN` | Trigger safe index synchronization |

## Hospital Settings & Branding (`/hospital`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/hospital/settings` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Fetch hospital profile, branding, and configuration |
| `PUT` | `/hospital/settings` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Update hospital profile, theme colors, tagline, operational settings |
| `POST` | `/hospital/logo` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Upload validated custom hospital logo (Base64 data URL, <=512KB) |
| `DELETE` | `/hospital/logo` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Remove custom logo and revert to Dysonway HMS logo |

## Users & Roles (`/users`, `/roles`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/users` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Paginated, searchable, filterable user directory |
| `POST` | `/users` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Create user (with forced password change option) |
| `PATCH` | `/users/:id` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Update user profile, role, active/locked status |
| `DELETE` | `/users/:id` | `SUPERADMIN` | Soft-deactivate user account |
| `GET` | `/roles` | `SUPERADMIN` / `HOSPITAL_ADMIN` | List roles and assigned permissions |
| `GET` | `/roles/permissions` | `SUPERADMIN` / `HOSPITAL_ADMIN` | List all granular permissions |
| `PUT` | `/roles/:id/permissions` | `SUPERADMIN` | Update role permission assignments |

## Dashboards, Audit & Enquiries
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/dashboard/summary` | Bearer | Live role-specific KPIs, enabled module overview & recent activity |
| `GET` | `/audit` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Paginated audit trail with filters |
| `GET` | `/enquiries` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Paginated landing page enquiries |
| `PATCH` | `/enquiries/:id` | `SUPERADMIN` / `HOSPITAL_ADMIN` | Update enquiry status & notes |
