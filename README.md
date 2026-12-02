# EventHive API

EventHive is a RESTful Event and Ticket Booking Platform built with Node.js, TypeScript, Express 5, PostgreSQL, JWT authentication, Zod validation, and `pg` parameterized queries.

It supports user registration and login, role-based event management, public event discovery, ticket booking, booking cancellation, seat availability updates, and PostgreSQL database initialization.

## Live Deployment

- **Base URL:** `https://eventhive-api.onrender.com`
- **Health check:** `https://eventhive-api.onrender.com/health`
- **Technical Interview Video:** `https://youtu.be/your-video-link`

> Replace the interview video URL and live deployment URL when the final hosted service and recording are available.

## Technology Stack

- Node.js
- TypeScript
- Express 5
- PostgreSQL
- `pg`
- JWT
- bcrypt
- Zod
- CORS
- dotenv

## Prerequisites

- Node.js 18 or later
- npm
- A PostgreSQL database

## Local Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone <repository-url>
   cd eventhive-api
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Update `.env` with a valid PostgreSQL connection string and JWT secret.

5. Initialize the database:

   ```bash
   npm run db:init
   ```

   The tables are also created automatically when the API starts.

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Build and run in production mode:

   ```bash
   npm run build
   npm start
   ```

The server runs on `http://localhost:3000` by default.

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:password@localhost:5432/eventhive
JWT_SECRET=replace-with-a-strong-secret-key
JWT_EXPIRES_IN=7d
```

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | HTTP server port. Defaults to `3000`. |
| `DATABASE_URL` | Yes | PostgreSQL connection string. |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWT access tokens. |
| `JWT_EXPIRES_IN` | No | JWT lifetime, such as `7d`, `24h`, or `1h`. Defaults to `7d`. |

## Authentication

Protected endpoints require an Authorization header:

```http
Authorization: Bearer <token>
```

The login endpoint returns a JWT. Include it with every protected request.

Roles:

- `attendee`: can browse events and manage personal bookings.
- `organizer`: can create, update, and delete owned events.

## API Base URL

```text
/api/v1
```

All endpoints below are relative to this base URL.

## Response Format

Successful response:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Error description"
}
```

Validation errors include a field-level `errors` array:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "body.email",
      "message": "Valid email is required"
    }
  ]
}
```

## Health Endpoint

### `GET /health`

Checks whether the API is running.

**Success status:** `200 OK`

```json
{
  "success": true,
  "message": "EventHive API is healthy",
  "data": null
}
```

## Authentication Endpoints

### `POST /api/v1/auth/signup`

Registers an attendee or organizer.

**Access:** Public

**Request body**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "attendee"
}
```

`role` is optional and defaults to `attendee`. Valid roles are `attendee` and `organizer`.

**Success status:** `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "attendee",
    "created_at": "2026-12-02T12:00:00.000Z",
    "updated_at": "2026-12-02T12:00:00.000Z"
  }
}
```

**Errors:** `400 Validation Error`, `409 Email already registered`

### `POST /api/v1/auth/login`

Authenticates a user and returns a JWT.

**Access:** Public

**Request body**

```json
{
  "email": "jane@example.com",
  "password": "secret123"
}
```

**Success status:** `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt-token>",
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "attendee"
    }
  }
}
```

**Errors:** `400 Validation Error`, `401 Invalid email or password`

## Event Endpoints

### `GET /api/v1/events`

Lists events, optionally filtered by a case-insensitive search in the title or description.

**Access:** Public

**Query parameters**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `search` | string | No | Search text for event titles and descriptions. |

**Example**

```text
GET /api/v1/events?search=music
```

**Success status:** `200 OK`

### `GET /api/v1/events/:id`

Gets one event and its organizer.

**Access:** Public

**Path parameters**

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | positive integer | Event ID. |

**Success status:** `200 OK`

**Errors:** `400 Invalid event id`, `404 Event not found`

### `POST /api/v1/events`

Creates an event.

**Access:** Organizer only

