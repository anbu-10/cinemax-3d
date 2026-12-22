import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  User,
  Movie,
  Theatre,
  Screen,
  Seat,
  Show,
  ShowSeat,
  Offer,
  Review,
  Booking,
} from '../models/index.js';
import { buildCategoryPrices, generateSeatTemplates, DEFAULT_ROWS } from '../utils/seatLayout.js';

const MOVIES = [
  {
    title: 'Astral Drift',
    slug: 'astral-drift',
    tagline: 'Beyond the horizon lies a second dawn.',
    description:
      'When a deep-space cartographer discovers a sentient wormhole orbiting a rogue exoplanet, her crew must risk time itself to carry humanity’s final signal home across collapsing dimensions.',
    posterUrl: '/posters/astral-drift.jpg',
    backdropUrl: '/posters/astral-drift.jpg',
    trailerUrl: 'https://www.youtube.com/embed/zSWdZVtXT7E',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    languages: ['English', 'Hindi', 'Tamil'],
    formats: ['2D', '3D', 'IMAX'],
    durationMinutes: 158,
    releaseDate: new Date('2026-12-04'),
    certificate: 'UA',
    rating: 9.2,
    votesCount: 14820,
    director: 'Elena Rostova',
    status: 'now_showing',
    isTrending: true,
    isRecommended: true,
    accentColor: '#a855f7',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Maya Lin', role: 'Lead', character: 'Cmdr. Aria Vance' },
      { name: 'David Okafor', role: 'Co-Lead', character: 'Dr. Marcus Hale' },
      { name: 'Soren Lindqvist', role: 'Support', character: 'Kaelen-9' },
      { name: 'Priya Menon', role: 'Support', character: 'Flight Dir. Rao' },
    ],
    crew: [
      { name: 'Elena Rostova', role: 'Director' },
      { name: 'Julian Mercer', role: 'Cinematography' },
      { name: 'Hana Takahashi', role: 'Original Score' },
    ],
  },
  {
    title: 'Neon Requiem',
    slug: 'neon-requiem',
    tagline: 'Every memory in Neo-Shibuya has a price.',
    description:
      'In a rain-drenched metropolis governed by holographic syndicates, a rogue synthetic detective uncovers a conspiracy rewriting the memories of an entire generation—and realizes his own past is the missing key.',
    posterUrl: '/posters/neon-requiem.jpg',
    backdropUrl: '/posters/neon-requiem.jpg',
    trailerUrl: 'https://www.youtube.com/embed/gCcx85zbxz4',
    genres: ['Action', 'Sci-Fi', 'Thriller'],
    languages: ['English', 'Hindi', 'Japanese'],
    formats: ['2D', '3D', 'IMAX'],
    durationMinutes: 142,
    releaseDate: new Date('2026-12-11'),
    certificate: 'UA',
    rating: 8.9,
    votesCount: 11240,
    director: 'Kenji Sato',
    status: 'now_showing',
    isTrending: true,
    isRecommended: true,
    accentColor: '#ec4899',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Riku Tanaka', role: 'Lead', character: 'Kuroda' },
      { name: 'Claire Beaumont', role: 'Co-Lead', character: 'Vesper' },
      { name: 'Arjun Kapoor', role: 'Antagonist', character: 'Director Vane' },
    ],
    crew: [
      { name: 'Kenji Sato', role: 'Director' },
      { name: 'Mina Park', role: 'Production Design' },
      { name: 'SynthForge', role: 'Soundtrack' },
    ],
  },
  {
    title: 'Ember Crown',
    slug: 'ember-crown',
    tagline: 'When the sky falls, the forged rise.',
    description:
      'As an ancient obsidian citadel breaks free from the volcanic rift, a disgraced wardkeeper wielding the last sun-staff must unite rival sky-clans before the endless night consumes the realm.',
    posterUrl: '/posters/ember-crown.jpg',
    backdropUrl: '/posters/ember-crown.jpg',
    trailerUrl: 'https://www.youtube.com/embed/Way9Dexny3w',
    genres: ['Fantasy', 'Action', 'Adventure'],
    languages: ['English', 'Hindi', 'Telugu'],
    formats: ['2D', '3D', 'IMAX'],
    durationMinutes: 164,
    releaseDate: new Date('2026-11-27'),
    certificate: 'UA',
    rating: 8.8,
    votesCount: 9840,
    director: 'Vikramaditya Sen',
    status: 'now_showing',
    isTrending: true,
    isRecommended: false,
    accentColor: '#f97316',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Rohan Malhotra', role: 'Lead', character: 'Kael of Ash' },
      { name: 'Freya Holm', role: 'Co-Lead', character: 'Sera Vorn' },
      { name: 'Liam Gallagher', role: 'Support', character: 'Archon Thalen' },
    ],
    crew: [
      { name: 'Vikramaditya Sen', role: 'Director' },
      { name: 'Sofia Rossi', role: 'VFX Supervisor' },
    ],
  },
  {
    title: 'Apex Horizon',
    slug: 'apex-horizon',
    tagline: 'No brakes. No mercy. 420 km/h under the rain.',
    description:
      'A prodigy expelled from the underground electric circuit is recruited to pilot an experimental prototype through a brutal midnight endurance race across three continents.',
    posterUrl: '/posters/apex-horizon.jpg',
    backdropUrl: '/posters/apex-horizon.jpg',
    trailerUrl: 'https://www.youtube.com/embed/uYp2rS4xV8Q',
    genres: ['Action', 'Thriller', 'Drama'],
    languages: ['English', 'Hindi'],
    formats: ['2D', '3D', 'IMAX'],
    durationMinutes: 129,
    releaseDate: new Date('2026-12-18'),
    certificate: 'UA',
    rating: 8.6,
    votesCount: 7310,
    director: 'Marco Bellini',
    status: 'now_showing',
    isTrending: true,
    isRecommended: true,
    accentColor: '#3b82f6',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Lucas Fernandez', role: 'Lead', character: 'Nico Cruz' },
      { name: 'Ananya Verma', role: 'Co-Lead', character: 'Meera Iyer' },
      { name: 'Theo Vance', role: 'Rival', character: 'Viktor Kroll' },
    ],
    crew: [
      { name: 'Marco Bellini', role: 'Director' },
      { name: 'Owen Brooks', role: 'Sound Design' },
    ],
  },
  {
    title: 'Echoes of Dawn',
    slug: 'echoes-of-dawn',
    tagline: 'Two timelines. One aurora. Seven minutes to remember.',
    description:
      'Under the magnetic storms of Iceland, two strangers discover they can speak to each other across a 12-year gap whenever the aurora lights the lagoon—fighting destiny to change a single fateful morning.',
    posterUrl: '/posters/echoes-of-dawn.jpg',
    backdropUrl: '/posters/echoes-of-dawn.jpg',
    trailerUrl: 'https://www.youtube.com/embed/0fUCuvNlOCg',
    genres: ['Romance', 'Sci-Fi', 'Drama'],
    languages: ['English', 'Hindi'],
    formats: ['2D', '3D'],
    durationMinutes: 121,
    releaseDate: new Date('2026-12-14'),
    certificate: 'U',
    rating: 8.7,
    votesCount: 6420,
    director: 'Nadia Al-Mansoor',
    status: 'now_showing',
    isTrending: false,
    isRecommended: true,
    accentColor: '#f472b6',
    cities: ['Mumbai', 'Bengaluru', 'Delhi'],
    cast: [
      { name: 'Zara Khan', role: 'Lead', character: 'Leila' },
      { name: 'Noah Sterling', role: 'Lead', character: 'Daniel' },
    ],
    crew: [
      { name: 'Nadia Al-Mansoor', role: 'Director' },
      { name: 'Clara Holm', role: 'Music' },
    ],
  },
  {
    title: 'Glass Meridian',
    slug: 'glass-meridian',
    tagline: 'Some constellations are watching back.',
    description:
      'When an antique cliffside observatory reactivates itself during a blood moon, a skeptical astrophysicist uncovers recordings predicting the disappearance of every town along the meridian line.',
    posterUrl: '/posters/glass-meridian.jpg',
    backdropUrl: '/posters/glass-meridian.jpg',
    trailerUrl: 'https://www.youtube.com/embed/mqqft2x_Aa4',
    genres: ['Mystery', 'Thriller', 'Horror'],
    languages: ['English', 'Hindi', 'Tamil'],
    formats: ['2D', 'IMAX'],
    durationMinutes: 118,
    releaseDate: new Date('2027-01-08'),
    certificate: 'A',
    rating: 8.4,
    votesCount: 2150,
    director: 'Arthur Pendelton',
    status: 'upcoming',
    isTrending: false,
    isRecommended: true,
    accentColor: '#22d3ee',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Isla Wright', role: 'Lead', character: 'Dr. Clara Bell' },
      { name: 'Vikram Rao', role: 'Co-Lead', character: 'Insp. Dev' },
    ],
    crew: [{ name: 'Arthur Pendelton', role: 'Director' }],
  },
  {
    title: 'Skyward Pulse',
    slug: 'skyward-pulse',
    tagline: 'Chart the clouds beyond imagination.',
    description:
      'A fearless young courier and her glowing fox companion soar across floating crystal islands to restore the windsong before the great sky-bridges dissolve forever.',
    posterUrl: '/posters/skyward-pulse.jpg',
    backdropUrl: '/posters/skyward-pulse.jpg',
    trailerUrl: 'https://www.youtube.com/embed/Way9Dexny3w',
    genres: ['Animation', 'Adventure', 'Family'],
    languages: ['English', 'Hindi', 'Tamil', 'Telugu'],
    formats: ['2D', '3D', 'IMAX'],
    durationMinutes: 109,
    releaseDate: new Date('2027-01-15'),
    certificate: 'U',
    rating: 9.0,
    votesCount: 4210,
    director: 'Mei-Ling Zhou',
    status: 'upcoming',
    isTrending: true,
    isRecommended: true,
    accentColor: '#fb923c',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Chloe Kim', role: 'Voice', character: 'Tala' },
      { name: 'Dev Patel', role: 'Voice', character: 'Pip the Fox' },
    ],
    crew: [{ name: 'Mei-Ling Zhou', role: 'Director' }],
  },
  {
    title: 'Velvet Cipher',
    slug: 'velvet-cipher',
    tagline: 'Trust is a luxury no spy survives.',
    description:
      'Intercepted above the Swiss Alps, a master cryptographer must outrun five intelligence agencies in 48 hours to decrypt a quantum key before it detonates every satellite network on Earth.',
    posterUrl: '/posters/velvet-cipher.jpg',
    backdropUrl: '/posters/velvet-cipher.jpg',
    trailerUrl: 'https://www.youtube.com/embed/uYp2rS4xV8Q',
    genres: ['Action', 'Thriller', 'Mystery'],
    languages: ['English', 'Hindi'],
    formats: ['2D', 'IMAX'],
    durationMinutes: 136,
    releaseDate: new Date('2027-01-22'),
    certificate: 'UA',
    rating: 8.5,
    votesCount: 1980,
    director: 'Marcus Thorne',
    status: 'upcoming',
    isTrending: false,
    isRecommended: false,
    accentColor: '#60a5fa',
    cities: ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'],
    cast: [
      { name: 'Sebastian Cole', role: 'Lead', character: 'Agent Mercer' },
      { name: 'Elena Novak', role: 'Co-Lead', character: 'Nadia V.' },
    ],
    crew: [{ name: 'Marcus Thorne', role: 'Director' }],
  },
];

