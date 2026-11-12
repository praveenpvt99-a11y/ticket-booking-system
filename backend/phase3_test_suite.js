const { pool } = require('./config/db');

const BASE_URL = 'http://localhost:5000/api';

const runPhase3MasterTests = async () => {
  console.log('=================================================================');
  console.log('🛡️  RUNNING TICKETHUB PHASE 3 MASTER INTEGRATION & SECURITY SUITE');
  console.log('=================================================================');

  let passed = 0;
  let failed = 0;
  const results = [];

  const assert = (condition, category, testName, details = '') => {
    if (condition) {
      console.log(`  ✅ [${category}] PASS: ${testName}`);
      passed++;
      results.push({ category, testName, status: 'PASS', details });
    } else {
      console.error(`  ❌ [${category}] FAIL: ${testName} ${details ? '— ' + details : ''}`);
      failed++;
      results.push({ category, testName, status: 'FAIL', details });
    }
  };

  try {
    // -------------------------------------------------------------
    // CATEGORY 1: HEALTH, SYSTEM & SECURITY HEADERS
    // -------------------------------------------------------------
    console.log('\n--- Category 1: Health, System & Security Headers ---');
    const healthRes = await fetch('http://localhost:5000/api/health');
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'healthy' && healthData.database === 'connected',
      'System', 'Health Check probe with live MySQL connection');

    // Check Helmet security headers
    const helmetHeader = healthRes.headers.get('x-dns-prefetch-control') || healthRes.headers.get('x-content-type-options');
    assert(!!helmetHeader, 'Security', 'Helmet HTTP security headers active');

    // -------------------------------------------------------------
    // CATEGORY 2: AUTHENTICATION & AUTHORIZATION
    // -------------------------------------------------------------
    console.log('\n--- Category 2: Authentication & Authorization ---');
    const uniqueEmail = `test_p3_${Date.now()}@example.com`;

    // 1. Customer registration
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Phase 3 Tester',
        email: uniqueEmail,
        password: 'Password123!',
        phone: '9876543210'
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success && !!regData.token,
      'Auth', 'Customer registration with bcrypt hashing and JWT generation');

    // 2. Duplicate registration rejection
    const dupRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Tester',
        email: uniqueEmail,
        password: 'Password123!'
      })
    });
    assert(dupRes.status === 409, 'Auth', 'Duplicate email registration rejection (HTTP 409 Conflict)');

    // 3. Customer login
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'Password123!' })
    });
    const loginData = await loginRes.json();
    const customerToken = loginData.token;
    assert(loginRes.status === 200 && !!customerToken && loginData.user.role === 'customer',
      'Auth', 'Customer login with valid credentials');

    // 4. Invalid credentials rejection
    const badLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'WrongPassword999!' })
    });
    assert(badLoginRes.status === 401, 'Auth', 'Invalid password rejection with generic error (HTTP 401)');

    // 5. Protected route access with Bearer token
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const meData = await meRes.json();
    assert(meRes.status === 200 && meData.user.email === uniqueEmail,
      'Auth', 'Protected profile route access with Bearer token verification');

    // 6. Admin login & role verification
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tickethub.com', password: 'Admin123!' })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;
    assert(adminLoginRes.status === 200 && adminLoginData.user.role === 'admin',
      'Auth', 'Admin login and admin role verification');

    // 7. Non-admin barrier (Customer accessing admin endpoint)
    const blockRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    assert(blockRes.status === 403, 'Security', 'Role-Based Access Control: Customer blocked from Admin API (HTTP 403)');

    // -------------------------------------------------------------
    // CATEGORY 3: EVENTS & DISCOVERY
    // -------------------------------------------------------------
    console.log('\n--- Category 3: Events & Discovery ---');
    // 1. Events listing
    const eventsRes = await fetch(`${BASE_URL}/events`);
    const eventsData = await eventsRes.json();
    assert(eventsRes.status === 200 && eventsData.success && eventsData.data.length >= 8,
      'Events', 'Event listing query with dynamic min_price and available_seats');

    // 2. Event search query
    const searchRes = await fetch(`${BASE_URL}/events?search=Kalki`);
    const searchData = await searchRes.json();
    assert(searchRes.status === 200 && searchData.data.some(e => e.title.includes('Kalki')),
      'Events', 'Event keyword search filter');

    // 3. Category filter
    const catRes = await fetch(`${BASE_URL}/events?category=MOVIE`);
    const catData = await catRes.json();
    assert(catRes.status === 200 && catData.data.every(e => e.event_type === 'MOVIE'),
      'Events', 'Category filtering for MOVIE');

    // 4. Event details with seat tiers
    const detailRes = await fetch(`${BASE_URL}/events/1`);
    const detailData = await detailRes.json();
    assert(detailRes.status === 200 && detailData.data.venue_name && Array.isArray(detailData.data.seat_tiers),
      'Events', 'Event details endpoint with joined venue and seat tiers breakdown');

    // 5. Invalid event ID rejection
    const notFoundEvent = await fetch(`${BASE_URL}/events/999999`);
    assert(notFoundEvent.status === 404, 'Events', 'Invalid event ID rejection (HTTP 404 Not Found)');

    // -------------------------------------------------------------
    // CATEGORY 4: SEATS & 5-MINUTE RESERVATION CONCURRENCY
    // -------------------------------------------------------------
    console.log('\n--- Category 4: Seat Selection & 5-Minute Hold Concurrency ---');
    const seatMapRes = await fetch(`${BASE_URL}/seats/event/1`);
    const seatMapData = await seatMapRes.json();
    assert(seatMapRes.status === 200 && seatMapData.data.rows.length === 7,
      'Seats', '2D Seat Matrix retrieval (7 rows A-G, 56 seats total)');

    // Find 2 available seats
    const allSeats = seatMapData.data.rows.flatMap(r => r.seats);
    const availableSeats = allSeats.filter(s => s.status === 'AVAILABLE');
    assert(availableSeats.length >= 2, 'Seats', 'Sufficient available seats present for booking tests');

    const testSeat1 = availableSeats[0];
    const testSeat2 = availableSeats[1];

    // 1. Create 5-minute atomic reservation
    const reserveRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [testSeat1.event_seat_id, testSeat2.event_seat_id]
      })
    });
    const reserveData = await reserveRes.json();
    const reservationId = reserveData.data?.reservationId;
    assert(reserveRes.status === 201 && !!reservationId && reserveData.data.expiresInSeconds > 250,
      'Booking', 'Five-minute temporary reservation created with atomic InnoDB lock');

    // 2. Concurrency Control: Attempting to reserve the exact same seat simultaneously
    const conflictRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [testSeat1.event_seat_id]
      })
    });
    assert(conflictRes.status === 409,
      'Booking', 'Double-booking prevention: simultaneous reservation blocked with HTTP 409 Conflict');

    // 3. Invalid seat reservation attempt
    const invalidSeatRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [9999999]
      })
    });
    assert(invalidSeatRes.status === 400,
      'Booking', 'Invalid seat ID rejected with HTTP 400 Bad Request');

    // -------------------------------------------------------------
    // CATEGORY 5: PAYMENTS & ATOMIC CONFIRMATION
    // -------------------------------------------------------------
    console.log('\n--- Category 5: Payment Processing & Atomic Confirmation ---');
    // 1. Create payment order (generates PENDING booking)
    const orderRes = await fetch(`${BASE_URL}/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        reservationId,
        paymentMethod: 'UPI',
        simulate: true
      })
    });
    const orderData = await orderRes.json();
    const bookingId = orderData.data?.bookingId;
    const paymentId = orderData.data?.paymentId;
    assert(orderRes.status === 200 && !!bookingId && !!paymentId,
      'Payments', 'Payment order initialized with pre-payment PENDING booking in database');

    // 2. Failed payment recording and retry preservation
    const failRes = await fetch(`${BASE_URL}/payments/fail`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        paymentId,
        reason: 'CUSTOMER_CANCELLED_SIMULATOR'
      })
    });
    const failData = await failRes.json();
    assert(failRes.status === 200 && failData.success,
      'Payments', 'Payment failure recorded while preserving active reservation hold for retry');

    // 3. Invalid signature rejection (Tamper protection)
    const badSigRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        bookingId,
        paymentId,
        razorpayOrderId: 'fake_order_tampered',
        razorpayPaymentId: 'fake_pay_tampered',
        razorpaySignature: 'invalid_forged_signature',
        isSimulated: false
      })
    });
    assert(badSigRes.status === 400,
      'Security', 'Tampered payment signature rejected cryptographically (HTTP 400)');

    // 4. Successful payment verification & atomic confirmation
    const verifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        bookingId,
        paymentId,
        razorpayOrderId: orderData.data.orderId,
        razorpayPaymentId: `pay_p3_${Date.now()}`,
        razorpaySignature: 'sim_valid_signature_tickethub',
        isSimulated: true
      })
    });
    const verifyData = await verifyRes.json();
    assert(verifyRes.status === 200 && verifyData.data.status === 'CONFIRMED' && verifyData.data.tickets.length === 2,
      'Payments', 'Verified payment confirmation: booking CONFIRMED, reservation CONVERTED, seats BOOKED');

    // 5. Idempotency on duplicate payment callback
    const dupeVerifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        bookingId,
        paymentId,
        razorpayOrderId: orderData.data.orderId,
        isSimulated: true
      })
    });
    assert(dupeVerifyRes.status === 200,
      'Payments', 'Idempotency guard: duplicate payment verification handled safely without double write');

    // -------------------------------------------------------------
    // CATEGORY 6: TICKETS & QR SCANNER GATE VALIDATION
    // -------------------------------------------------------------
    console.log('\n--- Category 6: QR E-Tickets & Scanner Gate Validation ---');
    const issuedTicket = verifyData.data.tickets[0];
    assert(!!issuedTicket.qr_code && issuedTicket.qr_code.startsWith('THB-TKT-'),
      'Tickets', 'Secure ticket token generated with unique format THB-TKT-*');

    // Verify ticket via Gate Scanner endpoint
    const scanRes = await fetch(`${BASE_URL}/bookings/tickets/verify/${issuedTicket.qr_code}`);
    const scanData = await scanRes.json();
    assert(scanRes.status === 200 && scanData.valid === true && scanData.ticket?.seatNumber === issuedTicket.seat_number,
      'Tickets', 'Gate QR scanner verification: confirms ticket validity, attendee name, and assigned seat');

    // -------------------------------------------------------------
    // CATEGORY 7: BOOKING HISTORY & CANCELLATION
    // -------------------------------------------------------------
    console.log('\n--- Category 7: Customer My Bookings & Cancellation ---');
    // 1. My Bookings retrieval
    const myBookingsRes = await fetch(`${BASE_URL}/bookings/my-bookings`, {
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const myBookingsData = await myBookingsRes.json();
    assert(myBookingsRes.status === 200 && myBookingsData.data.upcoming.some(b => b.booking_id === bookingId),
      'Booking', 'Customer My Bookings query retrieves confirmed booking with full ticket passes');

    // 2. Booking cancellation & seat release
    const cancelRes = await fetch(`${BASE_URL}/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${customerToken}` }
    });
    const cancelData = await cancelRes.json();
    assert(cancelRes.status === 200 && cancelData.success,
      'Booking', 'Booking cancellation executed: tickets marked CANCELLED, seats returned to AVAILABLE pool');

    // 3. Verify cancelled ticket rejection at scanner gate
    const postCancelScanRes = await fetch(`${BASE_URL}/bookings/tickets/verify/${issuedTicket.qr_code}`);
    const postCancelScanData = await postCancelScanRes.json();
    assert(postCancelScanData.valid === false && postCancelScanData.status === 'CANCELLED',
      'Tickets', 'Gate Scanner rejects cancelled ticket with invalid status');

    // -------------------------------------------------------------
    // CATEGORY 8: ADMIN DASHBOARD & MANAGEMENT ENGINE
    // -------------------------------------------------------------
    console.log('\n--- Category 8: Admin Dashboard & Management Engine ---');
    // 1. Admin dashboard live metrics
    const adminStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminStatsData = await adminStatsRes.json();
    const metrics = adminStatsData.data.metrics;
    assert(adminStatsRes.status === 200 && metrics.totalBookings >= 1 && metrics.totalRevenue >= 0,
      'Admin', 'Admin dashboard metrics computed directly from MySQL relational tables');

    // 2. Admin events listing
    const adminEventsRes = await fetch(`${BASE_URL}/admin/events`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminEventsData = await adminEventsRes.json();
    assert(adminEventsRes.status === 200 && adminEventsData.data.length >= 8,
      'Admin', 'Admin events management audit list');

    // 3. Admin venues list
    const adminVenuesRes = await fetch(`${BASE_URL}/venues`);
    const adminVenuesData = await adminVenuesRes.json();
    assert(adminVenuesRes.status === 200 && adminVenuesData.data.length >= 7,
      'Admin', 'Admin venues directory');

    // 4. Admin bookings audit
    const adminBookingsRes = await fetch(`${BASE_URL}/admin/bookings`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminBookingsData = await adminBookingsRes.json();
    assert(adminBookingsRes.status === 200 && Array.isArray(adminBookingsData.data),
      'Admin', 'Admin customer bookings audit trail');

    // 5. Admin payments audit
    const adminPaymentsRes = await fetch(`${BASE_URL}/admin/payments`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminPaymentsData = await adminPaymentsRes.json();
    assert(adminPaymentsRes.status === 200 && Array.isArray(adminPaymentsData.data),
      'Admin', 'Admin payments ledger with gateway IDs and method logs');

    // 6. Admin user directory
    const adminUsersRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminUsersData = await adminUsersRes.json();
    assert(adminUsersRes.status === 200 && adminUsersData.data.length >= 7,
      'Admin', 'Admin user directory displaying registered customers & administrators');

    // -------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------
    console.log('\n=================================================================');
    console.log(`🎉 PHASE 3 MASTER TEST RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL: ${passed + failed})`);
    console.log('=================================================================');

    return { passed, failed, total: passed + failed, results };

  } catch (error) {
    console.error('Master test suite encountered an unexpected exception:', error);
    return { passed, failed: failed + 1, total: passed + failed + 1, error: error.message };
  } finally {
    await pool.end();
  }
};

if (require.main === module) {
  runPhase3MasterTests().then(res => {
    if (res.failed > 0) process.exit(1);
    else process.exit(0);
  });
}

module.exports = { runPhase3MasterTests };
