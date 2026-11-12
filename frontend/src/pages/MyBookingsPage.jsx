import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Ticket, 
  Calendar, 
  MapPin, 
  User, 
  LogOut, 
  CreditCard, 
  Heart, 
  Settings, 
  QrCode, 
  Printer, 
  X, 
  AlertCircle, 
  Loader2,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MyBookingsPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming', 'past', 'cancelled'
  const [bookingsData, setBookingsData] = useState({
    upcoming: [],
    past: [],
    cancelled: [],
    counts: { upcoming: 0, past: 0, cancelled: 0 }
  });
  const [selectedTicketBooking, setSelectedTicketBooking] = useState(null);
  const [cancellingBooking, setCancellingBooking] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const res = await api.bookings.getMyBookings();
      if (res.success && res.data) {
        setBookingsData(res.data);
      }
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancelBooking = async () => {
    if (!cancellingBooking) return;
    try {
      setActionLoading(true);
      setFeedback(null);
      const res = await api.bookings.cancel(cancellingBooking.booking_id);
      if (res.success) {
        setFeedback({ type: 'success', text: 'Booking cancelled successfully. Seats have been released.' });
        setCancellingBooking(null);
        await loadBookings();
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to cancel booking.' });
    } finally {
      setActionLoading(false);
    }
  };

  const currentList = bookingsData[activeTab] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* 2-Column Dashboard Layout (Screen 7 in Mockup) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Sidebar (3 cols) */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
          
          {/* User profile brief */}
          <div className="flex flex-col items-center text-center pb-6 border-b border-slate-100 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-md">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className="font-bold text-base text-navy-900">{user?.name}</h3>
              <p className="text-xs text-slate-400 truncate max-w-[180px]">{user?.email}</p>
              {user?.role === 'admin' && (
                <span className="inline-block mt-1 text-[10px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                  Administrator
                </span>
              )}
            </div>
          </div>

          {/* Navigation links */}
          <nav className="space-y-1 text-sm font-medium">
            <Link
              to="/my-bookings"
              className="flex items-center space-x-3 px-4 py-2.5 rounded-xl bg-brand-50 text-brand-700 font-bold"
            >
              <Ticket className="w-4 h-4 text-brand-600" />
              <span>My Bookings</span>
            </Link>

            <Link
              to="/profile"
              className="flex items-center space-x-3 px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-navy-900"
            >
              <User className="w-4 h-4 text-slate-400" />
              <span>Profile</span>
            </Link>

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="flex items-center space-x-3 px-4 py-2.5 rounded-xl text-purple-700 bg-purple-50/60 hover:bg-purple-100 font-bold"
              >
                <Settings className="w-4 h-4 text-purple-600" />
                <span>Admin Dashboard</span>
              </Link>
            )}

            <button
              onClick={logout}
              className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </nav>

        </aside>

        {/* Right Main Panel: Bookings Management (9 cols) */}
        <main className="lg:col-span-9 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">My Bookings</h1>
              <p className="text-xs text-slate-500 mt-0.5">Manage your tickets, view QR passes, and check event schedules</p>
            </div>
          </div>

          {/* Feedback banner */}
          {feedback && (
            <div className={`p-4 rounded-2xl border text-sm flex items-center space-x-3 ${
              feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Booking Tabs: Upcoming / Past / Cancelled (Screen 7 in Mockup) */}
          <div className="flex items-center space-x-2 border-b border-slate-200">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`pb-3 px-4 text-sm font-bold transition-all relative ${
                activeTab === 'upcoming' ? 'text-brand-600' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <span>Upcoming ({bookingsData.counts.upcoming})</span>
              {activeTab === 'upcoming' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>}
            </button>

            <button
              onClick={() => setActiveTab('past')}
              className={`pb-3 px-4 text-sm font-bold transition-all relative ${
                activeTab === 'past' ? 'text-brand-600' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <span>Past ({bookingsData.counts.past})</span>
              {activeTab === 'past' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>}
            </button>

            <button
              onClick={() => setActiveTab('cancelled')}
              className={`pb-3 px-4 text-sm font-bold transition-all relative ${
                activeTab === 'cancelled' ? 'text-brand-600' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <span>Cancelled ({bookingsData.counts.cancelled})</span>
              {activeTab === 'cancelled' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>}
            </button>
          </div>

          {/* Bookings List */}
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
              <p className="text-sm text-slate-500">Loading your bookings...</p>
            </div>
          ) : currentList.length > 0 ? (
            <div className="space-y-4">
              {currentList.map((item) => {
                const seatsStr = (item.seats || []).map(s => s.seat_number).join(', ');
                const isConfirmed = item.booking_status === 'CONFIRMED';
                const isCancelled = item.booking_status === 'CANCELLED';

                return (
                  <div
                    key={item.booking_id}
                    className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-300 transition-colors"
                  >
                    {/* Event & Booking details */}
                    <div className="flex items-start space-x-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
                        <img
                          src={item.image_url || '/images/events/concert.jpg'}
                          alt={item.event_title}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = '/images/events/concert.jpg'; }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-bold text-base text-navy-900">{item.event_title}</h3>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            isConfirmed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {item.booking_status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="flex items-center space-x-1">
                            <Calendar className="w-3.5 h-3.5 text-brand-600" />
                            <span>{item.event_date} at {item.start_time ? item.start_time.slice(0, 5) : '18:00'}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.venue_name}, {item.city}</span>
                          </span>
                        </div>

                        <div className="flex items-center space-x-3 text-xs text-slate-500 pt-1">
                          <span>Booking ID: <strong className="font-mono text-navy-900">THB{item.booking_id.toString().padStart(6, '0')}</strong></span>
                          <span>•</span>
                          <span>Seats: <strong className="text-navy-900">{seatsStr}</strong></span>
                          <span>•</span>
                          <span>Paid: <strong className="text-emerald-600">₹{Math.round(item.total_amount)}</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2.5 flex-shrink-0">
                      {isConfirmed && (
                        <>
                          <button
                            onClick={() => setSelectedTicketBooking(item)}
                            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center space-x-1.5"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>View Ticket</span>
                          </button>

                          {activeTab === 'upcoming' && (
                            <button
                              onClick={() => setCancellingBooking(item)}
                              className="px-3 py-2 border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-semibold text-xs rounded-xl transition-colors"
                            >
                              Cancel
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center space-y-3 bg-slate-50 rounded-2xl border border-slate-100">
              <Ticket className="w-10 h-10 text-slate-300 mx-auto -rotate-45" />
              <p className="text-sm font-semibold text-navy-900">No {activeTab} bookings found.</p>
              <Link to="/events" className="text-xs font-bold text-brand-600 hover:underline inline-block">
                Explore live events and book tickets →
              </Link>
            </div>
          )}

        </main>

      </div>

      {/* Ticket Pass Modal */}
      {selectedTicketBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-lg text-navy-900">Digital Entry Passes</h3>
                <p className="text-xs text-slate-400">Booking ID: THB{selectedTicketBooking.booking_id.toString().padStart(6, '0')}</p>
              </div>
              <button
                onClick={() => setSelectedTicketBooking(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-navy-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {(selectedTicketBooking.tickets || []).map((tkt, idx) => (
                <div
                  key={tkt.ticket_id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4 text-center sm:text-left"
                >
                  {tkt.qr_code_image ? (
                    <img
                      src={tkt.qr_code_image}
                      alt="Ticket QR"
                      className="w-28 h-28 object-contain bg-white p-1 rounded-xl shadow-sm border border-slate-200 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-28 bg-white rounded-xl flex items-center justify-center text-slate-300">
                      <QrCode className="w-10 h-10" />
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                      {tkt.seat_type} Pass
                    </span>
                    <h4 className="font-black text-xl text-navy-900">Seat {tkt.seat_number}</h4>
                    <p className="text-[10px] font-mono text-slate-400 break-all">{tkt.qr_code}</p>
                    <p className="text-xs text-emerald-600 font-semibold pt-1">✓ Valid for Turnstile Entry</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex items-center space-x-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-sm shadow-sm transition-colors flex items-center justify-center space-x-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Download Passes</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-navy-900">Cancel Booking?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to cancel booking <strong>#THB{cancellingBooking.booking_id.toString().padStart(6, '0')}</strong> for <strong>"{cancellingBooking.event_title}"</strong>?
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
              <p className="font-bold">Cancellation Policy:</p>
              <p>Your seats will be released back to the event pool and a refund of ₹{Math.round(cancellingBooking.total_amount)} will be recorded.</p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                onClick={() => setCancellingBooking(null)}
                className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                disabled={actionLoading}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm shadow-sm flex items-center justify-center space-x-1.5"
              >
                {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default MyBookingsPage;
