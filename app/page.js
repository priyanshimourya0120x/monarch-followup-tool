'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  STATUS_LABEL, HOT, money, todayStr, addDays, fmtDate, uid, pendingOf,
  validateIndianPhone, validatePhone, waLink, templateMessage, quickMessage, contactPitch,
} from '../lib/templates';

const LS = {
  leads: 'ff_leads', settings: 'ff_settings', trial: 'ff_trial_start',
  daily: 'ff_daily_contacts', sound: 'ff_sound', mode: 'ff_ai_mode',
};
const DAILY_LIMIT = 20;
const WARNING = 'Dhyaan dein: ek din mein zyada leads ko WhatsApp message bhejne se aapka WhatsApp restriction par ja sakta hai ya band ho sakta hai. Roz sirf 20 leads ko hi message bhejein.';
const DEFAULT_SETTINGS = {
  name: 'Priyanshi', business: 'Monarch Media', phone: '8882374164',
  website: 'pihucreators.in', services: 'Website Development, Social Media, Video Editing', price: 7999,
};
const NAV = [
  { key: 'dashboard', icon: '🏠', label: 'Home' },
  { key: 'chat', icon: '🤖', label: 'AI Chat' },
  { key: 'leads', icon: '👥', label: 'Leads' },
  { key: 'followups', icon: '⏰', label: 'Follow-up' },
  { key: 'ai', icon: '✨', label: 'AI Message' },
  { key: 'payments', icon: '💰', label: 'Payments' },
  { key: 'pricing', icon: '🎁', label: 'Plans' },
  { key: 'settings', icon: '⚙️', label: 'Settings' },
];
const BOTTOM_NAV = ['dashboard', 'chat', 'leads', 'followups', 'payments', 'settings'];

function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
  catch { return fallback; }
}

// chhote sound effects Web Audio se (koi file nahi)
let audioCtx = null;
function beep(kind, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const notes = kind === 'success' ? [660, 880, 1320] : kind === 'pop' ? [520] : [440];
    notes.forEach((f, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + i * 0.09 + 0.22);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(audioCtx.currentTime + i * 0.09); o.stop(audioCtx.currentTime + i * 0.09 + 0.25);
    });
  } catch { /* sound na chale toh koi baat nahi */ }
}

function useCountUp(value) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (!target) { setShown(0); return; }
    let raf; const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 700);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

