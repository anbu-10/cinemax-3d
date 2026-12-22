import { Link } from 'react-router-dom';
import { Clapperboard, ShieldCheck, Sparkles, Ticket } from 'lucide-react';

export const Footer = () => (
  <footer className="mt-24 border-t border-white/10 bg-[#05040b]/85 backdrop-blur-xl">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-pink-500 to-orange-500">
              <Clapperboard className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold text-white">
              CINEMAX <span className="gradient-text">3D</span>
            </span>
          </Link>
          <p className="mt-4 max-w-md text-sm text-slate-400 leading-relaxed">
            Experience cinema in breathtaking dimension. Explore interactive 3D auditoriums, compare IMAX Laser &
            Dolby Atmos theatres, lock your seats atomically, and receive instant QR-verified e-tickets.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" /> Three.js 3D Seating
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> Razorpay Verified
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1">
              <Ticket className="h-3.5 w-3.5 text-pink-300" /> Instant PDF E-Tickets
            </span>
          </div>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><Link to="/" className="hover:text-purple-300 transition-colors">Home</Link></li>
            <li><Link to="/movies" className="hover:text-purple-300 transition-colors">Now Showing</Link></li>
            <li><Link to="/movies?status=upcoming" className="hover:text-purple-300 transition-colors">Coming Soon</Link></li>
            <li><Link to="/offers" className="hover:text-purple-300 transition-colors">Offers & Deals</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white">Account</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><Link to="/profile" className="hover:text-pink-300 transition-colors">My Profile</Link></li>
            <li><Link to="/profile?tab=bookings" className="hover:text-pink-300 transition-colors">Booking History</Link></li>
            <li><Link to="/auth?mode=login" className="hover:text-pink-300 transition-colors">Login / Sign Up</Link></li>
            <li><Link to="/admin" className="hover:text-amber-300 transition-colors">Admin Portal</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} CINEMAX 3D Entertainment. Built with React, Three.js, Node.js & MongoDB.</p>
        <p>Zero storage of card numbers, CVVs, or UPI PINs.</p>
      </div>
    </div>
  </footer>
);
