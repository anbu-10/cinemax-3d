import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Printer,
  Ticket,
} from 'lucide-react';
import { api } from '../api/client';
import type { Booking } from '../types';
import { ErrorState } from '../components/ui/States';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatFullDate, formatTime12h } from '../utils/formatters';

export const ETicketPage = () => {
  const { bookingId = '' } = useParams();
  const { showToast } = useToast();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getBooking(bookingId)
      .then((res) => setBooking(res.booking))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handleDownloadPdf = async () => {
    if (!booking) return;
    setDownloading(true);
    try {
      const blob = await api.downloadTicketPdfBlob(booking._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CINEMAX3D-${booking.bookingCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ type: 'success', title: 'PDF E-Ticket Downloaded' });
    } catch (err) {
      showToast({ type: 'error', title: 'Download failed', message: (err as Error).message });
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-[440px] rounded-3xl skeleton" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState message={error || 'Ticket not found.'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link to="/profile?tab=bookings" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to My Bookings
        </Link>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
          <button
            disabled={downloading || booking.status !== 'confirmed'}
            onClick={handleDownloadPdf}
            className="btn-cinemax px-5 py-2 text-sm"
          >
            <Download className="h-4 w-4" /> {downloading ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Digital Holographic Ticket Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-[2rem] glass-strong glow-border shadow-[0_30px_90px_-15px_rgba(168,85,247,0.45)]"
      >
        <div className="h-2.5 w-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500" />

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Main Ticket Body */}
          <div className="md:col-span-8 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.24em] text-purple-300">
                  <Ticket className="h-3.5 w-3.5" /> CINEMAX 3D E-TICKET
                </p>
                <h1 className="mt-2 font-display text-3xl font-bold text-white">{booking.movie.title}</h1>
                <p className="mt-1 text-xs font-semibold text-cyan-300">
                  {booking.format} • {booking.movie.certificate} • {booking.screen?.name}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 shrink-0">
                <CheckCircle2 className="h-3.5 w-3.5" /> {booking.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-white/5 border border-white/10 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Theatre</p>
                <p className="mt-0.5 text-sm font-bold text-white">{booking.theatre.name}</p>
                <p className="text-xs text-slate-400 flex items-start gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-pink-400 shrink-0 mt-0.5" /> {booking.theatre.address}
                </p>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Date & Time</p>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5 mt-0.5">
                    <Calendar className="h-3.5 w-3.5 text-purple-300" /> {formatFullDate(booking.showDate)}
                  </p>
                  <p className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mt-0.5">
                    <Clock className="h-3.5 w-3.5" /> {formatTime12h(booking.showTime)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Seats</p>
                <p className="mt-1 font-display text-lg font-bold text-blue-300">{booking.seatCodes.join(', ')}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Quantity</p>
                <p className="mt-1 font-display text-lg font-bold text-white">{booking.seatCodes.length} Ticket(s)</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Screen</p>
                <p className="mt-1 font-display text-lg font-bold text-white">#{booking.screen?.screenNumber || 1}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Paid</p>
                <p className="mt-1 font-display text-lg font-bold text-emerald-300">{formatCurrency(booking.totalAmount)}</p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
              <span>Booking ID: <strong className="font-mono text-white">{booking.bookingCode}</strong></span>
              {booking.payment?.razorpayPaymentId && (
                <span>Txn: <strong className="font-mono text-cyan-300">{booking.payment.razorpayPaymentId}</strong></span>
              )}
            </div>
          </div>

          {/* Perforated QR Stub */}
          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-dashed border-purple-400/40 bg-[#0b081a]/90 p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4">
            <div className="rounded-2xl bg-white p-3 shadow-glow-purple">
              {booking.qrCodeDataUrl ? (
                <img src={booking.qrCodeDataUrl} alt="Ticket QR Code" className="h-40 w-40 object-contain" />
              ) : (
                <div className="h-40 w-40 flex items-center justify-center text-xs text-slate-600 font-semibold">
                  QR Ready After Confirmation
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-200">Scan At Cinema Gate</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">{booking.bookingCode}</p>
              <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
                Please arrive 15 minutes before showtime. Valid strictly for the selected hall and seats.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
