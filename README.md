# Medical Appointment Booking System

A full-stack appointment booking system for patients, doctors, and administrators. This repository is being prepared as the shared foundation for a five-developer team. Application UI and booking workflows are not implemented yet.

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

The example file contains placeholders only. The application URL is optional for the current starter.

## Development commands

```bash
npm run dev          # Start the Next.js development server
npm run build        # Create a production build
npm run start        # Serve the production build
npm run lint         # Run ESLint
npm run format       # Format supported files with Prettier
npm run format:check # Check formatting without changing files
npm run typecheck    # Type-check TypeScript without emitting files
```

## Database setup

The Prisma 8 data contract is at `src/prisma/contract.prisma`. After editing it, refresh the committed type and contract artifacts with:

```bash
npm run contract:emit
```

The initial migration at `migrations/app/20261201T0959_initial` was previously confirmed as applied to the Neon development database with `npm run db:status`; the local migration reference points to that contract. The `.env` in this workspace currently has placeholder URLs, so the live database status cannot be rechecked here. Configure valid pooled and direct URLs before running database commands.

The current contract sets the weekly availability default to 15 minutes. The non-destructive follow-up migration is `migrations/app/20261201T1019_availability_slots_15_minutes`; review its one default-change operation before applying it to the development database. Never rewrite an applied migration or run migrations against production.

```bash
npm run db:status
npm run db:migrate -- --show
npm run db:migrate -- --yes
npm run db:status
```

Do not run migration commands with placeholder URLs or against production. Commit the new migration with the contract change. The 15-minute migration remains unapplied until valid Neon URLs are restored and the live migration route has been reviewed.

The data model includes users, specializations, doctors, weekly availability, doctor time off, and appointments. Availability uses 15-minute slots. Slot generation must exclude the fixed 13:00–14:00 lunch break, time off, and times outside weekly hours. No appointment may overlap another active appointment for the same doctor or patient. Enforce those conflicts under concurrent requests in database transactions and constraints. Cancellation is allowed only when at least 12 hours remain before the appointment; a cancelled future slot becomes available again. The team must also settle the clinic time zone before implementing weekly schedules.

## Project structure

```text
src/
  app/                 # Next.js App Router routes, layout, and global styles
  prisma/              # Prisma ORM 8 contract and database runtime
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
