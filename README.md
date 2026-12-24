# FollowUp Assistant — Freelancer Client Follow-up Tool

Freelancers aur chhoti agencies ke liye tool: leads, roz ke follow-up reminders,
ready WhatsApp messages, AI message generator aur payment tracker.
**Pehla 1 month completely free trial**, phir ₹299/month (Starter) aur ₹499/month (Pro).

## Kya-kya hai

- **Dashboard** — total leads, aaj ke follow-ups, overdue, garam (hot) leads, payment pending
- **Leads** — add/edit/delete, search, status filter (new → interested → proposal → negotiation → won/lost)
- **Follow-up list** — overdue / aaj / aane wale 7 din, ek click par WhatsApp ready message ke saath
  (message user khud send karta hai — WhatsApp API nahi hai, isliye koi extra kharcha nahi)
- **AI Message Generator** — first pitch, follow-up, price reply, proposal, payment reminder,
  polite closing; tone (professional/friendly/short) aur language (English/Hinglish) choose karo.
  AI key na ho toh smart template se message banta hai aur UI mein "Template mode" dikhta hai
- **Payment tracker** — amount, advance, pending, due date, ek click reminder
- **Plans page** — 1 month free trial (start date save hoti hai, din bache dikhte hain), ₹299 / ₹499 plans
- **Settings** — naam, business, WhatsApp number, website, services, default price (signature mein jata hai)
- **CSV export / import** — leads download karo ya purani list upload karo
- Data abhi browser ke **localStorage** mein save hota hai (har user ka data uske apne phone/browser mein).
  Baad mein login + database (Supabase free tier) jodna ho toh `app.js` ke load/save functions badalne honge.

## Files

```
index.html      — app ka page (sab screens)
styles.css      — cream/gold premium light design, mobile-friendly
app.js          — saara app logic + template messages
api/ai.js       — Vercel serverless function, AI key sirf server par rehti hai
vercel.json     — hosting config
```

## Local test kaise karein

Sirf frontend dekhna ho toh folder mein ye chalao aur browser mein `http://localhost:8000` kholo:

```bash
cd freelancer-followup-tool
python3 -m http.server 8000
```

Note: is simple server par `/api/ai` nahi chalega, isliye message **template mode** mein banega —
ye normal hai, app phir bhi pura kaam karega.

AI function ke saath pura test karna ho toh Vercel CLI use karo:

```bash
npm i -g vercel
vercel dev
```

## Vercel par deploy (free)

1. [vercel.com](https://vercel.com) par free account banao (GitHub se login sabse aasan hai).
2. Is folder ko GitHub repo mein daalo, ya computer se seedha: folder mein `vercel` command chalao
   aur sawaalon ke jawab do (project name de do, baaki default).
3. Vercel dashboard mein project kholo → **Deployments** mein live link milega
   (jaise `followup-assistant.vercel.app`). Phone par khol kar test karo.
4. Har baar code badlo toh `vercel --prod` chalane se naya version live ho jayega.

## AI key kaise set karein (AI mode ON karne ke liye)

1. Kisi AI provider se API key lo (OpenAI-compatible koi bhi chalegi, jaise OpenAI).
   Key lene mein card lag sakta hai, lekin kharcha sirf use par hota hai — chhota balance rakho
   aur provider dashboard mein monthly limit zaroor set karo.
2. Vercel dashboard → apna project → **Settings → Environment Variables** mein ye add karo:
   - `AI_API_KEY` = tumhari key (**kabhi code ya GitHub mein mat dalna**)
   - `AI_MODEL` = model ka naam (optional, default `gpt-4o-mini` — sasta aur tez hai)
   - `AI_BASE_URL` = sirf tab jab OpenAI ke alawa koi provider use karo
     (optional, default `https://api.openai.com/v1`)
3. Environment variable add karne ke baad **Deployments → Redeploy** karo.
4. App mein upar "🤖 AI mode" badge dikhega jab pehla AI message banega.
   Key na ho ya AI fail ho jaye toh app khud template message de deta hai — user kabhi atakta nahi.

## Apna domain kaise jodein

1. Domain kharido (jaise GoDaddy / Hostinger / Cloudflare se, approx ₹800–1,200/saal `.in` ya `.com`).
2. Vercel dashboard → project → **Settings → Domains** → apna domain likho (jaise `app.tumharadomain.in`).
3. Vercel jo DNS record dikhaye (A record ya CNAME), wo domain wali site ke DNS settings mein daal do.
4. Kuch minute se kuch ghante mein domain live ho jayega, HTTPS (taala wala) Vercel khud free mein de deta hai.

## Approx kharcha

| Cheez | Shuruaat mein |
|---|---|
| Vercel hosting | ₹0 (free tier, chhote tool ke liye kaafi) |
| Domain | ~₹800–1,200 / saal (optional, baad mein bhi le sakti ho) |
| AI API | Sirf use par paisa. Ek message ka kharcha kuch paise hi hota hai; kam users par mahine ka ~₹500–2,000 ke andar. Provider par monthly limit set rakho |
| WhatsApp | ₹0 — normal wa.me links hain, WhatsApp API nahi hai |
| Database | Abhi ₹0 (localStorage). Baad mein Supabase free tier |

**Salah:** pehle free Vercel link par 10 logo ko free trial use karwao. Jo roz use kare,
usi ke hisaab se features badhao. Users aane se pehle domain/AI par zyada paisa mat lagao.

## Aage kya jod sakte hain (baad mein)

- Login + Supabase database (data har device par milega)
- Razorpay payment link (₹299/₹499 plan ke liye) — secret key hamesha server-side
- Roz subah follow-up reminder (email/WhatsApp) — iske liye backend chahiye hoga
