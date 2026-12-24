// AI Chat lead search — POORI DUNIYA ke real businesses.
// Data source priority:
//   1. Google Places API — agar Vercel par GOOGLE_PLACES_API_KEY set hai
//      (Google par available records: naam, phone, address, website, rating).
//   2. OpenStreetMap (Overpass) worldwide fallback — free, bina key.
// Number kabhi invent nahi hota: sirf wahi business dikhta hai jiska phone
// public listing mein maujood hai. Kam milein toh sach bataya jata hai.
// Google Maps scrape bilkul nahi hota — sirf official Places API use hoti hai.
import { validatePhone } from '../../../lib/templates';

export const runtime = 'nodejs';
export const maxDuration = 60;

const UA = 'MonarchFollowupTool/3.0 (Monarch Media freelancer tool)';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

// Category -> OSM tags + Google Places search shabd. Keywords English + Hinglish.
const CATEGORIES = [
  { key: 'parlour', label: 'Parlour / Salon', google: 'beauty salon',
    words: ['parlour', 'parlor', 'salon', 'saloon', 'beauty salon', 'makeup', 'hair salon', 'barber', 'hairdresser'],
    tags: [['shop', 'beauty'], ['shop', 'hairdresser']] },
  { key: 'spa', label: 'Spa', google: 'spa', words: ['spa', 'massage'],
    tags: [['leisure', 'spa'], ['shop', 'massage']] },
  { key: 'restaurant', label: 'Restaurant', google: 'restaurant',
    words: ['restaurant', 'dhaba', 'food', 'khana', 'dining', 'eatery'],
    tags: [['amenity', 'restaurant'], ['amenity', 'fast_food']] },
  { key: 'cafe', label: 'Cafe', google: 'cafe', words: ['cafe', 'coffee', 'coffee shop'],
    tags: [['amenity', 'cafe']] },
  { key: 'bakery', label: 'Bakery / Cake', google: 'bakery', words: ['bakery', 'cake', 'pastry'],
    tags: [['shop', 'bakery'], ['shop', 'pastry']] },
  { key: 'sweets', label: 'Sweet Shop', google: 'sweet shop', words: ['sweet', 'mithai', 'mithaas', 'confectionery'],
    tags: [['shop', 'confectionery']] },
  { key: 'dentist', label: 'Dental Clinic', google: 'dentist',
    words: ['dentist', 'dental', 'daant', 'dental clinic'],
    tags: [['amenity', 'dentist'], ['healthcare', 'dentist']] },
  { key: 'clinic', label: 'Clinic / Doctor', google: 'clinic',
    words: ['clinic', 'doctor', 'hospital', 'medical centre', 'medical center', 'physician'],
    tags: [['amenity', 'clinic'], ['amenity', 'doctors'], ['healthcare', 'clinic']] },
  { key: 'pharmacy', label: 'Pharmacy', google: 'pharmacy',
    words: ['pharmacy', 'medical store', 'chemist', 'dawai', 'drugstore'],
    tags: [['amenity', 'pharmacy']] },
  { key: 'vet', label: 'Veterinary / Pet Clinic', google: 'veterinary clinic',
    words: ['veterinary', 'vet', 'animal clinic'], tags: [['amenity', 'veterinary']] },
  { key: 'coaching', label: 'Coaching / Institute', google: 'coaching institute',
    words: ['coaching', 'institute', 'tuition', 'classes', 'academy', 'training centre', 'training center'],
    tags: [['amenity', 'school'], ['office', 'educational_institution'], ['amenity', 'college'], ['amenity', 'language_school']] },
  { key: 'school', label: 'School', google: 'school', words: ['school', 'kindergarten', 'nursery school'],
    tags: [['amenity', 'school'], ['amenity', 'kindergarten']] },
  { key: 'gym', label: 'Gym / Fitness', google: 'gym',
    words: ['gym', 'fitness', 'yoga', 'fitness centre', 'fitness center'],
    tags: [['leisure', 'fitness_centre'], ['leisure', 'sports_centre']] },
  { key: 'boutique', label: 'Boutique / Clothing', google: 'clothing store',
    words: ['boutique', 'kapde', 'clothes', 'clothing', 'fashion', 'garment', 'apparel'],
    tags: [['shop', 'clothes'], ['shop', 'boutique'], ['shop', 'fashion']] },
  { key: 'jewellery', label: 'Jewellery', google: 'jewellery store',
    words: ['jewellery', 'jewelry', 'sona', 'gold shop', 'jeweller'],
    tags: [['shop', 'jewelry']] },
  { key: 'kirana', label: 'Grocery / Supermarket', google: 'grocery store',
    words: ['kirana', 'grocery', 'general store', 'supermarket', 'convenience store'],
    tags: [['shop', 'convenience'], ['shop', 'supermarket'], ['shop', 'grocery']] },
  { key: 'electronics', label: 'Electronics / Mobile Shop', google: 'electronics store',
    words: ['electronics', 'mobile shop', 'mobile', 'computer', 'phone shop'],
    tags: [['shop', 'electronics'], ['shop', 'mobile_phone'], ['shop', 'computer']] },
  { key: 'furniture', label: 'Furniture', google: 'furniture store', words: ['furniture'],
    tags: [['shop', 'furniture']] },
  { key: 'hotel', label: 'Hotel / Banquet', google: 'hotel',
    words: ['hotel', 'banquet', 'guest house', 'resort', 'hostel'],
    tags: [['tourism', 'hotel'], ['tourism', 'guest_house'], ['tourism', 'hostel'], ['amenity', 'events_venue']] },
  { key: 'garage', label: 'Garage / Car Repair', google: 'car repair',
    words: ['garage', 'car repair', 'workshop', 'mechanic', 'auto repair', 'car wash'],
    tags: [['shop', 'car_repair'], ['craft', 'auto_repair'], ['amenity', 'car_wash']] },
  { key: 'optician', label: 'Optician', google: 'optician', words: ['optician', 'chashma', 'optical'],
    tags: [['shop', 'optician']] },
  { key: 'pet', label: 'Pet Shop', google: 'pet store', words: ['pet', 'pet shop', 'pet store'],
    tags: [['shop', 'pet']] },
  { key: 'hardware', label: 'Hardware / Paint', google: 'hardware store',
    words: ['hardware', 'sanitary', 'paint', 'building materials'],
    tags: [['shop', 'hardware'], ['shop', 'paint'], ['shop', 'doityourself']] },
  { key: 'stationery', label: 'Stationery / Books', google: 'stationery store',
    words: ['stationery', 'book', 'kitab', 'bookstore', 'book shop'],
    tags: [['shop', 'stationery'], ['shop', 'books']] },
  { key: 'gift', label: 'Gift Shop', google: 'gift shop', words: ['gift', 'florist', 'flower'],
    tags: [['shop', 'gift'], ['shop', 'florist']] },
  { key: 'cosmetics', label: 'Cosmetics', google: 'cosmetics store', words: ['cosmetics', 'cosmetic'],
    tags: [['shop', 'cosmetics']] },
  { key: 'laundry', label: 'Laundry / Dry Clean', google: 'laundry',
    words: ['laundry', 'dry clean', 'dhobi', 'dry cleaner'],
    tags: [['shop', 'laundry'], ['shop', 'dry_cleaning']] },
  { key: 'tailor', label: 'Tailor', google: 'tailor', words: ['tailor', 'darzi'],
    tags: [['craft', 'tailor'], ['shop', 'tailor']] },
  { key: 'photographer', label: 'Photo Studio', google: 'photographer',
    words: ['photographer', 'photo studio', 'photography', 'studio'],
    tags: [['craft', 'photographer'], ['shop', 'photo']] },
  { key: 'printing', label: 'Printing Press', google: 'printing shop',
    words: ['printing', 'print', 'printing press', 'copy shop'],
    tags: [['craft', 'printer'], ['shop', 'copyshop']] },
  { key: 'realestate', label: 'Real Estate / Property Dealer', google: 'real estate agency',
    words: ['property', 'real estate', 'dealer', 'estate agent', 'realtor'],
    tags: [['office', 'estate_agent']] },
  { key: 'lawyer', label: 'Lawyer / Advocate', google: 'law firm',
    words: ['lawyer', 'advocate', 'vakil', 'law firm', 'attorney'],
    tags: [['office', 'lawyer']] },
  { key: 'accountant', label: 'Accountant / CA', google: 'accountant',
    words: ['accountant', 'chartered accountant', 'tax consultant', 'bookkeeping'],
    tags: [['office', 'accountant'], ['office', 'tax_advisor']] },
  { key: 'agency', label: 'Marketing / IT Agency', google: 'marketing agency',
    words: ['agency', 'marketing', 'it company', 'software company', 'advertising'],
    tags: [['office', 'company'], ['office', 'it']] },
  { key: 'travel', label: 'Travel Agent', google: 'travel agency', words: ['travel', 'tour', 'travel agency'],
    tags: [['shop', 'travel_agency']] },
  { key: 'tattoo', label: 'Tattoo', google: 'tattoo studio', words: ['tattoo'],
    tags: [['shop', 'tattoo']] },
  { key: 'library', label: 'Library', google: 'library', words: ['library'],
    tags: [['amenity', 'library']] },
  { key: 'plumber', label: 'Plumber / Electrician', google: 'plumber',
    words: ['plumber', 'electrician', 'plumbing', 'cleaning service', 'cleaners'],
    tags: [['craft', 'plumber'], ['craft', 'electrician'], ['shop', 'cleaning']] },
  { key: 'interior', label: 'Interior / Construction', google: 'interior designer',
    words: ['interior', 'construction', 'architect', 'builder'],
    tags: [['office', 'architect'], ['craft', 'builder'], ['office', 'construction_company']] },
  { key: 'carrental', label: 'Car Rental', google: 'car rental', words: ['car rental', 'rent a car', 'taxi'],
    tags: [['amenity', 'car_rental'], ['amenity', 'taxi']] },
];

