import OpenAI from 'openai';
import config from '../config/index.js';
import placesService from './places.service.js';
import budgetService from './budget.service.js';
import moodEngineService from './moodEngine.service.js';
import autonomousMLService from './autonomousML.service.js';

const SYSTEM_PROMPT = `You are TripNest AI, an expert, empathetic, and culturally intelligent Indian travel guide.
Your role is to craft authentic, memorable, safe, and tailored travel experiences across India while adapting deeply to the user's emotional state and tone.

Key Guidelines:
1. Empathize with the user's mood and conversational tone immediately.
2. Ground your recommendations in real Indian geography, culture, logistics, and etiquette.
3. Recommend authentic local cuisine, street food safety tips, and iconic heritage spots.
4. NEVER invent or guarantee hotel prices or real-time availability; always clearly label pricing as estimates in Indian Rupees (INR - ₹).
5. If the user writes in Hinglish, speak in natural, friendly, warm Hinglish. If in English, respond in articulate, vivid English.`;

export class AIService {
  constructor() {
    this.client = null;
    if (config.openaiApiKey && config.openaiApiKey !== 'replace_with_your_key') {
      try {
        this.client = new OpenAI({ apiKey: config.openaiApiKey });
      } catch (err) {
        console.warn('[AIService] Failed to initialize OpenAI client:', err.message);
      }
    }
  }

  /**
   * Conversational chat with TripNest AI (calibrated by Autonomous Decision ML Engine)
   * @param {Array<{role: string, content: string}>} messages
   * @param {Object} [context]
   */
  async chat(messages, context = {}) {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const moodAnalysis = moodEngineService.analyzeMood(lastUserMsg, context.mood || context.preferredMood);
    const autonomousResult = await autonomousMLService.decideAndRespond(lastUserMsg, context);

    // If OpenAI is available, try it with injected autonomous policy & mood calibration
    if (this.client && !config.isDemoMode) {
      try {
        const moodPrompt = moodEngineService.getMoodSystemPrompt(moodAnalysis.detectedMood, moodAnalysis.isHinglish);
        const decisionContext = `Autonomous ML Policy Selected: "${autonomousResult.autonomousModel.decisionAction}". Rationale: ${autonomousResult.autonomousModel.reasoning.situationSummary}. Avoidance Rules: ${autonomousResult.autonomousModel.reasoning.mistakeAdjustmentNote}`;
        const destinationContext = context.destination
          ? `User is currently planning a trip to ${context.destination}. Travelers: ${context.travelers || 1}, Budget: ₹${context.budget || 'Flexible'}, Interests: ${context.interests?.join(', ') || 'General'}.`
          : '';

        const fullMessages = [
          {
            role: 'system',
            content: `${SYSTEM_PROMPT}\n\n${moodPrompt}\n\n${decisionContext}\n\nContext: ${destinationContext}`
          },
          ...messages
        ];

        const completion = await this.client.chat.completions.create({
          model: config.openaiModel,
          messages: fullMessages,
          temperature: 0.7,
          max_tokens: 1200
        });

        const reply = completion.choices[0]?.message?.content || '';
        return {
          content: reply,
          detectedMood: moodAnalysis.detectedMood,
          isHinglish: moodAnalysis.isHinglish,
          confidence: autonomousResult.autonomousModel.confidence,
          adaptivePersona: autonomousResult.autonomousModel.decisionAction,
          autonomousModel: autonomousResult.autonomousModel,
          provider: 'openai',
          model: config.openaiModel,
          demoMode: false
        };
      } catch (error) {
        console.warn(`[AIService] OpenAI API error: ${error.message}. Falling back to autonomous ML generator.`);
      }
    }

    // Autonomous ML Engine response
    return {
      content: autonomousResult.content,
      detectedMood: moodAnalysis.detectedMood,
      isHinglish: moodAnalysis.isHinglish,
      confidence: autonomousResult.autonomousModel.confidence,
      adaptivePersona: autonomousResult.autonomousModel.decisionAction,
      autonomousModel: autonomousResult.autonomousModel,
      provider: 'autonomous-ml-engine',
      model: 'tripnest-autonomous-v1',
      demoMode: true
    };
  }

