import config from '../config/index.js';
import placesService, { DEMO_PLACES } from './places.service.js';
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
  get hasGeminiKey() {
    return Boolean(
      config.geminiApiKey &&
      config.geminiApiKey !== 'replace_with_your_key' &&
      config.geminiApiKey !== 'replace_with_your_gemini_api_key'
    );
  }

  /**
   * Call Google Gemini generateContent REST API using backend GEMINI_API_KEY
   * @param {string} model
   * @param {Object} payload
   */
  async callGemini(model, payload) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      const error = new Error(errMsg);
      error.status = response.status;
      throw error;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    return parts.map((p) => p.text || '').join('').trim();
  }

  /**
   * Format Google Gemini API errors into a clear, user-friendly status reason
   * @param {any} error
   */
  formatGeminiError(error) {
    const status = error?.status;
    const msg = error?.message || 'Gemini request failed';
    if (status === 400 && msg.toLowerCase().includes('api key')) {
      return 'Backend GEMINI_API_KEY is invalid. Please check GEMINI_API_KEY in server/.env.';
    }
    if (status === 401 || status === 403) {
      return 'Backend GEMINI_API_KEY was rejected (401/403). Please verify your Google Gemini API key in server/.env.';
    }
    if (status === 429) {
      return 'Google Gemini API rate limit or quota exceeded (429). Please retry shortly or check your Google AI Studio quota.';
    }
    if (status === 404) {
      return `Requested Gemini model is unavailable (${msg}).`;
    }
    return `Gemini unavailable: ${msg}`;
  }

  /**
   * Conversational chat with TripNest AI powered by backend Google Gemini API (with graceful fallback)
   * @param {Array<{role: string, content: string}>} messages
   * @param {Object} [context]
   * @param {Object} [options]
   */
  async chat(messages, context = {}, options = {}) {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const moodAnalysis = moodEngineService.analyzeMood(lastUserMsg, context.mood || context.preferredMood);
    const autonomousResult = await autonomousMLService.decideAndRespond(lastUserMsg, context);

    const selectedModel = (typeof options.model === 'string' && options.model.trim()) || config.geminiModel || 'gemini-3.5-flash-lite';
    let aiError = null;

    if (this.hasGeminiKey && !config.isDemoMode) {
      try {
        const moodPrompt = moodEngineService.getMoodSystemPrompt(moodAnalysis.detectedMood, moodAnalysis.isHinglish);
        const contextParts = [];
        if (context.destination) contextParts.push(`Destination: ${context.destination}`);
        if (context.travelers) contextParts.push(`Travelers: ${context.travelers}`);
        if (context.budget) contextParts.push(`Budget: ₹${context.budget}`);
        if (context.interests?.length) contextParts.push(`Interests: ${context.interests.join(', ')}`);
        if (context.location) contextParts.push(`User current coordinates: ${context.location}`);

        const systemParts = [SYSTEM_PROMPT, moodPrompt];
        if (contextParts.length > 0) {
          systemParts.push(`Traveler Context: ${contextParts.join(' | ')}`);
        }

        const contents = messages
          .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
          .slice(-20)
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          }));

        const reply = await this.callGemini(selectedModel, {
          systemInstruction: {
            parts: [{ text: systemParts.join('\n\n') }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1200
          }
        });

        return {
          content: reply,
          detectedMood: moodAnalysis.detectedMood,
          isHinglish: moodAnalysis.isHinglish,
          confidence: autonomousResult.autonomousModel.confidence,
          adaptivePersona: `${selectedModel} • Gemini`,
          autonomousModel: autonomousResult.autonomousModel,
          provider: 'gemini',
          model: selectedModel,
          demoMode: false,
          aiError: null
        };
      } catch (error) {
        aiError = this.formatGeminiError(error);
        console.warn(`[AIService] Gemini API error (${selectedModel}): ${error.message}. Falling back to local travel engine.`);
      }
    } else {
      aiError = 'Add your Google Gemini API key to GEMINI_API_KEY in server/.env and restart the backend to enable Gemini replies.';
    }

    // Fallback response when Gemini is unavailable or unconfigured
    const fallbackReply = this.generateContextualFallback(messages, context, moodAnalysis, autonomousResult);
    return {
      content: fallbackReply,
      detectedMood: moodAnalysis.detectedMood,
      isHinglish: moodAnalysis.isHinglish,
      confidence: autonomousResult.autonomousModel.confidence,
      adaptivePersona: moodAnalysis.detectedMood?.toneName || 'Local Travel Guide',
      autonomousModel: autonomousResult.autonomousModel,
      provider: 'autonomous-ml-engine',
      model: 'tripnest-local-fallback',
      demoMode: true,
      aiError
    };
  }

  /**
   * Question-aware local fallback when OpenAI API is unavailable (e.g. quota/credits exhausted)
   */
  generateContextualFallback(messages = [], context = {}, moodAnalysis = {}, autonomousResult = null) {
    const userMsgs = messages.filter((m) => m.role === 'user').map((m) => String(m.content || ''));
    const lastMsg = userMsgs[userMsgs.length - 1] || '';
    const q = lastMsg.toLowerCase().trim();
    const historyText = userMsgs.join(' ').toLowerCase();
    const isHinglish = Boolean(moodAnalysis.isHinglish);

    // 1. Handle simple greetings & small talk cleanly
    const greetingRegex = /^(hi+|hello+|hey+|hii+|namaste|hola|good morning|good evening|good afternoon|kaise ho|kya haal|how are you|thanks?|thank you|shukriya|ok|okay|bye)[!.\s?]*$/i;
    if (greetingRegex.test(q)) {
      if (q.startsWith('thank') || q.includes('shukriya')) {
        return isHinglish
          ? 'Aapka swagat hai! Agar kisi aur shehar, hotel, ya budget plan ke baare mein poochna ho toh zaroor batayein.'
          : "You're welcome! Let me know if you'd like help planning another destination, budget, or itinerary.";
      }
      if (isHinglish || q.includes('kaise ho') || q.includes('kya haal')) {
        return 'Namaste! Main bilkul badhiya hu 😊 Batayein aap kaha ghoomne ka plan bana rahe hain? Mujhe **city, kitne din, aur budget (₹)** batayein — main aapke liye plan ready kar dunga.';
      }
      return "Namaste! I'm **TripNest AI** 👋 Where are you planning to travel? Share a **city, number of days, or budget (₹)** and I'll help you plan your trip.";
    }

    // 2. Detect destination from current message, context, or conversation history
    const CITY_GUIDES = {
      goa: {
        title: 'Goa',
        spots: ['Baga & Anjuna (North Goa)', 'Fontainhas Latin Quarter (Panjim)', 'Palolem & Agonda Beaches (South Goa)', 'Chapora Fort Sunset'],
        food: ['Goan Fish Curry & Rice', 'Bebinca', 'Beach shack seafood at Anjuna/Palolem'],
        stays: 'Hostels in Anjuna (₹700–₹1,200/night) or boutique beach cottages in South Goa (₹2,500–₹6,000/night).',
        budgetPerDay: 3500
      },
      jaipur: {
        title: 'Jaipur',
        spots: ['Amer Fort & Sheesh Mahal (8:30 AM)', 'Hawa Mahal & Wind View Cafe', 'City Palace & Jantar Mantar', 'Nahargarh Fort Sunset'],
        food: ['Dal Baati Churma at LMB', 'Pyaaz Kachori at Rawat Mishtan Bhandar', 'Lassi at Lassiwala MI Road'],
        stays: 'Bani Park/MI Road hostels (₹600–₹1,200/night) or heritage havelis (₹3,000–₹7,500/night).',
        budgetPerDay: 2800
      },
      varanasi: {
        title: 'Varanasi',
        spots: ['Sunrise boat ride at Assi Ghat', 'Dashashwamedh Ghat Evening Ganga Aarti', 'Kashi Vishwanath Corridor', 'Sarnath Dhamek Stupa'],
        food: ['Kachori Sabzi & Jalebi', 'Tamatar Chaat at Kashi Chaat Bhandar', 'Kulhad Lassi at Blue Lassi', 'Malaiyo (winter)'],
        stays: 'Assi Ghat hostels (₹500–₹900/night) or riverfront boutique stays (₹2,500–₹5,500/night).',
        budgetPerDay: 2200
      },
      manali: {
        title: 'Manali & Kasol',
        spots: ['Old Manali cafes & Manu Temple', 'Solang Valley & Atal Tunnel', 'Jogini Waterfall trek', 'Kasol & Chalal riverside trail'],
        food: ['Fresh Himalayan Trout', 'Siddu (local steamed bread)', 'Israeli & Tibetan cafes in Old Manali/Kasol'],
        stays: 'Old Manali or Kasol hostels/homestays (₹600–₹1,500/night) or riverside resorts (₹3,000–₹6,000/night).',
        budgetPerDay: 2800
      },
      udaipur: {
        title: 'Udaipur',
        spots: ['City Palace & Lake Pichola sunset cruise', 'Ambrai Ghat & Bagore Ki Haveli', 'Sajjangarh Monsoon Palace', 'Fateh Sagar Lake walk'],
        food: ['Dal Baati & Gatte ki Sabzi', 'Rooftop lakefront dinner near Lal Ghat'],
        stays: 'Lal Ghat hostels (₹600–₹1,200/night) or Lake Pichola heritage stays (₹3,500–₹15,000+/night).',
        budgetPerDay: 3200
      },
      delhi: {
        title: 'Delhi',
        spots: ['Old Delhi: Red Fort, Jama Masjid & Chandni Chowk', 'Humayun’s Tomb & Lodhi Garden', 'Qutub Minar & Mehrauli', 'India Gate & Connaught Place'],
        food: ["Karim's near Jama Masjid", 'Paranthe Wali Gali', 'Natraj Dahi Bhalla', 'Chole Bhature in Paharganj/Karol Bagh'],
        stays: 'Paharganj/Majnu Ka Tila hostels (₹600–₹1,200/night) or South Delhi/CP hotels (₹3,000–₹7,000/night).',
        budgetPerDay: 3000
      },
      agra: {
        title: 'Agra',
        spots: ['Taj Mahal at sunrise (6:00 AM)', 'Agra Fort', 'Mehtab Bagh sunset view', 'Fatehpur Sikri'],
        food: ['Agra Petha (Panchhi Petha)', 'Bedai & Jalebi breakfast', 'Mughlai cuisine at Sadar Bazaar'],
        stays: 'Tajganj budget stays (₹800–₹1,800/night) or Taj-view hotels (₹4,000+/night).',
        budgetPerDay: 2500
      },
      kerala: {
        title: 'Kerala (Munnar & Alleppey)',
        spots: ['Alleppey Backwaters houseboat cruise', 'Munnar Tea Plantations & Eravikulam', 'Fort Kochi Chinese Fishing Nets', 'Varkala Cliff'],
        food: ['Appam with Stew', 'Karimeen Pollichathu', 'Puttu & Kadala Curry', 'Malabar Parotta'],
        stays: 'Homestays in Fort Kochi/Munnar (₹1,200–₹2,800/night) or backwater houseboats (₹5,000–₹12,000/night).',
        budgetPerDay: 3400
      },
      rishikesh: {
        title: 'Rishikesh',
        spots: ['River Rafting (Shivpuri to Nim Beach)', 'Laxman Jhula & Tapovan cafes', 'Parmarth Niketan Ganga Aarti', 'Neer Garh Waterfall'],
        food: ['Chotiwala thali', 'Tapovan riverside cafes (Beatles Cafe, Little Buddha)', 'Fresh herbal teas'],
        stays: 'Tapovan backpacker hostels (₹500–₹950/night) or riverside camps/retreats (₹2,000–₹5,000/night).',
        budgetPerDay: 2200
      },
      amritsar: {
        title: 'Amritsar',
        spots: ['Golden Temple (Harmandir Sahib) & Langar', 'Jallianwala Bagh & Partition Museum', 'Wagah Border evening ceremony'],
        food: ['Amritsari Kulcha at Kulcha Land', 'Kesar Da Dhaba Dal Makhani', 'Gian di Lassi'],
        stays: 'Heritage street hotels near Golden Temple (₹1,000–₹3,000/night).',
        budgetPerDay: 2200
      },
      mumbai: {
        title: 'Mumbai',
        spots: ['Gateway of India & Colaba Causeway', 'Marine Drive sunset', 'Elephanta Caves ferry', 'Bandra Bandstand & street art'],
        food: ['Vada Pav & Pav Bhaji', 'Irani Cafe bun maska & chai', 'Bademiya / Mohammad Ali Road', 'Shree Thaker Bhojanalay Thali'],
        stays: 'Colaba/Bandra hostels (₹900–₹1,600/night) or mid-range hotels (₹4,000–₹8,500/night).',
        budgetPerDay: 4000
      }
    };

    const CITY_ALIASES = {
      banaras: 'varanasi',
      kashi: 'varanasi',
      kasol: 'manali',
      himachal: 'manali',
      alleppey: 'kerala',
      munnar: 'kerala',
      kochi: 'kerala',
      'old delhi': 'delhi',
      'new delhi': 'delhi'
    };

    let matchedCityKey = null;
    const searchSources = [q, String(context.destination || '').toLowerCase(), historyText];
    for (const source of searchSources) {
      if (!source) continue;
      for (const alias of Object.keys(CITY_ALIASES)) {
        if (source.includes(alias)) {
          matchedCityKey = CITY_ALIASES[alias];
          break;
        }
      }
      if (matchedCityKey) break;
      for (const key of Object.keys(CITY_GUIDES)) {
        if (source.includes(key)) {
          matchedCityKey = key;
          break;
        }
      }
      if (matchedCityKey) break;
    }

    const daysMatch = q.match(/(\d+)\s*[-\s]?(day|days|din)/i);
    const requestedDays = daysMatch ? Math.min(Math.max(1, parseInt(daysMatch[1], 10)), 10) : 3;
    const budgetMatch = q.match(/(?:under|budget|₹|rs\.?)\s*(\d[\d,]*)/i);
    const requestedBudget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ''), 10) : context.budget || null;

    const wantsItinerary = /(itinerary|plan|schedule|day|days|din|trip|bana|ghoomna)/i.test(q);
    const wantsBudget = /(budget|cost|price|kharcha|kitna|under|cheap|sasta)/i.test(q);
    const wantsHotel = /(hotel|stay|resort|hostel|room|rukna|lodge)/i.test(q);
    const wantsFood = /(food|eat|khana|street food|chaat|restaurant|cafe|lassi|kabab|biryani|thali)/i.test(q);

    // 3. City-specific tailored response
    if (matchedCityKey) {
      const city = CITY_GUIDES[matchedCityKey];
      const cityPlaces = DEMO_PLACES.filter(
        (p) => p.city?.toLowerCase().includes(matchedCityKey) || p.address?.toLowerCase().includes(matchedCityKey)
      );

      const budgetCalc = budgetService.calculateBudget({
        destination: city.title,
        days: requestedDays,
        travelers: context.travelers || 1,
        budget: requestedBudget || city.budgetPerDay * requestedDays
      });

      if (wantsHotel) {
        const hotelPlaces = cityPlaces.filter((p) => p.category === 'Hotels');
        const hotelLines = hotelPlaces.length
          ? hotelPlaces.map((h) => `- **${h.name}** (${h.address}) — approx ₹${h.price}/night`).join('\n')
          : `- ${city.stays}`;
        return `### Stays & Hotels in ${city.title}\n\n${hotelLines}\n\n* **Typical Range**: ${city.stays}\n\n*Note: Prices are estimates; check current availability on booking partner sites.*`;
      }

      if (wantsFood) {
        const foodLines = city.food.map((f) => `- **${f}**`).join('\n');
        return `### Best Food & Local Flavors in ${city.title}\n\n${foodLines}\n\n💡 *Tip: Follow busy local stalls for fresh hot food and carry UPI/small change.*`;
      }

      if (wantsItinerary) {
        const daysList = [];
        for (let d = 1; d <= requestedDays; d++) {
          const spot = city.spots[(d - 1) % city.spots.length];
          const food = city.food[(d - 1) % city.food.length];
          daysList.push(`* **Day ${d}**: Explore **${spot}**, try **${food}**, and enjoy a relaxed evening walk in the local market.`);
        }
        return `### ${requestedDays}-Day ${city.title} Trip Plan\n\n${daysList.join('\n')}\n\n**Estimated Budget (${requestedDays} days)**: ~₹${budgetCalc.totalEstimatedBudget.toLocaleString('en-IN')} *(Stay: ₹${budgetCalc.breakdown.accommodation.toLocaleString('en-IN')}, Food: ₹${budgetCalc.breakdown.food.toLocaleString('en-IN')}, Transport & Sights: ₹${(budgetCalc.breakdown.transportation + budgetCalc.breakdown.activities).toLocaleString('en-IN')})*\n\n**Where to Stay**: ${city.stays}`;
      }

      return `### ${city.title} Travel Guide\n\n**Top Places to Visit:**\n${city.spots.map((s) => `- ${s}`).join('\n')}\n\n**Must-Try Food:**\n${city.food.map((f) => `- ${f}`).join('\n')}\n\n**Stay & Budget Estimate:** ${city.stays} (~₹${city.budgetPerDay.toLocaleString('en-IN')}/day avg)`;
    }

    // 4. Budget-only query without city
    if (wantsBudget) {
      const calc = budgetService.calculateBudget({
        destination: context.destination || 'India',
        days: requestedDays,
        travelers: context.travelers || 1,
        budget: requestedBudget || undefined
      });
      return `### Estimated Travel Budget (${requestedDays} days)\n\n* **Total Estimated Budget**: ₹${calc.totalEstimatedBudget.toLocaleString('en-IN')}\n* **Accommodation**: ₹${calc.breakdown.accommodation.toLocaleString('en-IN')}\n* **Food & Dining**: ₹${calc.breakdown.food.toLocaleString('en-IN')}\n* **Transportation**: ₹${calc.breakdown.transportation.toLocaleString('en-IN')}\n* **Activities & Sightseeing**: ₹${calc.breakdown.activities.toLocaleString('en-IN')}\n\nTell me which **city** you're visiting so I can tailor this more accurately!`;
    }

    // 5. Explicit non-neutral vibe / mood query (only use mood response when mood is genuinely detected)
    const detectedMoodId = moodAnalysis?.detectedMood?.id;
    if (detectedMoodId && detectedMoodId !== 'relaxed' && autonomousResult?.content) {
      return autonomousResult.content;
    }

    // 6. General fallback asking for specific trip details instead of outputting unrelated destinations
    return isHinglish
      ? `Main aapki travel planning mein help karne ke liye ready hu! Mujhe bas yeh bata dijiye:\n- **Kahan jaana hai?** (jaise Goa, Jaipur, Manali, Varanasi, Udaipur)\n- **Kitne din ka trip hai?**\n- **Approx budget (₹)?**`
      : `I'd love to help plan that! Could you share:\n- **Which destination** you have in mind (e.g., Goa, Jaipur, Manali, Varanasi, Kerala)\n- **How many days** you're planning\n- **Your approximate budget (₹)**`;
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
      transport = 'Mixed',
      startDate = new Date().toISOString().split('T')[0]
    } = params;

    // If Gemini is available, try generating structured JSON
    if (this.hasGeminiKey && !config.isDemoMode) {
      try {
        const prompt = `Create a realistic ${durationDays}-day travel itinerary for ${destination}, India.
Travelers: ${travelers}
Total Budget: ${currency} ${budget}
Interests: ${interests.join(', ')}
Pace: ${pace}
Preferred Local Transport: ${transport}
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

        const geminiModel = config.geminiModel || 'gemini-3.5-flash-lite';
        const rawText = await this.callGemini(geminiModel, {
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 4096,
            responseMimeType: 'application/json'
          }
        });

        const cleanedJson = (rawText || '{}')
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();
        const parsed = JSON.parse(cleanedJson || '{}');
        parsed.demoMode = false;
        parsed.provider = 'gemini';
        parsed.model = geminiModel;
        return parsed;
      } catch (err) {
        console.warn(`[AIService] Failed to generate AI itinerary via Gemini: ${err.message}. Using demo generator.`);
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
