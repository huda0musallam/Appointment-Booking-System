# Medical Appointment Booking System

Hackathon project, team of 5. A web platform for booking appointments at a single clinic with several doctors and specializations. Patients browse doctors and available slots and book instantly; doctors follow their appointments; an admin manages doctors, users, and bookings.

This file summarizes the team spec ("Project Specification — Team Working Document"). The spec is a first draft: items under **Open questions** are not decided, so ask before building on them.

## Working with the user

- Reply in English.
- The user is learning: explain what each step does and why, not only the result.

## Tech stack

| Layer      | Choice                                                            |
| ---------- | ----------------------------------------------------------------- |
| Framework  | Next.js + TypeScript (UI and API in one app)                      |
| Styling    | Tailwind CSS                                                      |
| API        | Next.js Route Handlers under `app/api`                            |
| Database   | Neon PostgreSQL (cloud, shared by the team — no local PostgreSQL) |
| ORM        | Prisma                                                            |
| Validation | Zod, on every request body                                        |
| Auth       | Secure sessions; provider **not decided yet**                     |
| Deployment | Vercel (app) + Neon (database)                                    |

## Repository layout

One Next.js app at the repository root (App Router, no `src/` folder). There are no separate frontend and backend folders: pages and API live together under `app/`.

```
app/                  pages, layouts, and the API
  api/                Route Handlers — one folder per endpoint, each with a route.ts
  generated/prisma/   generated Prisma Client (git-ignored)
lib/                  shared server code (lib/api.ts holds API helpers)
prisma/schema.prisma  database schema
prisma7.config.ts     Prisma CLI config
public/               static files
.env.example          names of the environment variables
```

Current state: the app is scaffolded and every endpoint in the API table exists as a stub that returns `501 Not Implemented` through `notImplemented()` in `lib/api.ts`. The Prisma schema has no models yet. Pages are still the default Next.js starter.

## Commands

```
npm install          install dependencies
npm run dev          start the dev server on http://localhost:3000
npm run build        production build (also type-checks)
npm run lint         ESLint
npx prisma validate  check the Prisma schema
npx prisma generate  regenerate Prisma Client after a schema change
```

There is no test runner yet.

## Version notes

Installed versions are newer than most examples online. Check before writing code.

- **Next.js 16.** Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code; `AGENTS.md` at the root says the same. In dynamic routes, `params` is a Promise and must be awaited.
- **Prisma 7.10.1**, CLI and client pinned to the same version. The `latest` tag of the `prisma` package currently points to an 8.0 release candidate, so do not run a bare `npm install prisma`.
  - The config file is `prisma7.config.ts`. The connection URL lives there, not in `schema.prisma`.
  - The CLI (migrations) uses `DIRECT_URL`. The app must connect with the pooled `DATABASE_URL` through a driver adapter (`@prisma/adapter-pg` + `pg`, not installed yet).
  - The generator is `prisma-client` and outputs to `app/generated/prisma`; import the client from there, not from `@prisma/client`.
- **Zod 4** and **Tailwind CSS 4**.

## Git workflow

- One shared repository. Branches: `main`, `develop`, and short-lived feature branches.
- Each member works on their own branch. **Never push directly to `main`.**
- Changes are merged through Pull Requests reviewed by the Team Lead.
- Keep tasks small so they can be merged early.
- Day-to-day work starts from `develop`: create a feature branch from it, then open a Pull Request back into `develop`.

## Environment variables

`.env.example` holds names only. Never commit `.env`, passwords, or connection strings.

