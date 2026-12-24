'use strict';
/* FollowUp Assistant — data abhi localStorage mein hai.
   Baad mein database (Supabase) jodna ho toh sirf load/save functions badalne honge. */

const LS = { leads:'ff_leads', settings:'ff_settings', trial:'ff_trial_start', seeded:'ff_seeded', mode:'ff_ai_mode' };
const STATUS_LABEL = { new:'New', interested:'Interested', proposal:'Proposal Sent',
  negotiation:'Negotiation', won:'Won ✅', lost:'Lost' };
const HOT = ['interested','negotiation'];

const $ = id => document.getElementById(id);
const todayStr = () => toDateStr(new Date());
function toDateStr(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function addDays(n){ const d=new Date(); d.setDate(d.getDate()+n); return toDateStr(d); }
function fmtDate(s){ if(!s) return '—'; const d=new Date(s+'T00:00:00');
  return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
function money(n){ return '₹'+Number(n||0).toLocaleString('en-IN'); }
function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function uid(){ return 'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function toast(msg){ const t=$('toast'); t.textContent=msg; t.hidden=false;
  clearTimeout(t._h); t._h=setTimeout(()=>t.hidden=true,2600); }

/* ---------- state ---------- */
let leads = load(LS.leads, null);
let settings = load(LS.settings, { name:'Priyanshi', business:'Monarch Media',
  phone:'8882374164', website:'pihucreators.in',
  services:'Website Development, Social Media, Video Editing', price:7999 });

function load(key, fallback){ try{ const v=localStorage.getItem(key);
  return v===null?fallback:JSON.parse(v); }catch(e){ return fallback; } }
function saveLeads(){ localStorage.setItem(LS.leads, JSON.stringify(leads)); }
function saveSettings(){ localStorage.setItem(LS.settings, JSON.stringify(settings)); }

if(leads===null){
  leads = [
    {id:uid(),sample:true,name:'Rahul Sharma',business:'Sharma Salon',phone:'9876543210',
     service:'Website Development',status:'interested',nextFollowup:todayStr(),
     amount:7999,advance:0,dueDate:'',notes:'Sample lead — website mein interest dikhaya tha.'},
    {id:uid(),sample:true,name:'Neha Gupta',business:'Neha Boutique',phone:'9812345678',
     service:'Website + Social Media',status:'proposal',nextFollowup:addDays(-2),
     amount:12999,advance:0,dueDate:'',notes:'Sample lead — proposal bheja tha, reply nahi aaya.'},
    {id:uid(),sample:true,name:'Amit Verma',business:'Verma Coaching',phone:'9898989898',
     service:'Website Development',status:'negotiation',nextFollowup:todayStr(),
     amount:9999,advance:3000,dueDate:addDays(3),notes:'Sample lead — price par baat chal rahi hai.'},
    {id:uid(),sample:true,name:'Sana Khan',business:'Sana Dental Care',phone:'9765432109',
     service:'Social Media Management',status:'won',nextFollowup:addDays(5),
     amount:7999,advance:2400,dueDate:addDays(2),notes:'Sample lead — kaam start ho gaya, payment pending hai.'},
    {id:uid(),sample:true,name:'Vikash Yadav',business:'Yadav Gym',phone:'9654321098',
     service:'Website Development',status:'new',nextFollowup:addDays(1),
     amount:0,advance:0,dueDate:'',notes:'Sample lead — abhi pehla message bhejna hai.'}
  ];
  saveLeads(); localStorage.setItem(LS.seeded,'1');
}

/* ---------- helpers ---------- */
function pendingOf(l){ return Math.max(0,(+l.amount||0)-(+l.advance||0)); }
function isActive(l){ return l.status!=='lost'; }
function waNumber(phone){ let d=String(phone||'').replace(/\D/g,'');
  if(d.length===10) d='91'+d; return d; }
function waLink(phone,msg){ return 'https://wa.me/'+waNumber(phone)+'?text='+encodeURIComponent(msg); }
function signature(){ const s=settings;
  return '\n\n— '+(s.name||'')+(s.business?', '+s.business:'')+
    (s.phone?'\nWhatsApp: '+s.phone:'')+(s.website?'\n'+s.website:''); }

/* ---------- template messages (AI key na ho toh) ---------- */
function templateMessage(lead,type,tone,lang,extra){
  const name=(lead.name||'').split(' ')[0]||'there';
  const biz=lead.business||'your business';
  const svc=lead.service||'Website Development';
  const amt=lead.amount?money(lead.amount):(settings.price?money(settings.price):'');
  const pend=money(pendingOf(lead));
  const hi = lang==='hinglish';
  const T = {
    pitch: hi
      ? `Hello ${name}, main ${settings.name} ${settings.business} se. Maine ${biz} ka online presence dekha — ek professional website se customers aapko Google par aasani se dhoondh payenge aur WhatsApp par seedha enquiry karenge. Main pehle ek free sample homepage design bana kar dikha sakti hun, pasand aaye tabhi aage badhenge. Kya main sample bhej dun?`
      : `Hello ${name}, this is ${settings.name} from ${settings.business}. I checked ${biz} online — a professional website will help customers find you on Google and enquire directly on WhatsApp. I can first make a free sample homepage design for you; we proceed only if you like it. Shall I send the sample?`,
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
      ? `Hello ${name}, ek chhota sa reminder — ${biz} ka ${pend} payment pending hai${lead.dueDate?', due date '+fmtDate(lead.dueDate)+' hai':''}. Jab convenient ho bhej dijiyega, aur screenshot share kar dijiyega taaki main confirm kar dun. Dhanyavaad!`
      : `Hello ${name}, a gentle reminder — ${pend} is pending for ${biz}${lead.dueDate?', due on '+fmtDate(lead.dueDate):''}. Please send it whenever convenient and share the screenshot so I can confirm. Thank you!`,
    closing: hi
      ? `Koi baat nahi ${name}, samajh sakti hun. Jab bhi ${biz} ke liye website ya social media ki zaroorat ho, bas message kar dijiyega. Aapka time dene ke liye dhanyavaad!`
      : `No problem at all, ${name}, I understand. Whenever ${biz} needs a website or social media help, just message me. Thank you for your time!`
  };
  let msg=T[type]||T.followup;
  if(tone==='short'){ msg=msg.split('. ').slice(0,2).join('. '); if(!msg.endsWith('.'))msg+='.'; }
  if(tone==='friendly' && !hi) msg=msg.replace(/^Hello/,'Hi');
  if(extra) msg+='\n\n'+extra;
  return msg+signature();
}
function quickMessage(lead){ /* follow-up list ka ready message */
  const type = lead.status==='new' ? 'pitch'
    : (pendingOf(lead)>0 && lead.status==='won') ? 'payment' : 'followup';
  return templateMessage(lead,type,'professional','english','');
}

/* ---------- trial ---------- */
function trialDaysLeft(){
  const start=localStorage.getItem(LS.trial);
  if(!start) return null;
  const diff=Math.floor((new Date(todayStr())-new Date(start))/86400000);
  return 30-diff;
}
function renderTrial(){
  const left=trialDaysLeft();
  const badge=$('trialBadge'), info=$('trialInfo'), pinfo=$('pricingTrialInfo'), btn=$('startTrialBtn');
  if(left===null){
    badge.textContent='🎁 1 month free';
    info.textContent=''; pinfo.textContent='Trial abhi start nahi hua hai.';
    btn.textContent='🎁 Free Trial Start Karo'; btn.disabled=false;
  }else if(left>0){
    badge.textContent='🎁 Free trial: '+left+' din bache';
    info.textContent='✅ Tumhara free trial chal raha hai — '+left+' din bache hain. Sab features free use karo.';
    pinfo.textContent='✅ Free trial chal raha hai — '+left+' din bache hain.';
    btn.textContent='✅ Trial Chal Raha Hai'; btn.disabled=true;
  }else{
    badge.textContent='Trial khatam';
    info.textContent='⏳ Free trial khatam ho gaya hai. Continue karne ke liye Plans dekho.';
    pinfo.textContent='⏳ Free trial khatam. Neeche se plan choose karo.';
    btn.textContent='Plans Dekho'; btn.disabled=false;
  }
}
$('startTrialBtn').addEventListener('click',()=>{
  if(trialDaysLeft()!==null && trialDaysLeft()<=0){ showView('pricing'); return; }
  if(!localStorage.getItem(LS.trial)){
    localStorage.setItem(LS.trial,todayStr());
    toast('🎁 Free trial start ho gaya! 30 din sab free hai.');
  }
  renderTrial();
});

/* ---------- navigation ---------- */
function showView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+name));
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.view===name));
  window.scrollTo({top:0,behavior:'smooth'});
}
$('tabs').addEventListener('click',e=>{ const b=e.target.closest('.tab'); if(b) showView(b.dataset.view); });
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.goto)));

