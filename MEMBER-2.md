# Member 2 - Event Management

Organizers manage their events from `/my-events`. Guests go to login and Attendees go to their profile.

## Features

- Create, edit and delete events with a schedule, image, video and ticket types.
- `/my-events/:id` shows ticket sales and registered attendees, opens or closes sales, sends campaigns and shows their results.

## API

| Method | Endpoint | Use |
| --- | --- | --- |
| GET | `/api/events/mine` | List own events |
| POST | `/api/events` | Create an event |
| PUT | `/api/events/:id` | Edit an event |
| DELETE | `/api/events/:id` | Delete an event |
| GET | `/api/events/:id/bookings` | List registrations |
| PUT | `/api/events/:id/sales` | Open or close sales |
| POST | `/api/uploads` | Upload an image or video |
| POST | `/api/campaigns` | Send a campaign |
| GET | `/api/campaigns/event/:eventId` | Campaign results |

All endpoints require a signed-in Organizer, and organizers can only manage their own events.