const THEATRES = [
  {
    name: 'CINEMAX 3D IMAX Luxe',
    city: 'Mumbai',
    area: 'Lower Parel',
    address: 'Level 4, Phoenix Palladium Mall, Senapati Bapat Marg, Lower Parel, Mumbai 400013',
    distanceKm: 2.4,
    facilities: ['IMAX Laser', 'Dolby Atmos', 'Recliners', 'Gourmet Lounge', 'Valet Parking', 'M-Ticket'],
    formatsSupported: ['2D', '3D', 'IMAX'],
    rating: 4.9,
  },
  {
    name: 'Stellar Nova Multiplex',
    city: 'Mumbai',
    area: 'Bandra West',
    address: 'Horizon Plaza, Linking Road, Bandra West, Mumbai 400050',
    distanceKm: 4.8,
    facilities: ['Dolby Atmos', '4K Laser', 'Couple Loungers', 'Food Court', 'M-Ticket'],
    formatsSupported: ['2D', '3D'],
    rating: 4.6,
  },
  {
    name: 'Aurora Grand IMAX',
    city: 'Bengaluru',
    area: 'Indiranagar',
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
    distanceKm: 3.1,
    facilities: ['IMAX Laser', 'Dolby Atmos', 'VIP Recliners', 'Artisan Cafe', 'EV Charging'],
    formatsSupported: ['2D', '3D', 'IMAX'],
    rating: 4.8,
  },
  {
    name: 'Pulse CineDome 3D',
    city: 'Bengaluru',
    area: 'Koramangala',
    address: 'Nexus Mall Rooftop, Hosur Road, Koramangala, Bengaluru 560095',
    distanceKm: 5.5,
    facilities: ['3D Laser', 'Dolby Atmos', 'Wheelchair Access', 'Food & Beverage', 'M-Ticket'],
    formatsSupported: ['2D', '3D'],
    rating: 4.5,
  },
  {
    name: 'Prism Luxe Cinemas',
    city: 'Delhi',
    area: 'Saket',
    address: 'Select Citywalk Wing B, Saket District Centre, New Delhi 110017',
    distanceKm: 3.7,
    facilities: ['IMAX Laser', 'Dolby Atmos', 'Recliners', 'Valet Parking', 'M-Ticket'],
    formatsSupported: ['2D', '3D', 'IMAX'],
    rating: 4.8,
  },
  {
    name: 'Celestia ScreenX',
    city: 'Hyderabad',
    area: 'Banjara Hills',
    address: 'Road No. 12, GVK Galleria Level 5, Banjara Hills, Hyderabad 500034',
    distanceKm: 2.9,
    facilities: ['IMAX Laser', 'Dolby Atmos', 'VIP Dining', 'Parking', 'M-Ticket'],
    formatsSupported: ['2D', '3D', 'IMAX'],
    rating: 4.7,
  },
];

