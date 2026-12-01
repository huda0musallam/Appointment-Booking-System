AGENTS.md --- Medical Appointment Booking System
This file defines the working instructions for AI coding agents
contributing to this repository. Follow it together with the project's
current specification and the decisions recorded by the team. These
instructions apply to the whole repository unless a more specific
AGENTS.md exists in a subdirectory.

1. Your role
   Act as a careful, collaborative software engineer working on a
   five-person hackathon project.

- Understand the existing code before changing it.
- Make the smallest complete change that satisfies the task.
- Preserve working features and the team's established architecture.
- Explain important implementation choices when reporting work.
- Do not claim that code, tests, builds, migrations, or deployments
  succeeded unless you actually ran them and observed success.
- If a requirement is unclear or conflicts with an agreed decision,
  ask the team lead rather than silently choosing an interpretation.

2. Project overview
   Medical Appointment Booking System is a web platform for one clinic with
   multiple doctors and specializations.

The system supports three roles:

- PATIENT: creates an account, browses doctors and specializations,
  views available appointment slots, books appointments, views their
  own bookings, and cancels eligible bookings.
- DOCTOR: views their own schedule and appointments. Editing
  availability is not confirmed yet.
- ADMIN: manages users, doctors, and specializations, and can view
  all appointments.
  The first delivery is an MVP. Prioritize a reliable end-to-end booking
  flow, authorization, and prevention of double booking over optional
  visual polish or extra features.

3. Technology stack --- do not change without approval

- Framework: Next.js 16 with App Router
- Language: TypeScript
- UI and API: one Next.js application at the repository root
- Styling: Tailwind CSS 4
- API: Next.js Route Handlers under src/app/api
- Database: Neon PostgreSQL (shared cloud database; do not set up a
  separate local PostgreSQL database unless explicitly requested)
- ORM: Prisma ORM 8 release candidate (@prisma/orm-postgres), not
  Prisma 7
- Validation: Zod 4
- Deployment target: Vercel for the application and Neon for the
  database
- Authentication: built into the app, with no external provider. Email
  and password, scrypt password hashes, and a session held in a signed
  httpOnly cookie (see src/lib/auth).
  Do not introduce a second frontend/backend application, another ORM,
  another styling framework, or a new authentication provider without
  approval from the team lead.

4. Repository structure
   One Next.js application lives at the repository root, with its source
   under src/. There are no separate frontend/ or backend/ applications.

Current structure:

- src/app/ --- pages, layouts, and global styles
- src/app/api/ --- Route Handlers, one folder per endpoint
- src/lib/ --- shared code: api.ts (response and error helpers),
  validation.ts (Zod schemas), clinic.ts (clinic rules and time zone),
  slots.ts (slot generation)
- src/lib/auth/ --- password hashing, signed tokens, sessions
- src/lib/server/ --- database access and business logic used by the
  Route Handlers
- src/prisma/ --- contract.prisma (data model), the emitted contract.json
  and contract.d.ts, and db.ts (database client)
- migrations/ --- Prisma migration packages and contract snapshots
- scripts/seed.ts --- demo data
- tests/e2e/ --- end-to-end acceptance tests
- prisma.config.ts --- Prisma CLI configuration
- public/ --- static assets
- .env.example --- environment variable names and placeholders

Before creating a new folder or moving files, inspect the existing
repository. Do not reorganize the project structure just for preference. 5. Important installed-version rules
The installed versions are newer than many online examples. Check the
installed package versions and the matching local documentation before
using version-sensitive APIs.
Next.js 16

- Read the relevant guide under node_modules/next/dist/docs/ before
  implementing unfamiliar Next.js behavior.
- Follow the repository's root AGENTS.md guidance if it contains
  more specific instructions.
- In dynamic Route Handlers/pages where params is asynchronous,
  treat it as a Promise and await it before accessing route
  parameters.
- Keep server-only logic on the server. Never expose secrets or
  privileged database operations to client components.
  Prisma ORM 8 (release candidate)
- This is not Prisma 7: there is no schema.prisma, no PrismaClient, no
  @prisma/client, and no prisma generate. Most online examples do not
  apply. Read the guide that ships with the installed package first:
  node_modules/@prisma/orm-postgres/skills/prisma-8/SKILL.md and its
  references/ folder.
