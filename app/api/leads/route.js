// AI Chat lead search — real businesses OpenStreetMap (Overpass) se aate hain.
// Number kabhi invent nahi hota: sirf wahi business dikhta hai jiska phone
// OSM listing mein maujood hai. Kam milein toh sach bataya jata hai.
import { validateIndianPhone } from '../../../lib/templates';

export const runtime = 'nodejs';
export const maxDuration = 60;

const UA = 'MonarchFollowupTool/2.0 (Monarch Media freelancer tool)';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

// Category -> OSM tags. Keywords Hinglish + English dono.
const CATEGORIES = [
  { key: 'parlour', label: 'Parlour / Salon', words: ['parlour', 'parlor', 'salon', 'saloon', 'beauty', 'makeup', 'hair'],
    tags: [['shop', 'beauty'], ['shop', 'hairdresser']] },
  { key: 'spa', label: 'Spa', words: ['spa', 'massage'], tags: [['leisure', 'spa'], ['shop', 'massage']] },
  { key: 'restaurant', label: 'Restaurant / Dhaba', words: ['restaurant', 'dhaba', 'food', 'khana', 'hotel khana'],
    tags: [['amenity', 'restaurant'], ['amenity', 'fast_food']] },
  { key: 'cafe', label: 'Cafe', words: ['cafe', 'coffee'], tags: [['amenity', 'cafe']] },
  { key: 'bakery', label: 'Bakery / Cake', words: ['bakery', 'cake'], tags: [['shop', 'bakery'], ['shop', 'pastry']] },
  { key: 'sweets', label: 'Mithaas / Sweet Shop', words: ['sweet', 'mithai', 'mithaas'], tags: [['shop', 'confectionery']] },
  { key: 'dentist', label: 'Dental Clinic', words: ['dentist', 'dental', 'daant'], tags: [['amenity', 'dentist'], ['healthcare', 'dentist']] },
  { key: 'clinic', label: 'Clinic / Doctor', words: ['clinic', 'doctor', 'hospital', 'medical centre'],
    tags: [['amenity', 'clinic'], ['amenity', 'doctors'], ['healthcare', 'clinic']] },
  { key: 'pharmacy', label: 'Medical Store / Pharmacy', words: ['pharmacy', 'medical store', 'chemist', 'dawai'],
    tags: [['amenity', 'pharmacy']] },
  { key: 'coaching', label: 'Coaching / Institute', words: ['coaching', 'institute', 'tuition', 'classes', 'academy'],
    tags: [['amenity', 'school'], ['office', 'educational_institution'], ['amenity', 'college']] },
  { key: 'school', label: 'School', words: ['school'], tags: [['amenity', 'school']] },
  { key: 'gym', label: 'Gym / Fitness', words: ['gym', 'fitness', 'yoga'], tags: [['leisure', 'fitness_centre'], ['leisure', 'sports_centre']] },
  { key: 'boutique', label: 'Boutique / Kapde', words: ['boutique', 'kapde', 'clothes', 'fashion', 'garment'],
    tags: [['shop', 'clothes'], ['shop', 'boutique'], ['shop', 'fashion']] },
  { key: 'jewellery', label: 'Jewellery', words: ['jewellery', 'jewelry', 'sona', 'gold shop'], tags: [['shop', 'jewelry']] },
  { key: 'kirana', label: 'Kirana / Grocery', words: ['kirana', 'grocery', 'general store', 'supermarket'],
    tags: [['shop', 'convenience'], ['shop', 'supermarket'], ['shop', 'grocery']] },
  { key: 'electronics', label: 'Electronics / Mobile Shop', words: ['electronics', 'mobile shop', 'mobile', 'computer'],
    tags: [['shop', 'electronics'], ['shop', 'mobile_phone'], ['shop', 'computer']] },
  { key: 'furniture', label: 'Furniture', words: ['furniture'], tags: [['shop', 'furniture']] },
  { key: 'hotel', label: 'Hotel / Banquet', words: ['hotel', 'banquet', 'guest house'],
    tags: [['tourism', 'hotel'], ['tourism', 'guest_house'], ['amenity', 'events_venue']] },
  { key: 'garage', label: 'Garage / Car Repair', words: ['garage', 'car repair', 'workshop', 'mechanic'],
    tags: [['shop', 'car_repair'], ['craft', 'auto_repair']] },
  { key: 'optician', label: 'Chashma / Optician', words: ['optician', 'chashma', 'optical'], tags: [['shop', 'optician']] },
  { key: 'pet', label: 'Pet Shop', words: ['pet'], tags: [['shop', 'pet']] },
  { key: 'hardware', label: 'Hardware / Sanitary', words: ['hardware', 'sanitary', 'paint'], tags: [['shop', 'hardware'], ['shop', 'paint']] },
  { key: 'stationery', label: 'Stationery / Books', words: ['stationery', 'book', 'kitab'], tags: [['shop', 'stationery'], ['shop', 'books']] },
  { key: 'gift', label: 'Gift Shop', words: ['gift'], tags: [['shop', 'gift']] },
  { key: 'cosmetics', label: 'Cosmetics', words: ['cosmetics', 'cosmetic'], tags: [['shop', 'cosmetics']] },
  { key: 'laundry', label: 'Laundry / Dry Clean', words: ['laundry', 'dry clean', 'dhobi'], tags: [['shop', 'laundry'], ['shop', 'dry_cleaning']] },
  { key: 'tailor', label: 'Tailor', words: ['tailor', 'darzi'], tags: [['craft', 'tailor'], ['shop', 'tailor']] },
  { key: 'photographer', label: 'Photo Studio', words: ['photographer', 'photo studio', 'studio'], tags: [['craft', 'photographer'], ['shop', 'photo']] },
  { key: 'printing', label: 'Printing Press', words: ['printing', 'print'], tags: [['craft', 'printer'], ['shop', 'copyshop']] },
  { key: 'realestate', label: 'Property Dealer', words: ['property', 'real estate', 'dealer'], tags: [['office', 'estate_agent']] },
  { key: 'lawyer', label: 'Lawyer / Advocate', words: ['lawyer', 'advocate', 'vakil'], tags: [['office', 'lawyer']] },
  { key: 'travel', label: 'Travel Agent', words: ['travel', 'tour'], tags: [['shop', 'travel_agency']] },
  { key: 'tattoo', label: 'Tattoo', words: ['tattoo'], tags: [['shop', 'tattoo']] },
  { key: 'library', label: 'Library', words: ['library'], tags: [['amenity', 'library']] },
];

