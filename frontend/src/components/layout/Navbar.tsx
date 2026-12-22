import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Clapperboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLocationCity } from '../../context/LocationContext';
import { api } from '../../api/client';
import type { Movie, Theatre } from '../../types';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { city, cities, setCity, modalOpen, setModalOpen } = useLocationCity();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [movieHits, setMovieHits] = useState<Movie[]>([]);
  const [theatreHits, setTheatreHits] = useState<Theatre[]>([]);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setMovieHits([]);
        setTheatreHits([]);
        return;
      }
      try {
        const [mRes, tRes] = await Promise.all([
          api.getMovies({ q: searchQuery }),
          api.getTheatres({ q: searchQuery }),
        ]);
        setMovieHits(mRes.movies.slice(0, 5));
        setTheatreHits(tRes.theatres.slice(0, 4));
      } catch {
        // ignore search errors silently
      }
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070511]/75 backdrop-blur-2xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-pink-500 to-orange-500 shadow-glow-purple transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Clapperboard className="h-5 w-5 text-white" />
            </div>
            <div className="leading-none">
              <span className="font-display text-xl font-bold tracking-tight text-white">
                CINEMAX <span className="gradient-text">3D</span>
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.26em] text-purple-300/80">
                Laser • IMAX • Atmos
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-7">
            <NavLink to="/" className={navLinkClass}>Home</NavLink>
            <NavLink to="/movies" className={navLinkClass}>Movies</NavLink>
            <NavLink to="/offers" className={navLinkClass}>Offers</NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={({ isActive }) => `inline-flex items-center gap-1.5 text-sm font-medium ${isActive ? 'text-amber-300' : 'text-amber-400/90 hover:text-amber-300'}`}>
                <ShieldCheck className="h-4 w-4" /> Admin
              </NavLink>
            )}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 hover:border-purple-400/50 hover:text-white transition-all"
              aria-label="Search movies and theatres"
            >
              <Search className="h-4 w-4 text-purple-300" />
              <span className="hidden md:inline text-xs text-slate-400">Search movies, theatres...</span>
            </button>

            {/* City selector */}
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs sm:text-sm font-medium text-white hover:border-pink-400/50 transition-all"
            >
              <MapPin className="h-4 w-4 text-pink-400" />
              <span className="hidden sm:inline">{city}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {/* Auth controls */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-purple-400/30 bg-purple-500/15 px-3 py-1.5 text-sm text-white hover:bg-purple-500/25 transition-all"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 text-xs font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-56 glass-strong rounded-2xl p-2 glow-border"
                      onMouseLeave={() => setUserMenuOpen(false)}
                    >
                      <div className="px-3 py-2 border-b border-white/10 mb-1">
                        <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                        <p className="text-xs text-slate-400 truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                      >
                        <User className="h-4 w-4 text-purple-300" /> Profile
                      </Link>
                      <Link
                        to="/profile?tab=bookings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                      >
                        <Ticket className="h-4 w-4 text-pink-300" /> My Bookings
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
                        >
                          <ShieldCheck className="h-4 w-4" /> Admin Panel
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          logout();
                          setUserMenuOpen(false);
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10 mt-1"
                      >
                        <LogOut className="h-4 w-4" /> Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/auth?mode=login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Login
                </Link>
                <Link to="/auth?mode=signup" className="btn-cinemax text-sm py-2 px-4">
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile toggle */}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-xl border border-white/10 bg-white/5 p-2 text-white"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-white/10 bg-[#0b081b]/95 px-4 pb-5 pt-3 space-y-2"
            >
              <Link to="/" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-white hover:bg-white/5">Home</Link>
              <Link to="/movies" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-white hover:bg-white/5">Movies</Link>
              <Link to="/offers" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-white hover:bg-white/5">Offers</Link>
              {user?.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-amber-300 hover:bg-amber-500/10">Admin Dashboard</Link>
              )}
              {!user && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link to="/auth?mode=login" onClick={() => setMobileOpen(false)} className="rounded-xl border border-white/15 py-2.5 text-center text-sm text-white">Login</Link>
                  <Link to="/auth?mode=signup" onClick={() => setMobileOpen(false)} className="btn-cinemax py-2.5 text-center text-sm">Sign Up</Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Location Selector Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong w-full max-w-md rounded-3xl p-6 glow-border"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">Select Your City</h3>
                  <p className="text-xs text-slate-400">Discover theatres & showtimes near you</p>
                </div>
                <button onClick={() => setModalOpen(false)} className="rounded-xl p-1.5 text-slate-400 hover:text-white hover:bg-white/10">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {cities.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCity(c)}
                    className={`flex items-center gap-2.5 rounded-2xl border p-4 text-left transition-all ${
                      c === city
                        ? 'border-purple-400 bg-gradient-to-br from-purple-600/30 to-pink-600/20 text-white shadow-glow-purple'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-purple-400/50 hover:text-white'
                    }`}
                  >
                    <MapPin className="h-4 w-4 text-pink-400 shrink-0" />
                    <span className="font-semibold text-sm">{c}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 pt-20"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ y: -20, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -16, opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong w-full max-w-2xl rounded-3xl p-5 glow-border"
            >
              <div className="flex items-center gap-3 border-b border-white/10 pb-3.5">
                <Search className="h-5 w-5 text-purple-400" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movies, genres, directors, or theatres..."
                  className="flex-1 bg-transparent text-white placeholder-slate-400 outline-none text-sm sm:text-base"
                />
                <button onClick={() => setSearchOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 max-h-[60vh] overflow-y-auto space-y-5">
                {!searchQuery.trim() && (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Start typing to discover movies in IMAX, 3D & Dolby Atmos theatres.
                  </p>
                )}

                {movieHits.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-widest text-purple-300 mb-2">Movies</h4>
                    <div className="space-y-2">
                      {movieHits.map((m) => (
                        <button
                          key={m._id}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                            navigate(`/movies/${m.slug}`);
                          }}
                          className="w-full flex items-center gap-3 rounded-xl p-2 hover:bg-white/10 text-left transition-colors"
                        >
                          <img src={m.posterUrl} alt={m.title} className="h-14 w-10 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-white text-sm truncate">{m.title}</p>
                            <p className="text-xs text-slate-400 truncate">{m.genres.join(' • ')} • {m.formats.join(', ')}</p>
                          </div>
                          <span className="text-xs font-semibold text-amber-300">★ {m.rating.toFixed(1)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {theatreHits.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-widest text-pink-300 mb-2">Theatres</h4>
                    <div className="space-y-2">
                      {theatreHits.map((t) => (
                        <button
                          key={t._id}
                          onClick={() => {
                            setCity(t.city);
                            setSearchOpen(false);
                            navigate('/movies');
                          }}
                          className="w-full flex items-center justify-between gap-3 rounded-xl p-3 bg-white/5 hover:bg-white/10 text-left transition-colors"
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">{t.name}</p>
                            <p className="text-xs text-slate-400">{t.area}, {t.city}</p>
                          </div>
                          <span className="text-xs text-purple-300">{t.formatsSupported.join(' / ')}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchQuery.trim() && !movieHits.length && !theatreHits.length && (
                  <p className="py-8 text-center text-sm text-slate-400">No matches found for &ldquo;{searchQuery}&rdquo;.</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
