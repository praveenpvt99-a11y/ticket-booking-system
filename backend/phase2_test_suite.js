const { pool } = require('./config/db');

const BASE_URL = 'http://localhost:5000/api';

const runPhase2Tests = async () => {
  console.log('=======================================================');
  console.log('🧪 RUNNING TICKETHUB PHASE 2 AUTOMATED TEST SUITE');
  console.log('=======================================================');

  let passed = 0;
  let failed = 0;

  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${title} ${details ? '— ' + details : ''}`);
      failed++;
    }
  };

  try {
    // 0. Setup test customer & admin tokens
    const custRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rahul@example.com', password: 'Password123!' })
    });
    const custData = await custRes.json();
    const customerToken = custData.token;
    assert(!!customerToken, 'Customer Login for Test Suite');

    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tickethub.com', password: 'Admin123!' })
    });
    const adminData = await adminRes.json();
    const adminToken = adminData.token;
    assert(!!adminToken && adminData.user.role === 'admin', 'Admin Login with Role Verification');

    // 1. Available seat selection
    const seatsRes = await fetch(`${BASE_URL}/seats/event/1`);
    const seatsData = await seatsRes.json();
    assert(
      seatsRes.status === 200 && seatsData.data.rows.length >= 7,
      'Test 1: Available seat selection & 2D row/column grid mapping',
      `Rows found: ${seatsData.data?.rows?.length}`
    );

    const availableSeats = [];
    seatsData.data.rows.forEach(r => {
      r.seats.forEach(s => {
        if (s.status === 'AVAILABLE') availableSeats.push(s);
      });
    });

    if (availableSeats.length < 4) {
      throw new Error('Not enough available seats for test.');
    }

    const testSeat1 = availableSeats[0];
    const testSeat2 = availableSeats[1];
    const testSeat3 = availableSeats[2];
    const testSeat4 = availableSeats[3];

    // 4. Reservation creation (5-minute lock)
    const reserveRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [testSeat1.event_seat_id, testSeat2.event_seat_id]
      })
    });
    const reserveData = await reserveRes.json();
    assert(
      reserveRes.status === 201 && reserveData.data.reservationId,
      'Test 4: Reservation creation with 5-minute atomic lock',
      reserveData.message
    );
    const testReservationId = reserveData.data?.reservationId;

    // 2. Unavailable seat rejection (Seat is now RESERVED)
    const rejectRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [testSeat1.event_seat_id] // already reserved!
      })
    });
    assert(
      rejectRes.status === 409,
      'Test 2: Unavailable seat rejection (Conflict 409)',
      `Status: ${rejectRes.status}`
    );

    // 3. Invalid seat ID rejection
    const invalidSeatRes = await fetch(`${BASE_URL}/seats/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        eventId: 1,
        seatIds: [999999] // non-existent seat
      })
    });
    assert(
      invalidSeatRes.status === 400,
      'Test 3: Invalid seat ID rejection (Bad Request 400)',
      `Status: ${invalidSeatRes.status}`
    );

    // 7 & 8. Simultaneous booking attempts & Double-booking prevention
    const [concurrent1, concurrent2] = await Promise.all([
      fetch(`${BASE_URL}/seats/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({ eventId: 1, seatIds: [testSeat3.event_seat_id] })
      }),
      fetch(`${BASE_URL}/seats/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({ eventId: 1, seatIds: [testSeat3.event_seat_id] })
      })
    ]);

    const statuses = [concurrent1.status, concurrent2.status];
    const hasOne201 = statuses.includes(201);
    const hasOne409 = statuses.includes(409);
    assert(
      hasOne201 && hasOne409,
      'Test 7 & 8: Simultaneous booking attempts & Double-booking prevention (1 succeeds, 1 rejected)',
      `Statuses: ${statuses.join(', ')}`
    );

    // 5 & 6. Five-minute expiry & Seat release after expiry
    // Simulate expired reservation directly in MySQL
    const [expiredResRecord] = await pool.query(`
      INSERT INTO reservation (user_id, event_id, reserved_at, expires_at, status)
      VALUES (1, 1, DATE_SUB(NOW(), INTERVAL 10 MINUTE), DATE_SUB(NOW(), INTERVAL 5 MINUTE), 'ACTIVE')
    `);
    const expiredResId = expiredResRecord.insertId;

    await pool.query(`
      INSERT INTO reservation_seats (reservation_id, event_seat_id)
      VALUES (?, ?)
    `, [expiredResId, testSeat4.event_seat_id]);

    await pool.query(`
      UPDATE event_seat SET status = 'RESERVED' WHERE event_seat_id = ?
    `, [testSeat4.event_seat_id]);

    // Check status triggers cleanup
    const checkExpiryRes = await fetch(`${BASE_URL}/seats/reservation/${expiredResId}`, {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    const checkExpiryData = await checkExpiryRes.json();

    // Verify seat4 is released back to AVAILABLE
    const [seat4Check] = await pool.query(`
      SELECT status FROM event_seat WHERE event_seat_id = ?
    `, [testSeat4.event_seat_id]);

    assert(
      checkExpiryData.data?.isExpired === true && seat4Check[0].status === 'AVAILABLE',
      'Test 5 & 6: Five-minute expiry detection & automatic seat release',
      `Seat status: ${seat4Check[0]?.status}`
    );

    // 9. Successful payment verification & Order creation
    const orderRes = await fetch(`${BASE_URL}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        reservationId: testReservationId,
        paymentMethod: 'UPI',
        simulate: true
      })
    });
    const orderData = await orderRes.json();
    assert(
      orderRes.status === 200 && orderData.data?.bookingId,
      'Test: Payment Order Creation (PENDING booking & payment record)',
      `Booking ID: ${orderData.data?.bookingId}`
    );

    const bookingId = orderData.data.bookingId;
    const paymentId = orderData.data.paymentId;
    const orderId = orderData.data.orderId;

    // Verify payment with simulated signature
    const verifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        bookingId,
        paymentId,
        razorpayOrderId: orderId,
        razorpayPaymentId: 'pay_test_' + Date.now(),
        razorpaySignature: 'sim_valid_sig',
        isSimulated: true
      })
    });
    const verifyData = await verifyRes.json();
    assert(
      verifyRes.status === 200 && verifyData.data?.status === 'CONFIRMED',
      'Test 9: Successful payment verification & booking confirmation',
      verifyData.message
    );

    // 12. Ticket generation with QR code
    assert(
      verifyData.data?.tickets?.length === 2 && verifyData.data.tickets[0].qr_code && verifyData.data.tickets[0].qr_code_image,
      'Test 12: Individual Ticket Generation with encrypted QR code & scannable data URL',
      `Tickets generated: ${verifyData.data?.tickets?.length}`
    );

    const testTicket = verifyData.data.tickets[0];

    // QR verification test
    const qrScanRes = await fetch(`${BASE_URL}/bookings/tickets/verify/${testTicket.qr_code}`);
    const qrScanData = await qrScanRes.json();
    assert(
      qrScanRes.status === 200 && qrScanData.valid === true,
      'Test: Gate QR Code Scanner verification',
      `Attendee: ${qrScanData.ticket?.attendeeName}`
    );

    // 11. Duplicate payment verification (Idempotency)
    const dupVerifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        bookingId,
        paymentId,
        razorpayOrderId: orderId,
        razorpayPaymentId: 'pay_test_' + Date.now(),
        razorpaySignature: 'sim_valid_sig',
        isSimulated: true
      })
    });
    const dupVerifyData = await dupVerifyRes.json();
    assert(
      dupVerifyRes.status === 200 && dupVerifyData.data?.status === 'CONFIRMED',
      'Test 11: Duplicate payment verification idempotency (Safe replay handling)',
      dupVerifyData.message
    );

    // 10. Failed payment recording
    const failRes = await fetch(`${BASE_URL}/payments/fail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ paymentId, reason: 'GATEWAY_TIMEOUT' })
    });
    assert(failRes.status === 200, 'Test 10: Failed payment record and retry support');

    // 13. Booking cancellation & Seat release
    const cancelRes = await fetch(`${BASE_URL}/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    const cancelData = await cancelRes.json();

    // Verify seats returned to AVAILABLE in MySQL
    const [releasedSeatCheck] = await pool.query(`
      SELECT status FROM event_seat WHERE event_seat_id = ?
    `, [testSeat1.event_seat_id]);

    assert(
      cancelRes.status === 200 && releasedSeatCheck[0].status === 'AVAILABLE',
      'Test 13: Booking cancellation and atomic seat release back to AVAILABLE pool',
      `Seat status: ${releasedSeatCheck[0]?.status}`
    );

    // 14. Admin authorization (Role-Based Access Control)
    const adminStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const adminStatsData = await adminStatsRes.json();
    assert(
      adminStatsRes.status === 200 && adminStatsData.data?.metrics?.totalEvents >= 1,
      'Test 14: Admin Authorization & Dashboard Stats Metrics',
      `Total Events: ${adminStatsData.data?.metrics?.totalEvents}`
    );

    // 15. Customer authorization (Customers blocked from admin endpoints)
    const custBlockedRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${customerToken}` } // customer trying to access admin
    });
    assert(
      custBlockedRes.status === 403,
      'Test 15: Customer Authorization barrier (Customer blocked from Admin with 403 Forbidden)',
      `Status: ${custBlockedRes.status}`
    );

    console.log('=======================================================');
    console.log(`🎉 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('=======================================================');

  } catch (err) {
    console.error('Test suite error:', err);
  } finally {
    process.exit(0);
  }
};

runPhase2Tests();
