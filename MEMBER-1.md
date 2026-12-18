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
- Price and currency.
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

- Default price: 150 EGP.
- Minimum price: 50 EGP.
- Maximum price: 5,000 EGP.
- Supplied prices are validated by the backend.
- Updates preserve the existing price if no new price is supplied.
- Currency is EGP.

Two existing events were updated and verified in MongoDB:

| Event | Stored price |
|---|---:|
| HCI Discussion | 150 EGP |
| SW Design Discussion | 150 EGP |

**Known limitation:** The event listing still displays these events as "Free". The database prices were updated, but the frontend price display has not yet been resolved.

### Booking management

The Booking model stores the user, event, ticket type, quantity, attendee email, total, currency, status, ticket ID, and request ID.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/bookings` | Authenticated |
| GET | `/api/bookings/mine` | Authenticated |
| GET | `/api/bookings/:id` | Authenticated, owner only |

Booking totals are calculated using the event's stored price. General tickets represent one ticket, while pair tickets represent two. The backend uses the authenticated user's email and an idempotency key to help prevent duplicate bookings.

### Review management

The Review model stores the event, booking, user, attendee email, rating, comment, and timestamps.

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

## 5. Verification Performed

- MongoDB connection succeeded.
- Backend health endpoint returned HTTP 200.
- Public events endpoint returned HTTP 200.
- Protected booking and review endpoints returned HTTP 401 when accessed without authentication, as expected.
- JavaScript syntax checks passed for the Event, Booking, Review, and server files.
- MongoDB confirmed that the two existing events have stored prices of 150 EGP.

## 6. Remaining Work

- Resolve the frontend event listing showing "Free" despite the stored price.
- Ensure the event creation and editing frontend sends a numeric price when custom pricing is required.
- Test the complete event creation, booking, and review flows through the frontend.
- Complete integration testing with the team.

## 7. Current Status

Authentication and account functionality have been implemented. Shared backend support for events, bookings, reviews, and event pricing has been added.

Basic backend connectivity, endpoint behavior, syntax, and database price updates have been verified. Full end-to-end integration testing remains outstanding.
