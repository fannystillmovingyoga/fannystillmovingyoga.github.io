# Still Moving Yoga website

Static website (plain HTML/CSS/JS, no build step) hosted on GitHub Pages.
Python is only used to sync the class schedule from bsport, and the environment is managed with [pixi](https://pixi.sh).

## Local development

```bash
pixi install            # once: creates the Python environment
pixi run serve          # preview at http://localhost:8000
```

Edit the HTML/CSS directly and refresh the browser. Pushing to `main` publishes the site.

## Structure

| Path | What |
|------|------|
| `index.html` | Home |
| `classes.html` | Group classes: schedule, styles, studio links |
| `mysore-living-room.html` | Mysore Living Room: info, booking form |
| `kids-yoga.html` | Peuter- & Kleuteryoga (Dutch): lessons, prices, form |
| `private-events.html` | Private, corporate & events: request form |
| `retreats.html` | Retreats: group photo, text, guest quotes, waiting list and retreat website buttons (same text as the Retreats section on `index.html`) |
| `about.html` | About Fanny |
| `workshop-scott-johnson.html` | Workshop with Scott Johnson, 27–30 May 2027: program, price with early-bird counter, FAQ; "Book your mat" opens an email to Fanny |
| `css/style.css` | All styling (shared by every page) |
| `js/site.js` | Menu, schedule and forms (shared by every page) |
| `data/` | `schedule.json` (built automatically) and `mysore.json` |
| `scripts/`, `.github/` | Half-hourly bsport schedule update on GitHub Actions |
| `img/` | Photos and illustrations |

The header, menu and footer are repeated in each page. When you change one, change it in all eight pages.

## Content that needs manual updates

- **Workshop early-bird counter** (`workshop-scott-johnson.html`): after each paid early-bird
  booking, change the number in `var EARLY_BIRD_SOLD = 4;` near the bottom of the page (0 to 6). The text and mats
  update themselves, and the early bird closes automatically after 31 January 2027 or at 6.

- **Mysore Living Room dates**, in two places that must match:
  - `data/mysore.json` (shown in "Next up" and the schedule). Add `"full": true` for a
    full session, or a `"note"` such as `"3 spots left"`, shown before "Book".
  - `mysore-living-room.html`, the "Which Saturday?" list in the booking form
- **Studio classes that bsport does not sync** (for now Yogapoint): add them to
  `data/manual-classes.json` (`start`, `title`, `style` for the colour and filter,
  `studio`, optional `room`, and optional `url` for the Book button when the studio is not one of the regular ones). The sync (every 30 minutes) merges them into `data/schedule.json`;
  add them there too so they show up right away.
- **Kids yoga dates**, in three places that must match:
  - `data/kids.json` (shown in "Next up" and the class schedule, under the Kids filter)
  - `kids-yoga.html`, the "Komende lessen" rows and the matching options in the form
    ("Waarvoor wil je je aanmelden?").

## Forms

Forms are sent through [Web3Forms](https://web3forms.com) (free plan: 250 submissions/month),
one access key per page in the hidden `access_key` field of `mysore-living-room.html`,
`private-events.html` and `kids-yoga.html`. Submissions are emailed to Fanny's Gmail.
Web3Forms access keys are meant to be public, so committing them is fine.

## Analytics (Google Analytics 4)

GA (`G-E5F032SEFM`) loads only after a visitor accepts cookies (`js/site.js`).
`js/site.js` also sends these booking events (only for visitors who accepted):

| Event | When |
|-------|------|
| `booking_mysore` | Mysore Living Room form sent successfully |
| `booking_kids` | Peuter- & Kleuteryoga form sent successfully |
| `booking_private` | Private & Events form sent successfully |
| `booking_studio` | Click on a studio "Book" link (param `studio`) |
| `retreat_click` | Click on the link to the retreat website |

A new form needs `data-track="booking_..."` on its `<form>`. Mark the events as key events in GA
(Admin → Data display → Events). Use UTM-tagged links when sharing the site
(e.g. `?utm_source=instagram&utm_medium=social&utm_campaign=bio`).

## Studio class schedule (bsport sync)

`scripts/build_schedule.py` reads Fanny's private bsport "Sync calendar" links and writes
`data/schedule.json` (next 60 days, group classes only). `.github/workflows/schedule.yml`
runs it every 30 minutes and commits the file only when the classes change.

Setup: add the repository secret **`BSPORT_ICS_URLS`** (Settings → Secrets and variables → Actions)
with the bsport links, one per line (one per studio). **Never commit these links.**

To run it locally:

```bash
BSPORT_ICS_URLS="https://..." pixi run build-schedule
```

Until `data/schedule.json` exists, the site shows example dates with an "Example dates" note.

## Publishing (GitHub Pages)

Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
The pages' social-media tags point to `https://stillmovingwithfanny.com`; to use that domain,
set it under Settings → Pages → Custom domain and point the domain's DNS at GitHub Pages.