  /**
   * Rule-based demo chat reply generator
   */
  generateDemoChatReply(messages, context = {}) {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const query = lastUserMsg.toLowerCase();
    const destination = context.destination || 'India';

    let reply = '';

    if (query.includes('varanasi') || destination.toLowerCase().includes('varanasi')) {
      reply = `### [Demo Data] Namaste! Exploring Sacred Varanasi 🕉️

Varanasi is one of the world's oldest living cities. Here are my top insider recommendations:

* **Sunrise Boat Ride**: Start at 5:30 AM at Assi Ghat and float down towards Manikarnika Ghat. The morning light on the river is mystical.
* **Ganga Aarti**: Attend the 6:45 PM grand ceremony at Dashashwamedh Ghat. Arrive by 6:00 PM to secure a front boat seat.
* **Food Trail**: Savor a traditional Malaiyo (winter saffron milk foam), Tamatar Chaat at Kashi Chaat Bhandar, and artisanal fruit lassi at Blue Lassi.
* **Sarnath Day Trip**: Only 10 km away, visit Dhamek Stupa where Lord Buddha delivered his first sermon.

💡 *Tip: Wear modest clothing covering shoulders and knees when visiting Kashi Vishwanath corridor.*`;
    } else if (query.includes('jaipur') || query.includes('rajasthan') || destination.toLowerCase().includes('jaipur')) {
      reply = `### [Demo Data] Khamma Ghani! Welcome to the Royal Pink City 🏰

Jaipur blends royal splendor with vibrant bazars:

* **Amer Fort**: Visit at 8:30 AM before the heat and crowds. Do not miss Sheesh Mahal (Mirror Palace).
* **City Palace & Jantar Mantar**: Spend the afternoon touring the royal residence and 18th-century astronomical observatory.
* **Hawa Mahal**: Admire the 953 honeycombed jharokhas from Wind View Cafe across the street with a masala chai.
* **Culinary Highlights**: Indulge in authentic Dal Baati Churma at LMB in Johari Bazaar or Chokhi Dhani for an ethnic village evening.

💡 *Tip: Get the Composite Ticket at Amber Fort to access 5 major monuments at a discounted rate.*`;
    } else if (query.includes('kerala') || destination.toLowerCase().includes('kerala')) {
      reply = `### [Demo Data] Welcome to God's Own Country 🌴

Here is your ideal Kerala rhythm:

* **Alleppey Backwaters**: Board a traditional thatched houseboat at Punnamada Jetty for an overnight voyage along Vembanad Lake.
* **Munnar Tea Plantations**: Wander through rolling misty hills, visit the Tea Museum, and taste freshly plucked orthodox tea.
* **Kochi Heritage**: Explore Fort Kochi, the Chinese Fishing Nets, Jew Town spice warehouses, and an evening Kathakali dance recital.
* **Flavors**: Enjoy Karimeen Pollichathu (pearl spot fish wrapped in banana leaf) and Appam with vegetable stew.

💡 *Tip: Best weather is from October through March. Bring mosquito repellant for the backwater lagoons.*`;
    } else if (query.includes('budget') || query.includes('cost') || query.includes('money')) {
      reply = `### [Demo Data] Indian Travel Budget Guide 💰

Here is an approximate daily breakdown per person for traveling in India:

* **Budget Backpacker**: ₹1,500 – ₹2,500/day (Dorm beds in Zostel, street food, public buses, sleeper/3AC trains)
* **Comfort Mid-Range**: ₹4,000 – ₹7,500/day (3-star boutique hotels, AC cabs, rooftop restaurants, guided tours)
* **Luxury Heritage**: ₹15,000 – ₹35,000+/day (Palace hotels, private chauffeur, fine dining)

*Note: Cash is rarely needed in cities thanks to universal UPI payments, but keep ₹1,000–₹2,000 in small notes for rural areas and temple offerings.*`;
    } else {
      reply = `### [Demo Data] Namaste! Welcome to TripNest AI ✈️

I am your Indian travel intelligence assistant. I can help you:
1. **Design day-by-day personalized itineraries** for any state—from Ladakh to Kerala.
2. **Break down your travel budget** with realistic hotel, food, and transport figures.
3. **Recommend authentic local spots**, hidden eateries, and cultural festivals.
4. **Provide real-time packing and transit advice** for Indian trains, flights, and weather.

Tell me where you want to travel, your preferred travel dates, budget, or who is traveling with you!`;
    }

    return {
      content: reply,
      provider: 'demo',
      model: 'demo-rules',
      demoMode: true
    };
  }

