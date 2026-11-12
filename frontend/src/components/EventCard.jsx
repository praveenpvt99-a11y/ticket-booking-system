import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Tag } from 'lucide-react';

const formatDisplayDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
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

const getCategoryColor = (cat) => {
  switch (cat) {
    case 'CONCERT':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'MOVIE':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'SPORTS':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'COLLEGE_EVENT':
    case 'COLLEGE':
      return 'bg-blue-100 text-brand-700 border-blue-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const EventCard = ({ event }) => {
  const navigate = useNavigate();

  const startingPrice = event.min_price > 0 ? `₹${Math.round(event.min_price)}` : 'Free';
  const categoryLabel = formatCategoryName(event.event_type);
  const categoryBadgeClass = getCategoryColor(event.event_type);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col h-full">
      {/* Event Image Container */}
      <Link to={`/events/${event.event_id}`} className="relative block overflow-hidden aspect-[16/10] bg-slate-100">
        <img
          src={event.image_url || '/images/events/concert.jpg'}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = '/images/events/concert.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60"></div>
        
        {/* Category Pill Badge */}
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full border backdrop-blur-md shadow-sm ${categoryBadgeClass}`}>
          {categoryLabel}
        </span>

        {/* City badge on right */}
        {event.city && (
          <span className="absolute top-3 right-3 text-xs font-medium px-2 py-0.5 rounded-md bg-black/60 text-white backdrop-blur-md">
            {event.city}
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="p-5 flex flex-col flex-grow justify-between space-y-4">
        <div className="space-y-2">
          <Link to={`/events/${event.event_id}`}>
            <h3 className="font-bold text-lg text-navy-900 group-hover:text-brand-600 transition-colors line-clamp-1">
              {event.title}
            </h3>
          </Link>

          {/* Date and Time */}
          <div className="flex items-center text-xs text-slate-500 space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-600 flex-shrink-0" />
            <span>{formatDisplayDate(event.event_date)}</span>
            {event.start_time && (
              <>
                <span>•</span>
                <span>{event.start_time.slice(0, 5)}</span>
              </>
            )}
          </div>

          {/* Venue & City */}
          <div className="flex items-center text-xs text-slate-500 space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{event.venue_name || event.city}</span>
          </div>
        </div>

        {/* Bottom row: Price & Book button */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">From</span>
            <span className="text-base font-bold text-navy-900">{startingPrice}</span>
          </div>

          <button
            onClick={() => navigate(`/events/${event.event_id}`)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-all duration-150 active:scale-95"
          >
            Book Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