```
DATABASE_URL="<NEON_POOLED_CONNECTION_STRING>"   # app connections
DIRECT_URL="<NEON_DIRECT_CONNECTION_STRING>"     # Prisma migrations
AUTH_SECRET="<LONG_RANDOM_SECRET>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## Roles

| Role      | Can do                                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `PATIENT` | Register, log in, browse specializations and doctors, see available slots, book, see own bookings, cancel within the 12-hour policy |
| `DOCTOR`  | See own schedule and bookings; manage availability (exact permission still open)                                                    |
| `ADMIN`   | Manage users, doctors, specializations; follow all bookings                                                                         |

All accounts live in `Users`, distinguished by `role`. A doctor's professional data lives in `Doctors`, linked to the user 1 : 0..1.

## Business rules

- A user must be logged in to book.
- Booking is direct and instant; no doctor approval.
- A booking is created only if the doctor is active and the slot is inside the doctor's availability and in the future.
- Slot duration is 15 minutes for every doctor in the first version.
- Every doctor has a fixed 13:00–14:00 lunch break. No slot may overlap that break.
- One slot can be held by one patient only.
- Neither doctors nor patients can have overlapping active appointments. Patient overlap checks include appointments with different doctors.
- A patient may hold several appointments, in different specializations and at different times.
- Cancellation is allowed only when 12 hours or more remain before the start time. After cancellation the slot becomes available again if it is still in the future and inside the doctor's availability.
- Forgot password: request a secure reset link/token from the login page, then set a new password.
- When another patient books the selected slot first, show: "This appointment is no longer available. Please choose another time."

## Preventing double booking

This is the core of the project and of the demo.

- The first request that succeeds in the database gets the slot. The second gets `409 Conflict`.
- Create the booking inside a PostgreSQL transaction.
- Enforce doctor and patient interval conflicts in the database and booking transaction. Slot generation uses 15-minute intervals, but conflicts must be checked by actual appointment ranges.
- Enforce uniqueness for active doctor slots so concurrent requests cannot double book.
- Also check that the patient has no overlapping active appointment.
- Do **not** rely on check-then-insert alone: two requests can both read the slot as free at the same moment.
- Do not rely on the UI hiding a booked slot; the server and database confirm success.

Implication to handle: cancelled appointments stay in the table and their future slot must be bookable again, so active-booking constraints must exclude `CANCELLED` rows (for example, a partial unique index or exclusion constraint written as raw SQL in a Prisma migration).

## Booking flow

1. Patient logs in.
2. Chooses a specialization, then a doctor from that specialization.
3. Chooses a date.
4. The system shows only that doctor's available slots on that date.
5. Patient picks a slot and presses Confirm Booking.
6. Server checks session, role, availability, and conflict rules.
7. Server creates the booking in a transaction.
8. Success: show confirmation, slot disappears from the available list. Beaten by another user: return a conflict error and show the "no longer available" alert.

## Database

Five tables. All ids are UUIDs. Field names are in English for Prisma. Store date-times in UTC and display them in the clinic's local time.

**Users** — `id`, `name`, `email` (unique), `passwordHash` (never the plain password), `phone?`, `role` (enum `Role`: `PATIENT` default, `DOCTOR`, `ADMIN`), `createdAt`, `updatedAt`

**Doctors** — `id`, `userId` (FK → Users.id, unique), `specializationId` (FK → Specializations.id), `bio?`, `experienceYears` (Int), `consultationFee` (Decimal), `isActive` (Boolean)

**Specializations** — `id`, `name` (unique), `description?`

**Availability** — `id`, `doctorId` (FK → Doctors.id), `dayOfWeek` (Int, e.g. 1–7 by one agreed standard), `startTime`, `endTime`, `slotDurationMinutes` (Int, 15)

**Appointments** — `id`, `patientId` (FK → Users.id), `doctorId` (FK → Doctors.id), `startAt`, `endAt`, `status` (enum `AppointmentStatus`: `BOOKED`, `CANCELLED`, `COMPLETED`), `createdAt`, `updatedAt`

Relationships: Users 1 : 0..1 Doctors · Specializations 1 : many Doctors · Doctors 1 : many Availability · Doctors 1 : many Appointments · Users (patient) 1 : many Appointments.

`Availability` is the doctor's repeating weekly schedule. Possible slots for a date are derived from it, then booked and past slots are removed.

The database cannot enforce these, so the application must: `Appointments.patientId` points to a user whose role is `PATIENT`, and `Doctors.userId` points to a user whose role is `DOCTOR`.

## API endpoints

| Method         | Endpoint                                        | Purpose                                    |
| -------------- | ----------------------------------------------- | ------------------------------------------ |
| POST           | `/api/auth/register`                            | Create a patient account                   |
| POST           | `/api/auth/login`                               | Log in                                     |
| POST           | `/api/auth/logout`                              | Log out                                    |
| POST           | `/api/auth/forgot-password`                     | Request a secure reset link/token          |
| POST           | `/api/auth/reset-password`                      | Verify the token and save the new password |
| GET            | `/api/specializations`                          | List specializations                       |
| GET            | `/api/doctors`                                  | List doctors, optional filters             |
| GET            | `/api/doctors/:id`                              | Doctor details                             |
| GET            | `/api/doctors/:id/availability?date=YYYY-MM-DD` | Available slots for a doctor on a date     |
| POST           | `/api/appointments`                             | Create a booking                           |
| GET            | `/api/appointments/my`                          | Current patient's bookings                 |
| PATCH          | `/api/appointments/:id/cancel`                  | Cancel own booking                         |
| GET            | `/api/doctor/appointments`                      | Current doctor's bookings                  |
| GET            | `/api/admin/appointments`                       | All bookings, for the admin                |
| POST           | `/api/admin/doctors`                            | Add a doctor (if time allows)              |
| PATCH / DELETE | `/api/admin/doctors/:id`                        | Update or remove a doctor (if time allows) |

Every endpoint is protected by role. The server takes the patient's identity from the session; the client must never be able to send a `patientId` to book for someone else.

Expected status codes: `401` for a guest trying to book, `403` for a wrong role, `409` for a lost slot.

## UI/UX

Modern, calm, trustworthy medical look. Simple and fast, with the booking button and appointment status standing out. The interface is in English and uses a left-to-right layout.

- Colors: primary Deep Navy `#17324D`, secondary Teal `#19766E`, background `#F7FAFC`, white cards, a calm red for alerts.
- Font: Use a legible Latin-script font such as Inter or the system sans-serif stack.
- Mobile-first: one-column cards on phones; simplified tables or cards on small screens.
- States to design for every data view: loading, empty (no slots), error, booking success, booking failure (slot taken or unavailable).

