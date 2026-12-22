# Nolu Vet workspace — React version

The clickable vet clinic prototype, rebuilt as a React app with JSX components, routes and shared state. Branding (Nolu) and all clinic, staff, client and patient data are fictional.

## Run it

Requires Node.js 20.19+ (or 22.12+).

The app opens on a simulated sign-in page: use `admin` / `admin123`.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the build locally
```

The build uses relative paths and hash routes (`#/patients`), so `dist/` works from any static host, including GitHub Pages.

## Stack

- React 19 + JSX, Vite 7
- React Router 7 (`HashRouter`)
- Plain CSS (`src/styles.css`) with CSS variables and `light-dark()` dark mode
- No UI library; inline SVG icons and charts

## Structure

```
src/
  main.jsx               entry: router + store provider
  App.jsx                layout (top bar, sidebar, main, task rail) and routes
  store.jsx              in-memory "database", modal, drawer, toast, undo
  data/seed.js           fictional sample clinic + constants (staff, rooms, services)
  lib/utils.js           dates, money, ages, lookups, CSV
  lib/actions.js         shared actions (add record, new appointment, archive…)
  components/
    ui.jsx               Icon, Menu (popover), Modal, Tag, Toggle, avatars
    TopBar.jsx           module nav, notifications, search, account menu
    Sidebars.jsx         clinic, settings and patient sidebars
    TasksRail.jsx        tasks by overdue / today / tomorrow / later + task form
    Overlays.jsx         Assist drawer, toast
  pages/
    Login.jsx            sign-in screen (sample login only; shown until signed in)
    Home.jsx             greeting, notice, today's schedule, records board
    Patients.jsx         stats donuts, filters, sortable table, column picker, row menu
    PatientCard.jsx      health card: alerts, weight chart, notes, tabs, client panel
    PatientEdit.jsx      two-step client + patient wizard (add and edit)
    Settings.jsx         my profile, clinic profile, booking link, notifications
  modals/
    AppointmentModal.jsx search, quick appointment, services, hours warning, forms
    ModalHost.jsx        records, change owner, payment/credit, message, CSV, search
```

## Routes

| Route | Screen |
|---|---|
| `#/` | Home |
| `#/patients`, `#/new-patients` | Patient list |
| `#/patient/:id` | Health card |
| `#/patient/:id/edit`, `#/patient/new` | Wizard |
| `#/settings/profile`, `#/settings/clinic` | Settings |
| `#/booking-link`, `#/notifications` | Clinic tools |
| `#/flowboard`, `#/calendar`, … | Placeholders for modules not built yet |

## State

`store.jsx` keeps one object in React state. Components call `update(draft => { … })`, which clones the state, applies the change and re-renders; `update(fn, true)` keeps a snapshot so the toast can offer Undo. Swapping this store for API calls (e.g. a Laravel backend) is the next step toward a real product.

## Limits

No backend, real users or persistence: data resets on reload.

## Backend (Laravel API)

The `api/` folder holds the Laravel 13 / PHP 8.4 REST API for this app: MySQL schema, Sanctum token login, clinic-separated data, endpoints for every screen, a fictional seed clinic and feature tests. See [`api/README.md`](api/README.md) for setup and the endpoint list. The React app isn't connected to it yet.
