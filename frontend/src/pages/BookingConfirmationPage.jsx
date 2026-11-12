import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Download, 
  Calendar, 
  MapPin, 
  Ticket, 
  ArrowRight, 
  Printer, 
  QrCode, 
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { api } from '../services/api';

const BookingConfirmationPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.bookings.getById(bookingId);
        if (res.success && res.data) {
          setBooking(res.data);
        }
      } catch (err) {
        console.error('Failed to load confirmed booking:', err);
        setError(err.message || 'Unable to load booking confirmation.');
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Generating verified ticket passes...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-slate-600 font-medium">{error || 'Booking record could not be found.'}</p>
        <Link to="/" className="text-sm font-semibold text-brand-600 hover:underline">
          Return to Homepage →
        </Link>
      </div>
    );
  }

  const seatsList = (booking.seats || []).map(s => s.seat_number).join(', ');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Success Celebration Banner (Screen 6 in Mockup) */}
      <div className="text-center space-y-3">
        <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm ring-8 ring-emerald-50">
          <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
        </div>
        <h1 className="text-3xl font-extrabold text-navy-900 tracking-tight">
          Booking Confirmed! 🎉
        </h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Your payment was cryptographically verified and your tickets have been issued.
        </p>
      </div>

      {/* Main Ticket Card (Screen 6) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden print:border-none print:shadow-none">
        
        {/* Event Banner header */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-navy-950 via-navy-900 to-brand-950 text-white space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-widest text-brand-400 bg-brand-900/60 px-3 py-1 rounded-full border border-brand-500/30">
              {booking.event_type || 'Event Entry Pass'}
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Confirmed
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-white">{booking.event_title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-2">
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-400" />
                <span>{booking.event_date} at {booking.start_time ? booking.start_time.slice(0, 5) : '18:00'}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-400" />
                <span>{booking.venue_name}, {booking.city}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Info Row */}
        <div className="grid grid-cols-3 divide-x divide-slate-100 bg-slate-50/80 p-4 border-b border-slate-100 text-center">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block uppercase">Booking ID</span>
            <span className="font-mono text-sm font-bold text-navy-900">THB{booking.booking_id.toString().padStart(6, '0')}</span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block uppercase">Booked Seats</span>
            <span className="font-mono text-sm font-bold text-navy-900">{seatsList}</span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block uppercase">Total Paid</span>
            <span className="text-sm font-bold text-emerald-600">₹{Math.round(booking.total_amount)}</span>
          </div>
        </div>

        {/* Individual QR Tickets Section */}
        <div className="p-6 sm:p-8 space-y-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-2">
            <QrCode className="w-4 h-4 text-brand-600" />
            <span>Digital QR Passes ({booking.tickets?.length || 0})</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {(booking.tickets || []).map((tkt, idx) => (
              <div
                key={tkt.ticket_id}
                className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col items-center text-center space-y-3 shadow-sm hover:border-brand-300 transition-colors"
              >
                {/* QR Code image */}
                {tkt.qr_code_image ? (
                  <div className="p-2 rounded-xl border border-slate-100 bg-white shadow-inner">
                    <img
                      src={tkt.qr_code_image}
                      alt={`Ticket QR for seat ${tkt.seat_number}`}
                      className="w-40 h-40 object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-40 h-40 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                    <QrCode className="w-12 h-12" />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-lg font-black text-navy-900">Seat {tkt.seat_number}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-50 text-brand-600 border border-brand-200">
                      {tkt.seat_type}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 break-all">{tkt.qr_code}</p>
                </div>

                <div className="w-full pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center space-x-1 text-emerald-600 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Scan at Entry</span>
                  </span>
                  <span>Pass #{idx + 1}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Verification note */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-500 text-center">
            Present this digital QR code on your mobile device at the venue turnstiles for instant gate verification.
          </div>
        </div>

      </div>

      {/* Action Buttons (Screen 6 in Mockup) */}
      <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 print:hidden">
        <button
          onClick={handlePrint}
          className="w-full sm:w-1/2 py-3.5 px-6 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-sm text-slate-700 shadow-sm transition-all flex items-center justify-center space-x-2"
        >
          <Printer className="w-4 h-4 text-slate-500" />
          <span>Download / Print Ticket</span>
        </button>

        <button
          onClick={() => navigate('/my-bookings')}
          className="w-full sm:w-1/2 py-3.5 px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 font-bold text-sm text-white shadow-md shadow-brand-600/20 transition-all flex items-center justify-center space-x-2"
        >
          <span>View My Bookings</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

export default BookingConfirmationPage;
