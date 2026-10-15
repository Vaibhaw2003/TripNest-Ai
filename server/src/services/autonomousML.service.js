import MLModelMemory from '../models/MLModelMemory.js';
import MLFeedback from '../models/MLFeedback.js';
import { isDatabaseConnected } from '../config/db.js';

/**
 * Autonomous Machine Learning Travel Model
 *
 * Capabilities:
 * 1. Autonomous Situation Assessment (evaluates multidimensional state vector).
 * 2. Independent Decision Policy (Q-Learning / Contextual Bandit).
 * 3. Reinforcement Learning from Human Feedback (RLHF) - learns from mistakes.
 * 4. Online weight updates and persistent memory of penalties and preferences.
 * 5. Transparent decision rationale explaining WHY the decision was taken and what was learned.
 */

export const ACTIONS = {
  ACTION_ZEN_OFFBEAT: {
    id: 'ACTION_ZEN_OFFBEAT',
    name: 'Zen & Offbeat Detox',
    focus: 'Quiet, secluded valleys, pine forests, and restorative wellness',
    baseDestinations: ['Tirthan Valley', 'Jibhi', 'Munnar Tea Plantations', 'Ziro Valley', 'Landour'],
    costTier: 'moderate',
    crowdLevel: 'low'
  },
  ACTION_HIGH_THRILL: {
    id: 'ACTION_HIGH_THRILL',
    name: 'High Adrenaline Expedition',
    focus: 'Grade 4 river rapids, paragliding, cliff jumps, and high-altitude passes',
    baseDestinations: ['Rishikesh Rapids', 'Bir Billing', 'Spiti Off-Roading', 'Dandeli Waters', 'Leh Ladakh'],
    costTier: 'moderate-high',
    crowdLevel: 'medium'
  },
  ACTION_FRUGAL_BACKPACKER: {
    id: 'ACTION_FRUGAL_BACKPACKER',
    name: 'Frugal Value Backpacker',
    focus: 'Social youth hostels, sleeper-class transit, free walking tours, and budget dhabas',
    baseDestinations: ['Varanasi (Assi Hostel)', 'Pushkar Lake', 'Rishikesh Backpackers', 'Hampi Hippie Island', 'McLeod Ganj'],
    costTier: 'ultra-budget',
    crowdLevel: 'medium'
  },
  ACTION_ROMANTIC_SANCTUARY: {
    id: 'ACTION_ROMANTIC_SANCTUARY',
    name: 'Romantic & Intimate Haven',
    focus: 'Private houseboats, lakefront palaces, sunset dinners, and scenic isolation',
    baseDestinations: ['Udaipur Lake Pichola', 'Alleppey Backwaters', 'Kumarakom', 'Coorg Coffee Estates', 'Umiam Lake'],
    costTier: 'premium',
    crowdLevel: 'low-medium'
  },
  ACTION_SACRED_REFLECTION: {
    id: 'ACTION_SACRED_REFLECTION',
    name: 'Sacred Soul Pilgrimage',
    focus: 'Sunrise Ganga aarti, historic temple corridors, evening hymns, and silent meditation',
    baseDestinations: ['Assi Ghat Varanasi', 'Golden Temple Amritsar', 'Haridwar Brahmakund', 'Madurai Meenakshi', 'Rishikesh Parmarth'],
    costTier: 'budget-moderate',
    crowdLevel: 'high'
  },
  ACTION_FOOD_EXPEDITION: {
    id: 'ACTION_FOOD_EXPEDITION',
    name: 'Authentic Culinary Trail',
    focus: 'Legendary street food lanes, slow-cooked heritage gravies, and authentic local zaika',
    baseDestinations: ['Old Delhi Chandni Chowk', 'Lucknow Chowk & Aminabad', 'Amritsar Katra Ahluwalia', 'Kolkata College Street', 'Indore Sarafa Bazaar'],
    costTier: 'budget-friendly',
    crowdLevel: 'high'
  },
  ACTION_SLOW_LEISURE: {
    id: 'ACTION_SLOW_LEISURE',
    name: 'Slow Unhurried Leisure',
    focus: 'Coastal shacks, reading in hammock, colonial French cafes, and slow walks',
    baseDestinations: ['South Goa Agonda/Palolem', 'Pondicherry White Town', 'Varkala Cliff', 'Gokarna Kudle Beach'],
    costTier: 'moderate',
    crowdLevel: 'low-medium'
  },
  ACTION_BUDGET_RECOVERY: {
    id: 'ACTION_BUDGET_RECOVERY',
    name: 'Smart Budget Recovery',
    focus: 'Pivoting from high-cost tourist traps to authentic, high-value local alternatives',
    baseDestinations: ['Shared Homestays', 'Local Government Bus Circuits', 'Community Kitchens (Langars)', 'Self-Guided Heritage Walks'],
    costTier: 'minimum',
    crowdLevel: 'low-medium'
  }
};

