import { AlertTriangle, Film, RefreshCw } from 'lucide-react';

export const LoadingGrid = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="rounded-2xl overflow-hidden border border-white/10 bg-[#0d0b1a]">
        <div className="aspect-[2/3] skeleton" />
        <div className="p-4 space-y-2.5">
          <div className="h-5 w-3/4 rounded skeleton" />
          <div className="h-3.5 w-1/2 rounded skeleton" />
          <div className="h-9 w-full rounded-xl skeleton mt-3" />
        </div>
      </div>
    ))}
  </div>
);

export const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div className="glass rounded-3xl p-10 text-center max-w-lg mx-auto border border-purple-500/20">
    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/15 border border-purple-400/30 text-purple-300">
      <Film className="h-7 w-7" />
    </div>
    <h3 className="text-lg font-display font-semibold text-white">{title}</h3>
    <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button onClick={onAction} className="btn-cinemax mt-5 text-sm">
        {actionLabel}
      </button>
    )}
  </div>
);

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="glass rounded-3xl p-8 text-center max-w-lg mx-auto border border-rose-500/30">
    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
      <AlertTriangle className="h-6 w-6" />
    </div>
    <h3 className="text-base font-semibold text-white">Something went wrong</h3>
    <p className="text-sm text-slate-400 mt-1">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10 transition-colors"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    )}
  </div>
);
