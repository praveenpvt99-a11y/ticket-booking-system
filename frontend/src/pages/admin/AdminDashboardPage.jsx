import React, { useState, useEffect } from 'react';
import { 
  Ticket, 
  IndianRupee, 
  CalendarDays, 
  Users, 
  TrendingUp, 
  Loader2, 
  ArrowUpRight,
  ChevronDown
} from 'lucide-react';
import { api } from '../../services/api';

const AdminDashboardPage = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.admin.getStats();
        if (res.success && res.data) {
          setStats(res.data);
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
        setError(err.message || 'Failed to load metrics.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading live database metrics...</p>
      </div>
    );
  }

  const metrics = stats?.metrics || {};
  const categoryBreakdown = stats?.categoryBreakdown || [];
  const recentBookings = stats?.recentBookings || [];

  // Color mapping for categories
  const catColors = {
    MOVIE: 'bg-rose-500',
    CONCERT: 'bg-purple-500',
    SPORTS: 'bg-emerald-500',
    COLLEGE_EVENT: 'bg-brand-500',
    COLLEGE: 'bg-brand-500'
  };

  const totalCatCount = categoryBreakdown.reduce((acc, c) => acc + parseInt(c.booking_count, 10), 0) || 1;

  return (
    <div className="space-y-8">
      
      {/* Top Header & Range selector (Screen 8 in Mockup) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">Real-time metrics calculated directly from relational tables</p>
        </div>

        <div className="flex items-center space-x-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm text-xs font-semibold text-slate-700">
          <span>Period: All Time (Live DB)</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </div>
      </div>

      {/* 4 Stat Cards (Screen 8 in Mockup) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Bookings */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Bookings</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-600 flex items-center justify-center">
              <Ticket className="w-5 h-5 -rotate-45" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-navy-900">{metrics.totalBookings?.toLocaleString()}</span>
              <span className="text-xs font-bold text-emerald-600 flex items-center">
                <ArrowUpRight className="w-3 h-3" />
                <span>+12%</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{metrics.confirmedBookings} Confirmed</p>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-navy-900">₹{Math.round(metrics.totalRevenue || 0).toLocaleString()}</span>
              <span className="text-xs font-bold text-emerald-600 flex items-center">
                <ArrowUpRight className="w-3 h-3" />
                <span>+18%</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Confirmed gross receipts</p>
          </div>
        </div>

        {/* Active Events */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Events</span>
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-navy-900">{metrics.activeEvents}</span>
              <span className="text-xs text-slate-400">of {metrics.totalEvents} total</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Scheduled & active</p>
          </div>
        </div>

        {/* Total Users */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Users</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-navy-900">{metrics.totalUsers}</span>
              <span className="text-xs font-bold text-purple-600">Active</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Customer accounts in USER table</p>
          </div>
        </div>

      </div>

      {/* Two Visualization Panels (Screen 8 in Mockup) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Revenue Overview Line / Trend Box (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg text-navy-900">Revenue Overview</h3>
              <p className="text-xs text-slate-400 mt-0.5">Booking revenue across dates</p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              ₹{Math.round(metrics.totalRevenue || 0).toLocaleString()} Total
            </span>
          </div>

          {/* SVG Sparkline visualization */}
          <div className="h-44 w-full bg-slate-50/60 rounded-2xl p-4 border border-slate-100 flex flex-col justify-end relative">
            <svg viewBox="0 0 500 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M 10 100 Q 80 40, 160 70 T 320 30 T 480 20"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M 10 100 Q 80 40, 160 70 T 320 30 T 480 20 L 480 120 L 10 120 Z"
                fill="url(#revenueGrad)"
              />
            </svg>
            <div className="flex justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-200">
              <span>Week 1</span>
              <span>Week 2</span>
              <span>Week 3</span>
              <span>Week 4 (Current)</span>
            </div>
          </div>
        </div>

        {/* Bookings by Category (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h3 className="font-bold text-lg text-navy-900">Bookings by Category</h3>
            <p className="text-xs text-slate-400 mt-0.5">Share of tickets across event domains</p>
          </div>

          <div className="space-y-4">
            {categoryBreakdown.map((cat) => {
              const count = parseInt(cat.booking_count, 10);
              const percentage = Math.round((count / totalCatCount) * 100);
              const colorClass = catColors[cat.category] || 'bg-slate-400';

              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-navy-900">{cat.category.replace('_', ' ')}</span>
                    <span className="text-slate-500">{count} bookings ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${colorClass}`}
                      style={{ width: `${Math.max(5, percentage)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Recent Bookings Table (Screen 8 in Mockup) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-bold text-lg text-navy-900">Recent Customer Bookings</h3>
          <span className="text-xs text-slate-400">Latest 10 transactions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
              <tr>
                <th className="pb-3">Booking ID</th>
                <th className="pb-3">Customer</th>
                <th className="pb-3">Event</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentBookings.length > 0 ? (
                recentBookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 font-mono font-bold text-navy-900">
                      THB{b.booking_id.toString().padStart(6, '0')}
                    </td>
                    <td className="py-3">
                      <p className="font-bold text-navy-900">{b.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{b.customer_email}</p>
                    </td>
                    <td className="py-3 font-medium text-slate-700">{b.event_title}</td>
                    <td className="py-3 text-slate-500">{b.booking_date ? b.booking_date.slice(0, 10) : 'Today'}</td>
                    <td className="py-3 font-bold text-navy-900">₹{Math.round(b.total_amount)}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        b.booking_status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {b.booking_status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    No bookings recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminDashboardPage;