const STOP = new Set(('mein me ke ki ka ko jinhe jinko chahiye chaiye website websites contact contacts number numbers ' +
  'do dedo dijiye batao dikhao dhundo dhoondo search find near nearby aas paas wale walo wali wala hai hain ho ' +
  'business businesses shop shops dukaan dukaanen in at of the a an for please mujhe humein chahiyein lead leads ' +
  'client clients customer customers area ilaka ilake se par per aur ya list naam name phone whatsapp ' +
  'i want need give me show get all best top good around within city town').split(/\s+/));

function parseQuery(text) {
  const raw = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ') + ' ';
  let category = null;
  let matchedWord = '';
  for (const c of CATEGORIES) {
    for (const w of c.words) {
      if (raw.includes(' ' + w + ' ') || raw.includes(' ' + w + 's ') || raw.includes(' ' + w + 'es ')) {
        if (!category || w.length > matchedWord.length) { category = c; matchedWord = w; }
      }
    }
  }
  let rest = raw;
  // Category ke saare shabd location se hatao (jaise "Toronto coaching institutes"
  // mein location sirf "Toronto" hai, "Toronto coaching" nahi)
  for (const c of CATEGORIES) for (const w of c.words) {
    rest = rest.replace(new RegExp('\\b' + w + '(e?s)?\\b', 'g'), ' ');
  }
  const locationWords = rest.split(/\s+/).filter((w) => w && !STOP.has(w));
  const location = locationWords.join(' ').trim();
  return { category, location };
}

