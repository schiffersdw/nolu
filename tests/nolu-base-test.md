# Nolu Vet workspace: base test

A repeatable browser check of login, spelling and component consistency. To run it, open the app and ask Claude: "Run the Nolu base test".

- **App:** Nolu Vet workspace, `http://localhost:5174/` (a demo, not Sova)
- **Sample login:** `admin` / `admin123` (fictional data, local only)
- **Baseline run:** 2026-12-22, window 898 px wide

## Rules for each run

1. Test in the browser only. Don't change code unless asked.
2. Don't save forms, record payments, archive or delete. Data is in memory, so a reload resets it and signs you out.
3. Open dialogs with a real click before testing Escape or scrolling. Opening them by script gave false failures in the baseline run.
4. Report each check as Pass, Fail or Not tested, then compare with the baseline: fixed, still failing, new.
5. Sample dates move with the calendar, so don't compare exact dates.

## A. Login

| ID | Steps | Expected | Baseline |
|---|---|---|---|
| A1 | Submit the empty form | "Enter your username" and "Enter your password" | Pass |
| A2 | `admin` with a wrong password | "That username and password don't match. Check both and try again." | Pass |
| A3 | Sample login, press Enter | Home opens | Pass |
| A4 | Sample login, click Sign in | Home opens | Pass |
| A5 | Click "Forgot password?" | Message to ask the clinic admin | Pass |
| A6 | Reload while signed in | Returns to Sign in (accepted for the prototype) | Pass |
| A7 | Account menu > Sign out | Returns to Sign in | Not tested |
| A8 | "Show password" and "Fill in the sample login" | Both work | Not tested |

## B. Pages to visit

On each page: it loads, there are no misspellings, and the console shows no errors.

- **Main:** `#/`, `#/patients`, `#/new-patients`, `#/booking-link`, `#/notifications`
- **Patient:** `#/patient/3`, `#/patient/5` (all 5 tabs), `#/patient/3/edit` (both steps), `#/patient/new`
- **Settings:** `#/settings/clinic` (5 tabs), `#/settings/profile` (4 tabs)
- **Placeholders:** `#/flowboard`, `#/calendar`, `#/whiteboard`, `#/inventory`, `#/counter`, `#/reports`, `#/chat`
- **Settings placeholders:** `#/settings/` + `scheduling`, `onboarding`, `team`, `fiscal`, `subscription`, `import`, `integrations`, `assist`, `merge`, `products`, `suppliers`

Also open these without saving: Assist, Dictation, Notifications, Search, Payments, Account, side menu, Add appointment, Add task, Edit columns, Filters, row actions, Alert, Add weight, Add payment, Issue credit note.

**Baseline:** all pages loaded, no real misspellings, no console errors found.

## C. Behavior

| ID | Check | Expected | Baseline |
|---|---|---|---|
| C1 | Top menu at about 900 px wide | Labels don't overlap or get cut off | Fail: needs about 583 px, has 454 |
| C2 | New patients: charts against results | Charts count only the listed patients | Fail: 12 in charts, 2 listed |
| C3 | Patients: Breeds chart total | Matches the patient total, or has "Other" | Fail: 6 of 12 |
| C4 | Home > draft record > Open record | Opens the record | Fail: moves it to "Opened", stays on Home |
| C5 | Add task, press Escape | Form closes | Fail |
| C6 | Add task open, then open Assist | Form doesn't cover the panel | Fail |
| C7 | Add appointment open, change the page address | Dialog closes | Fail |
| C8 | Add appointment: scroll, then Escape | Scrolls and closes | Pass |

C4 changes a record in memory. Reload afterward.

## D. Wording

All failed in the baseline run.

| ID | Expected |
|---|---|
| D1 | "Date of birth" everywhere, not "Birthdate" |
| D2 | "Change client", not "Change owner" |
| D3 | One repeat style: "Every week" or "Weekly" |
| D4 | "Male, Neutered" style in charts, not "M/N" or "F/S" |
| D5 | One name: "Clinic settings" or "Clinic profile" |
| D6 | Empty messages share capitals and punctuation ("no weight yet" / "No notes yet.") |
| D7 | With no weights, the hint doesn't say "Add a second weight" |
| D8 | No build notes on screen: "Not captured yet", "Send captures of it", "this replica" |
| D9 | Same date format in text (`12-22-2026`) and date fields (`12/22/2026`) |
| D10 | Weight can be entered in lb as well as kg (product decision pending) |

## E. Layout

All failed in the baseline run.

| ID | Expected | Baseline |
|---|---|---|
| E1 | Page titles are one size and are real headings | 16, 19 and 20 px; "My profile" is grey and not a heading |
| E2 | "(optional)" stays on the label's line | Drops to its own line on most fields |
| E3 | Fields in a row have the same height | Staff 54 px, others 42 px |
| E4 | Logo upload matches the app's buttons | Browser default button |
| E5 | Patient IDs stay on one line | "#NL-12" wraps at 898 px |
| E6 | Button text contrast is at least 4.5:1 | About 3.9:1, white on `#E0532F` |

The D and E expectations are Claude's suggestions from the baseline run. Edit any you decide against.

## Run log

| Date | Window | Result |
|---|---|---|
| 2026-12-22 | 898 px | Baseline. Login passed, 7 behavior fails, 10 wording fails, 6 layout fails |