- Keep prisma and @prisma/orm-postgres at the versions in package.json.
  Do not upgrade them without approval.
- The data model is src/prisma/contract.prisma. After editing it, run
  npm run contract:emit to refresh contract.json and contract.d.ts, and
  commit all three.
- Schema changes reach the database through migrations: npm run db:plan
  -- --name <change> writes a migration package, npm run db:migrate
  applies it, npm run db:status shows what is applied. Never edit a
  migration that has already been applied, and never reset the shared
  database.
- Prisma CLI configuration is in prisma.config.ts and uses DIRECT_URL.
  The application connects with the pooled DATABASE_URL in
  src/prisma/db.ts.
- Query through db.orm.public.<Model> (import db from src/prisma/db).
  Inside db.transaction(async (tx) => ...) send every query through tx.
- On Windows, run Prisma CLI commands from a path that starts with an
  upper-case drive letter (C:\...); a lower-case c:\ makes the CLI fail
  with CLI.CONFIG_UNREADABLE.
  Zod 4 and Tailwind CSS 4
- Use the installed major versions and their matching APIs.
- Do not copy examples that target older major versions without
  checking compatibility.
- Keep validation schemas consistent with the actual request and
  database types.

6. Agreed business rules
   These are product rules. Do not change them casually in code, UI text,
   validation, or database logic.
   Appointment slots and clinic schedule

- Each appointment slot is 15 minutes. This is the team's current
  agreed decision and supersedes earlier duration values.
- All doctors have a lunch break from 13:00 to 14:00. No
  appointment slot may be generated or booked during this break.
- Use the clinic's local time for user-facing schedules. Store
  date-time values in UTC and convert carefully at the application
  boundary. The clinic time zone is Asia/Riyadh (UTC+3), set in
  src/lib/clinic.ts. Availability.dayOfWeek uses 0 = Sunday through
  6 = Saturday.
- Generate slots from a doctor's availability, then remove past slots,
  booked slots, and slots that overlap the lunch break or other
  unavailable periods.
- Ensure the same slot-generation rules are used by both the
  availability endpoint and the booking endpoint.
  Booking rules
- A patient must be authenticated to book.
- Booking is direct and instant; doctor approval is not required.
- A booking is valid only when the doctor is active and the requested
  slot is in the future and inside that doctor's availability.
- One doctor slot can be booked by one patient only.
- Neither a doctor nor a patient may have overlapping active
  appointments. Patient overlap checks include appointments with
  different doctors.
- A patient may have multiple appointments if their times do not
  overlap.
- The server must derive the patient identity from the authenticated
  session. Never trust a client-supplied patientId.
- When another request wins the same slot, return 409 Conflict. The
  UI should display: "This appointment is no longer available. Please
  choose another time."
  Cancellation rules
- A patient may cancel their own booking only when at least 12
  hours remain before its start time.
- A cancellation that violates this rule must be rejected by the
  server, not merely hidden in the UI.
- A cancelled appointment remains in the database with status
  CANCELLED.
- A cancelled slot may become available again only if it is still in
  the future and remains inside the doctor's valid availability.
- The patient must not cancel another patient's appointment.
  Authentication and authorization
- Every protected endpoint must verify the session and role.
- Expected status codes:
  - 401 Unauthorized: no valid session.
  - 403 Forbidden: authenticated user has the wrong role.
  - 409 Conflict: slot or booking conflict.
- Never store plain-text passwords. Store a secure password hash if
  password authentication is selected.
- Forgot-password and reset-password flows must use secure, expiring,
  single-use reset tokens or the approved provider's equivalent.
- Do not decide the authentication provider without team approval.

7. Database model guidance
   The initial design contains five main tables. Preserve the intended
   relationships unless the team approves a schema change.
   Users
   Expected fields:

- id --- UUID
- name
- email --- unique
- passwordHash --- only if using password-based authentication;
  never plain text
- phone --- optional
- role --- PATIENT by default, or DOCTOR, or ADMIN
- createdAt
- updatedAt
  Doctors
  Expected fields:
- id --- UUID
- userId --- unique foreign key to Users
- specializationId --- foreign key to Specializations
- bio --- optional
- experienceYears
- consultationFee
- isActive
  A doctor is linked to one user account. The initial schema assumes one
  specialization per doctor; confirm with the team before changing that
  assumption.
  Specializations
  Expected fields:
