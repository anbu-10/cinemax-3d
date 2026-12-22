import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  LogOut,
  MapPin,
  ShieldAlert,
  Ticket,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import type { Booking } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/ui/States';
import { formatCurrency, formatDisplayDate, formatTime12h } from '../utils/formatters';

export const ProfilePage = () => {
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'profile' | 'upcoming' | 'history'>(
    searchParams.get('tab') === 'bookings' ? 'upcoming' : 'profile'
  );
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Mumbai');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth?mode=login&redirect=/profile');
      return;
    }
    setName(user.name);
    setPhone(user.phone || '');
    setCity(user.city);
  }, [user, navigate]);

  const loadBookings = async () => {
    setLoadingBookings(true);
    try {
      const scope = tab === 'upcoming' ? 'upcoming' : 'past';
      const res = await api.getMyBookings(scope);
      setBookings(res.bookings);
    } catch (err) {
      showToast({ type: 'error', title: 'Could not load bookings', message: (err as Error).message });
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (user && (tab === 'upcoming' || tab === 'history')) {
      loadBookings();
    }
  }, [tab, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile({ name, phone, city });
      await refreshUser();
      showToast({ type: 'success', title: 'Profile updated!' });
    } catch (err) {
      showToast({ type: 'error', title: 'Update failed', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (booking: Booking) => {
    if (!window.confirm(`Cancel booking ${booking.bookingCode}? Refunds are processed at 85% of ticket subtotal.`)) {
      return;
    }
    try {
      await api.cancelBooking(booking._id, 'User requested cancellation');
      showToast({ type: 'success', title: 'Booking cancelled', message: 'Refund status updated in your history.' });
      loadBookings();
    } catch (err) {
      showToast({ type: 'error', title: 'Cancellation failed', message: (err as Error).message });
    }
  };

  if (!user) return null;

  const badgeForStatus = (status: string) => {
    if (status === 'confirmed') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35';
    if (status === 'pending_payment') return 'bg-amber-500/15 text-amber-300 border-amber-400/35';
    return 'bg-rose-500/15 text-rose-300 border-rose-400/35';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 glow-border">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-orange-500 text-2xl font-bold text-white shadow-glow-purple">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{user.name}</h1>
            <p className="text-sm text-slate-400">{user.email}</p>
            <span className="mt-1 inline-block rounded-full bg-purple-500/20 border border-purple-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200">
              {user.role}
            </span>
          </div>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'profile', label: 'Profile Settings', icon: UserIcon },
          { id: 'upcoming', label: 'Upcoming Bookings', icon: Ticket },
          { id: 'history', label: 'History & Refunds', icon: Clock },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as typeof tab)}
            className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              tab === id
                ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-glow-purple'
                : 'glass text-slate-300 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' ? (
        <form onSubmit={handleSaveProfile} className="glass rounded-3xl p-6 max-w-xl space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Account Details</h2>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-cinemax" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-cinemax" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Preferred City</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="input-cinemax">
              {['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'].map((c) => (
                <option key={c} value={c} className="bg-[#0d0b1a]">{c}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn-cinemax px-6 py-2.5">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      ) : loadingBookings ? (
        <div className="space-y-4">
          {[1, 2].map((i) => <div key={i} className="h-36 rounded-3xl skeleton" />)}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title={tab === 'upcoming' ? 'No upcoming shows booked' : 'No past bookings yet'}
          description="Explore our trending IMAX & 3D films and book your next cinema experience."
          actionLabel="Browse Movies"
          onAction={() => navigate('/movies')}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="glass rounded-3xl p-5 flex flex-col md:flex-row gap-5 justify-between">
              <div className="flex gap-4">
                <img src={b.movie?.posterUrl} alt={b.movie?.title} className="h-28 w-20 rounded-xl object-cover shrink-0 border border-white/10" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-white">{b.movie?.title}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badgeForStatus(b.status)}`}>
                      {b.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-pink-400" /> {b.theatre?.name}, {b.city}
                  </p>
                  <p className="text-xs text-slate-400 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDisplayDate(b.showDate)}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTime12h(b.showTime)}</span>
                  </p>
                  <p className="text-xs text-purple-200 font-semibold">
                    Seats: {b.seatCodes.join(', ')} • {b.format}
                  </p>
                  {b.refundStatus !== 'none' && b.refundStatus !== 'not_applicable' && (
                    <p className="text-xs text-amber-300 flex items-center gap-1 pt-0.5">
                      <ShieldAlert className="h-3.5 w-3.5" /> Refund: {b.refundStatus.toUpperCase()} ({formatCurrency(b.refundAmount)})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end justify-between gap-3 shrink-0">
                <div className="md:text-right">
                  <p className="font-mono text-[11px] text-slate-400">{b.bookingCode}</p>
                  <p className="font-display text-xl font-bold text-white">{formatCurrency(b.totalAmount)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status === 'confirmed' && (
                    <Link to={`/ticket/${b._id}`} className="btn-cinemax py-2 px-4 text-xs">
                      <Ticket className="h-3.5 w-3.5" /> E-Ticket
                    </Link>
                  )}
                  {b.status === 'pending_payment' && (
                    <Link to={`/checkout/${b._id}`} className="btn-cinemax py-2 px-4 text-xs">
                      Complete Payment
                    </Link>
                  )}
                  {(b.status === 'confirmed' || b.status === 'pending_payment') && (
                    <button
                      onClick={() => handleCancel(b)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
