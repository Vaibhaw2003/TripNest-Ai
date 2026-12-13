import config from '../config/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { DEMO_PLACES } from './places.service.js';

export const GEOAPIFY_CATEGORIES = [
  'tourism.attraction',
  'tourism.sights',
  'tourism.attraction.viewpoint',
  'leisure.park',
  'natural.protected_area',
  'entertainment'
];

const PLACES_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const IMAGE_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_RADIUS_METERS = 100000;
const DEFAULT_RADIUS_METERS = 25000;
const DEFAULT_LIMIT = 16;

const IMAGE_STOPWORDS = new Set([
  'park', 'garden', 'gardens', 'lake', 'road', 'marg', 'street', 'nagar', 'colony',
  'phase', 'sector', 'block', 'hotel', 'temple', 'mandir', 'masjid', 'church', 'india',
  'city', 'town', 'near', 'view', 'point', 'viewpoint', 'chowk', 'bazar', 'bazaar', 'gate',
  'mahal', 'fort', 'palace', 'station', 'circle', 'bridge', 'square', 'plaza', 'center', 'centre'
]);

function isRelevantCommonsTitle(fileTitle = '', placeName = '') {
  const cleanTitle = String(fileTitle || '')
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase();

  if (!cleanTitle) return false;
  if (/\b(logo|icon|flag|map|diagram|coat[_\s]of[_\s]arms|seal|signature|emblem|poster|chart|location[_\s]map|locator|plan|layout)\b/i.test(cleanTitle)) {
    return false;
  }

  const tokens = String(placeName || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !IMAGE_STOPWORDS.has(w));

  // If place has distinctive tokens, require at least one in the Wikimedia file title
  if (tokens.length > 0) {
    return tokens.some((token) => cleanTitle.includes(token));
  }
  return true;
}

const KNOWN_CITIES = {
  varanasi: { city: 'Varanasi', state: 'Uttar Pradesh', country: 'India', lat: 25.3176, lon: 83.0062 },
  jaipur: { city: 'Jaipur', state: 'Rajasthan', country: 'India', lat: 26.9124, lon: 75.7873 },
  delhi: { city: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lon: 77.2090 },
  'new delhi': { city: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lon: 77.2090 },
  goa: { city: 'Panaji', state: 'Goa', country: 'India', lat: 15.4909, lon: 73.8278 },
  udaipur: { city: 'Udaipur', state: 'Rajasthan', country: 'India', lat: 24.5854, lon: 73.7125 },
  agra: { city: 'Agra', state: 'Uttar Pradesh', country: 'India', lat: 27.1751, lon: 78.0421 },
  rishikesh: { city: 'Rishikesh', state: 'Uttarakhand', country: 'India', lat: 30.0869, lon: 78.2676 },
  manali: { city: 'Manali', state: 'Himachal Pradesh', country: 'India', lat: 32.2432, lon: 77.1892 },
  kerala: { city: 'Kochi', state: 'Kerala', country: 'India', lat: 9.9312, lon: 76.2673 },
  kochi: { city: 'Kochi', state: 'Kerala', country: 'India', lat: 9.9312, lon: 76.2673 },
  alleppey: { city: 'Alappuzha', state: 'Kerala', country: 'India', lat: 9.4981, lon: 76.3388 },
  mumbai: { city: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lon: 72.8777 },
  kolkata: { city: 'Kolkata', state: 'West Bengal', country: 'India', lat: 22.5726, lon: 88.3639 },
  amritsar: { city: 'Amritsar', state: 'Punjab', country: 'India', lat: 31.6340, lon: 74.8723 },
  hampi: { city: 'Hampi', state: 'Karnataka', country: 'India', lat: 15.3350, lon: 76.4600 },
  darjeeling: { city: 'Darjeeling', state: 'West Bengal', country: 'India', lat: 27.0410, lon: 88.2663 },
  meerut: { city: 'Meerut', state: 'Uttar Pradesh', country: 'India', lat: 28.9845, lon: 77.7064 },
  bengaluru: { city: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lon: 77.5946 },
  bangalore: { city: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lon: 77.5946 },
  hyderabad: { city: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lon: 78.4867 },
  chennai: { city: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lon: 80.2707 },
  shimla: { city: 'Shimla', state: 'Himachal Pradesh', country: 'India', lat: 31.1048, lon: 77.1734 },
  madurai: { city: 'Madurai', state: 'Tamil Nadu', country: 'India', lat: 9.9252, lon: 78.1198 }
};

