# BahaReady Rizal

A multi-page working front-end prototype for community flood, road, drainage, rescue, evacuation-center, and emergency-contact updates across Rizal Province.

The project uses only HTML, CSS, and vanilla JavaScript. Leaflet and OpenStreetMap provide the interactive map. No framework, build command, package installation, or API key is required.

## Pages

- `index.html` — live Rizal incident map, area selector, report details, recent reports, and evacuation-center preview
- `areas.html` — status comparison for Antipolo and the 13 municipalities of Rizal
- `reports.html` — searchable and sortable incident workspace with an independently scrollable report list
- `safety.html` — flood-safety guide and area-based emergency directory

## Data included

- 14 Rizal areas: Antipolo plus 13 municipalities
- 56 academic demonstration incident reports
- 28 demonstration evacuation-center records
- Cainta emergency contacts supplied for the project
- National emergency number 911
- Area summaries, monitored locations, notifications, and safety tips

Demo records are not official public advisories. Local hotline placeholders outside Cainta must be replaced with verified LGU directory entries before public deployment.

## Storage behavior

`data/db.json` is the readable project database used when the site runs through a local web server. `assets/js/data/seed-data.js` contains the same dataset as a fallback when the HTML files are opened directly.

New reports are stored in browser `localStorage`, so they remain on the same browser and device. The Reports page can export a JSON snapshot containing the selected area's records and locally submitted reports.

A static browser page cannot directly overwrite `data/db.json`. A real shared deployment would require a backend database and authentication.

## Run the project

### Recommended: VS Code Live Server

1. Open this folder in VS Code.
2. Install or use the Live Server extension.
3. Right-click `index.html`.
4. Select **Open with Live Server**.

### Windows command

Double-click `start-server.bat`, then open:

```text
http://localhost:5500
```

### Manual Python command

```bash
python -m http.server 5500
```

Open `http://localhost:5500` in a browser.

Internet access is required for Leaflet and OpenStreetMap tiles. The included records, filters, forms, local storage, and non-map pages remain part of the local project.

## Project structure

```text
BahaReady-Rizal-Complete/
├── index.html
├── areas.html
├── reports.html
├── safety.html
├── README.md
├── start-server.bat
├── data/
│   └── db.json
└── assets/
    ├── css/
    │   ├── base.css
    │   ├── components.css
    │   ├── pages.css
    │   └── responsive.css
    └── js/
        ├── core/
        │   ├── shell.js
        │   ├── store.js
        │   └── ui.js
        ├── data/
        │   └── seed-data.js
        └── pages/
            ├── map.js
            ├── areas.js
            ├── reports.js
            └── safety.js
```

## Main interactions

- Switch between **All Rizal**, Antipolo, Cainta, Taytay, and every other municipality
- Filter map markers by incident type
- Search reports by title, road, barangay, municipality, or city
- Select map markers and review full report details
- Submit local reports and choose coordinates on the map
- Confirm that an incident is still happening
- Delete reports submitted from the current browser
- Sort reports by newest, oldest, severity, verification, or area
- Scroll long lists inside their own panels
- Export a JSON snapshot
- Use the floating back-to-top control on long pages

## Important deployment note

Before using BahaReady as a public system, add a secure backend, user accounts, moderator verification, rate limits, audit logs, official LGU data feeds, privacy controls, and a verified emergency-contact directory.