export class AutonomousMLService {
  constructor() {
    this.modelId = 'tripnest-autonomous-v1';
    this.learningRate = 0.2;
    this.discountFactor = 0.85;

    // In-memory policy Q-Table: State Cluster Key -> { [actionId]: Q-value }
    this.qTable = new Map();

    // Specific Mistake Penalty Weights (learned dynamically from negative feedback)
    this.penaltyWeights = {
      too_expensive: 0.0,
      too_hectic: 0.0,
      not_my_vibe: 0.0,
      too_crowded: 0.0,
      already_visited: 0.0
    };

    // Telemetry & Experience counters
    this.totalDecisions = 0;
    this.totalApprovals = 0;
    this.totalMistakes = 0;
    this.recentMistakes = [];
    this.initialized = false;

    // Initialize baseline Q-values
    this.initializeBaselineWeights();
  }

  /**
   * Seed baseline Q-values for common situation clusters
   */
  initializeBaselineWeights() {
    const defaultClusters = [
      'stress_high_budget_tight',
      'stress_high_budget_flex',
      'thrill_high',
      'romance_high',
      'spiritual_high',
      'budget_tight',
      'food_high',
      'leisure_slow',
      'neutral'
    ];

    defaultClusters.forEach((cluster) => {
      const actionMap = {};
      Object.keys(ACTIONS).forEach((actionId) => {
        actionMap[actionId] = 1.0; // uniform baseline prior
      });

      // Inject initial domain priors
      if (cluster.startsWith('stress_high')) {
        actionMap.ACTION_ZEN_OFFBEAT = 3.5;
        actionMap.ACTION_SLOW_LEISURE = 2.5;
      }
      if (cluster === 'thrill_high') {
        actionMap.ACTION_HIGH_THRILL = 4.0;
      }
      if (cluster === 'romance_high') {
        actionMap.ACTION_ROMANTIC_SANCTUARY = 4.0;
      }
      if (cluster === 'spiritual_high') {
        actionMap.ACTION_SACRED_REFLECTION = 4.0;
      }
      if (cluster === 'budget_tight' || cluster === 'stress_high_budget_tight') {
        actionMap.ACTION_FRUGAL_BACKPACKER = 3.5;
        actionMap.ACTION_BUDGET_RECOVERY = 3.0;
      }
      if (cluster === 'food_high') {
        actionMap.ACTION_FOOD_EXPEDITION = 4.0;
      }
      if (cluster === 'leisure_slow') {
        actionMap.ACTION_SLOW_LEISURE = 3.5;
      }

      this.qTable.set(cluster, actionMap);
    });
  }

  /**
   * Load learned weights and penalties from persistent DB store
   */
  async loadModelMemory() {
    if (this.initialized) return;

    if (isDatabaseConnected()) {
      try {
        let memory = await MLModelMemory.findOne({ modelId: this.modelId });
        if (!memory) {
          memory = await MLModelMemory.create({
            modelId: this.modelId,
            learningRate: this.learningRate,
            discountFactor: this.discountFactor,
            penaltyWeights: this.penaltyWeights,
            totalDecisions: 0,
            totalApprovals: 0,
            totalMistakes: 0,
            recentMistakes: []
          });
        } else {
          this.learningRate = memory.learningRate || this.learningRate;
          this.totalDecisions = memory.totalDecisions || 0;
          this.totalApprovals = memory.totalApprovals || 0;
          this.totalMistakes = memory.totalMistakes || 0;
          this.recentMistakes = memory.recentMistakes || [];

          if (memory.penaltyWeights) {
            this.penaltyWeights = {
              ...this.penaltyWeights,
              ...memory.penaltyWeights.toObject?.() || memory.penaltyWeights
            };
          }

          if (memory.qTable) {
            const rawTable = memory.qTable instanceof Map ? memory.qTable : new Map(Object.entries(memory.qTable));
            rawTable.forEach((val, key) => {
              this.qTable.set(key, val);
            });
          }
        }
      } catch (err) {
        console.warn('[AutonomousMLService] Memory load warning:', err.message);
      }
    }
    this.initialized = true;
  }

