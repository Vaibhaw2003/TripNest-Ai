/**
 * Budget Service - Calculates realistic travel budget breakdowns for Indian destinations.
 */

export class BudgetService {
  /**
   * Calculate budget breakdown for a trip
   * @param {Object} params
   * @param {string} params.destination
   * @param {number} params.days
   * @param {number} params.travelers
   * @param {number} [params.budget]
   * @param {string[]} [params.interests]
   */
  calculateBudget({ destination = 'India', days = 3, travelers = 1, budget, interests = [] }) {
    const numDays = Math.max(1, parseInt(days, 10) || 1);
    const numTravelers = Math.max(1, parseInt(travelers, 10) || 1);

    // Determine base per-person per-day cost if budget not specified
    let baseDailyPerPerson = 3500;
    const destLower = destination.toLowerCase();

    if (destLower.includes('mumbai') || destLower.includes('delhi') || destLower.includes('bangalore')) {
      baseDailyPerPerson = 4500; // Metro
    } else if (
      destLower.includes('goa') ||
      destLower.includes('udaipur') ||
      destLower.includes('kerala') ||
      destLower.includes('shimla') ||
      destLower.includes('manali')
    ) {
      baseDailyPerPerson = 4000; // Premium leisure / resort
    } else if (
      destLower.includes('varanasi') ||
      destLower.includes('rishikesh') ||
      destLower.includes('hampi') ||
      destLower.includes('amritsar')
    ) {
      baseDailyPerPerson = 2500; // Heritage / spiritual
    }

    // Adjust if luxury/budget interests exist
    const hasLuxury = interests.some((i) => i.toLowerCase().includes('luxury') || i.toLowerCase().includes('fine dining'));
    const hasBackpacking = interests.some((i) => i.toLowerCase().includes('backpack') || i.toLowerCase().includes('hostel'));

    if (hasLuxury) baseDailyPerPerson *= 1.6;
    if (hasBackpacking) baseDailyPerPerson *= 0.6;

    const totalBudget = budget && budget > 0 ? budget : Math.round(baseDailyPerPerson * numDays * numTravelers);

    // Proportional allocation:
    // Accommodation: 38%
    // Food: 24%
    // Transportation: 16%
    // Activities & Sightseeing: 14%
    // Other & Contingency: 8%
    const accommodation = Math.round(totalBudget * 0.38);
    const food = Math.round(totalBudget * 0.24);
    const transportation = Math.round(totalBudget * 0.16);
    const activities = Math.round(totalBudget * 0.14);
    const other = totalBudget - (accommodation + food + transportation + activities);

    const perPerson = Math.round(totalBudget / numTravelers);
    const perDay = Math.round(totalBudget / numDays);
    const perPersonPerDay = Math.round(totalBudget / (numTravelers * numDays));

    return {
      destination,
      days: numDays,
      travelers: numTravelers,
      totalEstimatedBudget: totalBudget,
      currency: 'INR',
      isEstimate: true,
      disclaimer: '[Estimate Only] All figures are estimated approximations based on standard Indian travel averages. Actual prices may vary depending on season, availability, booking window, and personal preferences.',
      breakdown: {
        accommodation,
        food,
        transportation,
        activities,
        other
      },
      averages: {
        perPerson,
        perDay,
        perPersonPerDay
      },
      tips: [
        'Book trains via IRCTC at least 30-60 days ahead during peak festive seasons (Oct-March).',
        'Use UPI (Google Pay, PhonePe) for seamless payments across street stalls and upscale venues.',
        'Pre-book ASI monument tickets online at monument.asi.nic.in to skip ticket counter queues and receive discounts.',
        'Negotiate auto-rickshaws in advance or insist on the meter / ride-hailing apps like Uber and Ola where available.'
      ]
    };
  }
}

export const budgetService = new BudgetService();
export default budgetService;
