const prisma = require('../utils/prisma');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

// Helper to check user from cookie optionally
const getOptionalUserId = (req) => {
  try {
    const token = req.cookies?.token;
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded.userId;
    }
  } catch (e) {
    // ignore
  }
  return null;
};

// Fallback weather generator
const getMockWeather = (destinationName) => {
  const temps = {
    Santorini: { temp: 24, condition: 'Sunny & Clear', icon: '☀️', humidity: '55%' },
    Bali: { temp: 29, condition: 'Tropical Breeze', icon: '⛅', humidity: '78%' },
    Tokyo: { temp: 18, condition: 'Mild & Pleasant', icon: '🌸', humidity: '60%' },
    Dubai: { temp: 33, condition: 'Warm & Sunny', icon: '☀️', humidity: '45%' },
    Goa: { temp: 28, condition: 'Coastal Warmth', icon: '🏖️', humidity: '72%' },
    Manali: { temp: 12, condition: 'Crisp Mountain Air', icon: '🏔️', humidity: '50%' },
    Jaipur: { temp: 27, condition: 'Clear Skies', icon: '🌤️', humidity: '40%' },
    Kerala: { temp: 28, condition: 'Lush Monsoon Greens', icon: '🌧️', humidity: '82%' },
  };
  return temps[destinationName] || { temp: 25, condition: 'Pleasant & Sunny', icon: '☀️', humidity: '60%' };
};

const getDestinations = async (req, res, next) => {
  try {
    const { search, region, minPrice, maxPrice, minRating, page = 1, limit = 12 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      isActive: true,
    };

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q } },
        { region: { contains: q } },
        { country: { contains: q } },
        { description: { contains: q } },
      ];
    }

    if (region && region !== 'all') {
      where.region = region;
    }

    if (minPrice) {
      where.startingPrice = { ...(where.startingPrice || {}), gte: Number(minPrice) };
    }

    if (maxPrice) {
      where.startingPrice = { ...(where.startingPrice || {}), lte: Number(maxPrice) };
    }

    if (minRating) {
      where.rating = { gte: Number(minRating) };
    }

    const [destinations, total] = await Promise.all([
      prisma.destination.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: [{ rating: 'desc' }, { startingPrice: 'asc' }],
      }),
      prisma.destination.count({ where }),
    ]);

    // Check saved status for current user if logged in
    const userId = getOptionalUserId(req);
    let savedDestinationIds = new Set();
    if (userId) {
      const savedItems = await prisma.savedItem.findMany({
        where: { userId, type: 'DESTINATION' },
        select: { destinationId: true },
      });
      savedDestinationIds = new Set(savedItems.map((s) => s.destinationId));
    }

    const enriched = destinations.map((d) => ({
      ...d,
      isSaved: savedDestinationIds.has(d.id),
      weather: d.weather || getMockWeather(d.name),
    }));

    res.json({
      destinations: enriched,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getDestinationBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const destination = await prisma.destination.findUnique({
      where: { slug },
      include: {
        packages: {
          where: { isActive: true },
          include: {
            components: {
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
        reviews: {
          where: { isHidden: false },
          include: {
            user: {
              select: { id: true, name: true, avatar: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!destination || !destination.isActive) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    const userId = getOptionalUserId(req);
    let isSaved = false;
    if (userId) {
      const saved = await prisma.savedItem.findFirst({
        where: { userId, destinationId: destination.id, type: 'DESTINATION' },
      });
      isSaved = !!saved;
    }

    res.json({
      ...destination,
      isSaved,
      weather: destination.weather || getMockWeather(destination.name),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDestinations,
  getDestinationBySlug,
};