  /**
   * Persist current state, learned Q-table, and mistake penalties to DB
   */
  async saveModelMemory() {
    if (!isDatabaseConnected()) return;

    try {
      const qTableObj = {};
      this.qTable.forEach((value, key) => {
        qTableObj[key] = value;
      });

      await MLModelMemory.findOneAndUpdate(
        { modelId: this.modelId },
        {
          learningRate: this.learningRate,
          discountFactor: this.discountFactor,
          qTable: qTableObj,
          penaltyWeights: this.penaltyWeights,
          totalDecisions: this.totalDecisions,
          totalApprovals: this.totalApprovals,
          totalMistakes: this.totalMistakes,
          recentMistakes: this.recentMistakes.slice(-10),
          lastTrainedAt: new Date()
        },
        { upsert: true }
      );
    } catch (err) {
      console.warn('[AutonomousMLService] Memory save warning:', err.message);
    }
  }

  /**
   * Assess user text and context into a multi-dimensional Situation Vector
   * @param {string} text
   * @param {Object} context
   * @returns {Object} situation vector
   */
  assessSituation(text = '', context = {}) {
    const raw = String(text).toLowerCase();

    // Hinglish / Hindi detection
    const hinglishMarkers = ['kya', 'hai', 'batao', 'chahiye', 'mujhe', 'hum', 'thak', 'bohot', 'karna', 'sukoon', 'paisa', 'kam', 'sasta', 'achha', 'ghoomna'];
    const hinglishMatches = hinglishMarkers.filter((w) => raw.includes(w)).length;
    const isHinglish = hinglishMatches >= 1;

    // Feature Extractors: normalized in [0.0, 1.0]
    let stressScore = 0;
    const stressWords = ['stressed', 'tired', 'burnout', 'exhausted', 'overworked', 'peace', 'shanti', 'sukoon', 'chhutti', 'relax', 'recharge', 'escape', 'thak gaya', 'thak gayi'];
    stressWords.forEach((w) => {
      if (raw.includes(w)) stressScore += 0.35;
    });

    let budgetScore = 0;
    const budgetWords = ['cheap', 'budget', 'sasta', 'paisa', 'tight', 'student', 'affordable', 'under 5000', 'under 3000', 'kam kharche', 'hostel', 'zostel'];
    budgetWords.forEach((w) => {
      if (raw.includes(w)) budgetScore += 0.35;
    });
    if (context.budget && Number(context.budget) < 10000) {
      budgetScore += 0.4;
    }

    let thrillScore = 0;
    const thrillWords = ['adventure', 'thrill', 'rafting', 'trek', 'bungee', 'paragliding', 'crazy', 'josh', 'adrenaline', 'cliff', 'hiking', 'extreme', 'scuba'];
    thrillWords.forEach((w) => {
      if (raw.includes(w)) thrillScore += 0.35;
    });

    let romanceScore = 0;
    const romanceWords = ['romantic', 'couple', 'honeymoon', 'anniversary', 'candlelight', 'sunset', 'private', 'date', 'wife', 'girlfriend', 'sweetheart'];
    romanceWords.forEach((w) => {
      if (raw.includes(w)) romanceScore += 0.4;
    });

    let spiritualScore = 0;
    const spiritualWords = ['spiritual', 'temple', 'mandir', 'darshan', 'puja', 'aarti', 'meditation', 'ashram', 'ghat', 'kashi', 'varanasi', 'ganga', 'shiva', 'bhakti', 'peace of mind'];
    spiritualWords.forEach((w) => {
      if (raw.includes(w)) spiritualScore += 0.35;
    });

    let foodScore = 0;
    const foodWords = ['food', 'khana', 'street food', 'chaat', 'biryani', 'zaika', 'dessert', 'mithai', 'lassi', 'kabab', 'famous food', 'swaad', 'taste'];
    foodWords.forEach((w) => {
      if (raw.includes(w)) foodScore += 0.35;
    });

    let crowdAversionScore = 0;
    const crowdWords = ['offbeat', 'no crowd', 'shant', 'secluded', 'hidden', 'avoid crowd', 'secret', 'peaceful', 'quiet'];
    crowdWords.forEach((w) => {
      if (raw.includes(w)) crowdAversionScore += 0.4;
    });

    // Clamp features between 0.0 and 1.0
    const situation = {
      stressLevel: Math.min(1.0, Math.max(0.0, stressScore)),
      budgetSensitivity: Math.min(1.0, Math.max(0.0, budgetScore)),
      thrillDemand: Math.min(1.0, Math.max(0.0, thrillScore)),
      romanceFocus: Math.min(1.0, Math.max(0.0, romanceScore)),
      spiritualAffinity: Math.min(1.0, Math.max(0.0, spiritualScore)),
      foodEnthusiasm: Math.min(1.0, Math.max(0.0, foodScore)),
      crowdAversion: Math.min(1.0, Math.max(0.0, crowdAversionScore)),
      isHinglish,
      destination: context.destination || null
    };

    // Determine cluster key
    situation.clusterKey = this.deriveClusterKey(situation);
    return situation;
  }

