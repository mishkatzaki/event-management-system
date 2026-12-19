# Event Management System

Angular frontend with an Express and MongoDB backend.

## Run the project

1. Install the packages with `npm install`.
2. Start MongoDB, then copy `.env.example` to `.env` and set your own values.
3. Start the backend with `npm start` (port 3000).
4. In a second terminal, start the Angular app with `npm run client`.
5. Open `http://localhost:4200/`.

## Check the project

- `npm test -- --watch=false`
- `npm run build`

## Modules

| Member | Module | Pages |
| --- | --- | --- |
| 1 | User Accounts | `/login`, `/register`, `/profile` |
| 2 | Event Management | `/my-events` |
| 3 | Event Discovery | `/events`, `/events/:id` |
| 4 | Ticketing and Registration | `/events/:id/book`, `/bookings`, `/bookings/:id` |
| 5 | Attendee Dashboard | `/dashboard` |
| 6 | Reviews and Feedback | `/reviews` |
