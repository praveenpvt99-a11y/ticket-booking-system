import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Clock, 
  ShieldCheck, 
  CreditCard, 
  Smartphone, 
  Building2, 
  Wallet, 
  AlertCircle, 
  Loader2, 
  CheckCircle2,
  Calendar,
  MapPin,
  RefreshCw,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';

const CheckoutPage = () => {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [reservation, setReservation] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(300);
  const [isExpired, setIsExpired] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  // Simulation modal state
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);

  // Fetch reservation details on mount
  useEffect(() => {
    const fetchReservation = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.seats.getReservation(reservationId);
        if (res.success && res.data) {
          setReservation(res.data);
          setSecondsRemaining(res.data.expiresInSeconds);
          if (res.data.isExpired || res.data.expiresInSeconds <= 0) {
            setIsExpired(true);
          }
        }
      } catch (err) {
        console.error('Failed to load reservation:', err);
        setError(err.message || 'Unable to load reservation details.');
      } finally {
        setLoading(false);
      }
    };

    fetchReservation();
  }, [reservationId]);

  // Synchronized countdown timer
  useEffect(() => {
    if (isExpired || secondsRemaining <= 0) return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isExpired, secondsRemaining]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePay = async () => {
    if (isExpired) {
      setError('Your 5-minute hold has expired. Please select your seats again.');
      return;
    }

    try {
      setProcessing(true);
      setError(null);

      // 1. Create order on backend (creates PENDING booking & payment attempt)
      const orderRes = await api.payments.createOrder({
        reservationId: parseInt(reservationId, 10),
        paymentMethod,
        simulate: true // Dev simulation mode
      });

      if (orderRes.success && orderRes.data) {
        setPendingOrder(orderRes.data);
        setShowSimulatorModal(true);
      }
    } catch (err) {
      console.error('Order creation failed:', err);
      setError(err.message || 'Failed to initiate payment.');
    } finally {
      setProcessing(false);
    }
  };

  // Called when user simulates or completes payment
  const handleVerifyPayment = async (simulateSuccess = true) => {
    if (!pendingOrder) return;

    try {
      setProcessing(true);
      setError(null);

      if (!simulateSuccess) {
        // User aborted or payment failed
        await api.payments.fail({
          paymentId: pendingOrder.paymentId,
          reason: 'USER_SIMULATED_FAILURE'
        });
        setShowSimulatorModal(false);
        setError('Payment attempt failed. You can choose another payment method and retry.');
        return;
      }

      // 2. Verify signature on backend
      const verifyRes = await api.payments.verify({
        bookingId: pendingOrder.bookingId,
        paymentId: pendingOrder.paymentId,
        razorpayOrderId: pendingOrder.orderId,
        razorpayPaymentId: `pay_sim_${Date.now()}`,
        razorpaySignature: 'sim_valid_signature_tickethub',
        isSimulated: true
      });

      if (verifyRes.success && verifyRes.data) {
        setShowSimulatorModal(false);
        navigate(`/booking-confirmation/${verifyRes.data.bookingId}`, { replace: true });
      }
    } catch (err) {
      console.error('Verification failed:', err);
      setShowSimulatorModal(false);
      setError(err.message || 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading checkout summary...</p>
      </div>
    );
  }

  const seats = reservation?.seats || [];
  const seatSubtotal = seats.reduce((acc, s) => acc + s.price, 0);
  const convenienceFee = 50.00;
  const totalPayable = seatSubtotal + convenienceFee;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Stepper Navigation: Screen 5 in Mockup */}
      <div className="flex items-center justify-center space-y-0">
        <div className="flex items-center space-x-4 sm:space-x-8 text-sm">
          {/* Step 1 */}
          <div className="flex items-center space-x-2 text-emerald-600">
            <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
              ✓
            </span>
            <span className="font-semibold">Seats Selected</span>
          </div>

          <div className="w-8 sm:w-16 h-0.5 bg-emerald-500"></div>

          {/* Step 2 */}
          <div className="flex items-center space-x-2">
            <span className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
              2
            </span>
            <span className="font-bold text-navy-900">Review & Payment</span>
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

      {/* 5-Minute Countdown Hold Bar */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm transition-all ${
        isExpired 
          ? 'bg-rose-50 border-rose-200 text-rose-800' 
          : 'bg-brand-50/80 border-brand-200/80 text-brand-900'
      }`}>
        <div className="flex items-center space-x-3">
          <Clock className={`w-5 h-5 ${isExpired ? 'text-rose-600' : 'text-brand-600 animate-pulse'}`} />
          <span className="text-sm font-semibold">
            {isExpired
              ? 'Your 5-minute temporary reservation hold has expired!'
              : 'Your seats are locked and held exclusively for you:'}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {!isExpired ? (
            <span className="font-mono text-xl sm:text-2xl font-black text-brand-700 tracking-wider bg-white px-3 py-1 rounded-xl shadow-sm border border-brand-200">
              {formatTime(secondsRemaining)}
            </span>
          ) : (
            <Link
              to={`/events/${reservation?.event_id}/seats`}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm"
            >
              Re-select Seats
            </Link>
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

      {/* Main Two-Column Layout (Screen 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Booking Summary (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-navy-900">Booking Summary</h2>
            <p className="text-xs text-slate-400 mt-0.5">Reservation ID: #{reservationId}</p>
          </div>

          {/* Event Card Info */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <h3 className="font-bold text-base text-navy-900">{reservation?.event_title}</h3>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-600" />
                <span>{reservation?.event_date} at {reservation?.start_time ? reservation.start_time.slice(0, 5) : '18:00'}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{reservation?.venue_name}, {reservation?.city}</span>
              </div>
            </div>
          </div>

          {/* Seat details list */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Allocated Seats ({seats.length})
            </h4>
            <div className="space-y-2">
              {seats.map((seat) => (
                <div
                  key={seat.event_seat_id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50 text-sm"
                >
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-navy-900">{seat.seat_number}</span>
                    <span className="text-[11px] font-semibold text-brand-600 uppercase px-2 py-0.5 bg-brand-50 rounded-md">
                      {seat.seat_type}
                    </span>
                  </div>
                  <span className="font-semibold text-navy-900">₹{Math.round(seat.price)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Price Calculation breakdown */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Seats Subtotal</span>
              <span className="font-semibold text-navy-900">₹{Math.round(seatSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Convenience Fee (incl. GST)</span>
              <span className="font-semibold text-navy-900">₹{Math.round(convenienceFee)}</span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-base">
              <span className="font-bold text-navy-900">Total Payable</span>
              <span className="font-extrabold text-2xl text-navy-900">₹{Math.round(totalPayable)}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Payment Method Selection (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-navy-900">Choose Payment Method</h2>
            <p className="text-xs text-slate-400 mt-0.5">Secure, 256-bit encrypted checkout</p>
          </div>

          {/* Payment Method Radios (Screen 5) */}
          <div className="space-y-3">
            
            {/* UPI */}
            <label className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
              paymentMethod === 'UPI'
                ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="UPI"
                  checked={paymentMethod === 'UPI'}
                  onChange={() => setPaymentMethod('UPI')}
                  className="w-4 h-4 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex items-center space-x-2">
                  <Smartphone className="w-5 h-5 text-brand-600" />
                  <div>
                    <p className="font-bold text-sm text-navy-900">UPI (Google Pay, PhonePe, Paytm)</p>
                    <p className="text-xs text-slate-500">Instant approval via UPI app</p>
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-black tracking-wider text-brand-700 bg-white px-2 py-0.5 rounded border border-brand-200">
                UPI
              </span>
            </label>

            {/* Credit / Debit Card */}
            <label className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
              paymentMethod === 'CARD'
                ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CARD"
                  checked={paymentMethod === 'CARD'}
                  onChange={() => setPaymentMethod('CARD')}
                  className="w-4 h-4 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="font-bold text-sm text-navy-900">Credit / Debit Card</p>
                    <p className="text-xs text-slate-500">Visa, Mastercard, RuPay</p>
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                Cards
              </span>
            </label>

            {/* Net Banking */}
            <label className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
              paymentMethod === 'NET_BANKING'
                ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}>
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="NET_BANKING"
                  checked={paymentMethod === 'NET_BANKING'}
                  onChange={() => setPaymentMethod('NET_BANKING')}
                  className="w-4 h-4 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex items-center space-x-2">
                  <Building2 className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="font-bold text-sm text-navy-900">Net Banking</p>
                    <p className="text-xs text-slate-500">All major Indian banks</p>
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                NetBanking
              </span>
            </label>

          </div>

          {/* Gateway Test Mode Badge */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Razorpay Test Mode & Simulator Enabled</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
              Verified
            </span>
          </div>

          {/* Pay CTA */}
          <button
            onClick={handlePay}
            disabled={processing || isExpired}
            className="w-full py-4 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-extrabold rounded-2xl text-base shadow-lg shadow-brand-600/20 transition-all flex items-center justify-center space-x-2 active:scale-98"
          >
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Initiating Payment...</span>
              </>
            ) : (
              <span>Pay ₹{Math.round(totalPayable)}</span>
            )}
          </button>
        </div>

      </div>

      {/* Development Gateway Simulator Modal */}
      {showSimulatorModal && pendingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-xs">
                  ₹
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-base">Razorpay Test Gateway</h3>
                  <p className="text-[11px] text-slate-500">Order #{pendingOrder.orderId}</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Test Mode
              </span>
            </div>

            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-sm">
              <div className="flex justify-between text-slate-600 text-xs">
                <span>Event</span>
                <span className="font-bold text-navy-900">{pendingOrder.eventTitle}</span>
              </div>
              <div className="flex justify-between text-slate-600 text-xs">
                <span>Seats</span>
                <span className="font-bold text-navy-900">{pendingOrder.seatsCount} Seats</span>
              </div>
              <div className="flex justify-between text-slate-600 text-xs">
                <span>Payment Method</span>
                <span className="font-bold text-brand-600">{paymentMethod}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-base">
                <span className="font-bold text-navy-900">Total Charge</span>
                <span className="font-black text-navy-900">₹{Math.round(pendingOrder.amount)}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs text-slate-500 text-center">
                Simulate gateway response. The backend verifies cryptographic integrity before confirming the booking.
              </p>

              <button
                onClick={() => handleVerifyPayment(true)}
                disabled={processing}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Simulate Successful Payment</span>
              </button>

              <button
                onClick={() => handleVerifyPayment(false)}
                disabled={processing}
                className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Simulate Payment Failure / Abort</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default CheckoutPage;
