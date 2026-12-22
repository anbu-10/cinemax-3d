import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw, Ticket } from 'lucide-react';
import { api } from '../api/client';
import type { Booking } from '../types';
import { formatCurrency } from '../utils/formatters';

export const PaymentResultPage = () => {
  const { bookingId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status') || 'failed';
  const reason = searchParams.get('reason') || 'The payment could not be verified.';

  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (bookingId) {
      api.getBooking(bookingId).then((res) => setBooking(res.booking)).catch(() => {});
    }
  }, [bookingId]);

  const isSuccess = status === 'success' && booking?.status === 'confirmed';

  return (
    <div className="mx-auto max-w-2xl px-4 py-20">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-strong rounded-3xl p-8 sm:p-10 text-center glow-border space-y-6"
      >
        {isSuccess ? (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 shadow-[0_0_40px_rgba(16,185,129,0.4)]">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Payment Verified</p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">Booking Confirmed!</h1>
              <p className="mt-2 text-sm text-slate-300">
                Your seats are permanently reserved for <strong>{booking?.movie.title}</strong>.
              </p>
            </div>

            {booking && (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Booking ID</span>
                  <span className="font-mono font-bold text-purple-200">{booking.bookingCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Transaction ID</span>
                  <span className="font-mono text-xs text-cyan-300">{booking.payment?.razorpayPaymentId || 'Verified'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Seats</span>
                  <span className="font-semibold text-white">{booking.seatCodes.join(', ')}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2">
                  <span className="text-slate-400">Total Paid</span>
                  <span className="font-bold text-emerald-300">{formatCurrency(booking.totalAmount)}</span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link to={`/ticket/${bookingId}`} className="btn-cinemax px-7 py-3">
                <Ticket className="h-4 w-4" /> View Digital E-Ticket
              </Link>
              <Link
                to="/profile?tab=bookings"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                My Bookings <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300">
              <AlertCircle className="h-10 w-10" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-rose-300">Payment Unsuccessful</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-white">Booking Not Confirmed</h1>
              <p className="mt-2 text-sm text-slate-300 max-w-md mx-auto">{reason}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link to={`/checkout/${bookingId}`} className="btn-cinemax px-7 py-3">
                <RefreshCw className="h-4 w-4" /> Retry Payment
              </Link>
              <Link
                to="/movies"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Browse Movies
              </Link>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};
