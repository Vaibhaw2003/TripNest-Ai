/**
 * Mood & Sentiment-Aware Travel ML Engine for TripNest AI
 *
 * Automatically detects user emotional tone, stress levels, travel intentions,
 * and linguistic style (English/Hinglish/Hindi) to generate tailored, empathetic
 * and vibe-matched travel advice.
 */

export const MOOD_DEFINITIONS = {
  stressed: {
    id: 'stressed',
    label: 'Burnout Relief & Detox',
    emoji: '🔋',
    color: '#0ea5e9',
    vibe: 'Peaceful, restorative, and calming',
    toneName: 'The Serene Healer',
    recommendedSpotTypes: ['hill-stations', 'tea-plantations', 'yoga-retreats', 'ayurveda-spas'],
    keywords: [
      'stressed', 'exhausted', 'tired', 'burnout', 'overworked', 'peace', 'shanti', 'sukoon',
      'break', 'frustrated', 'headache', 'escape', 'bored', 'chhutti', 'relax', 'recharge',
      'mental peace', 'quiet', 'calm', 'nature', 'bhagdaud', 'thak gaya', 'thak gayi', 'heavy'
    ]
  },
  adventurous: {
    id: 'adventurous',
    label: 'Thrill & Adrenaline',
    emoji: '⚡',
    color: '#f59e0b',
    vibe: 'High-energy, bold, and exhilarating',
    toneName: 'The Adrenaline Maverick',
    recommendedSpotTypes: ['river-rafting', 'high-passes', 'trekking', 'cliff-jumping', 'nightlife'],
    keywords: [
      'adventure', 'thrill', 'rafting', 'trek', 'trekking', 'bungee', 'scuba', 'paragliding',
      'camping', 'wild', 'party', 'nightlife', 'adrenaline', 'crazy', 'josh', 'dhamaka', 'bike',
      'spiti', 'ladakh', 'rishikesh', 'cliff', 'hiking', 'extreme', 'fun', 'action'
    ]
  },
  romantic: {
    id: 'romantic',
    label: 'Romantic & Cozy',
    emoji: '💖',
    color: '#ec4899',
    vibe: 'Dreamy, intimate, and evocative',
    toneName: 'The Poetic Matchmaker',
    recommendedSpotTypes: ['lakefront-palaces', 'private-houseboats', 'sunset-decks', 'candlelit-dining'],
    keywords: [
      'romantic', 'honeymoon', 'anniversary', 'couple', 'partner', 'wife', 'husband', 'girlfriend',
      'boyfriend', 'candlelight', 'sunset', 'private', 'cozy', 'love', 'special', 'date', 'udaipur',
      'alleppey', 'sweetheart', 'together', 'dono'
    ]
  },
  spiritual: {
    id: 'spiritual',
    label: 'Spiritual & Soulful',
    emoji: '🧘',
    color: '#8b5cf6',
    vibe: 'Reflective, sacred, and grounded',
    toneName: 'The Soulful Seeker',
    recommendedSpotTypes: ['sacred-ghats', 'ancient-temples', 'ashrams', 'meditation-centers'],
    keywords: [
      'spiritual', 'temple', 'mandir', 'darshan', 'puja', 'aarti', 'meditation', 'ashram', 'ghat',
      'kashi', 'varanasi', 'ganga', 'shiva', 'krishna', 'bhakti', 'soul', 'peace of mind', 'guru',
      'blessings', 'divine', 'haridwar', 'amritsar', 'golden temple', 'peace'
    ]
  },
  budget: {
    id: 'budget',
    label: 'Smart Saver & Frugal',
    emoji: '💸',
    color: '#10b981',
    vibe: 'Value-packed, street-smart, and resourceful',
    toneName: 'The Savvy Backpacker',
    recommendedSpotTypes: ['hostels', 'street-food-lanes', 'free-monuments', 'scenic-walking-trails'],
    keywords: [
      'cheap', 'budget', 'sasta', 'low cost', 'paisa', 'affordable', 'student', 'frugal',
      'under 3000', 'under 5000', 'under 10000', 'tight budget', 'backpacking', 'zostel', 'hostel',
      'kam kharche', 'save', 'discount', 'free'
    ]
  },
  foodie: {
    id: 'foodie',
    label: 'Foodie & Flavor Trail',
    emoji: '🍕',
    color: '#ef4444',
    vibe: 'Appetizing, sensory, and culturally rich',
    toneName: 'The Culinary Connoisseur',
    recommendedSpotTypes: ['heritage-dhabas', 'street-chaat-bazaars', 'sweet-lanes', 'royal-thalis'],
    keywords: [
      'food', 'khana', 'street food', 'chaat', 'biryani', 'tasty', 'zaika', 'dessert', 'mithai',
      'lassi', 'kabab', 'eateries', 'cuisine', 'famous food', 'breakfast', 'dinner', 'thali',
      'swaad', 'taste', 'hungry'
    ]
  },
  relaxed: {
    id: 'relaxed',
    label: 'Chill & Slow Pace',
    emoji: '😌',
    color: '#14b8a6',
    vibe: 'Easygoing, unhurried, and peaceful',
    toneName: 'The Easygoing Wanderer',
    recommendedSpotTypes: ['coastal-shacks', 'heritage-cafes', 'botanical-gardens', 'quaint-homestays'],
    keywords: [
      'chill', 'relax', 'slow', 'peaceful', 'beach', 'cafe', 'hammock', 'reading', 'sunbathe',
      'aram', 'leisure', 'no rush', 'goa', 'pondicherry', 'hampi', 'unhurried'
    ]
  }
};

