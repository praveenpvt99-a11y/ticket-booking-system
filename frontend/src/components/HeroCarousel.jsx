import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

const formatDisplayDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const HeroCarousel = ({ events = [] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  // If no events provided, fallback
  const slides = events.length > 0 ? events.slice(0, 5) : [];

  // Auto rotate every 6 seconds
  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slides.length]);

  if (slides.length === 0) {
    return null;
  }

  const current = slides[currentIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <div className="relative rounded-3xl overflow-hidden bg-navy-950 text-white shadow-2xl">
      {/* Background Image with Dark Gradient Overlays */}
      <div className="relative h-[380px] sm:h-[440px] md:h-[480px] w-full overflow-hidden">
        <img
          key={current.event_id}
          src={current.image_url || '/images/events/concert.jpg'}
          alt={current.title}
          className="w-full h-full object-cover object-center animate-fade-in transition-transform duration-1000 scale-100 hover:scale-105"
          onError={(e) => {
            e.target.src = '/images/events/concert.jpg';
          }}
        />
        {/* Gradients to match design mockup */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/75 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-transparent"></div>

        {/* Hero Content Panel */}
        <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12 md:px-16 max-w-3xl">
          <div className="space-y-4">
            
            {/* Category tag */}
            <span className="inline-block text-xs uppercase font-bold tracking-wider px-3 py-1 rounded-full bg-brand-600/30 text-brand-300 border border-brand-500/30 backdrop-blur-md">
              Featured {current.event_type ? current.event_type.replace('_', ' ') : 'Event'}
            </span>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              {current.title}
            </h1>

            {/* Tagline / Description */}
            <p className="text-sm sm:text-base text-slate-300 line-clamp-2 max-w-xl font-normal">
              {current.description || 'A Grand Musical Night in Mysuru with leading artists.'}
            </p>

            {/* Badges: Date & Venue */}
            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs sm:text-sm text-slate-200">
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-md border border-white/10">
                <Calendar className="w-4 h-4 text-brand-400" />
                <span>{formatDisplayDate(current.event_date)}</span>
              </div>
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-md border border-white/10">
                <MapPin className="w-4 h-4 text-brand-400" />
                <span>{current.venue_name || current.city}</span>
              </div>
              {current.min_price > 0 && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  From ₹{Math.round(current.min_price)}
                </div>
              )}
            </div>

            {/* CTA Button */}
            <div className="pt-3">
              <button
                onClick={() => navigate(`/events/${current.event_id}`)}
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm sm:text-base shadow-lg shadow-brand-600/30 transition-all duration-200 active:scale-95 group"
              >
                <span>Book Tickets</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      {slides.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            aria-label="Previous Slide"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNext}
            aria-label="Next Slide"
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center space-x-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  currentIndex === idx
                    ? 'w-6 h-2 bg-brand-500'
                    : 'w-2 h-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default HeroCarousel;
