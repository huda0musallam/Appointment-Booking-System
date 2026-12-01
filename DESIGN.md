# Cura — Design System & UI/UX Specification

> Shared frontend source of truth for the Medical Appointment Booking System.
> Stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Lucide React.
> Scope: a single multi-specialty clinic. English, LTR. Light and dark themes.

## 1. Design direction

Cura is a calm, approachable, modern healthcare experience. Prioritize trust, clarity, accessibility and fast appointment booking over decoration. Use generous whitespace, restrained lavender and aqua accents, subtle borders, and compact 6–8px corners. Avoid excessive gradients, glassmorphism, oversized headings, pill-shaped cards, heavy shadows and generic SaaS marketing clutter.

Suggested wordmark: `cura.` with a simple heart/pulse icon. Suggested tagline: “Care made simple.” These are provisional branding choices, not required assets. Do not invent clinic credentials, testimonials or medical claims.

## 2. Brand palette

| Token        | Hex     | Usage                                   |
| ------------ | ------- | --------------------------------------- |
| Lavender     | #C8ACD1 | Decorative accents, soft backgrounds    |
| Muted purple | #88799E | Secondary accents                       |
| Aqua         | #69C3C5 | Illustrations, highlights               |
| Teal         | #00999F | Brand accent, selected indicators       |
| Deep teal    | #005B5B | Primary light-mode actions and headings |

Keep brand colors consistent across themes. Use semantic tokens rather than hardcoded colors in components. White text on bright teal is not the default; use deep teal or a verified contrasting foreground.

### Semantic theme tokens

| shadcn token                         | Light   | Dark    |
| ------------------------------------ | ------- | ------- |
| background                           | #F7FAFA | #101C20 |
| foreground                           | #243B40 | #E8F2F2 |
| card / popover                       | #FFFFFF | #192A30 |
| card-foreground / popover-foreground | #243B40 | #E8F2F2 |
| primary                              | #005B5B | #69C3C5 |
| primary-foreground                   | #FFFFFF | #10282A |
| secondary                            | #EEE8F2 | #352F43 |
| secondary-foreground                 | #51445F | #E4D4ED |
| muted                                | #EDF3F3 | #24363D |
| muted-foreground                     | #526C70 | #ADC2C5 |
| accent                               | #E0F2F2 | #203D40 |
| accent-foreground                    | #005B5B | #A0E2E2 |
| border                               | #DCE6E6 | #344A51 |
| input                                | #A5B7B9 | #617980 |
| ring                                 | #005B5B | #69C3C5 |
| destructive                          | #B42332 | #FF9CA5 |
| destructive-foreground               | #FFFFFF | #38151A |
| sidebar                              | #FFFFFF | #142329 |
| sidebar-foreground                   | #243B40 | #E8F2F2 |
| sidebar-primary                      | #005B5B | #69C3C5 |
| sidebar-primary-foreground           | #FFFFFF | #10282A |
| sidebar-accent                       | #E0F2F2 | #203D40 |
| sidebar-accent-foreground            | #005B5B | #A0E2E2 |
| sidebar-border                       | #DCE6E6 | #344A51 |
| sidebar-ring                         | #005B5B | #69C3C5 |

Set `--radius: 0.5rem`. Map semantic tokens to the installed Tailwind/shadcn version; preserve its existing CSS variable format (HSL channels or complete CSS colors as appropriate). Do not mix incompatible configurations.

Use pale lavender-to-aqua gradients only in the hero illustration area or small decorative accents. Dark mode uses subdued tinted surfaces rather than bright pastel backgrounds.

### Theme behavior

Use a single shared theme provider, preferably next-themes if approved by the team. Support light, dark and system preference; persist the choice and avoid hydration mismatch. Place an accessible theme toggle in the public header and dashboard shell. Every dialog, input, table, calendar and feedback state must work in both themes. No independent theme state per page.

## 3. Typography

Use Plus Jakarta Sans through next/font, with a system sans-serif fallback. Use sentence case. Use tabular numerals for appointment times and counts.

