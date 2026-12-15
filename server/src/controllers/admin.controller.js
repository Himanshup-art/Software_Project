const prisma = require('../utils/prisma');
const { createAuditLog } = require('../utils/auditLog');

/**
 * Get Admin Dashboard Stats
 */
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalBookings,
      totalDestinations,
      totalPackages,
      bookingsByStatus,
      recentBookings,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'TRAVELER' } }),
      prisma.booking.count(),
      prisma.destination.count(),
      prisma.package.count(),
      prisma.booking.groupBy({
        by: ['status'],
        _count: { id: true },
        _sum: { lockedPrice: true },
      }),
      prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          destination: { select: { name: true } },
        },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Calculate total revenue from CONFIRMED and COMPLETED bookings
    const confirmedOrCompleted = bookingsByStatus.filter((b) =>
      ['CONFIRMED', 'COMPLETED'].includes(b.status)
    );
    const totalRevenue = confirmedOrCompleted.reduce(
      (sum, b) => sum + (b._sum.lockedPrice || 0),
      0
    );

    res.json({
      totalUsers,
      totalBookings,
      totalRevenue,
      totalDestinations,
      totalPackages,
      bookingsByStatus,
      recentBookings,
      recentAuditLogs,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Destination Management (Admin)
 */
const createDestination = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      name,
      slug,
      description,
      region,
      country,
      image,
      gallery = [],
      attractions = [],
      startingPrice,
      isActive = true,
    } = req.body;

    if (!name || !region || !country || !startingPrice) {
      return res.status(400).json({ error: 'Name, region, country, and startingPrice are required' });
    }

    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const dest = await prisma.destination.create({
      data: {
        name,
        slug: finalSlug,
        description: description || '',
        region,
        country,
        image: image || '/images/default.jpg',
        gallery,
        attractions,
        startingPrice: Number(startingPrice),
        isActive: Boolean(isActive),
      },
    });

    await createAuditLog(userId, 'CREATE_DESTINATION', 'Destination', dest.id, { name }, req.ip);

    res.status(201).json(dest);
  } catch (err) {
    next(err);
  }
};

const updateDestination = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const data = { ...req.body };

    if (data.startingPrice !== undefined) {
      data.startingPrice = Number(data.startingPrice);
    }
    if (data.isActive !== undefined) {
      data.isActive = Boolean(data.isActive);
    }

    const updated = await prisma.destination.update({
      where: { id: Number(id) },
      data,
    });

    await createAuditLog(userId, 'UPDATE_DESTINATION', 'Destination', updated.id, data, req.ip);

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const deleteDestination = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Check if referenced by any bookings
    const bookingsCount = await prisma.booking.count({
      where: { destinationId: Number(id) },
    });

    if (bookingsCount > 0) {
      return res.status(400).json({
        error: `Cannot delete destination: it is referenced by ${bookingsCount} booking(s). You can deactivate it instead.`,
      });
    }

    await prisma.destination.delete({
      where: { id: Number(id) },
    });

    await createAuditLog(userId, 'DELETE_DESTINATION', 'Destination', id, null, req.ip);

    res.json({ message: 'Destination deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * Package Management (Admin)
 */
const createPackage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      destinationId,
      title,
      slug,
      description,
      duration,
      inclusions = [],
      exclusions = [],
      basePrice,
      discountPercent = 0,
      discountValidUntil,
      components = [],
      isActive = true,
    } = req.body;

    if (!destinationId || !title || !duration || !basePrice) {
      return res.status(400).json({ error: 'destinationId, title, duration, and basePrice are required' });
    }

    const finalSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const pkg = await prisma.package.create({
      data: {
        destinationId: Number(destinationId),
        title,
        slug: finalSlug,
        description: description || '',
        duration: Number(duration),
        inclusions,
        exclusions,
        basePrice: Number(basePrice),
        discountPercent: Number(discountPercent),
        discountValidUntil: discountValidUntil ? new Date(discountValidUntil) : null,
        isActive: Boolean(isActive),
        components: {
          create: components.map((c, idx) => ({
            category: c.category || 'ACCOMMODATION',
            name: c.name,
            description: c.description || '',
            price: Number(c.price) || 0,
            isDefault: Boolean(c.isDefault),
            options: Array.isArray(c.options) ? c.options : [],
            sortOrder: idx + 1,
          })),
        },
      },
      include: { components: true },
    });

    await createAuditLog(userId, 'CREATE_PACKAGE', 'Package', pkg.id, { title, basePrice }, req.ip);

    res.status(201).json(pkg);
  } catch (err) {
    next(err);
  }
};