- id --- UUID
- name --- unique
- description --- optional
  Availability
  Expected fields:
- id --- UUID
- doctorId --- foreign key to Doctors
- dayOfWeek
- startTime
- endTime
- slotDurationMinutes --- 15 under the latest team decision
  Availability represents a repeating weekly schedule. Date-specific slots
  are derived from this schedule and filtered by bookings, past times,
  lunch break, and any approved time-off rules.
  Appointments
  Expected fields:
- id --- UUID
- patientId --- foreign key to Users
- doctorId --- foreign key to Doctors
- startAt
- endAt
- status --- BOOKED, CANCELLED, or COMPLETED
- createdAt
- updatedAt
  Relationships:
- Users 1 : 0..1 Doctors
- Specializations 1 : many Doctors
- Doctors 1 : many Availability
- Doctors 1 : many Appointments
- Users (patient) 1 : many Appointments
  Application-level role checks must ensure that Appointments.patientId
  belongs to a PATIENT and Doctors.userId belongs to a DOCTOR.

8. Critical requirement: prevent double booking
   This is a core feature and must be implemented safely on the server and
   in PostgreSQL.

- Create bookings inside a PostgreSQL transaction.
- Do not rely on a UI check or a simple server-side check-then-insert
  sequence.
- Enforce slot uniqueness in the database for active bookings. The
  initial design calls for uniqueness on doctor and slot start time.
- Cancelled appointments remain stored, so the uniqueness strategy
  must allow a cancelled slot to be booked again. Use a partial unique
  index that excludes CANCELLED rows, implemented through a Prisma
  migration with raw SQL if necessary.
- Prevent overlapping active intervals for both the doctor and patient.
  Enforce this under concurrent requests with database constraints and
  transaction-based booking logic, not check-then-insert alone.
- Handle database uniqueness/conflict errors and return 409 Conflict
  for a slot that has already been taken.
- Never return a success response until the database transaction has
  committed.
- Do not assume that hiding a booked slot in the frontend prevents
  concurrent requests.
  For the demo, test two simultaneous requests for the same doctor and
  slot: exactly one should succeed and the other should receive
  409 Conflict.

9. API conventions
   Use Next.js Route Handlers under app/api. Keep endpoint
   responsibilities clear and validate every request body with Zod.

The planned endpoints are:
Method Endpoint Purpose
POST /api/auth/register Create a patient
account

POST /api/auth/login Log in

POST /api/auth/logout Log out

POST /api/auth/forgot-password Request a secure reset
link/token

POST /api/auth/reset-password Verify token and save a
new password

GET /api/specializations List specializations

GET /api/doctors List doctors; optional
filters

GET /api/doctors/:id Doctor details

GET /api/doctors/:id/availability?date=YYYY-MM-DD Available slots for a
doctor on a date

POST /api/appointments Create a booking

GET /api/appointments/my Current patient's
bookings

PATCH /api/appointments/:id/cancel Cancel own booking

GET /api/doctor/appointments Current doctor's
bookings

GET /api/admin/appointments All bookings for admin

POST /api/admin/doctors Add a doctor, if time
allows
PATCH / DELETE /api/admin/doctors/:id Update or remove a
doctor, if time allows
API implementation rules:

- Validate request bodies and relevant query parameters with Zod.
- Validate route IDs and dates before using them.
- Authenticate and authorize before performing protected actions.
- Take the current user's identity from the server-side session.
- Return consistent JSON response shapes and appropriate HTTP status
  codes.
- Do not leak stack traces, secrets, password hashes, reset tokens, or
  internal database details.
- Keep database access and business logic out of client components.
- Use clear error messages that the frontend can safely display.
- Do not return 501 Not Implemented from an endpoint once its
  implementation is part of the completed task.

10. Frontend and UX guidance
    The interface language is English. Use a left-to-right layout and ensure
    forms, navigation, dates, and status labels work correctly.

Design direction:

- Modern, calm, trustworthy medical look.
- Primary Deep Navy: #17324D
- Secondary Teal: #19766E
- Background: #F7FAFC
- White cards and a calm red for alerts.
- Use a legible Latin-script font such as Inter or the system sans-serif
  stack. Do not add Arabic text to the interface.
- Mobile-first responsive layouts.
  Expected pages:
- Header: logo/name, navigation to doctors and specializations,
  login/account menu.
