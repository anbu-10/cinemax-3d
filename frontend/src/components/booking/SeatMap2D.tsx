import { useMemo } from 'react';
import { Crown } from 'lucide-react';
import type { ShowSeatItem } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface SeatMap2DProps {
  seats: ShowSeatItem[];
  selectedCodes: string[];
  onToggleSeat: (seat: ShowSeatItem) => void;
}

export const SeatMap2D = ({ seats, selectedCodes, onToggleSeat }: SeatMap2DProps) => {
  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  const sections = useMemo(() => {
    const order: Array<'Premium' | 'Gold' | 'Silver' | 'Regular'> = ['Premium', 'Gold', 'Silver', 'Regular'];
    return order
      .map((cat) => {
        const catSeats = seats.filter((s) => s.category === cat);
        if (!catSeats.length) return null;
        const rowsMap = new Map<string, ShowSeatItem[]>();
        catSeats.forEach((s) => {
          if (!rowsMap.has(s.row)) rowsMap.set(s.row, []);
          rowsMap.get(s.row)!.push(s);
        });
        const rows = Array.from(rowsMap.entries()).sort((a, b) => b[1][0].rowIndex - a[1][0].rowIndex);
        return { category: cat, price: catSeats[0].price, rows };
      })
      .filter(Boolean) as Array<{
      category: 'Premium' | 'Gold' | 'Silver' | 'Regular';
      price: number;
      rows: Array<[string, ShowSeatItem[]]>;
    }>;
  }, [seats]);

  return (
    <div className="rounded-2xl border border-purple-500/25 bg-[#090715]/90 p-5 overflow-x-auto">
      <div className="min-w-[620px] space-y-6">
        {sections.map((section) => (
          <div key={section.category}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
              <div className="flex items-center gap-2">
                {section.category === 'Premium' && <Crown className="h-4 w-4 text-amber-400" />}
                <span className="text-xs font-bold uppercase tracking-widest text-purple-200">{section.category}</span>
              </div>
              <span className="text-xs font-semibold text-emerald-300">{formatCurrency(section.price)}</span>
            </div>

            <div className="space-y-2.5">
              {section.rows.map(([rowName, rowSeats]) => (
                <div key={rowName} className="flex items-center justify-center gap-2">
                  <span className="w-6 text-xs font-bold text-slate-400">{rowName}</span>
                  <div className="flex items-center gap-1.5">
                    {rowSeats
                      .sort((a, b) => a.number - b.number)
                      .map((seat) => {
                        const isOccupied =
                          seat.status === 'booked' || (seat.status === 'locked' && !seat.lockedByCurrentUser);
                        const isSelected = selectedSet.has(seat.seatCode);
                        const isPremium = seat.category === 'Premium';

                        return (
                          <div key={seat.seatCode} className={`flex items-center ${seat.aisleAfter ? 'mr-6' : ''}`}>
                            <button
                              type="button"
                              disabled={isOccupied}
                              onClick={() => onToggleSeat(seat)}
                              title={`${seat.seatCode} • ${seat.category} • ${formatCurrency(seat.price)}`}
                              className={`relative flex items-center justify-center rounded-lg text-[10px] font-bold transition-all duration-150 ${
                                isPremium ? 'h-9 w-10' : 'h-8 w-8'
                              } ${
                                isOccupied
                                  ? 'bg-rose-500/80 border border-rose-400/50 text-rose-100 cursor-not-allowed opacity-70'
                                  : isSelected
                                  ? 'bg-blue-500 border border-cyan-300 text-white shadow-glow-blue scale-110'
                                  : isPremium
                                  ? 'bg-emerald-500/25 border-2 border-amber-400/70 text-emerald-100 hover:bg-emerald-500 hover:scale-105'
                                  : 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500 hover:text-white hover:scale-105'
                              }`}
                            >
                              {seat.number}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                  <span className="w-6 text-right text-xs font-bold text-slate-400">{rowName}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Front Screen Indicator */}
        <div className="pt-8 text-center">
          <div className="mx-auto h-2.5 w-3/4 rounded-t-full bg-gradient-to-r from-purple-500 via-cyan-300 to-pink-500 shadow-[0_-6px_28px_rgba(168,85,247,0.65)]" />
          <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.35em] text-purple-200/80">
            All Eyes This Way • Curved IMAX Screen
          </p>
        </div>
      </div>
    </div>
  );
};
