const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Standard HTTP fetch wrapper with authorization header & error handling
 */
const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem('tickethub_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.message || 'Something went wrong');
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, err);
    throw err;
  }
};

export const api = {
  // Authentication
  auth: {
    login: (credentials) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    register: (userData) =>
      request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    getMe: () => request('/auth/me'),
    updateProfile: (profileData) =>
      request('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData),
      }),
  },

  // Events
  events: {
    getAll: (params = {}) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, val);
        }
      });
      const query = searchParams.toString();
      return request(`/events${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/events/${id}`),
    getTrending: () => request('/events/meta/trending'),
    getCategories: () => request('/events/meta/categories'),
    getCities: () => request('/events/meta/cities'),
  },

  // Venues
  venues: {
    getAll: (params = {}) => {
      const searchParams = new URLSearchParams(params).toString();
      return request(`/venues${searchParams ? `?${searchParams}` : ''}`);
    },
    getById: (id) => request(`/venues/${id}`),
  },

  // Seats & 5-minute Reservations
  seats: {
    getByEvent: (eventId) => request(`/seats/event/${eventId}`),
    reserve: (data) =>
      request('/seats/reserve', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getReservation: (id) => request(`/seats/reservation/${id}`),
    cancelReservation: (id) =>
      request(`/seats/reservation/${id}/cancel`, {
        method: 'POST',
      }),
  },

  // Payments & Gateways
  payments: {
    createOrder: (data) =>
      request('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    verify: (data) =>
      request('/payments/verify', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    fail: (data) =>
      request('/payments/fail', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Bookings & Tickets
  bookings: {
    getMyBookings: () => request('/bookings/my-bookings'),
    getById: (id) => request(`/bookings/${id}`),
    cancel: (id) =>
      request(`/bookings/${id}/cancel`, {
        method: 'POST',
      }),
    verifyTicketQR: (qrCode) => request(`/bookings/tickets/verify/${qrCode}`),
  },

  // Admin Engine
  admin: {
    getStats: () => request('/admin/stats'),
    getEvents: () => request('/admin/events'),
    createEvent: (data) =>
      request('/admin/events', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateEvent: (id, data) =>
      request(`/admin/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    cancelEvent: (id) =>
      request(`/admin/events/${id}`, {
        method: 'DELETE',
      }),
    createVenue: (data) =>
      request('/admin/venues', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateVenue: (id, data) =>
      request(`/admin/venues/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    getBookings: (params = {}) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v) searchParams.append(k, v);
      });
      const q = searchParams.toString();
      return request(`/admin/bookings${q ? `?${q}` : ''}`);
    },
    getPayments: () => request('/admin/payments'),
    getUsers: () => request('/admin/users'),
  },
};

export default api;
