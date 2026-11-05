# QueueLess: Smart Lab & Equipment Booking System

QueueLess lets students reserve shared college resources (lab equipment, projectors, laptops, electronics kits) without creating conflicting bookings. Students browse equipment, pick a time slot and request a booking. Admins approve requests, record returns and review usage.

The main problem it solves: when many students need the same equipment, paper registers and informal requests make it hard to know what is free, who has it and when it comes back. QueueLess rejects overlapping bookings automatically.

**Stack:** Java 17 · Spring Boot 3 · Spring Data JPA (Hibernate) · Spring Security · PostgreSQL · React 18 (Vite) · Maven

## Project structure

```
queueless-project/
├── README.md
├── backend/                       Spring Boot REST API only (port 8080)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/queueless/
│       │   ├── entity/            User, Equipment, Booking + enums
│       │   ├── repository/        Spring Data JPA repositories, overlap query
│       │   ├── service/           BookingService (all booking rules), EquipmentService, ScheduleService, UserService
│       │   ├── controller/        REST API (/api/**)
│       │   ├── dto/               Request/response objects
│       │   ├── exception/         Custom exceptions + global error handler
│       │   ├── security/          Roles, BCrypt, HTTP Basic, role-based access
│       │   └── config/            Sample data seeder
│       ├── main/resources/        application.properties
│       └── test/                  Booking conflict tests
└── frontend/                      React application (port 5173)
    ├── package.json
    ├── vite.config.js             Forwards /api to the backend in development
    └── src/
        ├── api.js                 All backend calls
        ├── auth.jsx               Login state and role
        ├── pages/                 One file per screen
        └── components/            Layout, day timeline, shared bits
```

The backend is a pure REST API: it has no pages of its own, so opening http://localhost:8080 in a browser shows nothing useful. All screens live in the React app.

## Prerequisites

- JDK 17 or newer
- Maven 3.8+
- Node.js 18+ and npm
- PostgreSQL 13+

## Running it

### 1. Database
Create an empty database:
```sql
CREATE DATABASE queueless;
```

### 2. Backend
From the project root, copy `backend/.env.example` to `backend/.env` and replace the example values with your Neon connection details. Set `DB_URL` to the JDBC form of the Neon URL (for example, change `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require` to `jdbc:postgresql://HOST/DATABASE?sslmode=require`), then set `DB_USERNAME` and `DB_PASSWORD` from that connection string. Use the exact Neon host (including `-pooler` if you chose the pooled connection). Set `CORS_ALLOWED_ORIGIN` to the frontend's origin; it defaults to `http://localhost:5173`. The local `.env` file is git-ignored; do not put real credentials in `.env.example`.

Then run:
```bash
cd backend
mvn spring-boot:run
```
Hibernate creates the tables on first start, and sample users and equipment are added automatically.

### 3. Frontend
Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_BASE_URL` to the backend server's base URL, without a trailing slash or `/api`. For local development, the default is `http://localhost:8080`. All frontend API requests and the authenticated websocket connection use this value; set it before building the frontend for deployment. In production, the backend must allow the frontend's exact origin through `CORS_ALLOWED_ORIGIN` and serve WebSockets over TLS (`wss://`).

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**.

### Demo logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@queueless.com | admin123 |
| Student | student@queueless.com | student123 |

Students can also register from the login page. Self-registration always creates a student account.

## Features

**Students**
- Browse equipment with a day timeline showing what is already booked
- Request a booking for a start and end time
- View upcoming bookings and history, and cancel a booking
- See booking approvals and schedule changes update in real time

**Admins**
- Approve or reject booking requests
- See new requests and status changes without refreshing
- Mark equipment as returned, with overdue bookings flagged
- Add equipment, set it to maintenance or available, delete it
- Dashboard with totals, status counts and most-booked equipment

**Booking rules (enforced in `BookingService`)**
- Start time must be before end time
- Bookings in the past are rejected
- Equipment under maintenance cannot be booked
- Overlapping bookings are rejected. Only PENDING and APPROVED bookings block a slot; CANCELLED and COMPLETED ones free it
- Back-to-back bookings are allowed (a booking can start at 12:00 when another ends at 12:00)

## Booking lifecycle

```
PENDING --approve--> APPROVED --mark returned--> COMPLETED
   |                     |
   +------cancel---------+--> CANCELLED
```

## Database design

