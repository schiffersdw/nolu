# Nolu API (Laravel)

REST API for the Nolu vet workspace React app (`../src`). Laravel 13, PHP 8.4, MySQL, token auth with Laravel Sanctum. Every clinic is a tenant: each query is limited to the signed-in user's clinic.

> This code was written without being run (Packagist wasn't reachable where it was prepared). Expect to run `composer install`, the migrations and `php artisan test` on your server first and fix anything they report.

## Setup (PHP 8.4.6)

Requirements: PHP 8.4 with `pdo_mysql`, `mbstring`, `intl`, `xml`, `curl`, `zip`, `bcmath`; Composer 2; MySQL 8 (or MariaDB 10.6+).

```bash
cd api
composer install
cp .env.example .env
php artisan key:generate

# create the database and user, then fill DB_* in .env
php artisan migrate --seed      # schema + fictional sample clinic
php artisan storage:link        # clinic logos
php artisan test                # SQLite in memory, needs pdo_sqlite

php artisan serve               # http://localhost:8000
```

`composer.json` pins `config.platform.php` to 8.4.6 so dependencies resolve for that version. `.env` settings specific to Nolu:

| Key | Purpose |
|---|---|
| `APP_TIMEZONE` | Timezone used to store appointments and decide "today" (default `America/Los_Angeles`) |
| `FRONTEND_URL` | React app origin(s), comma-separated, allowed by CORS |
| `NOLU_BOOKING_URL` | Base of the public booking link shown in settings |

### Sample logins (password: `password`)

| Email | Role | Clinic |
|---|---|---|
| maya.okafor@cedarlane.example | Admin | Cedar Lane Animal Clinic |
| lucas.brenner@cedarlane.example | Veterinarian | Cedar Lane |
| ana.ruiz@cedarlane.example | Technician | Cedar Lane |
| front.desk@cedarlane.example | Receptionist | Cedar Lane |
| sam@harborview.example | Admin | Harbor View Pet Hospital (second clinic, to check separation) |

Change or remove these before any real use.

## Authentication

```http
POST /api/login        { "email": "...", "password": "...", "device_name": "web" }
→ { "token": "1|abc…", "user": {…}, "clinic": {…} }
```

Send `Authorization: Bearer <token>` and `Accept: application/json` on every other request. `POST /api/logout` revokes the token. Login is limited to 5 attempts per minute.

## Endpoints

| Method & path | Screen / purpose |
|---|---|
| `GET /api/me` | Signed-in user and clinic |
| `GET /api/lookups` | Staff, rooms, services, visit types, forms, species for form selects |
| `GET /api/dashboard` | Home: today's appointments and the records board |
| `GET /api/search?q=` | Top-bar and appointment search (name, owner, phone, email, microchip, `NL-123`) |
| `GET /api/patients` | List. Filters: `q`, `species`, `sex`, `status=active\|all\|archived`, `only_new=1`, `sort=name\|species\|sex\|date_of_birth\|color\|created_at\|client`, `dir`, `per_page` |
| `GET /api/patients/stats` | The four donut charts (`status=active\|all`) |
| `GET /api/patients/export` | CSV download with the same filters |
| `POST /api/patients` | Wizard: `client_id` **or** `client{…}`, patient fields, `age_years/months/days` or `date_of_birth` |
| `GET /api/patients/{id}` | Health card (weights, reminders, meds, diagnostics, diagnoses, diets, owner, invoices) |
| `PATCH /api/patients/{id}` | Edit (also alerts and internal notes) |
| `PATCH /api/patients/{id}/archive` | `{ "active": false }` archives, `true` restores |
| `PATCH /api/patients/{id}/owner` | Change owner `{ "client_id": 7 }` |
| `POST /api/patients/{id}/weights` | `{ "weight_kg": 6.6, "measured_on": "2026-12-22" }` |
| `DELETE /api/patients/{id}/weights/{weightId}` | Remove a weight |
| `PATCH /api/patients/{id}/reminders/{reminderId}` | Change due date `{ "due_on": "…" }` |
| `POST /api/patients/{id}/communications` | Log a message `{ "channel": "SMS", "body": "…" }` (not sent yet) |
| `GET /api/clients?q=` | Owner picker |
| `GET/PATCH /api/clients/{id}` | Client panel: details, tags, internal notes, co-owners (`contacts`) |
| `POST /api/clients/{id}/payments` | `{ "amount": 300, "method": "Cash" }`, applied to oldest invoices first, overpayment becomes credit |
| `POST /api/clients/{id}/credit-notes` | `{ "amount": 25, "reason": "…" }` |
| `GET /api/appointments?from=&to=&user_id=&room_id=&patient_id=` | Schedule / calendar |
| `POST /api/appointments` | `patient_id` **or** `quick{client_first_name, patient_name, species…}`; rejects staff/room double bookings (422); outside-hours warnings in `meta.warnings` |
| `GET/PATCH /api/appointments/{id}` | View / reschedule |
| `PATCH /api/appointments/{id}/status` | `Requested`, `Confirmed`, `Checked in`, `Completed`, `Canceled` |
| `GET /api/records?patient_id=&open=1&recent=1` | Records; `open&recent` drives the "Recently created records" prompt |
| `POST /api/records` | New draft `{ "patient_id": 3, "type": "Sick visit" }` |
| `PATCH /api/records/{id}/status` | draft → opened → closed (reopen allowed); closing needs a veterinarian or admin |
| `GET /api/tasks` | Open tasks grouped `overdue`, `today`, `tomorrow`, `later` (`?mine=1`) |
| `POST/PATCH/DELETE /api/tasks/{id}` | Task form, "Move to tomorrow" (`starts_on`), delete |
| `PATCH /api/tasks/{id}/complete` | `{ "done": true }` (`false` = undo) |
| `GET /api/notifications`, `POST /api/notifications/read-all` | Bell menu |
| `GET/PUT /api/settings/clinic` | Clinic account (renaming updates the booking slug) |
| `POST/DELETE /api/settings/clinic/logo` | Logo upload (multipart `logo`) |
| `GET/PUT /api/settings/clinic/hours` | Business hours `{ "days": [{ "weekday": 1, "is_open": true, "opens_at": "08:00", "closes_at": "18:00" }] }` |
| `GET/PUT /api/settings/clinic/visit-types` | Visit types offered `{ "active_ids": [..] }` |
| `GET/PUT /api/settings/profile` | My account (optional `password` + `password_confirmation`) |
| `GET/PUT /api/settings/profile/hours` | My bookable hours |
| `GET/PUT /api/settings/profile/visit-types` | `{ "ids": [..] }` |
| `GET/PUT /api/settings/profile/notifications` | Notification preferences grouped like the UI |

Errors use Laravel's JSON format: `422` with `errors{field: [..]}`, `401`, `403`, `404`.

## Permissions

| Action | Who |
|---|---|
| Clinic settings (profile, logo, hours, visit types) | Practice manager, Admin |
| Close or reopen a medical record | Veterinarian, Admin |
| Everything else | Any staff member of the clinic |

## How it's organised

```
app/
  Enums/                 Role, AppointmentStatus, RecordStatus (allowed transitions)
  Models/                Eloquent models; Concerns/BelongsToClinic + Scopes/ClinicScope = tenant isolation
  Http/Controllers/Api/  one controller per area (patients, appointments, tasks, settings…)
  Http/Requests/         PatientRequest (wizard), AppointmentRequest
  Http/Resources/        JSON shapes returned to the React app
  Services/              PaymentService (oldest-invoice-first), ScheduleService (conflicts, hours)
  Support/               NotificationEvents (preference catalogue)
database/
  migrations/            clinics/users, clinic setup, clients & patients, patient history, scheduling, billing, Sanctum tokens
  seeders/               fictional Cedar Lane clinic + a second clinic
tests/Feature/Api/       auth, clinic separation, patients, payments, scheduling and record permissions
```

### Clinic isolation

Models with a `clinic_id` use the `BelongsToClinic` trait: a global scope limits every query (including route-model binding) to the user's clinic, and new rows get the user's `clinic_id` automatically. A request for another clinic's record returns 404. Validation rules that accept ids (`client_id`, `room_id`, `user_id`…) also check the clinic.

## Not included yet

Medical record (SOAP) content, invoicing/line items, inventory, actually sending SMS/email, online booking, client app, recurrence expansion (recurrence is stored but only the first appointment is created), and wiring the React app to these endpoints.
