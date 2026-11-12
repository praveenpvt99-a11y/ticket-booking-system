# Ticket Booking System — Full-Stack DBMS Project
## TicketHub Platform

**Domain**: Concerts, College Events, Movies, Sports  
**Notation**: Peter Chen Notation (1976)  
**Normalization**: 3NF / BCNF  
**Database**: MySQL 8.0+ (`ticket_booking`)  
**Architecture**: 3-Tier Enterprise Web Application (React + Vite + Express + MySQL)  

---

## Files & Artifacts Included

- `er_diagram.svg`: Full standalone high-resolution Chen ER Diagram (Vector SVG format, printable/scalable).
- `er_diagram.html`: Interactive web dashboard with zoom/pan, export to SVG/PNG, symbol legend, entity dictionary, relational schemas, booking workflow, and college viva defense guide.
- `schema.sql`: Production SQL DDL script (PostgreSQL/MySQL) with primary keys, composite keys, foreign keys, unique constraints, and performance indexes.
- `generate_diagram.py`: Python script used to mathematically calculate coordinates and render the planar Chen ER diagram.
- `build_html_presentation.py`: Python script that compiles the interactive presentation.
- `design_references/`: UI/UX design references and TicketHub mockup specification.
- `database/`: Database seed scripts and migrations.
- `backend/`: Modular Node.js / Express.js REST API with MySQL connection pool, bcrypt, and JWT authentication.
- `frontend/`: Premium commercial-grade customer web portal built with React, Vite, Tailwind CSS, and Lucide React.

---

## Academic Design Highlights

1. **Strict Chen Notation Compliance**:
   - Entities: Rectangles (Light Blue `#E0F2FE` with Blue borders)
   - Bridge / Associative Entities: Rectangles with Composite Primary Keys
   - Relationships: Diamonds (Light Purple `#F3E8FF` with Purple borders)
   - Attributes: Ovals with dark borders
   - Primary Keys: Solidly underlined
   - Composite Keys: All component attributes underlined in bridge tables

2. **No Direct USER–BOOKING Relationship**:
   - In accordance with enterprise ticketing standards, the user is identified exclusively through `RESERVATION` (`BOOKING -> RESERVATION -> USER`). This guarantees every booking originates from an active 5-minute hold lock.

3. **1 : 0..1 Multiplicity**:
   - A reservation converts into at most 1 confirmed booking. If the 5-minute temporary hold expires before payment completes, 0 bookings are generated.

4. **1 : M Payment Retry Resilience**:
   - Multiple payment attempts can be recorded per booking to handle gateway failures, OTP timeouts, and card retries.

5. **1 Ticket per Booked Seat Binding**:
   - Each ticket maps uniquely to one seat instance via `UNIQUE (booking_id, event_seat_id)`.

---

## Phase 1 Implementation Summary

Phase 1 establishes the foundational architecture and complete customer discovery and authentication experience:

### 1. Database & Connectivity
- Connected directly to the existing MySQL `ticket_booking` database.
- Uses all 10 relational tables: `user`, `venue`, `event`, `event_seat`, `reservation`, `reservation_seats`, `booking`, `booking_seats`, `payment`, `ticket`.
- Enriched event data covering 4 primary categories: **Movies**, **Concerts**, **Sports**, and **College Fests** across venues in Mysuru and Bengaluru.
- Parameterized SQL queries with `mysql2/promise` connection pooling.

### 2. Backend REST API (`/backend`)
- **Authentication**:
  - `POST /api/auth/register` — Registers new customers with password hashing (`bcryptjs`, 10 salt rounds) and issues JWT.
  - `POST /api/auth/login` — Authenticates email and password against `user.password_hash`, returns signed JWT.
  - `GET /api/auth/me` — Protected endpoint returning authenticated user identity.
  - `PUT /api/auth/profile` — Protected endpoint updating customer profile info in MySQL.
