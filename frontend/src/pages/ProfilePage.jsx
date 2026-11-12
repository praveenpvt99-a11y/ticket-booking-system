import React, { useState } from 'react';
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
  Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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

      {/* Booking History (Phase 2 Preview) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2">
            <Ticket className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-lg text-navy-900">My Bookings</h3>
          </div>
          <span className="text-xs bg-brand-50 text-brand-700 border border-brand-200 font-bold px-2.5 py-1 rounded-full">
            Phase 2 Feature
          </span>
        </div>

        <div className="p-8 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto text-brand-600">
            <Clock className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h4 className="font-bold text-navy-900 text-base">Booking History Activates in Phase 2</h4>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              In Phase 2, this section will track your active 5-minute temporary holds, confirmed reservations, and printable e-tickets with verifiable QR codes directly synced with the <code className="font-mono text-brand-600">BOOKING</code> and <code className="font-mono text-brand-600">TICKET</code> relational tables.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default ProfilePage;
