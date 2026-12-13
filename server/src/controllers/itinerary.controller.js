const prisma = require('../utils/prisma');
const { callGeminiItinerary, generateRuleBasedItinerary } = require('../utils/aiItinerary');
const { generateItineraryPDF } = require('../utils/pdfGenerator');

/**
 * Calculate Budget Estimate with Group Split calculation
 * Requirement:
 * - Budget validation (positive number)
 * - Group size required for Group (>= 2)
 * - Itemized estimate: accommodation, transport, activities, food/other
 * - Over/under-budget indicator
 * - Group per-person split: shared costs divided equally + individual costs
 * - All pre-booking costs labeled "estimate"
 */
const calculateBudget = async (req, res, next) => {
  try {
    const { destinationId, travelType = 'SOLO', budget, durationDays = 3, groupSize = 1, hotelTier = 'STANDARD' } = req.body;

    const numBudget = Number(budget);
    if (isNaN(numBudget) || numBudget <= 0) {
      return res.status(400).json({ error: 'Budget must be a positive number' });
    }

    const days = Math.max(1, Number(durationDays) || 3);
    const type = ['SOLO', 'COUPLE', 'GROUP'].includes(travelType) ? travelType : 'SOLO';

    let size = 1;
    if (type === 'GROUP') {
      size = Number(groupSize);
      if (!size || size < 2) {
        return res.status(400).json({ error: 'Group size must be at least 2 for group trips' });
      }
    } else if (type === 'COUPLE') {
      size = 2;
    }

    // Fetch destination starting price or benchmark
    let destName = 'Selected Destination';
    let destBaseDaily = 3000;
    if (destinationId) {
      const dest = await prisma.destination.findUnique({
        where: { id: Number(destinationId) },
      });
      if (dest) {
        destName = dest.name;
        destBaseDaily = Math.round(dest.startingPrice / 5) || 3000;
      }
    }

    // Cost multipliers
    const tierMultipliers = {
      BUDGET: 0.7,
      STANDARD: 1.0,
      LUXURY: 1.8,
    };
    const tierMult = tierMultipliers[hotelTier] || 1.0;

    // Itemized breakdown:
    // Shared costs: Accommodation (rooms = ceil(size / 2)), Shared local cabs/rental
    const roomsCount = Math.ceil(size / 2);
    const roomNightRate = Math.round(destBaseDaily * 1.1 * tierMult);
    const estimatedAccommodationTotal = roomNightRate * roomsCount * days;

    // Shared transport (car/van rental shared across group)
    const dailySharedVehicleRate = size > 4 ? 3500 : 2000;
    const estimatedTransportTotal = dailySharedVehicleRate * days;

    // Total shared costs
    const totalSharedCosts = estimatedAccommodationTotal + estimatedTransportTotal;

    // Individual costs: Activities (tickets/tours per person) + Food/Other per person
    const dailyActivityPerPerson = Math.round(destBaseDaily * 0.45 * tierMult);
    const dailyFoodPerPerson = Math.round(destBaseDaily * 0.35);

    const estimatedActivitiesTotal = dailyActivityPerPerson * size * days;
    const estimatedFoodAndOtherTotal = dailyFoodPerPerson * size * days;

    const totalIndividualCosts = estimatedActivitiesTotal + estimatedFoodAndOtherTotal;

    // Grand estimated cost
    const totalEstimatedCost = totalSharedCosts + totalIndividualCosts;

    // Group per-person split formula:
    // perPersonCost = (sharedCosts / groupSize) + individualCostsPerPerson
    const sharedPerPerson = Math.round(totalSharedCosts / size);
    const individualPerPerson = Math.round(totalIndividualCosts / size);
    const estimatedCostPerPerson = sharedPerPerson + individualPerPerson;

    // Budget comparison
    const budgetDifference = numBudget - totalEstimatedCost;
    const isUnderBudget = budgetDifference >= 0;
    const percentageUsed = Math.min(200, Math.round((totalEstimatedCost / numBudget) * 100));

    let status = 'balanced';
    let suggestion = 'Your budget matches estimated expenses well!';
    if (budgetDifference < -0.15 * numBudget) {
      status = 'over_budget';
      suggestion = `Estimated expenses exceed your budget by ₹${Math.abs(budgetDifference).toLocaleString('en-IN')}. Consider choosing budget accommodations, reducing days to ${Math.max(1, Math.floor(numBudget / (totalEstimatedCost / days)))}, or traveling off-season.`;
    } else if (budgetDifference > 0.25 * numBudget) {
      status = 'under_budget';
      suggestion = `You have ₹${budgetDifference.toLocaleString('en-IN')} remaining in your budget! You can upgrade to luxury stays or add premium adventure activities.`;
    }

    res.json({
      destinationName: destName,
      travelType: type,
      durationDays: days,
      groupSize: size,
      userBudget: numBudget,
      totalEstimatedCost,
      status, // 'balanced', 'over_budget', 'under_budget'
      isUnderBudget,
      budgetDifference,
      percentageUsed,
      suggestion,
      itemizedEstimate: {
        accommodation: {
          title: 'Accommodation (Shared rooms)',
          roomsCount,
          total: estimatedAccommodationTotal,
          perPerson: Math.round(estimatedAccommodationTotal / size),
          isShared: true,
          label: 'estimate',
        },
        transport: {
          title: 'Local Transport & Transfers',
          total: estimatedTransportTotal,
          perPerson: Math.round(estimatedTransportTotal / size),
          isShared: true,
          label: 'estimate',
        },
        activities: {
          title: 'Activities, Tours & Sightseeing',
          total: estimatedActivitiesTotal,
          perPerson: Math.round(estimatedActivitiesTotal / size),
          isShared: false,
          label: 'estimate',
        },
        foodAndOther: {
          title: 'Food, Dining & Miscellaneous',
          total: estimatedFoodAndOtherTotal,
          perPerson: Math.round(estimatedFoodAndOtherTotal / size),
          isShared: false,
          label: 'estimate',
        },
      },
      groupSplit: {
        totalSharedCosts,
        sharedPerPerson,
        totalIndividualCosts,
        individualPerPerson,
        estimatedCostPerPerson,
        formula: '(Shared Accommodation & Transport ÷ Group Size) + Individual Activities & Food',
        label: 'estimate',
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Generate Day-Wise Itinerary using AI (Gemini) with fallback
 */
const generateItinerary = async (req, res, next) => {
  try {
    const { destinationId, travelType = 'SOLO', budget, days = 3, interests = [], groupSize = 1 } = req.body;

    const numBudget = Number(budget);
    if (isNaN(numBudget) || numBudget <= 0) {
      return res.status(400).json({ error: 'Valid positive budget is required' });
    }

    let destination = null;
    if (destinationId) {
      destination = await prisma.destination.findUnique({
        where: { id: Number(destinationId) },
      });
    }

    const destinationName = destination ? destination.name : 'Enchanting Vacation';
    const country = destination ? destination.country : 'Worldwide';
    const attractions = destination && Array.isArray(destination.attractions) ? destination.attractions : [];

    const generated = await callGeminiItinerary({
      destinationName,
      country,
      attractions,
      travelType,
      budget: numBudget,
      days: Number(days) || 3,
      interests,
      groupSize: Number(groupSize) || 1,
    });

    res.json({
      ...generated,
      destinationId: destination ? destination.id : null,
      destinationName,
      travelType,
      groupSize: Number(groupSize) || 1,
      budget: numBudget,
      durationDays: Number(days) || 3,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Save Itinerary to User Profile
 */
const saveItinerary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { title, destinationId, travelType = 'SOLO', budget, groupSize = 1, totalCost, days = [] } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required for saving itinerary' });
    }

    const itinerary = await prisma.itinerary.create({
      data: {
        userId,
        title,
        destinationId: destinationId ? Number(destinationId) : null,
        travelType,
        budget: Number(budget) || 0,
        groupSize: Number(groupSize) || 1,
        totalCost: Number(totalCost) || 0,
        status: 'SAVED',
        days: {
          create: days.map((d, index) => ({
            dayNumber: d.dayNumber || index + 1,
            title: d.title || `Day ${index + 1}`,
            activities: Array.isArray(d.activities) ? d.activities : [],
            stay: d.stay || 'Standard Hotel',
            transport: d.transport || 'Local Transit',
            dayCost: Number(d.dayCost) || 0,
          })),
        },
      },
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
        },
        destination: true,
      },
    });

    res.status(201).json(itinerary);
  } catch (err) {
    next(err);
  }
};

/**
 * Get User Itineraries
 */
const getUserItineraries = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const itineraries = await prisma.itinerary.findMany({
      where: { userId },
      include: {
        destination: true,
        days: {
          orderBy: { dayNumber: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(itineraries);
  } catch (err) {
    next(err);
  }
};

/**
 * Get Itinerary by ID
 */
const getItineraryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const itinerary = await prisma.itinerary.findUnique({
      where: { id: Number(id) },
      include: {
        destination: true,
        days: {
          orderBy: { dayNumber: 'asc' },
        },
      },
    });

    if (!itinerary) {
      return res.status(404).json({ error: 'Itinerary not found' });
    }

    res.json(itinerary);
  } catch (err) {
    next(err);
  }
};

/**
 * Edit Itinerary (reorder days, update activities, recalculate day costs)
 */
const updateItinerary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, days = [], totalCost } = req.body;

    const existing = await prisma.itinerary.findUnique({
      where: { id: Number(id) },
    });

    if (!existing || (existing.userId !== userId && req.user.role !== 'ADMIN')) {
      return res.status(403).json({ error: 'Not authorized to update this itinerary' });
    }

    // Delete existing days and recreate with new order/content
    await prisma.itineraryDay.deleteMany({
      where: { itineraryId: Number(id) },
    });

    const updated = await prisma.itinerary.update({
      where: { id: Number(id) },
      data: {
        title: title || existing.title,
        totalCost: Number(totalCost) || existing.totalCost,
        days: {
          create: days.map((d, index) => ({
            dayNumber: index + 1,
            title: d.title || `Day ${index + 1}`,
            activities: Array.isArray(d.activities) ? d.activities : [],
            stay: d.stay || 'Standard Hotel',
            transport: d.transport || 'Local Transit',
            dayCost: Number(d.dayCost) || 0,
          })),
        },
      },
      include: {
        destination: true,
        days: {
          orderBy: { dayNumber: 'asc' },
        },
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

/**
 * Delete Itinerary
 */
const deleteItinerary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const existing = await prisma.itinerary.findUnique({
      where: { id: Number(id) },
    });

    if (!existing || (existing.userId !== userId && req.user.role !== 'ADMIN')) {
      return res.status(403).json({ error: 'Not authorized to delete this itinerary' });
    }

    await prisma.itinerary.delete({
      where: { id: Number(id) },
    });

    res.json({ message: 'Itinerary deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * Download Itinerary as PDF
 */
const downloadPdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const itinerary = await prisma.itinerary.findUnique({
      where: { id: Number(id) },
      include: {
        destination: true,
        days: {
          orderBy: { dayNumber: 'asc' },
        },
      },
    });

    if (!itinerary) {
      return res.status(404).json({ error: 'Itinerary not found' });
    }

    const pdfBuffer = await generateItineraryPDF({
      title: itinerary.title,
      destination: itinerary.destination?.name,
      travelType: itinerary.travelType,
      groupSize: itinerary.groupSize,
      totalCost: itinerary.totalCost,
      days: itinerary.days,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="tripmate-itinerary-${itinerary.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  calculateBudget,
  generateItinerary,
  saveItinerary,
  getUserItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
  downloadPdf,
};