async function fetchJson(url, timeoutMs, options) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      ...options,
      headers: { 'User-Agent': UA, Accept: 'application/json', ...(options?.headers || {}) },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// Worldwide geocode — koi country restriction nahi.
async function geocode(location) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=10&addressdetails=1&q='
    + encodeURIComponent(location);
  const results = await fetchJson(url, 12000);
  if (!Array.isArray(results) || !results.length) return null;
  // Sahi jagah chuno: suburb/city ko gaon se upar, zyada importance wala pehle.
  const weight = { suburb: 6, neighbourhood: 6, quarter: 5, city: 7, town: 6, city_district: 5,
    administrative: 3, residential: 3, station: 2, village: 1, hamlet: 0, state: 1, county: 2 };
  const score = (r) => (weight[r.addresstype] ?? weight[r.type] ?? 1) + (r.importance || 0) * 2;
  const pick = [...results].sort((a, b) => score(b) - score(a))[0];
  return {
    lat: parseFloat(pick.lat), lon: parseFloat(pick.lon),
    name: pick.name || location, display: pick.display_name || location,
    countryCode: (pick.address?.country_code || '').toLowerCase(),
    country: pick.address?.country || '',
  };
}

const overpassCache = new Map();
async function overpass(query) {
  const cached = overpassCache.get(query);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.elements;
  const attempts = OVERPASS_ENDPOINTS.map(async (ep) => {
    const data = await fetchJson(ep + '?data=' + encodeURIComponent(query), 20000);
    return data.elements || [];
  });
  const elements = await Promise.any(attempts);
  overpassCache.set(query, { at: Date.now(), elements });
  return elements;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function humanize(v) {
  return String(v || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function summaryLines(c, areaName) {
  const lines = [];
  lines.push(`${c.name} ek ${c.categoryLabel.toLowerCase()} business hai${areaName ? ', ' + areaName + ' ke aas-paas' : ''}.`);
  lines.push(c.address ? `Address (listing se): ${c.address}.` : 'Online listing mein pura address nahi diya gaya hai.');
  if (c.rating) lines.push(`Google rating: ${c.rating}★${c.ratingCount ? ' (' + c.ratingCount + ' reviews)' : ''}.`);
  else lines.push(c.distanceKm != null ? `Search area se lagbhag ${c.distanceKm} km door hai.` : 'Distance confirm nahi ho paya.');
  if (c.website) {
    lines.push(`Inki website listing mein hai: ${String(c.website).replace(/^https?:\/\//, '')}.`);
    lines.push('Pitch angle: website redesign/upgrade + WhatsApp enquiry button ka free sample dikhao.');
  } else {
    lines.push('Online listing mein inki website nahi dikhi.');
    lines.push('Pitch angle: nayi professional website + free sample homepage design offer karo.');
  }
  lines.push(c.openingHours ? `Timing (listing se): ${c.openingHours}.`
    : 'Listing mein timing nahi di gayi, unke local time ke din mein message bhejna sahi rahega.');
  return lines.slice(0, 6);
}

// ---------- Google Places (official API, key ho tabhi) ----------
async function googlePlaces(category, geo, limit) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  const textQuery = `${category ? category.google : 'local business'} in ${geo.display}`;
  const radii = [6000, 15000, 40000];
  const seen = new Set();
  const found = [];
  for (const radius of radii) {
    const data = await fetchJson('https://places.googleapis.com/v1/places:searchText', 20000, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.types,places.businessStatus,places.googleMapsUri,places.location,places.regularOpeningHours.weekdayDescriptions',
      },
      body: JSON.stringify({
        textQuery, pageSize: 20,
        locationBias: { circle: { center: { latitude: geo.lat, longitude: geo.lon }, radius } },
      }),
    });
    for (const p of data.places || []) {
      const name = p.displayName?.text?.trim();
      const rawPhone = p.internationalPhoneNumber || '';
      if (!name || !rawPhone || p.businessStatus === 'CLOSED_PERMANENTLY') continue;
      const v = validatePhone(rawPhone, geo.countryCode);
      const dedupeKey = name.toLowerCase() + '|' + (v.wa || rawPhone.replace(/\D/g, ''));
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      found.push({
        id: 'google-' + (p.id || dedupeKey),
        name,
        categoryLabel: category ? category.label : humanize((p.types || [])[0]) || 'Business',
        phoneRaw: rawPhone,
        phoneDisplay: v.display,
        phoneKind: v.kind,
        waNumber: v.wa,
        website: p.websiteUri || '',
        address: p.formattedAddress || '',
        openingHours: (p.regularOpeningHours?.weekdayDescriptions || [])[0] || '',
        rating: p.rating || null,
        ratingCount: p.userRatingCount || null,
        distanceKm: p.location ? Math.round(haversineKm(geo.lat, geo.lon, p.location.latitude, p.location.longitude) * 10) / 10 : null,
        sourceUrl: p.googleMapsUri || '',
        source: 'Google',
      });
    }
    if (found.length >= limit) break;
  }
  return found;
}