- **Events & Discovery**:
  - `GET /api/events` — Comprehensive search and multi-facet filtering (search keyword, category, city, date range, sorting by price/date/popularity, pagination). Computes starting price and available seat counts dynamically from `event_seat`.
  - `GET /api/events/:id` — Full event details with joined venue information and seat tier pricing breakdowns.
  - `GET /api/events/meta/trending` — Top featured events for the homepage hero carousel and trending carousel.
  - `GET /api/events/meta/categories` — Real-time event counts grouped by category.
  - `GET /api/events/meta/cities` — Distinct venue cities with active event counts.
- **Venues**:
  - `GET /api/venues` — Lists venues, addresses, and capacity.
  - `GET /api/venues/:id` — Specific venue details and scheduled events.
- **System**:
  - `GET /api/health` — Service health check.

### 3. Frontend Customer Web Portal (`/frontend`)
- Designed precisely after `TicketHub Booking System UI Mockup.png` in `design_references/`.
- **Visual Identity**:
  - Clean white canvas (`bg-white`), deep navy headings (`text-navy-900`), electric blue accent (`text-brand-600`, `bg-brand-600`), modern typography (`Inter`), generous whitespace, and subtle elevation cards.
- **Homepage**:
  - Sticky navigation bar with TicketHub logo, location selector dropdown (`Mysuru`, `Bengaluru`), navigation links, live search, and customer profile dropdown.
  - Interactive **Hero Carousel** showcasing high-resolution event photography with date/venue badges and "Book Tickets" call to action.
  - **Category Quick-Nav Cards**: Movies, Concerts, Sports, College Fests, and All Events.
  - **Trending Events** showcase.
  - **Recommended Events** personalized to the user's selected location.
  - Platform guarantees highlighting the 5-minute atomic seat lock and verified QR ticketing.
  - Comprehensive footer with category navigation, database architecture summary, and copyright.
- **Explore Events Page**:
  - Real-time search by title, description, venue, and city.
  - Left-hand filter sidebar with category selectors, city dropdown, and "From" / "To" date range pickers.
  - Sort controls (Popularity, Date Earliest/Latest, Price Low-High/High-Low, Title A-Z).
  - Responsive card grid, loading skeleton cards, and empty search fallback states.
- **Event Details Page**:
  - Large cover image with category badge.
  - Metadata panel: Date, start time, venue address, city, minimum starting price, and live available seat count.
  - Tabbed information system: **About Event**, **Venue Details**, and **Terms & Info**.
  - Pricing tiers summary (e.g. VIP, Premium, Regular).
  - "Book Tickets" CTA with clear upcoming Phase 2 seat-selection workflow preview.
- **Customer Authentication & Profile**:
  - Dedicated **Sign In** and **Registration** pages with client-side and server-side validation.
  - **Profile Management**: View account information, edit full name and phone number.
  - **My Bookings**: Customer booking management portal with Upcoming, Past, and Cancelled tabs.

---

## Phase 2 Implementation Summary

Phase 2 builds the complete commercial booking engine and administrator management suite:

### 1. Interactive 2D Seat Selection (`/events/:id/seats`)
- 2D auditorium seat grid mapping Rows A to G and Columns 1 to 8 (56 seats per screen/hall).
- Real-time availability fetched from `event_seat` with tiered categories:
  - **VIP** (Rows A–B, ₹1500)
  - **PREMIUM** (Rows C–D, ₹999)
  - **REGULAR** (Rows E–G, ₹499)
- Physical curved stage/screen orientation indicator.
- Interactive seat status states: Available, Selected, Reserved/Hold, Booked.
- Dynamic subtotal calculation and 8-seat maximum selection cap per booking.

