/**
 * Places Service - provides real OpenStreetMap Nominatim & Geoapify integration
 * with Indian geographic filtering, deduplication, and rich demo fallback.
 */
import config from '../config/index.js';
import geoapifyService from './geoapifyService.js';

export const normalizeCategory = (cat) => {
  if (!cat) return 'Attractions';
  const c = String(cat).toLowerCase().trim();
  if (['hotel', 'hotels', 'resort', 'stay', 'homestay', 'hostel', 'lodging'].includes(c)) return 'Hotels';
  if (['restaurant', 'restaurants', 'food', 'cafe', 'dining', 'eatery', 'bar'].includes(c)) return 'Restaurants';
  if (['temple', 'temples', 'spiritual', 'sacred site', 'ghat', 'gurdwara', 'mosque', 'church', 'shrine'].includes(c)) return 'Temples';
  if (['activity', 'activities', 'safari', 'rafting', 'adventure', 'tour', 'trek', 'sports', 'park', 'park & leisure', 'nature', 'nature & adventure', 'entertainment', 'garden'].includes(c)) return 'Activities';
  if (['attraction', 'attractions', 'historic sight', 'viewpoint', 'monument', 'museum', 'sight', 'heritage', 'palace', 'fort', 'destination'].includes(c)) return 'Attractions';
  return cat.charAt(0).toUpperCase() + cat.slice(1);
};

export const matchPlaceCategory = (placeCat, reqCat) => {
  if (!reqCat || reqCat.toLowerCase() === 'all') return true;
  if (!placeCat) return false;
  const p = normalizeCategory(placeCat);
  const r = normalizeCategory(reqCat);
  return p.toLowerCase() === r.toLowerCase();
};

