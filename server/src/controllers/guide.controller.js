const prisma = require('../utils/prisma');
const { createAuditLog } = require('../utils/auditLog');

/**
 * Get public local updates from Tour Guides (optionally filtered by destinationId)
 */
const getPublicUpdates = async (req, res, next) => {
  try {
    const { destinationId } = req.query;
    const where = {};
    if (destinationId) {
      where.destinationId = Number(destinationId);
    }

    const updates = await prisma.tourGuideUpdate.findMany({
      where,
      include: {
        guide: { select: { id: true, name: true } },
        destination: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json(updates);
  } catch (err) {
    next(err);
  }
};

/**
 * UC-16 & UC-17: Tour Guide views assigned trips & tourist details
 */
const getAssignedTrips = async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { assignedGuideId: req.user.id };

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        destination: { select: { id: true, name: true, slug: true, country: true } },
        package: { select: { id: true, title: true, duration: true } },
        travelers: true,
      },
      orderBy: { travelDate: 'asc' },
    });

    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

/**
 * UC-18: Tour Guide posts local operational update (weather alert, closed attraction, local event)
 */
const createLocalUpdate = async (req, res, next) => {
  try {
    const { destinationId, title, updateType = 'ADVISORY', message } = req.body;

    if (!destinationId || !title?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'destinationId, title, and message are required' });
    }

    const allowedTypes = ['WEATHER_ALERT', 'CLOSED_ATTRACTION', 'LOCAL_EVENT', 'ADVISORY'];
    const safeType = allowedTypes.includes(updateType) ? updateType : 'ADVISORY';

    const update = await prisma.tourGuideUpdate.create({
      data: {
        guideId: req.user.id,
        destinationId: Number(destinationId),
        title: title.trim(),
        updateType: safeType,
        message: message.trim(),
      },
      include: {
        guide: { select: { id: true, name: true } },
        destination: { select: { id: true, name: true, slug: true } },
      },
    });

    await createAuditLog(req.user.id, 'POST_GUIDE_UPDATE', 'TourGuideUpdate', update.id, {
      destinationId: Number(destinationId),
      updateType: safeType,
      title: update.title,
    }, req.ip);

    res.status(201).json(update);
  } catch (err) {
    next(err);
  }
};

const deleteLocalUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.tourGuideUpdate.findUnique({ where: { id: Number(id) } });
    if (!existing) {
      return res.status(404).json({ error: 'Update not found' });
    }
    if (existing.guideId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to delete this update' });
    }

    await prisma.tourGuideUpdate.delete({ where: { id: Number(id) } });
    res.json({ message: 'Update deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPublicUpdates,
  getAssignedTrips,
  createLocalUpdate,
  deleteLocalUpdate,
};
