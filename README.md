# Medical Appointment Booking System

A full-stack appointment booking system for patients, doctors, and administrators, built by a five-developer team. The backend API (authentication, doctors, availability, booking, cancellation, and the doctor and admin endpoints) is implemented; the application UI is not implemented yet.

## Technology stack

- Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4
- ESLint 9 with `eslint-config-next`, Prettier, Husky, and lint-staged
- Prisma ORM 8 release candidate with the PostgreSQL runtime
- Neon PostgreSQL

Prisma ORM 8 is currently a release candidate; its API may change before the stable release. See the [Prisma 8 release status](https://www.prisma.io/docs/orm/release-status). This project uses its new [PostgreSQL runtime](https://www.prisma.io/extensions/postgresql), not Prisma 7's `PrismaClient` or `@prisma/adapter-neon` adapter. Neon is accessed as PostgreSQL through that runtime and the Neon pooled connection URL.

## Prerequisites

- Node.js 22.18 or newer on the 22 line, 24.11 or newer on the 24 line, or 26 or newer. Node.js 24 is recommended.
- npm (included with Node.js)
- A Neon PostgreSQL project before running database migrations

## Installation

```bash
npm install
```

The `prepare` script installs the Husky hooks. Do not commit `node_modules`, `.next`, local environment files, or generated build output.

## Environment setup

Copy the example file and replace its placeholders with values from your own Neon project:

```powershell
Copy-Item .env.example .env
```

Set `DATABASE_URL` to Neon’s pooled connection string (the hostname includes `-pooler`) for application traffic. Set `DIRECT_URL` to the direct connection string for Prisma CLI database operations. Keep both values in the ignored local `.env` file or your deployment secret manager. Never paste real URLs into source files, issues, or pull requests.

Set `AUTH_SECRET` to a random value of at least 32 characters; it signs session cookies and password-reset tokens, and the API refuses to start a session without it. Set `SEED_PASSWORD` to the password you want the demo accounts to have.

The example file contains placeholders only.

## Development commands

```bash
npm run dev          # Start the Next.js development server
npm run build        # Create a production build
npm run start        # Serve the production build
npm run lint         # Run ESLint
npm run format       # Format supported files with Prettier
npm run format:check # Check formatting without changing files
npm run typecheck    # Generate route types, then type-check without emitting files
npm test             # Unit tests for the booking rules (Node's built-in test runner)
npm run test:e2e     # End-to-end API tests; needs `npm run dev` running and a seeded database
npm run db:seed      # Add demo specializations, doctors, an admin, and a patient
```

## Database setup

The Prisma 8 data contract is at `src/prisma/contract.prisma`. After editing it, refresh the committed type and contract artifacts with:

```bash
npm run contract:emit
```

Then plan a migration from the contract change, review the generated package under `migrations/app/`, apply it, and check the result:

```bash
npm run db:plan -- --name describe_the_change
npm run db:migrate -- --yes
npm run db:status
```

Two migrations exist and both are applied to the shared Neon development database: `20261201T0959_initial` (tables) and `20261201T1113_booking_rules` (booking constraints). Do not run migration commands with placeholder URLs or against production, never edit a migration that has been applied, and commit migration files with the contract change.

On Windows, run Prisma CLI commands from a path that starts with an upper-case drive letter (`C:\...`). From a lower-case `c:\` path the CLI fails with `CLI.CONFIG_UNREADABLE`.

To load demo data (five specializations, five doctors with weekly schedules, one admin, one patient), run `npm run db:seed`. It is safe to run again. The demo accounts are `admin@clinic.example`, `patient@clinic.example`, and `<name>.doctor@clinic.example`, all with the password in `SEED_PASSWORD`.

The data model includes users, specializations, doctors, weekly availability, doctor time off, and appointments. The rules the backend enforces:

- Slots are 20 minutes, generated from a doctor's weekly availability in the clinic time zone (`Asia/Riyadh`, set in `src/lib/clinic.ts`). `dayOfWeek` uses 0 for Sunday through 6 for Saturday.
- No slot overlaps the 13:00–14:00 lunch break, the doctor's time off, an active appointment, or the past.
- A booking runs in one transaction that locks the doctor and patient rows, and a partial unique index on doctor and start time (ignoring cancelled rows) makes the database reject a second active booking of the same slot. The loser of a race gets `409 Conflict`.
- A patient cannot hold two overlapping appointments, even with different doctors.
- A patient can cancel only their own booking and only when at least 12 hours remain. A cancelled appointment stays in the table as `CANCELLED` and its slot can be booked again.

## API

All endpoints are under `/api` and exchange JSON. A success is `{ "data": ... }`. A failure is `{ "error": { "code", "message", "fields"? } }`, where `code` is a stable identifier, `message` is English text safe to show the user, and `fields` lists per-field validation messages. The session is an httpOnly cookie set by register and login, so browser requests from the same site are authenticated automatically.

| Method           | Endpoint                                         | Who       | Purpose                                                 |
| ---------------- | ------------------------------------------------ | --------- | ------------------------------------------------------- |
| POST             | `/api/auth/register`                             | anyone    | Create a patient account and sign in                    |
| POST             | `/api/auth/login`                                | anyone    | Sign in                                                 |
| POST             | `/api/auth/logout`                               | anyone    | Sign out                                                |
| GET              | `/api/auth/me`                                   | signed in | The current user                                        |
| POST             | `/api/auth/forgot-password`                      | anyone    | Request a password-reset link                           |
| POST             | `/api/auth/reset-password`                       | anyone    | Set a new password with the reset token                 |
| GET              | `/api/specializations`                           | anyone    | List specializations                                    |
| GET              | `/api/doctors?specializationId=&q=`              | anyone    | List active doctors                                     |
| GET              | `/api/doctors/:id`                               | anyone    | Doctor details                                          |
| GET              | `/api/doctors/:id/availability?date=YYYY-MM-DD`  | anyone    | Bookable slots on a clinic date (UTC instants)          |
| POST             | `/api/appointments`                              | patient   | Book `{ doctorId, startAt }`                            |
| GET              | `/api/appointments/my`                           | patient   | Own appointments, each with a `canCancel` flag          |
| PATCH            | `/api/appointments/:id/cancel`                   | patient   | Cancel own appointment                                  |
| GET              | `/api/doctor/appointments?date=`                 | doctor    | Own appointments with patient name and phone            |
| GET              | `/api/admin/appointments?status=&limit=&offset=` | admin     | All appointments                                        |
| POST             | `/api/admin/doctors`                             | admin     | Create a doctor account, profile, and schedule          |
| PATCH and DELETE | `/api/admin/doctors/:id`                         | admin     | Update a doctor; DELETE deactivates instead of deleting |

Status codes: `400` invalid input (`VALIDATION_ERROR`, `INVALID_SLOT`), `401` no valid session, `403` wrong role, `404` not found, `409` conflict (`SLOT_UNAVAILABLE`, `PATIENT_OVERLAP`, `CANCELLATION_NOT_ALLOWED`, `ALREADY_CANCELLED`, `DOCTOR_UNAVAILABLE`, `EMAIL_TAKEN`).

Password-reset links are not emailed yet because no email provider has been chosen. In development the link is written to the server console; in production nothing is sent. The delivery function is `src/lib/auth/reset-delivery.ts`.

## Project structure

```text
src/
  app/                 # Next.js App Router routes, layout, and global styles
    api/               # Route Handlers, one folder per endpoint
  lib/                 # api.ts, validation.ts, clinic.ts (rules, time zone), slots.ts
    auth/              # Password hashing, signed tokens, sessions
    server/            # Database access and business logic for the Route Handlers
  prisma/              # Prisma ORM 8 contract and database runtime
migrations/            # Migration packages and contract snapshots
scripts/seed.ts        # Demo data
tests/e2e/             # End-to-end acceptance tests
public/                # Static assets
.github/               # Pull request and issue templates
.husky/                # Git hooks
prisma.config.ts       # Prisma ORM and direct database connection config
```

Add feature folders when implementation begins; the repository avoids unused empty application directories.

## Team Git workflow

- `main` is the stable branch. Do not push directly to it.
- `develop` is the integration branch.
- Create task branches from `develop`, for example `feature/123-doctor-profiles`, `fix/123-slot-conflict`, or `docs/team-setup`.
- Open pull requests into `develop`; request a teammate review and resolve all feedback before merging.
- Promote reviewed and verified integration changes from `develop` to `main` through a pull request.
- Use concise Conventional Commit messages such as `feat: add doctor availability model` or `docs: describe local database setup`.
- Run lint, formatting, type checking, and the production build before requesting review. The pre-commit hook formats and lints staged files only.

Repository branch protection is configured in GitHub, not by these local files. Before inviting the team, require pull requests and checks on `main`, block direct pushes, and protect `develop` according to the team's review policy.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution process.