/* ---------- dashboard + lists ---------- */
function followupGroups(){
  const t=todayStr(), week=addDays(7);
  const act=leads.filter(l=>isActive(l)&&l.nextFollowup&&l.status!=='won');
  return {
    overdue:act.filter(l=>l.nextFollowup<t).sort((a,b)=>a.nextFollowup.localeCompare(b.nextFollowup)),
    today:act.filter(l=>l.nextFollowup===t),
    upcoming:act.filter(l=>l.nextFollowup>t&&l.nextFollowup<=week)
      .sort((a,b)=>a.nextFollowup.localeCompare(b.nextFollowup))
  };
}
function miniRow(l,sub,rightHtml){
  return `<div class="mini-row"><div><div class="mini-main">${esc(l.name)}${l.business?' • '+esc(l.business):''}</div>
    <div class="mini-sub">${sub}</div></div><div>${rightHtml}</div></div>`;
}
function waBtn(l,label){ return `<a class="btn small whatsapp" target="_blank" rel="noopener"
  href="${waLink(l.phone,quickMessage(l))}">💬 ${label||'WhatsApp'}</a>`; }

function renderDashboard(){
  const g=followupGroups();
  $('statTotal').textContent=leads.filter(isActive).length;
  $('statToday').textContent=g.today.length;
  $('statOverdue').textContent=g.overdue.length;
  $('statHot').textContent=leads.filter(l=>HOT.includes(l.status)).length;
  $('statPending').textContent=money(leads.filter(isActive).reduce((s,l)=>s+pendingOf(l),0));
  const due=[...g.overdue,...g.today];
  $('followupCount').textContent=due.length||'';
  $('dashFollowups').innerHTML=due.length?due.map(l=>miniRow(l,
    (l.nextFollowup<todayStr()?'<span class="badge-late">Overdue • '+fmtDate(l.nextFollowup)+'</span>'
      :'<span class="badge-today">Aaj</span>')+' • '+esc(STATUS_LABEL[l.status])+' • '+esc(l.service),
    waBtn(l))).join('')
    :'<div class="empty">🎉 Aaj koi follow-up pending nahi hai.<br>Nayi lead add karo ya AI message banao.</div>';
  const pays=leads.filter(l=>isActive(l)&&pendingOf(l)>0)
    .sort((a,b)=>pendingOf(b)-pendingOf(a)).slice(0,5);
  $('dashPayments').innerHTML=pays.length?pays.map(l=>miniRow(l,
    'Pending <strong>'+money(pendingOf(l))+'</strong> / '+money(l.amount)+
    (l.dueDate?' • Due '+fmtDate(l.dueDate):''),waBtn(l,'Reminder'))).join('')
    :'<div class="empty">Koi payment pending nahi hai. 👍</div>';
}

