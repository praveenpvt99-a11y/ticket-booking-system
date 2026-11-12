import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  Sparkles, 
  Flame, 
  ShieldCheck, 
  Zap, 
  Clock, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import HeroCarousel from '../components/HeroCarousel';
import CategoryBar from '../components/CategoryBar';
import EventCard from '../components/EventCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const { selectedCity } = useAuth();
  const [trendingEvents, setTrendingEvents] = useState([]);
  const [recommendedEvents, setRecommendedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch trending events for Hero & Trending row
        const trendingRes = await api.events.getTrending();
        if (trendingRes.success) {
          setTrendingEvents(trendingRes.data);
        }

        // Fetch recommended events filtered by city if selected
        const params = { limit: 8, sort: 'popular' };
        if (selectedCity && selectedCity !== 'All Cities') {
          params.city = selectedCity;
        }
        const recRes = await api.events.getAll(params);
        if (recRes.success) {
          setRecommendedEvents(recRes.data);
        }
      } catch (err) {
        console.error('Failed to load homepage data:', err);
        setError('Unable to load live events. Please ensure backend and MySQL are running.');
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, [selectedCity]);

  return (
    <div className="space-y-16 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Error notification if backend unreachable */}
        {error && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Hero Carousel */}
        {loading ? (
          <div className="h-[400px] w-full rounded-3xl bg-slate-100 animate-pulse flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
          </div>
        ) : (
          <HeroCarousel events={trendingEvents} />
        )}

        {/* 2. Quick Category Cards */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight flex items-center space-x-2">
              <span>Browse by Category</span>
            </h2>
          </div>
          <CategoryBar />
        </section>

        {/* 3. Trending Events Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight flex items-center space-x-2">
                <Flame className="w-6 h-6 text-orange-500 fill-orange-500" />
                <span>Trending Events</span>
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                The most popular live shows and screenings happening right now
              </p>
            </div>
            <Link
              to="/events?sort=popular"
              className="inline-flex items-center space-x-1 text-sm font-semibold text-brand-600 hover:text-brand-700 group"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-72 rounded-2xl bg-slate-100 animate-pulse"></div>
              ))}
            </div>
          ) : trendingEvents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trendingEvents.slice(0, 4).map((event) => (
                <EventCard key={event.event_id} event={event} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center bg-slate-50 rounded-2xl">
              No trending events currently available.
            </p>
          )}
        </section>

        {/* 4. Recommended Events Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight flex items-center space-x-2">
                <Sparkles className="w-6 h-6 text-brand-600" />
                <span>Recommended Events</span>
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Curated experiences {selectedCity && selectedCity !== 'All Cities' ? `in ${selectedCity}` : 'across all venues'}
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center space-x-1 text-sm font-semibold text-brand-600 hover:text-brand-700 group"
            >
              <span>Explore All</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-72 rounded-2xl bg-slate-100 animate-pulse"></div>
              ))}
            </div>
          ) : recommendedEvents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendedEvents.map((event) => (
                <EventCard key={event.event_id} event={event} />
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
              <p className="text-slate-600 font-medium">No events found in {selectedCity}.</p>
              <Link to="/events" className="text-sm font-semibold text-brand-600 hover:underline inline-block">
                View events in all cities →
              </Link>
            </div>
          )}
        </section>

        {/* 5. Platform Value Highlights */}
        <section className="bg-slate-50 rounded-3xl p-8 sm:p-12 border border-slate-200/80">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h3 className="text-2xl font-bold text-navy-900">Why Book on TicketHub?</h3>
            <p className="text-sm text-slate-500 mt-2">
              Commercial-grade ticketing powered by an academic 3NF normalized relational database engine
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-lg text-navy-900">5-Minute Real-Time Hold</h4>
              <p className="text-sm text-slate-500 leading-relaxed">
                Atomic temporary seat reservation prevents double bookings and guarantees zero conflict while you checkout.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-lg text-navy-900">100% Verified E-Tickets</h4>
              <p className="text-sm text-slate-500 leading-relaxed">
                Unique encrypted QR code generation mapped 1-to-1 with physical venue seats for seamless entry scanning.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-lg text-navy-900">Multi-Channel Payments</h4>
              <p className="text-sm text-slate-500 leading-relaxed">
                Resilient 1:M retry payment architecture supporting UPI, Credit/Debit cards, Net Banking and digital wallets.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default HomePage;