| Role          | Size / line height              | Weight |
| ------------- | ------------------------------- | ------ |
| Hero          | 44/54px desktop; 32/40px mobile | 700    |
| Page title    | 28/36px                         | 700    |
| Section title | 22/30px                         | 600    |
| Card title    | 16/24px                         | 600    |
| Body          | 14/22px or 16/24px              | 400    |
| Label         | 14/20px                         | 500    |
| Caption       | 12/18px                         | 400    |
| Button        | 14/20px                         | 600    |

## 4. Layout and spacing

Use a 4px spacing base: 4, 8, 12, 16, 24, 32, 48, 64px. Public max width 1200px; horizontal gutters 16px mobile, 24px tablet, 32px desktop. Section spacing 48–64px desktop, 32px mobile. Cards use 16–24px padding and 8px radius. Controls use 6px radius, minimum 44px height for primary touch controls. Use subtle elevation only for popovers, dialogs and floating elements.

Breakpoints: mobile <640px; tablet 640–1023px; desktop >=1024px. Follow existing Tailwind breakpoints. Grid: one column on mobile, two on tablet, three or four on desktop where appropriate. No horizontal page overflow. Tables may scroll inside their own container or become cards on small screens.

## 5. Shared components

Use shadcn/ui primitives: Button, Card, Input, Label, Select, Calendar, Popover, Dialog, AlertDialog, Tabs, Table, Badge, Sheet, Skeleton, Alert and Separator. Install only components actually needed, coordinated by the team lead. Use Lucide icons consistently (18–20px controls, 24px section icons). Icon-only buttons require accessible names.

- Primary button: semantic primary background, primary foreground, clear hover/focus/disabled/loading states.
- Secondary button: secondary or outlined style; destructive actions visually distinct.
- Inputs: visible labels, placeholders only as hints, inline validation, consistent heights; password visibility toggle.
- Cards: semantic card surface, thin border, no heavy shadow.
- Doctor card: name, specialty, experience, consultation fee, optional photo or initials fallback, selection action.
- Specialty card: icon, name, optional short description; clear selected state.
- Time slot: outlined available, filled selected, muted disabled; do not present booked slots as selectable. Show only available slots in the booking results.
- Status badge: text plus optional icon; never communicate state by color alone.
- Dialog: title, concise description, explicit actions; use AlertDialog for cancellation confirmation.
- Feedback: skeleton for loading, actionable empty state, inline error or alert, clear success message. Disable repeat submission while pending.

### Appointment statuses

| API status | UI label  | Light bg/text     | Dark bg/text      |
| ---------- | --------- | ----------------- | ----------------- |
| BOOKED     | Confirmed | #DDF3EC / #145C46 | #193C32 / #A4E6CD |
| COMPLETED  | Completed | #E9E4F4 / #51445F | #352F43 / #E4D4ED |
| CANCELLED  | Cancelled | #FCE8EA / #9F2331 | #47252C / #FFB4BC |

Upcoming and past are date-based views, not additional database statuses. Do not invent pending approval: booking is immediate upon server success.

## 6. Public experience

### Home `/`

Header: wordmark, Home, Specialties, Doctors, theme toggle, Sign in or account menu. Main CTA: “Book an appointment”. All booking CTAs navigate to `/booking`.

Hero: left-aligned headline “Your health, your priority.”, short supporting copy, primary booking CTA and optional secondary “Our doctors” anchor. Right side: soft flat/vector medical illustration featuring a calendar and healthcare motifs, using brand colors. Use a local SVG or approved illustration; no external image dependency. Stack text above illustration on mobile. Illustration is decorative and must not block the CTA.

Below hero: specialty grid, compact doctor listing, three-step “How it works” section, simple footer. Use real API data when available; demo fixtures must not imply real doctors or credentials. Keep doctor details in cards or the booking flow for MVP rather than creating extra routes.

### Authentication

Routes: `/login`, `/register`, `/forgot-password`, `/reset-password`.
Centered card, max width 440px, wordmark, heading, supporting copy, labeled inputs, primary action, relevant navigation links. Register fields follow backend contract. Do not add social login or role selection to public registration. Show validation and safe server error messages. Forgot/reset screens follow the actual backend token flow; never simulate successful password reset in production.

## 7. Booking experience `/booking`

