# Mall Bites Canteen

Canteen ordering app with a live kitchen board, Khata (credit) book and analytics.

| Part        | Built with                                                             |
| ----------- | ---------------------------------------------------------------------- |
| `frontend/` | React + Vite, Redux Toolkit (RTK Query), React Router, installable PWA |
| `backend/`  | Python FastAPI, SQLAlchemy, Swagger docs                               |
| Database    | PostgreSQL                                                             |

## 1. Backend

Needs Python 3.12+ and PostgreSQL 13+ running. In PowerShell:

```powershell
cd backend
python -m venv .venv                                  # skip if .venv already exists
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env                                # skip if .env already exists
```

Open `backend/.env` and set `DB_PASSWORD` to your PostgreSQL password, then:

```powershell
.venv\Scripts\python -m scripts.init_db               # creates database, tables and seed data
.venv\Scripts\python -m uvicorn app.main:app --reload
```

- Swagger docs: http://localhost:8000/docs (log in, copy `access_token`, click **Authorize**)
- `python -m scripts.init_db --reset` **deletes all canteen data** and seeds again

## 2. Frontend

Needs Node.js 22+. In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The PWA (install button, offline menu) works in the production build:
`npm run build`, then `npm run preview -- --port 5173`.

## Demo logins

The passwords come from `SEED_ADMIN_PASSWORD` and `SEED_KHATA_PASSWORD` in `backend/.env`.

| Who             | Where                     | Details                                                       |
| --------------- | ------------------------- | ------------------------------------------------------------- |
| Admin           | `/admin/login`            | `admin@mallbites.com` / `Admin@123`                           |
| Company (Khata) | `/login`                  | Company `TechCorp`, access name `TC-204`, password `Chai@123` |
| Single user     | `/login`, Single User tab | Any 10-digit mobile number; the OTP is shown on screen        |

## Tests

```powershell
cd backend
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest
```

Tests use their own `<DB_NAME>_test` database, never your real one.

## Structure

```
backend/
  app/core/        settings, database, login security
  app/models/      one file per table group
  app/schemas/     request and response shapes
  app/routers/     API endpoints
  app/services/    business rules: orders, Khata, analytics, PDF, OTP
  scripts/         init_db (create + seed), menu and demo data
frontend/src/
  app/             Redux store and API base
  features/        one Redux folder per feature
  components/      common, customer, admin, charts (each .jsx has its own .css)
  layouts/ pages/ hooks/ utils/ styles/
```

## Before going live

- Set `OTP_DEV_MODE=false` and connect an SMS provider in `app/services/otp_service.py`.
  In development mode anyone can log in with any mobile number.
- Use new, strong passwords and a new `SECRET_KEY`, and serve both parts over HTTPS.
- Set `CORS_ORIGINS` (backend) and `VITE_API_URL` (frontend) to your real addresses.

cd backend
.venv\Scripts\python -m scripts.init_db
.venv\Scripts\python -m uvicorn app.main:app --reload
