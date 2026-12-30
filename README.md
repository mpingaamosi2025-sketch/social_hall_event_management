# SHEMS administration dashboard

This repository contains the Social Hall Event Management System
administration frontend and a Java REST API backed by MySQL. The administration
pages load and save halls, reservations, customers, payments, staff profiles,
settings, events, and reports through the API.

## Run locally

Start the MySQL-backed API as described in [backend/README.md](./backend/README.md),
then serve the frontend from an origin allowed by `CORS_ALLOWED_ORIGINS`.
From the project root:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000/frontend/admin/dashboard.html` in a browser.
Unauthenticated visits are redirected to the sign-in page; the dashboard opens
only after the API accepts the configured administrator credentials. The
credentials are held in session storage for the current browser tab. The
default API URL is `http://localhost:8080/api`. To override the API URL, set
`<meta name="shems-api-base" content="https://your-host/api">` in each admin
page's `<head>`, including `login.html`.
Alternatively, open the project in an editor with a static Live Server preview.
No package installation or build step is required.

UI-02 is available at
`http://localhost:8000/frontend/admin/halls.html`.
UI-03 hall registration is available from the Social Halls page, or directly at
`http://localhost:8000/frontend/admin/add-hall.html`.
UI-04 Hall Details and Edit Hall pages are available from each Social Halls
listing action. Hall details use `hall-details.html?id=<hall-id>` and editing
uses `edit-hall.html?id=<hall-id>`.
UI-05 Reservation Management is available at
`http://localhost:8000/frontend/admin/reservations.html`. It includes
reservation creation, details, Pending-only editing, status transitions,
search/filter/pagination controls, and post-event preparation scheduling
checks against API-backed hall and reservation data.

UI-06 through UI-11 administration sections are available from the dashboard
navigation. They are served by `frontend/admin/modules.html` with the
`module` query parameter: `events`, `customers`, `payments`, `reports`,
`staff`, or `settings`.

## Public visitor website

The separate visitor website is available at
`http://localhost:8000/frontend/public/`. Visitors can browse active halls,
search by name/location/facility, view venue details, and submit reservation
requests without signing in. The website uses the public endpoints under
`/api/public`; requests are saved as Pending reservations in the same database
used by the admin system. A request is not a confirmed booking.

The public API intentionally returns only active hall details, public contact
settings, availability summaries, and a reservation reference. Administrative
endpoints and customer/booking records remain protected by administrator
authentication. Add or update halls from the admin pages to publish them on the
visitor website.

## Java and MySQL backend

The REST API is in `backend/` and requires Java 17+, Maven 3.9+, and MySQL 8+.
Create the database and an application user in MySQL before starting the API:

```sql
CREATE DATABASE shems CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'shems_app'@'localhost' IDENTIFIED BY 'replace-with-a-strong-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON shems.* TO 'shems_app'@'localhost';
```

In PowerShell, create a local configuration from the example and start the API:

```powershell
Set-Location backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
.\run-local.ps1
```

Keep the local `.env` file private; it is excluded from Git.

Flyway applies versioned schema migrations at startup. Business endpoints use
HTTP Basic authentication with the configured administrator username and
password; this setup does not use a separate API key. Configure
`SHEMS_ADMIN_USERNAME` and `SHEMS_ADMIN_PASSWORD` before starting the backend.
The health endpoint `GET /api/health` is public. Available resources include halls, reservations,
events, customers, payment records, staff profiles, settings, and reports.
Payment endpoints only record a ledger entry; they do not charge a customer.
Staff profiles are not authenticated user accounts. For the API endpoint list
and request examples, see `backend/README.md`.

Run backend tests with `mvn test` from `backend/`; they use an in-memory H2
database and do not require a running MySQL server.

## Integration notes

- Reservation availability and status transitions are validated by the API;
  pending, confirm, reject, and cancel changes persist in MySQL.
- Dashboard charts use actual recorded payment ledger entries. The API does
  not process or settle payments.
- Staff profiles are persisted directory records, not individual login
  accounts. API authentication uses the configured administrator credentials.
- Hall images are resized in the browser and persisted with the hall record.
- The frontend requires a running API and a valid database; it does not fall
  back to local demo records when the API is unavailable.
