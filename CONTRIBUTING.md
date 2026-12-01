# Contributing

Thanks for helping build the Medical Appointment Booking System. Work is coordinated through the shared `develop` branch and pull requests.

## Branches

- `main` contains stable, reviewed releases. Do not push directly to `main`.
- `develop` is the integration branch. Keep it buildable and merge completed work through pull requests.
- Create task branches from `develop`. Use a short descriptive name with a category prefix: `feature/…`, `fix/…`, `docs/…`, `refactor/…`, or `chore/…`. Include an issue number when one exists.

## Commits

Use a short Conventional Commit subject in the imperative style, such as `feat: add doctor availability model`, `fix: reject overlapping appointments`, or `docs: explain database setup`. Keep unrelated changes in separate commits.

## Before opening a pull request

1. Rebase or merge the latest `develop` into your task branch and resolve conflicts locally.
2. Run `npm run lint`, `npm run format:check`, `npm run typecheck`, and `npm run build`.
3. Check that no credentials, local environment files, generated build output, or unrelated files are included.
4. Update documentation and contract artifacts when your change requires it.

## Pull requests

- Open a pull request from your task branch into `develop`, with a clear summary, context, and verification results.
- Link the related issue when available. Do not assign people unless the team has agreed who owns the work.
- Request review from a teammate, address feedback, and wait for required checks before merging.
- Promote integration-ready changes from `develop` to `main` through a separate pull request.
- GitHub branch protection must be enabled in repository settings to enforce reviews, required checks, and the no-direct-push rule.

## Code quality and secrets

Husky runs lint-staged at commit time, formatting and linting staged files only. The project checks are still required before opening a pull request. Keep database URLs and all other credentials in ignored local environment files or managed deployment secrets; `.env.example` must contain placeholders only.
