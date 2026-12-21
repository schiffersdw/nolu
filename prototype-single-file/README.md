# Nolu Vet workspace (clickable replica)

A clickable front-end prototype of a veterinary practice management system, built from screenshots as a capability exercise. The branding (Nolu name, logo, colors) and all clinic, staff, client and patient data are made up.

## Run it

Open `index.html` in any modern browser. Nothing to install, no build step.

## Stack

- Plain HTML, CSS and JavaScript in a single file (no framework, no dependencies)
- Manrope font from Google Fonts (falls back to the system font offline)
- Hash routing (`#home`, `#patients`, `#patient`, `#my-profile`, ...)
- One in-memory state object `S`; every screen is a function that returns HTML; `render()` redraws after each change
- Event delegation: buttons use `data-act`, inputs bound to state with `data-b`
- Inline SVG icons and charts; light and dark mode via CSS `light-dark()`

## Included screens

Home (schedule, latest records, tasks), Add appointment, Patients list with stats/filters/CSV, Patient health card, Add/Edit patient wizard, My profile settings, Clinic profile settings, Booking link, Notifications.

Flowboard, Calendar, Whiteboard, Inventory, Counter sale, Reports, Chat, the SOAP editor and most settings pages are placeholders.

## Limits

Data lives in memory only and resets on reload. No backend, users, authentication or persistence.