function Stat({ num, label, moneyFmt }) {
  const shown = useCountUp(num);
  return (
    <div className="stat">
      <div className="num">{moneyFmt ? money(shown) : shown}</div>
      <div className="lbl">{label}</div>
    </div>
  );
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('dashboard');
  const [leads, setLeads] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [trialStart, setTrialStart] = useState(null);
  const [daily, setDaily] = useState({ date: '', count: 0 });
  const [soundOn, setSoundOn] = useState(true);
  const [aiMode, setAiMode] = useState('template');
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    const savedLeads = load(LS.leads, []);
    // purane sample leads jinke number fake the, unhe hata do
    setLeads((Array.isArray(savedLeads) ? savedLeads : []).filter((l) => !l.sample));
    setSettings({ ...DEFAULT_SETTINGS, ...load(LS.settings, {}) });
    setTrialStart(localStorage.getItem(LS.trial));
    const d = load(LS.daily, { date: '', count: 0 });
    setDaily(d.date === todayStr() ? d : { date: todayStr(), count: 0 });
    setSoundOn(load(LS.sound, true));
    setAiMode(load(LS.mode, 'template'));
    setReady(true);
  }, []);

  useEffect(() => { if (ready) localStorage.setItem(LS.leads, JSON.stringify(leads)); }, [leads, ready]);
  useEffect(() => { if (ready) localStorage.setItem(LS.settings, JSON.stringify(settings)); }, [settings, ready]);
  useEffect(() => { if (ready) localStorage.setItem(LS.daily, JSON.stringify(daily)); }, [daily, ready]);
  useEffect(() => { if (ready) localStorage.setItem(LS.sound, JSON.stringify(soundOn)); }, [soundOn, ready]);

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }
  function go(v) { setView(v); beep('click', soundOn); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  const trialLeft = useMemo(() => {
    if (!trialStart) return null;
    const diff = Math.floor((new Date(todayStr()) - new Date(trialStart)) / 86400000);
    return 30 - diff;
  }, [trialStart]);
  const dailyLeft = Math.max(0, DAILY_LIMIT - (daily.date === todayStr() ? daily.count : 0));

  const groups = useMemo(() => {
    const t = todayStr(); const week = addDays(7);
    const act = leads.filter((l) => l.status !== 'lost' && l.nextFollowup && l.status !== 'won');
    return {
      overdue: act.filter((l) => l.nextFollowup < t).sort((a, b) => a.nextFollowup.localeCompare(b.nextFollowup)),
      today: act.filter((l) => l.nextFollowup === t),
      upcoming: act.filter((l) => l.nextFollowup > t && l.nextFollowup <= week)
        .sort((a, b) => a.nextFollowup.localeCompare(b.nextFollowup)),
    };
  }, [leads]);
  const dueCount = groups.overdue.length + groups.today.length;

  function startTrial() {
    if (!trialStart) {
      localStorage.setItem(LS.trial, todayStr());
      setTrialStart(todayStr());
      beep('success', soundOn);
      showToast('🎁 Free trial start ho gaya! 30 din sab free hai.');
    }
  }

  function addLeadFromContact(contact) {
    if (leads.some((l) => l.phone && contact.waNumber && validatePhone(l.phone).wa === contact.waNumber)) {
      showToast('Ye contact pehle se Leads mein hai.');
      return;
    }
    const lead = {
      id: uid(), name: contact.name, business: contact.name,
      phone: contact.phoneDisplay || contact.phoneRaw, service: 'Website Development',
      status: 'new', nextFollowup: todayStr(), amount: 0, advance: 0, dueDate: '',
      notes: `${contact.categoryLabel} • ${contact.summary?.[0] || ''} ${contact.website ? 'Website: ' + contact.website : 'Online listing mein website nahi dikhi.'}`,
    };
    setLeads((prev) => [lead, ...prev]);
    beep('success', soundOn);
    showToast('✅ ' + contact.name + ' Leads mein add ho gaya.');
  }

  if (!ready) {
    return <div style={{ minHeight: '100dvh', background: 'var(--bg)' }} />;
  }

  return (
    <>
      <div className="shell">
        <aside className="sidebar">
          <div className="side-logo">
            <img src="/monarch-logo.svg" alt="Monarch Media logo" />
            <div><b>FollowUp</b><span>Assistant</span></div>
          </div>
          {NAV.map((n) => (
            <button key={n.key} className={'nav-btn' + (view === n.key ? ' active' : '')} onClick={() => go(n.key)}>
              <span className="ic">{n.icon}</span>{n.label}
              {n.key === 'followups' && dueCount > 0 && <span className="nav-badge">{dueCount}</span>}
              {n.key === 'chat' && <span className="nav-badge gold">{dailyLeft}</span>}
            </button>
          ))}
          <div style={{ marginTop: 'auto', fontSize: 12.5, color: 'var(--muted)', padding: '0 8px', lineHeight: 1.6 }}>
            {trialLeft === null ? '🎁 1 month free trial ready hai'
              : trialLeft > 0 ? `🎁 Free trial: ${trialLeft} din bache`
              : '⏳ Trial khatam — Plans dekho'}
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <img src="/monarch-logo.svg" alt="Monarch Media" />
            <div>
              <h1>Welcome Freelancers</h1>
              <p>Duniya bhar ke asli business contacts • AI messages • Follow-up asaan</p>
            </div>
            <span className="trial-chip">
              {trialLeft === null ? '1 month FREE trial' : trialLeft > 0 ? trialLeft + ' din free bache' : 'Plans dekho'}
            </span>
          </div>

          {view === 'dashboard' && (
            <Dashboard leads={leads} groups={groups} settings={settings} go={go}
              trialLeft={trialLeft} startTrial={startTrial} dailyLeft={dailyLeft} />
          )}
          {view === 'chat' && (
            <AiChat settings={settings} dailyLeft={dailyLeft}
              onContacts={(n) => setDaily((d) => ({ date: todayStr(), count: (d.date === todayStr() ? d.count : 0) + n }))}
              addLead={addLeadFromContact} showToast={showToast} soundOn={soundOn} go={go} />
          )}
          {view === 'leads' && (
            <Leads leads={leads} setLeads={setLeads} settings={settings} go={go}
              showToast={showToast} soundOn={soundOn} />
          )}
          {view === 'followups' && (
            <Followups groups={groups} leads={leads} setLeads={setLeads} settings={settings}
              showToast={showToast} soundOn={soundOn} />
          )}
          {view === 'ai' && (
            <AiMessage leads={leads} settings={settings} aiMode={aiMode}
              setAiMode={(m) => { setAiMode(m); localStorage.setItem(LS.mode, m); }}
              showToast={showToast} soundOn={soundOn} go={go} />
          )}
          {view === 'payments' && (
            <Payments leads={leads} setLeads={setLeads} settings={settings} showToast={showToast} soundOn={soundOn} />
          )}
          {view === 'pricing' && (
            <Pricing settings={settings} trialLeft={trialLeft} startTrial={startTrial} soundOn={soundOn} />
          )}
          {view === 'settings' && (
            <Settings settings={settings} setSettings={setSettings} leads={leads} setLeads={setLeads}
              aiMode={aiMode} showToast={showToast} soundOn={soundOn} setSoundOn={setSoundOn} />
          )}

          <footer className="footer">
            <img src="/monarch-logo.svg" alt="Monarch Media" />
            <span><b>Made by Monarch Media</b> • 24 December 2026 ko banaya gaya</span>
            <span>📞 +91 8882374164</span>
            <a href="https://pihucreators.in" target="_blank" rel="noreferrer">pihucreators.in</a>
            <button className="btn small mute-btn" onClick={() => setSoundOn((s) => !s)}>
              {soundOn ? '🔊 Sound ON' : '🔇 Sound OFF'}
            </button>
          </footer>
        </main>
      </div>

      <nav className="bottom-nav">
        {BOTTOM_NAV.map((key) => {
          const n = NAV.find((x) => x.key === key);
          return (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => go(key)}>
              <span className="ic">{n.icon}</span>{n.label}
              {key === 'followups' && dueCount > 0 && <span className="nav-badge">{dueCount}</span>}
              {key === 'chat' && <span className="nav-badge gold">{dailyLeft}</span>}
            </button>
          );
        })}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

function WaButton({ lead, settings, label, message }) {
  const link = waLink(lead.phone, message || quickMessage(lead, settings));
  if (!link) {
    return <span className="tag red" title="Number WhatsApp ke liye sahi nahi lagta">⚠️ Number verify karo</span>;
  }
  return (
    <a className="btn small whatsapp" href={link} target="_blank" rel="noreferrer">💬 {label || 'WhatsApp'}</a>
  );
}

function Dashboard({ leads, groups, settings, go, trialLeft, startTrial, dailyLeft }) {
  const active = leads.filter((l) => l.status !== 'lost');
  const due = [...groups.overdue, ...groups.today];
  const pays = active.filter((l) => pendingOf(l) > 0).sort((a, b) => pendingOf(b) - pendingOf(a)).slice(0, 5);
  return (
    <section className="view">
      <h2 className="page">Namaste, {settings.name} 👋</h2>
      <p className="sub">Aaj ka kaam ek nazar mein. Pehle AI Chat se contacts lao, phir WhatsApp par message bhejo.</p>

      <div className="stats">
        <Stat num={active.length} label="Total Leads" />
        <Stat num={groups.today.length} label="Aaj Follow-up" />
        <Stat num={groups.overdue.length} label="Overdue" />
        <Stat num={leads.filter((l) => HOT.includes(l.status)).length} label="🔥 Garam Leads" />
        <Stat num={dailyLeft} label="Aaj ke Contacts Bache" />
        <Stat num={active.reduce((s, l) => s + pendingOf(l), 0)} label="Payment Pending" moneyFmt />
      </div>

      <div className="card">
        <h3>🤖 AI Chat se aaj ke contacts lao</h3>
        <p className="mini-sub" style={{ fontSize: 14.5 }}>
          Duniya ke kisi bhi sheher ka naam likho, jaise <b>“Dubai ke salons”</b>, <b>“London dentists”</b> ya <b>“Laxmi Nagar ke parlours”</b> —
          asli number wale business milenge, roz maximum 20.
        </p>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={() => go('chat')}>🤖 AI Chat Kholo</button>
          {trialLeft === null && <button className="btn" onClick={startTrial}>🎁 1 Month Free Trial Start Karo</button>}
          {trialLeft !== null && trialLeft > 0 && <span className="tag green">✅ Free trial chal raha hai — {trialLeft} din bache</span>}
          {trialLeft !== null && trialLeft <= 0 && <button className="btn" onClick={() => go('pricing')}>Plans Dekho</button>}
        </div>
      </div>

      <div className="card">
        <h3>⏰ Aaj ke Follow-ups</h3>
        {due.length ? due.map((l) => (
          <div className="mini-row" key={l.id}>
            <div>
              <div className="mini-main">{l.name}{l.business && l.business !== l.name ? ' • ' + l.business : ''}</div>
              <div className="mini-sub">
                {l.nextFollowup < todayStr()
                  ? <span className="badge-late">Overdue • {fmtDate(l.nextFollowup)}</span>
                  : <span className="badge-today">Aaj</span>}
                {' • '}{STATUS_LABEL[l.status]} • {l.service}
              </div>
            </div>
            <WaButton lead={l} settings={settings} />
          </div>
        )) : <div className="empty"><span className="big">🎉</span>Aaj koi follow-up pending nahi hai.<br />AI Chat se naye contacts lao ya Leads mein lead add karo.</div>}
      </div>

      <div className="card">
        <h3>💰 Payment Pending</h3>
        {pays.length ? pays.map((l) => (
          <div className="mini-row" key={l.id}>
            <div>
              <div className="mini-main">{l.name}</div>
              <div className="mini-sub">Pending <b>{money(pendingOf(l))}</b> / {money(l.amount)}{l.dueDate ? ' • Due ' + fmtDate(l.dueDate) : ''}</div>
            </div>
            <WaButton lead={l} settings={settings} label="Reminder"
              message={templateMessage(l, 'payment', 'professional', 'english', '', settings)} />
          </div>
        )) : <div className="empty">Koi payment pending nahi hai. 👍</div>}
      </div>
    </section>
  );
}

function AiChat({ settings, dailyLeft, onContacts, addLead, showToast, soundOn, go }) {
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! Main tumhara lead assistant hun 🤖 Duniya ke kisi bhi sheher ka naam aur business type likho, main asli number wale contacts dunga. Jaise: "Dubai ke salons", "London dentists", "Toronto coaching institutes" ya "Laxmi Nagar ke parlours". Roz maximum 20 contacts milenge, taaki tumhara WhatsApp safe rahe.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    beep('pop', soundOn);
    if (dailyLeft <= 0) {
      setMessages((m) => [...m, {
        role: 'bot',
        text: 'Aaj ke 20 contacts pure ho gaye hain. Kal phir naye contacts milenge. Aaj inhi ko message bhejo aur follow-up karo — zyada message bhejne se WhatsApp band ho sakta hai.',
      }]);
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, limit: dailyLeft }),
      });
      const data = await r.json();
      if (!data.ok) {
        setMessages((m) => [...m, { role: 'bot', text: data.error || 'Kuch gadbad ho gayi, dobara try karo.' }]);
      } else {
        onContacts(data.contacts.length);
        beep('success', soundOn);
        setMessages((m) => [...m, {
          role: 'bot', wide: true,
          text: `${data.interpretation.location} ke aas-paas ${data.interpretation.category} — ${data.note}`,
          contacts: data.contacts,
        }]);
      }
    } catch {
      setMessages((m) => [...m, { role: 'bot', text: 'Internet/server se connect nahi ho paya. Thodi der baad dobara try karo. Maine koi fake contact nahi banaya hai.' }]);
    } finally { setBusy(false); }
  }

  const suggestions = [
    'Dubai ke salons',
    'London dentists',
    'New York restaurants',
    'Toronto coaching institutes',
    'Laxmi Nagar ke parlours',
  ];

  return (
    <section className="view">
      <h2 className="page">🤖 AI Chat — Contacts Lao</h2>
      <p className="sub">Koi bhi sheher/desh + business type likho. Sirf asli number wale business milenge, fake number kabhi nahi.</p>

      <div className="card">
        <div className="daily-meter">
          <span>📅 Aaj ke contacts: {DAILY_LIMIT - dailyLeft}/{DAILY_LIMIT}</span>
          <div className="meter-track"><div className="meter-fill" style={{ width: ((DAILY_LIMIT - dailyLeft) / DAILY_LIMIT * 100) + '%' }} /></div>
          <span>{dailyLeft} bache</span>
        </div>
      </div>

      <div className="chat-box">
        {messages.map((m, i) => (
          <div key={i} className={'msg ' + m.role + (m.wide ? ' wide' : '')}>
            <div>{m.text}</div>
            {m.contacts && m.contacts.map((c, ci) => (
              <ContactCard key={c.id} contact={c} index={ci} settings={settings}
                addLead={addLead} showToast={showToast} soundOn={soundOn} />
            ))}
            {m.contacts && m.contacts.length > 0 && (
              <div className="warning-line">⚠️ {WARNING}</div>
            )}
          </div>
        ))}
        {busy && (
          <div className="msg bot">
            <span className="typing"><i /><i /><i /></span>
            <div className="mini-sub">Duniya bhar ki listing mein asli businesses dhoondh raha hun, number check karke dunga…</div>
            <div className="progress-track"><div className="progress-fill" /></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chips">
        {suggestions.map((s) => (
          <button key={s} className="chip" onClick={() => send(s)} disabled={busy}>{s}</button>
        ))}
      </div>

      <div className="chat-inputbar">
        <input value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          placeholder="Jaise: Dubai ke salons…" aria-label="Area aur business type likho" />
        <button className="btn primary" onClick={() => send()} disabled={busy || !input.trim()}>
          {busy ? '⏳' : 'Bhejo ➤'}
        </button>
      </div>
      <div className="chat-spacer" />
      <p className="source-note">
        Contacts public listing se aate hain — Google key connect ho toh Google ke records se, warna free worldwide data (OpenStreetMap) se.
        Message bhejne se pehle naam/number ek baar dekh lena.
        {' '}<button className="chip" onClick={() => go('leads')}>Meri Leads dekho</button>
      </p>
    </section>
  );
}

function ContactCard({ contact: c, index, settings, addLead, showToast, soundOn }) {
  const pitch = contactPitch(c, settings);
  const wa = c.waNumber ? 'https://wa.me/' + c.waNumber + '?text=' + encodeURIComponent(pitch) : '';
  return (
    <div className="contact-card" style={{ animationDelay: (index * 0.07) + 's' }}>
      <div>
        <span className="tag">{index + 1}. {c.categoryLabel}</span>
        {c.distanceKm != null && <span className="tag">📍 {c.distanceKm} km</span>}
        {c.website
          ? <span className="tag green">🌐 Website hai</span>
          : <span className="tag">🌐 Listing mein website nahi dikhi</span>}
        {c.rating ? <span className="tag gold">★ {c.rating}{c.ratingCount ? ' (' + c.ratingCount + ' reviews)' : ''}</span> : null}
        {c.source ? <span className="tag">{c.source === 'Google' ? 'Google listing' : 'OpenStreetMap'}</span> : null}
      </div>
      <div style={{ marginTop: 8 }}>
        {wa
          ? <a className="contact-name" href={wa} target="_blank" rel="noreferrer">{c.name}</a>
          : <span className="contact-name">{c.name}</span>}
      </div>
      <div>
        {wa
          ? <a className="contact-phone" href={wa} target="_blank" rel="noreferrer">📱 {c.phoneDisplay} — tap karke WhatsApp karo</a>
          : c.phoneKind === 'landline'
            ? <a className="contact-phone" style={{ color: 'var(--gold)' }} href={'tel:' + c.phoneRaw.replace(/[^\d+]/g, '')}>☎️ {c.phoneDisplay} (landline — call karo, WhatsApp shayad na chale)</a>
            : <span className="contact-phone" style={{ color: 'var(--red)' }}>⚠️ {c.phoneDisplay} — number verify karo, WhatsApp button nahi diya</span>}
      </div>
      <ul className="contact-summary">
        {(c.summary || []).map((line, i) => <li key={i}>{line}</li>)}
      </ul>
      <div className="row-actions">
        {wa && <a className="btn small whatsapp" href={wa} target="_blank" rel="noreferrer" onClick={() => beep('pop', soundOn)}>💬 WhatsApp Message Bhejo</a>}
        <button className="btn small primary" onClick={() => addLead(c)}>➕ Leads mein Add Karo</button>
        <button className="btn small" onClick={async () => {
          try { await navigator.clipboard.writeText(pitch); showToast('📋 Message copy ho gaya!'); }
          catch { showToast('Copy nahi hua, message manually select karo.'); }
        }}>📋 Message Copy</button>
        {c.website && <a className="btn small" href={c.website.startsWith('http') ? c.website : 'https://' + c.website} target="_blank" rel="noreferrer">🌐 Website Dekho</a>}
      </div>
    </div>
  );
}

const EMPTY_LEAD = {
  name: '', business: '', phone: '', service: 'Website Development', status: 'new',
  nextFollowup: '', amount: '', advance: '', dueDate: '', notes: '',
};

function LeadModal({ initial, onClose, onSave }) {
  const [f, setF] = useState(initial || { ...EMPTY_LEAD, nextFollowup: todayStr() });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const phoneCheck = f.phone ? validatePhone(f.phone) : null;
  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{initial?.id ? '✏️ Lead Edit Karo' : '➕ Nayi Lead'}</h3>
        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...f, name: f.name.trim(), business: f.business.trim(), phone: f.phone.trim(),
            amount: +f.amount || 0, advance: +f.advance || 0, notes: f.notes.trim(),
          });
        }}>
          <label className="f">Naam *</label>
          <input className="in" required value={f.name} onChange={set('name')} placeholder="Jaise: Rahul Sharma" />
          <label className="f">Business ka naam</label>
          <input className="in" value={f.business} onChange={set('business')} placeholder="Jaise: Sharma Salon" />
          <label className="f">WhatsApp number *</label>
          <input className="in" required inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="Mobile number, international ho toh +971… jaise country code ke saath" />
          {phoneCheck && (phoneCheck.kind === 'mobile'
            ? <div className="mini-sub" style={{ color: 'var(--green)', fontWeight: 700 }}>✅ Sahi mobile number hai — WhatsApp chalega.</div>
            : phoneCheck.kind === 'landline'
              ? <div className="mini-sub" style={{ color: 'var(--gold)', fontWeight: 700 }}>☎️ Ye landline lagta hai — WhatsApp shayad na chale.</div>
              : <div className="mini-sub" style={{ color: 'var(--red)', fontWeight: 700 }}>⚠️ Ye number sahi nahi lagta — ek baar check karo.</div>)}
          <div className="grid2">
            <div>
              <label className="f">Service</label>
              <select className="in" value={f.service} onChange={set('service')}>
                <option>Website Development</option>
                <option>Website + Social Media</option>
                <option>Social Media Management</option>
                <option>Video Editing</option>
                <option>Landing Page</option>
              </select>
            </div>
            <div>
              <label className="f">Status</label>
              <select className="in" value={f.status} onChange={set('status')}>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="f">Agla follow-up</label>
              <input className="in" type="date" value={f.nextFollowup || ''} onChange={set('nextFollowup')} />
            </div>
            <div>
              <label className="f">Payment due date</label>
              <input className="in" type="date" value={f.dueDate || ''} onChange={set('dueDate')} />
            </div>
            <div>
              <label className="f">Total amount (₹)</label>
              <input className="in" type="number" min="0" value={f.amount} onChange={set('amount')} placeholder="7999" />
            </div>
            <div>
              <label className="f">Advance mila (₹)</label>
              <input className="in" type="number" min="0" value={f.advance} onChange={set('advance')} placeholder="0" />
            </div>
          </div>
          <label className="f">Notes</label>
          <textarea className="in" rows="2" value={f.notes} onChange={set('notes')} placeholder="Kuch yaad rakhna ho toh likho" />
          <div className="row" style={{ marginTop: 16 }}>
            <button type="submit" className="btn primary grow">💾 Save Karo</button>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Leads({ leads, setLeads, settings, go, showToast, soundOn }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [modal, setModal] = useState(null); // null | 'new' | lead
  const list = leads.filter((l) => (!filter || l.status === filter) &&
    (!q || (l.name + ' ' + l.business + ' ' + l.phone).toLowerCase().includes(q.toLowerCase())));

  function save(data) {
    if (data.id) {
      setLeads((prev) => prev.map((l) => (l.id === data.id ? data : l)));
      showToast('✅ Lead update ho gayi.');
    } else {
      setLeads((prev) => [{ ...data, id: uid() }, ...prev]);
      showToast('✅ Nayi lead add ho gayi.');
    }
    beep('success', soundOn);
    setModal(null);
  }

  return (
    <section className="view">
      <h2 className="page">👥 Meri Leads</h2>
      <p className="sub">Sab leads yahan. Naam par tap karne se WhatsApp khulega ready message ke saath.</p>
      <div className="row" style={{ marginBottom: 12 }}>
        <button className="btn primary" onClick={() => setModal('new')}>➕ Nayi Lead</button>
        <button className="btn" onClick={() => go('chat')}>🤖 AI Chat se Contacts Lao</button>
      </div>
      <div className="grid2" style={{ marginBottom: 14 }}>
        <input className="in" placeholder="🔍 Naam, business ya number search karo" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="in" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Sab status</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {list.length ? list.map((l) => {
        const link = waLink(l.phone, quickMessage(l, settings));
        return (
          <div className="lead-card" key={l.id}>
            <div className="lead-top">
              <div>
                {link
                  ? <a className="contact-name" href={link} target="_blank" rel="noreferrer">{l.name}</a>
                  : <span className="lead-name">{l.name}</span>}
                <div className="lead-meta">
                  {l.business && l.business !== l.name ? l.business + ' • ' : ''}📱 {l.phone}<br />
                  {l.service}{l.amount ? ' • ' + money(l.amount) + (pendingOf(l) > 0 ? ' (pending ' + money(pendingOf(l)) + ')' : ' (paid ✅)') : ''}
                  {l.nextFollowup && <><br />⏰ Follow-up: {fmtDate(l.nextFollowup)}</>}
                  {l.notes && <><br />📝 {l.notes}</>}
                </div>
              </div>
              <span className={'status-pill status-' + l.status}>{STATUS_LABEL[l.status]}</span>
            </div>
            <div className="row-actions">
              <WaButton lead={l} settings={settings} />
              <button className="btn small" onClick={() => go('ai')}>🤖 AI Message</button>
              <button className="btn small" onClick={() => setModal(l)}>✏️ Edit</button>
              <button className="btn small danger" onClick={() => {
                if (confirm(l.name + ' ki lead delete kar dun?')) {
                  setLeads((prev) => prev.filter((x) => x.id !== l.id));
                  showToast('Lead delete ho gayi.');
                }
              }}>🗑️ Delete</button>
            </div>
          </div>
        );
      }) : (
        <div className="card"><div className="empty">
          <span className="big">👥</span>Abhi koi lead nahi hai.<br />
          🤖 AI Chat se asli contacts lao, ya ➕ Nayi Lead dabakar khud add karo.
        </div></div>
      )}

      {modal && (
        <LeadModal initial={modal === 'new' ? null : modal}
          onClose={() => setModal(null)} onSave={save} />
      )}
    </section>
  );
}

