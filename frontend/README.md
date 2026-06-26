# Frontend — Product Management System (Angular)

Overview
- Angular 18 application providing UI for authentication, category & product management, bulk upload, and export.

Quick start

```bash
cd frontend
npm install
npm start
```

Run unit tests
----------------
Run the Angular unit tests via Karma/Jasmine:

```bash
cd frontend
npm test
```

The app defaults to the backend API root `http://localhost:3000/api`. To change that, edit `frontend/src/app/api.service.ts` and update `apiRoot`.

Files of interest
- App component & UI: [frontend/src/app/app.component.ts](frontend/src/app/app.component.ts#L1)
- API layer: [frontend/src/app/api.service.ts](frontend/src/app/api.service.ts#L1)
- App template: [frontend/src/app/app.component.html](frontend/src/app/app.component.html#L1)

Demo checklist for interviewer
- Register a user and login using the app UI.
- Create a category, then create a product assigned to that category.
- Use the bulk upload control to upload a CSV/XLSX file and verify that products are created.
- Export products as CSV or XLSX and open the downloaded file.

Notes
- JWT is stored in `localStorage` and attached to API calls by `ApiService`.
- Export/Import support requires `xlsx` and `file-saver` packages (already included in `package.json`).

If you want a `proxy.conf.json` to route API calls during dev (no CORS changes), tell me and I will add it.
