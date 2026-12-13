# TripMate – Smart Travel Planning and Booking System

## Architecture Plan

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS + React Router v6 |
| Backend | Node.js + Express 4, REST API |
| Auth | JWT in httpOnly cookies, bcrypt, server-side RBAC middleware |
| Database | PostgreSQL (primary) / SQLite (via `DATABASE_PROVIDER=sqlite` env) |
| ORM | Prisma with migrations + seed script |
| AI | Google Gemini API (env `GEMINI_API_KEY`) + rule-based fallback |
| Payments | Mock gateway (UPI/Card/Net Banking) + Razorpay test-mode adapter (`USE_RAZORPAY=true`) |
| Validation | Zod (shared schemas where possible) |
| Testing | Vitest + supertest for backend |
| Docs | Swagger/OpenAPI at `/api/docs` |
| Container | docker-compose.yml (PostgreSQL + server + client) |

---

### Project Structure
```
/
├── PLAN.md
├── README.md
├── docker-compose.yml
├── .env.example
├── client/                      # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/                 # Axios instance, API helpers
│       ├── components/          # Shared UI components
│       │   ├── layout/          # Navbar, Footer, Layout
│       │   ├── ui/              # Button, Input, Card, Modal, etc.
│       │   └── common/          # StarRating, BudgetBar, etc.
│       ├── pages/               # Route-level pages
│       │   ├── Home.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Destinations.jsx
│       │   ├── DestinationDetail.jsx
│       │   ├── Packages.jsx
│       │   ├── PackageDetail.jsx
│       │   ├── PackageCompare.jsx
│       │   ├── BudgetPlanner.jsx
│       │   ├── TripWizard.jsx
│       │   ├── Booking.jsx
│       │   ├── Payment.jsx
│       │   ├── Dashboard.jsx
│       │   ├── SavedTrips.jsx
│       │   ├── Contact.jsx
│       │   └── admin/
│       │       ├── AdminDashboard.jsx
│       │       ├── ManageDestinations.jsx
│       │       ├── ManagePackages.jsx
│       │       ├── ManageBookings.jsx
│       │       ├── ManageReviews.jsx
│       │       └── AuditLog.jsx
│       ├── context/             # AuthContext, NotificationContext
│       ├── hooks/               # useAuth, useDebounce, etc.
│       └── utils/               # formatCurrency, validators, etc.
└── server/
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma
    │   ├── migrations/
    │   └── seed.js
    ├── src/
    │   ├── index.js             # Express app entry
    │   ├── app.js               # Express app setup
    │   ├── config/              # env, cors, swagger
    │   ├── middleware/           # auth, rbac, rateLimiter, validate, errorHandler
    │   ├── routes/              # Route files
    │   ├── controllers/         # Request handlers
    │   ├── services/            # Business logic
    │   ├── validators/          # Zod schemas
    │   ├── utils/               # helpers, pdf, ai
    │   └── jobs/                # Scheduled jobs (trip reminders)
    └── tests/
        ├── auth.test.js
        ├── booking.test.js
        ├── payment.test.js
        └── budget.test.js
```

---

### Database Schema (ER)

```
User (id, email, password, name, phone, role[TRAVELER|ADMIN], avatar, createdAt, updatedAt)
  │
  ├──< SavedItem (id, userId, destinationId?, packageId?, itineraryId?, type[DESTINATION|PACKAGE|ITINERARY])
  ├──< Itinerary (id, userId, title, travelType, budget, groupSize, totalCost, status, createdAt)
  │      └──< ItineraryDay (id, itineraryId, dayNumber, title, activities[JSON], stay, transport, dayCost)
  ├──< Booking (id, bookingRef, userId, packageId?, itineraryId?, destinationId,
  │       travelType, status[DRAFT|PENDING_PAYMENT|CONFIRMED|COMPLETED|CANCELLED],
  │       travelDate, returnDate, travelerCount, roomType, totalPrice, lockedPrice,
  │       cancellationReason, createdAt, updatedAt)
  │      ├──< BookingTraveler (id, bookingId, name, age, gender, idType, idNumber)
  │      ├──< Payment (id, bookingId, amount, method[UPI|CARD|NET_BANKING], status, 
  │      │       transactionId, idempotencyKey, gatewayResponse[JSON], createdAt)
  │      └──< BookingStatusHistory (id, bookingId, fromStatus, toStatus, changedAt, changedBy)
  ├──< Review (id, userId, bookingId, destinationId?, packageId?, rating[1-5], comment,
  │       isHidden, hideReason, createdAt, updatedAt)
  └──< Notification (id, userId, type, title, message, isRead, referenceId, createdAt)

Destination (id, name, slug, description, region, country, image, gallery[JSON],
    attractions[JSON], weather[JSON], rating, reviewCount, startingPrice, isActive, createdAt)
  └──< Package (id, destinationId, title, slug, description, duration, inclusions[JSON],
         exclusions[JSON], basePrice, discountPercent, discountValidUntil, isActive, createdAt)
         └──< PackageComponent (id, packageId, category[ACCOMMODATION|TRANSPORT|ACTIVITY|OTHER],
                name, description, price, isDefault, options[JSON], sortOrder)

AuditLog (id, userId, action, entity, entityId, details[JSON], ipAddress, createdAt)
```

