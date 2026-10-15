/**
 * Image API Service
 *
 * Provides real, high-resolution photography for Indian travel destinations,
 * heritage hotels, boutique stays, restaurants, temples, and attractions.
 * Combines Wikipedia / Wikimedia REST API with curated Unsplash Travel CDN.
 */

// In-memory cache for Wikipedia image API responses to prevent repeated queries
const imageCache = new Map();

// Curated verified photography for Indian destinations & hotels
export const CURATED_PLACE_IMAGES = {
  // Luxury & Boutique Hotels
  'taj lake palace': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
  'oberoi amarvilas': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
  'ganga riviera': 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=80',
  'radisson blu': 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=80',
  'backpacker hostel rishikesh': 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
  'heritage haveli': 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=1000&q=80',
  'baga seaside': 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
  'zostel': 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1000&q=80',
  'lake pichola royal': 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1000&q=80',
  'pine valley': 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=80',

  // Attractions & Monuments
  'taj mahal': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=80',
  'city palace': 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80',
  'assi ghat': 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80',
  'kerala backwaters': 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80',
  'river rafting': 'https://images.unsplash.com/photo-1533240332313-0db49b459ad6?auto=format&fit=crop&w=1000&q=80',
  'hampi': 'https://images.unsplash.com/photo-1600100397608-f010f443b7ec?auto=format&fit=crop&w=1000&q=80',
  'golden temple': 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1000&q=80',
  'amber fort': 'https://images.unsplash.com/photo-1609137144813-7d9921338f24?auto=format&fit=crop&w=1000&q=80',
  'hawa mahal': 'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=1000&q=80',
  'qutub minar': 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80',

  // Restaurants & Street Food
  'karim': 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
  'coffee house': 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=80',
  'blue lassi': 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1000&q=80',
  'thaker bhojanalay': 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=1000&q=80',

  // Cities
  'jaipur': 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80',
  'varanasi': 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80',
  'udaipur': 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1000&q=80',
  'goa': 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80',
  'kerala': 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80',
  'rishikesh': 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
  'agra': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=80',
  'manali': 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1000&q=80'
};

export const CATEGORY_FALLBACK_IMAGES = {
  hotels: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
  resort: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80',
  homestay: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1000&q=80',
  hostel: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
  restaurants: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
  attractions: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80',
  temples: 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1000&q=80',
  activities: 'https://images.unsplash.com/photo-1533240332313-0db49b459ad6?auto=format&fit=crop&w=1000&q=80'
};

/**
 * Fetch official photo from Wikipedia/Wikimedia REST API
 * @param {string} title
 * @returns {Promise<string|null>}
 */
export async function fetchWikipediaPhoto(title) {
  if (!title || typeof title !== 'string') return null;

  const cleanTitle = title
    .replace(/^\[Demo Data\]\s*/i, '')
    .replace(/\(.*?\)/g, '')
    .trim();

  if (imageCache.has(cleanTitle)) {
    return imageCache.get(cleanTitle);
  }

  try {
    const formatted = encodeURIComponent(cleanTitle.replace(/\s+/g, '_'));
    const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${formatted}`);
    if (response.ok) {
      const data = await response.json();
      const imageUrl = data.originalimage?.source || data.thumbnail?.source;
      if (imageUrl) {
        imageCache.set(cleanTitle, imageUrl);
        return imageUrl;
      }
    }
  } catch (err) {
    // Graceful fallback to curated Unsplash CDN
  }

  imageCache.set(cleanTitle, null);
  return null;
}

/**
 * Synchronous photo resolver that guarantees a stunning travel image for any place, hotel, or city
 * @param {Object|string} place
 * @param {string} [category]
 * @param {string} [city]
 * @returns {string} URL of high resolution travel photography
 */
export function getPlaceImageUrl(place, category = 'hotels', city = '') {
  let name = '';
  let cat = category;
  let loc = city;
  let existingUrl = '';

  if (typeof place === 'object' && place !== null) {
    name = place.name || '';
    cat = place.category || place.type || category;
    loc = place.city || place.address || city;
    existingUrl = place.imageUrl || '';
  } else if (typeof place === 'string') {
    name = place;
  }

  // 1. If place already has an Unsplash or Wikipedia image, use it!
  if (existingUrl && (existingUrl.startsWith('http://') || existingUrl.startsWith('https://'))) {
    return existingUrl;
  }

  const nameLower = (name || '').toLowerCase();
  const locLower = (loc || '').toLowerCase();
  const catLower = (cat || '').toLowerCase();

  // 2. Check curated place dictionary
  for (const [key, url] of Object.entries(CURATED_PLACE_IMAGES)) {
    if (nameLower.includes(key)) {
      return url;
    }
  }

  // 3. Check location match in curated images
  for (const [key, url] of Object.entries(CURATED_PLACE_IMAGES)) {
    if (locLower.includes(key)) {
      return url;
    }
  }

  // 4. Check category fallback
  for (const [key, url] of Object.entries(CATEGORY_FALLBACK_IMAGES)) {
    if (catLower.includes(key) || nameLower.includes(key)) {
      return url;
    }
  }

  // Default stunning Indian travel image
  return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80';
}

export default {
  getPlaceImageUrl,
  fetchWikipediaPhoto,
  CURATED_PLACE_IMAGES,
  CATEGORY_FALLBACK_IMAGES
};