### 2. Five-Minute Atomic Reservation Engine & Concurrency Control
- ACID-compliant InnoDB transactions with row-level pessimistic locking (`SELECT ... FOR UPDATE`).
- Double-booking prevention: If any requested seat is already held or booked, transaction rolls back with HTTP 409 Conflict.
- Server-side 5-minute expiry timestamp set using MySQL `DATE_ADD(NOW(), INTERVAL 5 MINUTE)` to prevent client timezone drift.
- Dual-layer automatic seat release:
  - Background periodic sweeper running every 30 seconds (`reservationCleanup.js`).
  - Lazy on-demand sweep before seat queries and reservation holding.

### 3. Payment Integration & Cryptographic Verification
- Dual-mode gateway architecture: Production Razorpay API integration + Interactive Development Payment Simulator.
- Pre-payment pending booking initialization in `booking` and `booking_seats` adhering to foreign key constraints.
- Synchronized frontend checkout countdown timer matching server-side reservation expiry.
- Cryptographic verification validating HMAC-SHA256 signature (`razorpay_signature`) or simulator verification token.
- Atomic state transition upon payment verification: `payment` -> SUCCESS, `booking` -> CONFIRMED, `reservation` -> CONVERTED, `event_seat` -> BOOKED.
- 1:M retry tracking: Failed payment attempts are logged in `payment` table while keeping the reservation hold active for customer retry.
- Idempotency guard: Replaying payment verification returns success without duplicate ticket or payment creation.

### 4. Booking Confirmation & Digital QR Tickets (`/booking-confirmation/:bookingId`)
- Order confirmation screen with booking reference (`THB00000X`), venue, date/time, and seat badges.
- Individual encrypted QR code ticket generation using `qrcode` library into scannable Base64 data URLs.
- Print / Download PDF passes with dedicated print styles.
- Gate scanner verification endpoint (`/api/bookings/verify-ticket/:token`) for entry validation.

### 5. Customer "My Bookings" & Cancellation (`/my-bookings`)
- 2-column commercial customer dashboard with tabbed filtering (**Upcoming**, **Past**, **Cancelled**).
- "View Tickets" modal displaying individual QR codes.
- Cancellation policy engine: Cancel bookings before showtime with transaction releasing `event_seat` records back to `AVAILABLE`.

### 6. Administrative Dashboard & Management Engine (`/admin`)
- Role-based authorization (`adminAuth.js`) restricting access to users with `role = 'admin'`.
- Dark navy sidebar navigation matching the project UI mockup.
- **KPI Metrics**: Real-time cards for Total Bookings, Gross Revenue (₹), Active Events, and Registered Users.
- **Visual Analytics**: Revenue by Category distribution and recent bookings feed.
- **Event Management (`/admin/events`)**: Complete Event CRUD with automatic 7x8 (56-seat) tiered matrix generation.
- **Venue Management (`/admin/venues`)**: Venue CRUD with capacity and city mapping.
- **Booking Auditing (`/admin/bookings`)**: Search and filter all customer transactions.
- **Payment Auditing (`/admin/payments`)**: Gateway order IDs, payment IDs, and transaction states.
- **User Directory (`/admin/users`)**: Searchable customer and administrator accounts.

---

## Setup & Running Instructions

### Prerequisites
- Node.js (v18.0+)
- MySQL Server 8.0+ running locally or remotely.

### 1. Database Setup
```bash
# Log in to MySQL and create the database
mysql -u root -p
CREATE DATABASE ticket_booking;
USE ticket_booking;

# Execute foundational schema
SOURCE schema.sql;

# Apply Phase 2 additive migrations and seed data
SOURCE database/phase2_migration.sql;
SOURCE database/seed_data.sql;
```

### 2. Backend Configuration & Startup
```bash
# Navigate to backend directory
cd backend

# Create your .env file from the example
cp .env.example .env

# Configure your database credentials in backend/.env:
# PORT=5000
# DB_HOST=127.0.0.1
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=your_mysql_password
# DB_NAME=ticket_booking
# JWT_SECRET=your_secret_key

# Install dependencies (if not already installed)
npm install

# Start backend server
node server.js
```
The backend server runs at `http://localhost:5000`.

