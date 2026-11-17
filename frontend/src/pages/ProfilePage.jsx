import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Edit3, 
  LogOut, 
  Ticket, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ArrowRight,
  MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const formatDisplayDate = (dateString) => {
  if (!dateString) return 'Active Member';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const ProfilePage = () => {
  const { user, logout, updateProfile } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Recent bookings state
  const [recentBookings, setRecentBookings] = useState([]);
  const [bookingsCount, setBookingsCount] = useState({ upcoming: 0, past: 0, cancelled: 0 });
  const [loadingBookings, setLoadingBookings] = useState(true);

  useEffect(() => {
    const fetchRecentBookings = async () => {
      try {
        setLoadingBookings(true);
        const res = await api.bookings.getMyBookings();
        if (res.success && res.data) {
          setRecentBookings(res.data.all?.slice(0, 3) || []);
          if (res.data.counts) {
            setBookingsCount(res.data.counts);
          }
        }
      } catch (err) {
        console.error('Failed to load recent bookings for profile:', err);
      } finally {
        setLoadingBookings(false);
      }
    };

    fetchRecentBookings();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setStatusMessage(null);
      await updateProfile({ name, phone });
      setStatusMessage({ type: 'success', text: 'Profile updated successfully.' });
      setIsEditing(false);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header Profile Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
        
        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
          <div className="w-20 h-20 rounded-2xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-brand-600/30">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
              {user?.name}
            </h1>
            <p className="text-sm text-slate-500 flex items-center justify-center sm:justify-start space-x-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{user?.email}</span>
            </p>
            <div className="flex items-center justify-center sm:justify-start space-x-2 text-xs text-slate-400 pt-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Joined {formatDisplayDate(user?.created_at)}</span>
              <span>•</span>
              <span className="text-brand-600 font-semibold">User ID: #{user?.user_id}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setIsEditing(!isEditing);
              setName(user?.name || '');
              setPhone(user?.phone || '');
            }}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Edit3 className="w-4 h-4 text-brand-600" />
            <span>{isEditing ? 'Cancel' : 'Edit Profile'}</span>
          </button>

          <button
            onClick={logout}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-sm font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center space-x-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Edit Profile Form (conditional) */}
      {isEditing && (
        <div className="bg-white rounded-3xl border border-brand-200 p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-navy-900">Edit Account Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Updates your information in the relational database USER entity
            </p>
          </div>

          <form onSubmit={handleUpdate} className="space-y-4 max-w-lg">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Email Address (Read-only unique key)
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="pt-2 flex items-center space-x-3">
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-colors flex items-center space-x-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account Details & Academic Schema Mapping */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Contact Info Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base text-navy-900 border-b border-slate-100 pb-3">
            Account Information
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-navy-900">{user?.name}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Email Address</span>
              <span className="font-semibold text-navy-900">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-navy-900">{user?.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Registration Date</span>
              <span className="font-semibold text-navy-900">{formatDisplayDate(user?.created_at)}</span>
            </div>
          </div>
        </div>

        {/* Security & System Info */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base text-navy-900 border-b border-slate-100 pb-3">
            Security & Identity
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Password Storage</span>
              <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold text-xs bg-emerald-50 px-2 py-0.5 rounded-md">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Bcrypt Hash (Salt 10)</span>
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Authentication</span>
              <span className="font-semibold text-navy-900 text-xs bg-slate-100 px-2 py-0.5 rounded-md">
                Signed JWT Bearer
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">DBMS Entity</span>
              <span className="font-mono text-xs text-brand-600 font-semibold">
                USER (user_id PK)
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Booking Cardinality</span>
              <span className="font-semibold text-xs text-slate-700">
                1:0..1 via RESERVATION
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Recent Bookings Summary Section */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Ticket className="w-5 h-5 text-brand-600" />
              <h3 className="font-bold text-lg text-navy-900">Recent Bookings</h3>
              <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 font-bold px-2 py-0.5 rounded-full">
                {bookingsCount.upcoming} Upcoming
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Synced live with the BOOKING, RESERVATION and TICKET database entities
            </p>
          </div>

          <Link
            to="/my-bookings"
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-bold transition-colors w-fit"
          >
            <span>View All in My Bookings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingBookings ? (
          <div className="py-10 text-center space-y-2">
            <Loader2 className="w-6 h-6 text-brand-600 animate-spin mx-auto" />
            <p className="text-xs text-slate-400 font-medium">Loading your booking history...</p>
          </div>
        ) : recentBookings.length > 0 ? (
          <div className="space-y-3">
            {recentBookings.map((b) => {
              const seatsStr = (b.seats || []).map(s => s.seat_number).join(', ');
              const isConfirmed = b.booking_status === 'CONFIRMED';

              return (
                <div
                  key={b.booking_id}
                  className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden flex-shrink-0">
                      <img
                        src={b.image_url || '/images/events/concert.jpg'}
                        alt={b.event_title}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = '/images/events/concert.jpg'; }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-sm text-navy-900">{b.event_title}</h4>
                        <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                          isConfirmed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {b.booking_status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-0.5">
                        <span>{b.event_date}</span>
                        <span>•</span>
                        <span>Seats: <strong className="text-navy-900">{seatsStr || 'General'}</strong></span>
                        <span>•</span>
                        <span className="font-mono text-slate-400">THB{b.booking_id.toString().padStart(6, '0')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end space-x-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                    <span className="text-sm font-bold text-emerald-600">
                      ₹{Math.round(b.total_amount)}
                    </span>
                    <Link
                      to="/my-bookings"
                      className="px-3 py-1.5 bg-white border border-slate-200 hover:border-brand-300 text-xs font-semibold text-slate-700 rounded-lg shadow-2xs hover:text-brand-600 transition-colors"
                    >
                      View Passes
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center space-y-3 bg-slate-50/50 rounded-2xl border border-slate-100">
            <Ticket className="w-8 h-8 text-slate-300 mx-auto -rotate-45" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-navy-900">No bookings found yet</p>
              <p className="text-xs text-slate-500">Explore events and select seats to make your first reservation.</p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 hover:underline pt-1"
            >
              <span>Explore Live Events</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        )}
      </div>

    </div>
  );
};

export default ProfilePage;