export class MoodEngineService {
  /**
   * Detect language and emotional mood from message text
   * @param {string} text
   * @param {string} [preferredMood]
   */
  analyzeMood(text = '', preferredMood = null) {
    const raw = String(text).toLowerCase();

    // Detect Hinglish / Hindi presence
    const hinglishMarkers = [
      'kya', 'hai', 'kaise', 'batao', 'chahiye', 'mujhe', 'hum', 'thak', 'bohot', 'karna',
      'shanti', 'sukoon', 'dost', 'bhai', 'ghoomna', 'kaha', 'sasta', 'acha', 'acchi',
      'paisa', 'khana', 'kharcha', 'jaana', 'plz', 'plan'
    ];
    const isHinglish = hinglishMarkers.some((word) => raw.includes(word));

    // If user explicitly picked a valid mood, respect that with full confidence
    if (preferredMood && MOOD_DEFINITIONS[preferredMood]) {
      return {
        detectedMood: MOOD_DEFINITIONS[preferredMood],
        isHinglish,
        confidence: 0.98,
        isAutoDetected: false
      };
    }

    // Score each mood based on keyword matches & emotional cues
    let bestMood = MOOD_DEFINITIONS.relaxed;
    let highestScore = 0;

    Object.values(MOOD_DEFINITIONS).forEach((def) => {
      let score = 0;
      def.keywords.forEach((keyword) => {
        if (raw.includes(keyword)) {
          score += keyword.includes(' ') ? 3 : 1.5;
        }
      });

      if (score > highestScore) {
        highestScore = score;
        bestMood = def;
      }
    });

    const confidence = highestScore > 0 ? Math.min(0.95, 0.5 + highestScore * 0.15) : 0.65;

    return {
      detectedMood: bestMood,
      isHinglish,
      confidence: Number(confidence.toFixed(2)),
      isAutoDetected: true
    };
  }

  /**
   * Generates tailored system prompt instructions matching the user's mood
   */
  getMoodSystemPrompt(moodDef, isHinglish = false) {
    const langInstruction = isHinglish
      ? 'The user speaks Hinglish/Hindi. Respond in warm, respectful, natural conversational Hinglish (Hindi written in Latin alphabet with English travel keywords) like an authentic local travel buddy.'
      : 'Respond in engaging, expressive English matching the required emotional vibe.';

    return `
[EMOTIONAL MOOD CALIBRATION]
Detected User Mood: ${moodDef.label} ${moodDef.emoji}
Vibe: ${moodDef.vibe}
Persona: ${moodDef.toneName}
Language Tone: ${langInstruction}

Mood Guidelines:
- Acknowledge and empathize with how the user is feeling in your very first sentence.
- If user is Stressed/Burned Out: Speak softly, offer comfort, recommend peaceful spots away from city honking (pine forests, peaceful ghats, tea estates, quiet boutique stays).
- If user is Adventurous: Match their adrenaline! Use enthusiastic language, highlight active outdoor challenges, rapids, hikes, and viewpoints.
- If user is Romantic: Paint evocative, cozy pictures (candlelit rooftop dinners, quiet sunset walks, private houseboats).
- If user is Budget-Conscious: Be a trusted, frugal advisor sharing actionable hacks to save money without compromising on authentic fun.
- If user is Spiritual: Be reverent, mindful, and culturally deep, highlighting sacred timing (early morning Aarti, sacred bells, peaceful temple corridors).
- Include 2-3 specific, authentic Indian location recommendations that directly cater to this emotional state.
`;
  }

