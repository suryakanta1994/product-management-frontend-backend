# Backend — Product Management System

Overview
This Node.js + Express backend provides REST endpoints for authentication, user management, categories, products, bulk uploads, and reports.

Run locally
1. Copy environment example and set values:

```bash
cd backend
cp .env.example .env
# edit .env to set DB credentials, JWT secret, UPLOADPATH, EXPORTPATH
```

2. Install dependencies and start in dev mode:

```bash
npm install
npm run dev
```

3. Database
- Recommended: PostgreSQL.
- Quick create using provided schema:

```bash
psql -U <dbuser> -d <dbname> -f backend/db/schema.sql
```

- The project also uses Sequelize; you may alternatively generate migrations from models.

Environment variables (minimum)
- `PORT` (default 3000)
- `DBHOST`, `DBPORT`, `DBNAME`, `DBUSER`, `DBPASSWORD`
- `JWTSECRET` — used to sign access tokens
- `UPLOADPATH`, `EXPORTPATH` — local folders for uploads and exports

Key endpoints
- `POST /api/auth/register` — register a user
- `POST /api/auth/login` — login to obtain JWT
- `GET /api/auth/profile` — current user profile (requires auth)
- `GET/POST/PUT/DELETE /api/categories` — category CRUD
- `GET/POST/PUT/DELETE /api/products` — product CRUD, supports `page`, `pageSize`, `sort`, `search`, `categoryName` query params
- `POST /api/upload` — bulk CSV/XLSX upload (file form field `file`)
- `GET /api/reports?format=csv|xlsx` — export products

Files of interest
- App entry: [backend/src/app.js](backend/src/app.js#L1)
- Routes: [backend/src/routes](backend/src/routes)
- Controllers: [backend/src/controllers](backend/src/controllers)
- Models: [backend/src/models](backend/src/models)
- Upload handling: [backend/src/middlewares/upload.middleware.js](backend/src/middlewares/upload.middleware.js#L1)

Notes
- JWT middleware is in `backend/src/middlewares/auth.middleware.js`.
- Bulk uploads are processed in `upload.controller.js` and are transactional to avoid partial writes.

Troubleshooting
- If CORS or network issues occur, ensure frontend `apiRoot` matches `PORT` and that the server is reachable.
- For large uploads, check `UPLOADPATH` free space and Node/NGINX proxy timeouts.

Contact
For a walkthrough or demo script, ask me and I'll provide a sequence of API calls you can run during an interview.

Running tests
----------------
This project includes Jest-based tests for basic route verification. To run tests:

```bash
cd backend
npm install
npm test
```

The tests use `supertest` to exercise express routes. Ensure any required environment variables are set if your tests rely on DB connections.

Docker-based Postgres (recommended for local development)
-------------------------------------------------------
You can start a local Postgres instance with Docker Compose. The compose file mounts `backend/db/schema.sql` into the container so the schema is applied on first startup.

From the `backend` folder run:

```powershell
# start the DB and wait until ready
.\start-db.ps1
```

This script:
- starts the `postgres:15` container (exposes port `5432`)
- waits until Postgres accepts connections

If you prefer the manual route:

```bash
cd backend
docker-compose up -d
# the schema from backend/db/schema.sql is applied automatically on first initialization
```

Environment
- The compose file uses defaults: `POSTGRES_USER=postgres`, `POSTGRES_PASSWORD=postgres`, `POSTGRES_DB=productmanagement`.
- To use different values, edit `backend/docker-compose.yml` or set environment variables prior to running Docker Compose.