  /**
   * Derive discrete situation cluster key for Q-table indexing
   */
  deriveClusterKey(situation) {
    if (situation.stressLevel >= 0.5 && situation.budgetSensitivity >= 0.4) {
      return 'stress_high_budget_tight';
    }
    if (situation.stressLevel >= 0.5) {
      return 'stress_high_budget_flex';
    }
    if (situation.thrillDemand >= 0.4) {
      return 'thrill_high';
    }
    if (situation.romanceFocus >= 0.4) {
      return 'romance_high';
    }
    if (situation.spiritualAffinity >= 0.4) {
      return 'spiritual_high';
    }
    if (situation.budgetSensitivity >= 0.5) {
      return 'budget_tight';
    }
    if (situation.foodEnthusiasm >= 0.4) {
      return 'food_high';
    }
    return 'neutral';
  }

  /**
   * Make an autonomous decision based on current situation and learned mistake penalties
   * @param {Object} situation
   * @returns {Object} selected action with decision rationale
   */
  makeAutonomousDecision(situation) {
    const cluster = situation.clusterKey;
    let actionScores = this.qTable.get(cluster);

    if (!actionScores) {
      actionScores = {};
      Object.keys(ACTIONS).forEach((k) => (actionScores[k] = 1.0));
      this.qTable.set(cluster, actionScores);
    }

    // Calculate effective scores = Q-value - Mistake Penalties
    const scoredActions = Object.entries(ACTIONS).map(([actionId, actionMeta]) => {
      let qVal = actionScores[actionId] || 1.0;
      let penalty = 0;

      // Apply dynamic mistake penalties learned from human feedback
      if (this.penaltyWeights.too_expensive > 0 && actionMeta.costTier === 'premium') {
        penalty += this.penaltyWeights.too_expensive * 1.8;
      }
      if (this.penaltyWeights.too_crowded > 0 && actionMeta.crowdLevel === 'high') {
        penalty += this.penaltyWeights.too_crowded * 1.5;
      }
      if (this.penaltyWeights.too_hectic > 0 && actionId === 'ACTION_HIGH_THRILL' && situation.stressLevel > 0.4) {
        penalty += this.penaltyWeights.too_hectic * 2.0;
      }

      // Context penalties
      if (situation.budgetSensitivity > 0.6 && (actionMeta.costTier === 'premium' || actionMeta.costTier === 'moderate-high')) {
        penalty += 2.5;
      }

      const effectiveScore = qVal - penalty;
      return {
        actionId,
        actionMeta,
        qVal,
        penalty,
        effectiveScore
      };
    });

    // Sort actions descending by effective score
    scoredActions.sort((a, b) => b.effectiveScore - a.effectiveScore);

    const best = scoredActions[0];
    this.totalDecisions += 1;

    // Build transparent Decision Rationale
    const reasoning = this.buildDecisionRationale(situation, best, scoredActions);

    return {
      selectedAction: best.actionMeta,
      actionId: best.actionId,
      confidence: Math.min(0.98, Math.max(0.65, Number((0.75 + best.effectiveScore * 0.05).toFixed(2)))),
      reasoning,
      situationSnapshot: situation
    };
  }

  /**
   * Build transparent explanation of WHY the model chose this decision
   */
  buildDecisionRationale(situation, chosen, allOptions) {
    const factors = [];
    if (situation.stressLevel >= 0.5) {
      factors.push(`High mental stress/fatigue detected (${(situation.stressLevel * 100).toFixed(0)}%)`);
    }
    if (situation.budgetSensitivity >= 0.4) {
      factors.push(`Budget sensitivity flagged (${(situation.budgetSensitivity * 100).toFixed(0)}%)`);
    }
    if (situation.thrillDemand >= 0.4) {
      factors.push(`Adrenaline demand detected (${(situation.thrillDemand * 100).toFixed(0)}%)`);
    }
    if (situation.romanceFocus >= 0.4) {
      factors.push(`Intimate couple focus identified`);
    }

    let mistakeAdjustmentNote = '';
    if (this.totalMistakes > 0) {
      if (this.penaltyWeights.too_expensive > 0 && chosen.actionMeta.costTier !== 'premium') {
        mistakeAdjustmentNote = `Applied mistake penalty (-${this.penaltyWeights.too_expensive.toFixed(1)}) to avoid high-cost options based on previous user correction.`;
      } else if (this.penaltyWeights.too_crowded > 0 && chosen.actionMeta.crowdLevel !== 'high') {
        mistakeAdjustmentNote = `Applied crowd aversion penalty (-${this.penaltyWeights.too_crowded.toFixed(1)}) to filter out commercial tourist hubs.`;
      }
    }

    return {
      situationSummary: factors.length > 0 ? factors.join(', ') : 'Balanced travel exploration',
      chosenPolicy: chosen.actionMeta.name,
      policyScore: Number(chosen.effectiveScore.toFixed(2)),
      mistakeAdjustmentNote: mistakeAdjustmentNote || 'Operating under nominal reinforcement weights.',
      learningState: {
        totalDecisions: this.totalDecisions,
        mistakesCorrected: this.totalMistakes,
        activePenalties: this.penaltyWeights
      }
    };
  }