function renderFollowups(){
  const g=followupGroups();
  const row=l=>miniRow(l,esc(STATUS_LABEL[l.status])+' • '+esc(l.service)+' • '+fmtDate(l.nextFollowup),
    waBtn(l)+' <button class="btn small" data-done="${l.id}">✅ Ho Gaya</button>');
  $('overdueList').innerHTML=g.overdue.length?g.overdue.map(row).join('')
    :'<div class="empty">Koi overdue nahi hai. 👍</div>';
  $('todayList').innerHTML=g.today.length?g.today.map(row).join('')
    :'<div class="empty">Aaj ka koi follow-up nahi hai.</div>';
  $('upcomingList').innerHTML=g.upcoming.length?g.upcoming.map(row).join('')
    :'<div class="empty">Aane wale 7 din mein kuch nahi hai.</div>';
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-done]');
  if(b){ const l=leads.find(x=>x.id===b.dataset.done);
    if(l){ l.nextFollowup=addDays(2); saveLeads(); renderAll();
      toast('✅ Done! Agla follow-up 2 din baad set ho gaya.'); } }
});

/* ---------- leads CRUD ---------- */
function renderLeads(){
  const q=($('leadSearch').value||'').toLowerCase();
  const f=$('statusFilter').value;
  const list=leads.filter(l=>(!f||l.status===f)&&
    (!q||(l.name+' '+l.business+' '+l.phone).toLowerCase().includes(q)));
  $('leadList').innerHTML=list.length?list.map(l=>`
    <div class="lead-card">
      <div class="lead-top">
        <div><div class="lead-name">${esc(l.name)}${l.sample?' <span class="mini-sub">(sample)</span>':''}</div>
        <div class="lead-meta">${esc(l.business||'')} • 📱 ${esc(l.phone)}<br>
        ${esc(l.service)}${l.amount?' • '+money(l.amount)+(pendingOf(l)>0?' (pending '+money(pendingOf(l))+')':' (paid ✅)') :''}
        ${l.nextFollowup?'<br>⏰ Follow-up: '+fmtDate(l.nextFollowup):''}
        ${l.notes?'<br>📝 '+esc(l.notes):''}</div></div>
        <span class="status-pill status-${l.status}">${esc(STATUS_LABEL[l.status])}</span>
      </div>
      <div class="row-actions">
        ${waBtn(l)}
        <button class="btn small" data-ai="${l.id}">🤖 AI Message</button>
        <button class="btn small" data-edit="${l.id}">✏️ Edit</button>
        <button class="btn small danger-btn" data-del="${l.id}">🗑️ Delete</button>
      </div>
    </div>`).join('')
    :'<div class="empty">Koi lead nahi mili.<br>“➕ Nayi Lead” dabakar pehli lead add karo.</div>';
  /* AI lead dropdown */
  const sel=$('aiLead'); const cur=sel.value;
  sel.innerHTML=leads.filter(isActive).map(l=>
    `<option value="${l.id}">${esc(l.name)}${l.business?' — '+esc(l.business):''}</option>`).join('')
    ||'<option value="">Pehle lead add karo</option>';
  if(cur) sel.value=cur;
}
$('leadSearch').addEventListener('input',renderLeads);
$('statusFilter').addEventListener('change',renderLeads);
document.addEventListener('click',e=>{
  const ed=e.target.closest('[data-edit]'), del=e.target.closest('[data-del]'), ai=e.target.closest('[data-ai]');
  if(ed) openModal(leads.find(l=>l.id===ed.dataset.edit));
  if(ai){ $('aiLead').value=ai.dataset.ai; showView('ai'); }
  if(del){ const l=leads.find(x=>x.id===del.dataset.del);
    if(l&&confirm(l.name+' ki lead delete kar dun?')){
      leads=leads.filter(x=>x.id!==l.id); saveLeads(); renderAll(); toast('Lead delete ho gayi.'); } }
});

