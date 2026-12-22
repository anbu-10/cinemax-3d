import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Globe2,
  Play,
  Star,
  Ticket,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import type { Movie, Review } from '../types';
import { TrailerModal } from '../components/movies/TrailerModal';
import { ErrorState } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDuration, formatFullDate } from '../utils/formatters';

export const MovieDetailsPage = () => {
  const { idOrSlug = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);

  // Review form
  const [rating, setRating] = useState(9);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMovie = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMovie(idOrSlug);
      setMovie(res.movie);
      setReviews(res.reviews);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovie();
  }, [idOrSlug]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie) return;
    if (!user) {
      showToast({ type: 'info', title: 'Login required', message: 'Sign in to post your review.' });
      navigate('/auth?mode=login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.addReview(movie._id, { rating, title, comment });
      setReviews((prev) => [res.review, ...prev.filter((r) => r._id !== res.review._id)]);
      setMovie({ ...movie, rating: res.movieRating });
      setTitle('');
      setComment('');
      showToast({ type: 'success', title: 'Review published', message: 'Thanks for sharing your thoughts!' });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not submit review', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="h-[420px] rounded-3xl skeleton" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <ErrorState message={error || 'Movie not found.'} onRetry={loadMovie} />
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Backdrop Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img src={movie.backdropUrl} alt={movie.title} className="h-full w-full object-cover opacity-28 blur-sm scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06050d] via-[#06050d]/75 to-[#06050d]/55" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06050d] via-[#06050d]/80 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Link to="/movies" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to Movies
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-4 max-w-xs mx-auto lg:mx-0 w-full"
            >
              <div className="rounded-3xl overflow-hidden border border-purple-400/35 shadow-[0_25px_70px_-15px_rgba(168,85,247,0.55)]">
                <img src={movie.posterUrl} alt={movie.title} className="w-full aspect-[2/3] object-cover" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-8 space-y-5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-sm font-bold text-amber-300">
                  <Star className="h-4 w-4 fill-amber-400" /> {movie.rating.toFixed(1)} / 10
                  <span className="text-xs font-normal text-amber-200/80 ml-1">({movie.votesCount.toLocaleString()} votes)</span>
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white">
                  {movie.certificate}
                </span>
                <span className="rounded-full border border-purple-400/40 bg-purple-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-purple-200">
                  {movie.status === 'upcoming' ? 'Coming Soon' : 'Now Showing'}
                </span>
              </div>

              <div>
                <h1 className="font-display text-4xl sm:text-6xl font-bold text-white tracking-tight">{movie.title}</h1>
                {movie.tagline && <p className="mt-2 text-lg text-purple-200/90 italic">&ldquo;{movie.tagline}&rdquo;</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <span key={g} className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-slate-200">
                    {g}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="glass rounded-2xl p-3">
                  <Clock className="h-4 w-4 text-purple-300 mb-1" />
                  <p className="text-xs font-bold text-white">{formatDuration(movie.durationMinutes)}</p>
                  <p className="text-[10px] text-slate-400">Runtime</p>
                </div>
                <div className="glass rounded-2xl p-3">
                  <Calendar className="h-4 w-4 text-pink-300 mb-1" />
                  <p className="text-xs font-bold text-white">{formatFullDate(movie.releaseDate).split(',').slice(1).join(',')}</p>
                  <p className="text-[10px] text-slate-400">Release Date</p>
                </div>
                <div className="glass rounded-2xl p-3">
                  <Globe2 className="h-4 w-4 text-cyan-300 mb-1" />
                  <p className="text-xs font-bold text-white truncate">{movie.languages.join(', ')}</p>
                  <p className="text-[10px] text-slate-400">Languages</p>
                </div>
                <div className="glass rounded-2xl p-3">
                  <UserCheck className="h-4 w-4 text-orange-300 mb-1" />
                  <p className="text-xs font-bold text-white truncate">{movie.director}</p>
                  <p className="text-[10px] text-slate-400">Director</p>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Available Formats</h2>
                <div className="flex flex-wrap gap-2">
                  {movie.formats.map((f) => (
                    <span
                      key={f}
                      className="rounded-xl border border-cyan-400/40 bg-gradient-to-r from-blue-600/20 to-purple-600/25 px-4 py-1.5 text-sm font-bold text-cyan-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-3">
                {movie.status !== 'upcoming' ? (
                  <Link
                    to={`/movies/${movie.slug}/theatres`}
                    className="btn-cinemax px-8 py-3.5 text-base shadow-glow-pink"
                  >
                    <Ticket className="h-5 w-5" />
                    Book Tickets
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-6 py-3.5 text-sm font-semibold text-amber-200">
                    <Calendar className="h-4 w-4" /> Bookings open soon
                  </span>
                )}

                {movie.trailerUrl && (
                  <button
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-all"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Play Trailer
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Details Content */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-14">
        <section className="glass rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-white mb-3">Storyline</h2>
          <p className="text-slate-300 leading-relaxed text-base max-w-4xl">{movie.description}</p>
        </section>

        {/* Cast & Crew */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass rounded-3xl p-6">
            <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-400" /> Cast
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {movie.cast.map((person, idx) => (
                <div key={idx} className="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600/60 to-pink-600/60 text-sm font-bold text-white">
                    {person.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm truncate">{person.name}</p>
                    <p className="text-xs text-slate-400 truncate">{person.character || person.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass rounded-3xl p-6">
            <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-orange-400" /> Crew & Direction
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {movie.crew.map((person, idx) => (
                <div key={idx} className="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/60 to-orange-500/60 text-sm font-bold text-white">
                    {person.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm truncate">{person.name}</p>
                    <p className="text-xs text-slate-400 truncate">{person.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Reviews */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 glass rounded-3xl p-6 h-fit">
            <h2 className="font-display text-xl font-bold text-white mb-4">Write a Review</h2>
            <form onSubmit={submitReview} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 flex justify-between mb-1.5">
                  <span>Your Rating</span>
                  <span className="text-amber-300 font-bold">★ {rating}/10</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="input-cinemax"
              />
              <textarea
                required
                minLength={5}
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you loved about the story, visuals, and 3D experience..."
                className="input-cinemax resize-none"
              />
              <button type="submit" disabled={submitting} className="btn-cinemax w-full">
                {submitting ? 'Publishing...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Audience Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <div className="glass rounded-2xl p-6 text-sm text-slate-400">
                Be the first moviegoer to review {movie.title}!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="glass rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">{rev.user?.name || 'Movie Fan'}</span>
                      {rev.isVerifiedBooking && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Verified Booking
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-amber-300">★ {rev.rating}/10</span>
                  </div>
                  {rev.title && <p className="text-sm font-semibold text-purple-200">{rev.title}</p>}
                  <p className="text-sm text-slate-300 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <TrailerModal
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={movie.title}
        trailerUrl={movie.trailerUrl}
      />
    </div>
  );
};
