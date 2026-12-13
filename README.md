# TripMate – Smart Travel Planning & Booking System

TripMate is a full-stack, personalized trip-planning and booking web platform. Users can either pick ready-made travel packages or build and customize their own trip based on preferences, budget, and group size.

---

## 🌟 Key Features

1. **User Management & RBAC**:
   - Register, login, logout, and profile management with JWT in `httpOnly` secure cookies.
   - Dual roles: `TRAVELER` and `ADMIN` with server-side RBAC on every protected route.
2. **Destination Search Engine**:
   - Search by name, keyword, country, or sights.
   - Filter by budget, travel type, interests, and region (India, Asia, Europe, Middle East).
   - Rich destination cards with weather forecast widget, gallery, and attractions.
   - Save/unsave favorites.
3. **Travel Type & Budget Planning**:
   - Choose **Solo**, **Couple**, or **Group**.
   - Input budget validation (positive numbers) and group size (≥ 2 for groups).
   - Itemized estimate breakdown: accommodation, transport, activities, and food/other.
   - **Group Equalization Split**: Shared costs divided equally by group size + individual costs.
   - Live visual over/under-budget meter with recommendations. All pre-booking costs labeled `"estimate"`.
4. **AI Trip Planner Wizard**:
   - 5-step guided wizard: Travel Type → Budget & Size → Destination & Days → Interests → AI Itinerary.
   - Back navigation preserves all inputs.
   - Google Gemini API integration (`GEMINI_API_KEY`) with deterministic rule-based fallback if no key or API downtime.
   - Interactive day-wise itinerary editing (add custom activities, remove activities, live cost recalculation).
   - Explains when budget is too low and suggests alternatives.
   - Save customized itineraries to profile and download server-generated PDF.
5. **Package Management & Customization**:
   - Ready-made packages with duration, inclusions, exclusions, base price, and discount tags.
   - Side-by-side comparison for up to 3 packages.
   - Swappable customizable components (hotel room tiers, shared vs private transit, activity passes) with real-time price difference calculations.
6. **Booking & State Machine**:
   - Strict booking state machine: `DRAFT` → `PENDING_PAYMENT` → `CONFIRMED` → `COMPLETED` / `CANCELLED` (invalid transitions rejected).
   - Rejects past travel dates.
   - Itemized price lock guarantee at booking creation time (`lockedPrice`).
   - Unique reference ID (`TM-XXXXXX`).
   - Cancellation with required reason, status history, and notifications.
7. **Payment Gateway**:
   - Pluggable payment gateway interface with Mock Gateway (UPI / Card / Net Banking) and Razorpay test-mode adapter.
   - Idempotency key validation to prevent duplicate charges.
   - Never stores raw card numbers (only masked tokens).
   - Booking transitions to `CONFIRMED` only after successful payment verification.
   - Failed payments keep booking in `PENDING_PAYMENT` allowing seamless retry.
8. **Trip Dashboard**:
   - Upcoming vs. past bookings filter.
   - Download day-wise itinerary as formatted PDF generated server-side with `pdfkit`.
   - Booking status history trail.
9. **Reviews & Ratings**:
   - Rating (1–5 stars) + comments restricted exclusively to verified owners of `COMPLETED` bookings.
   - Average destination rating dynamically recalculated.
   - Edit / delete own reviews; admin can hide/restore with reason.
10. **Admin Console & Audit Log**:
    - Comprehensive dashboard metrics: total travelers, bookings, revenue, destinations, packages.
    - CRUD for destinations and packages with customizable component options.
    - Cannot delete items referenced by existing bookings (clean protection).
    - Status transitions and audit trail logging administrative actions, IP addresses, and timestamps.
11. **Scheduled In-App Notifications**:
    - Notifications for booking created, payment success/failure, cancellations, and trip reminders.
    - Background cron job checks upcoming travel dates and schedules reminders without duplicates.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Lucide Icons, Date-fns, React Hot Toast
- **Backend**: Node.js, Express, Prisma ORM, JWT, Bcrypt, Helmet, CORS, Express-Rate-Limit, Zod, PDFKit, Node-Cron
- **Database**: SQLite (default zero-config local run) / PostgreSQL (via Docker or env)
- **API Docs**: Swagger / OpenAPI 3.0 at `/api/docs`
- **Testing**: Vitest + Supertest

---

## 🚀 Quick Start (Zero-Config Local Run)

### 1. Prerequisites
- Node.js v18+ and npm installed

