export type SeatCategory = 'Regular' | 'Silver' | 'Gold' | 'Premium';
export type SeatStatus = 'available' | 'locked' | 'booked';
export type MovieFormat = '2D' | '3D' | 'IMAX' | '4DX';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city: string;
  role: 'user' | 'admin';
  avatar?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface CastMember {
  name: string;
  role: string;
  character?: string;
  avatar?: string;
}

export interface Movie {
  _id: string;
  title: string;
  slug: string;
  tagline?: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl?: string;
  genres: string[];
  languages: string[];
  formats: MovieFormat[];
  durationMinutes: number;
  releaseDate: string;
  certificate: string;
  rating: number;
  votesCount: number;
  director: string;
  cast: CastMember[];
  crew: CastMember[];
  status: 'now_showing' | 'upcoming' | 'archived';
  isTrending: boolean;
  isRecommended: boolean;
  accentColor: string;
  cities: string[];
}

export interface Review {
  _id: string;
  movie: string;
  user: { _id: string; name: string; city?: string };
  rating: number;
  title?: string;
  comment: string;
  isVerifiedBooking: boolean;
  createdAt: string;
}

export interface Theatre {
  _id: string;
  name: string;
  city: string;
  area?: string;
  address: string;
  distanceKm: number;
  facilities: string[];
  formatsSupported: MovieFormat[];
  cancellationAvailable: boolean;
  rating: number;
  isActive: boolean;
}

export interface ScreenInfo {
  _id: string;
  name: string;
  screenNumber: number;
  soundSystem: string;
  projectionType: string;
  totalSeats: number;
  theatre?: { _id: string; name: string; city: string };
}

export interface ShowSummary {
  id: string;
  showDate: string;
  showTime: string;
  startsAt: string;
  endsAt: string;
  format: MovieFormat;
  language: string;
  basePrice: number;
  categoryPrices: Record<SeatCategory, number>;
  totalSeats: number;
  availableSeatsCount: number;
  screen: ScreenInfo;
}

export interface TheatreWithShows {
  theatre: Theatre;
  minPrice: number;
  maxPrice: number;
  earliestTime: string;
  formats: MovieFormat[];
  shows: ShowSummary[];
}

export interface ShowSeatItem {
  seatCode: string;
  row: string;
  rowIndex: number;
  number: number;
  category: SeatCategory;
  price: number;
  aisleAfter: boolean;
  isAccessible: boolean;
  isRecliner: boolean;
  status: SeatStatus;
  lockedByCurrentUser?: boolean;
  lockedUntil?: string | null;
}

export interface ShowDetail {
  _id: string;
  movie: Movie;
  theatre: Theatre;
  screen: ScreenInfo;
  city: string;
  showDate: string;
  showTime: string;
  startsAt: string;
  endsAt: string;
  format: MovieFormat;
  language: string;
  basePrice: number;
  categoryPrices: Record<SeatCategory, number>;
  totalSeats: number;
  availableSeatsCount: number;
}

export interface BookedSeat {
  seatCode: string;
  row: string;
  number: number;
  category: SeatCategory;
  basePrice: number;
  formatSurcharge: number;
  price: number;
}

export interface PaymentInfo {
  _id?: string;
  gateway: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  method?: string;
  verifiedVia?: string;
  amount: number;
  refundStatus?: string;
  refundAmount?: number;
  createdAt?: string;
}

export interface Booking {
  _id: string;
  bookingCode: string;
  user: string | { _id: string; name: string; email: string };
  movie: Movie;
  theatre: Theatre;
  screen: ScreenInfo;
  show: ShowDetail | string;
  city: string;
  showDate: string;
  showTime: string;
  startsAt: string;
  format: MovieFormat;
  seats: BookedSeat[];
  seatCodes: string[];
  lockExpiresAt: string;
  ticketSubtotal: number;
  discountAmount: number;
  appliedOfferCode?: string | null;
  convenienceFee: number;
  gstAmount: number;
  totalAmount: number;
  currency: string;
  status: 'pending_payment' | 'confirmed' | 'cancelled' | 'expired' | 'failed';
  payment?: PaymentInfo | null;
  qrCodeDataUrl?: string;
  cancelledAt?: string | null;
  cancellationReason?: string;
  refundStatus: string;
  refundAmount: number;
  confirmedAt?: string | null;
  createdAt: string;
}

export interface Offer {
  _id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscount: number;
  minAmount: number;
  applicableFormats: MovieFormat[];
  badge: string;
  gradient: string;
  validUntil: string;
  isActive: boolean;
}

export interface PaymentConfig {
  gateway: string;
  mode: 'test' | 'live';
  configured: boolean;
  keyId: string | null;
  supportedMethods: string[];
}