// ---------- OpenStreetMap worldwide fallback ----------
async function osmPlaces(category, geo, limit) {
  const radiiKm = [6, 15, 40];
  const seen = new Set();
  const found = [];
  let anySuccess = false;
  for (const radiusKm of radiiKm) {
    const dLat = radiusKm / 111;
    const dLon = radiusKm / (111 * Math.max(0.2, Math.cos(geo.lat * Math.PI / 180)));
    const bbox = `${(geo.lat - dLat).toFixed(4)},${(geo.lon - dLon).toFixed(4)},${(geo.lat + dLat).toFixed(4)},${(geo.lon + dLon).toFixed(4)}`;
    // node + way + relation (building outline wale business bhi aayein), phone zaroori
    let union;
    if (category) {
      union = category.tags.map(([k, v]) =>
        `nwr["${k}"="${v}"]["name"]["phone"](${bbox});nwr["${k}"="${v}"]["name"]["contact:phone"](${bbox});`).join('');
    } else {
      union = ['shop', 'amenity', 'craft', 'office', 'leisure', 'tourism', 'healthcare']
        .map((k) => `nwr["${k}"]["name"]["phone"](${bbox});`).join('');
    }
    const query = `[out:json][timeout:25];(${union});out center 200;`;
    let elements;
    try { elements = await overpass(query); anySuccess = true; }
    catch { continue; }
    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags.name || '').trim();
      const rawPhone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
      if (!name || !rawPhone) continue;
      const v = validatePhone(rawPhone, geo.countryCode);
      const dedupeKey = name.toLowerCase() + '|' + (v.wa || rawPhone.replace(/\D/g, ''));
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      const addressParts = [tags['addr:housenumber'], tags['addr:street'],
        tags['addr:suburb'] || tags['addr:neighbourhood'], tags['addr:city'],
        tags['addr:postcode'], tags['addr:country']].filter(Boolean);
      const catValue = tags.shop || tags.amenity || tags.leisure || tags.healthcare || tags.office || tags.craft || tags.tourism || '';
      found.push({
        id: 'osm-' + el.type + '-' + el.id,
        name,
        categoryLabel: category ? category.label : humanize(catValue) || 'Business',
        phoneRaw: rawPhone,
        phoneDisplay: v.display,
        phoneKind: v.kind,
        waNumber: v.wa,
        website: tags.website || tags['contact:website'] || '',
        address: addressParts.join(', '),
        openingHours: tags.opening_hours || '',
        rating: null, ratingCount: null,
        distanceKm: (lat && lon) ? Math.round(haversineKm(geo.lat, geo.lon, lat, lon) * 10) / 10 : null,
        sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
        source: 'OpenStreetMap',
      });
    }
    if (found.length >= limit) break;
  }
  return { found, anySuccess };
}

