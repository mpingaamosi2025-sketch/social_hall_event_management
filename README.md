# SHEMS administration dashboard

This repository contains the UI-01 administration dashboard prototype for the
Social Hall Event Management System. It is a standalone HTML, CSS, and vanilla
JavaScript frontend. All records and interactions are local demo data; there
are no backend, authentication, payment, or database integrations.

## Run locally

From the project root, start a static web server:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000/frontend/admin/dashboard.html` in a browser.
Alternatively, open the project in an editor with a static Live Server preview.
No package installation or build step is required.

UI-02 is available at
`http://localhost:8000/frontend/admin/halls.html`.

## Prototype notes

- Dashboard filters and search use illustrative in-memory sample records.
- Approving or rejecting a request only updates the current browser session.
- Hall availability uses event times and each hall's preparation interval. The
  overview shows a 10:30 status snapshot for the selected date.
- Non-dashboard navigation items intentionally open clearly marked placeholder
  pages; they do not represent implemented modules.
- Revenue values are illustrative TZS data and are drawn with an inline SVG
  chart, so no charting dependency is required.