function Followups({ groups, setLeads, settings, showToast, soundOn }) {
  function done(l) {
    setLeads((prev) => prev.map((x) => (x.id === l.id ? { ...x, nextFollowup: addDays(2) } : x)));
    beep('success', soundOn);
    showToast('✅ Done! Agla follow-up 2 din baad set ho gaya.');
  }
  const Section = ({ title, list, empty }) => (
    <div className="card">
      <h3>{title}</h3>
      {list.length ? list.map((l) => (
        <div className="mini-row" key={l.id}>
          <div>
            <div className="mini-main">{l.name}{l.business && l.business !== l.name ? ' • ' + l.business : ''}</div>
            <div className="mini-sub">{STATUS_LABEL[l.status]} • {l.service} • {fmtDate(l.nextFollowup)}</div>
          </div>
          <div className="row">
            <WaButton lead={l} settings={settings} />
            <button className="btn small" onClick={() => done(l)}>✅ Ho Gaya</button>
          </div>
        </div>
      )) : <div className="empty">{empty}</div>}
    </div>
  );
  return (
    <section className="view">
      <h2 className="page">⏰ Follow-ups</h2>
      <p className="sub">Roz yahan se message bhejo. Ek din mein zyada logo ko mat bhejo, WhatsApp safe rakho.</p>
      <Section title="🔴 Overdue (pehle ye karo)" list={groups.overdue} empty="Koi overdue nahi hai. 👍" />
      <Section title="🟢 Aaj ke Follow-ups" list={groups.today} empty="Aaj ka koi follow-up nahi hai." />
      <Section title="📅 Aane Wale 7 Din" list={groups.upcoming} empty="Aane wale 7 din mein kuch nahi hai." />
    </section>
  );
}