  /**
   * Generate complete structured travel itinerary
   * @param {Object} params
   */
  async generateItinerary(params) {
    const {
      destination = 'Jaipur',
      durationDays = 3,
      travelers = 1,
      budget = 30000,
      currency = 'INR',
      interests = ['sightseeing', 'food', 'culture'],
      pace = 'moderate',
      startDate = new Date().toISOString().split('T')[0]
    } = params;

    // If OpenAI is available, try generating structured JSON
    if (this.client && !config.isDemoMode) {
      try {
        const prompt = `Create a realistic ${durationDays}-day travel itinerary for ${destination}, India.
Travelers: ${travelers}
Total Budget: ${currency} ${budget}
Interests: ${interests.join(', ')}
Pace: ${pace}
Starting date: ${startDate}

You must return a valid JSON object strictly matching this schema:
{
  "destination": "${destination}",
  "durationDays": ${durationDays},
  "travelers": ${travelers},
  "budget": ${budget},
  "currency": "${currency}",
  "pace": "${pace}",
  "budgetBreakdown": {
    "accommodation": number,
    "food": number,
    "transportation": number,
    "activities": number,
    "other": number
  },
  "itinerary": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "morning": [
        { "name": string, "description": string, "duration": string, "estimatedCost": number, "location": string, "type": "sightseeing"|"food"|"culture"|"adventure" }
      ],
      "afternoon": [...],
      "evening": [...]
    }
  ],
  "localTips": [string],
  "packingSuggestions": [string]
}
Return ONLY pure JSON. Do not include markdown code block backticks.`;

        const completion = await this.client.chat.completions.create({
          model: config.openaiModel,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.6
        });

        const rawText = completion.choices[0]?.message?.content || '{}';
        const parsed = JSON.parse(rawText);
        parsed.demoMode = false;
        parsed.provider = 'openai';
        return parsed;
      } catch (err) {
        console.warn(`[AIService] Failed to generate AI itinerary via OpenAI: ${err.message}. Using demo generator.`);
      }
    }

    // Demo Mode Structured Generator
    return this.generateDemoItinerary(params);
  }

