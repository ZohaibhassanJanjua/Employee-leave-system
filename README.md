# Employee Leave Management System

Full-stack app: **Node.js + Express + SQLite** backend, **React** frontend (loaded via CDN — no build tools needed, avoids Vite/Webpack setup issues).

> **Note:** This uses Node's **built-in `node:sqlite` module** (available in Node.js 22.5+) instead of `better-sqlite3`. This avoids native compilation (`node-gyp`) entirely, which is a common source of install failures on Windows (missing C++ build tools, Python, etc). Requires **Node.js 22.5 or newer** — check with `node -v`. You may see a one-line `ExperimentalWarning: SQLite is an experimental feature` in the console; this is expected and harmless.

## Features
- JWT authentication (register/login) with bcrypt password hashing
- Role-based access control: **Admin** and **Employee**
- Employees: apply for leave, view own requests, cancel pending requests, see leave balance
- Admins: view all requests, approve/reject, view employee list
- Normalized SQLite schema (`users`, `leaves`)

## Folder Structure
```
leave-management/
├── backend/
│   ├── server.js
│   ├── db.js                (schema + auto-seed)
│   ├── middleware/auth.js
│   ├── routes/auth.js
│   ├── routes/leaves.js
│   ├── routes/employees.js
│   ├── package.json
│   └── .env
└── frontend/
    ├── index.html
    ├── app.js                (React, JSX compiled in-browser via Babel)
    └── style.css
```

## How to Run

1. Open a terminal in `backend/`:
   ```bash
   cd backend
   npm install
   npm start
   ```
2. The server starts on **http://localhost:5000** and also serves the frontend automatically.
3. Open **http://localhost:5000** in your browser.

The SQLite database file (`leave_management.db`) is created automatically on first run, with two seeded accounts:

| Role     | Email                | Password      |
|----------|-----------------------|---------------|
| Admin    | admin@chrono.com       | admin123      |
| Employee | employee@chrono.com    | employee123   |

You can also register new employee accounts from the login screen.

## API Endpoints
| Method | Endpoint                  | Access      | Description                |
|--------|----------------------------|-------------|-----------------------------|
| POST   | /api/auth/register          | Public      | Register new employee       |
| POST   | /api/auth/login              | Public      | Login, returns JWT          |
| GET    | /api/auth/me                 | Auth        | Current user profile        |
| GET    | /api/leaves                  | Auth        | List leaves (own/all)       |
| POST   | /api/leaves                  | Auth        | Apply for leave             |
| PUT    | /api/leaves/:id/status        | Admin       | Approve/reject request      |
| DELETE | /api/leaves/:id               | Auth        | Cancel own pending request  |
| GET    | /api/employees                | Admin       | List all employees          |
| DELETE | /api/employees/:id             | Admin       | Remove an employee           |

## Notes
- If port 5000 is busy, change `PORT` in `backend/.env`.
- Frontend uses React 18 + Babel Standalone via CDN — internet connection needed the first time the page loads (or download the CDN scripts locally if you need fully offline use).
