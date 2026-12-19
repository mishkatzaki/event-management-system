# Member 3 - Event Discovery

Implemented by Lojaina Ayman. Visitors can browse events, search by name, filter by category and date, and open an event's details.

## Pages and files

- `/events`: `src/app/features/events/event-discovery/` contains the event list, reactive filter form, validation and cards.
- `/events/:id`: `src/app/features/events/event-detail/` contains the description, date, location, price, ratings and reviews.
- `src/app/models/event.model.ts`: the shared event models.
- `src/app/core/service/event.service.ts`: `getEvents()` and `getEvent()` use Angular HttpClient.

## API

Public `GET /api/events` returns `{ "events": [...] }` and `GET /api/events/:id` returns `{ "event": {...} }`.

## Check

1. Open `http://localhost:4200/events`.
2. Choose a category, then open Search and date filters. Clear filters resets all fields and reversed dates show a validation message.
3. Open View event and return to Discover. Try an unknown event ID.