function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null;
  }
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

function formatCategoryBadge(categories = []) {
  const joined = (Array.isArray(categories) ? categories : [categories]).join(' ').toLowerCase();
  if (joined.includes('viewpoint')) return 'Viewpoint';
  if (joined.includes('sights') || joined.includes('monument') || joined.includes('memorial') || joined.includes('fort') || joined.includes('palace') || joined.includes('castle')) {
    return 'Historic Sight';
  }
  if (joined.includes('religion') || joined.includes('temple') || joined.includes('place_of_worship')) return 'Sacred Site';
  if (joined.includes('leisure.park') || joined.includes('garden') || joined.includes('park')) return 'Park & Leisure';
  if (joined.includes('natural')) return 'Nature';
  if (joined.includes('entertainment') || joined.includes('museum') || joined.includes('zoo')) return 'Entertainment';
  if (joined.includes('attraction') || joined.includes('tourism')) return 'Attraction';
  return 'Destination';
}

function extractReliableRating(props = {}) {
  const candidates = [
    props.rating,
    props.datasource?.raw?.rating,
    props.datasource?.raw?.stars
  ];
  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== '') {
      const num = Number(candidate);
      if (Number.isFinite(num) && num > 0 && num <= 5) {
        return Number(num.toFixed(1));
      }
    }
  }
  return null;
}

export class GeoapifyService {
  constructor() {
    this.placesCache = new Map();
    this.geocodeCache = new Map();
    this.imageCache = new Map();
  }

  isConfigured() {
    const key = (config.geoapifyApiKey || '').trim();
    return Boolean(key && key !== 'YOUR_GEOAPIFY_API_KEY' && key !== 'replace_with_your_key');
  }

