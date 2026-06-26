# Technical Summary — Product Management System

Purpose
- Brief: Full-stack Product Management application implementing user, category, and product CRUD, bulk CSV/XLSX import, and product export reporting.

High-level architecture
- Frontend: Angular (standalone components), communicates with backend over REST.
- Backend: Node.js + Express, Sequelize ORM (Postgres-compatible), file upload handling for images and bulk CSV/XLSX processing.
- Database: Relational (Postgres recommended). Schema provided at `backend/db/schema.sql`.

Primary responsibilities
- Users: registration, authentication (JWT), profile management.
- Categories: create/update/delete with uniqueness checks and product association guardrails.
- Products: belongs to a category; supports server-side pagination, sorting, searching, and CRUD operations.
- Bulk Upload: CSV/XLSX processing that creates categories/products in a transactional fashion.
- Reports: export products as CSV or XLSX without timing out.

Tech stack & versions (core)
- Node.js (>=16), Express
- PostgreSQL (recommended)
- Sequelize ORM
- Angular 18, RxJS
- Libraries: multer (uploads), exceljs/csv-parser (bulk import/export), bcryptjs, jsonwebtoken

Quick links in repository
- Backend schema: [backend/db/schema.sql](backend/db/schema.sql#L1)
- Backend code entry: [backend/src/app.js](backend/src/app.js#L1)
- Auth routes: [backend/src/routes/auth.routes.js](backend/src/routes/auth.routes.js#L1)
- Product routes: [backend/src/routes/product.routes.js](backend/src/routes/product.routes.js#L1)
- Frontend entry: [frontend/src/main.ts](frontend/src/main.ts#L1)
- Frontend app: [frontend/src/app/app.component.ts](frontend/src/app/app.component.ts#L1)
- API service: [frontend/src/app/api.service.ts](frontend/src/app/api.service.ts#L1)
- Postman collection: [postman/ProductManagementAPI.postmancollection.json](postman/ProductManagementAPI.postmancollection.json#L1)

How to run locally (quick steps)
1. Backend
   - Create a Postgres database (example name: `productmanagement`).
   - Copy `.env.example` to `.env` in `backend/` and set DB credentials and `JWTSECRET`.
   - Install and run:

   ```bash
   cd backend
   npm install
   # apply schema (alternative to sequelize migrations):
   psql -U <dbuser> -d <dbname> -f backend/db/schema.sql
   npm run dev
   ```

2. Frontend

   ```bash
   cd frontend
   npm install
   npm start
   ```

Testing & API review
- Use the provided Postman collection at `postman/ProductManagementAPI.postmancollection.json` to exercise all endpoints.

Notes for interview/demo
- The backend exposes JWT-protected routes; register/login to obtain token and use `/api/auth/profile` to validate.
- Bulk import is implemented as an upload endpoint that parses CSV/XLSX and creates categories/products within a DB transaction.
- The frontend demonstrates key flows: auth, category/product CRUD, bulk upload, server-side product listing with pagination/sort/search, and export.

If you want, I can prepare a short demo script showing the exact sequence of API calls to demonstrate feature coverage during an interview.