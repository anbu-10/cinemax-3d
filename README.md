# CINEMAX 3D — Advanced Movie Ticket Booking Platform

A full-stack, premium 3D cinema ticket booking web application built with **React + TypeScript + Three.js / React Three Fiber + Framer Motion + GSAP + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB (Mongoose) + JWT + Razorpay Test Mode + PDFKit** on the backend.

## Key Features
- **Cinematic Dark 3D UI**: Glassmorphism, neon gradients (purple, blue, pink, orange), floating Three.js hero aperture scene, 3D tilt movie poster cards, smooth Framer Motion page transitions, GSAP hero choreography, and `prefers-reduced-motion` support.
- **Interactive 3D Cinema Seat Booking**: Curved IMAX screen, tiered stadium seating, center & side aisles, 4 seat tiers (**Premium Recliner**, **Gold**, **Silver**, **Regular**), color-coded availability (**Green** available, **Blue** selected, **Red** occupied), hover tooltips, camera presets (`Overview`, `Screen View`, `Top`), plus a synced **2D Seat Map** toggle.
- **Race-Safe Atomic Seat Locking**: Compound unique `{ show, seatCode }` index on `ShowSeat` inventory with atomic conditional updates, automatic rollback on partial conflict (`409`), configurable temporary hold timer (`7 min`), and background expired-lock sweeper.
- **Real Razorpay Test-Mode Payment Integration**: Backend creates real Razorpay Orders, verifies HMAC SHA-256 signatures and raw-body webhooks, and **never** fakes successful payments or stores card numbers, CVVs, or UPI PINs.
- **QR & PDF E-Tickets**: Generates server-side PDF e-tickets with embedded QR codes plus printable holographic web tickets.
- **Auth, Profile & Admin Portal**: JWT auth, bcrypt hashing, forgot/reset password flow, upcoming/past bookings, cancellation with refund tracking, movie reviews, and a role-protected Admin Dashboard with Recharts analytics.

## Folder Structure
```text
ticket_booking_3d/
├── backend/
│   ├── src/
│   │   ├── config/          # env, MongoDB, Razorpay client
│   │   ├── controllers/     # auth, movies, theatres, shows, bookings, payments, offers, admin
│   │   ├── middleware/      # JWT auth, role guard, Zod validation, error handler
│   │   ├── models/          # User, Movie, Theatre, Screen, Seat, Show, ShowSeat, Booking, Payment, Review, Offer
│   │   ├── routes/          # Express API router (/api/v1/*)
│   │   ├── seed/            # Rich sample data seeder
│   │   ├── services/        # atomic seat lock, Razorpay verification, PDF e-ticket generator
│   │   ├── utils/           # pricing/GST engine, seat layout builder, QR generator
│   │   └── server.js        # App entry point + webhook raw body + lock sweeper
│   ├── tests/               # Node test suite (pricing, layouts, HMAC signature verification)
│   ├── .env.example
│   ├── API_DOCS.md
│   └── package.json
└── frontend/
    ├── public/posters/      # 8 custom-generated cinematic movie posters
    ├── src/
    │   ├── api/             # Typed REST client
    │   ├── components/      # 3D scenes, layout, movies, booking, UI states
    │   ├── context/         # Auth, LocationCity, Toast
    │   ├── hooks/           # Reduced motion & countdown timer
    │   ├── pages/           # Home, Movies, Details, Theatres, 3D Seats, Checkout, Result, E-Ticket, Auth, Profile, Offers, Admin
    │   ├── types/           # TypeScript interfaces
    │   └── utils/           # Formatters & Razorpay Checkout loader
    ├── .env.example
    └── package.json
```

## Quick Start

### 1. Prerequisites
- **Node.js 18+**
- **MongoDB** (local MongoDB Community Server or free MongoDB Atlas cluster)

### 2. Configure Environment Variables
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```
Update `backend/.env` with your `MONGODB_URI`, a strong `JWT_SECRET`, and (for real test payments) your Razorpay Test Mode keys:
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```
And set `VITE_RAZORPAY_KEY_ID` in `frontend/.env` to match `RAZORPAY_KEY_ID`.

### 3. Install & Seed
```powershell
# Backend
cd backend
npm install
npm run seed      # Creates sample movies, theatres, screens, 5 days of shows, offers, admin & demo user
npm run dev       # http://localhost:5000/api/v1

# Frontend (new terminal)
cd frontend
npm install
npm run dev       # http://localhost:5173
```

### 4. Seeded Accounts
- **Admin**: `admin@cinemax3d.com` / `Admin@Cinemax3D!`
- **Demo User**: `alex@cinemax3d.com` / `User@Cinemax3D!`

### 5. Razorpay Test Mode Setup
1. Sign in to the Razorpay Dashboard and switch to **Test Mode**.
2. Go to **Settings → API Keys** and generate Test Keys (`rzp_test_...`).
3. Put the Key ID & Secret into `backend/.env` and restart the backend.
4. For webhooks, configure `POST /api/v1/payments/webhook` with events `payment.captured`, `payment.authorized`, and `payment.failed` using your `RAZORPAY_WEBHOOK_SECRET`.
5. Use Razorpay's official test cards or `success@razorpay` UPI ID inside the Checkout modal.

> **Security note**: If Razorpay keys are left blank, the backend safely returns `503 PAYMENT_GATEWAY_NOT_CONFIGURED` and the UI guides you to configure keys — it never simulates a fake confirmed payment.

## Tests & Build Verification
```powershell
cd backend && npm test
cd frontend && npm run build
```