| Table | Columns |
|---|---|
| `users` | id (UUID), name, email (unique), password (BCrypt hash), role (STUDENT / ADMIN) |
| `equipment` | id (UUID), name, category, quantity, status (AVAILABLE / MAINTENANCE) |
| `bookings` | id (UUID), user_id (FK), equipment_id (FK), start_time, end_time, status, created_at |

One user has many bookings, and one equipment item has many bookings.

## How conflict prevention works

An existing booking blocks a request when:

```
existingStart < requestedEnd  AND  existingEnd > requestedStart
```

The strict `<` and `>` are why 12:00 to 13:00 is allowed straight after 10:00 to 12:00, while 11:00 to 13:00 is rejected.

To stop two simultaneous requests from both passing the check, `createBooking` first locks the equipment row (`SELECT ... FOR UPDATE`), so concurrent requests for the same item are processed one at a time.

## REST API

All `/api` endpoints use HTTP Basic authentication, except registration.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create a student account |
| GET | `/api/me` | logged in | Current user and role |
| GET | `/api/equipment` | logged in | List equipment |
| GET | `/api/equipment/{id}` | logged in | One equipment item |
| POST / PUT / DELETE | `/api/equipment[/{id}]` | admin | Add, update, delete equipment |
| GET | `/api/equipment/{id}/bookings` | logged in | Upcoming active bookings for an item |
| GET | `/api/schedule?date=YYYY-MM-DD` | logged in | Booked blocks for all equipment on a day |
| POST | `/api/bookings` | logged in | Create a booking (user comes from the login, not the request) |
| GET | `/api/bookings/my` | logged in | My bookings |
| GET | `/api/bookings` | admin | All bookings |
| PATCH | `/api/bookings/{id}/cancel` | owner or admin | Cancel |
| PATCH | `/api/bookings/{id}/approve` | admin | Approve |
| PATCH | `/api/bookings/{id}/complete` | admin | Mark returned |
| GET | `/api/admin/dashboard` | admin | Booking statistics |

Example:
```bash
curl -u student@queueless.com:student123 -H "Content-Type: application/json" \
  -d '{"equipmentId":"<ID>","startTime":"2026-11-10T10:00:00","endTime":"2026-11-10T12:00:00"}' \
  http://localhost:8080/api/bookings
```
Errors return JSON: `409` for a booking conflict, `400` for rule or validation failures, `404` for missing records, `403` for missing permission.

## Tests

```bash
cd backend
mvn test
```
Needs PostgreSQL running. `BookingServiceTest` covers: overlapping booking rejected (11-13 against 10-12), back-to-back booking allowed (12-13), start after end rejected, and past booking rejected.

## Demo script

1. Log in as the student, open an equipment item and request 10:00 to 12:00. The slot appears hatched (awaiting approval).
2. Request 11:00 to 13:00. It is rejected with "Equipment is already booked for that time slot".
3. Request 12:00 to 13:00. It is accepted.
4. Log in as the admin, approve a request, then mark it returned. Show the status change under My bookings.
5. Show the admin dashboard and the most-booked chart.

## Security notes

- Passwords are stored as BCrypt hashes.
- The API is stateless: every request carries its own credentials, no server session or cookies are used (so CSRF protection is not needed).
- The booking owner is always taken from the authenticated user, never from the request body.
- Admin-only routes are enforced on the server, not just hidden in the UI.
- The React app keeps the HTTP Basic header in `sessionStorage` for the length of the tab session. This is fine for a mini-project; a production system would use JWT or session cookies.
- Remove the demo credentials line from the login page (`frontend/src/pages/Login.jsx`) and change the seeded admin password before putting the app on a public server.

## Known limitations

- Each equipment record is treated as one physical unit. The `quantity` field is stored but not yet used in availability checks.
- The overlap check lives in the service layer with a row lock. A PostgreSQL exclusion constraint on the time range would also enforce it at the database level.
- No email notifications.

## Future scope

Email or SMS reminders, QR-code checkout and return, multi-unit availability (for example 10 identical laptops), waiting lists, usage analytics over time, and JWT-based authentication.

## Hosting (optional)

Free tiers change often, so check each provider's current terms. A common free setup is managed PostgreSQL on Neon, the Spring Boot backend on Render (deployed with a Dockerfile), and the React build on Vercel or Netlify. For Vercel, set the project Root Directory to `frontend`; `frontend/vercel.json` rewrites direct requests such as `/equipment` to the React app so refreshing client-side routes works. For Netlify, configure an equivalent SPA fallback rewrite. Before deploying, move the database settings in `application.properties` to environment variables and remove the demo credentials.
