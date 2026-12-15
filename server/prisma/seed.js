const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Users ────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const userPassword = await bcrypt.hash('User@123', 12);
  const guidePassword = await bcrypt.hash('Guide@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@tripmate.com' },
    update: {},
    create: {
      email: 'admin@tripmate.com',
      password: adminPassword,
      name: 'TripMate Agency Admin',
      role: 'ADMIN',
    },
  });

  const guide = await prisma.user.upsert({
    where: { email: 'guide@tripmate.com' },
    update: {},
    create: {
      email: 'guide@tripmate.com',
      password: guidePassword,
      name: 'Aarav Mehta (Tour Guide)',
      phone: '+91-9822011223',
      role: 'TOUR_GUIDE',
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@tripmate.com' },
    update: {},
    create: {
      email: 'user@tripmate.com',
      password: userPassword,
      name: 'Demo Traveler',
      phone: '+91-9876543210',
      role: 'TRAVELER',
    },
  });

  console.log('✅ Users created');

  // ── Destinations ─────────────────────────────────────────────────────────
  const destinationsData = [
    {
      name: 'Santorini',
      slug: 'santorini',
      description:
        'Santorini is a stunning volcanic island in the Cyclades group of the Greek islands. Famous for its dramatic views, stunning sunsets from Oia, white-washed buildings with blue domes, and vibrant nightlife. The island offers a unique blend of natural beauty, ancient history, and Mediterranean cuisine that makes it one of the most romantic destinations in the world.',
      region: 'Europe',
      country: 'Greece',
      image: '/images/santorini-main.jpg',
      gallery: ['/images/santorini-1.jpg', '/images/santorini-2.jpg', '/images/santorini-3.jpg', '/images/santorini-4.jpg'],
      attractions: ['Oia Sunset Point', 'Red Beach', 'Akrotiri Archaeological Site', 'Fira Town', 'Amoudi Bay', 'Santo Wines Winery'],
      weather: { summer: '25-32°C', winter: '10-15°C', bestTime: 'April to October' },
      rating: 4.8,
      reviewCount: 245,
      startingPrice: 120000,
    },
    {
      name: 'Bali',
      slug: 'bali',
      description:
        'Bali, the famed Island of the Gods, is a lush Indonesian paradise renowned for its terraced rice paddies, ancient temples, vibrant arts scene, and world-class surfing. From the cultural heart of Ubud to the beach clubs of Seminyak, Bali offers an enchanting mix of spiritual enrichment, adventure activities, and tropical relaxation.',
      region: 'Asia',
      country: 'Indonesia',
      image: '/images/bali-main.jpg',
      gallery: ['/images/bali-1.jpg', '/images/bali-2.jpg', '/images/bali-3.jpg', '/images/bali-4.jpg'],
      attractions: ['Uluwatu Temple', 'Tegallalang Rice Terraces', 'Ubud Monkey Forest', 'Mount Batur Sunrise Trek', 'Seminyak Beach', 'Tanah Lot Temple'],
      weather: { summer: '27-30°C', winter: '24-28°C', bestTime: 'April to October' },
      rating: 4.7,
      reviewCount: 312,
      startingPrice: 45000,
    },
    {
      name: 'Tokyo',
      slug: 'tokyo',
      description:
        'Tokyo, Japan\'s bustling capital, is a mesmerizing blend of ultramodern and traditional. From neon-lit skyscrapers and anime shops in Akihabara to historic temples in Asakusa and serene gardens, Tokyo offers an unparalleled urban experience. The city is a food lover\'s dream with more Michelin stars than any other city in the world.',
      region: 'Asia',
      country: 'Japan',
      image: '/images/tokyo-main.jpg',
      gallery: ['/images/tokyo-1.jpg', '/images/tokyo-2.jpg', '/images/tokyo-3.jpg', '/images/tokyo-4.jpg'],
      attractions: ['Senso-ji Temple', 'Shibuya Crossing', 'Meiji Shrine', 'Tokyo Skytree', 'Tsukiji Outer Market', 'Akihabara Electric Town'],
      weather: { summer: '25-35°C', winter: '2-10°C', bestTime: 'March to May, September to November' },
      rating: 4.9,
      reviewCount: 428,
      startingPrice: 85000,
    },
    {
      name: 'Dubai',
      slug: 'dubai',
      description:
        'Dubai is a city of superlatives — the tallest building, the largest mall, man-made islands, and luxury beyond imagination. This glittering metropolis in the UAE desert offers world-class shopping, ultramodern architecture, thrilling desert safaris, and a vibrant dining scene. A perfect blend of Arabian heritage and futuristic vision.',
      region: 'Asia',
      country: 'UAE',
      image: '/images/dubai-main.jpg',
      gallery: ['/images/dubai-1.jpg', '/images/dubai-2.jpg', '/images/dubai-3.jpg', '/images/dubai-4.jpg'],
      attractions: ['Burj Khalifa', 'Dubai Mall', 'Palm Jumeirah', 'Dubai Marina', 'Desert Safari', 'Gold Souk'],
      weather: { summer: '35-45°C', winter: '18-26°C', bestTime: 'November to March' },
      rating: 4.6,
      reviewCount: 389,
      startingPrice: 65000,
    },
    {
      name: 'Goa',
      slug: 'goa',
      description:
        'Goa, India\'s smallest state, is a tropical paradise on the western coast known for its stunning beaches, vibrant nightlife, Portuguese heritage architecture, and delicious seafood cuisine. From the lively shores of Baga and Calangute to the serene beauty of Palolem and the historic charm of Old Goa\'s churches, there\'s something for every traveler.',
      region: 'India',
      country: 'India',
      image: '/images/goa-main.jpg',
      gallery: ['/images/goa-1.jpg', '/images/goa-2.jpg', '/images/goa-3.jpg', '/images/goa-4.jpg'],
      attractions: ['Baga Beach', 'Basilica of Bom Jesus', 'Dudhsagar Falls', 'Fort Aguada', 'Anjuna Flea Market', 'Chapora Fort'],
      weather: { summer: '30-35°C', winter: '20-32°C', bestTime: 'November to February' },
      rating: 4.5,
      reviewCount: 567,
      startingPrice: 15000,
    },
    {
      name: 'Manali',
      slug: 'manali',
      description:
        'Nestled in the mountains of Himachal Pradesh, Manali is a high-altitude Himalayan resort town known for its breathtaking landscapes, adventure sports, and spiritual retreats. Surrounded by snow-capped peaks, lush green valleys, and gushing rivers, Manali is a haven for trekkers, skiers, and nature lovers seeking an escape from the plains.',
      region: 'India',
      country: 'India',
      image: '/images/manali-main.jpg',
      gallery: ['/images/manali-1.jpg', '/images/manali-2.jpg', '/images/manali-3.jpg', '/images/manali-4.jpg'],
      attractions: ['Rohtang Pass', 'Solang Valley', 'Hadimba Temple', 'Old Manali', 'Jogini Waterfall', 'Atal Tunnel'],
      weather: { summer: '10-25°C', winter: '-5-10°C', bestTime: 'March to June, October to February' },
      rating: 4.4,
      reviewCount: 412,
      startingPrice: 18000,
    },
    {
      name: 'Jaipur',
      slug: 'jaipur',
      description:
        'The Pink City of India, Jaipur is a vibrant kaleidoscope of royal heritage, stunning forts, colorful bazaars, and delectable Rajasthani cuisine. As the capital of Rajasthan and part of the famous Golden Triangle, Jaipur offers a majestic glimpse into India\'s royal past with its grand palaces, intricately carved temples, and warm hospitality.',
      region: 'India',
      country: 'India',
      image: '/images/jaipur-main.jpg',
      gallery: ['/images/jaipur-1.jpg', '/images/jaipur-2.jpg', '/images/jaipur-3.jpg', '/images/jaipur-4.jpg'],
      attractions: ['Amber Fort', 'Hawa Mahal', 'City Palace', 'Jantar Mantar', 'Nahargarh Fort', 'Jal Mahal'],
      weather: { summer: '30-45°C', winter: '8-22°C', bestTime: 'October to March' },
      rating: 4.5,
      reviewCount: 356,
      startingPrice: 12000,
    },
    {
      name: 'Kerala',
      slug: 'kerala',
      description:
        'Known as God\'s Own Country, Kerala is a lush tropical paradise in southern India famous for its palm-lined backwaters, pristine beaches, spice plantations, and Ayurvedic wellness traditions. Cruise through serene houseboats in Alleppey, explore the misty hills of Munnar, or relax on the golden sands of Varkala — Kerala offers an unforgettable journey through nature and culture.',
      region: 'India',
      country: 'India',
      image: '/images/kerala-main.jpg',
      gallery: ['/images/kerala-1.jpg', '/images/kerala-2.jpg', '/images/kerala-3.jpg', '/images/kerala-4.jpg'],
      attractions: ['Alleppey Backwaters', 'Munnar Tea Gardens', 'Fort Kochi', 'Periyar Wildlife Sanctuary', 'Varkala Beach', 'Wayanad'],
      weather: { summer: '28-36°C', winter: '20-32°C', bestTime: 'September to March' },
      rating: 4.7,
      reviewCount: 489,
      startingPrice: 20000,
    },
  ];

  const destinations = [];
  for (const data of destinationsData) {
    const dest = await prisma.destination.upsert({
      where: { slug: data.slug },
      update: {},
      create: data,
    });
    destinations.push(dest);
  }

  console.log('✅ Destinations created');

  // ── Packages & Components ────────────────────────────────────────────────
  const packageTemplates = {
    santorini: [
      {
        title: 'Santorini Budget Explorer',
        slug: 'santorini-budget',
        description: 'Explore Santorini on a budget with comfortable stays and essential tours.',
        duration: 5,
        inclusions: ['3-star hotel', 'Airport transfers', 'Walking tour of Oia', 'Breakfast daily'],
        exclusions: ['International flights', 'Lunch & dinner', 'Personal expenses'],
        basePrice: 120000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: '3-Star Hotel in Fira', description: 'Comfortable hotel with caldera views', price: 45000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Airport Transfers', description: 'Round-trip airport pickup and drop', price: 8000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Oia Walking Tour', description: 'Guided walking tour of Oia village', price: 5000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Santorini Premium Escape',
        slug: 'santorini-premium',
        description: 'Luxury Santorini experience with cave hotels, private tours, and wine tasting.',
        duration: 7,
        inclusions: ['5-star cave hotel', 'Private transfers', 'Wine tasting tour', 'Sunset cruise', 'All meals', 'Spa treatment'],
        exclusions: ['International flights', 'Personal shopping'],
        basePrice: 200000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Luxury Cave Hotel', description: 'Premium cave hotel with private pool and caldera view', price: 120000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private Chauffeur', description: 'Private car with driver for entire stay', price: 25000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Sunset Catamaran Cruise', description: 'Private sunset cruise with dinner', price: 15000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    bali: [
      {
        title: 'Bali Budget Backpacker',
        slug: 'bali-budget',
        description: 'Affordable Bali trip covering major attractions with hostel stays.',
        duration: 6,
        inclusions: ['Hostel/guesthouse stay', 'Scooter rental', 'Temple entry tickets', 'Breakfast'],
        exclusions: ['Flights', 'Lunch & dinner', 'Travel insurance'],
        basePrice: 45000,
        discountPercent: 15,
        components: [
          { category: 'ACCOMMODATION', name: 'Guesthouse in Ubud', description: 'Cozy guesthouse near Ubud center', price: 15000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Scooter Rental', description: '6-day scooter rental', price: 3000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Temple Tour', description: 'Visit Uluwatu, Tanah Lot, and Tirta Empul', price: 5000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Bali Standard Getaway',
        slug: 'bali-standard',
        description: 'Well-rounded Bali trip with comfortable stays, guided tours, and adventure activities.',
        duration: 7,
        inclusions: ['4-star resort', 'Guided tours', 'Mt Batur sunrise trek', 'Water rafting', 'Breakfast & dinner'],
        exclusions: ['Flights', 'Personal expenses', 'Tips'],
        basePrice: 75000,
        discountPercent: 5,
        components: [
          { category: 'ACCOMMODATION', name: '4-Star Resort in Seminyak', description: 'Beachside resort with pool', price: 35000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private Driver', description: 'Private car with driver for all transfers', price: 12000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Mt Batur Sunrise Trek', description: 'Early morning guided volcano trek', price: 4000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Bali Luxury Villa Experience',
        slug: 'bali-luxury',
        description: 'Ultimate Bali luxury with private villa, spa retreats, and exclusive experiences.',
        duration: 8,
        inclusions: ['Private villa with pool', 'Butler service', 'Spa package', 'Fine dining', 'Helicopter tour', 'All meals'],
        exclusions: ['Flights', 'Personal shopping'],
        basePrice: 150000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Private Pool Villa', description: 'Luxurious private villa in Ubud with infinity pool', price: 80000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Luxury SUV & Driver', description: 'Premium vehicle with English-speaking driver', price: 20000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Helicopter Island Tour', description: '1-hour helicopter tour over Bali', price: 25000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    tokyo: [
      {
        title: 'Tokyo Budget Discovery',
        slug: 'tokyo-budget',
        description: 'Explore Tokyo on a budget using the efficient rail system and capsule hotels.',
        duration: 5,
        inclusions: ['Capsule hotel', '5-day rail pass', 'City walking tours', 'Breakfast'],
        exclusions: ['Flights', 'Meals (except breakfast)', 'Entry tickets'],
        basePrice: 85000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: 'Capsule Hotel Shinjuku', description: 'Modern capsule hotel near Shinjuku station', price: 25000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'JR Rail Pass (5 days)', description: 'Unlimited travel on JR lines in Tokyo', price: 12000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Guided City Walk', description: 'Asakusa, Akihabara, and Shibuya walking tour', price: 6000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Tokyo Premium Cultural Tour',
        slug: 'tokyo-premium',
        description: 'Deep dive into Japanese culture with traditional ryokan stays and exclusive experiences.',
        duration: 8,
        inclusions: ['Ryokan & luxury hotel mix', 'Private guide', 'Tea ceremony', 'Sumo tournament tickets', 'Michelin dinner', 'All transfers'],
        exclusions: ['Flights', 'Personal shopping'],
        basePrice: 180000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Traditional Ryokan & 5-Star Hotel', description: 'Mix of traditional inn and modern luxury', price: 95000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private Transfers', description: 'All transfers via private vehicle', price: 30000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Cultural Immersion Package', description: 'Tea ceremony, calligraphy class, temple visit', price: 20000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    dubai: [
      {
        title: 'Dubai Budget Explorer',
        slug: 'dubai-budget',
        description: 'See the best of Dubai without breaking the bank.',
        duration: 5,
        inclusions: ['3-star hotel', 'Metro pass', 'Desert safari', 'Dhow cruise dinner', 'Breakfast'],
        exclusions: ['Flights', 'Burj Khalifa tickets', 'Personal expenses'],
        basePrice: 65000,
        discountPercent: 12,
        components: [
          { category: 'ACCOMMODATION', name: '3-Star Hotel Deira', description: 'Comfortable hotel near Gold Souk', price: 20000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Metro Nol Pass', description: '5-day unlimited metro pass', price: 3000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Desert Safari', description: 'Evening desert safari with BBQ dinner', price: 5000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Dubai Luxury Gold',
        slug: 'dubai-luxury',
        description: 'The ultimate Dubai luxury experience with 5-star stays and VIP access.',
        duration: 7,
        inclusions: ['5-star hotel on Palm', 'Private yacht tour', 'Helicopter ride', 'VIP Burj Khalifa', 'Desert glamping', 'All meals'],
        exclusions: ['Flights', 'Personal shopping'],
        basePrice: 195000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Atlantis The Palm', description: 'Iconic 5-star resort on Palm Jumeirah', price: 100000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private Chauffeur & Yacht', description: 'Luxury transfers including yacht tour', price: 35000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'VIP Experiences', description: 'At The Top Burj Khalifa VIP + helicopter ride', price: 25000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    goa: [
      {
        title: 'Goa Beach Budget',
        slug: 'goa-budget',
        description: 'Sun, sand, and fun in Goa on a budget.',
        duration: 4,
        inclusions: ['Beach hut stay', 'Scooter rental', 'North Goa tour', 'Breakfast'],
        exclusions: ['Flights/train', 'Meals', 'Water sports'],
        basePrice: 15000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: 'Beach Hut Calangute', description: 'Cozy beach hut steps from the shore', price: 6000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Scooter Rental', description: '4-day scooter rental', price: 1500, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'North Goa Beach Tour', description: 'Visit Baga, Anjuna, Vagator beaches', price: 1500, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Goa Standard Holiday',
        slug: 'goa-standard',
        description: 'A complete Goa experience covering beaches, heritage, and nightlife.',
        duration: 5,
        inclusions: ['4-star resort', 'Guided tours', 'Dudhsagar trip', 'Water sports', 'Breakfast & dinner'],
        exclusions: ['Flights/train', 'Personal expenses'],
        basePrice: 32000,
        discountPercent: 5,
        components: [
          { category: 'ACCOMMODATION', name: '4-Star Resort Candolim', description: 'Resort with pool near Candolim beach', price: 16000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'AC Car Rental', description: 'Self-drive AC car for 5 days', price: 5000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Dudhsagar Falls Trip', description: 'Full-day trip to Dudhsagar waterfall', price: 3000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Goa Premium Retreat',
        slug: 'goa-premium',
        description: 'Luxury beachside retreat with spa, fine dining, and private experiences.',
        duration: 6,
        inclusions: ['5-star beach resort', 'Spa package', 'Private yacht', 'Casino night', 'All meals', 'Airport transfers'],
        exclusions: ['Flights', 'Personal shopping'],
        basePrice: 75000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Luxury Beach Resort', description: 'Premium 5-star resort in South Goa', price: 40000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private Transfers', description: 'AC luxury car with driver', price: 8000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Private Yacht Cruise', description: 'Sunset yacht cruise along Goa coast', price: 12000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    manali: [
      {
        title: 'Manali Adventure Budget',
        slug: 'manali-budget',
        description: 'Adventure-packed Manali trip on a budget.',
        duration: 5,
        inclusions: ['Guesthouse stay', 'Volvo bus tickets', 'Solang Valley activities', 'Breakfast'],
        exclusions: ['Meals', 'Personal gear', 'Travel insurance'],
        basePrice: 18000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: 'Himalayan Guesthouse', description: 'Cozy guesthouse in Old Manali', price: 7500, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Volvo Bus Delhi-Manali', description: 'Round-trip Volvo bus tickets', price: 3500, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Solang Valley Adventure', description: 'Paragliding, zorbing, and snow activities', price: 3000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Manali Premium Himalayan Retreat',
        slug: 'manali-premium',
        description: 'Luxury Himalayan experience with premium stays and private adventures.',
        duration: 6,
        inclusions: ['5-star resort', 'Private Rohtang trip', 'River rafting', 'Spa session', 'All meals', 'Private transfers'],
        exclusions: ['Flights to Kullu', 'Personal gear'],
        basePrice: 55000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: '5-Star Mountain Resort', description: 'Premium resort with valley views and spa', price: 30000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private SUV', description: 'Innova Crysta with driver for all transfers', price: 10000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Rohtang Pass Private Tour', description: 'Private full-day Rohtang Pass excursion', price: 5000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    jaipur: [
      {
        title: 'Jaipur Heritage Budget',
        slug: 'jaipur-budget',
        description: 'Explore the Pink City\'s royal heritage on a budget.',
        duration: 3,
        inclusions: ['Heritage guesthouse', 'Auto-rickshaw tours', 'Monument passes', 'Breakfast'],
        exclusions: ['Train/flights', 'Meals', 'Shopping'],
        basePrice: 12000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: 'Heritage Guesthouse', description: 'Traditional haveli-style guesthouse', price: 4500, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Auto-Rickshaw Day Pass', description: 'Auto for full-day sightseeing', price: 1200, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Fort & Palace Tour', description: 'Amber Fort, Hawa Mahal, City Palace guided tour', price: 2000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Jaipur Royal Experience',
        slug: 'jaipur-royal',
        description: 'Live like royalty in Jaipur with palace stays and exclusive experiences.',
        duration: 4,
        inclusions: ['Heritage palace hotel', 'Private guide', 'Elephant ride', 'Royal dinner', 'Hot air balloon', 'All meals'],
        exclusions: ['Travel to Jaipur', 'Personal shopping'],
        basePrice: 48000,
        discountPercent: 5,
        components: [
          { category: 'ACCOMMODATION', name: 'Palace Heritage Hotel', description: 'Converted royal palace with modern amenities', price: 24000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Vintage Car Tours', description: 'Classic car for sightseeing', price: 6000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Hot Air Balloon Ride', description: 'Sunrise balloon ride over Jaipur', price: 8000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
    kerala: [
      {
        title: 'Kerala Backwater Budget',
        slug: 'kerala-budget',
        description: 'Experience Kerala\'s backwaters and beaches affordably.',
        duration: 5,
        inclusions: ['Homestay', 'Houseboat day cruise', 'Munnar tour', 'Breakfast'],
        exclusions: ['Flights/train', 'Lunch & dinner', 'Ayurvedic treatments'],
        basePrice: 20000,
        discountPercent: 10,
        components: [
          { category: 'ACCOMMODATION', name: 'Kerala Homestay', description: 'Traditional homestay in Alleppey', price: 8000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Shared Transfers', description: 'Shared cab/bus for inter-city travel', price: 3000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Backwater Day Cruise', description: 'Full-day houseboat cruise through backwaters', price: 3500, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Kerala Standard Discovery',
        slug: 'kerala-standard',
        description: 'Complete Kerala tour covering hills, backwaters, and beaches.',
        duration: 7,
        inclusions: ['4-star hotels', 'Private houseboat overnight', 'Periyar safari', 'Kathakali show', 'Breakfast & dinner'],
        exclusions: ['Flights', 'Personal expenses'],
        basePrice: 45000,
        discountPercent: 5,
        components: [
          { category: 'ACCOMMODATION', name: '4-Star Hotels + Houseboat', description: 'Mix of hotels and overnight houseboat', price: 22000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Private AC Car', description: 'AC Innova with driver for entire trip', price: 10000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Periyar Wildlife Safari', description: 'Boat safari in Periyar Tiger Reserve', price: 4000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
      {
        title: 'Kerala Luxury Ayurveda Retreat',
        slug: 'kerala-luxury',
        description: 'Ultimate Kerala luxury with Ayurvedic spa retreat and premium experiences.',
        duration: 8,
        inclusions: ['5-star Ayurvedic resort', 'Premium houseboat', 'Full Ayurveda package', 'Cooking class', 'All meals', 'Private transfers'],
        exclusions: ['Flights', 'Personal shopping'],
        basePrice: 95000,
        discountPercent: 0,
        components: [
          { category: 'ACCOMMODATION', name: 'Ayurvedic Luxury Resort', description: 'Premium Ayurvedic resort in Kumarakom', price: 55000, isDefault: true, options: [], sortOrder: 1 },
          { category: 'TRANSPORT', name: 'Luxury Transfers', description: 'Premium SUV with driver for all transfers', price: 15000, isDefault: true, options: [], sortOrder: 2 },
          { category: 'ACTIVITY', name: 'Full Ayurveda Package', description: '5-day Ayurvedic treatment and wellness program', price: 20000, isDefault: true, options: [], sortOrder: 3 },
        ],
      },
    ],
  };

  const allPackages = [];
  for (const dest of destinations) {
    const templates = packageTemplates[dest.slug] || [];
    for (const tmpl of templates) {
      const { components, ...pkgData } = tmpl;
      const pkg = await prisma.package.upsert({
        where: { slug: pkgData.slug },
        update: {},
        create: {
          ...pkgData,
          destinationId: dest.id,
          isActive: true,
        },
      });
      allPackages.push(pkg);

      // Create components
      const existingComponents = await prisma.packageComponent.findMany({
        where: { packageId: pkg.id },
      });
      if (existingComponents.length === 0) {
        for (const comp of components) {
          await prisma.packageComponent.create({
            data: { ...comp, packageId: pkg.id },
          });
        }
      }
    }
  }

  console.log('✅ Packages & components created');

  // ── Sample Booking (for demo user) ───────────────────────────────────────
  const goaDest = destinations.find((d) => d.slug === 'goa');
  const goaStdPkg = allPackages.find((p) => p.slug === 'goa-standard');

  const existingBooking = await prisma.booking.findUnique({
    where: { bookingRef: 'TM-2024-000001' },
  });

  let booking;
  if (!existingBooking) {
    booking = await prisma.booking.create({
      data: {
        bookingRef: 'TM-2024-000001',
        userId: demoUser.id,
        packageId: goaStdPkg ? goaStdPkg.id : null,
        destinationId: goaDest.id,
        travelType: 'COUPLE',
        status: 'COMPLETED',
        travelDate: new Date('2024-12-15'),
        returnDate: new Date('2024-12-20'),
        travelerCount: 2,
        roomType: 'Deluxe Double',
        totalPrice: 64000,
        lockedPrice: 64000,
      },
    });

    // Add travelers
    await prisma.bookingTraveler.createMany({
      data: [
        { bookingId: booking.id, name: 'Demo Traveler', age: 28, gender: 'Male', idType: 'Aadhaar', idNumber: 'XXXX-XXXX-1234' },
        { bookingId: booking.id, name: 'Jane Doe', age: 26, gender: 'Female', idType: 'Aadhaar', idNumber: 'XXXX-XXXX-5678' },
      ],
    });

    // Add status history
    await prisma.bookingStatusHistory.createMany({
      data: [
        { bookingId: booking.id, fromStatus: null, toStatus: 'DRAFT', changedBy: demoUser.id },
        { bookingId: booking.id, fromStatus: 'DRAFT', toStatus: 'PENDING_PAYMENT', changedBy: demoUser.id },
        { bookingId: booking.id, fromStatus: 'PENDING_PAYMENT', toStatus: 'CONFIRMED', changedBy: demoUser.id },
        { bookingId: booking.id, fromStatus: 'CONFIRMED', toStatus: 'COMPLETED', changedBy: admin.id },
      ],
    });

    // Add payment
    await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: 64000,
        method: 'UPI',
        status: 'SUCCESS',
        transactionId: 'TXN-UPI-2024-000001',
        idempotencyKey: 'IDEM-2024-000001',
        gatewayResponse: { upiId: 'demo@upi', status: 'success' },
      },
    });
  } else {
    booking = existingBooking;
  }

  console.log('✅ Sample booking created');

  // ── Reviews ──────────────────────────────────────────────────────────────
  const existingReview = await prisma.review.findUnique({
    where: { bookingId: booking.id },
  });
  if (!existingReview) {
    await prisma.review.create({
      data: {
        userId: demoUser.id,
        bookingId: booking.id,
        destinationId: goaDest.id,
        packageId: goaStdPkg ? goaStdPkg.id : null,
        rating: 5,
        comment: 'Amazing experience in Goa! The beaches were pristine, the food was incredible, and the hotel was top-notch. Highly recommend the Goa Standard Holiday package for couples. Will definitely book again!',
      },
    });

    // Update destination ratings
    await prisma.destination.update({
      where: { id: goaDest.id },
      data: { rating: 4.6, reviewCount: 568 },
    });
  }

  console.log('✅ Reviews created');

  // ── Notifications ────────────────────────────────────────────────────────
  const existingNotifs = await prisma.notification.count({
    where: { userId: demoUser.id },
  });
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: demoUser.id,
          type: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed!',
          message: 'Your Goa trip (TM-2024-000001) has been confirmed. Get ready for an amazing vacation!',
          isRead: true,
          referenceId: booking.id.toString(),
        },
        {
          userId: demoUser.id,
          type: 'TRIP_COMPLETED',
          title: 'Trip Completed',
          message: 'Hope you had a wonderful time in Goa! Please leave a review to help other travelers.',
          isRead: true,
          referenceId: booking.id.toString(),
        },
        {
          userId: demoUser.id,
          type: 'PROMOTION',
          title: '🎉 New Year Special!',
          message: 'Get 15% off on all Bali packages. Book before Jan 15 to avail this offer!',
          isRead: false,
        },
        {
          userId: demoUser.id,
          type: 'RECOMMENDATION',
          title: 'Recommended for You',
          message: 'Based on your Goa trip, we think you\'ll love Kerala Backwaters! Starting at ₹20,000.',
          isRead: false,
        },
      ],
    });
  }

  console.log('✅ Notifications created');

  // ── Audit Logs ───────────────────────────────────────────────────────────
  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: [
        { userId: admin.id, action: 'SEED_DATABASE', entity: 'System', details: { message: 'Database seeded successfully' } },
        { userId: demoUser.id, action: 'CREATE_BOOKING', entity: 'Booking', entityId: booking.id.toString(), details: { destination: 'Goa', price: 64000 } },
      ],
    });
  }

  console.log('✅ Audit logs created');

  // ── Tour Guide Assignment & Local Updates ────────────────────────────────
  await prisma.booking.update({
    where: { id: booking.id },
    data: { assignedGuideId: guide.id },
  });

  const existingGuideUpdates = await prisma.tourGuideUpdate.count();
  if (existingGuideUpdates === 0) {
    const manaliDest = await prisma.destination.findUnique({ where: { slug: 'manali' } });
    const santoriniDest = await prisma.destination.findUnique({ where: { slug: 'santorini' } });
    const updates = [
      {
        guideId: guide.id,
        destinationId: goaDest.id,
        title: 'Calangute & Baga Water Sports Advisory',
        updateType: 'WEATHER_ALERT',
        message: 'Calm sea conditions reported today. Parasailing and jet-ski slots are open from 9:30 AM to 4:30 PM.',
      },
      {
        guideId: guide.id,
        destinationId: goaDest.id,
        title: 'Fontainhas Heritage Walk Evening Slot',
        updateType: 'LOCAL_EVENT',
        message: 'Evening guided heritage walk in Panjim starts at 5:00 PM near Maruti Temple.',
      },
    ];
    if (manaliDest) {
      updates.push({
        guideId: guide.id,
        destinationId: manaliDest.id,
        title: 'Rohtang Pass Permit & Snow Update',
        updateType: 'CLOSED_ATTRACTION',
        message: 'Rohtang Pass closed every Tuesday for maintenance; Solang Valley cable car remains fully operational.',
      });
    }
    if (santoriniDest) {
      updates.push({
        guideId: guide.id,
        destinationId: santoriniDest.id,
        title: 'Oia Sunset Caldera Catamaran Timing',
        updateType: 'ADVISORY',
        message: 'Arrive 30 minutes early at Amoudi Bay pier for sunset catamaran boarding.',
      });
    }
    await prisma.tourGuideUpdate.createMany({ data: updates });
  }

  console.log('✅ Tour Guide assignments & updates created');
  console.log('🎉 Database seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