  getCached(cache, key, ttlMs) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > ttlMs) {
      cache.delete(key);
      return null;
    }
    return entry.value;
  }

  setCached(cache, key, value) {
    if (cache.size > 300) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    cache.set(key, { value, timestamp: Date.now() });
  }

  async fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Fetch destination photo from Wikimedia Commons (or Wikipedia REST summary which serves Wikimedia Commons images).
   * Returns null if no reliable image is found (never returns random unrelated images).
   */
  async fetchWikimediaImage(name, city = '', wikiHints = {}) {
    if (config.nodeEnv === 'test') {
      return null;
    }

    const cleanName = String(name || '').replace(/\(.*?\)/g, '').trim();
    if (!cleanName) return null;

    const cacheKey = `${cleanName.toLowerCase()}|${String(city || '').toLowerCase()}`;
    const cached = this.getCached(this.imageCache, cacheKey, IMAGE_CACHE_TTL_MS);
    if (cached !== null) {
      return cached || null;
    }

    let resolvedUrl = null;

    // 1. Direct Wikimedia Commons File from Geoapify wiki_and_media
    if (wikiHints?.wikimediaCommons) {
      try {
        const fileTitle = wikiHints.wikimediaCommons.startsWith('File:')
          ? wikiHints.wikimediaCommons
          : `File:${wikiHints.wikimediaCommons}`;
        const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(fileTitle)}&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json&origin=*`;
        const res = await this.fetchWithTimeout(url, { headers: { 'User-Agent': 'TripNest-AI/1.0' } }, 3000);
        if (res.ok) {
          const data = await res.json();
          const pages = Object.values(data?.query?.pages || {});
          const info = pages[0]?.imageinfo?.[0];
          const candidate = info?.thumburl || info?.url;
          if (candidate && /^image\/(jpeg|jpg|png|webp)/i.test(info?.mime || 'image/jpeg')) {
            resolvedUrl = candidate;
          }
        }
      } catch {
        // continue to next source
      }
    }

    // 2. Wikipedia article summary thumbnail (backed by Wikimedia Commons)
    if (!resolvedUrl && wikiHints?.wikipedia) {
      try {
        const rawWiki = String(wikiHints.wikipedia);
        const [langPart, ...titleParts] = rawWiki.includes(':') ? rawWiki.split(':') : ['en', rawWiki];
        const wikiTitle = titleParts.join(':').trim();
        if (wikiTitle) {
          const url = `https://${encodeURIComponent(langPart)}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle.replace(/\s+/g, '_'))}`;
          const res = await this.fetchWithTimeout(url, { headers: { 'User-Agent': 'TripNest-AI/1.0' } }, 3000);
          if (res.ok) {
            const data = await res.json();
            resolvedUrl = data?.thumbnail?.source || data?.originalimage?.source || null;
          }
        }
      } catch {
        // continue to Wikimedia Commons search
      }
    }

    // 3. Wikimedia Commons API file search (filtered strictly by filename relevance)
    if (!resolvedUrl) {
      try {
        const searchTerm = city && !cleanName.toLowerCase().includes(city.toLowerCase())
          ? `${cleanName} ${city}`
          : cleanName;
        const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchTerm)}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json&origin=*`;
        const res = await this.fetchWithTimeout(url, { headers: { 'User-Agent': 'TripNest-AI/1.0' } }, 3000);
        if (res.ok) {
          const data = await res.json();
          const pages = Object.values(data?.query?.pages || {});
          for (const page of pages) {
            if (!isRelevantCommonsTitle(page?.title, cleanName)) continue;
            const info = page?.imageinfo?.[0];
            const mime = info?.mime || '';
            const candidate = info?.thumburl || info?.url;
            if (candidate && /^image\/(jpeg|jpg|png|webp)/i.test(mime)) {
              resolvedUrl = candidate;
              break;
            }
          }
        }
      } catch {
        // unavailable
      }
    }

    this.setCached(this.imageCache, cacheKey, resolvedUrl || '');
    return resolvedUrl;
  }

  /**
   * Reverse geocode lat/lon into city and state/region
   */
  async reverseGeocode(lat, lon) {
    const cacheKey = `rev:${lat.toFixed(2)},${lon.toFixed(2)}`;
    const cached = this.getCached(this.geocodeCache, cacheKey, PLACES_CACHE_TTL_MS);
    if (cached) return cached;

    let result = null;

    if (this.isConfigured() && config.nodeEnv !== 'test') {
      try {
        const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&format=json&apiKey=${encodeURIComponent(config.geoapifyApiKey)}`;
        const res = await this.fetchWithTimeout(url, {}, 4000);
        if (res.ok) {
          const data = await res.json();
          const first = data?.results?.[0];
          if (first) {
            const city = first.city || first.town || first.village || first.county || first.state_district || '';
            const state = first.state || first.region || '';
            const country = first.country || '';
            result = {
              city,
              state,
              country,
              lat,
              lon,
              label: [city, state].filter(Boolean).join(', ') || first.formatted || `${lat.toFixed(2)}, ${lon.toFixed(2)}`
            };
          }
        }
      } catch {
        // fallback below
      }
    }

    if (!result && config.nodeEnv !== 'test') {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`;
        const res = await this.fetchWithTimeout(url, { headers: { 'User-Agent': 'TripNest-AI/1.0' } }, 3500);
        if (res.ok) {
          const data = await res.json();
          const addr = data?.address || {};
          const city = addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
          const state = addr.state || '';
          const country = addr.country || '';
          if (city || state) {
            result = {
              city,
              state,
              country,
              lat,
              lon,
              label: [city, state].filter(Boolean).join(', ')
            };
          }
        }
      } catch {
        // fallback to nearest known city
      }
    }

    if (!result) {
      let nearest = null;
      let minDist = Infinity;
      for (const entry of Object.values(KNOWN_CITIES)) {
        const d = calculateDistanceKm(lat, lon, entry.lat, entry.lon);
        if (d !== null && d < minDist) {
          minDist = d;
          nearest = entry;
        }
      }
      if (nearest && minDist <= 80) {
        result = {
          city: nearest.city,
          state: nearest.state,
          country: nearest.country,
          lat,
          lon,
          label: `${nearest.city}, ${nearest.state}`
        };
      } else {
        result = {
          city: '',
          state: '',
          country: '',
          lat,
          lon,
          label: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`
        };
      }
    }

    this.setCached(this.geocodeCache, cacheKey, result);
    return result;
  }

  /**
   * Forward geocode a city name to coordinates
   */
  async geocodeCity(cityQuery) {
    const cleanCity = String(cityQuery || '').trim();
    if (!cleanCity) {
      throw new AppError('City query parameter is required', 400);
    }

    const cacheKey = `city:${cleanCity.toLowerCase()}`;
    const cached = this.getCached(this.geocodeCache, cacheKey, PLACES_CACHE_TTL_MS);
    if (cached) return cached;

    let location = null;

    if (this.isConfigured() && config.nodeEnv !== 'test') {
      try {
        const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(cleanCity)}&type=city&limit=1&format=json&apiKey=${encodeURIComponent(config.geoapifyApiKey)}`;
        const res = await this.fetchWithTimeout(url, {}, 4000);
        if (res.ok) {
          const data = await res.json();
          const first = data?.results?.[0];
          if (first && typeof first.lat === 'number' && typeof first.lon === 'number') {
            const city = first.city || first.name || cleanCity;
            const state = first.state || first.region || '';
            location = {
              city,
              state,
              country: first.country || '',
              lat: first.lat,
              lon: first.lon,
              label: [city, state].filter(Boolean).join(', ')
            };
          }
        }
      } catch {
        // fallback below
      }
    }

    if (!location && config.nodeEnv !== 'test') {
      try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cleanCity)}&format=json&addressdetails=1&limit=1`;
        const res = await this.fetchWithTimeout(url, { headers: { 'User-Agent': 'TripNest-AI/1.0' } }, 3500);
        if (res.ok) {
          const data = await res.json();
          const first = data?.[0];
          if (first) {
            const addr = first.address || {};
            const city = addr.city || addr.town || addr.village || first.name || cleanCity;
            const state = addr.state || '';
            location = {
              city,
              state,
              country: addr.country || '',
              lat: parseFloat(first.lat),
              lon: parseFloat(first.lon),
              label: [city, state].filter(Boolean).join(', ')
            };
          }
        }
      } catch {
        // fallback to known cities
      }
    }

    if (!location) {
      const lower = cleanCity.toLowerCase();
      for (const [key, entry] of Object.entries(KNOWN_CITIES)) {
        if (lower.includes(key) || key.includes(lower)) {
          location = {
            ...entry,
            label: `${entry.city}, ${entry.state}`
          };
          break;
        }
      }
    }

    if (location) {
      this.setCached(this.geocodeCache, cacheKey, location);
    }
    return location;
  }

  /**
   * Normalize raw Geoapify Place feature
   */
  normalizeGeoapifyFeature(feature, originLat, originLon, fallbackCity = '', fallbackState = '') {
    const props = feature?.properties || {};
    const coords = feature?.geometry?.coordinates || [];
    const lon = typeof props.lon === 'number' ? props.lon : Number(coords[0]);
    const lat = typeof props.lat === 'number' ? props.lat : Number(coords[1]);

    const rawName = (
      props.datasource?.raw?.['name:en'] ||
      props.name_other?.en ||
      props.name ||
      ''
    ).trim();
    if (!rawName || rawName.length < 3 || Number.isNaN(lat) || Number.isNaN(lon)) {
      return null;
    }
    const name = rawName;
    const lowerName = name.toLowerCase();

    // Filter out obvious non-tourist local entries (schools, godowns, generic cinemas/shops)
    if (/\b(godown|vidyalaya|school|bike zone|cinema|multiplex|cinemas|pvr|inox)\b/i.test(lowerName)) {
      return null;
    }

    const city = props.city || props.town || props.village || props.county || fallbackCity || '';
    const state = props.state || props.region || fallbackState || '';
    const categories = Array.isArray(props.categories) ? props.categories : [];
    const category = formatCategoryBadge(categories);
    const distanceKm = calculateDistanceKm(originLat, originLon, lat, lon);
    const rating = extractReliableRating(props);

    const rawWiki = props.wiki_and_media || {};
    const wikiHints = {
      wikipedia: rawWiki.wikipedia || props.datasource?.raw?.wikipedia || null,
      wikimediaCommons: rawWiki.wikimedia_commons || props.datasource?.raw?.wikimedia_commons || null
    };

    const rawDesc = props.datasource?.raw?.description;
    const description = rawDesc
      ? String(rawDesc).slice(0, 180)
      : `${category} located in ${[city, state].filter(Boolean).join(', ') || props.formatted || 'nearby area'}.`;

    const isLandmark = categories.some((c) =>
      c.startsWith('tourism.sights') ||
      c.startsWith('tourism.attraction') ||
      c.startsWith('natural.protected_area') ||
      c.startsWith('entertainment.museum') ||
      c.startsWith('entertainment.zoo')
    );

    const relevanceScore =
      (wikiHints.wikipedia || wikiHints.wikimediaCommons ? 40 : 0) +
      (rating ? 15 : 0) +
      (props.datasource?.raw?.description ? 10 : 0) +
      (isLandmark ? 20 : 5) -
      (distanceKm !== null ? Math.min(distanceKm * 0.25, 15) : 0);

    return {
      id: props.place_id ? `geo-${props.place_id}` : `geo-${lat.toFixed(4)}-${lon.toFixed(4)}`,
      name,
      city,
      state,
      country: props.country || 'India',
      address: props.formatted || [props.address_line1, props.address_line2].filter(Boolean).join(', '),
      lat,
      lng: lon,
      lon,
      category,
      categories,
      distanceKm,
      rating,
      description,
      imageUrl: null,
      wikiHints,
      relevanceScore,
      source: 'geoapify'
    };
  }

  /**
   * Deduplicate destinations by normalized name and close proximity
   */
  deduplicateAndSort(destinations, limit = DEFAULT_LIMIT) {
    const seenNames = new Set();
    const unique = [];

    const sorted = [...destinations].sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) {
        return b.relevanceScore - a.relevanceScore;
      }
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    });

    for (const item of sorted) {
      const normName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normName || seenNames.has(normName)) continue;

      const tooCloseSamePrefix = unique.some((existing) => {
        const d = calculateDistanceKm(existing.lat, existing.lon, item.lat, item.lon);
        const sameStart = existing.name.toLowerCase().slice(0, 8) === item.name.toLowerCase().slice(0, 8);
        return d !== null && d < 0.15 && sameStart;
      });
      if (tooCloseSamePrefix) continue;

      seenNames.add(normName);
      unique.push(item);
      if (unique.length >= limit) break;
    }

    return unique;
  }

  /**
   * Enrich top destinations with Wikimedia Commons images (parallel & cached)
   */
  async enrichImages(destinations) {
    return Promise.all(
      destinations.map(async (dest) => {
        const imgUrl = await this.fetchWikimediaImage(dest.name, dest.city, dest.wikiHints);
        const { wikiHints, relevanceScore, ...cleanDest } = dest;
        return {
          ...cleanDest,
          imageUrl: imgUrl || null
        };
      })
    );
  }

  /**
   * Build fallback destinations ONLY for unit test mode or unconfigured dev environments, strictly within radius
   */
  async getFallbackDestinations(lat, lon, cityFilter = null, limit = DEFAULT_LIMIT, radiusKm = DEFAULT_RADIUS_METERS / 1000) {
    const allowedCategories = ['Attractions', 'Activities', 'Temples'];
    let candidates = DEMO_PLACES.filter((p) => allowedCategories.includes(p.category));

    if (cityFilter) {
      const q = cityFilter.toLowerCase();
      candidates = candidates.filter(
        (p) =>
          p.city?.toLowerCase().includes(q) ||
          p.address?.toLowerCase().includes(q) ||
          p.name?.toLowerCase().includes(q)
      );
    }

    const mapped = candidates
      .map((p) => {
        const distanceKm = lat !== null && lon !== null ? calculateDistanceKm(lat, lon, p.lat, p.lng) : null;
        if (distanceKm !== null && radiusKm && distanceKm > radiusKm) {
          return null;
        }
        const addrParts = String(p.address || '').split(',').map((s) => s.trim());
        const state = addrParts.length >= 2 ? addrParts[addrParts.length - 1].replace(/\d+/g, '').trim() : '';

        return {
          id: p.id,
          name: p.name,
          city: p.city || '',
          state,
          country: 'India',
          address: p.address,
          lat: p.lat,
          lng: p.lng,
          lon: p.lng,
          category: p.category === 'Temples' ? 'Sacred Site' : p.category === 'Activities' ? 'Nature & Adventure' : 'Attraction',
          categories: [p.category],
          distanceKm,
          rating: null,
          description: String(p.description || '').replace(/^\[Demo Data\]\s*/i, ''),
          imageUrl: null,
          wikiHints: { wikipedia: `en:${p.name}` },
          relevanceScore: distanceKm !== null ? 50 - Math.min(distanceKm * 0.05, 45) : 10,
          source: 'fallback'
        };
      })
      .filter(Boolean);

    const unique = this.deduplicateAndSort(mapped, limit);
    return this.enrichImages(unique);
  }

  /**
   * Retrieve nearby tourist destinations using Geoapify Places API (strictly within requested radius)
   */
  async getNearbyDestinations({ lat, lon, radius = DEFAULT_RADIUS_METERS, limit = DEFAULT_LIMIT, refresh = false }) {
    const clampedRadius = Math.min(Math.max(1000, Number(radius) || DEFAULT_RADIUS_METERS), MAX_RADIUS_METERS);
    const radiusKm = clampedRadius / 1000;
    const clampedLimit = Math.min(Math.max(1, Number(limit) || DEFAULT_LIMIT), 20);
    const cacheKey = `nearby:${lat.toFixed(3)},${lon.toFixed(3)}:${clampedRadius}:${clampedLimit}`;

    if (!refresh) {
      const cached = this.getCached(this.placesCache, cacheKey, PLACES_CACHE_TTL_MS);
      if (cached) {
        return { ...cached, cached: true };
      }
    }

    const locationInfo = await this.reverseGeocode(lat, lon);

    if (config.nodeEnv === 'test') {
      const destinations = await this.getFallbackDestinations(lat, lon, null, clampedLimit, radiusKm);
      const payload = {
        destinations,
        location: locationInfo,
        total: destinations.length,
        radiusMeters: clampedRadius,
        source: 'test',
        isConfigured: false,
        attribution: null,
        cached: false
      };
      this.setCached(this.placesCache, cacheKey, payload);
      return payload;
    }

    if (!this.isConfigured()) {
      throw new AppError('Geoapify API key is not configured on the server.', 503);
    }

    const params = new URLSearchParams({
      categories: GEOAPIFY_CATEGORIES.join(','),
      conditions: 'named',
      filter: `circle:${lon},${lat},${clampedRadius}`,
      limit: '40',
      apiKey: config.geoapifyApiKey
    });

    const url = `https://api.geoapify.com/v2/places?${params.toString()}`;
    let response;
    try {
      response = await this.fetchWithTimeout(url, {}, 25000);
    } catch (err) {
      throw new AppError(`Unable to reach Geoapify Places API: ${err.message}`, 502);
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const msg = errData?.message || `Geoapify API returned HTTP ${response.status}`;
      if (response.status === 401 || response.status === 403) {
        throw new AppError('Invalid Geoapify API key. Please verify GEOAPIFY_API_KEY in server/.env.', 502);
      }
      if (response.status === 429) {
        throw new AppError('Geoapify API quota/rate limit reached. Please try again shortly.', 429);
      }
      throw new AppError(msg, 502);
    }

    const data = await response.json();
    const features = Array.isArray(data?.features) ? data.features : [];
    const normalized = features
      .map((f) => this.normalizeGeoapifyFeature(f, lat, lon, locationInfo.city, locationInfo.state))
      .filter(Boolean)
      .filter((d) => d.distanceKm !== null && d.distanceKm <= radiusKm);

    const unique = this.deduplicateAndSort(normalized, clampedLimit);
    const destinations = await this.enrichImages(unique);

    const payload = {
      destinations,
      location: locationInfo,
      total: destinations.length,
      radiusMeters: clampedRadius,
      source: 'geoapify',
      isConfigured: true,
      attribution: 'Powered by Geoapify • © OpenStreetMap contributors',
      cached: false
    };

    this.setCached(this.placesCache, cacheKey, payload);
    return payload;
  }

  /**
   * Search tourist destinations by manual city name (respects selected radius)
   */
  async searchDestinationsByCity({ city, radius = DEFAULT_RADIUS_METERS, limit = DEFAULT_LIMIT, refresh = false }) {
    const cleanCity = String(city || '').trim();
    if (!cleanCity) {
      throw new AppError('Please enter a city name to search destinations.', 400);
    }

    const clampedRadius = Math.min(Math.max(1000, Number(radius) || DEFAULT_RADIUS_METERS), MAX_RADIUS_METERS);
    const clampedLimit = Math.min(Math.max(1, Number(limit) || DEFAULT_LIMIT), 20);
    const cacheKey = `search:${cleanCity.toLowerCase()}:${clampedRadius}:${clampedLimit}`;

    if (!refresh) {
      const cached = this.getCached(this.placesCache, cacheKey, PLACES_CACHE_TTL_MS);
      if (cached) {
        return { ...cached, cached: true };
      }
    }

    const geoLoc = await this.geocodeCity(cleanCity);
    if (!geoLoc) {
      return {
        destinations: [],
        location: { city: cleanCity, state: '', country: '', label: cleanCity },
        total: 0,
        radiusMeters: clampedRadius,
        source: 'geoapify',
        isConfigured: this.isConfigured(),
        attribution: this.isConfigured() ? 'Powered by Geoapify • © OpenStreetMap contributors' : null,
        cached: false
      };
    }

    if (config.nodeEnv === 'test') {
      const destinations = await this.getFallbackDestinations(geoLoc.lat, geoLoc.lon, cleanCity, clampedLimit, clampedRadius / 1000);
      const payload = {
        destinations,
        location: geoLoc,
        total: destinations.length,
        radiusMeters: clampedRadius,
        source: 'test',
        isConfigured: false,
        attribution: null,
        cached: false
      };
      this.setCached(this.placesCache, cacheKey, payload);
      return payload;
    }

    const nearbyResult = await this.getNearbyDestinations({
      lat: geoLoc.lat,
      lon: geoLoc.lon,
      radius: clampedRadius,
      limit: clampedLimit,
      refresh
    });

    const payload = {
      ...nearbyResult,
      location: geoLoc
    };
    this.setCached(this.placesCache, cacheKey, payload);
    return payload;
  }
}

export const geoapifyService = new GeoapifyService();
export default geoapifyService;
