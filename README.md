# Eventra — Event Management & Registration System (Group 8)

Full-stack university project built with **React**, **Node.js + Express**, and **PostgreSQL** using the exact 5-table relational schema (`users`, `categories`, `events`, `registrations`, `notifications`).

---

## Features by Role

- **Admin (`/admin`)**:
  - Approve or reject pending organizer accounts (using `is_active` — zero extra DB columns).
  - Manage all users (search, filter by role, block/deactivate or reactivate accounts).
  - View, monitor, publish, or cancel all events across the platform.
  - Monitor platform-wide KPI stats, category distribution, and recent activity feed.
- **Organizer (`/organizer`)**:
  - Create, edit, publish, cancel, and delete their own events (with capacity, date, time, location, cover image).
  - View registration dashboard with fill-rate and check-in progress charts.
  - Manage attendee lists (`/organizer/events/:id/attendees`), search/filter registrations, check in/undo attendees, and cancel bookings.
- **Attendee (`/attendee`)**:
  - Browse and search published events; filter by category, date, and location.
  - Register for events (transaction-safe capacity enforcement with `FOR UPDATE` row lock).
  - Cancel registrations, view upcoming/previous/cancelled bookings, and check-in status.
- **Authentication (`/auth`)**:
  - Minimalist frosted-glass **Login / Register** card over a full-bleed twilight venue photograph with **one-click toggle**.
  - Hashed passwords (`bcryptjs`), JWT tokens, protected routes, and role-based access control (RBAC).

---

## Quick Setup (Run with `npm install` and `npm run dev`)

### 1. Set Up PostgreSQL Database
Open **pgAdmin** or `psql` and run [`database/schema.sql`](database/schema.sql):
1. First execute `CREATE DATABASE event_management;`.
2. Connect to `event_management` and run the rest of `database/schema.sql`.

### 2. Configure Database Credentials
Edit `backend/.env` and set your PostgreSQL password:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=event_management
DB_USER=postgres
DB_PASSWORD=your_postgres_password
```

### 3. Install & Seed Sample Data
From the **root folder**:
```bash
npm install
npm run seed
```

### 4. Start Both Backend & Frontend Together
```bash
npm run dev
```
- **Frontend (React + Vite):** `http://localhost:5173`
- **Backend (Express REST API):** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`

---

## Demo Accounts (after `npm run seed`)

All demo accounts use password: **`Password@123`**

| Role | Email | Status |
| --- | --- | --- |
| **Admin** | `admin@eventra.edu` | Active |
| **Organizer** | `organizer@eventra.edu` | Active |
| **Organizer** | `pending.org@eventra.edu` | Pending Admin Approval |
| **Attendee** | `attendee@eventra.edu` | Active |

---

## Testing APIs in Postman

1. Import [`postman/Eventra_API.postman_collection.json`](postman/Eventra_API.postman_collection.json) into Postman.
2. Run **1. Auth → Login** — the test script automatically saves the JWT token into `{{token}}`.
3. Every protected endpoint uses Bearer `{{token}}` automatically.

---

## Git Workflow for Group Members

```bash
git checkout -b feature/your-name-task
git add .
git commit -m "Describe your change clearly"
git push origin feature/your-name-task
```
