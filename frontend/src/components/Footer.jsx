import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Heart, ShieldCheck, Database, Award } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white">
                <Ticket className="w-5 h-5 -rotate-45" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                Ticket<span className="text-brand-500">Hub</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              TicketHub is a next-generation ticket discovery and reservation platform built with a 3NF normalized relational database engine, ensuring real-time seat locks and secure booking experiences.
            </p>
            <div className="flex items-center space-x-3 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center space-x-1 bg-slate-800 px-2.5 py-1 rounded-md text-slate-300">
                <Database className="w-3.5 h-3.5 text-brand-400" />
                <span>MySQL 8.0</span>
              </span>
              <span className="inline-flex items-center space-x-1 bg-slate-800 px-2.5 py-1 rounded-md text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>BCrypt + JWT</span>
              </span>
              <span className="inline-flex items-center space-x-1 bg-slate-800 px-2.5 py-1 rounded-md text-slate-300">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Academic DBMS</span>
              </span>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/events?category=MOVIE" className="hover:text-white transition-colors">
                  Movies & Cinema
                </Link>
              </li>
              <li>
                <Link to="/events?category=CONCERT" className="hover:text-white transition-colors">
                  Live Music & Concerts
                </Link>
              </li>
              <li>
                <Link to="/events?category=SPORTS" className="hover:text-white transition-colors">
                  Sports & Tournaments
                </Link>
              </li>
              <li>
                <Link to="/events?category=COLLEGE_EVENT" className="hover:text-white transition-colors">
                  College Fests & Tech
                </Link>
              </li>
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">Discover</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  All Events
                </Link>
              </li>
              <li>
                <Link to="/events?city=Mysuru" className="hover:text-white transition-colors">
                  Events in Mysuru
                </Link>
              </li>
              <li>
                <Link to="/events?city=Bengaluru" className="hover:text-white transition-colors">
                  Events in Bengaluru
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-white transition-colors">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition-colors">
                  Customer Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Academic & Platform Info */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">Architecture</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="text-slate-400">
                10 Relational Tables
              </li>
              <li className="text-slate-400">
                Chen ER Mapping
              </li>
              <li className="text-slate-400">
                Phase 1: Foundation
              </li>
              <li className="text-slate-400">
                Phase 2: Seat Lock Flow
              </li>
              <li className="text-slate-400">
                Phase 3: Admin Engine
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
          <p>© {new Date().getFullYear()} TicketHub Booking System. Academic DBMS Project.</p>
          <div className="flex items-center space-x-1 mt-4 sm:mt-0">
            <span>Crafted for high performance & reliability</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 inline mx-0.5" />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