  /**
   * Generate mood-tuned demo chat response when running offline or without OpenAI API key
   */
  generateMoodTunedResponse(text, context = {}, moodAnalysis) {
    const { detectedMood, isHinglish } = moodAnalysis;
    const dest = context.destination || 'India';
    const query = text.toLowerCase();

    // 1. Stressed / Burnout
    if (detectedMood.id === 'stressed') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Take A Deep Breath Dost — Let's Reset Your Mind 🌿

Aisa lag raha hai aap bohot time se nonstop kaam aur stress se guzar rahe ho. Sabse pehle, ek gehri saans lijiye. Aapko concrete jungle aur emails se dur **ekdum shant, sukoon wali jagah** ki zaroorat hai.

Mera recommendation for complete mental detox:

* **Munnar & Wayanad (Kerala)**: Chaaro taraf hari-bhari tea plantations, subah ki thandi dhundh (mist), aur fresh eucalyptus hawa. Yaha ek quiet homestay me chai ki chuski lijiye.
* **Jibhi & Tirthan Valley (Himachal)**: Manali ki bheed-bhaad se 60 km dur ek secret river valley. Pine trees ke beech wooden cottage me baithkar behti nadi ki aawaz suniye.
* **Assi Ghat Sunrise (Varanasi)**: Subah 5:30 AM peaceful boat ride jab poora shehar so raha hota hai. Dil ko ajeeb sa sukoon milta hai.

Aap bataiye, aapko **thandi pahadi shanti** pasand aayegi ya **samundar ki lahero wali aawaz**?`;
      }

      return `### ${detectedMood.emoji} Take A Deep Breath — Your Mind Needs A Gentle Reset 🌿

I sense you’ve been carrying a lot of weight and running on empty lately. Let’s put deadlines on hold. What you need right now is not a rushed sightseeing marathon, but a **gentle, peaceful sanctuary** where time slows down.

Here are 3 restorative getaways designed for complete mental renewal:

* **Tirthan Valley & Jibhi (Himachal Pradesh)**: Away from crowded hill resorts, this pine-fringed Himalayan valley lets you wake up to the rhythmic sound of trout streams and cedar woods.
* **Munnar Tea Hills (Kerala)**: Wake up inside sea-of-green tea estates wrapped in cool morning mist, savoring fresh organic cardamom tea with zero traffic noise.
* **Tapovan & Shivpuri (Rishikesh)**: Relax by the white-sand riverbanks of the upper Ganges with gentle morning yoga sessions and peaceful Himalayan sunsets.

Would you prefer a **crisp mountain sanctuary** or a **warm, quiet coastal retreat** to recharge your batteries?`;
    }

    // 2. Adventurous / Thrill
    if (detectedMood.id === 'adventurous') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Chalo Josh Badhate Hain! Time for Real Adrenaline ⚡

Ye hui na baat! Agar dil me thrilling adventure ka craving hai, toh typical tourist spots chhodte hain aur seedha action pe aate hain:

* **Rishikesh River Rafting & Cliff Jumping**: Marine Drive se Shivpuri tak Grade 3 & 4 rapids (The Wall, Roller Coaster) me dosti ke saath paddle maarna aur 30-feet cliff se Ganges me jump!
* **Spiti Valley High-Pass Expedition**: Kunzum Pass aur Chandratal Lake ki treacherous roads pe off-roading. Asia ka highest post office (Hikkim) explore kijiye.
* **Bir Billing Paragliding**: World ke 2nd highest paragliding takeoff point se 8,000 feet ki height pe Dhauladhar ranges ke upar uddiye.
* **Goa Deep Scuba & Water Sports**: Grande Island pe scuba diving aur evening cliff sunset parties.

Bataiye, **rafting aur mountains** ka plan banaye ya **scuba diving aur beach adventure**?`;
      }