function openModal(lead){
  $('modalTitle').textContent=lead?'Lead Edit Karo':'Nayi Lead';
  $('fId').value=lead?lead.id:'';
  $('fName').value=lead?lead.name:''; $('fBusiness').value=lead?lead.business||'':'';
  $('fPhone').value=lead?lead.phone:''; $('fService').value=lead?lead.service:'Website Development';
  $('fStatus').value=lead?lead.status:'new';
  $('fFollowup').value=lead?lead.nextFollowup||'':todayStr();
  $('fAmount').value=lead?lead.amount||'':''; $('fAdvance').value=lead?lead.advance||'':'';
  $('fDue').value=lead?lead.dueDate||'':''; $('fNotes').value=lead?lead.notes||'':'';
  $('leadModal').hidden=false;
}
$('addLeadBtn').addEventListener('click',()=>openModal(null));
$('cancelModalBtn').addEventListener('click',()=>$('leadModal').hidden=true);
$('leadModal').addEventListener('click',e=>{ if(e.target.id==='leadModal') $('leadModal').hidden=true; });
$('leadForm').addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('fId').value;
  const data={ name:$('fName').value.trim(), business:$('fBusiness').value.trim(),
    phone:$('fPhone').value.trim(), service:$('fService').value, status:$('fStatus').value,
    nextFollowup:$('fFollowup').value, amount:+$('fAmount').value||0,
    advance:+$('fAdvance').value||0, dueDate:$('fDue').value, notes:$('fNotes').value.trim() };
  if(id){ Object.assign(leads.find(l=>l.id===id),data); toast('✅ Lead update ho gayi.'); }
  else{ leads.unshift({id:uid(),...data}); toast('✅ Nayi lead add ho gayi.'); }
  saveLeads(); $('leadModal').hidden=true; renderAll();
});