### 2. Backend Setup
```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Initialize database schema & run seed script
npx prisma db push
node prisma/seed.js

# Start backend server (starts on http://localhost:5000)
npm run dev
# Or: npm start
```

### 3. Frontend Setup
```bash
# Open a new terminal and navigate to client directory
cd client

# Install dependencies
npm install

# Start Vite dev server (starts on http://localhost:5173)
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## 🔑 Demo Credentials

| Role | Email | Password | Permissions |
|------|-------|----------|-------------|
| **Administrator** | `admin@tripmate.com` | `Admin@123` | Full access to Admin Console, Manage Destinations, Packages, Bookings, Reviews, Audit Logs |
| **Traveler** | `user@tripmate.com` | `User@123` | Book packages, create custom itineraries, pay, review completed trips, view dashboard |

*(You can also register a brand new traveler account directly from the UI).*

---

## 🧪 Automated Tests

Run backend tests verifying auth/RBAC, booking state machine transitions, payment idempotency, and group split calculations:

```bash
cd server
npm test
```

All 18 tests across 4 test suites will run and pass:
- `tests/auth.test.js`: Register, login, JWT cookies, wrong credentials, RBAC access control
- `tests/booking.test.js`: Future date validation, PENDING_PAYMENT state, locked price guarantee, valid & invalid state transitions
- `tests/payment.test.js`: Payment processing, booking CONFIRMED transition, idempotency key duplicate check
- `tests/budget.test.js`: Budget validation, group size constraint (≥ 2), itemized estimates, shared/individual cost formulas

---

## 🐳 Docker Deployment

To launch the full stack (PostgreSQL + Express Backend + Nginx Client) with Docker Compose:

```bash
# Build and run containers
docker-compose up --build
```

- Client: http://localhost:5173
- Backend: http://localhost:5000
- Swagger Docs: http://localhost:5000/api/docs

---

## 📡 API Overview

Swagger UI is interactively available at `http://localhost:5000/api/docs`.

### Auth
- `POST /api/auth/register` – Register new user
- `POST /api/auth/login` – Login and set JWT cookie
- `POST /api/auth/logout` – Clear cookie
- `GET /api/auth/me` – Current user profile

### Destinations
- `GET /api/destinations` – List and filter destinations (search, region, budget, rating)
- `GET /api/destinations/:slug` – Destination details, attractions, weather, packages, reviews

### Packages
- `GET /api/packages` – List ready-made packages with filters & sort
- `GET /api/packages/:slug` – Package details with customizable components
- `POST /api/packages/compare` – Compare up to 3 packages side by side
- `POST /api/packages/:id/customize` – Recalculate price difference with swapped component options

### Budget & Itineraries
- `POST /api/itineraries/calculate-budget` – Itemized estimates & group per-person split calculation
- `POST /api/itineraries/generate` – AI / rule-based day-wise itinerary generation
- `POST /api/itineraries` – Save customized itinerary
- `GET /api/itineraries` – User saved itineraries
- `GET /api/itineraries/:id/pdf` – Stream formatted PDF document

### Bookings
- `POST /api/bookings` – Create booking (locks price, sets PENDING_PAYMENT)
- `GET /api/bookings` – Get user bookings (upcoming/past filters)
- `GET /api/bookings/:id` – Booking details and status history
- `PUT /api/bookings/:id/cancel` – Cancel booking with reason
- `PUT /api/bookings/:id/status` – [Admin] Update status with state machine checks

### Payments
- `POST /api/payments` – Process payment with idempotency key
- `GET /api/payments/history` – User payment history

### Reviews
- `POST /api/reviews` – Submit 1-5 star review for completed booking
- `PUT /api/reviews/:id` – Edit own review
- `DELETE /api/reviews/:id` – Delete own review
- `PUT /api/reviews/:id/hide` – [Admin] Hide/restore review with reason

### Admin
- `GET /api/admin/stats` – Dashboard metrics
- `POST /api/admin/destinations` – Create destination
- `PUT /api/admin/destinations/:id` – Update destination
- `DELETE /api/admin/destinations/:id` – Delete destination (rejected if referenced)
- `POST /api/admin/packages` – Create package with components
- `PUT /api/admin/packages/:id` – Update package & discount
- `DELETE /api/admin/packages/:id` – Delete package
- `GET /api/admin/audit-log` – View audit trail
- `GET /api/admin/reviews` – All reviews for moderation