**Headers**

```http
Authorization: Bearer <organizer-token>
```

**Request body**

```json
{
  "title": "Future of Technology",
  "description": "A conference for modern technology topics.",
  "category": "Conference",
  "date": "2027-02-15T10:00:00.000Z",
  "location": "Dhaka, Bangladesh",
  "total_seats": 100,
  "price": 25.50
}
```

**Success status:** `201 Created`

**Errors:** `400 Validation Error`, `401 Authentication required`, `403 Permission denied`

### `PATCH /api/v1/events/:id`

Updates an event owned by the authenticated organizer.

**Access:** Organizer only

**Headers**

```http
Authorization: Bearer <organizer-token>
```

**Request body**

At least one updatable field is required:

```json
{
  "title": "Future of Technology 2027",
  "location": "Chattogram, Bangladesh",
  "total_seats": 120,
  "price": 30
}
```

When `total_seats` changes, `available_seats` is recalculated from confirmed bookings.

**Success status:** `200 OK`

**Errors:** `400 Validation Error`, `400 total_seats cannot be less than tickets already sold`, `401 Authentication required`, `403 Not authorized`, `404 Event not found`

### `DELETE /api/v1/events/:id`

Deletes an event owned by the authenticated organizer.

**Access:** Organizer only

**Headers**

```http
Authorization: Bearer <organizer-token>
```

An event cannot be deleted while it has confirmed bookings.

**Success status:** `200 OK`

**Errors:** `400 Cannot delete event with confirmed bookings`, `401 Authentication required`, `403 Not authorized`, `404 Event not found`

## Booking Endpoints

### `POST /api/v1/bookings`

Books tickets for an event.

**Access:** Authenticated attendee or organizer

Organizers cannot book tickets for their own events.

**Headers**

```http
Authorization: Bearer <token>
```

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success status:** `201 Created`

**Errors:** `400 Insufficient available seats for this event`, `400 Cannot book tickets for an event that has already passed`, `401 Authentication required`, `403 Organizers cannot book tickets for their own event`, `404 Event not found`

### `GET /api/v1/bookings`

Gets all bookings belonging to the authenticated user.

**Access:** Authenticated users

**Headers**

```http
Authorization: Bearer <token>
```

**Success status:** `200 OK`

The response includes an embedded event summary containing event ID, title, date, and location.

### `PATCH /api/v1/bookings/:id/cancel`

Cancels a booking owned by the authenticated user and restores the available seats.

**Access:** Authenticated users

**Headers**

```http
Authorization: Bearer <token>
```

**Path parameters**

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | positive integer | Booking ID. |

**Success status:** `200 OK`

**Errors:** `400 Cannot cancel a booking after the event date has passed`, `401 Authentication required`, `403 Not authorized`, `404 Booking not found`, `409 Booking is already cancelled`

## Database Schema

The API initializes these tables:

| Table | Purpose |
| --- | --- |
| `users` | Stores names, emails, hashed passwords, roles, and timestamps. |
| `events` | Stores event details, seating data, prices, and organizer references. |
| `bookings` | Stores ticket bookings and confirmed/cancelled status. |

Useful indexes are created for event organizers, event creation dates, booking events, and booking attendees.

## Deployment

For Render or similar Node.js hosting:

1. Create a PostgreSQL database on NeonDB, Supabase, or another PostgreSQL provider.
2. Set the build command:

   ```bash
   npm install && npm run build
   ```

3. Set the start command:

   ```bash
   npm start
   ```

4. Add these environment variables in the hosting dashboard:

   ```text
   DATABASE_URL
   JWT_SECRET
   JWT_EXPIRES_IN
   PORT
   ```

5. Ensure `DATABASE_URL` and `JWT_SECRET` are set before starting the service.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs the API with file watching. |
| `npm run build` | Compiles TypeScript to `dist/`. |
| `npm start` | Runs the compiled production server. |
| `npm run db:init` | Initializes the PostgreSQL schema. |
