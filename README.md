# Shift Assignment Management System

A full-stack shift scheduling application. Managers create and manage shifts, assign them to staff, and review coverage. Staff register, sign in, and view their own assigned shifts. Users, shifts, and assignments are stored in MongoDB.

The backend rejects an assignment if that staff member already has a shift that overlaps in time. It also checks shift edits that would create an overlap. Transactions and a per-staff schedule revision protect this rule when concurrent assignment requests are made.

![Shift flow and collection diagram](docs/shift_flow_collection_diagram.svg)

## 1. Project structure

```text
backend/
  src/
    middleware/    JWT authentication and role checks
    models/        User, Shift, and Assignment MongoDB models
    routes/        Authentication, shifts, assignments, and staff APIs
    services/      Scheduling transactions and manager bootstrap
  test/            Model and overlap-rule tests
frontend/
  index.html       Sign-in page
  register.html    Staff registration page
  dashboard.html   Role-based dashboard
  auth.js          Login and registration requests
  dashboard.js     Manager and staff workflows
  styles.css       Frontend styling
docs/
  shift_flow_collection_diagram.svg
.env.example       Configuration template
index.js           Server entry point
```

## 2. Roles and what they can do

| Role | Permissions |
| --- | --- |
| `STAFF` | Register, log in, and view only their assigned shifts |
| `MANAGER` | Log in, create/edit/delete shifts, list staff, view all assignments, assign/reassign staff, and remove assignments |

Public registration always creates a `STAFF` account. Manager accounts are created from environment variables at server startup; there is no public manager registration page. Backend APIs enforce the same roles as the frontend views.

## 3. Requirements

- Node.js 20.19 or newer
- npm
- MongoDB running as a replica set, or a MongoDB Atlas cluster

**Replica set is required:** assignment and shift updates use MongoDB transactions to enforce the overlap rule safely. A standalone local MongoDB server will not support these transactions.

### Local MongoDB option

1. Install MongoDB Community Server and MongoDB Shell (`mongosh`).
2. Create a data directory, for example:

   ```powershell
   New-Item -ItemType Directory -Force C:\data\shift-assignment
   ```

3. Start MongoDB with replica set `rs0` and leave this terminal running:

   ```powershell
   mongod --replSet rs0 --dbpath C:\data\shift-assignment
   ```

4. In a second terminal, initialize the replica set once:

   ```powershell
   mongosh --eval "rs.initiate()"
   ```

If you use MongoDB Atlas instead, use its replica-set connection string for `MONGODB_URI`.

## 4. Configure the application

1. In the repository root, open `.env.example` and copy its variables into `.env`. Keep any existing values you need; `.env` is ignored by Git.
2. Set these values:

   | Variable | Required value |
   | --- | --- |
   | `PORT` | Server port; defaults to `5000` |
   | `NODE_ENV` | Use `development` locally and `production` when deployed |
   | `MONGODB_URI` | Local replica-set or Atlas connection string |
   | `JWT_SECRET` | Random secret of at least 32 characters |
   | `MANAGER_NAME` | Name for the initial manager account |
   | `MANAGER_EMAIL` | Email for the initial manager account |
   | `MANAGER_PASSWORD` | Strong password, 12–128 characters |

   Generate a JWT secret locally with:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Put the generated value in `.env`. Do not commit `.env` or share its secrets.

3. The manager account is created on startup if `MANAGER_EMAIL` does not already belong to a manager. Set all three `MANAGER_*` values together. If they are unset, the server starts without bootstrapping a manager account.

## 5. Install, test, and start

Run these commands from the repository root. In Windows PowerShell, use the `.cmd` form because script execution policy may block `npm.ps1`.

```powershell
npm.cmd install
npm.cmd test
npm.cmd start
```

Open **http://localhost:5000** (or the port you set in `.env`).

## 6. Use the application

### Manager workflow

1. Sign in with `MANAGER_EMAIL` and `MANAGER_PASSWORD` from `.env`.
2. Create a shift by entering its title, department, start time, and end time.
3. Select a shift and a staff member, then choose **Assign shift**.
4. Review all shifts and assignments in the manager dashboard.
5. Edit or delete a shift, or remove an assignment to make that shift open again.
6. If the assignment or a shift edit overlaps another shift for the same staff member, the API rejects it with **409 Conflict** and the dashboard displays the error.

### Staff workflow

1. Open **Create a staff account** from the sign-in page and register.
2. Sign in with the staff email and password.
3. The staff dashboard displays shifts assigned to that account. Staff cannot view other staff schedules or manage shifts.

Changes are read from and written to MongoDB; they are not stored in browser memory or `localStorage`. Authentication uses an HTTP-only JWT cookie. Passwords are hashed with bcrypt.

## 7. API reference

The frontend and API are served from the same origin. The browser sends the HTTP-only JWT cookie automatically.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server/database health |
| `POST` | `/api/auth/register` | Public | Register a staff account |
| `POST` | `/api/auth/login` | Public | Sign in and set the JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Authenticated | Get the current account and role |
| `GET` | `/api/shifts` | Manager | List shifts and assigned staff |
| `POST` | `/api/shifts` | Manager | Create a shift |
| `PATCH` | `/api/shifts/:shiftId` | Manager | Edit a shift; rejects edits that cause overlap |
| `DELETE` | `/api/shifts/:shiftId` | Manager | Delete a shift and its assignment |
| `GET` | `/api/staff` | Manager | List active staff |
| `GET` | `/api/assignments` | Manager | View all assignments |
| `POST` | `/api/assignments` | Manager | Assign or reassign a shift |
| `DELETE` | `/api/assignments/:assignmentId` | Manager | Remove an assignment |
| `GET` | `/api/assignments/me` | Staff | View the signed-in staff member's assignments |

Create or update a shift using ISO-8601 timestamps:

```json
{
  "title": "Morning service",
  "department": "Front desk",
  "startTime": "2026-12-08T07:00:00.000Z",
  "endTime": "2026-12-08T15:00:00.000Z"
}
```

Assign or reassign a shift:

```json
{
  "shiftId": "<MongoDB shift id>",
  "staffId": "<MongoDB staff user id>"
}
```

Protected APIs return `401` if the session is missing or invalid and `403` if the role is not permitted. Invalid requests return `400`; missing records return `404`; schedule conflicts return `409`.

## 8. Database collections

- **users**: name, normalized unique email, bcrypt password hash, role, active state, schedule revision, timestamps.
- **shifts**: title, department, start/end dates, manager who created it, timestamps.
- **assignments**: unique shift reference, staff reference, assigning manager, timestamps.

Shifts overlap when `existing.startTime < requested.endTime` and `existing.endTime > requested.startTime`. Shifts that meet exactly at an endpoint are allowed.

## 9. Health check and tests

- `GET http://localhost:5000/health` returns `200` and `{"status":"ok","database":"connected"}` when connected to MongoDB. It returns `503` if the database is disconnected.
- Run backend unit tests with `npm.cmd test`. The tests cover model validation and overlapping/adjacent time ranges.

## 10. Deployment

- Live frontend: **Not deployed**
- Live backend: **Not deployed**

Deployment still requires a MongoDB replica-set/Atlas URI and hosting access. In production, set `NODE_ENV=production` so the JWT cookie is marked `Secure`, and configure a production-only random `JWT_SECRET`. Do not reuse local credentials in production.
