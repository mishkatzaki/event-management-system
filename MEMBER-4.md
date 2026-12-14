# Member 4 - Ticketing and Registration

## Scope

Register for an event, select a ticket type, confirm the booking, and display booking information. Checkout is simulated: no payment details are requested and no charge is made. Digital tickets, notifications and the attendee dashboard remain Member 5's responsibility.

## Pages

- `/events/:id/book`: ticket type and attendee email form with validation and an order summary.
- `/bookings/:id`: confirmed booking, unique ticket reference, event details, ticket type, quantity, email and total.
- `/bookings`: the signed-in user's bookings with loading, empty, retry and error states.

The registration and confirmation layouts follow the Figma frames `1-181` and `1-219`: a two-column ticket selection/summary layout and a centered confirmation card, using the existing navy, pale blue and blue palette. The booking list is a simple Member 4 integration page; it does not implement the Member 5 dashboard.

## Files and integration

- `src/app/features/bookings/`: standalone pages, shared CSS and flow tests.
- `src/app/models/booking.model.ts`: booking input, confirmed booking and ticket option models.
- `src/app/core/service/booking.service.ts`: HttpClient API calls and explicit demo storage.
- `src/app/core/guard/booking.guard.ts`: requires the existing login session for API booking routes.
- Event details Register now opens ticket registration; a separate Try a demo booking link opens the local demonstration.
- Login returns to the requested booking page after success. Only internal booking paths are accepted as return URLs.
- Navbar adds My bookings for logged-in users.

The simple ticket options are General admission (one ticket) and Pair admission (two tickets at the same per-person price). No VIP benefits or discounts are assumed.

## Backend contract

This repository currently contains the Angular frontend only. The team backend must provide these endpoints on `http://localhost:3000/api`, using the existing cookie session:

| Method | Endpoint | Response |
| --- | --- | --- |
| POST | `/bookings` | `{ "booking": Booking }` |
| GET | `/bookings/mine` | `{ "bookings": Booking[] }` |
| GET | `/bookings/:id` | `{ "booking": Booking }` |

POST sends `{ eventId, ticketTypeId, attendeeEmail, requestId }` and an `Idempotency-Key` header. IDs are `general` and `pair`. The backend must authenticate the user, validate availability and ticket type, derive quantity and price from the event, generate a unique ticket reference, and enforce ownership when reading bookings. It must handle a repeated request key without creating another booking. Booking responses use the complete `Booking` model, including an `EventItem` snapshot. Return 401 for an expired session and 409 for unavailable tickets. Browser calculations are a preview only; the client does not submit a trusted total.

API errors remain errors and never silently create demo bookings. POST retries reuse the request key when the selection is unchanged. Changing the selection uses a new key.

## Local demo

Open `/events/design-futures/book?demo=1`, or choose Try a demo booking on an event detail page. The demo reads `public/data/events.json` with HttpClient, saves bookings to the `eventline.demo.bookings.v1` localStorage key, and preserves them after refresh. Confirmation and list links retain `demo=1`.

Demo mode is explicitly labeled, requires no account, and is separate from API bookings. Its browser storage is shared by people using that browser profile; it is not authentication, a production booking database or a real admission ticket. Use fictional email addresses when demonstrating. Browser storage must be enabled; storage failures show an error rather than a successful booking. Only sample events are available in demo mode.

## Run and verify

1. `npm start`, then open `http://localhost:4200/events`.
2. View an event and select Try a demo booking.
3. Submit an invalid email, then choose a ticket type and enter a valid example email.
4. Confirm, check the total and ticket reference, refresh, and open View my bookings.
5. Try the free Cairo Makers Meetup and confirm that the total stays Free.
6. Without demo mode, verify that guests go to login and return to registration after logging in against the team backend.
7. `npm test -- --watch=false` and `npm run build`.

Automated tests cover the HTTP booking flow, validation, ticket totals, duplicate submit prevention, idempotency retries, login redirects, HTTP errors, free demo persistence, missing events/bookings and booking list states. API behavior is verified using Angular's HTTP testing controller; real server persistence cannot be tested until the team backend is available.

Member 2's event management and Member 3's discovery/filter behavior are preserved. No GitHub upload is performed by this implementation step.

## Shared navigation integration

The shared navbar follows the supplied Figma reference: Eventline icon, Discover, My tickets, Profile, and a role/demo badge, with the current section highlighted. My tickets currently links to Member 4's booking list; Member 5 can connect its dashboard/digital ticket page later. My Events appears for authenticated organizers. Profile retains Member 1's authenticated profile behavior.

Guests can choose Attendee demo to browse and open local demo bookings. Demo query parameters are preserved across discovery, event details, registration and booking links; the badge exits demo mode. Demo mode does not create an authenticated user or bypass the real profile/organizer guards.
