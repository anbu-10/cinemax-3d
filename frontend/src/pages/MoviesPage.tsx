import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../api/client';
import type { Movie } from '../types';
import { MovieCard } from '../components/movies/MovieCard';
import { EmptyState, ErrorState, LoadingGrid } from '../components/ui/States';

const GENRES = ['All', 'Sci-Fi', 'Action', 'Fantasy', 'Thriller', 'Drama', 'Romance', 'Animation', 'Mystery', 'Horror'];
const FORMATS = ['All', '2D', '3D', 'IMAX'];
const LANGUAGES = ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Japanese'];

export const MoviesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [genre, setGenre] = useState('All');
  const [format, setFormat] = useState('All');
  const [language, setLanguage] = useState('All');
  const [sort, setSort] = useState('rating');

  const fetchMovies = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { sort };
      if (query.trim()) params.q = query.trim();
      if (status !== 'all') params.status = status;
      if (genre !== 'All') params.genre = genre;
      if (format !== 'All') params.format = format;
      if (language !== 'All') params.language = language;
      const res = await api.getMovies(params);
      setMovies(res.movies);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchMovies, 180);
    return () => clearTimeout(t);
  }, [query, status, genre, format, language, sort]);

  useEffect(() => {
    const paramStatus = searchParams.get('status');
    if (paramStatus) setStatus(paramStatus);
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-300">CINEMAX 3D Catalog</p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold text-white">
            Explore <span className="gradient-text">Movies</span>
          </h1>
        </div>
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All Titles' },
            { id: 'now_showing', label: 'Now Showing' },
            { id: 'upcoming', label: 'Upcoming' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatus(tab.id);
                setSearchParams(tab.id === 'all' ? {} : { status: tab.id });
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                status === tab.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-glow-purple'
                  : 'glass text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters bar */}
      <div className="glass rounded-3xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="h-4 w-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, director, genre..."
            className="input-cinemax pl-10"
          />
        </div>
        <div className="md:col-span-2">
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className="input-cinemax">
            {GENRES.map((g) => (
              <option key={g} value={g} className="bg-[#0d0b1a]">{g === 'All' ? 'All Genres' : g}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="input-cinemax">
            {FORMATS.map((f) => (
              <option key={f} value={f} className="bg-[#0d0b1a]">{f === 'All' ? 'All Formats' : f}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-cinemax">
            {LANGUAGES.map((l) => (
              <option key={l} value={l} className="bg-[#0d0b1a]">{l === 'All' ? 'All Languages' : l}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-cinemax">
            <option value="rating" className="bg-[#0d0b1a]">Top Rated</option>
            <option value="newest" className="bg-[#0d0b1a]">Newest First</option>
            <option value="title" className="bg-[#0d0b1a]">A – Z</option>
          </select>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={fetchMovies} />}

      {loading ? (
        <LoadingGrid count={8} />
      ) : movies.length ? (
        <>
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Showing {movies.length} title(s)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {movies.map((m) => (
              <MovieCard key={m._id} movie={m} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title="No matching movies"
          description="Try clearing some filters or searching with a different keyword."
          actionLabel="Reset Filters"
          onAction={() => {
            setQuery('');
            setGenre('All');
            setFormat('All');
            setLanguage('All');
            setStatus('all');
          }}
        />
      )}
    </div>
  );
};
