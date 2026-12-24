// Shared helpers + template messages (AI key na ho toh yehi chalte hain).
export const STATUS_LABEL = {
  new: 'New', interested: 'Interested', proposal: 'Proposal Sent',
  negotiation: 'Negotiation', won: 'Won ✅', lost: 'Lost',
};
export const HOT = ['interested', 'negotiation'];

export function money(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
export function toDateStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function todayStr() { return toDateStr(new Date()); }
export function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return toDateStr(d); }
export function fmtDate(s) {
  if (!s) return '—';
  return new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function uid() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
export function pendingOf(l) { return Math.max(0, (+l.amount || 0) - (+l.advance || 0)); }

// Indian number validate karo. Mobile (6-9 se shuru 10 digit) hi WhatsApp ke liye sahi hai.
// Landline valid phone hai lekin WhatsApp uspar aam taur par nahi chalta — alag mark karo.
export function validateIndianPhone(raw) {
  if (!raw) return { valid: false, kind: 'invalid', display: '', wa: '' };
  const parts = String(raw).split(/[;,/]/).map((p) => p.trim()).filter(Boolean);
  let landline = null;
  for (const part of parts) {
    let d = part.replace(/\D/g, '');
    if (d.startsWith('0091')) d = d.slice(4);
    if (d.length === 12 && d.startsWith('91')) {
      const rest = d.slice(2);
      if (/^[6-9]\d{9}$/.test(rest)) {
        return { valid: true, kind: 'mobile', display: '+91 ' + rest, wa: '91' + rest };
      }
      // +91 ke baad STD landline (jaise +91-11-4470 9174)
      if (!landline) landline = { valid: true, kind: 'landline', display: part, wa: '' };
      continue;
    }
    if (d.length === 11 && d.startsWith('0')) {
      const rest = d.slice(1);
      if (/^[6-9]\d{9}$/.test(rest)) {
        return { valid: true, kind: 'mobile', display: '+91 ' + rest, wa: '91' + rest };
      }
      // STD landline: 0 + area code + number (kul 11 digit)
      if (!landline) landline = { valid: true, kind: 'landline', display: part, wa: '' };
      continue;
    }
    if (/^[6-9]\d{9}$/.test(d)) {
      return { valid: true, kind: 'mobile', display: '+91 ' + d, wa: '91' + d };
    }
    if (d.length >= 11 && d.length <= 12 && d.startsWith('91')) {
      // +91 ke baad landline (jaise +91-11-xxxx xxxx)
      if (!landline) landline = { valid: true, kind: 'landline', display: part, wa: '' };
    }
  }
  if (landline) return landline;
  return { valid: false, kind: 'invalid', display: String(raw).trim(), wa: '' };
}

// Country calling codes (common) — national number ko international banane ke liye
export const CALLING_CODES = {
  in:'91', ae:'971', gb:'44', us:'1', ca:'1', au:'61', sg:'65', my:'60', id:'62', th:'66',
  ph:'63', vn:'84', pk:'92', bd:'880', lk:'94', np:'977', qa:'974', sa:'966', kw:'965',
  om:'968', bh:'973', de:'49', fr:'33', it:'39', es:'34', nl:'31', ie:'353', nz:'64',
  za:'27', ng:'234', ke:'254', eg:'20', tr:'90', jp:'81', kr:'82', cn:'86', hk:'852',
  br:'55', mx:'52', ar:'54', cl:'56', co:'57', pe:'51', pt:'351', be:'32', ch:'41',
  at:'43', se:'46', no:'47', dk:'45', fi:'358', pl:'48', cz:'420', gr:'30', ru:'7',
};

// International number validate karo. countryCodeHint = ISO code jaise 'ae', 'gb', 'in'.
// Sirf wahi number WhatsApp ke liye do jo saaf international format mein ban sake.
export function validatePhone(raw, countryCodeHint) {
  if (!raw) return { valid:false, kind:'invalid', display:'', wa:'' };
  const cc = (countryCodeHint || '').toLowerCase();
  if (cc === 'in') return validateIndianPhone(raw);
  const parts = String(raw).split(/[;,/]/).map((x) => x.trim()).filter(Boolean);
  for (const part of parts) {
    const hasPlus = part.trim().startsWith('+');
    let d = part.replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    // Indian number kahin bhi ho toh Indian rules
    if (d.length === 12 && d.startsWith('91')) return validateIndianPhone(part);
    if (!hasPlus && !cc && /^[6-9]\d{9}$/.test(d)) return validateIndianPhone(part);
    if (!hasPlus && cc && CALLING_CODES[cc]) {
      const code = CALLING_CODES[cc];
      if (d.startsWith('0')) d = d.slice(1);
      if (!d.startsWith(code)) d = code + d;
    }
    // E.164: 8-15 digit, pehla digit 0 nahi
    if (/^[1-9]\d{7,14}$/.test(d)) {
      return { valid:true, kind:'mobile', display:'+' + d, wa:d };
    }
  }
  return { valid:false, kind:'invalid', display:String(raw).trim(), wa:'' };
}

export function waLink(phone, msg) {
  const v = validatePhone(phone);
  if (!v.wa) return '';
  return 'https://wa.me/' + v.wa + '?text=' + encodeURIComponent(msg || '');
}

export function signature(settings) {
  const s = settings || {};
  return '\n\n— ' + (s.name || '') + (s.business ? ', ' + s.business : '') +
    (s.phone ? '\nWhatsApp: ' + s.phone : '') + (s.website ? '\n' + s.website : '');
}

export function templateMessage(lead, type, tone, lang, extra, settings) {
  const s = settings || {};
  const name = (lead.name || '').split(' ')[0] || 'there';
  const biz = lead.business || lead.name || 'your business';
  const svc = lead.service || 'Website Development';
  const amt = lead.amount ? money(lead.amount) : (s.price ? money(s.price) : '');
  const pend = money(pendingOf(lead));
  const hi = lang === 'hinglish';
  const T = {
    pitch: hi
      ? `Hello ${name}, main ${s.name || ''} ${s.business || ''} se. Maine ${biz} ka online presence dekha — ek professional website se customers aapko Google par aasani se dhoondh payenge aur WhatsApp par seedha enquiry karenge. Main pehle ek free sample homepage design bana kar dikha sakti hun, pasand aaye tabhi aage badhenge. Kya main sample bhej dun?`
      : `Hello ${name}, this is ${s.name || ''} from ${s.business || ''}. I checked ${biz} online — a professional website will help customers find you on Google and enquire directly on WhatsApp. I can first make a free sample homepage design for you; we proceed only if you like it. Shall I send the sample?`,
    followup: hi
      ? `Hello ${name}, bas follow-up kar rahi thi. ${biz} ke liye ${svc} par aapne kuch socha? Koi sawaal ho toh bata dijiye, main sample design bhi bhej sakti hun.`
      : `Hello ${name}, just following up. Did you get a chance to think about ${svc} for ${biz}? Happy to answer any questions, and I can also share a sample design first.`,
    price: hi
      ? `Hello ${name}, ${svc} ka total ${amt} hoga. Isme design, mobile-friendly pages aur WhatsApp enquiry button sab included hai. 30% advance se kaam start hota hai, baaki website live hone par. Kya main details bhej dun?`
      : `Hello ${name}, the total for ${svc} will be ${amt}. It includes design, mobile-friendly pages and a WhatsApp enquiry button. We start with 30% advance, and the rest is due when the website goes live. Shall I share the details?`,
    proposal: hi
      ? `Hello ${name}, ${biz} ke liye mera proposal: ${svc} sirf ${amt} mein. Pehle free sample design, pasand aane par hi advance. Website live hone ke baad bhi main support dungi. Agar theek lage toh bas "start" likh dijiye, main aaj hi shuru kar dungi.`
      : `Hello ${name}, here is my proposal for ${biz}: ${svc} at ${amt}. First a free sample design — advance only if you like it. I will also support you after the website goes live. If this works, just reply "start" and I will begin today.`,
    payment: hi
      ? `Hello ${name}, ek chhota sa reminder — ${biz} ka ${pend} payment pending hai${lead.dueDate ? ', due date ' + fmtDate(lead.dueDate) + ' hai' : ''}. Jab convenient ho bhej dijiyega, aur screenshot share kar dijiyega taaki main confirm kar dun. Dhanyavaad!`
      : `Hello ${name}, a gentle reminder — ${pend} is pending for ${biz}${lead.dueDate ? ', due on ' + fmtDate(lead.dueDate) : ''}. Please send it whenever convenient and share the screenshot so I can confirm. Thank you!`,
    closing: hi
      ? `Koi baat nahi ${name}, samajh sakti hun. Jab bhi ${biz} ke liye website ya social media ki zaroorat ho, bas message kar dijiyega. Aapka time dene ke liye dhanyavaad!`
      : `No problem at all, ${name}, I understand. Whenever ${biz} needs a website or social media help, just message me. Thank you for your time!`,
  };
  let msg = T[type] || T.followup;
  if (tone === 'short') {
    msg = msg.split('. ').slice(0, 2).join('. ');
    if (!msg.endsWith('.')) msg += '.';
  }
  if (tone === 'friendly' && !hi) msg = msg.replace(/^Hello/, 'Hi');
  if (extra) msg += '\n\n' + extra;
  return msg + signature(s);
}

export function quickMessage(lead, settings) {
  const type = lead.status === 'new' ? 'pitch'
    : (pendingOf(lead) > 0 && lead.status === 'won') ? 'payment' : 'followup';
  return templateMessage(lead, type, 'professional', 'english', '', settings);
}

// AI chat se mile contact ke liye pehla pitch (website hai ya nahi, us hisaab se sach wording)
export function contactPitch(contact, settings) {
  const s = settings || {};
  const biz = contact.name;
  const line = contact.website
    ? `I saw ${biz} online and noticed your website. I help local businesses upgrade their website so customers can enquire directly on WhatsApp. I can first share a free sample redesign of your homepage — we proceed only if you like it. Shall I send the sample?`
    : `I found ${biz} in online listings, but I could not see a website for it. A professional website will help customers find you on Google and enquire directly on WhatsApp. I can first make a free sample homepage design for you — we proceed only if you like it. Shall I send the sample?`;
  return `Hello, this is ${s.name || ''} from ${s.business || ''}. ${line}` + signature(s);
}
