# Database schema

This folder contains a SQL schema for initializing the PostgreSQL database used by the backend.

Files
- `schema.sql` — CREATE TABLE statements for `users`, `categories`, `products`, and `bulkuploadjobs`.

Apply the schema

1. Ensure PostgreSQL is running and a database exists (for example `productmanagement`).
2. Run:

```bash
psql -U <dbuser> -d <dbname> -f backend/db/schema.sql
```

Replace `<dbuser>` and `<dbname>` with your environment values. You can also load the file from a GUI tool (pgAdmin).

Notes
- The backend uses Sequelize; you can either run migrations or use this SQL to create tables directly.
- The `unique_id` and `job_id` fields are expected to be populated by the application code (UUID-based values).