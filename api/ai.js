// Vercel serverless function — AI API key sirf server par rehti hai.
// Vercel dashboard > Project > Settings > Environment Variables mein set karo:
//   AI_API_KEY   (zaroori, AI mode ke liye)
//   AI_MODEL     (optional, default: gpt-4o-mini)
//   AI_BASE_URL  (optional, default: https://api.openai.com/v1 — koi bhi OpenAI-compatible API)
// Key na ho toh ye function template message bhejta hai, app phir bhi chalta hai.

function money(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }

function templateMessage(lead, type, tone, lang, extra, settings) {
  const s = settings || {};
  const name = (lead.name || '').split(' ')[0] || 'there';
  const biz = lead.business || 'your business';
  const svc = lead.service || 'Website Development';
  const amt = lead.amount ? money(lead.amount) : (s.price ? money(s.price) : '');
  const pend = money(Math.max(0, (+lead.amount || 0) - (+lead.advance || 0)));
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
      ? `Hello ${name}, ${biz} ke liye mera proposal: ${svc} sirf ${amt} mein. Pehle free sample design, pasand aane par hi advance. Agar theek lage toh bas "start" likh dijiye, main aaj hi shuru kar dungi.`
      : `Hello ${name}, here is my proposal for ${biz}: ${svc} at ${amt}. First a free sample design — advance only if you like it. If this works, just reply "start" and I will begin today.`,
    payment: hi
      ? `Hello ${name}, ek chhota sa reminder — ${biz} ka ${pend} payment pending hai. Jab convenient ho bhej dijiyega, aur screenshot share kar dijiyega taaki main confirm kar dun. Dhanyavaad!`
      : `Hello ${name}, a gentle reminder — ${pend} is pending for ${biz}. Please send it whenever convenient and share the screenshot so I can confirm. Thank you!`,
    closing: hi
      ? `Koi baat nahi ${name}, samajh sakti hun. Jab bhi ${biz} ke liye website ya social media ki zaroorat ho, bas message kar dijiyega. Aapka time dene ke liye dhanyavaad!`
      : `No problem at all, ${name}, I understand. Whenever ${biz} needs a website or social media help, just message me. Thank you for your time!`
  };
  let msg = T[type] || T.followup;
  if (tone === 'short') {
    msg = msg.split('. ').slice(0, 2).join('. ');
    if (!msg.endsWith('.')) msg += '.';
  }
  if (extra) msg += '\n\n' + extra;
  msg += '\n\n— ' + (s.name || '') + (s.business ? ', ' + s.business : '') +
    (s.phone ? '\nWhatsApp: ' + s.phone : '') + (s.website ? '\n' + s.website : '');
  return msg;
}

const TYPE_GUIDE = {
  pitch: 'a first outreach pitch. Lead with website development first, social media/video editing only as secondary. Offer a free sample homepage design. End with one easy question.',
  followup: 'a polite follow-up to an earlier pitch. Short, no pressure, remind of the free sample offer, end with one easy question.',
  price: 'a price reply. State the total clearly, what is included, 30% advance to start and the rest on going live.',
  proposal: 'a short proposal with the offer, price, free sample first, and a clear next step to start.',
  payment: 'a gentle payment reminder for the pending amount. Polite, no pressure, ask for a screenshot after payment.',
  closing: 'a polite closing reply for someone who said not interested. Thank them, leave the door open, do not push.'
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Sirf POST chalega' });
  }
  const { lead = {}, type = 'followup', tone = 'professional',
          language = 'english', extra = '', settings = {} } = req.body || {};

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      mode: 'template',
      message: templateMessage(lead, type, tone, language, extra, settings)
    });
  }

  const baseUrl = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const pending = Math.max(0, (+lead.amount || 0) - (+lead.advance || 0));

  const system = [
    'You write short WhatsApp messages for an Indian freelancer/agency owner to send to local business leads.',
    'Rules: keep it short (under 90 words). Never start with "Namaste".',
    language === 'hinglish'
      ? 'Write in simple Hinglish (Hindi in Roman script mixed with English), polite aap-form.'
      : 'Write in short professional English.',
    tone === 'short' ? 'Make it very short: 2-3 lines maximum.'
      : tone === 'friendly' ? 'Tone: warm and friendly but professional.'
      : 'Tone: professional and confident.',
    'Never invent fake clients, results, discounts or guarantees.',
    'Do not add a signature; the app adds it separately.',
    'Return only the message text, nothing else.'
  ].join(' ');

  const user = [
    'Write ' + (TYPE_GUIDE[type] || TYPE_GUIDE.followup),
    'Lead name: ' + (lead.name || ''),
    'Business: ' + (lead.business || ''),
    'Service: ' + (lead.service || 'Website Development'),
    'Status: ' + (lead.status || 'new'),
    lead.amount ? 'Total amount: ' + money(lead.amount) : '',
    pending > 0 ? 'Pending amount: ' + money(pending) : '',
    lead.dueDate ? 'Payment due date: ' + lead.dueDate : '',
    lead.notes ? 'Notes: ' + lead.notes : '',
    'Sender: ' + (settings.name || '') + ' from ' + (settings.business || ''),
    settings.services ? 'Sender services: ' + settings.services : '',
    extra ? 'Extra point to include: ' + extra : ''
  ].filter(Boolean).join('\n');

  try {
    const r = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ],
        temperature: 0.7,
        max_tokens: 300
      })
    });
    if (!r.ok) throw new Error('AI API error ' + r.status);
    const data = await r.json();
    let message = (data.choices?.[0]?.message?.content || '').trim();
    if (!message) throw new Error('AI se khaali reply aaya');
    message += '\n\n— ' + (settings.name || '') +
      (settings.business ? ', ' + settings.business : '') +
      (settings.phone ? '\nWhatsApp: ' + settings.phone : '') +
      (settings.website ? '\n' + settings.website : '');
    return res.status(200).json({ mode: 'ai', message });
  } catch (e) {
    // AI fail ho jaye toh bhi user ko message mile — template fallback
    return res.status(200).json({
      mode: 'template',
      message: templateMessage(lead, type, tone, language, extra, settings),
      note: 'AI call fail hui, template message diya gaya'
    });
  }
};