/* ---------- payments ---------- */
function renderPayments(){
  const pays=leads.filter(l=>isActive(l)&&pendingOf(l)>0)
    .sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999'));
  $('payPendingTotal').textContent=money(pays.reduce((s,l)=>s+pendingOf(l),0));
  $('payReceivedTotal').textContent=money(leads.filter(isActive).reduce((s,l)=>s+(+l.advance||0),0));
  $('payCount').textContent=pays.length;
  $('paymentList').innerHTML=pays.length?pays.map(l=>miniRow(l,
    'Total '+money(l.amount)+' • Advance '+money(l.advance)+' • <strong>Pending '+money(pendingOf(l))+'</strong>'+
    (l.dueDate?' • Due '+fmtDate(l.dueDate)+(l.dueDate<todayStr()?' <span class="badge-late">(late)</span>':''):''),
    `<a class="btn small whatsapp" target="_blank" rel="noopener"
      href="${waLink(l.phone,templateMessage(l,'payment','professional','english',''))}">💬 Reminder</a>
     <button class="btn small" data-edit="${l.id}">✏️ Update</button>`)).join('')
    :'<div class="empty">Koi payment pending nahi hai. 🎉</div>';
}

/* ---------- AI generator ---------- */
let aiMode=localStorage.getItem(LS.mode)||'template';
function renderMode(){
  const badge=$('modeBadge');
  const note=aiMode==='ai'
    ?'🤖 AI mode ON hai — message AI se banega.'
    :'📝 Template mode — AI key connect karne par AI mode chalega. Abhi smart ready-made templates se message banega.';
  badge.textContent=aiMode==='ai'?'🤖 AI mode':'📝 Template mode';
  badge.classList.toggle('ai',aiMode==='ai');
  $('aiModeNote').textContent=note;
  $('aiModeNote').classList.toggle('ai',aiMode==='ai');
  $('settingsModeNote').textContent=note+' Key Vercel settings mein AI_API_KEY naam se dalti hai (README dekho). Key kabhi code mein mat dalna.';
}
$('generateBtn').addEventListener('click',async()=>{
  const lead=leads.find(l=>l.id===$('aiLead').value);
  if(!lead){ toast('Pehle ek lead add karo.'); showView('leads'); return; }
  const type=$('aiType').value,tone=$('aiTone').value,lang=$('aiLang').value,extra=$('aiExtra').value.trim();
  const btn=$('generateBtn'); btn.disabled=true; btn.textContent='⏳ Message ban raha hai...';
  $('aiStatus').textContent='';
  let msg=null,mode='template';
  try{
    const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({lead,type,tone,language:lang,extra,settings})});
    if(r.ok){ const d=await r.json(); if(d.message){ msg=d.message; mode=d.mode||'template'; } }
  }catch(e){ /* local static server par api nahi hoti — template fallback */ }
  if(!msg){ msg=templateMessage(lead,type,tone,lang,extra); mode='template'; }
  aiMode=mode; localStorage.setItem(LS.mode,mode); renderMode();
  $('aiResult').value=msg;
  $('aiResultCard').hidden=false;
  $('aiWhatsappBtn').href=waLink(lead.phone,msg);
  $('aiStatus').textContent=mode==='ai'?'🤖 AI se bana hai. Check karke bhejo.'
    :'📝 Template se bana hai (AI key connect hone par AI banayega). Check karke bhejo.';
  btn.disabled=false; btn.textContent='✨ Message Banao';
  $('aiResultCard').scrollIntoView({behavior:'smooth'});
});
$('aiResult').addEventListener('input',()=>{
  const lead=leads.find(l=>l.id===$('aiLead').value);
  if(lead) $('aiWhatsappBtn').href=waLink(lead.phone,$('aiResult').value);
});
$('copyBtn').addEventListener('click',async()=>{
  try{ await navigator.clipboard.writeText($('aiResult').value); toast('📋 Message copy ho gaya!'); }
  catch(e){ $('aiResult').select(); document.execCommand('copy'); toast('📋 Message copy ho gaya!'); }
});

