import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Calendar, 
  MapPin, 
  Clock, 
  Share2, 
  Heart, 
  CheckCircle2, 
  Building2, 
  Users, 
  Tag, 
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Ticket
} from 'lucide-react';
import { api } from '../services/api';

const formatDisplayDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const formatCategoryName = (cat) => {
  switch (cat) {
    case 'MOVIE':
      return 'Movie';
    case 'CONCERT':
      return 'Concert';
    case 'SPORTS':
      return 'Sports';
    case 'COLLEGE_EVENT':
    case 'COLLEGE':
      return 'College Fest';
    default:
      return cat || 'Event';
  }
};

const EventDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('about');
  const [showSeatPreviewModal, setShowSeatPreviewModal] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.events.getById(id);
        if (res.success) {
          setEvent(res.data);
        }
      } catch (err) {
        console.error('Error fetching event details:', err);
        setError(err.message || 'Unable to load event details.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading event information from database...</p>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-2xl font-bold text-navy-900">Event Not Found</h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          {error || "The event you are looking for does not exist or has been removed."}
        </p>
        <Link
          to="/events"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore Events</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Breadcrumb / Back Button */}
      <div>
        <Link
          to="/events"
          className="inline-flex items-center space-x-2 text-sm font-semibold text-slate-600 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events</span>
        </Link>
      </div>

      {/* Main Event Showcase Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Cover Image */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden aspect-[16/10] bg-slate-100 shadow-md relative group">
            <img
              src={event.image_url || '/images/events/concert.jpg'}
              alt={event.title}
              className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
              onError={(e) => {
                e.target.src = '/images/events/concert.jpg';
              }}
            />
            <div className="absolute top-4 left-4">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-600 text-white shadow-md">
                {formatCategoryName(event.event_type)}
              </span>
            </div>
            {event.status && (
              <div className="absolute top-4 right-4">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/60 backdrop-blur-md text-white">
                  {event.status}
                </span>
              </div>
            )}
          </div>

          {/* Right Info Box */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              
              {/* Category & Status */}
              <div className="flex items-center space-x-2">
                <span className="text-xs uppercase font-extrabold tracking-wider text-brand-600 bg-brand-50 px-2.5 py-1 rounded-md">
                  {formatCategoryName(event.event_type)}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500">{event.city}</span>
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight leading-tight">
                {event.title}
              </h1>

              {/* Tagline / short description */}
              <p className="text-sm text-slate-600 line-clamp-3">
                {event.description}
              </p>

              {/* Date & Time */}
              <div className="flex items-start space-x-3 text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <Calendar className="w-5 h-5 text-brand-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">{formatDisplayDate(event.event_date)}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {event.start_time ? event.start_time.slice(0, 5) : '18:00'}
                    {event.end_time ? ` - ${event.end_time.slice(0, 5)}` : ''}
                  </p>
                </div>
              </div>

              {/* Venue & Location */}
              <div className="flex items-start space-x-3 text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <MapPin className="w-5 h-5 text-brand-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">{event.venue_name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{event.venue_address}, {event.city}</p>
                </div>
              </div>

              {/* Price & Seat Availability Row */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Starting from</span>
                  <span className="text-2xl font-extrabold text-navy-900">
                    {event.min_price > 0 ? `₹${Math.round(event.min_price)}` : 'Free'}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400 block font-medium">Available Seats</span>
                  <span className="text-sm font-bold text-emerald-600">
                    {event.available_seats} / {event.total_seats || event.venue_capacity} Available
                  </span>
                </div>
              </div>

            </div>

            {/* CTAs */}
            <div className="pt-4 border-t border-slate-100 flex items-center space-x-3">
              <button
                onClick={() => navigate(`/events/${event.event_id}/seats`)}
                className="flex-1 py-3.5 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-md shadow-brand-600/20 transition-all duration-150 active:scale-98 text-center"
              >
                Book Tickets
              </button>

              <button
                onClick={() => setIsSaved(!isSaved)}
                aria-label="Save to Wishlist"
                className={`p-3.5 rounded-xl border transition-colors ${
                  isSaved
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-navy-900 hover:bg-slate-50'
                }`}
              >
                <Heart className={`w-5 h-5 ${isSaved ? 'fill-rose-600' : ''}`} />
              </button>
            </div>

          </div>

        </div>
      </div>

      {/* Tabs Section: About / Venue / Terms */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 shadow-sm space-y-6">
        
        {/* Tab Headers */}
        <div className="flex items-center space-x-8 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('about')}
            className={`pb-4 text-sm font-bold tracking-tight transition-all relative ${
              activeTab === 'about'
                ? 'text-brand-600'
                : 'text-slate-500 hover:text-navy-900'
            }`}
          >
            <span>About Event</span>
            {activeTab === 'about' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('venue')}
            className={`pb-4 text-sm font-bold tracking-tight transition-all relative ${
              activeTab === 'venue'
                ? 'text-brand-600'
                : 'text-slate-500 hover:text-navy-900'
            }`}
          >
            <span>Venue Details</span>
            {activeTab === 'venue' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('terms')}
            className={`pb-4 text-sm font-bold tracking-tight transition-all relative ${
              activeTab === 'terms'
                ? 'text-brand-600'
                : 'text-slate-500 hover:text-navy-900'
            }`}
          >
            <span>Terms & Info</span>
            {activeTab === 'terms' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full"></span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'about' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-bold text-navy-900">Event Description</h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                {event.description}
              </p>

              {/* Seat Tiers Pricing Card */}
              {event.seat_tiers && event.seat_tiers.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-100 space-y-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Seat Categories & Pricing Tiers
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {event.seat_tiers.map((tier) => (
                      <div
                        key={tier.seat_type}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold text-brand-600 uppercase">
                            {tier.seat_type}
                          </span>
                          <p className="text-lg font-extrabold text-navy-900 mt-1">
                            ₹{Math.round(tier.price)}
                          </p>
                        </div>
                        <span className="text-[11px] text-slate-500 mt-2">
                          {tier.available_seats} seats remaining
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Specs Sidebar */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4 h-fit">
              <h4 className="text-sm font-bold text-navy-900 uppercase tracking-wider">
                Event Specifications
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Estimated Duration</span>
                  <span className="font-semibold text-navy-900">~ 3 to 4 Hours</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Audio / Language</span>
                  <span className="font-semibold text-navy-900">English, Kannada, Hindi</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Age Restriction</span>
                  <span className="font-semibold text-navy-900">All Ages Welcome</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Ticket Delivery</span>
                  <span className="font-semibold text-emerald-600">Instant Digital QR</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'venue' && (
          <div className="space-y-6">
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-brand-600">
                  <Building2 className="w-5 h-5" />
                  <h3 className="font-bold text-navy-900 text-lg">{event.venue_name}</h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {event.venue_address}, {event.city}
                </p>
                <div className="flex items-center space-x-2 text-sm text-slate-500">
                  <Users className="w-4 h-4 text-slate-400" />
                  <span>Total Hall / Ground Capacity: <strong>{event.venue_capacity.toLocaleString()} attendees</strong></span>
                </div>
              </div>

              <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200/60">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Venue Facilities</h4>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Free Parking Available</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Wheelchair Accessible</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Food & Refreshments</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Air Conditioned</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="space-y-4 text-sm text-slate-600 leading-relaxed max-w-3xl">
            <h3 className="font-bold text-navy-900 text-base">Booking Terms & Guidelines</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>Entry is strictly permitted upon scanning the unique QR code on your TicketHub digital pass.</li>
              <li>Seats are reserved atomically using a 5-minute database hold lock. Once confirmed, seats cannot be transferred to another user.</li>
              <li>Please arrive at the venue at least 30 minutes prior to scheduled start time for security clearance.</li>
              <li>Outside eatables and beverages are not allowed inside the auditorium/arena.</li>
              <li>Cancellations are subject to event organizer policy as defined in Phase 2 booking workflows.</li>
            </ul>
          </div>
        )}

      </div>

      {/* Phase 2 Seat Selection Preview Modal */}
      {showSeatPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 text-center">
            
            <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto shadow-inner">
              <Ticket className="w-8 h-8 -rotate-45" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
                Phase 1 Active • Phase 2 Preview
              </span>
              <h3 className="text-2xl font-bold text-navy-900">Seat Selection Coming Soon</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                You selected <strong>"{event.title}"</strong> at <strong>{event.venue_name}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-left space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-navy-900">Phase 1 Implementation Complete:</p>
              <div className="flex items-center space-x-1.5 text-emerald-600 font-medium">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Live Event, Venue & Price Data connected to MySQL</span>
              </div>
              <div className="flex items-center space-x-1.5 text-emerald-600 font-medium">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>JWT Authentication & Customer Profile ready</span>
              </div>
              <div className="pt-2 border-t border-slate-200 text-slate-500">
                <strong>Phase 2 Upcoming:</strong> Interactive 2D Seat Matrix, 5-minute temporary hold locking, checkout summary, and mock payment gateway.
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => setShowSeatPreviewModal(false)}
                className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-sm shadow-md shadow-brand-600/20 transition-colors"
              >
                Got It
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default EventDetailsPage;