  /**
   * Generate Autonomous Response calibrated by situation and chosen action
   */
  generateAutonomousResponse(text, situation, decision) {
    const { actionId, selectedAction } = decision;
    const isHinglish = situation.isHinglish;

    let reply = '';

    if (actionId === 'ACTION_ZEN_OFFBEAT') {
      if (isHinglish) {
        reply = `### 🌿 Autonomous Decision: Quiet Soul Reset (${selectedAction.name})\n\nMene aapki situation ko analyze kiya: stress level bohot high lag raha hai aur aapko concrete jungle se dur **ekdum shaant, offbeat sukoon** ki zaroorat hai. Overcrowded spots ko reject karte hue mene ye decision liya hai:\n\n* **Tirthan Valley & Jibhi (Himachal)**: Pine trees ke beech wooden cottage, samne behti hui Tirthan river aur zero traffic noise. Subah fresh pahadi chai aur bird chirping.\n* **Vagamon & Munnar Tea Estates (Kerala)**: Har taraf hari-bhari chai ki pattiyaan aur subah ki thandi dhundh. Yaha walk karte hi saara stress gayab ho jata hai.\n* **Assi Ghat Peaceful Dawn (Varanasi)**: Subah 5:15 AM quiet wooden boat ride Ganga ji me, jab shehar so raha hota hai.\n\n*Decision Insight*: Model ne bheed-bhaad wale commercial hill stations ko autonomously filter out kar diya hai. Kya aapko pahadi nadi pasand aayegi ya mist-covered tea gardens?`;
      } else {
        reply = `### 🌿 Autonomous Decision: Mindful Retreat (${selectedAction.name})\n\nAfter evaluating your situation state, my decision engine identified elevated stress and burnout. I have autonomously bypassed overcrowded tourist hubs in favor of low-density, restorative nature sanctuaries:\n\n* **Tirthan Valley (Himachal Pradesh)**: Hidden alpine valley flanked by the Great Himalayan National Park. Crystal clear rivers, wooden cottages, and complete digital detox.\n* **Landour & Chakrata (Uttarakhand)**: Quiet colonial pine trails, mountain bakeries, and panoramic sunset views over the Doon Valley.\n* **Wayanad & Munnar Plantations (Kerala)**: Organic spice estates and mist-covered tea gardens providing pure clean air and natural tranquility.\n\n*Decision Rationale*: Weighted towards zero-crowd, restorative environments to maximize recovery.`;
      }
    } else if (actionId === 'ACTION_HIGH_THRILL') {
      if (isHinglish) {
        reply = `### ⚡ Autonomous Decision: High-Adrenaline Pulse (${selectedAction.name})\n\nSignal analysis se high adrenaline demand detect hua hai! Mene generic sightseeing ko bypass karke direct action-packed plan select kiya hai:\n\n* **Rishikesh River Rafting (Grade 3 & 4 Rapids)**: Marine Drive se Shivpuri tak rough water rapids (The Wall & Roller Coaster) + 30-feet cliff jump.\n* **Bir Billing Paragliding**: Asia ke number 1 paragliding site se 8,000 feet ki height pe Dhauladhar ranges ke upar flight.\n* **Spiti Valley Off-Roading**: Kunzum Pass aur Chandratal Lake ke treacherous roads pe 4x4 off-roading adventure.\n\n*Decision Insight*: High-energy policy activated. Kaha se shuru karein — river rapids ya mountain paragliding?`;
      } else {
        reply = `### ⚡ Autonomous Decision: High-Adrenaline Pulse (${selectedAction.name})\n\nSituation evaluation detected peak adventure demand. My policy engine prioritized certified thrill routes:\n\n* **Rishikesh White Water Expedition**: Tackling Grade 3 & 4 rapids down the Ganges accompanied by 30-foot cliff jumping.\n* **Bir Billing World Paragliding Circuit**: Tandem thermals over the snowy Dhauladhar peaks at 8,000 ft.\n* **Spiti Valley 4x4 High Pass Safari**: Crossing Kunzum La (14,931 ft) to camp at the moon-like Chandratal Lake.\n\n*Decision Rationale*: Selected for maximum adventure velocity and certified operator safety.`;
      }
    } else if (actionId === 'ACTION_FRUGAL_BACKPACKER' || actionId === 'ACTION_BUDGET_RECOVERY') {
      if (isHinglish) {
        reply = `### 💸 Autonomous Decision: Smart Backpacker Protocol (${selectedAction.name})\n\nMene detect kiya ki budget sensitivity active hai. Hamara model har rupee ka maximum value nikaalne ke liye autonomously optimize kar chuka hai:\n\n* **Youth Hostels (₹450 - ₹850/night)**: Zostel, goSTOPS ya Moustache me vibrant social dorms jaha free walking tours aur community kitchen milte hain.\n* **Overnight Sleeper Trains**: Raat bhar sleeper train me travel karke hotel ka 1 din ka poora kharcha bacha lijiye.\n* **Legendary Local Dhabas (₹250/day)**: Commercial tourist cafes chhodkar local student dhabas me authentic desi thali aur kulhad chai enjoy kijiye.\n\n*Decision Insight*: Zero unnecessary luxury overhead. Kam budget me maximum travel!`;
      } else {
        reply = `### 💸 Autonomous Decision: Smart Backpacker Protocol (${selectedAction.name})\n\nBudget constraint parameters detected. The model activated its resource-optimization policy:\n\n* **Certified Backpacker Hostels (₹500 - ₹900/night)**: Clean, secure dorms at Zostel or goSTOPS with shared workstations and free community walks.\n* **Overnight Rail Transit**: Utilizing IRCTC overnight sleeper routes, effectively neutralizing night hotel tariffs.\n* **Heritage Dhabas & Street Food (₹300/day)**: Dining where locals dine for maximum cultural authenticity and minimum financial footprint.\n\n*Decision Rationale*: Optimized purely for high cultural density per rupee spent.`;
      }
    } else if (actionId === 'ACTION_ROMANTIC_SANCTUARY') {
      if (isHinglish) {
        reply = `### 💖 Autonomous Decision: Poetic Romantic Escape (${selectedAction.name})\n\nAapki request se couple aur intimate vibe detect hui hai. Model ne commercial hotels ko chhodkar exclusive couple sanctuaries select ki hain:\n\n* **Lake Pichola Sunset Terrace (Udaipur)**: Shaam ko Lake Pichola pe sunset boat cruise aur Jagmandir Palace ke view ke saath private candlelight dinner.\n* **Private Alleppey Houseboat (Kerala)**: Kera-wood houseboat me quiet backwaters ke beech traditional Kerala dinner aur unhurried mornings.\n* **Coorg Mist Plantation Homestay**: Coffee trees ke beech private wooden cabin with private balcony and firepit.\n\n*Decision Insight*: Privacy aur aesthetic romance ko highest policy score mila hai.`;
      } else {
        reply = `### 💖 Autonomous Decision: Poetic Romantic Escape (${selectedAction.name})\n\nCouple/romantic intent isolated. The policy engine selected low-density, visually evocative sanctuaries:\n\n* **Lake Pichola & Ambrai Ghat (Udaipur)**: Historic heritage suites with private terraces overlooking the illuminated City Palace and serene waters.\n* **Alleppey Backwaters Private Kettuvallam**: Cruising through secluded palm-canopied canals with private chef and sunset deck.\n* **Coorg Estate Villas**: Secluded wooden chalets enveloped by arabica plantations and private mountain mist.\n\n*Decision Rationale*: Maximized privacy, atmospheric dining, and natural intimacy.`;
      }
    } else if (actionId === 'ACTION_SACRED_REFLECTION') {
      if (isHinglish) {
        reply = `### 🧘 Autonomous Decision: Sacred Soul Journey (${selectedAction.name})\n\nAapke message se spiritual grounding aur inner peace ki talash detect hui hai. Model ne deeply rooted sacred experiences select kiye hain:\n\n* **Assi Ghat Subah-e-Banaras (Varanasi)**: Bhor ke 5:30 AM Vedic chanting, classical music aur Ganga ji pe quiet sunrise boat ride.\n* **Golden Temple Amrit Sarovar (Amritsar)**: Raat 10:00 PM Palki Sahib aarti aur langar sewa jaha har kisi ko barabar sukoon milta hai.\n* **Parmarth Niketan & Vashishta Cave (Rishikesh)**: Ganga kinare evening aarti aur ancient cave me quiet dhyan (meditation).\n\n*Decision Insight*: Sacred cultural authenticity prioritize ki gayi hai.`;
      } else {
        reply = `### 🧘 Autonomous Decision: Sacred Soul Journey (${selectedAction.name})\n\nSpiritual alignment detected. The model activated its sacred heritage protocol:\n\n* **Subah-e-Banaras at Assi Ghat (Varanasi)**: Sunrise yajna, classical morning ragas, and peaceful skiff rowing across the Ganges.\n* **Golden Temple Sanctum (Amritsar)**: The reflective Amrit Sarovar waters, sacred kirtan, and participation in the egalitarian Guru-ka-Langar.\n* **Parmarth Niketan & Vashishta Guha (Rishikesh)**: Riverside twilight aarti followed by silent introspection in Sage Vashishta's ancient meditation cavern.\n\n*Decision Rationale*: Calibrated for spiritual reverence and cultural solemnity.`;
      }
    } else if (actionId === 'ACTION_FOOD_EXPEDITION') {
      if (isHinglish) {
        reply = `### 🍕 Autonomous Decision: Heritage Zaika Trail (${selectedAction.name})\n\nFoodie signals detect hue hain! Model ne touristy restaurants ko discard karke legendary Indian food institutions ko select kiya hai:\n\n* **Old Delhi Chandni Chowk**: Paranthe Wali Gali, Natraj Dahi Bhalle (since 1940), aur Old Famous Jalebi Wala.\n* **Lucknow Tunday Kababi & Dastarkhwan**: 100 saal purane Galouti Kababs jo muh me pighal jayein, aur fragrant Awadhi dum biryani.\n* **Amritsar Brothers Dhaba & Kesar Da Dhaba**: Shuddh desi ghee wali Dal Makhani, piping hot Amritsari Kulcha aur thick malai wali lassi.\n\n*Decision Insight*: Food authenticity & heritage zaika prioritised!`;
      } else {
        reply = `### 🍕 Autonomous Decision: Heritage Zaika Trail (${selectedAction.name})\n\nCulinary enthusiast intent confirmed. The model selected heritage-grade gastronomic institutions:\n\n* **Old Delhi Heritage Bazaar**: Historic street legends including crispy paranthas in ghee, creamy dahi bhallas, and slow-fried jalebis.\n* **Lucknow Royal Awadhi Trail**: Century-old melt-in-mouth Galouti kababs paired with rumali roti and saffron-perfumed mutton biryani.\n* **Amritsar Dhaba Circuit**: Iconic slow-simmered Dal Makhani, hand-rolled crisp kulchas, and saffron-laced thick lassi.\n\n*Decision Rationale*: Grounded in multi-generational culinary landmarks over generic dining.`;
      }
    } else {
      // SLOW_LEISURE or Default
      if (isHinglish) {
        reply = `### 😌 Autonomous Decision: Unhurried Coastal Chill (${selectedAction.name})\n\nModel ne zero-stress, slow-pace travel policy execute ki hai:\n\n* **South Goa (Agonda & Palolem)**: North Goa ke shor-sharabe se door, shaant beach shacks jaha aap sea view ke saath book padh sakte hain.\n* **Pondicherry French Quarter (White Town)**: Mustard-colored colonial buildings, boutique cafes, sourdough bakeries aur Promenade pe evening walk.\n* **Varkala Cliff (Kerala)**: Arab ocean ke high red cliffs pe rooftop cafes aur relaxing Ayurveda massages.\n\n*Decision Insight*: Zero rush, pure unhurried leisure.`;
      } else {
        reply = `### 😌 Autonomous Decision: Unhurried Coastal Chill (${selectedAction.name})\n\nSlow travel policy executed. The model selected relaxed coastal havens:\n\n* **South Goa (Agonda & Cola Beach)**: Unhurried sandy coves with beachfront wooden cottages far away from commercial party strips.\n* **Pondicherry White Town**: Tree-lined French colonial lanes, heritage cafes, and relaxed walking promenades.\n* **Varkala Red Cliff (Kerala)**: Clifftop cafes overlooking the Arabian Sea offering natural sunset viewpoints and restorative massage therapies.\n\n*Decision Rationale*: Zero itinerary pressure; maximized natural relaxation.`;
      }
    }

    return reply;
  }

