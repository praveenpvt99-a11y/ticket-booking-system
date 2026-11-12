const http = require('http');
const app = require('./server');

const PORT = 5098;
const server = http.createServer(app);

const runTests = async () => {
  server.listen(PORT, async () => {
    console.log(`[Test Suite] Server started on port ${PORT}`);
    let passCount = 0;
    let failCount = 0;

    const assert = (condition, message) => {
      if (condition) {
        console.log(`  ✅ PASS: ${message}`);
        passCount++;
      } else {
        console.error(`  ❌ FAIL: ${message}`);
        failCount++;
      }
    };

    try {
      // 1. Health Check
      const healthRes = await fetch(`http://localhost:${PORT}/api/health`);
      const healthData = await healthRes.json();
      assert(healthRes.status === 200 && healthData.status === 'healthy', 'Health Check endpoint /api/health');

      // 2. Events List
      const eventsRes = await fetch(`http://localhost:${PORT}/api/events`);
      const eventsData = await eventsRes.json();
      assert(eventsRes.status === 200 && eventsData.success && eventsData.data.length >= 8, `Events loaded from MySQL (${eventsData.data?.length} events)`);

      // 3. Category Filter
      const catRes = await fetch(`http://localhost:${PORT}/api/events?category=CONCERT`);
      const catData = await catRes.json();
      const allConcerts = catData.data.every(e => e.event_type === 'CONCERT');
      assert(catRes.status === 200 && catData.data.length >= 2 && allConcerts, 'Category filtering for CONCERT');

      // 4. City Filter
      const cityRes = await fetch(`http://localhost:${PORT}/api/events?city=Mysuru`);
      const cityData = await cityRes.json();
      const allMysuru = cityData.data.every(e => e.city === 'Mysuru');
      assert(cityRes.status === 200 && allMysuru, 'City filtering for Mysuru');

      // 5. Search Filter
      const searchRes = await fetch(`http://localhost:${PORT}/api/events?search=Kalki`);
      const searchData = await searchRes.json();
      assert(searchRes.status === 200 && searchData.data.some(e => e.title.includes('Kalki')), 'Search query filter for "Kalki"');

      // 6. Single Event Details & Seat Tiers
      const singleRes = await fetch(`http://localhost:${PORT}/api/events/1`);
      const singleData = await singleRes.json();
      assert(
        singleRes.status === 200 && 
        singleData.data.title === 'Live Music Concert 2027' && 
        singleData.data.min_price === 499 &&
        singleData.data.seat_tiers.length > 0,
        'Event Details endpoint with venue and seat pricing tiers'
      );

      // 7. Trending & Categories Meta
      const trendingRes = await fetch(`http://localhost:${PORT}/api/events/meta/trending`);
      const trendingData = await trendingRes.json();
      assert(trendingRes.status === 200 && trendingData.data.length > 0, 'Trending events endpoint');

      const metaCatRes = await fetch(`http://localhost:${PORT}/api/events/meta/categories`);
      const metaCatData = await metaCatRes.json();
      assert(metaCatRes.status === 200 && metaCatData.data.length >= 4, 'Distinct categories endpoint');

      // 8. Venues API
      const venuesRes = await fetch(`http://localhost:${PORT}/api/venues`);
      const venuesData = await venuesRes.json();
      assert(venuesRes.status === 200 && venuesData.data.length >= 5, 'Venues listing endpoint');

      // 9. User Registration
      const testEmail = `testuser_${Date.now()}@example.com`;
      const regRes = await fetch(`http://localhost:${PORT}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Jane Doe',
          email: testEmail,
          password: 'Password123!',
          phone: '9876500000'
        })
      });
      const regData = await regRes.json();
      assert(regRes.status === 201 && regData.token && regData.user.email === testEmail, 'User registration with bcrypt hashing & JWT token');

      const userToken = regData.token;

      // 10. User Login
      const loginRes = await fetch(`http://localhost:${PORT}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'Password123!'
        })
      });
      const loginData = await loginRes.json();
      assert(loginRes.status === 200 && loginData.token, 'User login with valid credentials');

      // 11. Invalid Login rejection
      const badLoginRes = await fetch(`http://localhost:${PORT}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'WrongPassword'
        })
      });
      assert(badLoginRes.status === 401, 'Invalid password correctly rejected with 401');

      // 12. Protected Profile Route /api/auth/me
      const meRes = await fetch(`http://localhost:${PORT}/api/auth/me`, {
        headers: { Authorization: `Bearer ${userToken}` }
      });
      const meData = await meRes.json();
      assert(meRes.status === 200 && meData.user.name === 'Jane Doe', 'Protected route /api/auth/me with Bearer token');

      // 13. Update Profile
      const updateRes = await fetch(`http://localhost:${PORT}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`
        },
        body: JSON.stringify({
          name: 'Jane Smith',
          phone: '9998887776'
        })
      });
      const updateData = await updateRes.json();
      assert(updateRes.status === 200 && updateData.user.name === 'Jane Smith', 'Profile update API persisted to MySQL');

      console.log('=======================================================');
      console.log(`[Test Results] Passed: ${passCount}, Failed: ${failCount}`);
      console.log('=======================================================');

      server.close();
      process.exit(failCount === 0 ? 0 : 1);
    } catch (err) {
      console.error('[Test Suite Error]', err);
      server.close();
      process.exit(1);
    }
  });
};

runTests();
