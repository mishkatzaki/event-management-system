# Member 1 — User Accounts and Backend Integration

## 1. Overview

Member 1 implemented the user authentication and account functionality and contributed backend integration for the team's event management features.

**Technology stack**
- Angular and TypeScript
- Node.js and Express
- MongoDB and Mongoose
- Express sessions and MongoDB session storage

## 2. User Accounts and Authentication

### Frontend
- User registration and login.
- User profile functionality.
- Logout.
- Organizer and Attendee roles.
- Authentication service and route guard.
- Authentication-related navigation and form validation.

### Backend
- User model with full name, unique email, password hash, and role.
- Registration and login endpoints.
- Current-user endpoint (`GET /api/auth/me`).
- Logout endpoint.
- Session-based authentication.
- Authentication middleware to identify the logged-in user.

## 3. Shared Backend Integration

The following backend components were added to support integration with the team's event, booking, and review functionality.

### Event management

The Event model stores:
- Title, description, category, and location.
- Event start date and time.
- Ticket types and currency.
- Organizer reference.
- Creation and update timestamps.

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/events` | Public |
| GET | `/api/events/:id` | Public |
| GET | `/api/events/mine` | Organizer |
| POST | `/api/events` | Organizer |
| PUT | `/api/events/:id` | Organizer |
| DELETE | `/api/events/:id` | Organizer |

Organizer ownership is checked for event updates and deletion.

### Event pricing

- Each event has one or more ticket types with a name, price and number of tickets.
- Prices are between 50 and 5,000 EGP.

### Booking management

The Booking model stores the user, event, ticket type, quantity, attendee email, total, currency, status, ticket ID, and request ID.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/bookings` | Authenticated |
| GET | `/api/bookings/mine` | Authenticated |
| GET | `/api/bookings/:id` | Authenticated, owner only |

Booking totals are calculated from the chosen ticket type and quantity. The backend saves the attendee email from the booking form, uses a request ID to prevent duplicate bookings, and rejects bookings for events that have ended.

### Review management

The Review model stores the event, booking, user, rating, comment, and timestamps.

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/reviews/event/:eventId` | Public |
| GET | `/api/reviews/mine` | Authenticated |
| POST | `/api/reviews` | Authenticated |
| PUT | `/api/reviews/:id` | Authenticated, owner only |
| DELETE | `/api/reviews/:id` | Authenticated, owner only |

Review validation checks booking ownership, event association, confirmed booking status, event completion, and the one-review-per-booking restriction.

## 4. Backend Configuration and Security

- Registered the authentication, user, event, booking, and review routes in the Express server.
- Configured dotenv to load the root project `.env` file.
- Used session authentication for protected endpoints.
- Applied role checks to organizer-only event operations.
- Applied ownership checks to protected booking and review operations.
- Kept environment secrets in `.env`, which must not be committed.
