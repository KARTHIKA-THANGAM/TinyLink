# Bitly-style URL shortener (Auth version)

This contains:
- backend/ : Express API + JWT auth + redirect + click tracking
- frontend/: Vite + React UI with login/register and per-user links
- db/: SQL migration to create tables

## VS Code — Step by step (Run locally)

Prerequisites:
- Node.js (v18+ recommended)
- npm
- PostgreSQL (local) OR Neon/Postgres connection string
- Optional: VS Code and the 'Code Runner' or built-in terminal

1. Open the project in VS Code
   - `File` → `Open Folder...` → select this project's root folder.

2. Prepare the database
   - Create a database:
     ```
     createdb bitly
     ```
   - Enable `pgcrypto` extension (used for UUID generation):
     ```
     psql -d bitly -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"
     ```
   - Run the migration:
     ```
     psql -d bitly -f db/1_create_tables.sql
     ```

   If using Neon or external Postgres, run the SQL migration using their console and note the DATABASE_URL.

3. Configure environment variables
   - In VS Code create a `.env` file in the `backend` folder with:
     ```
     DATABASE_URL=postgres://postgres:postgres@localhost:5432/bitly
     JWT_SECRET=replace_this_with_a_long_random_secret
     ```
   - (Windows PowerShell: use `$env:VARIABLE = 'value'` or use .env files supported by tools)

4. Install backend dependencies
   - Open a terminal in VS Code (Terminal → New Terminal)
   - Run:
     ```
     cd backend
     npm install
     ```

5. Start the backend
   - In the same terminal:
     ```
     npm run start
     ```
   - You should see `listening on 3001` in the terminal.

6. Install frontend dependencies
   - Open a new terminal tab in VS Code
     ```
     cd frontend
     npm install
     ```

7. Start the frontend
   - In the frontend terminal:
     ```
     npm run dev
     ```
   - Vite will print the local server URL (e.g. http://localhost:5173). Open it in the browser.

8. Use the app
   - Register a user from the frontend UI (or via curl to /api/auth/register).
   - Login and create links. The created links belong to your user and appear under "Your Links".
   - Public links are visible under Recent Public Links.
   - Click a short URL to test redirect (it will go through `/s/:slug`).

## Notes and troubleshooting
- If your Postgres uses a password or different user, update DATABASE_URL accordingly.
- If `psql` is not found on PATH, use your PG admin or Neon console to run migrations.
- For production deploy, set real JWT_SECRET and use Neon or other managed Postgres. Use Render/Vercel as desired.