import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';
import {
  BarChart3,
  Building2,
  CreditCard,
  Film,
  Plus,
  ShieldAlert,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Booking, Movie, Theatre, User } from '../types';
import { formatCurrency } from '../utils/formatters';

type Tab = 'overview' | 'movies' | 'theatres' | 'bookings' | 'users' | 'payments';

export const AdminDashboardPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>('overview');
  const [analytics, setAnalytics] = useState<{
    totals: Record<string, number>;
    revenueByMovie: Array<{ title: string; revenue: number; tickets: number }>;
    dailyRevenue: Array<{ date: string; revenue: number; bookings: number }>;
    recentBookings: Booking[];
  } | null>(null);

  const [movies, setMovies] = useState<Movie[]>([]);
  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  // Quick Add Movie Form
  const [movieFormOpen, setMovieFormOpen] = useState(false);
  const [newMovie, setNewMovie] = useState({
    title: '',
    slug: '',
    description: '',
    director: '',
    durationMinutes: 135,
    genres: 'Sci-Fi, Action',
    languages: 'English, Hindi',
    formats: '2D, 3D, IMAX',
    posterUrl: '/posters/astral-drift.jpg',
    status: 'now_showing',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, mRes, tRes, bRes, uRes, pRes] = await Promise.all([
        api.admin.analytics(),
        api.getMovies(),
        api.admin.theatres(),
        api.admin.bookings(),
        api.admin.users(),
        api.admin.payments(),
      ]);
      setAnalytics(aRes.analytics);
      setMovies(mRes.movies);
      setTheatres(tRes.theatres);
      setBookings(bRes.bookings);
      setUsers(uRes.users);
      setPayments(pRes.payments);
    } catch (err) {
      showToast({ type: 'error', title: 'Admin load failed', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <div className="glass-strong rounded-3xl p-8 glow-border space-y-4">
          <ShieldAlert className="h-12 w-12 text-amber-400 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-white">Admin Access Required</h1>
          <p className="text-sm text-slate-400">
            Please log in with an administrator account to manage movies, theatres, showtimes, and reports.
          </p>
          <Link to="/auth?mode=login&redirect=/admin" className="btn-cinemax inline-flex">Sign In as Admin</Link>
        </div>
      </div>
    );
  }

  const handleAddMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const slug = newMovie.slug || newMovie.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await api.admin.createMovie({
        title: newMovie.title,
        slug,
        description: newMovie.description,
        director: newMovie.director,
        durationMinutes: Number(newMovie.durationMinutes),
        genres: newMovie.genres.split(',').map((s) => s.trim()),
        languages: newMovie.languages.split(',').map((s) => s.trim()),
        formats: newMovie.formats.split(',').map((s) => s.trim()) as Movie['formats'],
        posterUrl: newMovie.posterUrl,
        backdropUrl: newMovie.posterUrl,
        releaseDate: new Date().toISOString(),
        status: newMovie.status as Movie['status'],
        cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
      });
      showToast({ type: 'success', title: 'Movie added!' });
      setMovieFormOpen(false);
      loadAll();
    } catch (err) {
      showToast({ type: 'error', title: 'Failed to add movie', message: (err as Error).message });
    }
  };

  const handleDeleteMovie = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}" and its scheduled shows?`)) return;
    await api.admin.deleteMovie(id);
    showToast({ type: 'success', title: 'Movie deleted' });
    loadAll();
  };

  const handleToggleUser = async (id: string) => {
    await api.admin.toggleUser(id);
    showToast({ type: 'success', title: 'User status updated' });
    loadAll();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-400">Operations Console</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
            Admin <span className="gradient-text">Dashboard</span>
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Analytics', icon: BarChart3 },
            { id: 'movies', label: 'Movies', icon: Film },
            { id: 'theatres', label: 'Theatres', icon: Building2 },
            { id: 'bookings', label: 'Bookings', icon: Ticket },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'payments', label: 'Payments', icon: CreditCard },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as Tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                tab === id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-glow-purple'
                  : 'glass text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-3xl skeleton" />)}
        </div>
      ) : (
        <>
          {tab === 'overview' && analytics && (
            <div className="space-y-8">
              {/* KPI Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  { label: 'Total Revenue', value: formatCurrency(analytics.totals.revenue || 0), color: 'from-purple-600/30 to-pink-600/20' },
                  { label: 'Confirmed Bookings', value: analytics.totals.confirmedBookings || 0, color: 'from-emerald-600/25 to-teal-600/15' },
                  { label: 'Active Movies', value: analytics.totals.movies || 0, color: 'from-blue-600/25 to-indigo-600/15' },
                  { label: 'Registered Users', value: analytics.totals.users || 0, color: 'from-orange-500/25 to-amber-500/15' },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-3xl border border-white/10 bg-gradient-to-br ${stat.color} p-5`}>
                    <p className="text-xs text-slate-300">{stat.label}</p>
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">{stat.value}</p>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass rounded-3xl p-6">
                  <h2 className="font-display text-lg font-bold text-white mb-4">Revenue by Movie</h2>
                  <div className="h-64">
                    {analytics.revenueByMovie.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.revenueByMovie}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                          <XAxis dataKey="title" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip contentStyle={{ background: '#0d0b1a', border: '1px solid #6d28d9', borderRadius: 12 }} />
                          <Bar dataKey="revenue" fill="#a855f7" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-sm text-slate-400">
                        Revenue data will populate as bookings are confirmed.
                      </div>
                    )}
                  </div>
                </div>

                <div className="glass rounded-3xl p-6">
                  <h2 className="font-display text-lg font-bold text-white mb-4">Daily Booking Trend</h2>
                  <div className="h-64">
                    {analytics.dailyRevenue.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.dailyRevenue}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip contentStyle={{ background: '#0d0b1a', border: '1px solid #ec4899', borderRadius: 12 }} />
                          <Area type="monotone" dataKey="revenue" stroke="#ec4899" fill="rgba(236,72,153,0.25)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-sm text-slate-400">
                        Daily trend chart populates after first confirmed order.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'movies' && (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-xl font-bold text-white">Movies ({movies.length})</h2>
                <button onClick={() => setMovieFormOpen((v) => !v)} className="btn-cinemax text-xs py-2 px-4">
                  <Plus className="h-4 w-4" /> Add Movie
                </button>
              </div>

              {movieFormOpen && (
                <form onSubmit={handleAddMovie} className="glass rounded-3xl p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input required placeholder="Movie Title" value={newMovie.title} onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })} className="input-cinemax" />
                  <input required placeholder="Director" value={newMovie.director} onChange={(e) => setNewMovie({ ...newMovie, director: e.target.value })} className="input-cinemax" />
                  <input placeholder="Genres (comma-separated)" value={newMovie.genres} onChange={(e) => setNewMovie({ ...newMovie, genres: e.target.value })} className="input-cinemax" />
                  <input type="number" placeholder="Duration (min)" value={newMovie.durationMinutes} onChange={(e) => setNewMovie({ ...newMovie, durationMinutes: Number(e.target.value) })} className="input-cinemax" />
                  <input placeholder="Poster URL" value={newMovie.posterUrl} onChange={(e) => setNewMovie({ ...newMovie, posterUrl: e.target.value })} className="input-cinemax" />
                  <select value={newMovie.status} onChange={(e) => setNewMovie({ ...newMovie, status: e.target.value })} className="input-cinemax">
                    <option value="now_showing" className="bg-[#0d0b1a]">Now Showing</option>
                    <option value="upcoming" className="bg-[#0d0b1a]">Upcoming</option>
                  </select>
                  <textarea required placeholder="Storyline description" rows={2} value={newMovie.description} onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })} className="input-cinemax md:col-span-2" />
                  <button type="submit" className="btn-cinemax md:col-span-2">Save Movie</button>
                </form>
              )}

              <div className="glass rounded-3xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="p-4">Movie</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Formats</th>
                      <th className="p-4">Rating</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {movies.map((m) => (
                      <tr key={m._id} className="hover:bg-white/[0.03]">
                        <td className="p-4 flex items-center gap-3">
                          <img src={m.posterUrl} alt={m.title} className="h-12 w-8 rounded object-cover" />
                          <div>
                            <p className="font-semibold text-white">{m.title}</p>
                            <p className="text-xs text-slate-400">{m.director}</p>
                          </div>
                        </td>
                        <td className="p-4 text-xs text-purple-200">{m.status}</td>
                        <td className="p-4 text-xs text-cyan-300">{m.formats.join(', ')}</td>
                        <td className="p-4 text-xs text-amber-300">★ {m.rating.toFixed(1)}</td>
                        <td className="p-4 text-right">
                          <button onClick={() => handleDeleteMovie(m._id, m.title)} className="text-rose-400 hover:text-rose-300 p-1.5">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'theatres' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {theatres.map((t) => (
                <div key={t._id} className="glass rounded-3xl p-5 space-y-2">
                  <div className="flex justify-between items-start">
                    <h3 className="font-display text-lg font-bold text-white">{t.name}</h3>
                    <span className="text-xs font-bold text-amber-300">★ {t.rating.toFixed(1)}</span>
                  </div>
                  <p className="text-xs text-pink-300">{t.city} • {t.area}</p>
                  <p className="text-xs text-slate-400">{t.address}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {t.facilities.map((f) => (
                      <span key={f} className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">{f}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="glass rounded-3xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="p-4">Booking ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Movie</th>
                    <th className="p-4">Seats</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="p-4 font-mono text-xs text-purple-200">{b.bookingCode}</td>
                      <td className="p-4 text-xs text-slate-300">{typeof b.user === 'object' ? b.user.name : '-'}</td>
                      <td className="p-4 text-xs text-white font-semibold">{b.movie?.title}</td>
                      <td className="p-4 text-xs text-cyan-300">{b.seatCodes.join(', ')}</td>
                      <td className="p-4 text-xs text-emerald-300 font-semibold">{formatCurrency(b.totalAmount)}</td>
                      <td className="p-4 text-xs uppercase text-slate-200">{b.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'users' && (
            <div className="glass rounded-3xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-4 text-white font-semibold">{u.name}</td>
                      <td className="p-4 text-xs text-slate-300">{u.email}</td>
                      <td className="p-4 text-xs uppercase text-purple-300">{u.role}</td>
                      <td className="p-4 text-xs">{u.isActive ? <span className="text-emerald-400">Active</span> : <span className="text-rose-400">Disabled</span>}</td>
                      <td className="p-4 text-right">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUser(u.id)}
                            className="rounded-lg border border-white/15 px-3 py-1 text-xs text-slate-200 hover:bg-white/10"
                          >
                            {u.isActive ? 'Suspend' : 'Restore'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="glass rounded-3xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Payment ID</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((p, idx) => (
                    <tr key={idx}>
                      <td className="p-4 font-mono text-xs text-purple-200">{String(p.razorpayOrderId || '-')}</td>
                      <td className="p-4 font-mono text-xs text-cyan-300">{String(p.razorpayPaymentId || '-')}</td>
                      <td className="p-4 text-xs uppercase text-slate-300">{String(p.method || '-')}</td>
                      <td className="p-4 text-xs font-semibold text-emerald-300">{formatCurrency(Number(p.amount || 0))}</td>
                      <td className="p-4 text-xs uppercase text-white">{String(p.status || '-')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
