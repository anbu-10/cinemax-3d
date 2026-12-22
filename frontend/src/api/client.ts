import type {
  Booking,
  Movie,
  Offer,
  PaymentConfig,
  Review,
  ScreenInfo,
  ShowDetail,
  ShowSeatItem,
  Theatre,
  TheatreWithShows,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const getToken = () => localStorage.getItem('cinemax_token');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the CINEMAX 3D server. Make sure the backend is running on port 5000.'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      data?.error?.code || 'REQUEST_FAILED',
      data?.error?.message || `Request failed (${response.status})`,
      data?.error?.details
    );
  }
  return data as T;
}

export const api = {
  baseUrl: API_BASE,

  // Auth
  register: (payload: { name: string; email: string; password: string; phone?: string; city?: string }) =>
    request<{ success: true; token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ success: true; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () =>
    request<{ success: true; user: User; stats: { confirmedBookings: number; totalSpent: number } }>('/auth/me'),
  updateProfile: (payload: { name?: string; phone?: string; city?: string }) =>
    request<{ success: true; user: User }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email: string) =>
    request<{ success: true; message: string; devResetToken?: string; expiresInMinutes?: number }>(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) }
    ),
  resetPassword: (payload: { token: string; password: string }) =>
    request<{ success: true; message: string; token: string; user: User }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Catalog
  getCities: () => request<{ success: true; cities: string[] }>('/cities'),
  getMovies: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<{ success: true; count: number; movies: Movie[] }>(`/movies${qs}`);
  },
  getMovie: (idOrSlug: string) =>
    request<{ success: true; movie: Movie; reviews: Review[] }>(`/movies/${idOrSlug}`),
  addReview: (movieId: string, payload: { rating: number; title?: string; comment: string }) =>
    request<{ success: true; review: Review; movieRating: number }>(`/movies/${movieId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Theatres & Shows
  getTheatres: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<{ success: true; count: number; theatres: Theatre[] }>(`/theatres${qs}`);
  },
  getTheatresForMovie: (movieId: string, params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<{
      success: true;
      movie: Movie;
      availableDates: string[];
      count: number;
      theatres: TheatreWithShows[];
    }>(`/theatres/movie/${movieId}${qs}`);
  },
  getShowSeatMap: (showId: string) =>
    request<{
      success: true;
      show: ShowDetail;
      stats: { total: number; available: number; booked: number; locked: number };
      seats: ShowSeatItem[];
    }>(`/shows/${showId}/seats`),

  // Offers
  getOffers: () => request<{ success: true; count: number; offers: Offer[] }>('/offers'),
  validateOffer: (payload: { code: string; subtotal: number; format?: string }) =>
    request<{ success: true; offer: Offer }>('/offers/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Bookings
  holdSeats: (payload: { showId: string; seatCodes: string[]; offerCode?: string | null }) =>
    request<{ success: true; booking: Booking }>('/bookings/hold', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyBookings: (scope: 'all' | 'upcoming' | 'past' = 'all') =>
    request<{ success: true; count: number; bookings: Booking[] }>(`/bookings/my?scope=${scope}`),
  getBooking: (id: string) => request<{ success: true; booking: Booking }>(`/bookings/${id}`),
  applyOffer: (bookingId: string, offerCode: string | null) =>
    request<{ success: true; booking: Booking }>(`/bookings/${bookingId}/offer`, {
      method: 'POST',
      body: JSON.stringify({ offerCode }),
    }),
  cancelBooking: (bookingId: string, reason?: string) =>
    request<{ success: true; message: string; booking: Booking }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  downloadTicketPdfBlob: async (bookingId: string) => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/bookings/${bookingId}/ticket-pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new ApiClientError(res.status, 'PDF_ERROR', 'Unable to download PDF ticket.');
    return res.blob();
  },

  // Payments
  getPaymentConfig: () => request<{ success: true } & PaymentConfig>('/payments/config'),
  createPaymentOrder: (payload: { bookingId: string; preferredMethod: string }) =>
    request<{
      success: true;
      keyId: string;
      order: { id: string; amount: number; currency: string; receipt: string };
      paymentId: string;
      prefill: { name: string; email: string; contact: string };
    }>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyPayment: (payload: {
    bookingId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ success: true; message: string; booking: Booking }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reportPaymentFailure: (payload: { bookingId: string; razorpay_order_id?: string; reason?: string }) =>
    request<{ success: true; message: string }>('/payments/failure', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  admin: {
    analytics: () =>
      request<{
        success: true;
        analytics: {
          totals: Record<string, number>;
          revenueByMovie: Array<{ title: string; revenue: number; tickets: number }>;
          dailyRevenue: Array<{ date: string; revenue: number; bookings: number }>;
          recentBookings: Booking[];
          recentPayments: Array<Record<string, unknown>>;
        };
      }>('/admin/analytics'),
    createMovie: (data: Partial<Movie>) =>
      request<{ success: true; movie: Movie }>('/admin/movies', { method: 'POST', body: JSON.stringify(data) }),
    updateMovie: (id: string, data: Partial<Movie>) =>
      request<{ success: true; movie: Movie }>(`/admin/movies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteMovie: (id: string) =>
      request<{ success: true }>(`/admin/movies/${id}`, { method: 'DELETE' }),
    theatres: () => request<{ success: true; theatres: Theatre[] }>('/admin/theatres'),
    createTheatre: (data: Partial<Theatre>) =>
      request<{ success: true; theatre: Theatre }>('/admin/theatres', { method: 'POST', body: JSON.stringify(data) }),
    deleteTheatre: (id: string) =>
      request<{ success: true }>(`/admin/theatres/${id}`, { method: 'DELETE' }),
    screens: () => request<{ success: true; screens: ScreenInfo[] }>('/admin/screens'),
    createScreen: (data: Record<string, unknown>) =>
      request<{ success: true; screen: ScreenInfo }>('/admin/screens', { method: 'POST', body: JSON.stringify(data) }),
    shows: () => request<{ success: true; shows: Array<Record<string, unknown>> }>('/admin/shows'),
    createShow: (data: Record<string, unknown>) =>
      request<{ success: true; show: Record<string, unknown> }>('/admin/shows', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateShow: (id: string, data: Record<string, unknown>) =>
      request<{ success: true }>(`/admin/shows/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteShow: (id: string) => request<{ success: true }>(`/admin/shows/${id}`, { method: 'DELETE' }),
    users: () => request<{ success: true; users: User[] }>('/admin/users'),
    toggleUser: (id: string) =>
      request<{ success: true; user: User }>(`/admin/users/${id}/toggle-status`, { method: 'PATCH' }),
    bookings: () => request<{ success: true; bookings: Booking[] }>('/admin/bookings'),
    payments: () => request<{ success: true; payments: Array<Record<string, unknown>> }>('/admin/payments'),
    offers: () => request<{ success: true; offers: Offer[] }>('/admin/offers'),
    createOffer: (data: Partial<Offer>) =>
      request<{ success: true; offer: Offer }>('/admin/offers', { method: 'POST', body: JSON.stringify(data) }),
    deleteOffer: (id: string) => request<{ success: true }>(`/admin/offers/${id}`, { method: 'DELETE' }),
  },
};
