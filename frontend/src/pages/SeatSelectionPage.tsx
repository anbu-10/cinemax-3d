import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Clock,
  Crown,
  Grid,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { api } from '../api/client';
import type { ShowDetail, ShowSeatItem } from '../types';
import { CinemaHall3D } from '../components/3d/CinemaHall3D';
import { SeatMap2D } from '../components/booking/SeatMap2D';
import { ErrorState } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  CATEGORY_STYLES,
  formatCurrency,
  formatDisplayDate,
  formatSurcharge,
  formatTime12h,
} from '../utils/formatters';

const MAX_SEATS = 10;

export const SeatSelectionPage = () => {
  const { showId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [show, setShow] = useState<ShowDetail | null>(null);
  const [seats, setSeats] = useState<ShowSeatItem[]>([]);
  const [stats, setStats] = useState({ total: 0, available: 0, booked: 0, locked: 0 });
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'front' | 'top'>('overview');
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSeatMap = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await api.getShowSeatMap(showId);
      setShow(res.show);
      setSeats(res.seats);
      setStats(res.stats);
      // Drop any locally selected seats that just became occupied
      setSelectedCodes((prev) =>
        prev.filter((code) => {
          const found = res.seats.find((s) => s.seatCode === code);
          return found && (found.status === 'available' || found.lockedByCurrentUser);
        })
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSeatMap();
    const interval = setInterval(() => loadSeatMap(true), 15_000);
    return () => clearInterval(interval);
  }, [showId]);

  const toggleSeat = (seat: ShowSeatItem) => {
    if (seat.status === 'booked' || (seat.status === 'locked' && !seat.lockedByCurrentUser)) {
      return;
    }
    setSelectedCodes((prev) => {
      if (prev.includes(seat.seatCode)) {
        return prev.filter((c) => c !== seat.seatCode);
      }
      if (prev.length >= MAX_SEATS) {
        showToast({
          type: 'warning',
          title: `Maximum ${MAX_SEATS} seats allowed`,
          message: 'Deselect a seat to pick another one.',
        });
        return prev;
      }
      return [...prev, seat.seatCode];
    });
  };

  const selectedSeats = useMemo(
    () =>
      selectedCodes
        .map((c) => seats.find((s) => s.seatCode === c))
        .filter(Boolean) as ShowSeatItem[],
    [selectedCodes, seats]
  );

  const pricing = useMemo(() => {
    const surcharge = show ? formatSurcharge(show.format) : 0;
    const subtotal = selectedSeats.reduce((sum, s) => sum + s.price + surcharge, 0);
    const convenienceFee = Math.round(subtotal * 0.12 * 100) / 100;
    const gst = Math.round(convenienceFee * 0.18 * 100) / 100;
    const total = Math.round((subtotal + convenienceFee + gst) * 100) / 100;
    return { surcharge, subtotal, convenienceFee, gst, total };
  }, [selectedSeats, show]);

  const handleProceed = async () => {
    if (!selectedCodes.length) {
      showToast({ type: 'info', title: 'Select at least one seat', message: 'Click any green seat in the auditorium.' });
      return;
    }
    if (!user) {
      showToast({ type: 'info', title: 'Login required to hold seats', message: 'Sign in so we can lock your chosen seats.' });
      navigate(`/auth?mode=login&redirect=${encodeURIComponent(`/shows/${showId}/seats`)}`);
      return;
    }

    setHolding(true);
    try {
      const res = await api.holdSeats({ showId, seatCodes: selectedCodes });
      showToast({
        type: 'success',
        title: `Locked ${selectedCodes.length} seat(s)!`,
        message: 'Complete payment before the reservation timer expires.',
      });
      navigate(`/checkout/${res.booking._id}`);
    } catch (err) {
      showToast({ type: 'error', title: 'Seat reservation failed', message: (err as Error).message });
      loadSeatMap(true);
    } finally {
      setHolding(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-6">
        <div className="h-24 rounded-3xl skeleton" />
        <div className="h-[520px] rounded-3xl skeleton" />
      </div>
    );
  }

  if (error || !show) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <ErrorState message={error || 'Show unavailable.'} onRetry={() => loadSeatMap()} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Show Header */}
      <div className="glass rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 glow-border">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:text-white"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">{show.movie.title}</h1>
              <span className="rounded-md bg-gradient-to-r from-purple-600 to-pink-500 px-2 py-0.5 text-[10px] font-bold text-white">
                {show.format}
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                {show.language}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-pink-400" /> {show.theatre.name}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-purple-300" /> {formatDisplayDate(show.showDate)} • {formatTime12h(show.showTime)}</span>
              <span className="text-cyan-300">{show.screen.name} ({show.screen.soundSystem})</span>
            </div>
          </div>
        </div>

        {/* View Toggle & Live Stats */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 glass rounded-xl p-1">
            <button
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === '3d' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D View
            </button>
            <button
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === '2d' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid className="h-3.5 w-3.5" /> 2D Map
            </button>
          </div>

          <button
            onClick={() => loadSeatMap(true)}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white hover:border-purple-400/50"
            title="Refresh live availability"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split: 3D Cinema Auditorium + Dynamic Summary Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          {/* Legend & Camera Controls */}
          <div className="glass rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="h-3.5 w-3.5 rounded bg-emerald-500" /> Available ({stats.available})
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="h-3.5 w-3.5 rounded bg-blue-500 shadow-glow-blue" /> Selected ({selectedCodes.length})
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <span className="h-3.5 w-3.5 rounded bg-rose-500" /> Occupied ({stats.booked + stats.locked})
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <Crown className="h-3.5 w-3.5" /> Premium Recliner
              </span>
            </div>

            {viewMode === '3d' && (
              <div className="flex items-center gap-1.5">
                {(['overview', 'front', 'top'] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-all ${
                      cameraPreset === preset
                        ? 'bg-purple-600/40 border border-purple-400/60 text-white'
                        : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset === 'front' ? 'Screen View' : preset}
                  </button>
                ))}
              </div>
            )}
          </div>

          {viewMode === '3d' ? (
            <CinemaHall3D
              seats={seats}
              selectedCodes={selectedCodes}
              onToggleSeat={toggleSeat}
              movieTitle={show.movie.title}
              cameraPreset={cameraPreset}
            />
          ) : (
            <SeatMap2D seats={seats} selectedCodes={selectedCodes} onToggleSeat={toggleSeat} />
          )}

          {/* Category Pricing Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['Premium', 'Gold', 'Silver', 'Regular'] as const).map((cat) => (
              <div key={cat} className={`rounded-2xl border px-3.5 py-2.5 ${CATEGORY_STYLES[cat].badge}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider">{CATEGORY_STYLES[cat].label}</p>
                <p className="font-display text-base font-bold text-white mt-0.5">
                  {formatCurrency((show.categoryPrices?.[cat] || show.basePrice) + pricing.surcharge)}
                </p>
                {pricing.surcharge > 0 && (
                  <p className="text-[10px] opacity-80">Incl. {show.format} (+₹{pricing.surcharge})</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Booking Summary Panel */}
        <aside className="xl:col-span-4 glass-strong rounded-3xl p-6 space-y-5 glow-border xl:sticky xl:top-24">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Ticket className="h-5 w-5 text-pink-400" /> Booking Summary
            </h2>
            <span className="text-xs font-semibold text-purple-300">
              {selectedCodes.length}/{MAX_SEATS} Seats
            </span>
          </div>

          {selectedSeats.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Sparkles className="h-8 w-8 text-purple-400/70 mx-auto" />
              <p className="text-sm font-semibold text-slate-200">No seats selected yet</p>
              <p className="text-xs text-slate-400">
                Click any green seat in the 3D hall or switch to 2D map to pick up to {MAX_SEATS} seats.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {selectedSeats.map((seat) => (
                  <div
                    key={seat.seatCode}
                    className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5"
                  >
                    <div>
                      <span className="font-display font-bold text-white text-sm">{seat.seatCode}</span>
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                        {seat.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-emerald-300">
                        {formatCurrency(seat.price + pricing.surcharge)}
                      </span>
                      <button
                        onClick={() => toggleSeat(seat)}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>Tickets Subtotal ({selectedSeats.length})</span>
                  <span>{formatCurrency(pricing.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-400 text-xs">
                  <span>Convenience Fee (12%)</span>
                  <span>{formatCurrency(pricing.convenienceFee)}</span>
                </div>
                <div className="flex justify-between text-slate-400 text-xs">
                  <span>GST (18% on fee)</span>
                  <span>{formatCurrency(pricing.gst)}</span>
                </div>
                <div className="flex justify-between items-baseline border-t border-white/10 pt-3 mt-2">
                  <span className="font-display font-bold text-white">Total Payable</span>
                  <span className="font-display text-2xl font-bold gradient-text">
                    {formatCurrency(pricing.total)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <button
            disabled={selectedSeats.length === 0 || holding}
            onClick={handleProceed}
            className="btn-cinemax w-full py-3.5 text-base shadow-glow-pink"
          >
            {holding ? 'Locking Seats...' : 'Lock Seats & Review'}
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Atomic lock holds seats for 7 min during checkout
          </p>

          <Link
            to={`/movies/${show.movie.slug || show.movie._id}/theatres`}
            className="block text-center text-xs text-purple-300 hover:text-white transition-colors"
          >
            Change theatre or showtime
          </Link>
        </aside>
      </div>
    </div>
  );
};