export const DEMO_PLACES = [
  // Hotels
  {
    id: 'demo-hotel-1',
    name: 'Taj Lake Palace Udaipur',
    category: 'Hotels',
    city: 'Udaipur',
    description: '[Demo Data] Iconic luxury hotel floating on Lake Pichola with breathtaking royal architecture.',
    lat: 24.5753,
    lng: 73.6806,
    location: { lat: 24.5753, lng: 73.6806 },
    address: 'Pichola, Udaipur, Rajasthan 313001',
    rating: 4.9,
    reviewsCount: 840,
    price: 28000,
    priceLevel: '$$$$',
    amenities: ['Lake View', 'Spa', 'Royal Dining', 'Heritage Boat Transfer', 'Pool'],
    priceRange: '₹₹₹₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.tajhotels.com',
    demoData: true
  },
  {
    id: 'demo-hotel-2',
    name: 'The Oberoi Amarvilas Agra',
    category: 'Hotels',
    city: 'Agra',
    description: '[Demo Data] Unmatched views of the Taj Mahal just 600 meters away with Mughal palace-inspired courtyards.',
    lat: 27.1683,
    lng: 78.0494,
    location: { lat: 27.1683, lng: 78.0494 },
    address: 'Taj East Gate Road, Agra, Uttar Pradesh 282001',
    rating: 4.9,
    reviewsCount: 920,
    price: 32000,
    priceLevel: '$$$$',
    amenities: ['Taj Mahal View', 'Luxury Spa', 'Fine Dining', 'Infinity Pool', 'Butler Service'],
    priceRange: '₹₹₹₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.oberoihotels.com',
    demoData: true
  },
  {
    id: 'demo-hotel-3',
    name: 'Hotel & Spa Ganga Riviera Varanasi',
    category: 'Hotels',
    city: 'Varanasi',
    description: '[Demo Data] Serene riverfront boutique stay with yoga decks and Ganga aarti views.',
    lat: 25.3015,
    lng: 83.0076,
    location: { lat: 25.3015, lng: 83.0076 },
    address: 'Assi Ghat Road, Varanasi, Uttar Pradesh 221005',
    rating: 4.6,
    reviewsCount: 310,
    price: 4500,
    priceLevel: '$$$',
    amenities: ['Ganga View', 'Ayurvedic Spa', 'Vegetarian Kitchen', 'Yoga Terrace'],
    priceRange: '₹₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://example.com/ganga-riviera',
    demoData: true
  },
  {
    id: 'demo-hotel-4',
    name: 'Radisson Blu Jaipur',
    category: 'Hotels',
    city: 'Jaipur',
    description: '[Demo Data] Modern premium hotel close to Jaipur international airport with rooftop dining.',
    lat: 26.8524,
    lng: 75.8054,
    location: { lat: 26.8524, lng: 75.8054 },
    address: 'Tonk Road, Durgapura, Jaipur, Rajasthan 302018',
    rating: 4.5,
    reviewsCount: 680,
    price: 5500,
    priceLevel: '$$$',
    amenities: ['Rooftop Pool', 'Fitness Center', 'Multi-cuisine Dining', 'Conference Facilities'],
    priceRange: '₹₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.radissonhotels.com',
    demoData: true
  },
  {
    id: 'demo-hotel-5',
    name: 'Backpacker Hostel Rishikesh',
    category: 'Hotels',
    city: 'Rishikesh',
    description: '[Demo Data] Vibrant community hostel by the Himalayan foothills, popular with digital nomads and rafters.',
    lat: 30.1311,
    lng: 78.3245,
    location: { lat: 30.1311, lng: 78.3245 },
    address: 'Tapovan, Rishikesh, Uttarakhand 249192',
    rating: 4.7,
    reviewsCount: 420,
    price: 850,
    priceLevel: '$',
    amenities: ['High-speed Wi-Fi', 'Cafe', 'Common Room', 'River Rafting Desk', 'Bonfire Area'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://example.com/rishikesh-hostel',
    demoData: true
  },

  // Restaurants
  {
    id: 'demo-rest-1',
    name: "Karim's Delhi",
    category: 'Restaurants',
    city: 'Delhi',
    description: '[Demo Data] Historic Mughal culinary treasure established in 1913 near Jama Masjid, famed for kebabs and mutton korma.',
    lat: 28.6507,
    lng: 77.2334,
    location: { lat: 28.6507, lng: 77.2334 },
    address: '16 Gali Kababian, Jama Masjid, Old Delhi, Delhi 110006',
    rating: 4.6,
    reviewsCount: 1540,
    price: 650,
    priceLevel: '$$',
    amenities: ['Mughlai Specialties', 'Authentic Tandoor', 'Historic Ambiance'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://karimhoteldelhi.com',
    demoData: true
  },
  {
    id: 'demo-rest-2',
    name: 'Indian Coffee House Kolkata',
    category: 'Restaurants',
    city: 'Kolkata',
    description: '[Demo Data] Legendary intellectual hub on College Street where poets, students, and thinkers gather for filter coffee and cutlets.',
    lat: 22.5744,
    lng: 88.3629,
    location: { lat: 22.5744, lng: 88.3629 },
    address: '15 Bankim Chatterjee St, College Square, Kolkata, West Bengal 700073',
    rating: 4.5,
    reviewsCount: 980,
    price: 200,
    priceLevel: '$',
    amenities: ['Heritage Cafe', 'Filter Coffee', 'Literary Atmosphere', 'Budget Friendly'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://example.com/indian-coffee-house-kolkata',
    demoData: true
  },
  {
    id: 'demo-rest-3',
    name: 'Shree Thaker Bhojanalay Mumbai',
    category: 'Restaurants',
    city: 'Mumbai',
    description: '[Demo Data] Celebrated authentic Gujarati and Rajasthani thali institution serving grand spreads since 1945.',
    lat: 18.9502,
    lng: 72.8286,
    location: { lat: 18.9502, lng: 72.8286 },
    address: '31 Dadiseth Agiary Lane, Kalbadevi, Mumbai, Maharashtra 400002',
    rating: 4.8,
    reviewsCount: 1120,
    price: 750,
    priceLevel: '$$',
    amenities: ['Unlimited Thali', 'Pure Vegetarian', 'Traditional Service', 'Heritage'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://example.com/shree-thaker-bhojanalay',
    demoData: true
  },
  {
    id: 'demo-rest-4',
    name: 'Blue Lassi Varanasi',
    category: 'Restaurants',
    city: 'Varanasi',
    description: '[Demo Data] World-famous 80-year-old narrow-alley curd haven whipping up exotic fruit lassis in earthen kulhads.',
    lat: 25.3117,
    lng: 83.0135,
    location: { lat: 25.3117, lng: 83.0135 },
    address: 'Bangali Tola, Manikarnika Ghat Lane, Varanasi, UP 221001',
    rating: 4.7,
    reviewsCount: 890,
    price: 150,
    priceLevel: '$',
    amenities: ['Traditional Kulhad Lassi', 'Fruit Blends', 'Photo Wall Heritage'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://example.com/blue-lassi-varanasi',
    demoData: true
  },

  // Attractions
  {
    id: 'demo-attr-1',
    name: 'Taj Mahal',
    category: 'Attractions',
    city: 'Agra',
    description: '[Demo Data] UNESCO World Heritage monument of white marble love built by Emperor Shah Jahan on the banks of Yamuna.',
    lat: 27.1751,
    lng: 78.0421,
    location: { lat: 27.1751, lng: 78.0421 },
    address: 'Dharmapuri, Forest Colony, Tajganj, Agra, Uttar Pradesh 282001',
    rating: 4.9,
    reviewsCount: 3500,
    price: 250,
    priceLevel: '$',
    amenities: ['Audio Guide', 'Wheelchair Access', 'Gardens', 'Photography Spots'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.tajmahal.gov.in',
    demoData: true
  },
  {
    id: 'demo-attr-2',
    name: 'Jaipur City Palace',
    category: 'Attractions',
    city: 'Jaipur',
    description: '[Demo Data] Stately complex of courtyards, gardens, and palaces blending Rajput, Mughal, and European architecture.',
    lat: 26.9258,
    lng: 75.8236,
    location: { lat: 26.9258, lng: 75.8236 },
    address: 'Tulsi Marg, Gangori Bazaar, J.D.A. Market, Jaipur, Rajasthan 302002',
    rating: 4.7,
    reviewsCount: 1650,
    price: 300,
    priceLevel: '$',
    amenities: ['Museum', 'Art Gallery', 'Royal Courtyards', 'Guided Tours'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.royaljaipur.in',
    demoData: true
  },
  {
    id: 'demo-attr-3',
    name: 'Varanasi Ghats',
    category: 'Attractions',
    city: 'Varanasi',
    description: '[Demo Data] Continuous chain of stone ghats along the sacred Ganges river with morning boat rides and Ganga Aarti at Dashashwamedh.',
    lat: 25.3076,
    lng: 83.0107,
    location: { lat: 25.3076, lng: 83.0107 },
    address: 'Dashashwamedh Ghat, Varanasi, Uttar Pradesh 221001',
    rating: 4.9,
    reviewsCount: 2800,
    price: 0,
    priceLevel: '$',
    amenities: ['Boat Rides', 'Evening Aarti', 'Cultural Walks', 'Sunrise Viewpoints'],
    priceRange: 'Free',
    imageUrl: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://varanasi.nic.in',
    demoData: true
  },
  {
    id: 'demo-attr-4',
    name: 'Kerala Backwaters',
    category: 'Attractions',
    city: 'Alleppey',
    description: '[Demo Data] Serene network of interconnected canals, rivers, and lakes fringed with palms, navigated by traditional kettuvallam houseboats.',
    lat: 9.4981,
    lng: 76.3388,
    location: { lat: 9.4981, lng: 76.3388 },
    address: 'Vembanad Lake, Alleppey, Kerala 688001',
    rating: 4.8,
    reviewsCount: 1200,
    price: 4500,
    priceLevel: '$$$',
    amenities: ['Houseboat Cruises', 'Village Tours', 'Ayurveda', 'Bird Watching'],
    priceRange: '₹₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://www.keralatourism.org',
    demoData: true
  },
  {
    id: 'demo-attr-5',
    name: 'Rishikesh River Rafting',
    category: 'Activities',
    city: 'Rishikesh',
    description: '[Demo Data] Thrilling white water rapids on the holy Ganges ranging from Shivpuri to Rishikesh with cliff jumping.',
    lat: 30.1264,
    lng: 78.3182,
    location: { lat: 30.1264, lng: 78.3182 },
    address: 'Badrinath Road, Shivpuri, Rishikesh, Uttarakhand 249192',
    rating: 4.8,
    reviewsCount: 2100,
    price: 1200,
    priceLevel: '$$',
    amenities: ['Certified Guides', 'Safety Gear', 'Cliff Jumping', 'Camp Access'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1530866495561-507c9faab2ed?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://uttarakhandtourism.gov.in',
    demoData: true
  },
  {
    id: 'demo-attr-6',
    name: 'Hampi Ruins',
    category: 'Attractions',
    city: 'Hampi',
    description: '[Demo Data] Vast boulder-strewn UNESCO landscape of the Vijayanagara Empire with monolithic temples and stone chariots.',
    lat: 15.335,
    lng: 76.46,
    location: { lat: 15.335, lng: 76.46 },
    address: 'Hampi, Vijayanagara District, Karnataka 583239',
    rating: 4.8,
    reviewsCount: 950,
    price: 40,
    priceLevel: '$',
    amenities: ['Bicycle Rentals', 'Sunset Points', 'Archeological Museum', 'Rock Formations'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1600100397608-f010e42106ca?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://karnatakatourism.org',
    demoData: true
  },

  // Temples
  {
    id: 'demo-temple-1',
    name: 'Meenakshi Amman Temple',
    category: 'Temples',
    city: 'Madurai',
    description: '[Demo Data] Architectural wonder featuring 14 towering gopurams encrusted with thousands of colorful mythological sculptures in Madurai.',
    lat: 9.9195,
    lng: 78.1193,
    location: { lat: 9.9195, lng: 78.1193 },
    address: 'Madurai Main, Madurai, Tamil Nadu 625001',
    rating: 4.9,
    reviewsCount: 1800,
    price: 0,
    priceLevel: '$',
    amenities: ['Hall of Thousand Pillars', 'Sacred Tank', 'Temple Museum', 'Traditional Puja'],
    priceRange: 'Free',
    imageUrl: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://maduraimeenakshi.hrce.tn.gov.in',
    demoData: true
  },
  {
    id: 'demo-temple-2',
    name: 'Golden Temple Amritsar (Harmandir Sahib)',
    category: 'Temples',
    city: 'Amritsar',
    description: '[Demo Data] Sacred Sikh gurdwara clad in pure gold foil, surrounded by the Amrit Sarovar and serving round-the-clock free Langar.',
    lat: 31.62,
    lng: 74.8765,
    location: { lat: 31.62, lng: 74.8765 },
    address: 'Golden Temple Road, Atta Mandi, Amritsar, Punjab 143006',
    rating: 5.0,
    reviewsCount: 4200,
    price: 0,
    priceLevel: '$',
    amenities: ['Langar Hall', 'Holy Sarovar', 'Spiritual Kirtan', 'Sikh History Museum'],
    priceRange: 'Free',
    imageUrl: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://sgpc.net',
    demoData: true
  },
  {
    id: 'demo-temple-3',
    name: 'Konark Sun Temple',
    category: 'Temples',
    city: 'Konark',
    description: '[Demo Data] 13th-century monumental sun chariot carved with 24 giant stone wheels pulled by seven mythical horses.',
    lat: 19.8876,
    lng: 86.0945,
    location: { lat: 19.8876, lng: 86.0945 },
    address: 'Konark, Puri District, Odisha 752111',
    rating: 4.7,
    reviewsCount: 1100,
    price: 40,
    priceLevel: '$',
    amenities: ['UNESCO World Heritage', 'Sound & Light Show', 'Architectural Marvel'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1620766182966-c6eb5ed2b788?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://odishatourism.gov.in',
    demoData: true
  },

  // Parks & Nature / Activities
  {
    id: 'demo-park-1',
    name: 'Ranthambore National Park',
    category: 'Activities',
    city: 'Sawai Madhopur',
    description: '[Demo Data] Legendary tiger reserve surrounding ancient ruins of the Ranthambore Fort in Rajasthan.',
    lat: 26.0173,
    lng: 76.5026,
    location: { lat: 26.0173, lng: 76.5026 },
    address: 'Sawai Madhopur, Rajasthan 322001',
    rating: 4.7,
    reviewsCount: 870,
    price: 1800,
    priceLevel: '$$',
    amenities: ['Tiger Safaris', 'Jungle Jeep Tours', 'Bird Sanctuary', 'Fort Treks'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1577971132992-61bbf4373159?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://ranthamborenationalpark.com',
    demoData: true
  },
  {
    id: 'demo-park-2',
    name: 'Jim Corbett National Park',
    category: 'Activities',
    city: 'Ramnagar',
    description: '[Demo Data] Oldest national park in India situated in the Himalayan foothills, rich in wild flora, leopards, and Bengal tigers.',
    lat: 29.53,
    lng: 78.7747,
    location: { lat: 29.53, lng: 78.7747 },
    address: 'Nainital District, Ramnagar, Uttarakhand 244715',
    rating: 4.7,
    reviewsCount: 1350,
    price: 2200,
    priceLevel: '$$',
    amenities: ['Forest Rest Houses', 'Jeep & Canter Safari', 'Elephant Viewing', 'River Walks'],
    priceRange: '₹₹',
    imageUrl: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://corbettnationalpark.in',
    demoData: true
  },
  {
    id: 'demo-park-3',
    name: 'Lodhi Garden Delhi',
    category: 'Attractions',
    city: 'Delhi',
    description: '[Demo Data] Beautiful 90-acre city park dotted with 15th-century Sayyid and Lodhi architectural tombs and walking paths.',
    lat: 28.5933,
    lng: 77.2197,
    location: { lat: 28.5933, lng: 77.2197 },
    address: 'Lodhi Road, New Delhi, Delhi 110003',
    rating: 4.6,
    reviewsCount: 1400,
    price: 0,
    priceLevel: '$',
    amenities: ['Jogging Tracks', 'Historical Monuments', 'Botanical Gardens', 'Free Entry'],
    priceRange: 'Free',
    imageUrl: 'https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://delhitourism.gov.in',
    demoData: true
  },
  {
    id: 'demo-park-4',
    name: 'Valley of Flowers National Park',
    category: 'Activities',
    city: 'Chamoli',
    description: '[Demo Data] High-altitude Himalayan valley renowned for endemic alpine flora blooms and picturesque mountain backdrop.',
    lat: 30.728,
    lng: 79.6053,
    location: { lat: 30.728, lng: 79.6053 },
    address: 'Chamoli District, Uttarakhand 246443',
    rating: 4.8,
    reviewsCount: 650,
    price: 150,
    priceLevel: '$',
    amenities: ['Trekking Trails', 'Floral Photography', 'Eco-tourism', 'Guided Botanical Walk'],
    priceRange: '₹',
    imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    externalUrl: 'https://uttarakhandtourism.gov.in',
    demoData: true
  }
];

function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export class PlacesService {
  /**
   * Search places using OpenStreetMap Nominatim (filtered to India, deduplicated, no fake ratings/prices/images)
   */
  async searchPlaces(query = 'India', category = null, limit = 20) {
    const qTerm = query ? String(query).trim() : 'India';
    const qLower = qTerm.toLowerCase();
    const isGeneralQuery = !qLower || qLower === 'india' || qLower === 'all' || qLower === 'nearby';
    const numericLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 50);

    // If it's a specific location search (not just general 'India'), try OSM Nominatim restricted to India
    if (!isGeneralQuery && qTerm.length > 2 && config.nodeEnv !== 'test') {
      try {
        const encodedQuery = encodeURIComponent(qTerm);
        const url = `https://nominatim.openstreetmap.org/search?q=${encodedQuery}&countrycodes=in&format=json&addressdetails=1&extratags=1&limit=${Math.min(numericLimit * 2, 40)}`;

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4500);

        const response = await fetch(url, {
          headers: {
            'User-Agent': 'TripNest-AI/1.0 (travel@tripnest.ai)'
          },
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            const seenKeys = new Set();
            const mapped = [];

            for (const item of data) {
              const lat = parseFloat(item.lat);
              const lng = parseFloat(item.lon);
              if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                continue;
              }

              // Strictly enforce India bounding/country code check
              const countryCode = String(item.address?.country_code || '').toLowerCase();
              if (countryCode && countryCode !== 'in') {
                continue;
              }

              const rawType = item.type || item.class || 'attraction';
              const normCat = normalizeCategory(rawType);
              if (!matchPlaceCategory(normCat, category)) {
                continue;
              }

              const name = (item.name || item.display_name.split(',')[0] || '').trim();
              const city = item.address?.city || item.address?.town || item.address?.village || item.address?.state_district || item.address?.state || '';
              if (!name) continue;

              // Deduplicate by normalized name + city or nearby coordinates
              const dedupKey = `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${city.toLowerCase()}`;
              const isDuplicateCoord = mapped.some(
                (existing) =>
                  existing.name.toLowerCase() === name.toLowerCase() &&
                  calculateDistanceKm(existing.lat, existing.lng, lat, lng) < 0.5
              );
              if (seenKeys.has(dedupKey) || isDuplicateCoord) continue;
              seenKeys.add(dedupKey);

              const wikiTag = item.extratags?.wikipedia || null;
              mapped.push({
                id: `osm-${item.place_id}`,
                name,
                category: normCat,
                city: city || 'India',
                state: item.address?.state || '',
                description: item.display_name,
                lat,
                lng,
                location: { lat, lng },
                address: item.display_name,
                rating: null,
                reviewsCount: null,
                price: null,
                priceLevel: null,
                amenities: [],
                priceRange: null,
                imageUrl: null,
                wikiHints: { wikipedia: wikiTag },
                externalUrl: `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`,
                demoData: false
              });

              if (mapped.length >= numericLimit) break;
            }

            if (mapped.length > 0) {
              // Enrich distinct Wikimedia images (never duplicate placeholder URLs)
              const enriched = await Promise.all(
                mapped.map(async (p) => {
                  const img = await geoapifyService.fetchWikimediaImage(p.name, p.city, p.wikiHints);
                  const { wikiHints, ...rest } = p;
                  return { ...rest, imageUrl: img || null };
                })
              );
              return enriched;
            }
          }
        }
      } catch (err) {
        // Nominatim timeout or network error, proceed to demo places fallback
      }
    }

    // Demo Data fallback with intelligent filtering
    const filtered = DEMO_PLACES.filter((p) => {
      const matchQuery =
        isGeneralQuery ||
        p.name.toLowerCase().includes(qLower) ||
        p.description.toLowerCase().includes(qLower) ||
        p.address.toLowerCase().includes(qLower) ||
        (p.city && p.city.toLowerCase().includes(qLower));

      const matchCat = matchPlaceCategory(p.category, category);
      return matchQuery && matchCat;
    });

    if (filtered.length > 0) {
      return filtered.slice(0, numericLimit);
    }

    // If query didn't match specific places, match just by category ONLY for general queries
    if (isGeneralQuery && category && category.toLowerCase() !== 'all') {
      const catMatches = DEMO_PLACES.filter((p) => matchPlaceCategory(p.category, category));
      if (catMatches.length > 0) return catMatches.slice(0, numericLimit);
    }

    return isGeneralQuery ? DEMO_PLACES.slice(0, numericLimit) : [];
  }

  /**
   * Get places near coordinates (strictly validates lat/lng, applies radius filter, uses Geoapify when configured)
   */
  async getNearbyPlaces(lat, lng, radius = 50000, category = null) {
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return [];
    }

    const radiusMeters = Math.min(Math.max(1000, Number(radius) || 50000), 100000);
    const radiusKm = radiusMeters / 1000;

    // Use live Geoapify Places when configured outside unit test mode (unless specifically filtering Hotels/Restaurants)
    const catNorm = category ? normalizeCategory(category) : 'All';
    const isTourismCategory = !category || ['All', 'Attractions', 'Activities', 'Temples'].includes(catNorm);

    if (geoapifyService.isConfigured() && config.nodeEnv !== 'test' && isTourismCategory) {
      try {
        const geoRes = await geoapifyService.getNearbyDestinations({
          lat: latNum,
          lon: lngNum,
          radius: Math.min(radiusMeters, 50000),
          limit: 16
        });
        if (Array.isArray(geoRes?.destinations) && geoRes.destinations.length > 0) {
          return geoRes.destinations
            .map((d) => ({
              id: d.id,
              name: d.name,
              category: d.category,
              city: d.city,
              state: d.state,
              description: d.description,
              lat: d.lat,
              lng: d.lng,
              location: { lat: d.lat, lng: d.lng },
              address: d.address,
              distance: d.distanceKm,
              distanceKm: d.distanceKm,
              rating: d.rating,
              reviewsCount: null,
              price: null,
              priceLevel: null,
              priceRange: null,
              imageUrl: d.imageUrl,
              demoData: d.source !== 'geoapify'
            }))
            .filter((p) => (p.distanceKm === null ? true : p.distanceKm <= radiusKm))
            .filter((p) => matchPlaceCategory(p.category, category));
        }
      } catch {
        // Fall through to local catalog radius filter
      }
    }

    // Filter demo places strictly within radius (or closest within 50km if none inside narrow radius)
    const withDistance = DEMO_PLACES.map((p) => {
      const dist = calculateDistanceKm(latNum, lngNum, p.lat, p.lng);
      return {
        ...p,
        distanceKm: dist,
        distance: Number(dist.toFixed(1))
      };
    })
      .filter((p) => matchPlaceCategory(p.category, category))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const withinRadius = withDistance.filter((p) => p.distanceKm <= Math.max(radiusKm, 25));
    return (withinRadius.length > 0 ? withinRadius : withDistance).slice(0, 15);
  }

  /**
   * Get place by ID
   */
  async getPlaceById(id) {
    const demoPlace = DEMO_PLACES.find((p) => p.id === id);
    if (demoPlace) {
      return demoPlace;
    }

    // Check cached Geoapify destinations if it's a geo-* ID
    if (id && id.startsWith('geo-')) {
      for (const entry of geoapifyService.placesCache.values()) {
        const list = entry?.value?.destinations || [];
        const match = list.find((d) => d.id === id);
        if (match) {
          return {
            ...match,
            location: { lat: match.lat, lng: match.lng },
            demoData: false
          };
        }
      }
    }

    // If it's an OSM ID, return structured info without invented ratings/prices
    if (id && id.startsWith('osm-')) {
      const osmId = id.replace('osm-', '');
      return {
        id,
        name: `Location #${osmId}`,
        category: 'Attractions',
        description: 'OpenStreetMap point of interest',
        lat: 20.5937,
        lng: 78.9629,
        location: { lat: 20.5937, lng: 78.9629 },
        address: 'India',
        rating: null,
        reviewsCount: null,
        price: null,
        priceLevel: null,
        amenities: [],
        priceRange: null,
        imageUrl: null,
        externalUrl: `https://www.openstreetmap.org/browse/node/${osmId}`,
        demoData: false
      };
    }

    return null;
  }
}

export const placesService = new PlacesService();
export default placesService;
