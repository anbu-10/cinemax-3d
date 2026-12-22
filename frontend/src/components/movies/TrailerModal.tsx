import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface TrailerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  trailerUrl?: string;
}

export const TrailerModal = ({ open, onClose, title, trailerUrl }: TrailerModalProps) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-4xl overflow-hidden rounded-3xl glass-strong glow-border"
        >
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
            <h3 className="font-display text-base font-bold text-white">{title} — Official Trailer</h3>
            <button
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close trailer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="aspect-video w-full bg-black">
            {trailerUrl ? (
              <iframe
                src={`${trailerUrl}?autoplay=1&rel=0`}
                title={`${title} trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400 text-sm">
                Trailer preview unavailable for this title.
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