Protected dedicated page, not a modal. Use a four-step stepper with Back and Continue, accessible step labels and current-step indication. On mobile show compact step count and title. Desktop content max width 900px; optional summary panel if space permits. Preserve selections when navigating backward; reset dependent selections when parent values change.

1. **Specialty**: select one specialty from cards or a simple list.
2. **Doctor**: show doctors belonging to selected specialty, with experience and fee where supplied.
3. **Date & time**: choose a future date, fetch available slots for selected doctor and date, choose one time. Display clinic timezone. Default slot duration is 15 minutes per current project decision; use backend availability as authoritative. No hardcoded production slots.
4. **Review & confirm**: show specialty, doctor, date, time and fee; allow going back; submit once. No payment or doctor approval step.

Scheduling rules: appointments are 15 minutes. Every doctor has a fixed 13:00–14:00 lunch break, and no appointment may overlap it. Do not offer or book a slot that overlaps another active appointment for the same doctor or patient. The server and database must prevent concurrent double booking. Cancellation is allowed only when at least 12 hours remain before the appointment; a cancelled future slot becomes available again.

After server success show “Appointment confirmed” and navigate or provide a clear action to `/patient/appointments`. On HTTP 409 show “This appointment is no longer available. Please choose another time.” Refresh availability, clear invalid slot and return to date/time step. Handle network errors, empty results, expired session and validation without losing unrelated selections where feasible.

Authentication flow: Home → `/booking` → if unauthenticated, `/login?redirect=/booking` → login or register → `/booking`. Preserve the safe internal redirect across authentication links. Validate redirect destinations to avoid open redirects. Authenticated patients go directly to booking; doctor/admin accounts must not be allowed to book as patients. Server-side authorization is mandatory.

## 8. Dashboard system

Shared dashboard shell: 240px desktop sidebar, main content with 24–32px padding, top header with page title, account menu and theme toggle. Mobile sidebar becomes a Sheet/drawer. Active navigation uses accent surface and clear text/icon. Show only links allowed for the current role. Use simple tables and cards; no charts required for MVP.

### Patient `/patient/appointments`

Sidebar: My appointments, Book appointment, account/logout. Tabs: Upcoming, Past, Cancelled. Each appointment shows doctor, specialty, date, time and status. Show cancellation action only when eligible according to backend rules (at least 12 hours before start). Use confirmation dialog; refresh list after success. If cancellation is rejected, explain why. Empty state includes booking CTA where relevant.

### Doctor `/doctor/dashboard`

Sidebar: Appointments, account/logout; Availability only if supported by agreed permissions and API. Main content: upcoming appointment list/table with patient name, date, time and status. Optional date filter. No editing patient records or unsupported actions. Show availability management only if team confirms scope.

### Admin `/admin/dashboard`

Sidebar: Doctors, Specialties, Appointments, account/logout. Implement compact tables and simple create/edit dialogs for supported doctor and specialty endpoints. Doctor rows show name, specialty and active state. Appointment rows show patient, doctor, date/time and status. User management and statistics are optional only if backend and time permit. Do not show fake metrics or nonfunctional controls.

## 9. Accessibility and interaction

Target WCAG AA: verify text contrast (4.5:1 normal text, 3:1 large text), meaningful control boundaries and focus indicators in both themes. Use semantic headings, keyboard navigation, visible focus, accessible dialog focus management, labeled fields and live announcements for asynchronous feedback. Do not rely on color alone. Use reduced-motion preference; transitions 150–200ms and no unnecessary animations. Date/time formatting must be consistent and use clinic timezone. Avoid displaying unnecessary patient personal information.

## 10. Shared architecture and ownership

Use the existing project root and source directory convention; the following assumes `src/`. Do not reorganize the repository if setup differs. Components, services, hooks, types, schemas and utilities are centralized by layer, not duplicated inside feature folders.

