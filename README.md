# UTG Bus Queue

This repository contains both applications:

- `Queue-Management/` — Laravel API and backend.
- `frontend/` — React and Vite student/operator portal.

## Run the frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in `frontend/.env` to the backend API URL. For local development,
the default is `http://localhost:8000/api`. Start and configure the Laravel backend
using the instructions in `Queue-Management/README.md`.

The browser's geolocation API requires a secure context: use `localhost` for local
development and HTTPS when testing from a deployed site or phone.

## Deploy the frontend to Cloudflare Pages

The React app is a static Vite site. In Cloudflare Pages, connect this repository
and use:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Production environment variable:** `VITE_API_URL=https://<your-api-domain>/api`

Set `VITE_API_URL` in the Pages project before the production build. It is embedded
in the frontend bundle, so deploy again after changing it. The `public/_redirects`
file keeps React routes such as `/student/help` working on direct visits and refresh.

## Laravel API deployment requirements

The API in `Queue-Management/` must be deployed separately to a university server
that supports PHP 8.3 or newer, Composer, the PDO driver for your production
database, HTTPS, persistent database storage, persistent private file storage,
and cron/scheduled tasks.

Configure the server environment (never commit these values):

- `APP_ENV=production`, `APP_DEBUG=false`, and `APP_URL=https://<your-api-domain>`
- Generate `APP_KEY` once on the server and keep the same key across deployments.
- Configure `DB_CONNECTION` and the database credentials for a persistent MySQL or
  PostgreSQL database. Do not use the development SQLite database for production.
- `FRONTEND_URL=https://<your-cloudflare-pages-domain>` must exactly match the
  frontend origin (no trailing slash); it controls API CORS.
- Keep `storage/app` on persistent, private server storage: priority-request
  supporting documents are stored there and must not be publicly exposed.

Deploy with Composer's production dependencies, run `php artisan migrate --force`,
and make `storage/` and `bootstrap/cache/` writable by the PHP process. Do not run
the demo `DatabaseSeeder` on a production database; it creates demo accounts.
Create the initial admin account through a secure, server-side process.

Laravel's scheduled jobs are required for booking confirmation, expiration, and
location cleanup. Add this cron entry on the server, replacing the path with the
actual application directory:

```cron
* * * * * cd /path/to/Queue-Management && php artisan schedule:run >> /dev/null 2>&1
```

After deployment, verify `https://<your-api-domain>/up` returns `{"status":"up"}`,
then test login and the main student/operator/admin workflows using test accounts
before inviting students.
