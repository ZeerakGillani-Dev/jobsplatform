# The Software House — HR Application Platform

A full-stack job application management platform for HR teams that apply on behalf of candidate profiles.

## Tech Stack

- **Backend**: Node.js + Express + TypeScript + TypeORM
- **Frontend**: React + TypeScript + Tailwind CSS + Vite
- **Database**: MySQL
- **Real-time**: Socket.io (for chat)
- **Auth**: JWT (7-day tokens)

## Prerequisites

- Node.js 18+
- MySQL 8+

## Setup

### 1. Database

Create the MySQL database:

```sql
CREATE DATABASE tsh_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # or edit the existing .env
# Update DB_HOST, DB_USER, DB_PASSWORD, DB_NAME in .env
npm install
npm run dev
```

The backend runs on `http://localhost:3001`. On first launch it:
- Auto-creates all tables (TypeORM synchronize)
- Seeds a default admin user: `admin@thesoftwarehouse.com` / `admin123`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies API calls to the backend.

## Default Login

| Role   | Email                          | Password |
|--------|--------------------------------|----------|
| Admin  | admin@thesoftwarehouse.com     | admin123 |

Create additional users (Admin or Applier) via Admin → Manage Users.

## Features

### Core Application Flow
1. Applier enters a job URL → instant duplicate check
2. Select candidate profile → verify no duplicate combo
3. Fill job details (company, role, type, setup)
4. Timer starts → candidate info displayed as copyable fields
5. Applier fills external job form using copy-paste
6. Mark complete → timer stops → application logged
7. Bulk profile suggestions based on matching tags

### Candidate Profiles
- Full personal info, nested skills with subsections, work experience
- Tags for matching (Data Engineering, Full Stack, etc.)
- CV/PDF upload
- Completeness percentage indicator
- Approval workflow (applier creates → admin approves)

### Kanban Board
- Visual columns: Applied → Interview rounds → Landed/Failed
- Click to update status, add notes
- 3-day stale application warnings
- Filter by profile or job type

### Matching Jobs
- Cross-profile job discovery
- Shows jobs where matching profiles haven't been applied yet

### Dashboards
- **Applier**: personal stats, time filters, charts
- **Admin**: global analytics, per-applier performance, pending items

### Communication
- 1-on-1 and group chat (admin creates groups)
- Feature requests with status tracking
- Support tickets with priority and comments

### Activity Log
- Full audit trail of every action
- Filterable and paginated

## Project Structure

```
tsh-platform/
├── backend/
│   └── src/
│       ├── entities/          # TypeORM entities (DB models)
│       ├── routes/            # Express API routes
│       ├── middleware/        # Auth middleware
│       ├── services/          # Business logic helpers
│       ├── uploads/           # CV file storage
│       ├── database.ts        # DB connection config
│       └── index.ts           # Server entry point
├── frontend/
│   └── src/
│       ├── components/        # Layout, shared components
│       ├── contexts/          # Auth, Toast providers
│       ├── pages/             # All page components
│       ├── api.ts             # Axios client
│       └── App.tsx            # Router config
```

## API Endpoints

### Auth
- `POST /api/auth/login` — Login
- `POST /api/auth/register` — Create user (admin)
- `GET /api/auth/me` — Current user
- `GET /api/auth/users` — List users (admin)

### Tags
- `GET /api/tags` — List tags
- `POST /api/tags` — Create tag (admin)
- `DELETE /api/tags/:id` — Delete tag (admin)

### Profiles
- `GET /api/profiles` — List (filterable by status, tag)
- `GET /api/profiles/:id` — Detail
- `POST /api/profiles` — Create
- `PUT /api/profiles/:id` — Update
- `POST /api/profiles/:id/upload-cv` — Upload CV
- `POST /api/profiles/:id/approve` — Approve (admin)
- `POST /api/profiles/:id/reject` — Reject (admin)

### Applications
- `POST /api/applications/check-url` — Duplicate check
- `POST /api/applications/start` — Start (timer begins)
- `POST /api/applications/:id/complete` — Complete (timer stops)
- `GET /api/applications` — List
- `GET /api/applications/:id` — Detail with candidate info
- `PATCH /api/applications/:id/status` — Update status
- `POST /api/applications/:id/notes` — Add note
- `GET /api/applications/:id/suggestions` — Matching profiles
- `GET /api/applications/matching-jobs/list` — Cross-profile jobs
- `GET /api/applications/stale/list` — Stale applications

### Dashboard
- `GET /api/dashboard/applier` — Personal analytics
- `GET /api/dashboard/admin` — Global analytics

### Chat
- `GET /api/chat/conversations` — List conversations
- `POST /api/chat/conversations` — Create (1-on-1 or group)
- `GET /api/chat/conversations/:id/messages` — Get messages
- `POST /api/chat/conversations/:id/messages` — Send message

### Support
- `GET/POST /api/support/feature-requests` — Feature requests
- `GET/POST /api/support/tickets` — Support tickets

### Activity
- `GET /api/activity-logs` — Audit trail