### 3. Frontend Startup
```bash
# Navigate to frontend directory in a new terminal
cd frontend

# Create your .env file from the example
cp .env.example .env

# Install dependencies (if not already installed)
npm install

# Start the Vite development server
npm run dev
```
Open your browser and navigate to:
`http://localhost:5173`

### 4. Default Seed Accounts

| Account Type | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Customer** | `rahul@example.com` | `Password123!` | `customer` |
| **Administrator** | `admin@tickethub.com` | `Admin123!` | `admin` |

### 5. Run Automated Test Suites
```bash
# Run Phase 1 Foundation Test Suite (14 tests)
node backend/test_suite.js

# Run Phase 2 Booking Engine & Admin Test Suite (17 tests)
node backend/phase2_test_suite.js
```
Total: **31 automated tests passing** (0 failures).

---

## Project Structure

```
ticket-booking-system/
├── .gitignore
├── package.json
├── README.md
├── schema.sql
├── er_diagram.html
├── er_diagram.svg
├── generate_diagram.py
├── build_html_presentation.py
├── database/
│   ├── phase2_migration.sql
│   └── seed_data.sql
├── design_references/
│   ├── TicketHub Booking System UI Mockup.png
│   ├── concert_reference.jpg
│   ├── movie_reference.jpg
│   ├── sports_reference.jpg
│   └── collegefest_reference.jpg
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   ├── test_suite.js
│   ├── phase2_test_suite.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── eventController.js
│   │   ├── paymentController.js
│   │   ├── seatController.js
│   │   └── venueController.js
│   ├── middleware/
│   │   ├── adminAuth.js
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── seatRoutes.js
│   │   └── venueRoutes.js
│   └── services/
│       ├── reservationCleanup.js
│       └── ticketService.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    ├── public/
    │   └── images/
    │       └── events/
    │           ├── concert.jpg
    │           ├── movie.jpg
    │           ├── sports.jpg
    │           └── collegefest.jpg
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── CategoryBar.jsx
        │   ├── EventCard.jsx
        │   ├── Footer.jsx
        │   ├── HeroCarousel.jsx
        │   ├── Navbar.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── layouts/
        │   ├── AdminLayout.jsx
        │   └── MainLayout.jsx
        ├── pages/
        │   ├── BookingConfirmationPage.jsx
        │   ├── CheckoutPage.jsx
        │   ├── EventDetailsPage.jsx
        │   ├── ExplorePage.jsx
        │   ├── HomePage.jsx
        │   ├── LoginPage.jsx
        │   ├── MyBookingsPage.jsx
        │   ├── ProfilePage.jsx
        │   ├── RegisterPage.jsx
        │   ├── SeatSelectionPage.jsx
        │   └── admin/
        │       ├── AdminBookingsPage.jsx
        │       ├── AdminDashboardPage.jsx
        │       ├── AdminEventsPage.jsx
        │       ├── AdminPaymentsPage.jsx
        │       ├── AdminUsersPage.jsx
        │       └── AdminVenuesPage.jsx
        └── services/
            └── api.js
```

---

## Phase Roadmap

- **Phase 1 (Completed)**: Foundation, Database Integration, Express REST API, JWT Authentication, Customer Portal, Homepage, Event Discovery, Event Details, Profile.
- **Phase 2 (Completed)**: Interactive Seat Map Selection, 5-minute atomic hold lock (`RESERVATION` & `RESERVATION_SEATS`), Checkout & Payment Simulator, Booking Confirmation, QR E-Tickets (`BOOKING` & `TICKET`), Customer My Bookings & Cancellation, Admin Dashboard, Event CRUD with auto-grid, Venues, Audits.
- **Phase 3 (Upcoming)**: Real-time WebSockets for live seat synchronization, Email/SMS notifications, Advanced analytics and revenue reporting.