      return `### ${detectedMood.emoji} High-Octane Thrills Await! Let’s Pump That Adrenaline ⚡

Now that’s the spirit! If you’re hungry for real excitement, forget sedentary sightseeing—we’re planning an action-packed expedition:

* **Rishikesh White-Water Rapids**: Tackle fierce Grade 3+ rapids like *Roller Coaster* and *Golf Course*, followed by a 30-foot cliff jump into the emerald Ganges.
* **Spiti Valley Motorcycle / 4x4 Trail**: Navigate the rugged moonscapes of Spiti across Rohtang and Kunzum Pass, camping beneath the Milky Way at Chandratal Lake.
* **Bir Billing Paragliding**: Launch from 8,000 feet above sea level at the world's second-highest paragliding site with panoramic views of snow-capped Dhauladhar peaks.
* **Meghalaya Caving & Living Root Bridges**: Trek down 3,000 stone steps to the Double Decker Root Bridge in Cherrapunji and explore wild limestone caves.

Are you leaning towards **whitewater rapids & trekking**, or **high-altitude motorbiking**?`;
    }

    // 3. Romantic / Cozy
    if (detectedMood.id === 'romantic') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Pyar Bhare Lamhe — The Ultimate Romantic Escape 💖

Wah! Apne special partner ke saath travel karna life ki sabse khoobsurat yaadon me se ek hota hai. Aisi jagah chahiye jaha crowd kam ho aur romance har hawa ke jhonke me mehsoos ho:

* **Udaipur (City of Lakes)**: Lake Pichola ke kinare candlelit dinner, Jagmandir Palace boat cruise, aur sunset me haveli ke rooftop se royal lights dekhna.
* **Alleppey Private Houseboat (Kerala)**: Sirf aap dono ek traditional thatched kettuvalam me, narrow backwaters ke beech coconut palm groves me float karte hue, fresh South Indian dinner ke saath.
* **Coorg Apple & Coffee Cottages**: Karnataka ke Western Ghats me private estate cottage jaha subah fireplace ki garmahat aur coffee ki mehak ho.
* **South Goa (Palolem / Agonda)**: North Goa ke shor-sharabe se dur, private clifftop cottages with private beach access.

Aapko **royal heritage & candlelit lakes** pasand aayenge ya **misty coffee hills**?`;
      }

      return `### ${detectedMood.emoji} Intimate Escapes Crafted For Two 💖

Traveling with the person you love creates memories that last a lifetime. You deserve intimate settings with spellbinding views, quiet corners, and candlelight:

* **Udaipur (The Venice of the East)**: Reserve a candlelit rooftop table overlooking Lake Pichola with the illuminated City Palace reflecting in the tranquil waters.
* **Alleppey Backwater Houseboat (Kerala)**: Cruise leisurely through serene emerald lagoons on your private luxury *Kettuvallam*, dining on freshly prepared coastal meals as the sun sets.
* **Coorg Coffee Estate Cottages (Karnataka)**: Cozy up beside a crackling hearth in a private boutique cottage enveloped by fragrant coffee bushes and misty waterfalls.
* **Agonda & Butterfly Beach (South Goa)**: Unwind on quiet crescent sands with serene dolphin boat trips and beachfront twilight dining far from commercial crowds.