const updatePackage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const {
      title,
      description,
      duration,
      inclusions,
      exclusions,
      basePrice,
      discountPercent,
      discountValidUntil,
      isActive,
      components,
    } = req.body;

    const data = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (duration !== undefined) data.duration = Number(duration);
    if (inclusions !== undefined) data.inclusions = inclusions;
    if (exclusions !== undefined) data.exclusions = exclusions;
    if (basePrice !== undefined) data.basePrice = Number(basePrice);
    if (discountPercent !== undefined) data.discountPercent = Number(discountPercent);
    if (discountValidUntil !== undefined) {
      data.discountValidUntil = discountValidUntil ? new Date(discountValidUntil) : null;
    }
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await prisma.package.update({
      where: { id: Number(id) },
      data,
    });

    // If components array is supplied, update or recreate
    if (Array.isArray(components)) {
      await prisma.packageComponent.deleteMany({
        where: { packageId: Number(id) },
      });
      await prisma.packageComponent.createMany({
        data: components.map((c, idx) => ({
          packageId: Number(id),
          category: c.category || 'ACCOMMODATION',
          name: c.name,
          description: c.description || '',
          price: Number(c.price) || 0,
          isDefault: Boolean(c.isDefault),
          options: Array.isArray(c.options) ? c.options : [],
          sortOrder: idx + 1,
        })),
      });
    }

    await createAuditLog(userId, 'UPDATE_PACKAGE', 'Package', updated.id, data, req.ip);

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const deletePackage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Check if referenced by any bookings
    const bookingsCount = await prisma.booking.count({
      where: { packageId: Number(id) },
    });

    if (bookingsCount > 0) {
      return res.status(400).json({
        error: `Cannot delete package: it is referenced by ${bookingsCount} booking(s). You can deactivate it instead.`,
      });
    }

    await prisma.package.delete({
      where: { id: Number(id) },
    });

    await createAuditLog(userId, 'DELETE_PACKAGE', 'Package', id, null, req.ip);

    res.json({ message: 'Package deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Audit Logs
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const { action, entity, page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {};
    if (action) where.action = action;
    if (entity) where.entity = entity;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.json({
      logs,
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

/**
 * Get All Reviews (Admin, including hidden)
 */
const getAllReviews = async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        destination: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingRef: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(reviews);
  } catch (err) {
    next(err);
  }
};

/**
 * Get Tour Guides & Assign Tour Guide to Booking (Agency Operations)
 */
const getTourGuides = async (req, res, next) => {
  try {
    const guides = await prisma.user.findMany({
      where: { role: 'TOUR_GUIDE' },
      select: { id: true, name: true, email: true, phone: true },
      orderBy: { name: 'asc' },
    });
    res.json(guides);
  } catch (err) {
    next(err);
  }
};

const assignGuideToBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { guideId } = req.body;

    const booking = await prisma.booking.update({
      where: { id: Number(id) },
      data: { assignedGuideId: guideId ? Number(guideId) : null },
      include: {
        assignedGuide: { select: { id: true, name: true, email: true } },
        destination: { select: { name: true } },
      },
    });

    await createAuditLog(req.user.id, 'ASSIGN_TOUR_GUIDE', 'Booking', booking.id, {
      guideId: guideId ? Number(guideId) : null,
      bookingRef: booking.bookingRef,
    }, req.ip);

    res.json(booking);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStats,
  createDestination,
  updateDestination,
  deleteDestination,
  createPackage,
  updatePackage,
  deletePackage,
  getAuditLogs,
  getAllReviews,
  getTourGuides,
  assignGuideToBooking,
};
