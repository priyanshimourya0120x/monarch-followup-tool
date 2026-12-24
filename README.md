# Monarch FollowUp Assistant

Freelancers ke liye AI tool — Made by **Monarch Media** (24 December 2026).
Contact: +91 8882374164 • pihucreators.in

## Kya karta hai

- **🤖 AI Chat contacts:** "Laxmi Nagar ke parlours" ya "Nirman Vihar mein jinhe website chahiye"
  likho — system area + category samajh kar **asli number wale** business contacts deta hai.
  Data OpenStreetMap (Overpass API, free) se aata hai. **Number kabhi invent nahi hota** —
  sirf wahi business dikhta hai jiska phone public listing mein hai. Kam milein toh app
  sach batata hai, fake number jodkar list nahi bharta.
- **Roz maximum 20 contacts** — din ka counter save hota hai. List ki last line mein
  WhatsApp restriction/band hone ki warning hamesha dikhti hai.
- Har contact: naam, sahi number (mobile par tap = WhatsApp ready message ke saath),
  5–6 line summary (kya karte hain, kahan hain, website hai ya nahi, pitch angle).
  Website listing mein na dikhe toh wording hoti hai "online listing mein website nahi dikhi".
  Landline par call button, galat number par "number verify karo" — WhatsApp button nahi milta.
- **Leads, follow-ups, payments** tracker, ek click mein contact ko lead banana.
- **AI message generator:** pitch / follow-up / price / proposal / payment / closing,
  tone + English/Hinglish. AI key ho toh AI, na ho toh smart template.
- **1 month free trial**, phir ₹299 Starter / ₹499 Pro (payment abhi manual UPI/WhatsApp).
- Mobile par app jaisa interface (neeche bottom navigation), premium cream/gold theme,
  Monarch Media logo, animations + halke sound effects (mute toggle ke saath).

## Tech

Next.js (App Router). API routes:

- `app/api/leads/route.js` — chat query parse → Nominatim geocode → Overpass search.
- `app/api/ai/route.js` — AI message (key server-side only).

Data abhi user ke browser `localStorage` mein hai (login/database agla step hai).
Trial/plan limits UI level par hain, payment enforcement nahi hai.

## Vercel par deploy

1. Is folder ko GitHub repo mein push karo.
2. [vercel.com/new](https://vercel.com/new) par repo **Import** karo → **Deploy**.
   Framework Next.js apne aap detect hoga, koi setting change nahi karni.
3. AI mode ke liye (optional): Vercel Project → Settings → Environment Variables:
   - `AI_API_KEY` — tumhari AI API key (OpenAI-compatible)
   - `AI_MODEL` — optional, default `gpt-4o-mini`
   - `AI_BASE_URL` — optional, default `https://api.openai.com/v1`
   Key set karke redeploy karo. Key kabhi code/GitHub mein mat dalna.
4. Domain: Project → Settings → Domains → apna domain add karo aur DNS instructions follow karo.

## Local test

```bash
npm install
npm run build
npm start        # http://localhost:3000
# ya development ke liye: npm run dev
```

## Approx cost

- Hosting (Vercel Hobby): ₹0 shuruaat mein.
- OpenStreetMap/Nominatim/Overpass: free (fair-use limits hain, isliye roz 20 contacts cap sahi hai).
- AI API: pay-per-use, kam users par mahine ka lagbhag ₹500–2,000 ke andar.
- Domain: lagbhag ₹800–1,200/saal (optional, baad mein).
- WhatsApp API nahi use hoti — `wa.me` links se user khud send dabata hai, kharcha ₹0.

## Dhyaan dein

- Contacts public listing se hain; kuch numbers purane/band ho sakte hain. Message bhejne
  se pehle naam/number dekh lena. Koi "not interested" bole toh dobara message mat bhejna.
- Ek din mein zyada leads ko WhatsApp karne se number restriction par ja sakta hai ya
  band ho sakta hai — isiliye roz 20 ki limit hai.