function AiMessage({ leads, settings, aiMode, setAiMode, showToast, soundOn, go }) {
  const active = leads.filter((l) => l.status !== 'lost');
  const [leadId, setLeadId] = useState('');
  const [type, setType] = useState('pitch');
  const [tone, setTone] = useState('professional');
  const [lang, setLang] = useState('english');
  const [extra, setExtra] = useState('');
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const lead = active.find((l) => l.id === leadId) || active[0];

  async function generate() {
    if (!lead) { showToast('Pehle ek lead add karo.'); go('leads'); return; }
    setBusy(true); setStatus('');
    let msg = null; let mode = 'template';
    try {
      const r = await fetch('/api/ai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead, type, tone, language: lang, extra: extra.trim(), settings }),
      });
      if (r.ok) { const d = await r.json(); if (d.message) { msg = d.message; mode = d.mode || 'template'; } }
    } catch { /* template fallback */ }
    if (!msg) { msg = templateMessage(lead, type, tone, lang, extra.trim(), settings); mode = 'template'; }
    setAiMode(mode);
    setResult(msg);
    setStatus(mode === 'ai' ? '🤖 AI se bana hai. Check karke bhejo.'
      : '📝 Template se bana hai (AI key connect hone par AI banayega). Check karke bhejo.');
    beep('success', soundOn);
    setBusy(false);
  }

  const wa = lead ? waLink(lead.phone, result) : '';
  return (
    <section className="view">
      <h2 className="page">✨ AI Message Banao</h2>
      <p className="sub">
        {aiMode === 'ai' ? '🤖 AI mode ON hai — message AI se banega.'
          : '📝 Template mode — AI key connect karne par AI mode chalega. Abhi smart ready-made templates se message banega.'}
      </p>
      <div className="card">
        <label className="f">Lead choose karo</label>
        <select className="in" value={lead?.id || ''} onChange={(e) => setLeadId(e.target.value)}>
          {active.length
            ? active.map((l) => <option key={l.id} value={l.id}>{l.name}{l.business && l.business !== l.name ? ' — ' + l.business : ''}</option>)
            : <option value="">Pehle lead add karo</option>}
        </select>
        <div className="grid2">
          <div>
            <label className="f">Message type</label>
            <select className="in" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="pitch">Pehla pitch</option>
              <option value="followup">Follow-up</option>
              <option value="price">Price reply</option>
              <option value="proposal">Proposal</option>
              <option value="payment">Payment reminder</option>
              <option value="closing">Polite closing (not interested)</option>
            </select>
          </div>
          <div>
            <label className="f">Tone</label>
            <select className="in" value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="short">Bahut short</option>
            </select>
          </div>
          <div>
            <label className="f">Language</label>
            <select className="in" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="english">Short professional English</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>
          <div>
            <label className="f">Extra point (optional)</label>
            <input className="in" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Jaise: kal sample bhej dungi" />
          </div>
        </div>
        <button className="btn primary" style={{ marginTop: 16, width: '100%' }} onClick={generate} disabled={busy}>
          {busy ? '⏳ Message ban raha hai…' : '✨ Message Banao'}
        </button>
      </div>

      {result && (
        <div className="card">
          <h3>📩 Ready Message</h3>
          <textarea className="in" rows="8" value={result} onChange={(e) => setResult(e.target.value)} />
          {status && <div className="mini-sub" style={{ marginTop: 8 }}>{status}</div>}
          <div className="row-actions">
            {wa
              ? <a className="btn whatsapp" href={wa} target="_blank" rel="noreferrer">💬 WhatsApp par Bhejo</a>
              : <span className="tag red">⚠️ Number verify karo — WhatsApp button nahi diya</span>}
            <button className="btn" onClick={async () => {
              try { await navigator.clipboard.writeText(result); showToast('📋 Message copy ho gaya!'); }
              catch { showToast('Copy nahi hua, text select karke copy karo.'); }
            }}>📋 Copy Karo</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Payments({ leads, setLeads, settings, showToast, soundOn }) {
  const [modal, setModal] = useState(null);
  const active = leads.filter((l) => l.status !== 'lost');
  const pays = active.filter((l) => pendingOf(l) > 0)
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  return (
    <section className="view">
      <h2 className="page">💰 Payments</h2>
      <p className="sub">Kiska kitna paisa pending hai, sab yahan.</p>
      <div className="stats">
        <Stat num={pays.reduce((s, l) => s + pendingOf(l), 0)} label="Total Pending" moneyFmt />
        <Stat num={active.reduce((s, l) => s + (+l.advance || 0), 0)} label="Total Mila" moneyFmt />
        <Stat num={pays.length} label="Pending Clients" />
      </div>
      <div className="card">
        <h3>Pending Payments</h3>
        {pays.length ? pays.map((l) => (
          <div className="mini-row" key={l.id}>
            <div>
              <div className="mini-main">{l.name}{l.business && l.business !== l.name ? ' • ' + l.business : ''}</div>
              <div className="mini-sub">
                Total {money(l.amount)} • Advance {money(l.advance)} • <b>Pending {money(pendingOf(l))}</b>
                {l.dueDate && <> • Due {fmtDate(l.dueDate)}{l.dueDate < todayStr() && <span className="badge-late"> (late)</span>}</>}
              </div>
            </div>
            <div className="row">
              <WaButton lead={l} settings={settings} label="Reminder"
                message={templateMessage(l, 'payment', 'professional', 'english', '', settings)} />
              <button className="btn small" onClick={() => setModal(l)}>✏️ Update</button>
            </div>
          </div>
        )) : <div className="empty">Koi payment pending nahi hai. 🎉</div>}
      </div>
      {modal && (
        <LeadModal initial={modal} onClose={() => setModal(null)}
          onSave={(data) => {
            setLeads((prev) => prev.map((l) => (l.id === data.id ? data : l)));
            beep('success', soundOn);
            showToast('✅ Payment update ho gaya.');
            setModal(null);
          }} />
      )}
    </section>
  );
}

function Pricing({ settings, trialLeft, startTrial, soundOn }) {
  function buy(plan) {
    const msg = `Hello, mujhe Monarch FollowUp Assistant ka ${plan} plan chahiye. Mera naam ${settings.name} hai.`;
    const link = waLink(settings.phone || '8882374164', msg);
    if (link) window.open(link, '_blank');
    beep('pop', soundOn);
  }
  return (
    <section className="view">
      <h2 className="page">🎁 Plans</h2>
      <p className="sub">
        {trialLeft === null ? 'Pehla 1 month bilkul free hai. Card nahi chahiye.'
          : trialLeft > 0 ? `✅ Free trial chal raha hai — ${trialLeft} din bache hain.`
          : '⏳ Free trial khatam. Neeche se plan choose karo.'}
      </p>
      {trialLeft === null && (
        <button className="btn primary" style={{ marginBottom: 16 }} onClick={startTrial}>
          🎁 1 Month Free Trial Start Karo
        </button>
      )}
      <div className="plans">
        <div className="plan">
          <h3>Free Trial</h3>
          <div className="price">₹0</div>
          <div className="mini-sub">pehla 1 month</div>
          <ul>
            <li>Roz 20 asli business contacts</li>
            <li>AI WhatsApp messages</li>
            <li>Leads + follow-up reminder</li>
            <li>Payment tracker</li>
          </ul>
          <button className="btn" style={{ width: '100%' }} onClick={startTrial} disabled={trialLeft !== null && trialLeft > 0}>
            {trialLeft !== null && trialLeft > 0 ? '✅ Trial Chal Raha Hai' : 'Free Start Karo'}
          </button>
        </div>
        <div className="plan">
          <h3>Starter</h3>
          <div className="price">₹299<span style={{ fontSize: 15, color: 'var(--muted)' }}>/month</span></div>
          <div className="mini-sub">trial ke baad</div>
          <ul>
            <li>Roz 20 asli business contacts</li>
            <li>AI messages (sab type)</li>
            <li>Leads, follow-up, payments</li>
            <li>CSV export/import</li>
          </ul>
          <button className="btn primary" style={{ width: '100%' }} onClick={() => buy('Starter ₹299/month')}>WhatsApp par Plan Lo</button>
        </div>
        <div className="plan pop">
          <span className="pop-tag">⭐ BEST</span>
          <h3>Pro</h3>
          <div className="price">₹499<span style={{ fontSize: 15, color: 'var(--muted)' }}>/month</span></div>
          <div className="mini-sub">trial ke baad</div>
          <ul>
            <li>Starter ke sab features</li>
            <li>Priority support WhatsApp par</li>
            <li>Naye features sabse pehle</li>
            <li>Business growth guidance</li>
          </ul>
          <button className="btn primary" style={{ width: '100%' }} onClick={() => buy('Pro ₹499/month')}>WhatsApp par Plan Lo</button>
        </div>
      </div>
      <p className="mini-sub" style={{ marginTop: 14 }}>
        Payment abhi UPI se manual hota hai — plan button dabane par WhatsApp khulega, wahan details mil jayengi.
      </p>
    </section>
  );
}

function parseCSV(text) {
  const rows = []; let row = []; let cell = ''; let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
      else cell += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function Settings({ settings, setSettings, leads, setLeads, aiMode, showToast, soundOn, setSoundOn }) {
  const [f, setF] = useState(settings);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const fileRef = useRef(null);

  function exportCsv() {
    const head = ['name', 'business', 'phone', 'service', 'status', 'nextFollowup', 'amount', 'advance', 'dueDate', 'notes'];
    const cell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [head.join(',')].concat(leads.map((l) => head.map((h) => cell(l[h])).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'leads-' + todayStr() + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('⬇️ CSV download ho gayi.');
  }

  async function importCsv(e) {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const rows = parseCSV(text.replace(/^\ufeff/, ''));
    if (rows.length < 2) { showToast('CSV khaali lag rahi hai.'); return; }
    const head = rows[0].map((h) => h.trim());
    const added = [];
    rows.slice(1).forEach((r) => {
      const o = {};
      head.forEach((h, i) => { o[h] = (r[i] || '').trim(); });
      if (!o.name || !o.phone) return;
      added.push({
        id: uid(), name: o.name, business: o.business || '', phone: o.phone,
        service: o.service || 'Website Development',
        status: STATUS_LABEL[o.status] ? o.status : 'new',
        nextFollowup: o.nextFollowup || todayStr(), amount: +o.amount || 0,
        advance: +o.advance || 0, dueDate: o.dueDate || '', notes: o.notes || '',
      });
    });
    if (added.length) setLeads((prev) => [...added, ...prev]);
    e.target.value = '';
    showToast(added.length ? '⬆️ ' + added.length + ' leads import ho gayi.' : 'Koi lead import nahi hui — name aur phone zaroori hai.');
  }

  return (
    <section className="view">
      <h2 className="page">⚙️ Settings</h2>
      <p className="sub">Ye details har message ke neeche signature mein jayengi.</p>
      <div className="card">
        <div className="grid2">
          <div><label className="f">Tumhara naam</label><input className="in" value={f.name} onChange={set('name')} /></div>
          <div><label className="f">Business naam</label><input className="in" value={f.business} onChange={set('business')} /></div>
          <div><label className="f">WhatsApp number</label><input className="in" inputMode="tel" value={f.phone} onChange={set('phone')} /></div>
          <div><label className="f">Website</label><input className="in" value={f.website} onChange={set('website')} /></div>
          <div><label className="f">Services</label><input className="in" value={f.services} onChange={set('services')} /></div>
          <div><label className="f">Default price (₹)</label><input className="in" type="number" min="0" value={f.price} onChange={set('price')} /></div>
        </div>
        <button className="btn primary" style={{ marginTop: 16 }} onClick={() => {
          setSettings({ ...f, price: +f.price || 0 });
          beep('success', soundOn);
          showToast('✅ Settings save ho gayi.');
        }}>💾 Save Karo</button>
      </div>

      <div className="card">
        <h3>🔊 Sound & AI Mode</h3>
        <div className="row">
          <button className="btn" onClick={() => setSoundOn((s) => !s)}>{soundOn ? '🔊 Sound ON hai' : '🔇 Sound OFF hai'}</button>
          <span className="tag">{aiMode === 'ai' ? '🤖 AI mode ON' : '📝 Template mode'}</span>
        </div>
        <p className="mini-sub" style={{ marginTop: 10 }}>
          {aiMode === 'ai'
            ? 'AI key connect hai, messages AI se bante hain.'
            : 'AI key Vercel settings mein AI_API_KEY naam se dalti hai (README dekho). Key kabhi code mein mat dalna. Tab tak smart templates chalte hain.'}
          {' '}Google ke records se contacts chahiye toh Vercel par GOOGLE_PLACES_API_KEY set karo (Google Cloud se milti hai, kharcha use par lagta hai). Bina key ke free worldwide data chalta hai.
        </p>
      </div>

      <div className="card">
        <h3>📁 Data (CSV)</h3>
        <div className="row">
          <button className="btn" onClick={exportCsv}>⬇️ Leads Export (CSV)</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>⬆️ Leads Import (CSV)</button>
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={importCsv} />
        </div>
        <p className="mini-sub" style={{ marginTop: 10 }}>
          Data abhi is phone/browser mein save hota hai. Browser data clear karne se pehle CSV export karke rakh lena.
        </p>
      </div>

      <div className="card">
        <h3>⚠️ Reset</h3>
        <button className="btn danger" onClick={() => {
          if (confirm('Sab leads, settings aur trial delete ho jayega. Pakka?')) {
            Object.values(LS).forEach((k) => localStorage.removeItem(k));
            location.reload();
          }
        }}>🗑️ Sab Data Delete Karo</button>
      </div>
    </section>
  );
}
