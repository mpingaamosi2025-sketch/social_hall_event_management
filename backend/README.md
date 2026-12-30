# SHEMS backend

Spring Boot REST API for the SHEMS administration frontend. Requires Java 17+,
Maven 3.9+, and MySQL 8+. The MySQL database must exist before startup; Flyway
creates and upgrades its tables from `src/main/resources/db/migration`.
Hall images are stored with their hall record; migration V2 expands the image
column to `MEDIUMTEXT`.

## Configuration and startup

Set these environment variables before running:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DB_URL` | No | `jdbc:mysql://localhost:3306/shems?serverTimezone=UTC` | MySQL JDBC URL |
| `DB_USERNAME` | Yes | — | Database user |
| `DB_PASSWORD` | Yes | — | Database password |
| `SHEMS_ADMIN_USERNAME` | Yes | — | HTTP Basic API username |
| `SHEMS_ADMIN_PASSWORD` | Yes | — | HTTP Basic API password |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:8000,http://127.0.0.1:8000` | Allowed frontend origins |
| `PORT` | No | `8080` | HTTP port |

For local development, copy `.env.example` to `.env`, set the database and
administrator passwords, then run `.\run-local.ps1`. The `.env` file is ignored
by Git and imported only as local Spring configuration. Environment variables
take precedence over values in that file.

For a first-time local setup, from the repository root in PowerShell:

```powershell
Set-Location backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
.\run-local.ps1
```

The run script uses Maven from `PATH` or the current user's Apache Maven
installation and selects a writable Maven cache under the user profile.

Production deployments should use HTTPS and a managed secrets store. The
frontend requests the single environment-configured administrator's Basic
auth credentials and retains them only in the current tab's session storage.
Staff directory profiles are not login accounts.

## API

All business endpoints require HTTP Basic authentication and return JSON.
Authentication uses the configured administrator username and password; the
API does not issue or require a separate API-key token.
Validation failures use HTTP 400, missing resources HTTP 404, and state or
uniqueness conflicts HTTP 409.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Public API and database readiness check |
| `GET` | `/api/public/halls` | Public list of active halls |
| `GET` | `/api/public/halls/{id}` | Public details for an active hall |
| `GET` | `/api/public/halls/{id}/availability` | Public availability summary |
| `POST` | `/api/public/reservations` | Submit a Pending request without an account |
| `GET` | `/api/public/settings` | Public organization and contact details |
| `GET`, `POST` | `/api/halls` | List or create halls |
| `GET`, `PUT`, `DELETE` | `/api/halls/{id}` | Read, replace, or delete a hall |
| `PATCH` | `/api/halls/{id}/status` | Change hall operational status |
| `GET`, `POST` | `/api/reservations` | List/filter or create reservations |
| `GET`, `PUT` | `/api/reservations/{code}` | Read or edit a Pending reservation |
| `PATCH` | `/api/reservations/{code}/status` | Approve, reject, or cancel |
| `GET` | `/api/reservations/availability` | Check a hall/date/time interval |
| `GET` | `/api/events` | List reservation-backed event records |
| `GET`, `POST` | `/api/customers` | List or create customers |
| `GET`, `PUT`, `DELETE` | `/api/customers/{id}` | Read, update, or delete a customer |
| `GET`, `POST` | `/api/payments` | List or record a payment ledger entry |
| `GET`, `POST` | `/api/staff` | List or create staff profiles |
| `PUT` | `/api/staff/{id}` | Update a staff profile |
| `PATCH` | `/api/staff/{id}/status` | Change staff profile status |
| `GET`, `PUT` | `/api/settings` | Read or save workspace settings |
| `GET` | `/api/reports/summary` | Aggregate reservation and ledger data |

Reservation filters accept `status`, `hallId`, `from`, and `to` (`yyyy-MM-dd`).
For example:

```powershell
curl.exe -u "$env:SHEMS_ADMIN_USERNAME`:$env:SHEMS_ADMIN_PASSWORD" `
  "http://localhost:8080/api/reservations?status=Pending"
```

Creating a reservation accepts customer and event details:

```json
{
  "customerName": "Example Customer",
  "customerPhone": "+255700000000",
  "customerEmail": "customer@example.test",
  "hallId": "hall-id-from-api",
  "eventName": "Family celebration",
  "eventType": "Wedding",
  "eventDate": "2027-01-15",
  "startTime": "15:00",
  "endTime": "20:00",
  "notes": ""
}
```

The API links reservations to customers, snapshots the selected hall's
preparation duration, and prevents confirming overlapping reservations,
including the preparation interval. Pending requests may overlap each other
until an administrator confirms one. Rejection and cancellation require a
reason.

Payment records are local ledger entries only: no gateway, charge, refund, or
settlement integration is included. Reports aggregate these records and
reservations; they are not audited financial statements.

## Tests

Run `mvn test` from this directory. The integration tests use an in-memory H2 database and test authentication,
malformed and invalid requests, reservation creation, status validation, and
preparation-aware conflicts. No production credentials are needed for tests.