Pages:

- **Header** — logo and name, links to doctors and specializations, login or account menu.
- **Home** — clear headline (for example, "Book your medical appointment with ease"), search box, specializations, featured doctors, and booking steps.
- **Doctors listing** — cards with photo, name, specialization, years of experience, fee, view profile / book button.
- **Doctor details** — bio, specialization, experience, fee, date and time picker.
- **Booking confirmation** — summary of doctor, specialization, date, time, then a clear confirm button.
- **Patient dashboard** — tabs: upcoming, past, cancelled; the cancel button shows only when the 12-hour rule allows it.
- **Doctor dashboard** — upcoming appointments with patient details, time, status.
- **Admin dashboard** — brief counts of bookings, doctors, patients; manage specializations and doctors.

## Scope

Required for delivery (MVP): register, login, logout · forgot/reset password · role checks · specializations, doctors, doctor card · available slots for a doctor on a date · direct booking · double-booking prevention under concurrent requests · patient's upcoming and past bookings · cancellation under the 12-hour rule · simple doctor dashboard · simple admin dashboard for doctors and specializations.

Only if time remains: search and filter by specialization and doctor name · admin statistics · doctor ratings · email notifications · doctor photos and extra visual polish.

Out of scope: online payment, or any large extra feature before the core booking flow is complete and tested.

## Test cases

1. A logged-in patient books an available slot successfully.
2. A booked slot no longer appears as available.
3. Two concurrent requests for the same slot: one succeeds, the other gets `409 Conflict`.
4. A patient booking a slot that overlaps another of their appointments is rejected.
5. Cancelling with more than 12 hours left succeeds.
6. Cancelling with less than 12 hours left is rejected.
7. Cancelling before 12 hours returns the slot to the available list if it is still valid.
8. A `PATIENT` calling an admin API gets `403 Forbidden`.
9. A guest trying to create a booking gets `401 Unauthorized`.

## Definition of done for the demo

A new user can register, browse a doctor, pick an available slot, complete the booking, and see it in the patient dashboard. A second user trying the same slot gets the "not available" message. The demo also shows the 12-hour cancellation rule and the doctor and admin role checks.

## Open questions

Not decided by the team yet. Do not assume an answer.

- Is a patient blocked from holding more than one appointment in the same specialization, or is the only rule that appointments must not overlap?
- Does each doctor have exactly one specialization in the first version? (The schema assumes yes.)
- Can a doctor edit their own availability, or only the admin?
- Which authentication solution will be used?
- Is a `DoctorTimeOff` table needed for holidays and exceptions? It can be postponed if time is short.

## Team split (initial)

1. Team Lead + Integration — project setup, architecture, PR review, merging.
2. Frontend: public pages — home, doctors list, specializations, doctor page, responsive design.
3. Frontend: patient flow — login/register UI, date and time selection, booking confirmation, patient dashboard.
4. Backend + Auth — authentication, role checks, Zod schemas, APIs for users, doctors, specializations.
5. Database + Booking Logic — Prisma schema, Neon setup, availability, create/cancel booking, conflict prevention.

The user's own role in the team is not known yet.