  /**
   * Complete pipeline: Assess situation -> Make autonomous decision -> Generate response with telemetry
   * @param {string} userMessage
   * @param {Object} context
   */
  async decideAndRespond(userMessage, context = {}) {
    await this.loadModelMemory();

    const situation = this.assessSituation(userMessage, context);
    const decision = this.makeAutonomousDecision(situation);
    const reply = this.generateAutonomousResponse(userMessage, situation, decision);

    // Save memory increment
    await this.saveModelMemory();

    return {
      content: reply,
      autonomousModel: {
        modelId: this.modelId,
        decisionAction: decision.selectedAction.name,
        actionId: decision.actionId,
        confidence: decision.confidence,
        reasoning: decision.reasoning,
        situation: situation
      }
    };
  }

  /**
   * Reinforcement Learning from Human Feedback (RLHF): Learn from mistake or approval!
   * @param {Object} feedbackParams
   */
  async learnFromFeedback({ feedbackType, mistakeType, userNote, situationState, actionTaken, conversationId, messageId, userId }) {
    await this.loadModelMemory();

    let reward = 0;
    let adjustmentSummary = '';

    if (feedbackType === 'positive') {
      reward = 1.0;
      this.totalApprovals += 1;
      adjustmentSummary = 'Positive reinforcement applied. Model increased confidence in selected policy.';

      // Reinforce Q-value in situation cluster
      const cluster = situationState?.clusterKey || 'neutral';
      const actionMap = this.qTable.get(cluster) || {};
      if (actionTaken && actionMap[actionTaken] !== undefined) {
        actionMap[actionTaken] += this.learningRate * reward;
        this.qTable.set(cluster, actionMap);
      }
    } else {
      // Mistake! Negative Reinforcement
      this.totalMistakes += 1;
      reward = -1.5;

      // Penalize specific mistake category
      if (mistakeType && this.penaltyWeights[mistakeType] !== undefined) {
        this.penaltyWeights[mistakeType] += 0.5;
      }

      // Penalize Q-value for that action in this cluster
      const cluster = situationState?.clusterKey || 'neutral';
      const actionMap = this.qTable.get(cluster) || {};
      if (actionTaken && actionMap[actionTaken] !== undefined) {
        actionMap[actionTaken] = Math.max(0.1, actionMap[actionTaken] + this.learningRate * reward);
        this.qTable.set(cluster, actionMap);
      }

      let penaltyDesc = mistakeType ? mistakeType.replace('_', ' ') : 'unfavorable plan';
      adjustmentSummary = `Mistake registered (${penaltyDesc}). Policy penalty increased by +0.5. Re-weighted future choices to prevent repeating this error.`;

      // Log in recent mistakes buffer
      this.recentMistakes.unshift({
        timestamp: new Date(),
        situation: situationState?.clusterKey || 'general',
        actionTaken: actionTaken || 'unknown',
        mistakeType: mistakeType || 'general_mismatch',
        learnedAdjustment: adjustmentSummary,
        penalty: reward
      });
      if (this.recentMistakes.length > 20) {
        this.recentMistakes.pop();
      }
    }

    // Persist feedback event
    if (isDatabaseConnected()) {
      try {
        await MLFeedback.create({
          userId: userId || undefined,
          conversationId,
          messageId,
          feedbackType,
          mistakeType,
          userNote,
          situationState,
          actionTaken,
          rewardAssigned: reward,
          weightAdjustment: {
            learningRate: this.learningRate,
            penaltyWeights: this.penaltyWeights,
            adjustmentSummary
          }
        });
      } catch (err) {
        console.warn('[AutonomousMLService] Feedback save warning:', err.message);
      }
    }

    // Save updated weights
    await this.saveModelMemory();

    return {
      success: true,
      rewardAssigned: reward,
      adjustmentSummary,
      stats: {
        totalDecisions: this.totalDecisions,
        totalApprovals: this.totalApprovals,
        totalMistakes: this.totalMistakes,
        accuracyScore: this.totalDecisions > 0
          ? Number(((this.totalApprovals / this.totalDecisions) * 100).toFixed(1))
          : 100,
        penaltyWeights: this.penaltyWeights,
        recentMistakes: this.recentMistakes.slice(0, 5)
      }
    };
  }

  /**
   * Return current model telemetry, mistake log, and learning stats
   */
  async getModelTelemetry() {
    await this.loadModelMemory();

    return {
      modelId: this.modelId,
      version: '1.0.0',
      learningRate: this.learningRate,
      discountFactor: this.discountFactor,
      totalDecisions: this.totalDecisions,
      totalApprovals: this.totalApprovals,
      totalMistakes: this.totalMistakes,
      accuracyScore: this.totalDecisions > 0
        ? Number(((this.totalApprovals / (this.totalApprovals + this.totalMistakes || 1)) * 100).toFixed(1))
        : 100,
      penaltyWeights: this.penaltyWeights,
      recentMistakes: this.recentMistakes.slice(0, 5)
    };
  }
}

const autonomousMLService = new AutonomousMLService();
export default autonomousMLService;
