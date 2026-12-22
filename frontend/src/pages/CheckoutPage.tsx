import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Clock,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  Wallet,
} from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import type { Booking, Offer, PaymentConfig } from '../types';
import { ErrorState } from '../components/ui/States';
import { useCountdown } from '../hooks/useMotionAndTimer';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDisplayDate, formatTime12h } from '../utils/formatters';
import { loadRazorpayScript, type RazorpayResponse } from '../utils/razorpay';

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI (Any App)', subtitle: 'Instant • Zero extra fee', icon: Smartphone },
  { id: 'gpay', label: 'Google Pay', subtitle: 'GPay UPI Intent', icon: Smartphone },
  { id: 'phonepe', label: 'PhonePe', subtitle: 'PhonePe UPI', icon: Smartphone },
  { id: 'card', label: 'Credit / Debit Card', subtitle: 'Handled by Razorpay SSL', icon: CreditCard },
  { id: 'netbanking', label: 'Net Banking', subtitle: 'All major Indian banks', icon: Building2 },
  { id: 'wallet', label: 'Digital Wallets', subtitle: 'Amazon Pay, Paytm & more', icon: Wallet },
];

export const CheckoutPage = () => {
  const { bookingId = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [promoInput, setPromoInput] = useState('');
  const [method, setMethod] = useState('upi');
  const [loading, setLoading] = useState(true);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timer = useCountdown(booking?.status === 'pending_payment' ? booking.lockExpiresAt : null);

  const loadCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, pRes, oRes] = await Promise.all([
        api.getBooking(bookingId),
        api.getPaymentConfig(),
        api.getOffers(),
      ]);
      setBooking(bRes.booking);
      setPaymentConfig(pRes);
      setOffers(oRes.offers);
      if (bRes.booking.status === 'confirmed') {
        navigate(`/ticket/${bRes.booking._id}`, { replace: true });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCheckout();
  }, [bookingId]);

  const handleApplyPromo = async (code: string) => {
    if (!booking) return;
    setApplyingPromo(true);
    try {
      const res = await api.applyOffer(booking._id, code.trim() || null);
      setBooking(res.booking);
      showToast({
        type: 'success',
        title: code ? `Offer ${code.toUpperCase()} applied!` : 'Promo removed',
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Promo code error', message: (err as Error).message });
    } finally {
      setApplyingPromo(false);
    }
  };

  const handlePayWithRazorpay = async () => {
    if (!booking) return;
    if (timer.isExpired) {
      showToast({ type: 'error', title: 'Reservation expired', message: 'Please pick seats again.' });
      return;
    }

    setPaying(true);
    try {
      // 1. Create authentic Razorpay order on backend
      const orderRes = await api.createPaymentOrder({
        bookingId: booking._id,
        preferredMethod: method,
      });

      // 2. Load official Razorpay Checkout script
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout script. Check your internet connection.');
      }

      // 3. Open official Razorpay gateway modal (card/UPI/PIN NEVER touch our servers)
      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        name: 'CINEMAX 3D',
        description: `${booking.movie.title} • ${booking.seatCodes.join(', ')}`,
        order_id: orderRes.order.id,
        prefill: orderRes.prefill,
        theme: { color: '#9333ea' },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyRes = await api.verifyPayment({
              bookingId: booking._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            showToast({
              type: 'success',
              title: 'Payment Verified!',
              message: 'Your CINEMAX 3D e-ticket is ready.',
            });
            navigate(`/payment-result/${verifyRes.booking._id}?status=success`);
          } catch (vErr) {
            navigate(`/payment-result/${booking._id}?status=failed&reason=${encodeURIComponent((vErr as Error).message)}`);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            showToast({ type: 'warning', title: 'Payment cancelled', message: 'Your seats stay locked until the timer runs out.' });
          },
        },
      });

      rzp.on('payment.failed', async (event) => {
        const desc = event.error?.description || 'Payment failed at gateway.';
        await api.reportPaymentFailure({
          bookingId: booking._id,
          razorpay_order_id: orderRes.order.id,
          reason: desc,
        }).catch(() => {});
        navigate(`/payment-result/${booking._id}?status=failed&reason=${encodeURIComponent(desc)}`);
      });

      rzp.open();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PAYMENT_GATEWAY_NOT_CONFIGURED') {
        showToast({
          type: 'warning',
          title: 'Razorpay Test Keys Not Set',
          message: 'Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in backend/.env to run real test-mode checkout.',
        });
      } else {
        showToast({ type: 'error', title: 'Unable to start payment', message: (err as Error).message });
      }
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-[480px] rounded-3xl skeleton" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <ErrorState message={error || 'Booking not found.'} onRetry={loadCheckout} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Header + Lock Timer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-300">Secure Checkout</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">Review & Pay</h1>
        </div>

        <div
          className={`inline-flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 font-mono text-sm font-bold ${
            timer.isExpired
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              : timer.remainingSeconds < 120
              ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>{timer.isExpired ? 'EXPIRED' : `Seats held: ${timer.formatted}`}</span>
        </div>
      </div>

      {/* Gateway not configured banner (honest status, never fakes success) */}
      {paymentConfig && !paymentConfig.configured && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-100 leading-relaxed">
            <p className="font-bold text-amber-300">Razorpay Test Mode Credentials Required</p>
            <p className="mt-0.5 text-amber-100/85">
              For security and authenticity, CINEMAX 3D never simulates fake payment confirmations. Add your free
              Razorpay Test keys (<code className="text-white">RAZORPAY_KEY_ID</code> and{' '}
              <code className="text-white">RAZORPAY_KEY_SECRET</code>) to{' '}
              <code className="text-white">backend/.env</code> and restart the backend to complete live test-mode payments.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Payment Methods & Promo */}
        <div className="lg:col-span-7 space-y-6">
          {/* Movie & Show Recap */}
          <div className="glass rounded-3xl p-5 flex gap-4">
            <img
              src={booking.movie.posterUrl}
              alt={booking.movie.title}
              className="h-28 w-20 rounded-xl object-cover border border-white/15 shrink-0"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">{booking.movie.title}</h2>
                <span className="rounded bg-purple-600/70 px-2 py-0.5 text-[10px] font-bold text-white">{booking.format}</span>
              </div>
              <p className="text-sm text-slate-300">{booking.theatre.name}, {booking.city}</p>
              <p className="text-xs text-slate-400">{booking.theatre.address}</p>
              <p className="text-xs text-cyan-300 font-semibold pt-1">
                {formatDisplayDate(booking.showDate)} • {formatTime12h(booking.showTime)} • {booking.screen?.name}
              </p>
              <p className="text-xs text-purple-200 font-semibold">
                Seats: {booking.seatCodes.join(', ')} ({booking.seatCodes.length})
              </p>
            </div>
          </div>

          {/* Promo Code */}
          <div className="glass rounded-3xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Tag className="h-4 w-4 text-pink-400" /> Apply Promo Code
            </h3>
            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g., IMAX20)"
                className="input-cinemax font-mono uppercase tracking-wider"
              />
              <button
                disabled={applyingPromo}
                onClick={() => handleApplyPromo(promoInput)}
                className="rounded-xl bg-purple-600 hover:bg-purple-500 px-5 text-sm font-bold text-white transition-colors shrink-0"
              >
                {applyingPromo ? '...' : 'Apply'}
              </button>
            </div>
            {booking.appliedOfferCode && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 text-xs text-emerald-300">
                <span>Applied: <strong>{booking.appliedOfferCode}</strong> (-{formatCurrency(booking.discountAmount)})</span>
                <button onClick={() => handleApplyPromo('')} className="text-rose-300 hover:underline">Remove</button>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {offers.slice(0, 3).map((o) => (
                <button
                  key={o._id}
                  onClick={() => {
                    setPromoInput(o.code);
                    handleApplyPromo(o.code);
                  }}
                  className="rounded-lg border border-dashed border-purple-400/40 bg-purple-500/10 px-2.5 py-1 text-[11px] font-mono text-purple-200 hover:bg-purple-500/20"
                >
                  {o.code}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="glass rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-400" /> Choose Payment Method
              </h3>
              <span className="text-[11px] text-slate-400">Powered by Razorpay</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_METHODS.map(({ id, label, subtitle, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    method === id
                      ? 'border-purple-400 bg-gradient-to-br from-purple-600/25 to-pink-600/15 text-white shadow-glow-purple'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-purple-400/40'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                    <Icon className="h-5 w-5 text-purple-300" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{label}</p>
                    <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
                  </div>
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              Card numbers, CVVs, and UPI PINs are entered strictly inside Razorpay’s PCI-DSS certified modal and are never stored by CINEMAX 3D.
            </p>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 glass-strong rounded-3xl p-6 space-y-5 glow-border lg:sticky lg:top-24">
          <h3 className="font-display text-xl font-bold text-white border-b border-white/10 pb-3">
            Payment Summary
          </h3>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Booking Ref</span>
              <span className="font-mono text-xs text-purple-200">{booking.bookingCode}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Tickets ({booking.seatCodes.length})</span>
              <span>{formatCurrency(booking.ticketSubtotal)}</span>
            </div>
            {booking.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount ({booking.appliedOfferCode})</span>
                <span>-{formatCurrency(booking.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400 text-xs">
              <span>Convenience Fee</span>
              <span>{formatCurrency(booking.convenienceFee)}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-xs">
              <span>GST (18%)</span>
              <span>{formatCurrency(booking.gstAmount)}</span>
            </div>

            <div className="border-t border-white/10 pt-3 flex justify-between items-baseline">
              <span className="font-display font-bold text-white">Amount Payable</span>
              <span className="font-display text-3xl font-bold gradient-text">
                {formatCurrency(booking.totalAmount)}
              </span>
            </div>
          </div>

          <button
            disabled={paying || timer.isExpired || !paymentConfig?.configured}
            onClick={handlePayWithRazorpay}
            className="btn-cinemax w-full py-4 text-base shadow-glow-pink"
          >
            <Lock className="h-4 w-4" />
            {paying
              ? 'Opening Razorpay...'
              : !paymentConfig?.configured
              ? 'Configure Razorpay Keys to Pay'
              : `Pay ${formatCurrency(booking.totalAmount)} via Razorpay`}
          </button>

          {timer.isExpired && (
            <Link
              to={`/movies/${booking.movie.slug}/theatres`}
              className="block text-center text-sm font-semibold text-pink-300 hover:underline"
            >
              Reservation expired — Select seats again
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
};