/* ---------- pricing ---------- */
document.querySelectorAll('.plan-btn').forEach(b=>b.addEventListener('click',()=>{
  const msg=`Hello, mujhe FollowUp Assistant ka ${b.dataset.plan} plan chahiye. Mera naam ${settings.name} hai.`;
  window.open(waLink(settings.phone||'8882374164',msg),'_blank');
}));

/* ---------- settings ---------- */
function fillSettings(){
  $('setName').value=settings.name||''; $('setBusiness').value=settings.business||'';
  $('setPhone').value=settings.phone||''; $('setWebsite').value=settings.website||'';
  $('setServices').value=settings.services||''; $('setPrice').value=settings.price||'';
}
$('saveSettingsBtn').addEventListener('click',()=>{
  settings={ name:$('setName').value.trim(), business:$('setBusiness').value.trim(),
    phone:$('setPhone').value.trim(), website:$('setWebsite').value.trim(),
    services:$('setServices').value.trim(), price:+$('setPrice').value||0 };
  saveSettings(); renderAll();
  $('settingsSaved').textContent='✅ Save ho gaya. Ab messages mein yehi signature jayega.';
  toast('✅ Settings save ho gayi.');
});
$('deleteSamplesBtn').addEventListener('click',()=>{
  const n=leads.filter(l=>l.sample).length;
  if(!n){ toast('Sample leads pehle hi delete ho chuki hain.'); return; }
  if(confirm(n+' sample leads delete kar dun?')){
    leads=leads.filter(l=>!l.sample); saveLeads(); renderAll(); toast('Sample leads delete ho gayi.'); }
});
$('resetAllBtn').addEventListener('click',()=>{
  if(confirm('Sab leads aur settings delete ho jayengi. Pakka?')){
    Object.values(LS).forEach(k=>localStorage.removeItem(k)); location.reload(); }
});

/* ---------- CSV export / import ---------- */
$('exportBtn').addEventListener('click',()=>{
  const head=['name','business','phone','service','status','nextFollowup','amount','advance','dueDate','notes'];
  const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const csv=[head.join(',')].concat(leads.map(l=>head.map(h=>cell(l[h])).join(','))).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));
  a.download='leads-'+todayStr()+'.csv'; a.click(); URL.revokeObjectURL(a.href);
  toast('⬇️ CSV download ho gayi.');
});
function parseCSV(text){
  const rows=[]; let row=[],cell='',inQ=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(inQ){ if(c==='"'){ if(text[i+1]==='"'){cell+='"';i++;} else inQ=false; } else cell+=c; }
    else if(c==='"') inQ=true;
    else if(c===','){ row.push(cell); cell=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(cell); cell=''; if(row.some(x=>x.trim()))rows.push(row); row=[]; }
    else cell+=c;
  }
  row.push(cell); if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
$('importFile').addEventListener('change',e=>{
  const file=e.target.files[0]; if(!file) return;
  file.text().then(text=>{
    const rows=parseCSV(text.replace(/^\ufeff/,''));
    if(rows.length<2){ toast('CSV khaali lag rahi hai.'); return; }
    const head=rows[0].map(h=>h.trim());
    let added=0;
    rows.slice(1).forEach(r=>{
      const o={}; head.forEach((h,i)=>o[h]=(r[i]||'').trim());
      if(!o.name||!o.phone) return;
      leads.unshift({ id:uid(), name:o.name, business:o.business||'', phone:o.phone,
        service:o.service||'Website Development',
        status:STATUS_LABEL[o.status]?o.status:'new',
        nextFollowup:o.nextFollowup||todayStr(), amount:+o.amount||0,
        advance:+o.advance||0, dueDate:o.dueDate||'', notes:o.notes||'' });
      added++;
    });
    saveLeads(); renderAll(); e.target.value='';
    toast(added?('⬆️ '+added+' leads import ho gayi.'):'Koi lead import nahi hui — name aur phone zaroori hai.');
  });
});

/* ---------- init ---------- */
function renderAll(){ renderTrial(); renderDashboard(); renderLeads(); renderFollowups(); renderPayments(); }
fillSettings(); renderMode(); renderAll();
