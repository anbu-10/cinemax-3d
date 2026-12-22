import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Percent, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type { Offer } from '../types';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorState } from '../components/ui/States';

export const OffersPage = () => {
  const { showToast } = useToast();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getOffers()
      .then((res) => setOffers(res.offers))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    showToast({ type: 'success', title: `Code ${code} copied!`, message: 'Paste it at checkout to claim your discount.' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-pink-400">
          <Sparkles className="h-4 w-4" /> Cinema Perks
        </span>
        <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold text-white">
          Special <span className="gradient-text">Offers & Deals</span>
        </h1>
        <p className="mt-2 text-sm text-slate-300 max-w-xl">
          Copy any promo code below and apply it on the checkout screen before payment.
        </p>
      </div>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-48 rounded-3xl skeleton" />)}
        </div>
      ) : offers.length === 0 ? (
        <EmptyState title="No active offers" description="Check back soon for weekend blockbuster promos!" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {offers.map((offer) => (
            <motion.div
              key={offer._id}
              whileHover={{ y: -5 }}
              className="relative overflow-hidden rounded-3xl glass p-6 sm:p-7 glow-border flex flex-col justify-between gap-6"
            >
              <div className={`absolute -top-16 -right-16 h-48 w-48 rounded-full bg-gradient-to-br ${offer.gradient} opacity-30 blur-3xl`} />
              <div className="relative space-y-3">
                <span className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r ${offer.gradient} px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white`}>
                  <Percent className="h-3 w-3" /> {offer.badge}
                </span>
                <h2 className="font-display text-2xl font-bold text-white">{offer.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{offer.description}</p>
                <p className="text-xs text-slate-400">
                  Min spend: ₹{offer.minAmount} • Valid until {new Date(offer.validUntil).toLocaleDateString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => copyCode(offer.code)}
                className="relative flex items-center justify-between rounded-2xl border border-dashed border-purple-400/50 bg-purple-500/10 px-5 py-3 font-mono text-sm font-bold tracking-widest text-purple-200 hover:bg-purple-500/20 transition-colors"
              >
                <span>{offer.code}</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-sans font-semibold text-white">
                  <Copy className="h-4 w-4" /> Copy
                </span>
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
