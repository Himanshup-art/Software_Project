import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Budget Planning & Group Split API', () => {
  it('should reject non-positive budget', async () => {
    const res = await request(app)
      .post('/api/itineraries/calculate-budget')
      .send({
        budget: -500,
        travelType: 'SOLO',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/positive/i);
  });

  it('should require group size of at least 2 for GROUP travel type', async () => {
    const res = await request(app)
      .post('/api/itineraries/calculate-budget')
      .send({
        budget: 80000,
        travelType: 'GROUP',
        groupSize: 1,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/group size must be at least 2/i);
  });

  it('should calculate itemized estimate and accurate group per-person split', async () => {
    const groupSize = 4;
    const durationDays = 5;
    const budget = 120000;

    const res = await request(app)
      .post('/api/itineraries/calculate-budget')
      .send({
        budget,
        travelType: 'GROUP',
        groupSize,
        durationDays,
        hotelTier: 'STANDARD',
      });

    expect(res.status).toBe(200);
    expect(res.body.travelType).toBe('GROUP');
    expect(res.body.groupSize).toBe(4);

    const split = res.body.groupSplit;
    expect(split).toBeDefined();

    // Verify per-person formula:
    // estimatedCostPerPerson = sharedPerPerson + individualPerPerson
    expect(split.estimatedCostPerPerson).toBe(split.sharedPerPerson + split.individualPerPerson);

    // Verify itemized estimates are present and labeled estimate
    const itemized = res.body.itemizedEstimate;
    expect(itemized.accommodation.label).toBe('estimate');
    expect(itemized.transport.label).toBe('estimate');
    expect(itemized.activities.label).toBe('estimate');
    expect(itemized.foodAndOther.label).toBe('estimate');

    // Total estimated cost equals shared + individual
    expect(res.body.totalEstimatedCost).toBe(split.totalSharedCosts + split.totalIndividualCosts);

    // Status is provided (balanced, over_budget, under_budget)
    expect(['balanced', 'over_budget', 'under_budget']).toContain(res.body.status);
  });
});