```text
src/
  app/
    layout.tsx
    globals.css
    page.tsx
    login/page.tsx
    register/page.tsx
    forgot-password/page.tsx
    reset-password/page.tsx
    booking/page.tsx
    patient/appointments/page.tsx
    doctor/dashboard/page.tsx
    admin/dashboard/page.tsx
    api/                         # backend-owned
  components/
    ui/                          # shadcn primitives
    layout/                      # header, footer, dashboard shell, theme toggle
    home/
    auth/
    booking/
    dashboard/                   # separate role-specific files
  services/                      # shared API/service layer per team contract
  hooks/
  types/
  schemas/
  lib/
  utils/
public/
prisma/
CLAUDE.md
DESIGN.md
README.md
```

Frontend 01 — `feature/frontend-public`: owns global CSS, root layout, shared UI and layout components, theme setup, home/auth pages, doctor/admin dashboards and their role-specific components.

Frontend 02 — `feature/frontend-booking`: owns booking page and components, patient appointments page and patient-specific dashboard components. Reuses shared UI/layout; coordinate changes with Frontend 01.

Backend/database team owns API routes, server services, Prisma and authorization. Agree on client API wrapper filenames and ownership before editing centralized services/types. Do not import server-only services or secrets into client components. Use typed API contracts, not duplicated request shapes. Mock fixtures may be used temporarily but must be replaced or explicitly marked before demo. No unapproved dependencies or edits to another member's files.

## 11. Git workflow and 150-minute implementation plan

Team lead merges initial setup, CLAUDE.md and DESIGN.md into develop before feature branches are created. Both developers branch from updated develop. Frontend 01 publishes shared tokens/components early via a small PR (prefer a dedicated design-system branch if needed). Frontend 02 commits or stashes local changes before fetching and merging origin/develop into their feature branch. Keep PRs small and merge throughout the session; never push directly to main/develop. Team lead coordinates package.json and lockfile changes.

| Minutes | Frontend 01                               | Frontend 02                        |
| ------- | ----------------------------------------- | ---------------------------------- |
| 0–15    | Shared theme/tokens, primitives, early PR | Booking scaffold, typed fixtures   |
| 15–40   | Home/header/footer                        | Specialty and doctor steps         |
| 40–65   | Auth screens and redirect                 | Date/time and review steps         |
| 65–95   | Doctor dashboard                          | Patient dashboard and cancellation |
| 95–120  | Admin dashboard                           | Booking/patient API integration    |
| 120–135 | Auth/management API integration           | Responsive and feedback states     |
| 135–150 | Joint integration and smoke tests         | Joint integration and smoke tests  |

This is an aggressive timebox, dependent on API readiness and shared setup. Prefer working booking/auth/patient flow over optional visuals or advanced management features. Keep both themes token-driven to avoid duplicate design work.

## 12. Definition of done

- [ ] Shared palette, typography, components and both themes are consistent.
- [ ] Public CTA opens booking or redirects through authentication and returns correctly.
- [ ] Patient can select specialty, doctor, date and available time and confirm a real booking.
- [ ] Booking conflict refreshes slots and explains the error.
- [ ] Patient can view appointments and cancel only when eligible; backend enforces policy.
- [ ] Doctor/admin dashboards show authorized data and supported actions.
- [ ] Loading, empty, error, success and disabled states are implemented.
- [ ] Mobile layout, keyboard access and theme switching are tested.
- [ ] No production mock data, exposed secrets, broken links or unsupported controls.
- [ ] Changes committed, reviewed and merged into develop; final tested release merged to main by lead.

## 13. AI agent instructions

Read CLAUDE.md and DESIGN.md before coding. Follow existing repository conventions and installed versions. Implement only assigned scope. Reuse shared components and semantic theme tokens. Keep page files focused on composition. Do not invent API fields, permissions, booking rules or additional features. Ask the team when contracts conflict. Run the available lint/typecheck/build checks and report failures accurately. Commit completed logical tasks with meaningful messages. If a design rule conflicts with security or the agreed backend contract, prioritize correctness and notify the team.

## 14. Open decisions

Appointment duration is 15 minutes for all doctors, with no appointments overlapping the fixed 13:00–14:00 lunch break. Same-specialty repeat booking, doctor availability editing and authentication provider remain team decisions. Suggested wordmark/tagline, exact neutral/dark tokens, spacing and responsive dimensions are design defaults introduced here. No logo image is included. Contrast and implementation must be verified in the running application.