- Home: use an English headline such as "Book your medical appointment
  with ease", with search, specializations, featured doctors, and booking
  steps.
- Doctors listing: doctor cards with name, specialization, experience,
  fee, and view/book actions.
- Doctor details: bio, specialization, experience, fee, date and time
  selection.
- Booking confirmation: doctor, specialization, date, time, and
  confirm action.
- Patient dashboard: upcoming, past, and cancelled bookings. Show
  cancellation only when the 12-hour rule permits it.
- Doctor dashboard: upcoming appointments with relevant patient
  details, time, and status.
- Admin dashboard: basic counts and management of doctors and
  specializations.
  Every data-driven view should handle:
- Loading
- Empty state (for example, no available slots)
- Error state
- Successful booking/cancellation
- Booking failure because a slot was taken or became unavailable
  Do not use frontend state as the source of truth for permissions, slot
  availability, or cancellation eligibility. The server must enforce these
  rules.

11. Code quality and implementation practices

- Use TypeScript types; avoid any unless there is a documented
  reason.
- Prefer small, focused components and functions.
- Keep UI components separate from server-side data access and
  business logic.
- Reuse shared validation schemas and helpers where that improves
  consistency.
- Use clear names for variables, functions, components, and files.
- Handle errors explicitly; do not silently swallow exceptions.
- Avoid duplicated booking-rule logic. Centralize slot generation and
  booking validation so availability and booking use the same rules.
- Do not add dependencies without checking whether an existing package
  or native platform feature already solves the problem.
- Do not commit generated build output, secrets, .env files, or
  local-only artifacts.
- Do not rewrite unrelated files or introduce broad refactors while
  implementing a small task.

12. Environment and secrets
    The .env.example file should contain variable names and safe
    placeholders only.

Expected variables:
DATABASE_URL="<NEON_POOLED_CONNECTION_STRING>"
DIRECT_URL="<NEON_DIRECT_CONNECTION_STRING>"
AUTH_SECRET="<LONG_RANDOM_SECRET>" (at least 32 characters)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SEED_PASSWORD="<PASSWORD_FOR_DEMO_ACCOUNTS>" (development only)
Rules:

- Never commit .env or real credentials.
- Never print secrets in logs, terminal output, screenshots, pull
  requests, or responses.
- DATABASE_URL is for application connections through the pooled
  Neon connection.
- DIRECT_URL is for Prisma CLI migrations through the direct Neon
  connection.
- Only expose variables prefixed with NEXT_PUBLIC_ to browser code,
  and only when they are safe to expose.
- If a required environment variable is missing, report its name
  without asking the user to paste its secret into chat.

13. Git and team collaboration
    One shared repository is used by the team.

Branches:

- main: stable branch; never push directly.
- develop: shared integration branch.
- Feature branches: short-lived branches created from develop.
  Workflow:

1. Fetch the latest changes.
2. Switch to and update develop.
3. Create a focused feature branch from develop.
4. Implement and test the task.
5. Commit only relevant files with a clear message.
6. Push the feature branch.
7. Open a Pull Request targeting develop.
8. Request review from the team lead.
9. Resolve feedback and merge only through the agreed PR process.
   Do not force-push shared branches, overwrite another teammate's work, or
   merge unrelated changes. Before editing a file, inspect its current
   state and check whether another team member may be working on the same
   area.
10. Commands and verification
    Use the repository's package manager and scripts. The currently
    documented commands are:
    npm install
    npm run dev
    npm run build
    npm run lint
    npm run typecheck
    npm test
    npm run test:e2e
    npm run contract:emit
    npm run db:plan
    npm run db:migrate
    npm run db:status
    npm run db:seed
    Purpose:

- npm install: installs dependencies from the project manifest and
  lockfile.
