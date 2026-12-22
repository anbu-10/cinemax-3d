import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { ToastProvider } from './context/ToastContext';
import { AnimatedBackground } from './components/layout/AnimatedBackground';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { MoviesPage } from './pages/MoviesPage';
import { MovieDetailsPage } from './pages/MovieDetailsPage';
import { TheatreSelectionPage } from './pages/TheatreSelectionPage';
import { SeatSelectionPage } from './pages/SeatSelectionPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { ETicketPage } from './pages/ETicketPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { OffersPage } from './pages/OffersPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-28 text-center space-y-4">
      <h1 className="font-display text-7xl font-bold gradient-text">404</h1>
      <p className="text-lg font-semibold text-white">This screening room doesn’t exist</p>
      <p className="text-sm text-slate-400">Head back to the lobby to explore what’s playing in 3D.</p>
      <Link to="/" className="btn-cinemax inline-flex">Return Home</Link>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22 }}
        className="flex-1"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/movies" element={<MoviesPage />} />
          <Route path="/movies/:idOrSlug" element={<MovieDetailsPage />} />
          <Route path="/movies/:idOrSlug/theatres" element={<TheatreSelectionPage />} />
          <Route path="/shows/:showId/seats" element={<SeatSelectionPage />} />
          <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
          <Route path="/payment-result/:bookingId" element={<PaymentResultPage />} />
          <Route path="/ticket/:bookingId" element={<ETicketPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <div className="min-h-screen flex flex-col relative">
              <AnimatedBackground />
              <Navbar />
              <AnimatedRoutes />
              <Footer />
            </div>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
