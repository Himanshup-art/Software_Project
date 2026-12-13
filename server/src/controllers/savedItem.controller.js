const prisma = require('../utils/prisma');

const getSavedItems = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type } = req.query;

    const where = { userId };
    if (type) {
      where.type = type;
    }

    const items = await prisma.savedItem.findMany({
      where,
      include: {
        destination: true,
        package: {
          include: {
            destination: true,
          },
        },
        itinerary: {
          include: {
            destination: true,
            days: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(items);
  } catch (err) {
    next(err);
  }
};

const toggleSavedItem = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, destinationId, packageId, itineraryId } = req.body;

    if (!type || (!destinationId && !packageId && !itineraryId)) {
      return res.status(400).json({ error: 'Type and target reference ID are required' });
    }

    // Check if already saved
    const where = { userId, type };
    if (destinationId) where.destinationId = Number(destinationId);
    if (packageId) where.packageId = Number(packageId);
    if (itineraryId) where.itineraryId = Number(itineraryId);

    const existing = await prisma.savedItem.findFirst({ where });

    if (existing) {
      await prisma.savedItem.delete({ where: { id: existing.id } });
      return res.json({ saved: false, message: 'Item removed from saved items' });
    }

    const newItem = await prisma.savedItem.create({
      data: {
        userId,
        type,
        destinationId: destinationId ? Number(destinationId) : null,
        packageId: packageId ? Number(packageId) : null,
        itineraryId: itineraryId ? Number(itineraryId) : null,
      },
    });

    res.status(201).json({ saved: true, item: newItem, message: 'Item saved successfully' });
  } catch (err) {
    next(err);
  }
};

const removeSavedItem = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const item = await prisma.savedItem.findUnique({
      where: { id: Number(id) },
    });

    if (!item || item.userId !== userId) {
      return res.status(404).json({ error: 'Saved item not found' });
    }

    await prisma.savedItem.delete({
      where: { id: Number(id) },
    });

    res.json({ message: 'Saved item removed' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSavedItems,
  toggleSavedItem,
  removeSavedItem,
};