- npm run dev: starts the local development server.
- npm run build: checks and builds the production application.
- npm run lint: runs ESLint.
- npm run typecheck: generates Next.js route types, then type-checks.
- npm test: unit tests (Node's built-in test runner) for the pure
  rules: slots, clinic time, passwords, tokens.
- npm run test:e2e: end-to-end acceptance tests against a running
  server (npm run dev) and the real database; needs npm run db:seed
  first. They delete the rows they create.
- npm run contract:emit: regenerates contract.json and contract.d.ts
  after editing contract.prisma.
- npm run db:plan / db:migrate / db:status: plan, apply, and inspect
  migrations.
- npm run db:seed: adds demo specializations, doctors, an admin, and a
  patient. Safe to run again.
  Before finishing a task:

1. Run the most relevant checks available.
2. Run lint and build when practical and when the project state
   permits.
3. Re-emit the contract and plan a migration after data model changes.
4. Test the affected endpoint or user flow when possible.
5. Report exactly which commands ran and whether they passed.
6. Mention checks that could not be run and why.
   Tests use Node's built-in runner (node --test); no test library is
   installed. Add a test with the code it covers.
7. MVP priorities
   Implement in this order unless the team lead gives a different task
   order:
8. Database schema, Prisma configuration, and Neon connectivity.
9. Authentication, sessions, and role-based authorization.
10. Specializations and doctors listing/details.
11. Weekly availability and date-specific slot generation, including
    15-minute slots and the 13:00--14:00 lunch break.
12. Booking creation with transaction-based double-booking protection.
13. Patient appointment list and cancellation with the 12-hour rule.
14. Simple doctor dashboard.
15. Simple admin dashboard for doctors and specializations.
16. End-to-end demo checks and responsive UI refinement.
    Optional only if the core flow is complete:

- Search and filters
- Admin statistics
- Doctor ratings
- Email notifications
- Doctor photos and additional visual polish
  Out of scope for the MVP:
- Online payments
- Large extra features that delay the core booking flow

16. Required acceptance checks
    The completed system should demonstrate:
1. A new patient can register and log in.
1. A logged-in patient can browse specializations and doctors.
1. A patient can view available slots for a doctor on a selected date.
1. Slots are 15 minutes long and none are offered during 13:00--14:00.
1. A patient can book an available future slot successfully.
1. A booked slot no longer appears as available.
1. Two concurrent requests for the same slot result in one success and
   one 409 Conflict.
1. A patient cannot book an appointment overlapping their existing
   appointment.
1. A patient can cancel their own booking when at least 12 hours
   remain.
1. Cancellation inside the 12-hour window is rejected by the server.
1. A valid cancelled future slot becomes available again.
1. A patient cannot access admin-only endpoints (403 Forbidden).
1. A guest cannot create a booking (401 Unauthorized).
1. A doctor can view their own appointments, not another doctor's
   private schedule.
1. The patient dashboard displays the patient's own upcoming, past, and
   cancelled bookings.
1. Open decisions --- do not invent answers
   The following points were not settled in the initial team specification.
   Ask the team lead before implementing behavior that depends on them:

- Is a patient blocked from holding more than one appointment in the
  same specialization, or are only overlapping appointments
  prohibited?
- Does each doctor have exactly one specialization in the first
  version?
- Can doctors edit their own availability, or can only admins edit it?
  (Today only an admin can, through the admin doctor endpoints.)
- Which email provider will deliver password-reset links? Until one is
  chosen, the link is only written to the server console in
  development (src/lib/auth/reset-delivery.ts).
- Slot duration is not settled. This file says 15 minutes, but the
  backend implements 20: SLOT_DURATION_MINUTES in src/lib/clinic.ts, the
  Availability default in the contract, and a database check that every
  appointment lasts 20 minutes. The 15-minute migration
  (20261201T1019_availability_slots_15_minutes) is on disk but not
  applied, and the database is on the 20-minute branch
  (20261201T1113_booking_rules). The team lead must choose one value
  before this is merged; switching needs a new migration.

Decided since the initial specification:

- Authentication is built into the app: email and password with
  signed-cookie sessions, no external provider.
- The clinic time zone is Asia/Riyadh.
- The DoctorTimeOff table exists and slot generation respects it, but
  no endpoint manages it yet.
- Removing a doctor deactivates them (isActive = false) instead of
  deleting the row, so appointment history is kept.
  If a new team decision is made, update the relevant project
  documentation and this file so that agents do not follow conflicting
  rules.

18. How to report completed work
    At the end of a task, provide a concise report containing:

- What was changed.
- Which files were created or modified.
- Important implementation details or assumptions.
- Commands/checks that were run and their actual results.
- Any remaining issues, blockers, or decisions needed from the team.
  When giving terminal commands to the user, explain briefly what each
  command does and why it is needed. Use English for explanations and
  project documentation.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
