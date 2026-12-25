/* ---------------- NOTIFICATIONS ----------------
   Everyone in the company sees the same feed. What each person has already
   read is kept in their own browser, because letting a user write to their own
   profile row to store it would also let them change their own role. */
let BELLS=[];
/* a duplicate-customer alert is for the people who take and work leads -
   marketing, sales, the manager and admin - not finance or site (5 Oct 2026) */
const bellFor=b=>b.kind!=='dup'||['marketing','sales','manager','admin'].includes(ME.role);
/* what is still owed on a loan is for the people who work with that money */
const bellText=b=>b.kind==='loan_end'&&!['admin','manager','finance'].includes(ME.role)
  ?String(b.message||'').replace(/, \$[\d,.]+ still owed/,', money still owed'):b.message;
const bellSeen=()=>localStorage.getItem('crm-bell-seen')||'1970-01-01';
async function loadBells(){
  const {data}=await sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(40);
  BELLS=(data||[]).filter(bellFor);
  paintBell();
}
function paintBell(){
  const n=BELLS.filter(b=>b.created_at>bellSeen()).length;
  const dot=$('bell-n');
  if(dot){dot.textContent=n>9?'9+':n;dot.classList.toggle('on',n>0);}
}

/* two short notes, built in the browser so there is no sound file to ship */
function bellSound(){
  try{
    const A=window.AudioContext||window.webkitAudioContext; if(!A)return;
    const ctx=new A(), now=ctx.currentTime;
    [[880,0],[1320,.14]].forEach(([hz,at])=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='sine';o.frequency.value=hz;
      g.gain.setValueAtTime(0,now+at);
      g.gain.linearRampToValueAtTime(.16,now+at+.02);
      g.gain.exponentialRampToValueAtTime(.001,now+at+.22);
      o.connect(g);g.connect(ctx.destination);o.start(now+at);o.stop(now+at+.24);
    });
    setTimeout(()=>ctx.close(),900);
  }catch(e){}
}
let POPTIMER=null;
function popNotice(b){
  const el=$('pop'); if(!el)return;
  el.innerHTML=`<h5>${b.kind==='won'?'Deal won':b.kind==='delivered'?'Delivered'
      :b.kind==='installed'?'Installation finished'
      :b.kind==='boq'?'BOQ not released'
      :b.kind==='dup'?'Duplicate customer'
      :b.kind==='loan_paid'?(/balance closed/.test(b.message||'')?'Loan finished':'Loan paid in full')
      :b.kind==='loan_end'?'Loan ends today':'Notification'}</h5>
    <p>${esc(bellText(b))}</p>
    <div class="row">
      ${b.lead_id?`<button class="btn-sun" onclick="hidePop();openLead('${b.lead_id}')">Open the lead</button>`:''}
      <button class="btn-line" onclick="hidePop()">Dismiss</button>
    </div>`;
  el.classList.add('on');
  /* a reminder about your own outstanding work is not an arrival, so it does
     not make a sound or raise a desktop notification */
  if(b.kind==='boq'){clearTimeout(POPTIMER);POPTIMER=setTimeout(hidePop,12000);return;}
  bellSound();
  if(window.Notification&&Notification.permission==='granted')
    try{new Notification('Solarworks CRM',{body:bellText(b)});}catch(e){}
  clearTimeout(POPTIMER);
  POPTIMER=setTimeout(hidePop,9000);
}
function hidePop(){clearTimeout(POPTIMER);const el=$('pop');if(el)el.classList.remove('on');}

/* the moment it lands, not up to two minutes later */
function watchBells(){
  sb.channel('crm-notifications')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications'},payload=>{
      const b=payload.new;
      /* a win or a handover somewhere else means the cached lists are behind */
      DATAVER++;
      if(!bellFor(b))return;
      BELLS=[b,...BELLS].slice(0,40);
      paintBell();
      /* your own win should not startle you - but a duplicate you have just
         keyed in is exactly what you need to be told about */
      if(b.created_by!==ME.id||b.kind==='dup'||b.kind==='loan_paid'||b.kind==='loan_end')popNotice(b);
    })
    .subscribe();
  if(window.Notification&&Notification.permission==='default')
    setTimeout(()=>{try{Notification.requestPermission();}catch(e){}},4000);
}
async function notify(kind,leadId,message){
  await sb.from('notifications').insert({kind,lead_id:leadId,message,created_by:ME.id});
}
function openBells(){
  localStorage.setItem('crm-bell-seen',new Date().toISOString());
  const dot=$('bell-n'); if(dot)dot.classList.remove('on');
  $('lead-modal').innerHTML=`
    <h2>Notifications</h2>
    <div class="sub">${BELLS.length} most recent, newest first.</div>
    ${BELLS.length?BELLS.map(b=>`<div class="bell-item">
      <b>${esc(bellText(b))}</b>
      <span>${fmtDT(b.created_at)} · ${esc(staffName(b.created_by))}</span>
      ${b.lead_id?`<button class="btn-mini" style="margin-top:6px" onclick="closeLead();openLead('${b.lead_id}')">Open the lead</button>`:''}
    </div>`).join(''):blank('Nothing yet','Wins and deliveries appear here for everyone.')}
    <div class="modal-actions"><button class="btn-line" onclick="closeLead()">Close</button></div>`;
  $('lead-overlay').classList.add('open');
}
