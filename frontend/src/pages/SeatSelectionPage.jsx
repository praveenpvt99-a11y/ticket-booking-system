import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Clock, 
  Check, 
  Info, 
  AlertCircle, 
  Loader2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Sparkles,
  Ticket
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SeatSelectionPage = () => {
  const { id: eventId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState(null);
  const [rows, setRows] = useState([]);
  const [tiers, setTiers] = useState({});
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState(null);

  // Fetch seats and event metadata
  const loadSeatMap = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.seats.getByEvent(eventId);
      if (res.success && res.data) {
        setEventData(res.data.event);
        setRows(res.data.rows);
        setTiers(res.data.tiers);

        // Restore pending seats if redirected after login
        const stored = sessionStorage.getItem('tickethub_pending_seats');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (String(parsed.eventId) === String(eventId) && Array.isArray(parsed.seatIds)) {
              const allSeats = (res.data.rows || []).flatMap(r => r.seats || []);
              const restored = allSeats.filter(s => parsed.seatIds.includes(s.event_seat_id) && s.status === 'AVAILABLE');
              if (restored.length > 0) {
                setSelectedSeats(restored);
              }
            }
          } catch (e) {
            console.error('Error restoring pending seats:', e);
          } finally {
            sessionStorage.removeItem('tickethub_pending_seats');
          }
        }
      }
    } catch (err) {
      console.error('Failed to load seat map:', err);
      setError(err.message || 'Unable to load seat availability.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeatMap();
  }, [eventId]);

  const toggleSeat = (seat) => {
    if (seat.status !== 'AVAILABLE') return;

    setSelectedSeats((prev) => {
      const isAlreadySelected = prev.some(s => s.event_seat_id === seat.event_seat_id);
      if (isAlreadySelected) {
        return prev.filter(s => s.event_seat_id !== seat.event_seat_id);
      } else {
        if (prev.length >= 8) {
          setError('You can select a maximum of 8 seats per booking.');
          return prev;
        }
        setError(null);
        return [...prev, seat];
      }
    });
  };

  const handleContinue = async () => {
    if (selectedSeats.length === 0) {
      setError('Please select at least one seat to continue.');
      return;
    }

    if (!isAuthenticated) {
      // Store selection in session and prompt sign-in
      sessionStorage.setItem('tickethub_pending_seats', JSON.stringify({
        eventId,
        seatIds: selectedSeats.map(s => s.event_seat_id)
      }));
      navigate('/login', { state: { from: `/events/${eventId}/seats` } });
      return;
    }

    try {
      setReserving(true);
      setError(null);
      const res = await api.seats.reserve({
        eventId: parseInt(eventId, 10),
        seatIds: selectedSeats.map(s => s.event_seat_id)
      });

      if (res.success && res.data.reservationId) {
        navigate(`/checkout/${res.data.reservationId}`);
      }
    } catch (err) {
      console.error('Reservation failed:', err);
      setError(err.message || 'Some of your selected seats are no longer available. Please choose other seats.');
      // Refresh seat map to show freshly taken seats
      await loadSeatMap();
      setSelectedSeats([]);
    } finally {
      setReserving(false);
    }
  };

  // Calculate pricing breakdown
  const totalAmount = selectedSeats.reduce((acc, s) => acc + s.price, 0);

  // Group selected by tier
  const selectedByTier = selectedSeats.reduce((acc, s) => {
    acc[s.seat_type] = (acc[s.seat_type] || 0) + 1;
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading live seat availability from database...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Stepper Navigation: Screen 4 in Mockup */}
      <div className="flex items-center justify-center space-y-0">
        <div className="flex items-center space-x-4 sm:space-x-8 text-sm">
          {/* Step 1 */}
          <div className="flex items-center space-x-2">
            <span className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
              1
            </span>
            <span className="font-bold text-navy-900">Select Seats</span>
          </div>

          <div className="w-8 sm:w-16 h-0.5 bg-slate-200"></div>

          {/* Step 2 */}
          <div className="flex items-center space-x-2 text-slate-400">
            <span className="w-7 h-7 rounded-full bg-slate-100 border border-slate-300 text-slate-500 flex items-center justify-center text-xs font-semibold">
              2
            </span>
            <span className="font-medium">Review & Pay</span>
          </div>

          <div className="w-8 sm:w-16 h-0.5 bg-slate-200"></div>

          {/* Step 3 */}
          <div className="flex items-center space-x-2 text-slate-400">
            <span className="w-7 h-7 rounded-full bg-slate-100 border border-slate-300 text-slate-500 flex items-center justify-center text-xs font-semibold">
              3
            </span>
            <span className="font-medium">Confirmation</span>
          </div>
        </div>
      </div>

      {/* Header Info Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <Link
            to={`/events/${eventId}`}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Event Details</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
            {eventData?.title}
          </h1>
          <p className="text-xs text-slate-500">
            {eventData?.venue_name}, {eventData?.city} • {eventData?.event_date} at {eventData?.start_time ? eventData.start_time.slice(0, 5) : '18:00'}
          </p>
        </div>

        {/* Tier Price Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {tiers.VIP && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
              VIP: ₹{Math.round(tiers.VIP.price)} ({tiers.VIP.available} left)
            </span>
          )}
          {tiers.PREMIUM && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-brand-700 border border-brand-200">
              Premium: ₹{Math.round(tiers.PREMIUM.price)} ({tiers.PREMIUM.available} left)
            </span>
          )}
          {tiers.REGULAR && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              Regular: ₹{Math.round(tiers.REGULAR.price)} ({tiers.REGULAR.available} left)
            </span>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Seat Map Area + Right Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Seat Matrix Grid Container (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col items-center relative overflow-hidden">
          
          {/* Zoom controls */}
          <div className="absolute top-4 right-4 flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1 z-10">
            <button
              onClick={() => setZoomLevel(prev => Math.max(0.8, prev - 0.1))}
              className="p-1.5 text-slate-500 hover:text-navy-900 rounded-lg hover:bg-white"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-semibold text-slate-500 px-1">{Math.round(zoomLevel * 100)}%</span>
            <button
              onClick={() => setZoomLevel(prev => Math.min(1.3, prev + 0.1))}
              className="p-1.5 text-slate-500 hover:text-navy-900 rounded-lg hover:bg-white"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Curved Screen Banner (Screen 4) */}
          <div className="w-full max-w-lg mb-10 text-center">
            <div className="h-2.5 w-full bg-gradient-to-b from-brand-300 via-brand-500 to-transparent rounded-t-full shadow-sm"></div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-2">
              All Eyes This Way • Stage / Screen
            </div>
          </div>

          {/* Seat Grid Viewport */}
          <div
            className="w-full overflow-x-auto pb-6 transition-transform duration-200 flex justify-center"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
          >
            <div className="space-y-3 min-w-[500px]">
              {rows.map((rowObj) => (
                <div key={rowObj.row} className="flex items-center justify-center space-x-4">
                  {/* Row Label */}
                  <span className="w-6 text-xs font-extrabold text-slate-400 text-center">
                    {rowObj.row}
                  </span>

                  {/* Seat Buttons */}
                  <div className="flex items-center space-x-2 sm:space-x-2.5">
                    {rowObj.seats.map((seat) => {
                      const isSelected = selectedSeats.some(s => s.event_seat_id === seat.event_seat_id);
                      const isAvailable = seat.status === 'AVAILABLE';
                      const isReserved = seat.status === 'RESERVED';
                      const isBooked = seat.status === 'BOOKED';

                      let seatClasses = '';
                      if (isSelected) {
                        seatClasses = 'bg-brand-600 text-white border-brand-600 shadow-md scale-105';
                      } else if (isAvailable) {
                        seatClasses = 'bg-white border-brand-400 text-brand-700 hover:bg-brand-50 hover:border-brand-600 hover:scale-105';
                      } else if (isReserved) {
                        seatClasses = 'bg-purple-100 border-purple-300 text-purple-400 cursor-not-allowed';
                      } else {
                        // BOOKED
                        seatClasses = 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed';
                      }

                      return (
                        <button
                          key={seat.event_seat_id}
                          disabled={!isAvailable}
                          onClick={() => toggleSeat(seat)}
                          title={`${seat.seat_number} • ${seat.seat_type} • ₹${Math.round(seat.price)} (${seat.status})`}
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border text-xs font-bold transition-all duration-150 flex items-center justify-center relative ${seatClasses}`}
                        >
                          {isSelected ? (
                            <Check className="w-4 h-4 stroke-[3]" />
                          ) : (
                            <span>{seat.col}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row Label right */}
                  <span className="w-6 text-xs font-extrabold text-slate-400 text-center">
                    {rowObj.row}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Seat Status Legend */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-6 border-t border-slate-100 text-xs text-slate-600 mt-6">
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-lg border border-brand-400 bg-white"></span>
              <span>Available</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
              <span>Selected</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-lg bg-purple-100 border border-purple-300"></span>
              <span>Reserved (On Hold)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-5 h-5 rounded-lg bg-slate-200 border border-slate-300"></span>
              <span>Booked</span>
            </div>
          </div>

        </div>

        {/* Right Sidebar: Your Selection (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6 sticky top-24">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-lg text-navy-900">Your Selection</h3>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-600">
                {selectedSeats.length} / 8 Seats
              </span>
            </div>

            {/* Selected Seats Chips */}
            {selectedSeats.length > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.map((seat) => (
                    <span
                      key={seat.event_seat_id}
                      className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold"
                    >
                      <span>{seat.seat_number}</span>
                      <span className="text-[10px] text-brand-500 uppercase">({seat.seat_type})</span>
                      <button
                        onClick={() => toggleSeat(seat)}
                        className="text-brand-400 hover:text-brand-700 ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                {/* Subtotal breakdown */}
                <div className="space-y-2 pt-3 border-t border-slate-100 text-sm">
                  {Object.entries(selectedByTier).map(([tier, count]) => {
                    const price = tiers[tier]?.price || 0;
                    return (
                      <div key={tier} className="flex justify-between text-slate-600 text-xs">
                        <span>{count} × {tier} (₹{Math.round(price)})</span>
                        <span className="font-semibold text-navy-900">₹{Math.round(count * price)}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Total */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-base text-navy-900">Total Price</span>
                  <span className="font-extrabold text-2xl text-navy-900">
                    ₹{Math.round(totalAmount)}
                  </span>
                </div>

                {/* Reservation Notice */}
                <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200/80 text-xs text-amber-800 flex items-start space-x-2">
                  <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Seats will be held for exactly <strong>5 minutes</strong> once you click continue.
                  </span>
                </div>

                {/* Action CTA */}
                <button
                  onClick={handleContinue}
                  disabled={reserving}
                  className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold rounded-xl text-sm shadow-md shadow-brand-600/20 transition-all flex items-center justify-center space-x-2"
                >
                  {reserving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Locking Seats in MySQL...</span>
                    </>
                  ) : (
                    <span>Continue to Checkout →</span>
                  )}
                </button>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2 text-slate-400">
                <Ticket className="w-10 h-10 mx-auto text-slate-300 -rotate-45" />
                <p className="text-sm font-medium">No seats selected yet.</p>
                <p className="text-xs text-slate-400">
                  Click on any available white seat on the map to begin.
                </p>
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
};

export default SeatSelectionPage;
