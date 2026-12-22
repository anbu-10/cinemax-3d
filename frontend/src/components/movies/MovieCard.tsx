import { Link } from 'react-router-dom';
import { Clock, Star, Ticket } from 'lucide-react';
import type { Movie } from '../../types';
import { PosterCard3D } from '../3d/PosterCard3D';
import { formatDuration } from '../../utils/formatters';

interface MovieCardProps {
  movie: Movie;
}

export const MovieCard = ({ movie }: MovieCardProps) => (
  <PosterCard3D glowColor={`${movie.accentColor || '#a855f7'}66`} className="group h-full">
    <Link
      to={`/movies/${movie.slug}`}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0b20]/90 transition-colors group-hover:border-purple-400/50"
    >
      {/* Poster Image */}
      <div className="relative aspect-[2/3] overflow-hidden">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e0b20] via-transparent to-black/30" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/40 px-2.5 py-1 text-xs font-bold text-amber-300">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {movie.rating.toFixed(1)}
          </span>
          <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            {movie.certificate}
          </span>
        </div>

        {/* Bottom Format Pills */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
          {movie.formats.map((f) => (
            <span
              key={f}
              className="rounded-md bg-gradient-to-r from-purple-600/80 to-pink-600/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
            >
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Meta Info */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-bold text-white truncate group-hover:text-purple-200 transition-colors">
          {movie.title}
        </h3>
        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
          <span className="truncate">{movie.genres.slice(0, 2).join(' • ')}</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Clock className="h-3 w-3" /> {formatDuration(movie.durationMinutes)}
          </span>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
          <span className="text-[11px] font-medium text-purple-300">
            {movie.status === 'upcoming' ? 'Coming Soon' : movie.languages[0]}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-glow-purple transition-transform group-hover:scale-105">
            <Ticket className="h-3.5 w-3.5" />
            {movie.status === 'upcoming' ? 'Details' : 'Book'}
          </span>
        </div>
      </div>
    </Link>
  </PosterCard3D>
);
