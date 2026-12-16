const https = require('https');
const { GEMINI_API_KEY } = require('../config');

/**
 * Intelligent rule-based fallback generator for itineraries
 */
function generateRuleBasedItinerary({
  destinationName,
  country,
  attractions = [],
  travelType = 'SOLO',
  budget = 50000,
  days = 3,
  interests = [],
  groupSize = 1,
}) {
  const safeDays = Math.max(1, Math.min(14, Number(days) || 3));
  const safeBudget = Number(budget) || 30000;
  const safeGroup = travelType === 'GROUP' ? Math.max(2, Number(groupSize) || 2) : travelType === 'COUPLE' ? 2 : 1;

  // Calculate approximate minimum realistic cost per person per day
  const minCostPerPersonPerDay = 2500;
  const totalMinBudgetNeeded = minCostPerPersonPerDay * safeDays * safeGroup;
  const isBudgetLow = safeBudget < totalMinBudgetNeeded;

  let advice = null;
  if (isBudgetLow) {
    advice = `Your specified budget of ₹${safeBudget.toLocaleString()} is below our estimated benchmark of ₹${totalMinBudgetNeeded.toLocaleString()} for ${safeDays} days for a ${travelType.toLowerCase()} trip (${safeGroup} traveler${safeGroup > 1 ? 's' : ''}). We have prepared an optimized budget itinerary prioritizing free/low-cost scenic spots, budget stays, and public/shared transit. Consider extending your budget or reducing the trip to ${Math.max(1, Math.floor(safeBudget / (minCostPerPersonPerDay * safeGroup)))} days for maximum comfort.`;
  }

  const attractionList = Array.isArray(attractions) && attractions.length > 0
    ? attractions
    : [
        'Historic Old Quarter & Heritage Walking Tour',
        'Iconic Sunset Viewpoint & Scenic Promenade',
        'Local Cultural Museum & Art Pavilion',
        'Traditional Artisan Market & Street Food Exploration',
        'Botanical Gardens & Tranquil Nature Reserve',
        'Waterfront Marina & Harbour Cruise',
        'Panoramic Mountain / Coastal View Deck',
      ];

  const stayTiers = {
    budget: travelType === 'SOLO' ? 'Cozy Hostel / Boutique Pod' : 'Comfortable Guesthouse',
    standard: travelType === 'COUPLE' ? 'Charming 3-Star Boutique Hotel' : 'Premium 3-Star City Hotel',
    premium: 'Luxury Resort & Spa',
  };

  const stayTier = safeBudget / (safeDays * safeGroup) > 6000 ? stayTiers.premium : safeBudget / (safeDays * safeGroup) > 3500 ? stayTiers.standard : stayTiers.budget;

  const transportMode = travelType === 'GROUP'
    ? 'Private SUV / Chauffeur Van'
    : travelType === 'COUPLE'
    ? 'Private Cab & Ride Share'
    : 'Metro, Walking & Scooter Rental';

  const budgetPerDay = Math.floor(safeBudget / safeDays);

  const itineraryDays = [];
  for (let d = 1; d <= safeDays; d++) {
    const morningAttraction = attractionList[(d * 2 - 2) % attractionList.length];
    const afternoonAttraction = attractionList[(d * 2 - 1) % attractionList.length];

    const activities = [
      {
        time: '09:00 AM',
        title: `Explore ${morningAttraction}`,
        description: `Immerse in the morning sights and atmosphere at ${morningAttraction}.`,
        estimatedCost: Math.round(budgetPerDay * 0.15),
      },
      {
        time: '01:00 PM',
        title: 'Authentic Local Culinary Tasting',
        description: `Savor authentic regional dishes curated for ${travelType.toLowerCase()} travelers.`,
        estimatedCost: Math.round(budgetPerDay * 0.15),
      },
      {
        time: '03:30 PM',
        title: `Visit ${afternoonAttraction}`,
        description: `Discover photography spots and cultural highlights at ${afternoonAttraction}.`,
        estimatedCost: Math.round(budgetPerDay * 0.15),
      },
      {
        time: '07:30 PM',
        title: 'Evening Leisure & Sunset Gathering',
        description: `Unwind with relaxed evening strolls and local entertainment in ${destinationName}.`,
        estimatedCost: Math.round(budgetPerDay * 0.1),
      },
    ];

    const stayCost = Math.round(budgetPerDay * 0.3);
    const transportCost = Math.round(budgetPerDay * 0.15);
    const activityTotal = activities.reduce((acc, a) => acc + a.estimatedCost, 0);
    const dayCost = stayCost + transportCost + activityTotal;

    itineraryDays.push({
      dayNumber: d,
      title: `Day ${d}: Highlights of ${destinationName} - ${morningAttraction.split(' ')[0]} to ${afternoonAttraction.split(' ')[0]}`,
      activities,
      stay: stayTier,
      stayCost,
      transport: transportMode,
      transportCost,
      dayCost,
    });
  }

  const calculatedTotal = itineraryDays.reduce((acc, d) => acc + d.dayCost, 0);

  return {
    source: 'rule-based',
    title: `${safeDays}-Day ${travelType} Escape to ${destinationName}`,
    summary: `Curated personalized journey for ${safeGroup} traveler(s) covering key highlights, local gastronomy, and immersive cultural points in ${destinationName}, ${country}.`,
    isBudgetLow,
    advice,
    estimatedTotalCost: calculatedTotal,
    days: itineraryDays,
  };
}