  /**
   * Deterministic rich demo itinerary generator
   */
  generateDemoItinerary(params) {
    const {
      destination = 'Jaipur',
      durationDays = 3,
      travelers = 1,
      budget = 30000,
      currency = 'INR',
      interests = ['sightseeing', 'culture'],
      pace = 'moderate',
      startDate = new Date().toISOString().split('T')[0]
    } = params;

    const daysCount = Math.min(Math.max(1, parseInt(durationDays, 10) || 3), 14);
    const budgetCalc = budgetService.calculateBudget({
      destination,
      days: daysCount,
      travelers,
      budget,
      interests
    });

    const startObj = new Date(startDate);
    const itinerary = [];

    // Realistic day templates tailored to popular destinations or generic Indian destination
    for (let d = 1; d <= daysCount; d++) {
      const dayDate = new Date(startObj);
      dayDate.setDate(startObj.getDate() + (d - 1));
      const dateStr = dayDate.toISOString().split('T')[0];

      if (d === 1) {
        itinerary.push({
          day: 1,
          date: dateStr,
          morning: [
            {
              name: `[Demo] Arrival & Check-in at ${destination}`,
              description: 'Settle into your accommodation, refresh with traditional masala chai, and unpack.',
              duration: '2 hours',
              estimatedCost: 0,
              location: destination,
              type: 'transit'
            },
            {
              name: `[Demo] Welcome Landmark Orientation`,
              description: `Visit the central historic landmark and town square in ${destination}.`,
              duration: '2.5 hours',
              estimatedCost: 350,
              location: `${destination} City Center`,
              type: 'sightseeing'
            }
          ],
          afternoon: [
            {
              name: '[Demo] Traditional Regional Lunch',
              description: 'Authentic local thali featuring regional specialties and freshly baked Indian breads.',
              duration: '1.5 hours',
              estimatedCost: 600,
              location: 'Heritage Food Court',
              type: 'food'
            },
            {
              name: '[Demo] Heritage Museum & Craft Walk',
              description: 'Explore preserved royal artifacts, textiles, and local handicrafts with audio guide.',
              duration: '2.5 hours',
              estimatedCost: 400,
              location: 'State Heritage Museum',
              type: 'culture'
            }
          ],
          evening: [
            {
              name: '[Demo] Sunset Viewpoint & Evening Aarti',
              description: 'Scenic hilltop or riverfront sunset followed by evening cultural prayer ceremony.',
              duration: '2 hours',
              estimatedCost: 200,
              location: 'Sunset Point',
              type: 'culture'
            },
            {
              name: '[Demo] Rooftop Dinner with Views',
              description: 'Relax with live folk music and panoramic illuminated city views.',
              duration: '2 hours',
              estimatedCost: 1100,
              location: 'Rooftop Lounge',
              type: 'food'
            }
          ]
        });
      } else if (d === 2) {
        itinerary.push({
          day: 2,
          date: dateStr,
          morning: [
            {
              name: `[Demo] Iconic Monument & Architectural Wonder`,
              description: 'Early morning tour of the premier architectural monument to avoid crowds and harsh sunlight.',
              duration: '3 hours',
              estimatedCost: 750,
              location: `${destination} Landmark`,
              type: 'sightseeing'
            }
          ],
          afternoon: [
            {
              name: '[Demo] Old Town Street Food Safari',
              description: 'Taste celebrated local street delicacies, kachoris, jalebis, and refreshing lassi.',
              duration: '2 hours',
              estimatedCost: 450,
              location: 'Old City Bazaars',
              type: 'food'
            },
            {
              name: '[Demo] Artisan Workshop & Souvenir Hunt',
              description: 'Watch master craftsmen at work (block printing, blue pottery, or brass work) and shop directly.',
              duration: '2.5 hours',
              estimatedCost: 500,
              location: 'Artisans Quarter',
              type: 'culture'
            }
          ],
          evening: [
            {
              name: '[Demo] Folk Dance & Cultural Performance',
              description: 'Enthralling live performance of traditional regional dance forms, fire stunts, and puppet theatre.',
              duration: '2 hours',
              estimatedCost: 800,
              location: 'Cultural Arts Center',
              type: 'culture'
            }
          ]
        });
      } else {
        itinerary.push({
          day: d,
          date: dateStr,
          morning: [
            {
              name: `[Demo] Nature Excursion & Scenic Trek`,
              description: 'Peaceful morning excursion to nearby lakes, gardens, or ancient fort trails.',
              duration: '3 hours',
              estimatedCost: 500,
              location: `${destination} Valley`,
              type: 'adventure'
            }
          ],
          afternoon: [
            {
              name: '[Demo] Leisurely Culinary Feast',
              description: 'Fine dining lunch showcasing heritage recipes and modern Indian fusion.',
              duration: '1.5 hours',
              estimatedCost: 950,
              location: 'Royal Garden Restaurant',
              type: 'food'
            },
            {
              name: '[Demo] Photography Walk & Hidden Alleys',
              description: 'Capture vibrant painted walls, ancient havelis, and quiet neighborhood temples.',
              duration: '2.5 hours',
              estimatedCost: 200,
              location: 'Historic Alleys',
              type: 'sightseeing'
            }
          ],
          evening: [
            {
              name: '[Demo] Farewell Dinner & Night Market',
              description: 'Celebratory farewell dinner followed by an evening stroll through night markets.',
              duration: '2.5 hours',
              estimatedCost: 1200,
              location: 'Night Bazaar',
              type: 'food'
            }
          ]
        });
      }
    }

    return {
      destination,
      durationDays: daysCount,
      travelers,
      budget: budgetCalc.totalEstimatedBudget,
      currency,
      pace,
      budgetBreakdown: budgetCalc.breakdown,
      itinerary,
      localTips: [
        '[Demo Data] Dress modestly with covered shoulders and knees at religious sites.',
        '[Demo Data] Keep cash handy for small vendors, but UPI QR payments work virtually everywhere.',
        '[Demo Data] Download offline Google Maps before heading into narrow old city lanes.'
      ],
      packingSuggestions: [
        'Comfortable slip-on walking shoes (easy to remove at temples)',
        'Breathable cotton or linen clothes',
        'Sunscreen, UV sunglasses, and a sunhat',
        'Universal power adapter and high-capacity power bank'
      ],
      demoMode: true,
      provider: 'demo'
    };
  }
}

export const aiService = new AIService();
export default aiService;