Would you prefer **royal palace dining by the lake** or a **secluded coastal bungalow**?`;
    }

    // 4. Spiritual / Soulful
    if (detectedMood.id === 'spiritual') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Har Har Mahadev! Spiritual Peace & Divine Vibes 🕉️

Dil aur aatma ko saaf karne ke liye Bharat ki pavitra bhoomi se behtar koi jagah nahi hai. Yaha har ghantiyan aur dhoop-deep aatma ko shanti dete hain:

* **Kashi (Varanasi)**: Subah 5 baje Assi Ghat pe Vedic chants aur sitar vadana (Subah-e-Banaras). Shaam ko Dashashwamedh Ghat pe Maha Aarti ka divya anubhav.
* **Golden Temple (Amritsar)**: Amrit Sarovar ke kinare 24 ghante gurbani kirtan ki dhun aur Guru ka pavitra Langar. Yaha aakar mann ka saara ahankaar shant ho jata hai.
* **Rishikesh Parmarth Niketan**: Maa Ganga ke tat par shaam ki shant aarti aur swachh dhyan (meditation) sadhana.
* **Madurai Meenakshi Amman**: 2,500 saal purana divya shakti peeth jaha ke 14 gopuram aur Hall of 1000 Pillars adbhut shakti ka aabhas karate hain.

Aap kis pavitra teerth ya shant aashram ki taraf aakarshit ho rahe hain?`;
      }

      return `### ${detectedMood.emoji} Soulful Sanctuaries & Divine Harmony 🕉️

India’s spiritual heartlands offer profound stillness that quiets the mind and elevates the spirit. Here are the most grounding sacred experiences:

* **Varanasi (Kashi)**: Witness *Subah-e-Banaras* at Assi Ghat with dawn Vedic chanting, followed by the evening brass-lamp Maha Aarti at Dashashwamedh Ghat.
* **The Golden Temple (Harmandir Sahib, Amritsar)**: Sit beside the shimmering Amrit Sarovar as soul-stirring live Gurbani plays, and experience the selfless service of the community Langar.
* **Rishikesh Ashrams & Ganga Aarti**: Partake in twilight prayer ceremonies at Parmarth Niketan and meditate along the pristine upper shores of the holy river.
* **Madurai Meenakshi Amman Temple**: Walk through the monumental stone courtyards of this ancient Dravidian marvel, filled with devotional incense and sacred architecture.

Are you seeking **introspective riverfront meditation** or a **historic temple pilgrimage**?`;
    }

    // 5. Budget / Frugal
    if (detectedMood.id === 'budget') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Pocket-Friendly Travel Hacks — Mast Ghumo, Kam Kharcho! 💸

Chinta bilkul mat kijiye dost! Travel karne ke liye lakhon rupaye nahi, bas smart planning chahiye. ₹1,500 se ₹2,500 per day me king-size trip plan ho sakta hai:

* **Stay in Hostels (₹500 - ₹900/night)**: Zostel, goSTOPS, ya local homestays me clean bunk beds, free high-speed Wi-Fi, aur fellow backpackers ke saath community vibes milti hai.
* **Indian Railways Sleeper / 3AC**: Vande Bharat ya overnight express trains se travel kijiye—hotel ka ek raat ka kharcha bhi bachega aur ticket bhi sasta hoga.
* **Legendary Street Food Trails (₹200 - ₹350/day)**: Bade fancy restaurants ke bajaye iconic local eateries try kijiye—Jaipur ka LMB kachori, Varanasi ka Blue Lassi, Delhi ka Chandni Chowk paranthas.
* **Free & Low-Cost Heritage**: Most UNESCO ghats, gardens, and city walks require zero entry fee or under ₹50 for Indian citizens via online ASI booking.

Aapka target budget kitna hai (e.g. ₹5,000 ya ₹10,000) aur kitne din ke liye ghumna chahte hain?`;
      }

      return `### ${detectedMood.emoji} The Smart Backpacker’s Guide — Maximum Travel, Minimum Spend 💸

You don’t need a fortune to experience the magic of India. With smart logistics, you can travel comfortably for ₹1,500 – ₹2,500 per day:

* **Social Hostels (₹500 – ₹900/night)**: Book clean, vibrant dorms at Zostel or goSTOPS with community kitchens, rooftop cafes, and free walking tours.
* **Overnight Train Journeys**: Take overnight sleeper or 3-tier AC trains via IRCTC—saving you the cost of a hotel room while covering major distances.
* **Street-Side Culinary Gems (₹300/day)**: Skip overpriced tourist cafes for the authentic institutions where locals eat—fresh kulhad chai, piping hot dosas, and fragrant regional thalis.
* **ASI Online Passes**: Book tickets online at ASI monument portals for a 10% discount and skip physical ticket counter queues.

What is your total target budget and how many days are you planning to explore?`;
    }

    // 6. Foodie / Flavor
    if (detectedMood.id === 'foodie') {
      if (isHinglish) {
        return `### ${detectedMood.emoji} Lazeez Zaika — Bharat Ka Swadisht Food Trail 🍕

