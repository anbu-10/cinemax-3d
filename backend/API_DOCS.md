# CINEMAX 3D — REST API Documentation

Base URL: `http://localhost:5000/api/v1`

All responses follow the format:
- Success: `{ "success": true, ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "..." } }`

Protected endpoints require `Authorization: Bearer <JWT_TOKEN>`.

## Health
- `GET /health` — Service, MongoDB, and Razorpay configuration status.

## Authentication (`/auth`)
- `POST /auth/register` — `{ name, email, password, phone?, city? }`
- `POST /auth/login` — `{ email, password }`
- `POST /auth/forgot-password` — `{ email }`
- `POST /auth/reset-password` — `{ token, password }`
- `GET /auth/me` *(Auth)* — Current user profile and booking stats.
- `PATCH /auth/me` *(Auth)* — Update `{ name?, phone?, city? }`.

## Movies, Theatres & Shows
- `GET /cities` — List active cities.
- `GET /movies?q=&status=&genre=&format=&language=&sort=` — Search/filter movies.
- `GET /movies/:idOrSlug` — Full movie details + audience reviews.
- `POST /movies/:id/reviews` *(Auth)* — Add or update review (`{ rating, title?, comment }`).
- `GET /theatres?city=&q=` — List theatres.
- `GET /theatres/movie/:movieId?city=&date=&format=&sort=` — Theatres & showtimes (`sort=distance|price|showtime`).
- `GET /shows/:showId/seats` *(Optional Auth)* — Real-time per-show seat map with lock & booking status.

## Offers
- `GET /offers` — Active promo offers.
- `POST /offers/validate` — Validate `{ code, subtotal, format? }`.

## Bookings (`/bookings`)
- `POST /bookings/hold` *(Auth)* — Atomically lock seats (`{ showId, seatCodes[], offerCode? }`). Returns `409 SEAT_CONFLICT` if any seat is taken.
- `GET /bookings/my?scope=all|upcoming|past` *(Auth)* — Current user's bookings.
- `GET /bookings/:id` *(Auth)* — Single booking details.
- `POST /bookings/:id/offer` *(Auth)* — Apply/remove promo code before payment.
- `POST /bookings/:id/cancel` *(Auth)* — Cancel booking (releases seats & initiates 85% refund for confirmed orders >=2h before show).
- `GET /bookings/:id/ticket-pdf` *(Auth)* — Download generated PDF e-ticket with embedded QR code.

## Payments (`/payments`)
- `GET /payments/config` — Public gateway status (never exposes secrets).
- `POST /payments/create-order` *(Auth)* — Create real Razorpay Order (`503 PAYMENT_GATEWAY_NOT_CONFIGURED` if keys missing).
- `POST /payments/verify` *(Auth)* — Verify HMAC SHA-256 signature & confirm booking idempotently.
- `POST /payments/failure` *(Auth)* — Record failed gateway attempt.
- `POST /payments/webhook` *(Raw Body + `x-razorpay-signature`)* — Verified Razorpay webhook handler.

## Admin (`/admin`) *(Requires `role: "admin"`)*
- `GET /admin/analytics` — KPI totals, revenue by movie, daily revenue chart series.
- `POST/PUT/DELETE /admin/movies` — Movie CRUD.
- `GET/POST/PUT/DELETE /admin/theatres` — Theatre CRUD.
- `GET/POST /admin/screens` — Screen & seat layout generator.
- `GET/POST/PUT/DELETE /admin/shows` — Showtimes & dynamic pricing CRUD.
- `GET /admin/users` & `PATCH /admin/users/:id/toggle-status` — User management.
- `GET /admin/bookings` — All bookings.
- `GET /admin/payments` — Gateway transaction logs.
- `GET/POST/DELETE /admin/offers` — Promo offers management.
