// AI message generator — key sirf server par (Vercel env: AI_API_KEY).
// Key na ho ya AI fail ho toh smart template message milta hai.
import { templateMessage, money, pendingOf, signature } from '../../../lib/templates';

export const runtime = 'nodejs';
export const maxDuration = 30;

const TYPE_GUIDE = {
  pitch: 'a first outreach pitch. Lead with website development first, social media/video editing only as secondary. Offer a free sample homepage design. End with one easy question.',
  followup: 'a polite follow-up to an earlier pitch. Short, no pressure, remind of the free sample offer, end with one easy question.',
  price: 'a price reply. State the total clearly, what is included, 30% advance to start and the rest on going live.',
  proposal: 'a short proposal with the offer, price, free sample first, and a clear next step to start.',
  payment: 'a gentle payment reminder for the pending amount. Polite, no pressure, ask for a screenshot after payment.',
  closing: 'a polite closing reply for someone who said not interested. Thank them, leave the door open, do not push.',
};

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* khaali */ }
  const { lead = {}, type = 'followup', tone = 'professional', language = 'english', extra = '', settings = {} } = body;

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return Response.json({ mode: 'template', message: templateMessage(lead, type, tone, language, extra, settings) });
  }

  const baseUrl = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const pending = pendingOf(lead);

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
    'Return only the message text, nothing else.',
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
    extra ? 'Extra point to include: ' + extra : '',
  ].filter(Boolean).join('\n');

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    const r = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        temperature: 0.7, max_tokens: 300,
      }),
    });
    clearTimeout(t);
    if (!r.ok) throw new Error('AI API error ' + r.status);
    const data = await r.json();
    let message = (data.choices?.[0]?.message?.content || '').trim();
    if (!message) throw new Error('AI se khaali reply aaya');
    message += signature(settings);
    return Response.json({ mode: 'ai', message });
  } catch {
    return Response.json({
      mode: 'template',
      message: templateMessage(lead, type, tone, language, extra, settings),
      note: 'AI call fail hui, template message diya gaya',
    });
  }
}