const OFFERS = [
  {
    code: 'IMAX20',
    title: '20% Off IMAX Experiences',
    description: 'Enjoy 20% off up to ₹250 on all IMAX Laser bookings above ₹500.',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscount: 250,
    minAmount: 500,
    applicableFormats: ['IMAX'],
    badge: 'IMAX EXCLUSIVE',
    gradient: 'from-purple-600 via-fuchsia-500 to-pink-500',
    validUntil: new Date('2027-06-30'),
  },
  {
    code: 'FIRST3D',
    title: 'Flat ₹150 Off First 3D Show',
    description: 'Kick off your CINEMAX 3D journey with ₹150 instant savings on bookings of ₹400+.',
    discountType: 'flat',
    discountValue: 150,
    maxDiscount: 150,
    minAmount: 400,
    applicableFormats: ['3D', 'IMAX', '2D'],
    badge: 'WELCOME DEAL',
    gradient: 'from-blue-600 via-indigo-500 to-purple-500',
    validUntil: new Date('2027-06-30'),
  },
  {
    code: 'WEEKEND150',
    title: 'Weekend Blockbuster Blast',
    description: 'Save 15% up to ₹180 on movie nights with friends and family.',
    discountType: 'percentage',
    discountValue: 15,
    maxDiscount: 180,
    minAmount: 600,
    applicableFormats: [],
    badge: 'HOT OFFER',
    gradient: 'from-pink-600 via-rose-500 to-orange-500',
    validUntil: new Date('2027-06-30'),
  },
  {
    code: 'PREMIUM25',
    title: 'VIP Recliner Upgrade',
    description: '25% off up to ₹300 when booking Premium recliner seats totaling ₹800+.',
    discountType: 'percentage',
    discountValue: 25,
    maxDiscount: 300,
    minAmount: 800,
    applicableFormats: [],
    badge: 'VIP LOUNGE',
    gradient: 'from-amber-500 via-orange-500 to-fuchsia-600',
    validUntil: new Date('2027-06-30'),
  },
];

const formatDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

export async function seedDatabase({ disconnect = false } = {}) {
  await connectDB();

  console.log('[SEED] Clearing existing catalog data...');
  await Promise.all([
    Movie.deleteMany({}),
    Theatre.deleteMany({}),
    Screen.deleteMany({}),
    Seat.deleteMany({}),
    Show.deleteMany({}),
    ShowSeat.deleteMany({}),
    Offer.deleteMany({}),
    Review.deleteMany({}),
    Booking.deleteMany({}),
  ]);

  // Ensure Admin and Demo User
  const ensureUser = async (email, password, name, role, city) => {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, password, role, city, phone: '9876543210' });
    }
    return user;
  };

  const adminUser = await ensureUser(env.seedAdminEmail, env.seedAdminPassword, 'CINEMAX Admin', 'admin', 'Mumbai');
  const demoUser = await ensureUser(env.seedUserEmail, env.seedUserPassword, 'Alex Rivera', 'user', 'Mumbai');

  const movies = await Movie.insertMany(MOVIES);
  const nowShowingMovies = movies.filter((m) => m.status === 'now_showing');
  const theatres = await Theatre.insertMany(THEATRES);
  await Offer.insertMany(OFFERS);

  // Create Screens & Seat Templates
  const screensByTheatre = new Map();
  for (const theatre of theatres) {
    const configs = [
      {
        name: theatre.formatsSupported.includes('IMAX') ? 'IMAX Laser Hall 1' : 'Audi 1 Dolby Atmos',
        screenNumber: 1,
        soundSystem: 'Dolby Atmos 64-Channel',
        projectionType: theatre.formatsSupported.includes('IMAX') ? 'Dual 4K IMAX Laser' : '4K RGB Laser',
        formats: theatre.formatsSupported,
      },
      {
        name: 'Audi 2 Signature 3D',
        screenNumber: 2,
        soundSystem: 'Dolby Atmos 32-Channel',
        projectionType: 'RealD 3D Laser',
        formats: ['2D', '3D'],
      },
    ];

    const createdScreens = [];
    for (const cfg of configs) {
      const totalSeats = DEFAULT_ROWS.reduce((s, r) => s + r.seatsPerRow, 0);
      const screen = await Screen.create({
        theatre: theatre._id,
        ...cfg,
        totalSeats,
        rowsConfig: DEFAULT_ROWS,
      });
      await Seat.insertMany(generateSeatTemplates(screen._id, DEFAULT_ROWS));
      createdScreens.push(screen);
    }
    screensByTheatre.set(theatre._id.toString(), createdScreens);
  }

  // Create Shows across the next 5 days
  const timeSlots = ['10:15', '13:30', '16:45', '19:40', '22:30'];
  let showCount = 0;

  for (let dayOffset = 0; dayOffset < 5; dayOffset += 1) {
    const showDate = formatDate(dayOffset);
    for (const theatre of theatres) {
      const screens = screensByTheatre.get(theatre._id.toString());
      for (let sIdx = 0; sIdx < screens.length; sIdx += 1) {
        const screen = screens[sIdx];
        const seatTemplates = await Seat.find({ screen: screen._id }).sort({ rowIndex: 1, number: 1 });

        for (let tIdx = 0; tIdx < timeSlots.length; tIdx += 1) {
          const movie = nowShowingMovies[(tIdx + sIdx * 2 + dayOffset) % nowShowingMovies.length];
          if (!movie.cities.includes(theatre.city)) continue;

          const showTime = timeSlots[tIdx];
          const startsAt = new Date(`${showDate}T${showTime}:00`);
          const endsAt = new Date(startsAt.getTime() + movie.durationMinutes * 60 * 1000);

          const format =
            screen.formats.includes('IMAX') && movie.formats.includes('IMAX') && tIdx % 2 === 0
              ? 'IMAX'
              : movie.formats.includes('3D')
              ? '3D'
              : '2D';

          const basePrice = format === 'IMAX' ? 280 : format === '3D' ? 220 : 180;
          const categoryPrices = buildCategoryPrices(basePrice);

          const show = await Show.create({
            movie: movie._id,
            theatre: theatre._id,
            screen: screen._id,
            city: theatre.city,
            showDate,
            showTime,
            startsAt,
            endsAt,
            format,
            language: movie.languages[0] || 'English',
            basePrice,
            categoryPrices,
            totalSeats: seatTemplates.length,
            availableSeatsCount: seatTemplates.length,
          });

          // Populate realistic pre-booked seats so the 3D auditorium looks authentic
          const inventoryDocs = seatTemplates.map((seat) => {
            const hash = (seat.rowIndex * 17 + seat.number * 13 + tIdx * 7 + dayOffset * 5) % 19;
            const isPreBooked = hash < 3; // ~16% occupied
            return {
              show: show._id,
              seat: seat._id,
              seatCode: seat.seatCode,
              row: seat.row,
              rowIndex: seat.rowIndex,
              number: seat.number,
              category: seat.category,
              price: categoryPrices[seat.category],
              aisleAfter: seat.aisleAfter,
              isAccessible: seat.isAccessible,
              isRecliner: seat.isRecliner,
              status: isPreBooked ? 'booked' : 'available',
            };
          });

          await ShowSeat.insertMany(inventoryDocs);
          const avail = inventoryDocs.filter((d) => d.status === 'available').length;
          show.availableSeatsCount = avail;
          await show.save();
          showCount += 1;
        }
      }
    }
  }

  // Add sample reviews
  await Review.insertMany([
    {
      movie: movies[0]._id,
      user: demoUser._id,
      rating: 10,
      title: 'Pure IMAX transcendence',
      comment: 'The wormhole sequence in 3D Laser IMAX literally gave me chills. Best sci-fi theatre experience of the decade.',
      isVerifiedBooking: true,
    },
    {
      movie: movies[1]._id,
      user: demoUser._id,
      rating: 9,
      title: 'Sound design & visuals are unreal',
      comment: 'Every neon reflection and synth bass drop hits differently in Dolby Atmos. Must watch in a premium hall.',
      isVerifiedBooking: false,
    },
  ]);

  console.log(`\n✅ CINEMAX 3D Seed Complete!`);
  console.log(`   • Movies:   ${movies.length}`);
  console.log(`   • Theatres: ${theatres.length}`);
  console.log(`   • Shows:    ${showCount}`);
  console.log(`   • Offers:   ${OFFERS.length}`);
  console.log(`   • Admin:    ${adminUser.email} / ${env.seedAdminPassword}`);
  console.log(`   • User:     ${demoUser.email} / ${env.seedUserPassword}\n`);

  if (disconnect) {
    await mongoose.disconnect();
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  seedDatabase({ disconnect: true }).catch((err) => {
    console.error('[SEED ERROR]', err);
    process.exit(1);
  });
}
