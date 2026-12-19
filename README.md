# Event Management System

Angular frontend with an Express and MongoDB backend.

## Run the project

1. Install the packages with `npm install`.
2. Start MongoDB, then copy `.env.example` to `.env` and set your own values.
3. Build the app with `npm run build`.
4. Start the server with `npm start`.
5. Open `http://localhost:3000/`.

For development, keep `npm start` running, run `npm run client` in a second terminal and open `http://localhost:4200/`.

Set `SMTP_URL` in `.env` to send campaign emails, for example `smtps://user:password@smtp.example.com`. Without it, campaigns appear only in the dashboard of interested users. Set `APP_URL` to the address used in email links.

## Check the project

- `npm test -- --watch=false`
- `npm run build`

## Modules

| Member | Module | Pages |
| --- | --- | --- |
| 1 | User Accounts | `/login`, `/register`, `/profile` |
| 2 | Event Management, sales and promotion | `/my-events`, `/my-events/:id` |
| 3 | Event Discovery and discussion | `/events`, `/events/:id` |
| 4 | Ticketing and Registration | `/events/:id/book`, `/bookings`, `/bookings/:id` |
| 5 | Attendee Dashboard | `/dashboard` |
| 6 | Reviews and Feedback | `/reviews` |
| All | Networking | `/network` |