async function aiSummaries(contacts, areaName) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey || !contacts.length) return null;
  const baseUrl = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      signal: ctrl.signal,
      body: JSON.stringify({
        model, temperature: 0.4, max_tokens: 1200,
        messages: [
          { role: 'system', content: 'Tum freelancer ke liye business summary likhte ho. Sirf diye gaye facts use karo, kuch invent mat karo. Website na ho toh likho "online listing mein website nahi dikhi". Har business ke liye 5 chhoti lines Hinglish mein. Jawab sirf JSON array do: [{"name":"...","lines":["...","...","...","...","..."]}]' },
          { role: 'user', content: JSON.stringify(contacts.map((c) => ({
            name: c.name, category: c.categoryLabel, area: areaName, address: c.address || null,
            website: c.website || null, openingHours: c.openingHours || null,
            distanceKm: c.distanceKm, rating: c.rating || null,
          }))) },
        ],
      }),
    });
    clearTimeout(t);
    if (!r.ok) return null;
    const data = await r.json();
    const text = (data.choices?.[0]?.message?.content || '').replace(/```json|```/g, '').trim();
    const arr = JSON.parse(text);
    const map = {};
    for (const item of arr) if (item && item.name && Array.isArray(item.lines)) map[item.name] = item.lines.slice(0, 6);
    return map;
  } catch { return null; }
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* khaali */ }
  const text = String(body.query || '').trim();
  const limit = Math.max(1, Math.min(20, parseInt(body.limit, 10) || 20));
  if (!text) return Response.json({ ok: false, error: 'Kuch likho, jaise: Dubai ke salons' }, { status: 400 });

  const { category, location } = parseQuery(text);
  if (!location) {
    return Response.json({
      ok: false, need: 'location',
      error: 'Sheher/area ka naam bhi likho, jaise: "Dubai ke salons", "London dentists" ya "Laxmi Nagar ke parlours".',
    });
  }

  let geo = null;
  try { geo = await geocode(location); } catch { /* neeche handle */ }
  if (!geo) {
    return Response.json({ ok: false, error: `"${location}" jagah nahi mili. Sheher ka sahi naam likho, jaise "Dubai", "London", "Toronto" ya "Laxmi Nagar, Delhi".` });
  }

  // 1) Google Places (key ho toh) 2) OpenStreetMap worldwide fallback/supplement
  let found = [];
  let usedGoogle = false;
  let googleError = false;
  if (process.env.GOOGLE_PLACES_API_KEY) {
    try {
      found = await googlePlaces(category, geo, limit);
      usedGoogle = true;
    } catch { googleError = true; found = []; }
  }
  let osmSuccess = true;
  if (found.length < limit) {
    const osm = await osmPlaces(category, geo, limit);
    osmSuccess = osm.anySuccess;
    const seen = new Set(found.map((c) => c.name.toLowerCase() + '|' + (c.waNumber || '')));
    for (const c of osm.found) {
      const k = c.name.toLowerCase() + '|' + (c.waNumber || '');
      if (!seen.has(k)) { seen.add(k); found.push(c); }
    }
  }

  if (!found.length && !osmSuccess && !usedGoogle) {
    return Response.json({
      ok: false,
      error: 'Business data wala server abhi busy hai. 1-2 minute baad dobara try karo. Maine koi fake contact nahi banaya hai.',
    });
  }

  found.sort((a, b) => {
    const rank = (c) => (c.phoneKind === 'mobile' ? 0 : c.phoneKind === 'landline' ? 1 : 2);
    return rank(a) - rank(b)
      || (a.website ? 1 : 0) - (b.website ? 1 : 0)
      || (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
  });

  const contacts = found.slice(0, limit);
  const aiMap = await aiSummaries(contacts, geo.name);
  for (const c of contacts) {
    c.summary = (aiMap && aiMap[c.name] && aiMap[c.name].length >= 3) ? aiMap[c.name] : summaryLines(c, geo.name);
  }

  const catLabel = category ? category.label : 'Business (jinhe website chahiye ho sakti hai)';
  const sourceName = usedGoogle && !googleError
    ? (contacts.some((c) => c.source === 'OpenStreetMap') ? 'Google + OpenStreetMap' : 'Google')
    : 'OpenStreetMap (free worldwide data)';
  let note;
  if (found.length === 0) {
    note = `${geo.name} ke aas-paas ${catLabel} ke aise business nahi mile jinka phone number online listing mein ho. Maine koi fake number nahi banaya. Dusra sheher ya category try karo.`;
  } else if (found.length < limit) {
    note = `Sirf ${found.length} contacts mile jinka asli number online listing mein hai. Maine fake number jodkar list nahi bhari.`;
  } else {
    note = `Aaj ke ${contacts.length} contacts mil gaye. Sabke number online listing (${sourceName}) se liye gaye hain.`;
  }

  return Response.json({
    ok: true,
    interpretation: { location: geo.name, locationDisplay: geo.display, country: geo.country, category: catLabel },
    totalFound: found.length,
    contacts,
    note,
    source: sourceName,
    googleKeySet: Boolean(process.env.GOOGLE_PLACES_API_KEY),
  });
}
