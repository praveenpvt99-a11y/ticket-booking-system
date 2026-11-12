import React from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Building2, 
  Ticket, 
  CreditCard, 
  Users, 
  ArrowLeft, 
  LogOut,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Guard: Must be admin
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-navy-900">Admin Privileges Required</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            You are logged in as <strong>{user?.email || 'Guest'}</strong> ({user?.role || 'customer'}). This dashboard is restricted to system administrators.
          </p>
          <div className="pt-2 space-y-2">
            <Link
              to="/login"
              className="w-full block py-2.5 bg-brand-600 text-white font-bold rounded-xl text-xs"
            >
              Sign In as Admin (admin@tickethub.com)
            </Link>
            <Link
              to="/"
              className="w-full block py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-50"
            >
              Return to Customer Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Events', path: '/admin/events', icon: CalendarDays },
    { name: 'Venues', path: '/admin/venues', icon: Building2 },
    { name: 'Bookings', path: '/admin/bookings', icon: Ticket },
    { name: 'Payments', path: '/admin/payments', icon: CreditCard },
    { name: 'Users', path: '/admin/users', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      
      {/* Dark Sidebar (Screen 8 & 9 in Mockup) */}
      <aside className="w-full md:w-64 bg-navy-950 text-slate-300 flex flex-col justify-between p-4 sm:p-6 flex-shrink-0 border-r border-slate-800">
        <div className="space-y-6">
          
          {/* Admin Brand Logo */}
          <div className="flex items-center space-x-2.5 px-2">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-black text-sm">
              TH
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-white text-lg tracking-tight">TicketHub</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 bg-brand-900/60 px-1.5 py-0.5 rounded border border-brand-500/30">
                Admin
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const IconComp = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/admin'}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`
                  }
                >
                  <IconComp className="w-4 h-4 flex-shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

        </div>

        {/* Bottom Profile & Return Link */}
        <div className="pt-6 border-t border-slate-800/80 space-y-3">
          <Link
            to="/"
            className="flex items-center space-x-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors px-2 py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Customer Website</span>
          </Link>

          <div className="flex items-center justify-between px-2 pt-2 border-t border-slate-800/50">
            <div className="truncate">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 sm:p-8 lg:p-10 max-w-7xl overflow-y-auto">
        <Outlet />
      </main>

    </div>
  );
};

export default AdminLayout;