**Key Relationships:**
- User 1──* Booking (places)
- Destination 1──* Package (offers)
- Package 1──* Booking (booked in)
- Booking 1──* Payment (has)
- Booking 1──1 Review (reviewed by owner)
- User 1──* SavedItem
- User 1──* Itinerary
- Booking 1──* BookingStatusHistory

---

### Sprint Plan

#### Sprint 1: Setup, DB Schema, Auth/RBAC
- Initialize monorepo (client + server)
- Prisma schema with all entities, migrations, seed script
- Express app: helmet, CORS, rate-limiter, error handler
- Auth routes: POST /register, POST /login, POST /logout, GET /me
- JWT in httpOnly cookie, bcrypt password hashing
- RBAC middleware: requireAuth, requireRole('ADMIN')
- Frontend: React + Vite + Tailwind scaffold, AuthContext, Login/Register pages, Navbar

#### Sprint 2: Destinations + Search + Saved Items
- CRUD destinations (admin)
- GET /destinations with search (name/keyword), filter (budget, travelType, interests, region)
- GET /destinations/:slug detail with attractions, weather placeholder
- POST /saved-items, DELETE /saved-items/:id, GET /saved-items
- Frontend: Destinations page with filters, DestinationDetail page, save/unsave button

#### Sprint 3: Packages + Comparison
- CRUD packages (admin) with components
- GET /packages with filter/sort (price, duration, destination, travelType)
- GET /packages/:slug detail
- Compare endpoint: POST /packages/compare (up to 3)
- Frontend: Packages list, PackageDetail, Compare page

#### Sprint 4: Budget Planner + Group Split + AI Planner Wizard
- Budget planner API: itemized estimates, over/under indicator
- Group per-person split: shared costs / groupSize + individual costs
- AI itinerary generation: POST /itineraries/generate (Gemini call + fallback)
- Multi-step wizard (6 steps with progress bar, back navigation preserves state)
- Edit itinerary, recalculate costs
- Save itinerary

#### Sprint 5: Package Customization + Booking
- Customize package components (swap options, add/remove)
- Price diff from original
- Create booking: POST /bookings
- Booking state machine (DRAFT → PENDING_PAYMENT → CONFIRMED → COMPLETED → CANCELLED)
- Booking summary, traveler details, date validation
- Unique booking reference (TM-XXXXXX)

#### Sprint 6: Payment + Notifications
- Mock payment gateway with UPI/Card/Net Banking
- Razorpay test-mode adapter
- Idempotency key for payments
- Payment flow: initiate → verify → update booking status
- Notification service: booking confirmed, payment success/failure
- Scheduled job: trip reminders

#### Sprint 7: Dashboard + PDF + Reviews
- My Bookings page with status filters
- Saved Trips view
- Download itinerary as PDF (pdfkit server-side)
- Reviews: create, edit, delete (own, COMPLETED bookings only)
- Average rating aggregation on destinations/packages

#### Sprint 8: Admin Console + Audit Log
- Admin dashboard: stats overview
- Manage destinations, packages (CRUD, activate/deactivate)
- Price/discount changes with effective time
- View/filter all bookings
- Hide/restore reviews with reason
- Audit log: all admin actions, auth failures, price changes, cancellations