Aapne bilkul sahi jagah sawal pucha hai! India ka har 100 kilometer par swaad aur masala badal jata hai:

* **Lucknow (Nawabi Dastarkhwan)**: Tunday Kababi ke melt-in-mouth Galouti kebabs with Mughlai paranthe, aur Raheem's ki Nihari-Kulcha.
* **Amritsar (Punjabi Swad)**: Kesar Da Dhaba ki 12-ghante slow-cooked Dal Makhani, Bhai Kulwant Singh ke crispy Amritsari Kulche, aur Ahuja ki thick Malai Lassi.
* **Kolkata (City of Joy & Street Treats)**: Nizam's ke original Kathi rolls, Dacres Lane street stew, Flurys tearoom pastries, aur KC Das ke rasgulle.
* **Old Delhi (Chandni Chowk)**: Natraj ke Dahi Bhalle, Daulat ki Chaat (winter special), Karim's mutton korma, aur Giani's Rabri Falooda.

Aapko **spicy street food & kebabs** pasand hain ya **authentic pure-veg regional thalis**?`;
      }

      return `### ${detectedMood.emoji} A Culinary Odyssey Across India’s Flavor Capitals 🍕

Indian gastronomy is an extraordinary world of spices, slow-cooking traditions, and iconic street stalls:

* **Lucknow (The Royal Nawabi Table)**: Taste legendary Galouti kebabs that melt effortlessly on your tongue, paired with saffron sheermal and slow-cooked mutton Nihari.
* **Amritsar (The Heart of Punjab)**: Savor clay-oven smoked Amritsari Kulchas stuffed with spiced potatoes and paneer, served with fresh churned white butter and thick lassi.
* **Old Delhi (Chandni Chowk Heritage)**: Wander through 300-year-old food lanes for crispy jalebis at Dariba Kalan, spiced aloo chaat, and Mughal-era tandoori kebabs.
* **Kolkata (Bengal's Connoisseur Scene)**: Bite into flaky Nizam's Kathi rolls, spicy phuchkas, and warm, delicate Chenna sweets like sandesh and rasgulla.

Are you in the mood for **savory street kebabs & biryanis** or **authentic vegetarian royal thalis**?`;
    }

    // 7. Relaxed / Chill default
    if (isHinglish) {
      return `### ${detectedMood.emoji} Chill Vibes Only — Slow Travel In India 😌

Bilkul sukoon se ghumte hain, koi jaldi nahi hai! Slow travel ka maza hi alag hota hai jaha aap har lamhe ko enjoy kar sako:

* **Pondicherry French Quarter (White Town)**: Mustard-yellow colonial villas me slow cycling kijiye, chic cafes me croissant aur espresso lijiye, aur Promenade beach pe shaam ki walk.
* **South Goa (Palolem / Agonda)**: Beach shack me baithkar sea breeze enjoy kijiye, fresh coconut water pijiye, aur hammock me book padhiye.
* **Gokarna (Om Beach & Kudle)**: Goa se zyada shant aur scenic, jaha aap beach trekking aur sunset watching aaram se kar sakte hain.

Aapko **beaches pe chill karna** pasand hai ya **peaceful mountain village** me baithna?`;
    }

    return `### ${detectedMood.emoji} Unhurried Journeys & Laid-Back Vibes 😌

True vacation means having zero schedules and letting the day unfold at your own gentle pace:

* **Pondicherry French Quarter**: Rent a vintage bicycle to explore vibrant pastel-yellow boulevards, sip single-origin coffee in courtyard cafes, and stroll along the seaside Promenade.
* **South Goa (Agonda & Cola Beach)**: Spend languid afternoons swinging in a beachside hammock, listening to Arabian Sea swells and enjoying fresh grilled seafood.
* **Kudle Beach (Gokarna)**: A tranquil coastal town dotted with clifftop viewpoints, yoga cafes, and peaceful golden sands far away from commercial bustle.

Would you prefer **lounging by a tranquil southern beach** or **relaxing in a serene mountain cafe**?`;
  }
}

export const moodEngineService = new MoodEngineService();
export default moodEngineService;