const STOP = new Set(('mein me ke ki ka ko jinhe jinko chahiye chaiye website websites contact contacts number numbers ' +
  'do dedo dijiye batao dikhao dhundo dhoondo search find near nearby aas paas wale walo wali wala hai hain ho ' +
  'business businesses shop shops dukaan dukaanen in at of the a an for please mujhe humein chahiyein lead leads ' +
  'client clients customer customers area ilaka ilake mein se par per aur ya list naam name phone whatsapp').split(/\s+/));

function parseQuery(text) {
  const raw = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ') + ' ';
  let category = null;
  let matchedWord = '';
  for (const c of CATEGORIES) {
    for (const w of c.words) {
      if (raw.includes(' ' + w + ' ') || raw.includes(' ' + w + 's ')) {
        if (!category || w.length > matchedWord.length) { category = c; matchedWord = w; }
      }
    }
  }
  let rest = raw;
  if (matchedWord) rest = rest.replace(new RegExp('\\b' + matchedWord + 's?\\b', 'g'), ' ');
  const locationWords = rest.split(/\s+/).filter((w) => w && !STOP.has(w));
  const location = locationWords.join(' ').trim();
  return { category, location };
}

async function fetchJson(url, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function geocode(location) {
  const q = /india|delhi|mumbai|bangalore|bengaluru|hyderabad|chennai|kolkata|pune|jaipur|lucknow|kanpur|agra|surat|indore|bhopal|patna|vadodara|ghaziabad|ludhiana|amritsar|noida|gurgaon|gurugram|faridabad/i.test(location)
    ? location : location + ', India';
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=10&countrycodes=in&q=' + encodeURIComponent(q);
  const results = await fetchJson(url, 12000);
  if (!Array.isArray(results) || !results.length) return null;
  // Sahi area chuno: sheher ke suburb/neighbourhood ko gaon se upar rakho
  // (jaise "Laxmi Nagar" Delhi mein bhi hai aur Andaman mein bhi — Delhi wala chahiye).
  const weight = { suburb: 6, neighbourhood: 6, quarter: 5, city: 5, town: 5, city_district: 5,
    administrative: 4, residential: 3, station: 2, village: 1, hamlet: 0 };
  const score = (r) => (weight[r.addresstype] ?? weight[r.type] ?? 1) + (r.importance || 0) * 2;
  const pick = [...results].sort((a, b) => score(b) - score(a))[0];
  return {
    lat: parseFloat(pick.lat), lon: parseFloat(pick.lon),
    name: pick.name || location, display: pick.display_name || location,
  };
}

const overpassCache = new Map();
async function overpass(query) {
  const cached = overpassCache.get(query);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.elements;
  // Teeno servers ko race karwao — jo pehle jawab de, wahi use karo.
  const attempts = OVERPASS_ENDPOINTS.map(async (ep) => {
    const data = await fetchJson(ep + '?data=' + encodeURIComponent(query), 16000);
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
  lines.push(c.distanceKm != null ? `Tumhare search area se lagbhag ${c.distanceKm} km door hai.` : 'Distance confirm nahi ho paya.');
  if (c.website) {
    lines.push(`Inki website listing mein hai: ${c.website.replace(/^https?:\/\//, '')}.`);
    lines.push('Pitch angle: website redesign/upgrade + WhatsApp enquiry button ka free sample dikhao.');
  } else {
    lines.push('Online listing mein inki website nahi dikhi.');
    lines.push('Pitch angle: nayi professional website + free sample homepage design offer karo.');
  }
  lines.push(c.openingHours ? `Timing (listing se): ${c.openingHours}.` : 'Listing mein timing nahi di gayi, message din ke time bhejna sahi rahega.');
  return lines.slice(0, 6);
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
            website: c.website || null, openingHours: c.openingHours || null, distanceKm: c.distanceKm,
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
  if (!text) return Response.json({ ok: false, error: 'Kuch likho, jaise: Laxmi Nagar ke parlours' }, { status: 400 });

  const { category, location } = parseQuery(text);
  if (!location) {
    return Response.json({
      ok: false, need: 'location',
      error: 'Area ka naam bhi likho, jaise: "Laxmi Nagar ke parlours" ya "Nirman Vihar mein jinhe website chahiye".',
    });
  }

  let geo = null;
  try { geo = await geocode(location); } catch { /* neeche handle */ }
  if (!geo) {
    return Response.json({ ok: false, error: `"${location}" area nahi mila. Area ka sahi naam likh kar dobara try karo, jaise "Laxmi Nagar, Delhi".` });
  }

  const dLat = 0.05; // lagbhag 5.5 km
  const dLon = 0.05 / Math.max(0.3, Math.cos(geo.lat * Math.PI / 180));
  const bbox = `${(geo.lat - dLat).toFixed(4)},${(geo.lon - dLon).toFixed(4)},${(geo.lat + dLat).toFixed(4)},${(geo.lon + dLon).toFixed(4)}`;

  const queries = category
    ? category.tags.map(([k, v]) => `[out:json][timeout:20];node["${k}"="${v}"]["name"](${bbox});out 120;`)
    : [
        `[out:json][timeout:20];node["shop"]["name"]["phone"](${bbox});out 120;`,
        `[out:json][timeout:20];node["amenity"]["name"]["phone"](${bbox});out 120;`,
        `[out:json][timeout:20];node["craft"]["name"]["phone"](${bbox});out 60;`,
        `[out:json][timeout:20];node["office"]["name"]["phone"](${bbox});out 60;`,
      ];

  const seen = new Set();
  const found = [];
  let anySuccess = false;
  const settled = await Promise.allSettled(queries.map((q) => overpass(q)));
  for (const result of settled) {
    if (result.status !== 'fulfilled') continue;
    anySuccess = true;
    const elements = result.value;
    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags.name || '').trim();
      const rawPhone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
      if (!name || !rawPhone) continue; // phone nahi toh contact nahi — fake number kabhi nahi
      const v = validateIndianPhone(rawPhone);
      const dedupeKey = name.toLowerCase() + '|' + (v.wa || rawPhone.replace(/\D/g, ''));
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const addressParts = [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'] || tags['addr:neighbourhood'],
        tags['addr:city'], tags['addr:postcode']].filter(Boolean);
      const catValue = tags.shop || tags.amenity || tags.leisure || tags.healthcare || tags.office || tags.craft || tags.tourism || '';
      found.push({
        id: 'osm-' + el.id,
        name,
        categoryLabel: category ? category.label : humanize(catValue) || 'Business',
        phoneRaw: rawPhone,
        phoneDisplay: v.display,
        phoneKind: v.kind, // mobile | landline | invalid
        waNumber: v.wa,
        website: tags.website || tags['contact:website'] || '',
        address: addressParts.join(', '),
        openingHours: tags.opening_hours || '',
        distanceKm: (el.lat && el.lon) ? Math.round(haversineKm(geo.lat, geo.lon, el.lat, el.lon) * 10) / 10 : null,
        osmUrl: 'https://www.openstreetmap.org/node/' + el.id,
      });
    }
  }

  if (!anySuccess) {
    return Response.json({
      ok: false,
      error: 'Business data wala server (OpenStreetMap) abhi busy hai. 1-2 minute baad dobara try karo. Maine koi fake contact nahi banaya hai.',
    });
  }

  found.sort((a, b) => {
    const rank = (c) => (c.phoneKind === 'mobile' ? 0 : c.phoneKind === 'landline' ? 1 : 2);
    // Mobile number pehle, phir jinki listing mein website nahi dikhi (unhe website ki
    // zaroorat sabse zyada hai), phir paas wale pehle.
    return rank(a) - rank(b)
      || (a.website ? 1 : 0) - (b.website ? 1 : 0)
      || (a.distanceKm ?? 99) - (b.distanceKm ?? 99);
  });

  const contacts = found.slice(0, limit);
  const aiMap = await aiSummaries(contacts, geo.name);
  for (const c of contacts) {
    c.summary = (aiMap && aiMap[c.name] && aiMap[c.name].length >= 3) ? aiMap[c.name] : summaryLines(c, geo.name);
  }

  const catLabel = category ? category.label : 'Business (jinhe website chahiye ho sakti hai)';
  let note;
  if (found.length === 0) {
    note = `${geo.name} ke aas-paas ${catLabel} ke aise business nahi mile jinka phone number online listing mein ho. Maine koi fake number nahi banaya. Dusra area ya category try karo.`;
  } else if (found.length < limit) {
    note = `Sirf ${found.length} contacts mile jinka asli number online listing mein hai. Maine fake number jodkar list nahi bhari.`;
  } else {
    note = `Aaj ke ${contacts.length} contacts mil gaye. Sabke number online listing (OpenStreetMap) se liye gaye hain.`;
  }

  return Response.json({
    ok: true,
    interpretation: { location: geo.name, locationDisplay: geo.display, category: catLabel },
    totalFound: found.length,
    contacts,
    note,
    source: 'OpenStreetMap contributors',
  });
}
