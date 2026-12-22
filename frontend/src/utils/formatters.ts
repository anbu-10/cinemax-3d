import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
};

export const formatDisplayDate = (isoDate: string) => {
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

export const formatFullDate = (isoDate: string) => {
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const formatTime12h = (hhmm: string) => {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  const [hStr, m] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m} ${suffix}`;
};

export const formatSurcharge = (format: string) => {
  if (format === 'IMAX') return 120;
  if (format === '3D') return 60;
  return 0;
};

export const CATEGORY_STYLES: Record<string, { label: string; badge: string; accent: string }> = {
  Premium: {
    label: 'Premium Recliner',
    badge: 'bg-gradient-to-r from-amber-500/20 to-fuchsia-500/20 text-amber-300 border-amber-400/40',
    accent: '#f59e0b',
  },
  Gold: {
    label: 'Gold Luxe',
    badge: 'bg-yellow-500/15 text-yellow-300 border-yellow-400/35',
    accent: '#eab308',
  },
  Silver: {
    label: 'Silver Classic',
    badge: 'bg-slate-400/15 text-slate-200 border-slate-400/35',
    accent: '#94a3b8',
  },
  Regular: {
    label: 'Regular',
    badge: 'bg-purple-500/15 text-purple-200 border-purple-400/35',
    accent: '#a855f7',
  },
};
