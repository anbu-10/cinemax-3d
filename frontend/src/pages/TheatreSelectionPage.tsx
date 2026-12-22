import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { api } from '../api/client';
import type { Movie, TheatreWithShows } from '../types';
import { useLocationCity } from '../context/LocationContext';
import { EmptyState, ErrorState } from '../components/ui/States';
import { formatCurrency, formatDisplayDate, formatDuration, formatTime12h } from '../utils/formatters';

export const TheatreSelectionPage = () => {
  const { idOrSlug = '' } = useParams();
  const navigate = useNavigate();
  const { city, setModalOpen } = useLocationCity();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [dates, setDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedFormat, setSelectedFormat] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'distance' | 'price' | 'showtime'>('distance');
  const [theatres, setTheatres] = useState<TheatreWithShows[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadMovieAndTheatres = async () => {
      setLoading(true);
      setError(null);
      try {
        const mRes = await api.getMovie(idOrSlug);
        setMovie(mRes.movie);

        const params: Record<string, string> = { city, sort: sortBy };
        if (selectedDate) params.date = selectedDate;
        if (selectedFormat !== 'All') params.format = selectedFormat;

        const tRes = await api.getTheatresForMovie(mRes.movie._id, params);
        setDates(tRes.availableDates);
        if (!selectedDate && tRes.availableDates.length) {
          setSelectedDate(tRes.availableDates[0]);
        }
        setTheatres(tRes.theatres);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadMovieAndTheatres();
  }, [idOrSlug, city, selectedDate, selectedFormat, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      {movie && (
        <div className="glass rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 glow-border">
          <div className="flex items-center gap-4">
            <img src={movie.posterUrl} alt={movie.title} className="h-24 w-16 rounded-xl object-cover border border-white/15 shrink-0" />
            <div>
              <Link to={`/movies/${movie.slug}`} className="inline-flex items-center gap-1 text-xs text-purple-300 hover:text-white mb-1">
                <ArrowLeft className="h-3.5 w-3.5" /> Movie Details
              </Link>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{movie.title}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {movie.rating.toFixed(1)}
                </span>
                <span>•</span>
                <span>{movie.certificate}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatDuration(movie.durationMinutes)}</span>
                <span>•</span>
                <span>{movie.genres.join(', ')}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 self-start md:self-center rounded-xl border border-pink-400/40 bg-pink-500/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-500/25 transition-all"
          >
            <MapPin className="h-4 w-4 text-pink-400" />
            {city} (Change City)
          </button>
        </div>
      )}

      {/* Date, Format & Sort Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Date Picker */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0">
          {dates.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              className={`shrink-0 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all ${
                selectedDate === d
                  ? 'bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 text-white shadow-glow-purple'
                  : 'glass text-slate-300 hover:border-purple-400/50 hover:text-white'
              }`}
            >
              {formatDisplayDate(d)}
            </button>
          ))}
        </div>

        {/* Format & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 glass rounded-xl p-1">
            {['All', '2D', '3D', 'IMAX'].map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFormat(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  selectedFormat === f ? 'bg-purple-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'distance' | 'price' | 'showtime')}
            className="input-cinemax w-auto py-2 text-xs font-semibold"
          >
            <option value="distance" className="bg-[#0d0b1a]">Sort: Distance</option>
            <option value="price" className="bg-[#0d0b1a]">Sort: Lowest Price</option>
            <option value="showtime" className="bg-[#0d0b1a]">Sort: Earliest Show</option>
          </select>
        </div>
      </div>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-3xl skeleton" />
          ))}
        </div>
      ) : theatres.length === 0 ? (
        <EmptyState
          title={`No shows found in ${city}`}
          description="Try selecting a different date, format, or switching cities to see available cinemas."
          actionLabel="Change City"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="space-y-5">
          {theatres.map(({ theatre, minPrice, maxPrice, formats, shows }) => (
            <div key={theatre._id} className="glass rounded-3xl p-5 sm:p-6 border border-white/10 hover:border-purple-400/40 transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-white/10">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold text-white">{theatre.name}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      <Star className="h-3 w-3 fill-amber-400" /> {theatre.rating.toFixed(1)}
                    </span>
                    {theatre.cancellationAvailable && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" /> Cancellation Available
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-pink-400 shrink-0" /> {theatre.address}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300">
                      <Navigation className="h-3 w-3" /> {theatre.distanceKm} km away
                    </span>
                    <span className="text-slate-600">•</span>
                    {theatre.facilities.slice(0, 5).map((fac) => (
                      <span key={fac} className="rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                        {fac}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-left lg:text-right shrink-0">
                  <p className="text-xs text-slate-400">Ticket Prices</p>
                  <p className="font-display text-lg font-bold text-white">
                    {formatCurrency(minPrice)} – {formatCurrency(maxPrice)}
                  </p>
                  <div className="mt-1 flex lg:justify-end gap-1.5">
                    {formats.map((f) => (
                      <span key={f} className="rounded bg-purple-500/20 border border-purple-400/30 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Showtime Buttons */}
              <div className="pt-5 flex flex-wrap gap-3">
                {shows.map((show) => {
                  const pct = Math.round((show.availableSeatsCount / show.totalSeats) * 100);
                  const availabilityColor =
                    pct > 45 ? 'text-emerald-300 border-emerald-400/35 hover:border-emerald-300' :
                    pct > 15 ? 'text-amber-300 border-amber-400/35 hover:border-amber-300' :
                    'text-rose-300 border-rose-400/40 hover:border-rose-300';

                  return (
                    <button
                      key={show.id}
                      onClick={() => navigate(`/shows/${show.id}/seats`)}
                      className={`group rounded-2xl border bg-white/[0.04] px-4 py-3 text-left transition-all hover:bg-purple-600/20 hover:-translate-y-0.5 ${availabilityColor}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-bold text-white group-hover:text-purple-100">
                          {formatTime12h(show.showTime)}
                        </span>
                        <span className="rounded bg-gradient-to-r from-purple-600/70 to-pink-600/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {show.format}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] text-slate-400">{show.screen?.name} • {show.language}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] font-semibold">
                        <span>{show.availableSeatsCount} seats</span>
                        <span className="text-slate-200">{formatCurrency(show.basePrice)}+</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-purple-300/80">
                <Sparkles className="h-3.5 w-3.5" /> Select a showtime to enter the interactive 3D auditorium
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