#### Sprint 9: Hardening, Tests, Docs, Docker
- Automated tests: auth/RBAC, booking states, payment idempotency, group split
- Swagger/OpenAPI docs at /api/docs
- docker-compose.yml
- .env.example
- README.md with full setup, scripts, demo credentials, API list
- Final integration testing of all flows

---

### API Routes Overview

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | Public | Register user |
| POST | /api/auth/login | Public | Login |
| POST | /api/auth/logout | Auth | Logout |
| GET | /api/auth/me | Auth | Current user |
| GET | /api/destinations | Public | List/search destinations |
| GET | /api/destinations/:slug | Public | Destination detail |
| POST | /api/destinations | Admin | Create destination |
| PUT | /api/destinations/:id | Admin | Update destination |
| DELETE | /api/destinations/:id | Admin | Deactivate destination |
| GET | /api/packages | Public | List packages |
| GET | /api/packages/:slug | Public | Package detail |
| POST | /api/packages/compare | Public | Compare packages |
| POST | /api/packages | Admin | Create package |
| PUT | /api/packages/:id | Admin | Update package |
| POST | /api/packages/:id/customize | Auth | Customize package |
| GET | /api/saved-items | Auth | User's saved items |
| POST | /api/saved-items | Auth | Save item |
| DELETE | /api/saved-items/:id | Auth | Remove saved item |
| POST | /api/budget/calculate | Public | Calculate budget estimate |
| POST | /api/itineraries/generate | Auth | AI generate itinerary |
| GET | /api/itineraries | Auth | User's itineraries |
| GET | /api/itineraries/:id | Auth | Itinerary detail |
| PUT | /api/itineraries/:id | Auth | Edit itinerary |
| DELETE | /api/itineraries/:id | Auth | Delete itinerary |
| POST | /api/bookings | Auth | Create booking |
| GET | /api/bookings | Auth | User's bookings (admin: all) |
| GET | /api/bookings/:id | Auth | Booking detail |
| PUT | /api/bookings/:id/cancel | Auth | Cancel booking |
| PUT | /api/bookings/:id/status | Admin | Update booking status |
| POST | /api/payments | Auth | Initiate payment |
| POST | /api/payments/verify | Auth | Verify payment |
| GET | /api/payments/history | Auth | Payment history |
| POST | /api/reviews | Auth | Create review |
| PUT | /api/reviews/:id | Auth | Edit review |
| DELETE | /api/reviews/:id | Auth | Delete review |
| PUT | /api/reviews/:id/hide | Admin | Hide/restore review |
| GET | /api/notifications | Auth | User notifications |
| PUT | /api/notifications/:id/read | Auth | Mark read |
| GET | /api/admin/stats | Admin | Dashboard stats |
| GET | /api/admin/bookings | Admin | All bookings |
| GET | /api/admin/audit-log | Admin | Audit log |
| GET | /api/admin/reviews | Admin | All reviews |
| GET | /api/itineraries/:id/pdf | Auth | Download itinerary PDF |

---

### Seed Data

**Destinations (8):** Santorini, Bali, Tokyo, Dubai, Goa, Manali, Jaipur, Kerala
- Each with INR prices, region, country, attractions, starting price
- 2-3 packages per destination (budget, standard, premium tiers)

**Users:**
- Admin: admin@tripmate.com / Admin@123 (ADMIN role)
- Demo: user@tripmate.com / User@123 (TRAVELER role)

---

### Key Design Decisions

1. **State Machine:** Booking status transitions enforced server-side; invalid transitions return 400.
2. **Price Locking:** Price is captured at booking creation time and never changes.
3. **Idempotency:** Payment requests carry an idempotency key; duplicate keys return the original result.
4. **AI Fallback:** If GEMINI_API_KEY is missing or the call fails, use a deterministic rule-based itinerary generator based on destination attractions and budget.
5. **Payment Gateway Interface:** Abstract `PaymentGateway` interface with `MockGateway` (default) and `RazorpayGateway` implementations, selected via env flag.
6. **PDF Generation:** Server-side via pdfkit; streamed to client.
7. **Notifications:** In-app only; stored in DB; trip reminders via node-cron scheduled job.
8. **SQLite Mode:** Set `DATABASE_PROVIDER=sqlite` in env; Prisma switches datasource; migrations work for both.
