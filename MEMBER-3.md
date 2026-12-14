# Member 3 - Event Discovery

Implemented by Lojaina Ayman. This part lets visitors browse events, search by event name, filter by category and date, and open an event's details.

## Pages and files

- `/events`: `src/app/features/events/event-discovery/` contains the event list, reactive filter form, validation and cards.
- `/events/:id`: `src/app/features/events/event-detail/` contains the selected event's image, description, date, location and price.
- `src/app/models/event.model.ts`: the public `EventItem` model is added alongside Member 2's models.
- `src/app/core/service/event.service.ts`: `getEvents()` and `getEvent()` use Angular HttpClient. Member 2's organizer methods remain unchanged.
- `public/data/events.json`: three sample events for a demonstration when the API cannot be reached. Images use external Unsplash URLs; internet access is needed for the photos.

## API and integration

The team backend should expose public `GET /api/events` and `GET /api/events/:id` on `http://localhost:3000`. The list can be an array or `{ "events": [...] }`; details can be an event or `{ "event": {...} }`.

Public events contain `id`, `title`, `description`, `category`, `location`, `date` (YYYY-MM-DD), `startTime`, `price`, `currency`, `organizer`, and optional `imageUrl`. The service also accepts Member 2's `ManagedEvent` records with an ISO `startsAt` timestamp and converts that timestamp to local date and time. Those records have no price or image fields, so they display Free and a plain color until the backend supplies public event fields.

Only a network failure loads sample data. HTTP errors such as 403, 404 or 500 are not replaced with sample events. An empty API list stays empty. Organizer writes continue to require the existing authenticated API.

## Angular requirements used

Reactive Forms validate search length and date order. Search, category, start date and end date work together. Components use data binding, directives, DatePipe and a shared injected service. Unknown event links show an unavailable-event message.

The View event link follows the Figma button style: light blue background, blue text and rounded corners. Event photos are displayed on the cards and detail page. The Register link currently opens Member 1's account registration page; event booking belongs to Member 4.

## Run and check

1. Run `npm install`, then `npm start` from the project folder.
2. Open `http://localhost:4200/events`.
3. Use the category dropdown to select Workshops, Meetup, Music or another available category. All events clears the category selection. Open Search and date filters to search or enter a date range. Clear filters resets all fields. Reversed dates show validation.
4. Open View event and return to Discover. Try an unknown event ID.
5. Run `npm run build` and `npm test -- --watch=false`.

Member 2's `/my-events`, organizer guard, management components, documentation, tests and commit history are preserved. No backend is included in this repository, so real persistence, authentication and public event endpoints must be provided by the team backend.
