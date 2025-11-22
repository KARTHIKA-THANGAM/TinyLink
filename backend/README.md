# Backend (Express) with Auth for Bitly-style app

## Setup
1. Create a Postgres database (local or Neon). Example local:
   - createdb bitly
   - psql -d bitly -f ../db/1_create_tables.sql
   - NOTE: gen_random_uuid() requires the 'pgcrypto' extension on Postgres. You can enable with:
     psql -d bitly -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"

2. Set environment variables:
   - DATABASE_URL (Postgres connection string)
   - JWT_SECRET (a strong secret for signing tokens)

Example:
```
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/bitly
export JWT_SECRET="a_very_long_secret_here"
```

3. Install dependencies and run:
   ```
   cd backend
   npm install
   npm run start
   ```

API endpoints:
- POST /api/auth/register { email, password }
- POST /api/auth/login { email, password }
- POST /api/links (auth) { target, slug?, title?, is_public? }
- GET  /api/links (auth) -> returns user's links
- GET  /api/public-links -> public links (no auth)
- GET  /api/links/:slug -> public info
- GET  /s/:slug  -> redirect (public)
- GET  /api/links/id/:id/clicks (auth owner)
- DELETE /api/links/:id (auth owner)