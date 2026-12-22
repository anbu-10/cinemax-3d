import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Flame,
  Percent,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Volume2,
} from 'lucide-react';
import { api } from '../api/client';
import type { Movie, Offer } from '../types';
import { HeroScene3D } from '../components/3d/HeroScene3D';
import { MovieCard } from '../components/movies/MovieCard';
import { TrailerModal } from '../components/movies/TrailerModal';
import { EmptyState, ErrorState, LoadingGrid } from '../components/ui/States';
import { useLocationCity } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { formatDuration } from '../utils/formatters';

const CATEGORIES = ['All', 'Sci-Fi', 'Action', 'Fantasy', 'Thriller', 'Romance', 'Animation', 'Mystery'];

export const HomePage = () => {
  const { city } = useLocationCity();
  const { showToast } = useToast();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [heroTrailerOpen, setHeroTrailerOpen] = useState(false);

  const heroContentRef = useRef<HTMLDivElement>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, oRes] = await Promise.all([api.getMovies(), api.getOffers()]);
      setMovies(mRes.movies);
      setOffers(oRes.offers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [city]);

  useEffect(() => {
    if (!heroContentRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 32,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }, heroContentRef);
    return () => ctx.revert();
  }, []);

  const heroMovie = useMemo(
    () => movies.find((m) => m.isTrending && m.status === 'now_showing') || movies[0],
    [movies]
  );

  const trending = useMemo(() => movies.filter((m) => m.isTrending && m.status === 'now_showing'), [movies]);
  const recommended = useMemo(() => movies.filter((m) => m.isRecommended), [movies]);
  const upcoming = useMemo(() => movies.filter((m) => m.status === 'upcoming'), [movies]);
  const filteredByCategory = useMemo(() => {
    const base = movies.filter((m) => m.status === 'now_showing');
    if (activeCategory === 'All') return base;
    return base.filter((m) => m.genres.includes(activeCategory));
  }, [movies, activeCategory]);

  const copyOfferCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    showToast({ type: 'success', title: `Copied code ${code}`, message: 'Apply it during checkout for instant savings.' });
  };

  return (
    <div className="relative">
      {/* HERO SECTION */}
      <section className="relative min-h-[82vh] flex items-center overflow-hidden border-b border-white/10">
        {/* Background poster glow */}
        {heroMovie && (
          <div className="absolute inset-0">
            <img
              src={heroMovie.backdropUrl}
              alt={heroMovie.title}
              className="h-full w-full object-cover object-center opacity-25 scale-105 blur-[2px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#06050d] via-[#06050d]/85 to-[#06050d]/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06050d] via-transparent to-[#06050d]/50" />
          </div>
        )}

        {/* Interactive Three.js 3D Aperture & Particles */}
        <HeroScene3D />

        <div ref={heroContentRef} className="relative z-10 mx-auto max-w-7xl w-full px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/15 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-purple-200">
                <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                <span>NOW IN {city.toUpperCase()} • IMAX 3D & DOLBY ATMOS</span>
              </div>

              <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.04] text-white">
                {heroMovie ? (
                  <>
                    Experience <span className="gradient-text">{heroMovie.title}</span> in 3D
                  </>
                ) : (
                  <>
                    Cinema Reimagined in <span className="gradient-text">Living 3D</span>
                  </>
                )}
              </h1>

              <p className="hero-stagger max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
                {heroMovie?.description ||
                  'Step inside an interactive 3D auditorium before you book. Choose your exact seat angle, lock tickets atomically, and pay securely with instant QR e-tickets.'}
              </p>

              {heroMovie && (
                <div className="hero-stagger flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-200">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 font-bold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {heroMovie.rating.toFixed(1)}/10
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1">{formatDuration(heroMovie.durationMinutes)}</span>
                  <span className="rounded-full bg-white/10 px-3 py-1">{heroMovie.genres.join(' • ')}</span>
                  <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-cyan-200 font-semibold">
                    {heroMovie.formats.join(' / ')}
                  </span>
                </div>
              )}

              <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={heroMovie ? `/movies/${heroMovie.slug}/theatres` : '/movies'}
                  className="btn-cinemax px-7 py-3.5 text-base shadow-glow-pink"
                >
                  <Ticket className="h-5 w-5" />
                  Book Tickets Now
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {heroMovie?.trailerUrl && (
                  <button
                    onClick={() => setHeroTrailerOpen(true)}
                    className="inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-all"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Watch Trailer
                  </button>
                )}
              </div>

              {/* Feature highlights */}
              <div className="hero-stagger grid grid-cols-3 gap-4 pt-6 max-w-lg">
                {[
                  { icon: Sparkles, label: '3D Seat View', value: '360° Orbit' },
                  { icon: Volume2, label: 'Spatial Audio', value: 'Dolby Atmos' },
                  { icon: ShieldCheck, label: 'Payments', value: 'Razorpay SSL' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="glass rounded-2xl p-3">
                    <Icon className="h-4 w-4 text-purple-300 mb-1" />
                    <p className="text-xs font-bold text-white">{value}</p>
                    <p className="text-[10px] text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero 3D Featured Poster Card */}
            {heroMovie && (
              <div className="hidden lg:flex lg:col-span-5 justify-end">
                <motion.div
                  initial={{ opacity: 0, rotateY: -18, y: 24 }}
                  animate={{ opacity: 1, rotateY: -8, y: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  whileHover={{ rotateY: 0, scale: 1.03 }}
                  style={{ transformPerspective: 1200 }}
                  className="relative w-80 rounded-3xl overflow-hidden border border-purple-400/40 shadow-[0_30px_90px_-15px_rgba(168,85,247,0.55)]"
                >
                  <img src={heroMovie.posterUrl} alt={heroMovie.title} className="w-full aspect-[2/3] object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090717] via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-pink-300">Featured Premiere</p>
                      <p className="font-display text-lg font-bold text-white">{heroMovie.title}</p>
                    </div>
                    <Link
                      to={`/movies/${heroMovie.slug}`}
                      className="rounded-xl bg-white/15 backdrop-blur-md p-2.5 text-white hover:bg-purple-500 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Link>
                  </div>
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20 py-16">
        {error && <ErrorState message={error} onRetry={loadData} />}

        {/* TRENDING MOVIES */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
                <Flame className="h-4 w-4" /> Hot This Week
              </span>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">Trending Now</h2>
            </div>
            <Link to="/movies" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-white transition-colors">
              View All Movies <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingGrid count={4} />
          ) : trending.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending.slice(0, 4).map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No movies loaded yet"
              description="Make sure the backend server and MongoDB database are connected and seeded with sample data."
              actionLabel="Retry Connection"
              onAction={loadData}
            />
          )}
        </section>

        {/* CATEGORIES FILTER SECTION */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Explore by Category</h2>
            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 text-white shadow-glow-purple'
                      : 'border border-white/10 bg-white/5 text-slate-300 hover:border-purple-400/50 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <LoadingGrid count={4} />
          ) : filteredByCategory.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredByCategory.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={`No ${activeCategory} films showing right now`}
              description="Try another genre or view our upcoming slate."
              actionLabel="Show All Genres"
              onAction={() => setActiveCategory('All')}
            />
          )}
        </section>

        {/* SPECIAL OFFERS & PROMOTIONS */}
        {offers.length > 0 && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-pink-400">
                  <Percent className="h-4 w-4" /> Exclusive Deals
                </span>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">Offers & Promotions</h2>
              </div>
              <Link to="/offers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-pink-300 hover:text-white">
                All Offers <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {offers.slice(0, 4).map((offer) => (
                <motion.div
                  key={offer._id}
                  whileHover={{ y: -6 }}
                  className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#100d24] p-5 flex flex-col justify-between glow-border"
                >
                  <div className={`absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${offer.gradient} opacity-35 blur-2xl`} />
                  <div>
                    <span className={`inline-block rounded-full bg-gradient-to-r ${offer.gradient} px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white`}>
                      {offer.badge}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold text-white leading-snug">{offer.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{offer.description}</p>
                  </div>
                  <button
                    onClick={() => copyOfferCode(offer.code)}
                    className="mt-5 w-full rounded-xl border border-dashed border-purple-400/50 bg-purple-500/10 px-3 py-2 text-center font-mono text-xs font-bold tracking-widest text-purple-200 hover:bg-purple-500/20 transition-colors"
                  >
                    COPY CODE: {offer.code}
                  </button>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* RECOMMENDED FOR YOU */}
        {recommended.length > 0 && (
          <section>
            <div className="mb-8">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                <Sparkles className="h-4 w-4" /> Curated Picks
              </span>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">Recommended For You</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommended.slice(0, 4).map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          </section>
        )}

        {/* UPCOMING MOVIES */}
        {upcoming.length > 0 && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-purple-400">
                  <Calendar className="h-4 w-4" /> Premiering Soon
                </span>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">Upcoming Releases</h2>
              </div>
              <Link to="/movies?status=upcoming" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-white">
                See Calendar <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {upcoming.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          </section>
        )}
      </div>

      {heroMovie && (
        <TrailerModal
          open={heroTrailerOpen}
          onClose={() => setHeroTrailerOpen(false)}
          title={heroMovie.title}
          trailerUrl={heroMovie.trailerUrl}
        />
      )}
    </div>
  );
};
