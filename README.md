# TicketHub — Enterprise Ticket Booking System
## Full-Stack DBMS Academic Project & Production-Ready Platform

[![MySQL 8.0](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=flat&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-000000?style=flat&logo=express&logoColor=white)](https://expressjs.com/)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Security: Helmet & Rate Limited](https://img.shields.io/badge/Security-Helmet_%26_Rate_Limited-green?style=flat&logo=shield)](https://helmetjs.github.io/)
[![Tests Passing](https://img.shields.io/badge/Tests-35%2F35_Passing-brightgreen?style=flat&logo=checkmarx)](https://github.com/)

---

## Executive Summary

**TicketHub** is a full-stack, enterprise-grade ticket booking platform developed as an academic Database Management Systems (DBMS) project. It is engineered with commercial standards, incorporating an **ACID-compliant relational database engine**, **pessimistic row-level locking** (`SELECT ... FOR UPDATE`), a **5-minute atomic temporary hold system**, **cryptographic payment verification**, **digital QR ticket issuance**, and a **real-time administrative intelligence dashboard**.

The application models physical entertainment venues across four core categories: **Movies**, **Concerts**, **Sports**, and **College Fests**.

---

## Academic Design & DBMS Highlights

### 1. Peter Chen Notation (1976) ER Model
- Standalone vector diagram: [`er_diagram.svg`](er_diagram.svg)
- Interactive exploration dashboard: [`er_diagram.html`](er_diagram.html)
- Comprehensive DBMS Academic Report: [`docs/DBMS_PROJECT_REPORT.md`](docs/DBMS_PROJECT_REPORT.md)

### 2. Normalization (3NF / BCNF)
- **1NF**: Atomic attributes across all entities; no repeating groups. Multi-seat reservations and bookings use composite primary keys in bridge tables `reservation_seats(reservation_id, event_seat_id)` and `booking_seats(booking_id, event_seat_id)`.
- **2NF**: Zero partial functional dependencies. In bridge tables, all non-key attributes (`price`) depend strictly on the complete composite primary key.
- **3NF & BCNF**: Zero transitive dependencies. All determinants are superkeys. Venue details are isolated in `venue`; customer profiles are isolated in `user`.

### 3. Critical Relational Architecture Rules
1. **No Direct USER -> BOOKING Relationship**:  
   The user maps strictly through `RESERVATION` (`BOOKING -> RESERVATION -> USER`). This guarantees by relational constraint that no booking can exist without originating from an authenticated 5-minute atomic hold.
2. **1 : 0..1 Multiplicity (RESERVATION -> BOOKING)**:  
   A temporary reservation converts into at most 1 confirmed booking. Abandoned holds cleanly expire and release seats back to the available pool.
3. **1 : M Payment Retry Resilience**:  
   Multiple payment attempts map to a single booking ID in the `payment` table, allowing retry upon OTP or gateway failure without releasing the customer's reserved seats.
4. **1 Ticket per Booked Seat Binding**:  
   Each physical ticket maps uniquely to one seat instance via `UNIQUE (booking_id, event_seat_id)`.

---

## Core Features Across Phases

### Customer Discovery & Authentication (Phase 1)
- **Visual Identity**: Clean white canvas, deep navy headings (`#0B192C`), electric blue accent (`#2563EB`), generous whitespace, and responsive card layouts.
- **Dynamic Homepage**: Location selector (`Mysuru`, `Bengaluru`), hero photography carousel, category filter pills, trending showcase, and live city events.
- **Multi-Facet Search & Filter**: Real-time keyword search (title, venue, city), category filters, date range pickers, and price/date sorting.
- **Event Details**: Venue address, showtime, starting price, live available seat counter, tabbed information, and dynamic seat tiers.
- **Secure Authentication**: Salted `bcryptjs` password hashing (10 rounds), signed JWT tokens, and customer profile management.

### Commercial Booking Engine (Phase 2)
- **2D Interactive Seat Map**: Curved physical auditorium orientation, 7 Rows (A–G) and 8 Columns (56 seats), categorized into **VIP** (₹1500), **PREMIUM** (₹999), and **REGULAR** (₹499).
- **Concurrency Control**: InnoDB row-level locking (`SELECT ... FOR UPDATE`) preventing double-booking under concurrent access.
- **5-Minute Temporary Hold**: Exact server-side expiry timestamp using MySQL `DATE_ADD(NOW(), INTERVAL 5 MINUTE)` to prevent client timezone drift.
- **Dual-Layer Auto-Release**: Background worker running every 30 seconds plus on-demand sweeps before reservation queries.
- **Synchronized Checkout**: Live synchronized countdown timer matching server-side reservation expiry.
- **Payment Gateway & Simulator**: Dual-mode payment processing (Razorpay test mode + built-in interactive simulator) with cryptographic HMAC-SHA256 signature verification.
- **Digital QR Tickets**: High-resolution Base64 QR code generation containing unique cryptographically verified tokens (`THB-TKT-*`).
- **Gate Entry Scanner**: Public/staff gate scanner endpoint (`/api/bookings/tickets/verify/:qrCode`) validating ticket status, attendee name, and assigned seat.
- **Customer My Bookings**: 2-column dashboard with **Upcoming**, **Past**, and **Cancelled** tabs, printable entry passes, and booking cancellation with atomic seat release.

### Security Hardening & Admin Suite (Phase 3)
- **HTTP Security Headers**: Complete integration of `helmet` with custom cross-origin resource policy.
- **Multi-Tier Rate Limiting**: `express-rate-limit` protecting authentication routes (50 requests/15m) and payment operations (60 requests/15m) against brute-force attacks.
- **Production Error Sanitization**: Centralized error middleware masking internal MySQL error codes, table names, and stack traces when running in production.
- **Environment Boot Validation**: Startup validator checking critical database credentials and JWT keys before opening ports.
- **Administrative Intelligence Dashboard**:
  - Live KPIs: Total Bookings, Gross Revenue (₹), Active Events, Registered Users.
  - Revenue distribution by category and live recent transaction stream.
  - **Event Management**: Create, edit, and cancel events with automated 56-seat tiered grid generation.
  - **Venue Management**: Venue capacity and city mapping.
  - **Audit Trails**: Full searchable customer bookings and payment transaction ledgers.
  - **User Directory**: Directory of registered customer and administrator accounts.

---

## Visual References & UI Specifications

The UI was crafted directly against commercial design specifications in `design_references/`:

| Mockup Screen | Page in Code | Description |
| :--- | :--- | :--- |
| **Screen 1 & 2** | [`HomePage.jsx`](frontend/src/pages/HomePage.jsx) | Commercial homepage, hero carousel, category pills, trending cards |
| **Screen 3** | [`EventDetailsPage.jsx`](frontend/src/pages/EventDetailsPage.jsx) | Event banner, venue info, pricing tiers, "Book Tickets" CTA |
| **Screen 4** | [`SeatSelectionPage.jsx`](frontend/src/pages/SeatSelectionPage.jsx) | Interactive 2D seat matrix (A-G rows), stage curve, tiered pricing |
| **Screen 5** | [`CheckoutPage.jsx`](frontend/src/pages/CheckoutPage.jsx) | 5-minute countdown timer, order summary, UPI/Card simulator |
| **Screen 6** | [`BookingConfirmationPage.jsx`](frontend/src/pages/BookingConfirmationPage.jsx) | Confirmed booking celebration, scannable QR ticket passes |
| **Screen 7** | [`MyBookingsPage.jsx`](frontend/src/pages/MyBookingsPage.jsx) | Customer dashboard, upcoming/past tabs, cancellation with seat release |
| **Screen 8 & 9** | [`AdminDashboardPage.jsx`](frontend/src/pages/admin/AdminDashboardPage.jsx) | Dark navy sidebar, live KPIs, category breakdown, event CRUD |

---

## Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Lucide React Icons |
| **Backend** | Node.js (v18+), Express.js 4.21, `mysql2/promise`, `bcryptjs`, `jsonwebtoken` |
| **Security** | `helmet` (HTTP headers), `express-rate-limit` (brute-force defense), CORS |
| **Database** | MySQL 8.0+ (InnoDB storage engine, B-Tree indexes, Foreign Key constraints) |
| **Ticketing** | `qrcode` (Base64 data URLs), SHA-256 cryptographic ticket tokens |
| **Payments** | Razorpay Test API + Interactive Developer Simulator |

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
├── docs/
│   └── DBMS_PROJECT_REPORT.md       # Comprehensive 40-page academic report
├── database/
│   ├── phase2_migration.sql          # Additive migrations (role, razorpay cols)
│   └── seed_data.sql                 # Venues, events, customer accounts, and seats
├── design_references/
│   ├── TicketHub Booking System UI Mockup.png
│   ├── concert_reference.jpg
│   ├── movie_reference.jpg
│   ├── sports_reference.jpg
│   └── collegefest_reference.jpg
├── backend/
│   ├── .env.example                  # Sanitized environment template
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js                     # Express app with Helmet & Rate Limiting
│   ├── test_suite.js                 # Phase 1 test suite (14 tests)
│   ├── phase2_test_suite.js          # Phase 2 test suite (17 tests)
│   ├── phase3_test_suite.js          # Phase 3 master test suite (35 tests)
│   ├── config/
│   │   └── db.js                     # MySQL connection pool
│   ├── controllers/
│   │   ├── adminController.js        # KPIs, Event/Venue CRUD, Bookings audit
│   │   ├── authController.js         # Register, Login, Profile
│   │   ├── bookingController.js      # My Bookings, Cancellation, QR scanner
│   │   ├── eventController.js        # Catalog, search, filters
│   │   ├── paymentController.js      # Orders, verification, simulator, retries
│   │   ├── seatController.js         # 2D grid, 5-minute atomic reservation
│   │   └── venueController.js        # Venues listing
│   ├── middleware/
│   │   ├── adminAuth.js              # RBAC guard for role = 'admin'
│   │   ├── auth.js                   # JWT Bearer token validator
│   │   └── errorHandler.js           # Production error sanitizer
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── seatRoutes.js
│   │   └── venueRoutes.js
│   └── services/
│       ├── reservationCleanup.js     # 30-second automated seat release cron
│       └── ticketService.js          # QR code generation & token cryptography
└── frontend/
    ├── .env.example
    ├── vercel.json                   # Vercel SPA routing configuration
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    ├── public/
    │   └── images/events/            # High-resolution licensed photography
    └── src/
        ├── App.jsx                   # Central route registry (Customer + Admin)
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── CategoryBar.jsx
        │   ├── EventCard.jsx
        │   ├── Footer.jsx
        │   ├── HeroCarousel.jsx
        │   ├── Navbar.jsx            # City selector, search, role-based nav
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── layouts/
        │   ├── AdminLayout.jsx       # Dark navy admin sidebar & role guard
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
            └── api.js                # Centralized API fetch wrapper
```

---

## Setup & Running Instructions

### Prerequisites
- **Node.js**: v18.0 or higher
- **MySQL Server**: v8.0 or higher
- **Git**

### 1. Database Initialization
```bash
# Log in to MySQL CLI
mysql -u root -p

# Create database and source schemas
CREATE DATABASE ticket_booking;
USE ticket_booking;

SOURCE schema.sql;
SOURCE database/phase2_migration.sql;
SOURCE database/seed_data.sql;
```

### 2. Backend Setup
```bash
cd backend

# Create your .env file
cp .env.example .env

# Configure your database credentials in backend/.env:
# PORT=5000
# DB_HOST=127.0.0.1
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=your_mysql_password
# DB_NAME=ticket_booking
# JWT_SECRET=your_jwt_secret_key

# Install dependencies
npm install

# Start backend server
node server.js
```
The API listens at `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend

# Create frontend environment file
cp .env.example .env

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Open your browser at `http://localhost:5173`.

---

## Default Seed Accounts

| Account Type | Email Address | Password | Role | Access Permissions |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `rahul@example.com` | `Password123!` | `customer` | Event browsing, seat selection, checkout, My Bookings, cancellation |
| **Administrator** | `admin@tickethub.com` | `Admin123!` | `admin` | Full admin suite, live analytics, Event CRUD, Venue CRUD, audits |

---

## Automated Test Suites

Execute the comprehensive automated test suites covering all 35 required scenarios:

```bash
# 1. Run Master Phase 3 Test Suite (35 tests covering Security, Auth, Concurrency, Gate Scanner, Admin)
npm run test:phase3

# 2. Run Phase 2 Test Suite (17 tests covering seat holds, payment simulation, cancellation)
npm run test:phase2

# 3. Run Phase 1 Test Suite (14 tests covering database connectivity, filters, JWT)
npm run test:backend
```

**Grand Total:** **35 / 35 Passing** on the Master Phase 3 Suite (100% pass rate).

---

## Production Deployment Preparation

The project is pre-configured for zero-friction cloud deployment:

### Architecture
- **Frontend**: [Vercel](https://vercel.com/) (Single Page Application with [`frontend/vercel.json`](frontend/vercel.json) rewrites)
- **Backend**: [Railway](https://railway.app/) / [Render](https://render.com/) (Node.js runtime with `node server.js`)
- **Database**: Managed MySQL 8.0 (Railway MySQL, Aiven, or PlanetScale)

### Deployment Steps
1. **Database**: Create a hosted MySQL 8 database, run `schema.sql`, `database/phase2_migration.sql`, and `database/seed_data.sql`.
2. **Backend**:
   - Connect repository to Railway/Render with root directory `backend/`.
   - Set environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL=https://your-frontend.vercel.app`.
   - Start command: `node server.js`.
3. **Frontend**:
   - Connect repository to Vercel with root directory `frontend/`.
   - Set environment variable: `VITE_API_URL=https://your-backend.railway.app/api`.
   - Build command: `npm run build`; Output directory: `dist`.

---

## License & Academic Attribution
Developed as an academic DBMS project under Peter Chen Notation and 3NF/BCNF relational modeling guidelines. All reference mockups and assets belong to their respective copyright holders.