/**
 * Call Gemini API with automatic fallback
 */
async function callGeminiItinerary({
  destinationName,
  country,
  attractions,
  travelType,
  budget,
  days,
  interests = [],
  groupSize = 1,
}) {
  if (!GEMINI_API_KEY) {
    return generateRuleBasedItinerary({
      destinationName,
      country,
      attractions,
      travelType,
      budget,
      days,
      interests,
      groupSize,
    });
  }

  try {
    const prompt = `You are an expert travel planner. Create a detailed ${days}-day day-wise travel itinerary in JSON format for a ${travelType} trip to ${destinationName}, ${country}.
Total Budget: ₹${budget} INR.
Number of travelers: ${groupSize}.
Interests: ${interests.join(', ') || 'Culture, sightseeing, food, relaxation'}.
Known attractions: ${JSON.stringify(attractions || [])}.

Respond ONLY with valid JSON (no markdown formatting, no code blocks, no backticks, just raw json):
{
  "title": "Title of the trip",
  "summary": "Brief summary",
  "isBudgetLow": false,
  "advice": "Advice or suggestion if budget is tight or recommendations",
  "estimatedTotalCost": 50000,
  "days": [
    {
      "dayNumber": 1,
      "title": "Day title",
      "stay": "Hotel or stay description",
      "stayCost": 3000,
      "transport": "Transport description",
      "transportCost": 1500,
      "dayCost": 10000,
      "activities": [
        {
          "time": "09:00 AM",
          "title": "Activity title",
          "description": "Details",
          "estimatedCost": 1000
        }
      ]
    }
  ]
}`;

    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      },
    });

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

    const result = await new Promise((resolve, reject) => {
      const parsedUrl = new URL(apiUrl);
      const req = https.request(
        {
          hostname: parsedUrl.hostname,
          path: parsedUrl.pathname + parsedUrl.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(requestBody),
          },
          timeout: 8000,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(data);
            } else {
              reject(new Error(`Gemini API returned status ${res.statusCode}: ${data}`));
            }
          });
        }
      );

      req.on('error', (err) => reject(err));
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Gemini API call timed out'));
      });

      req.write(requestBody);
      req.end();
    });

    const parsedJson = JSON.parse(result);
    const candidateText = parsedJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error('No candidate text from Gemini');
    }

    // Clean JSON response
    const cleanJson = candidateText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedData = JSON.parse(cleanJson);
    parsedData.source = 'gemini';
    return parsedData;
  } catch (error) {
    console.warn('Gemini API failed or timed out. Falling back to rule-based generator:', error.message);
    return generateRuleBasedItinerary({
      destinationName,
      country,
      attractions,
      travelType,
      budget,
      days,
      interests,
      groupSize,
    });
  }
}

module.exports = {
  callGeminiItinerary,
  generateRuleBasedItinerary,
};
