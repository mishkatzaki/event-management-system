# Member 2 event management

Organizers can open **My Events** after signing in. The page lists their events and lets them create, edit, and delete them. Guests who open `/my-events` go to login. Signed-in Attendees go to their profile. Public event discovery belongs to Member 3.

## Proposed Express API

The checked-out repository contains the Angular app. The team backend must implement the contract below at `http://localhost:3000/api` for persistence and authentication to work.

| Method and path under `/api` | Request body | Success |
| --- | --- | --- |
| `GET /events/mine` | None | `200 { "events": [...] }`, including an empty array when appropriate |
| `POST /events` | Event input | `201 { "event": { ... } }` |
| `PUT /events/:id` | Full event input | `200 { "event": { ... } }` |
| `DELETE /events/:id` | None | `204` with an empty body |

Event input contains required, trimmed strings `title` (120 characters max), `description` (2,000), `category` (80), and `location` (160), plus `startsAt` as an ISO 8601 UTC timestamp such as `2027-01-20T14:30:00.000Z`. The form reads and displays time in the browser's local timezone. Returned event records contain those fields and a string `id` mapped from MongoDB's `_id`.

Use Member 1's existing authentication cookie and JWT verification middleware. Login and `GET /auth/me` return `{ "user": { "id": "...", "fullName": "...", "email": "...", "role": "Organizer" } }`, with `Attendee` as the other supported role. The HttpOnly cookie must cover the event endpoints. The Angular client sends each request with `withCredentials: true`. Allow credentialed CORS from `http://localhost:4200` and handle preflight for JSON requests and the listed methods. Validate the origin or use the backend's CSRF protection for cookie-authenticated writes.

Require an authenticated Organizer for every event endpoint. Set the stored organizer ID on creation from the authenticated user. Filter the list by that ID and scope updates and deletes by both event ID and organizer ID in the database operation. Validate payloads on the server. Return `400` for invalid input, `401` for missing or invalid authentication, `403` for a signed-in user without the Organizer role, and `404` for an event that the Organizer cannot find in their own records.

## Local verification with the team backend

1. Start MongoDB and the team's Express API on port 3000 using the backend project's setup instructions.
2. Run `npm install --package-lock=false --no-audit --no-fund`, then `npm start`. Open `http://localhost:4200`.
3. Sign in as an Organizer. Create an event, reload the page, edit it, reload again, and confirm deletion.
4. Sign in as another Organizer and verify that the first Organizer's events are absent. Sign in as an Attendee and check the navbar and direct route. Sign out and confirm that the direct route goes to login.

Run `npm run build` for the production build and `npm test -- --watch=false` for the test suite.
