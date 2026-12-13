const prisma = require('../utils/prisma');

const getPackages = async (req, res, next) => {
  try {
    const { destinationId, destinationSlug, maxPrice, minDuration, maxDuration, sort, page = 1, limit = 12 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = { isActive: true };

    if (destinationId) {
      where.destinationId = Number(destinationId);
    }

    if (destinationSlug) {
      where.destination = { slug: destinationSlug };
    }

    if (maxPrice) {
      where.basePrice = { lte: Number(maxPrice) };
    }

    if (minDuration || maxDuration) {
      where.duration = {};
      if (minDuration) where.duration.gte = Number(minDuration);
      if (maxDuration) where.duration.lte = Number(maxDuration);
    }

    let orderBy = [{ basePrice: 'asc' }];
    if (sort === 'price_desc') {
      orderBy = [{ basePrice: 'desc' }];
    } else if (sort === 'duration_asc') {
      orderBy = [{ duration: 'asc' }];
    } else if (sort === 'duration_desc') {
      orderBy = [{ duration: 'desc' }];
    } else if (sort === 'rating') {
      orderBy = [{ destination: { rating: 'desc' } }];
    }

    const [packages, total] = await Promise.all([
      prisma.package.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy,
        include: {
          destination: {
            select: { id: true, name: true, slug: true, region: true, image: true, rating: true },
          },
          components: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      }),
      prisma.package.count({ where }),
    ]);

    // Calculate final effective price after discount
    const enriched = packages.map((pkg) => {
      let finalPrice = pkg.basePrice;
      const now = new Date();
      if (pkg.discountPercent > 0 && (!pkg.discountValidUntil || new Date(pkg.discountValidUntil) > now)) {
        finalPrice = Math.round(pkg.basePrice * (1 - pkg.discountPercent / 100));
      }
      return {
        ...pkg,
        finalPrice,
      };
    });

    res.json({
      packages: enriched,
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

const getPackageBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const pkg = await prisma.package.findUnique({
      where: { slug },
      include: {
        destination: true,
        components: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!pkg || !pkg.isActive) {
      return res.status(404).json({ error: 'Package not found' });
    }

    let finalPrice = pkg.basePrice;
    const now = new Date();
    if (pkg.discountPercent > 0 && (!pkg.discountValidUntil || new Date(pkg.discountValidUntil) > now)) {
      finalPrice = Math.round(pkg.basePrice * (1 - pkg.discountPercent / 100));
    }

    res.json({
      ...pkg,
      finalPrice,
    });
  } catch (err) {
    next(err);
  }
};

const comparePackages = async (req, res, next) => {
  try {
    const { packageIds } = req.body;

    if (!Array.isArray(packageIds) || packageIds.length === 0 || packageIds.length > 3) {
      return res.status(400).json({ error: 'Please provide between 1 and 3 package IDs to compare' });
    }

    const packages = await prisma.package.findMany({
      where: {
        id: { in: packageIds.map(Number) },
        isActive: true,
      },
      include: {
        destination: true,
        components: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    const enriched = packages.map((pkg) => {
      let finalPrice = pkg.basePrice;
      const now = new Date();
      if (pkg.discountPercent > 0 && (!pkg.discountValidUntil || new Date(pkg.discountValidUntil) > now)) {
        finalPrice = Math.round(pkg.basePrice * (1 - pkg.discountPercent / 100));
      }
      return {
        ...pkg,
        finalPrice,
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
};

/**
 * Customize package components
 * Input: selectedComponentOptions: { [componentId]: optionId }
 * Returns customized breakdown, new total, and price difference from base
 */
const customizePackage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { selectedOptions = {} } = req.body;

    const pkg = await prisma.package.findUnique({
      where: { id: Number(id) },
      include: {
        destination: true,
        components: true,
      },
    });

    if (!pkg) {
      return res.status(404).json({ error: 'Package not found' });
    }

    let baseFinalPrice = pkg.basePrice;
    const now = new Date();
    if (pkg.discountPercent > 0 && (!pkg.discountValidUntil || new Date(pkg.discountValidUntil) > now)) {
      baseFinalPrice = Math.round(pkg.basePrice * (1 - pkg.discountPercent / 100));
    }

    let customPriceDelta = 0;
    const customizedComponents = [];

    for (const component of pkg.components) {
      const selectedOptionId = selectedOptions[component.id];
      let activeOption = null;
      let optionDelta = 0;

      const options = Array.isArray(component.options) ? component.options : [];

      if (selectedOptionId) {
        activeOption = options.find((opt) => opt.id === selectedOptionId);
        if (activeOption && typeof activeOption.priceDelta === 'number') {
          optionDelta = activeOption.priceDelta;
        }
      } else {
        // default option
        activeOption = options.find((opt) => opt.isDefault) || options[0] || null;
      }

      customPriceDelta += optionDelta;
      customizedComponents.push({
        componentId: component.id,
        category: component.category,
        name: component.name,
        selectedOption: activeOption || { name: component.name, priceDelta: 0 },
        basePrice: component.price,
        effectivePrice: component.price + optionDelta,
      });
    }

    const customizedTotal = Math.max(0, baseFinalPrice + customPriceDelta);

    res.json({
      packageId: pkg.id,
      title: pkg.title,
      destination: pkg.destination,
      originalBasePrice: pkg.basePrice,
      originalFinalPrice: baseFinalPrice,
      customizedTotal,
      priceDifference: customPriceDelta,
      components: customizedComponents,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPackages,
  getPackageBySlug,
  comparePackages,
  customizePackage,
};
