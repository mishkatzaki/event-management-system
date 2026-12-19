# Member 4 - Ticketing and Registration

Attendees register for an event, select a ticket type, confirm the booking and view booking information. Checkout is simulated and no payment is taken.

## Pages

- `/events/:id/book`: ticket type and attendee email form with validation and an order summary.
- `/bookings/:id`: confirmed booking with its unique ticket ID.
- `/bookings`: the signed-in user's bookings.

## Files

- `src/app/features/bookings/`: pages, shared CSS and flow tests.
- `src/app/models/booking.model.ts`: booking models.
- `src/app/core/service/booking.service.ts`: API calls.
- `server/routes/booking.routes.js` and `server/models/Booking.js`: backend.

## API

| Method | Endpoint | Response |
| --- | --- | --- |
| POST | `/api/bookings` | `{ "booking": Booking }` |
| GET | `/api/bookings/mine` | `{ "bookings": Booking[] }` |
| GET | `/api/bookings/:id` | `{ "booking": Booking }` |

POST sends `{ eventId, ticketType, quantity, attendeeEmail, requestId }`. The organizer sets the ticket types, prices and number of tickets. The server calculates the total and rejects the booking if the event has ended, sales are closed or the tickets are sold out. Sending the same `requestId` again returns the original booking.
