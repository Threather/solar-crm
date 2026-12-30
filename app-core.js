/* ============================================================
   SOLAR CRM — frontend v2 (Phase 1)
   ============================================================ */
/* Every request the app makes goes through netFetch, handed to the Supabase
   client, so no screen can bypass it. Two jobs:
   - the bar across the top, which moves as requests actually complete;
   - DATAVER, which moves on whenever anything is written, before and after
     the write lands, so the read cache in fetchAll can never hand back data
     that predates a save - including a read that was already in flight. */
let DATAVER=0, NET_STARTED=0, NET_DONE=0, NET_W=0, NET_HIDE=null, NET_TRICKLE=null;
function netBar(){
  let bar=document.getElementById('netbar');
  if(!bar){
    if(!document.body)return;
    bar=document.createElement('div');bar.id='netbar';document.body.prepend(bar);
  }
  clearTimeout(NET_HIDE);
  if(NET_STARTED>NET_DONE){
    /* never backwards and never full while anything is still out; a slow
       single request creeps on its own so the bar does not look stuck */
    NET_W=Math.max(NET_W,12+NET_DONE/NET_STARTED*78);
    bar.style.width=NET_W+'%';bar.classList.add('on');
    if(!NET_TRICKLE)NET_TRICKLE=setInterval(()=>{
      NET_W+=(92-NET_W)*0.04;bar.style.width=NET_W+'%';},300);
  }else{
    clearInterval(NET_TRICKLE);NET_TRICKLE=null;
    bar.style.width='100%';
    NET_HIDE=setTimeout(()=>{bar.classList.remove('on');
      setTimeout(()=>{if(NET_STARTED===NET_DONE){bar.style.width='0';NET_W=0;NET_STARTED=NET_DONE=0;}},300);},200);
  }
}
async function netFetch(input,init){
  const method=String(init&&init.method||'GET').toUpperCase();
  const url=String(input&&input.url||input);
  const write=url.includes('/rest/v1/')&&method!=='GET'&&method!=='HEAD';
  /* the viewer reads everything and writes nothing (1 Dec 2026). The database
     refuses him anyway; this only answers before the round trip. /auth/v1 is
     left alone so his token refreshes and he can change his own password. */
  if(ME&&ME.viewer&&method!=='GET'&&method!=='HEAD'&&!url.includes('/rpc/log_login')&&(url.includes('/rest/v1/')||url.includes('/storage/v1/')))
    return new Response(JSON.stringify({code:'VIEWONLY',message:'View only'}),{status:403,headers:{'Content-Type':'application/json'}});
  if(write)DATAVER++;
  /* the rows this person just changed: the realtime echo of their own save
     must not redraw their own screen (11 Dec 2026) */
  if(write){const m=url.match(/[?&](?:id|lead_id)=eq\.([0-9a-f-]{36})/);if(m)LIVE_SELF[m[1]]=Date.now();}
  NET_STARTED++;netBar();
  try{return await fetch(input,init);}
  finally{if(write)DATAVER++;NET_DONE++;netBar();}
}
const sb = supabase.createClient(CRM_CONFIG.SUPABASE_URL, CRM_CONFIG.SUPABASE_ANON_KEY,
  {global:{fetch:netFetch}});

const LIVE_SELF={};
let ME=null, STAGES=[], STAFF=[], LEADS=[], QUOTS=[], VIEW='leads', LEADLOCK=true, LEADSAVE=null, LEADQUOTS=[], FINSCOPE='owing', EDCSCOPE='work';
/* the Leads tab shows only live work; won and lost have their own tabs */
let LEADSCOPE='active';
let FINROWS=[];
let FILTER={stage:'',q:'',qual:''};
/* the leads table shows one page of the filtered rows; search and filters
   still run over all of them */
let LEADPAGE=0;
const PAGE_SIZE=50;
/* finance has its own working filters, kept apart from the leads ones */
let FINFILTER={status:'',acct:'',eng:'',due:'',exp:'',from:'',to:''};
let QFILTER={q:'',month:'',date:''};
/* local YYYY-MM-DD, so a late-evening lead in Cambodia isn't filed under tomorrow */
const localDay=d=>d?new Date(d).toLocaleDateString('sv'):'';
const monthName=m=>{const[y,mo]=m.split('-');return new Date(y,mo-1,1).toLocaleDateString('en-GB',{month:'short',year:'numeric'});};

/* Vocabularies from the client's Excel (Drop Down List sheet) */
const CHANNELS = {
  /* her drawing (10 Dec 2026): Facebook opens to Message and Telegram;
     Non-Staff opens to Agent and One-Time Referral */
  'Digital_Marketing': ['Facebook - Messenger','Facebook - Telegram','Tik Tok','Instagram','Call','Website - Call','Website - Telegram'],  /* Website: client, 18 Dec 2026 */
  'Third_Party':       ['Staff','Agent','One-Time Referral','Customer to Customer'],  /* Customer to Customer: client, 17 Dec 2026 */
  'Direct_Sales':      [],   /* filled from the active sales staff at render time */
  'Offline_Marketing': ['Ground Activation','Walk-In']  /* Walk-In: client, 30 Dec 2026 */
  /* Existing Customer removed (client, 8 Dec 2026): a repeat deal takes the
     channel of the customer's first deal, or Third Party when somebody
     referred them back. parent_lead_id and the -2 ref still say it is a repeat. */
};
/* These eleven lists are edited by admin on the Lists screen and loaded from
   `vocabularies` at login. What is written here is the fallback: if that
   fetch fails, dropdowns must still have their values rather than emptying
   the app. SYSTEM_TYPES stays a constant with the other locked lists below,
   because `Off-Grid` is what makes a lead EDC-exempt. */
const SYSTEM_TYPES = ['On-Grid','Hybrid','Off-Grid'];
let ROOF_TYPES = ['RC Roof/Awning','Zinc Roof','Tile Roof','Ground Mount','Other'];
let PHASE_TYPES = ['10A x 1P','20A x 1P','32A x 1P','63A x 1P','32A x 3P','40A x 3P','63A x 3P','100A x 3P'];
let CUSTOMER_TYPES = ['Residential','C & I'];
let PANEL_BRANDS = ['Jinko','LONGi','Trina','JA Solar','Canadian Solar','Other'];
let INVERTER_BRANDS = ['Deye','Yinergy','Urayzero','Growatt','Huawei','Sungrow','Solis','Other'];
let BATTERY_BRANDS = ['Deye','ANTI-DARK','Yinergy','BYD','Pylontech','Growatt','Other'];

/* Cambodia geography comes from geo.js (NCDD official gazetteer):
   25 provinces, every district, every commune. */
const GEO = CRM_GEO;
const PROVINCES = Object.keys(GEO);

const $=id=>document.getElementById(id);
/* a failed write should say what the database actually objected to, not
   leave someone guessing at a friendly sentence */
function why(e){
  if(!e)return '';
  const m=e.message||'';
  if(e.code==='VIEWONLY')return 'View only - this account cannot change anything.';
  if(e.code==='42703')return 'A column is missing from the database.';
  if(e.code==='23505')return 'That already exists.';
  if(e.code==='42501'||/row-level security/i.test(m)){
    /* the same code covers "you may not" and "nobody is signed in any more" */
    checkSession();
    return 'Your role is not allowed to do that.';
  }
  if(e.code==='PGRST301'||/JWT|token is expired/i.test(m)){sessionLost();return 'Your session expired. Sign in again.';}
  return m.slice(0,90);
}
const esc=s=>(s==null?'':String(s)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* A NUMBER BOX THAT ACCEPTS KHMER DIGITS.
   `type="number"` silently throws away anything it does not recognise: the
   client typed ៦៥០ on a Khmer keyboard and the box stayed empty, which reads
   as a field that will not take a value. It does the same to "650 W", to a
   comma decimal, and - with step="1" - it refuses 450.5. And it happily takes
   -5, which is not a panel.

   So these are text boxes that behave like number boxes. Khmer and
   Arabic-Indic digits are folded to ASCII, a comma is read as a decimal point,
   and anything else is dropped as it is typed. inputmode="decimal" still gives
   a phone its number pad. */
const KH_DIGITS='០១២៣៤៥៦៧៨៩', AR_DIGITS='٠١٢٣٤٥٦٧٨٩';
function normNum(v,opt){
  let out='';
  for(const ch of String(v==null?'':v)){
    const k=KH_DIGITS.indexOf(ch), a=AR_DIGITS.indexOf(ch);
    if(k>=0){out+=k;continue;}
    if(a>=0){out+=a;continue;}
    if(ch>='0'&&ch<='9'){out+=ch;continue;}
    if(ch===','){
      /* a comma groups thousands here - 5,500 is 5500. As a decimal comma it
         is handled below, where a whole-number field has no decimals anyway. */
      if(opt&&opt.int)continue;
      if(!out.includes('.')){out+='.';}
      continue;
    }
    if(ch==='.'){
      /* on a whole-number field everything after the point is dropped, so
         450.5 reads 450 rather than silently becoming 4505 */
      if(opt&&opt.int)break;
      if(!out.includes('.'))out+='.';
      continue;
    }
  }
  /* a lone dot is not a number yet, but someone is mid-way through typing one */
  return out;
}
/* bound to oninput: fold what was typed and keep the caret at the end */
function numIn(el,int,money){
  /* a money box takes no comma at all: 5,500 used to be read as 5.5 (Kevin,
     30 Dec 2026). The key does nothing and the message says what to type. */
  if(money&&el.value.includes(',')){el.value=el.value.replace(/,/g,'');toast('Type numbers only, for example 5500');}
  const clean=normNum(el.value,{int:int});
  if(clean!==el.value)el.value=clean;
  return clean;
}
/* the markup for one of them. `int` refuses a decimal point outright. */
const numBox=(id,value,extra,int)=>
  `<input id="${id}" type="text" inputmode="${int?'numeric':'decimal'}" `
  +`value="${value==null||value===''?'':esc(String(value))}" `
  +`oninput="numIn(this,${int?'true':'false'}${extra&&extra.money?',true':''})${extra&&extra.then?';'+extra.then:''}" `
  +`${extra&&extra.attrs?extra.attrs:''}>`;
const fmtMoney=v=>v==null||v===''?'—':'$'+Number(v).toLocaleString(undefined,{maximumFractionDigits:2});
const fmtDate=d=>d?new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'—';
const fmtDT=d=>d?new Date(d).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'—';
const daysIn=d=>Math.floor((Date.now()-new Date(d).getTime())/86400000);
const staffName=id=>(STAFF.find(s=>s.id===id)||{}).full_name||'—';
/* The app writes its own lines into the contact log - a quotation released, a
   lead created, an EDC date typed - and they are the audit trail, so they stay
   in the database and in the lead's history tab. But the Remarks column is
   where sales read what was actually said to the customer, and the app's own
   lines were burying it (15 Sep 2026). They are matched on the text they are
   written with; every one of these is generated, never typed by a person. */
const AUTO_NOTES=[
  /^Lead created$/i,
  /^Quotation (released|deleted):/i,
  /^Lead specification and sale value set from the .* quotation$/i,
  /^Sale value (set to|kept at) \$/i,
  /^(Balance closed|Balance opened again|Loan marked paid off|Loan paid off undone)/i,
  /^Expansion of .* for the same customer$/i,
  /^A new deal was opened for this customer$/i,
  /^Assigned to /i,
  /^EDC (price|branch|doc|inspection|portal|approval|meter|provincial|pp|fee)/i,
  /^Delivery confirmed as arrived$/i,
  /^Installation confirmed as finished$/i,
  /^Customer details reopened for sales$/i
];
const isAutoNote=n=>AUTO_NOTES.some(re=>re.test(String(n||'').trim()));
const humanNotes=list=>(list||[]).filter(a=>a&&a.note&&!isAutoNote(a.note));
/* Who a lead can be handed to. The round-robin is untouched and still only
   reaches sales - this is the manual list, and the manager belongs on it
   (11 Sep 2026): they cover for their own team and could not take a lead
   themselves. Whoever already holds the lead stays on the list even if they
   have since been deactivated, so the select says what the record says. */
/* Lists > Sales team switches a person off the team (9 Dec 2026): they leave
   this list and Automatic, and keep what they already hold */
/* What the payment plans add up to, month by month and day by day, from this
   month on: leads still on Negotiation only. The boxes on Leads and the chart
   on Management both read this, so they cannot disagree (22 Dec 2026). */
function planMonths(leads){
  const from=localDay(new Date()).slice(0,7),by={};
  (leads||[]).filter(l=>l.stage_code==='agreement_signoff'&&!l.won_wait&&Array.isArray(l.payment_plan)).forEach(l=>
    l.payment_plan.forEach(x=>{const m=String(x.on||'').slice(0,7),d=Number(String(x.on||'').slice(8,10)),usd=Number(x.usd||0);
      if(!m||m<from||!d)return;
      const o=by[m]=by[m]||{m,usd:0,ids:new Set(),days:{}};o.usd+=usd;o.ids.add(l.id);
      const k=o.days[d]=o.days[d]||{usd:0,who:[]};k.usd+=usd;k.who.push([l,usd]);}));
  return Object.keys(by).sort().map(m=>by[m]);
}
/* Han is on the hand-assign list too (client, 18 Dec 2026); the round-robin still skips him */
const assignable=holderId=>STAFF.filter(s=>
  ((s.role==='sales'||s.role==='manager')&&s.is_active&&!s.sales_off)||(s.email==='han@solarcrm.local'&&s.is_active)||(holderId&&s.id===holderId));
const assignLabel=s=>s.full_name+(s.role==='manager'?' (manager)':'');
const opt=(v,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(v)}</option>`;
/* a value admin has since hidden is still on older leads, so it is put back
   at the top for that lead rather than the select silently showing something
   the record does not say */
const optList=(arr,cur,blank=true)=>(blank?`<option value="">—</option>`:'')
  +(cur&&!arr.includes(cur)?opt(cur,cur):'')+arr.map(v=>opt(v,cur)).join('');
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2600);}
/* A toast on its own gets missed: it sits in the corner for under three
   seconds while the eye is on the button just pressed, so a refused save
   reads as a button that does nothing. Marketing reported exactly that on
   10 Sep 2026 and the cause was a blank sub-channel. The field that stopped
   the save now says so itself - scrolled to, focused and outlined until it is
   filled in. Amber, not red: a field waiting to be filled is not a danger. */
function needField(id,msg){
  toast(msg);
  const e=$(id); if(!e)return;
  e.classList.add('needs');
  e.scrollIntoView({block:'center',behavior:'smooth'});
  try{e.focus({preventScroll:true});}catch(_){e.focus();}
  const clear=()=>{e.classList.remove('needs');
    e.removeEventListener('input',clear);e.removeEventListener('change',clear);};
  e.addEventListener('input',clear);e.addEventListener('change',clear);
}
/* a shape where the content will be, rather than the word "Loading" */
const SKEL=`<div class="skel"><i></i><i></i><i></i><i></i><i></i></div>`;
/* an empty list should say what would put something in it */
const blank=(title,why)=>`<div class="empty"><b>${title}</b><span>${why}</span></div>`;

/* warm pills; follow_up is deliberately coral and quotation_sent gold so
   the two neighbouring stages don't blur together in a long list */
const STAGE_COLORS={info_gathering:'#eae7dd|#5c574c',telling_price:'#dce6e9|#3d6376',
pending_quotation:'#e8dfea|#6c4f7b',quotation_sent:'#f5e7c4|#7d6015',follow_up:'#f9d5c7|#b04a2e',
agreement_signoff:'#dde4da|#4a6b4f',closed_won:'#d9e8dc|#2f6b41',closed_lost:'#f0ddd9|#a8412f'};
const TERMINAL=['closed_won','closed_lost'];
/* waiting for sales on Unassigned: open, nobody holds it, and it has a phone
   number - with no number there is nobody for sales to call yet, so it is
   still marketing's (manager, 30 Sep 2026) */
const inPool=l=>!l.assigned_to&&!TERMINAL.includes(l.stage_code)&&!!(l.phone||'').trim();
/* the day a payment is COUNTED on in reports: the month management asked for
   (lead_payments.count_month) when set, otherwise the day it was paid.
   Finance and the incentive keep the real paid_on (Kevin, 5 Oct 2026). */
const countDay=p=>p.count_month||p.paid_on;
/* What is still to come of the payments promised between a and b, per lead:
   promised there minus paid there, never below nothing (Kevin, 8 Oct 2026). A
   customer who promised $5,850 for 31 Oct and paid $4,550 on 5 Oct has $1,300
   still to come; the saved promise stays $5,850. Without this a payment made
   early was counted twice - collected, and still promised. */
/* Only a payment made ON OR AFTER the day the promise was keyed in comes off
   it: a promise typed after a payment is already what is left (Sopheap Khiev,
   $1,300 keyed on 8 Oct after $4,550 paid on 5 Oct). */
/* interest on a Han personal-account loan is paid to Han, not to the company,
   so no balance or report counts it (client, 2 Nov 2026) */
const coInt=f=>f&&f.loan_from!=='Han'?Number(f.interest_usd||0):0;
function expStill(exps,pays,a,b){
  const prom={},paid={},from={};
  /* a promise not paid by the end of its month carries into the current one;
     a month that is over shows nothing still to come (client, 2 Nov 2026) */
  const cur=localDay(new Date()).slice(0,8)+'01';
  if(b<cur)return {by:{},total:0};
  exps.forEach(e=>{if(e.expected_on<=b&&(e.expected_on>=a||e.expected_on<cur)){prom[e.lead_id]=(prom[e.lead_id]||0)+Number(e.amount_usd||0);
    const k=e.created_at||a;if(!from[e.lead_id]||k<from[e.lead_id])from[e.lead_id]=k;}});
  /* the moment each was typed, not the day: a payment and a promise keyed a
     minute apart on 20 Oct (Thanin) both read "20 Oct", and the payment came
     off a promise that was already what was left (21 Oct 2026) */
  pays.forEach(p=>{const d=localDay(countDay(p));
    const on=localDay(p.paid_on),kd=localDay(from[p.lead_id]);
    const after=on>kd||(on===kd&&(!p.created_at||String(from[p.lead_id]).length<=10||new Date(p.created_at)>new Date(from[p.lead_id])));
    if(d<=b&&p.lead_id in prom&&after)paid[p.lead_id]=(paid[p.lead_id]||0)+Number(p.amount_usd||0);});
  const by={};let total=0;
  for(const id in prom){by[id]=Math.max(0,prom[id]-(paid[id]||0));total+=by[id];}
  return {by,total};
}
const WON='closed_won';
const LOST='closed_lost';
/* Qualification follows the stage: a lead is qualified from Quotation sent
   onwards, and moving it back makes it unqualified again. The one exception
   is a lost lead, where the current stage tells you nothing — there we fall
   back to the database column, which records whether it ever got that far. */
const QUALIFIED_STAGES=['telling_price','pending_quotation','quotation_sent','follow_up','agreement_signoff','closed_won'];
let INSTALL_TEAMS=['Team A','Team B','Team C','Team D'];
/* who is in each team, typed on Lists (vocabularies.detail, 8 Oct 2026) */
let INSTALL_TEAM_DETAIL={};
/* the products table (Lists > Products); null until loaded, and the code's
   own constants answer while it is */
let PRODUCTS=null;
/* Third Party > Agent: the agents admin keeps on Lists (8 Oct 2026); their
   phone, bank account and contract date sit in agent_details, admin only */
let AGENTS=[];
/* the PIC list on an after-sale case, typed on Lists (14 Oct 2026); until
   admin fills it, the active staff stand in so the dropdown is never empty */
let AS_PICS=[];
const asPicList=()=>AS_PICS.length?AS_PICS:STAFF.filter(s=>s.is_active).map(s=>s.full_name);
/* Deal type (13 Oct 2026): a full package (product, BOQ, delivery, installation,
   EDC) or service only - the customer has the equipment and pays for some of
   the work. A service-only deal has no BOQ, so it never sits in the BOQ
   reminder, and it only joins the EDC and installation lists it bought. */
const DEAL_SERVICES=['EDC/EAC','Installation','Technical check'];
/* Other (client, 25 Dec 2026) is a deal none of the names fit: sales types what
   it is, and it takes the same ticks as Service only, so it has no BOQ either.
   PPA behaves as a full package everywhere. */
const isService=l=>l&&(l.deal_type==='service'||l.deal_type==='other');
const hasPart=(l,s)=>!isService(l)||(l.deal_services||[]).includes(s);
/* Add-on (client, 20 Nov 2026; full council): something added to a system the
   customer already has - one more battery. It is bought, ordered and installed
   like a full package (BOQ, Calendar), so isService and hasPart leave it alone;
   it is simply not a PROJECT on Operations. isProject is that one test. */
const isAddon=l=>l&&l.deal_type==='addon';
const isProject=l=>!isService(l)&&!isAddon(l);
/* the kind of deal, one word for the filters; dealName adds what Other is, and
   dealWord the services bought */
const DEAL_KINDS={full:'Full package',addon:'Add-on',ppa:'PPA',service:'Service only',other:'Other'};
const dealKind=l=>DEAL_KINDS[l&&l.deal_type]||'Full package';
const dealName=l=>dealKind(l)+(l&&l.deal_type==='other'&&l.deal_type_other?' · '+l.deal_type_other:'');
const dealWord=l=>dealName(l)+(isService(l)&&(l.deal_services||[]).length?' · '+l.deal_services.join(', '):'');
/* New or Existing Customer (client, 25 Dec 2026): what was pressed on the lead;
   never pressed, a deal linked to an earlier one is an existing customer */
const isExisting=l=>l.existing_customer==null?!!l.parent_lead_id:!!l.existing_customer;
/* ---- three kinds of quotation (client, 25 Dec 2026) ----
   General is the full system; EAC Application and Component & Material are
   priced on their own. Kinds add up, options of one kind do not: each kind
   counts the one in use, else its latest. quotPicks is the only reader. */
const QUOTE_TYPES=[['general','General'],['eac','EAC Application'],['component','Component & Material']];
const QUOTE_COL={general:'chosen_quotation_id',eac:'chosen_eac_id',component:'chosen_component_id'};
const qType=q=>(q&&q.quote_type)||'general';
const qTypeName=q=>(QUOTE_TYPES.find(t=>t[0]===qType(q))||QUOTE_TYPES[0])[1];
const qNewest=qs=>qs.reduce((a,q)=>!a||String(q.created_at||'')>String(a.created_at||'')?q:a,null);
const quotLatest=qs=>QUOTE_TYPES.map(([t])=>qNewest((qs||[]).filter(q=>qType(q)===t))).filter(Boolean);
const quotPicks=(l,qs)=>quotLatest(qs).map(n=>(qs||[]).find(q=>q.id===(l||{})[QUOTE_COL[qType(n)]])||n);
/* what the customer pays on a quotation: its saved sheet's total after the
   discount lines, or its price when nothing came off (client, 30 Dec 2026).
   Use this one, the card, Quoted value and the reports all read qNet. */
let QNET={};
const qNet=q=>{if(q._net!=null)return q._net;const p=Number(q.price_usd||0),t=QNET[q.id];return t>0&&t<p-0.05?t:p;};
const qnetMap=rows=>{const m={};(rows||[]).slice().sort((a,b)=>String(a.updated_at||'').localeCompare(String(b.updated_at||'')))
  .forEach(d=>{if(Number(d.total_usd)>0)m[d.quotation_id]=Number(d.total_usd);});return m;};
async function loadQNet(){
  try{QNET=qnetMap(await fetchAll(()=>sb.from('quotation_docs').select('id,quotation_id,total_usd,updated_at').eq('label','A').order('id')));}
  catch(e){console.error('quotation totals',e);}
}
const quotSum=qs=>Math.round(qs.reduce((a,q)=>a+qNet(q),0)*100)/100;
/* the balance admin closed on a deal (25 Dec 2026): money that will not come.
   Never more than is owed, so a late payment or an undo cannot double it. */
const closedNow=(f,left)=>Math.min(Number((f&&f.closed_usd)||0),Math.max(0,left));
const CONTRACT_STATUS=['Not signed','Pending','Signed'];
let ACCOUNT_TYPES=['SWN','SWT'];
const BOQ_STATUS=['Pending','Done'];
/* Why a deal was lost. A dropdown rather than free text, because "Top
   Close Lost Reasons" has to be countable — a column of sentences cannot be
   charted. The note beside it carries the detail. */
let LOST_REASONS=['Price','Competitor','No budget','Postponed','No response','Not qualified','Other'];
/* a follow-up lands on the same day of the month; February keeps the last day */
function addMonths(d,n){
  if(!d)return '';
  const [y,m,day]=d.split('-').map(Number);
  const t=new Date(y,m-1+n,1);
  const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();
  t.setDate(Math.min(day,last));
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
}
/* sale values live in lead_financials, which only these roles can read —
   this just keeps the interface honest about it */
const canSeeMoney=()=>['admin','manager','sales'].includes(ME.role);
const canFinance=()=>['admin','finance'].includes(ME.role);
/* 17 Nov 2026: finance and procurement each have a manager and an executive.
   The database role stays finance / procurement, so every existing policy
   still applies; profiles.sub_role = 'manager' is what tells the two apart. */
const finMgr=()=>ME.role==='finance'&&ME.sub_role==='manager';
const procMgr=()=>ME.role==='procurement'&&ME.sub_role==='manager';
const roleWord=p=>({finance:p.sub_role==='manager'?'finance manager':'finance executive',
  procurement:p.sub_role==='manager'?'procurement manager':'procurement executive',viewer:'viewer (read only)'})[p.role]||p.role;
/* the viewer's edit boxes are disabled as they appear: anything in a table
   cell or the lead window, and the whole of Users, Lists and Targets.
   Heading filters, toolbars, pagers and month pickers stay live. */
const VIEWER_FREE='th,.toolbar,.pager,.mypick,.cmppick,.zoompanel,.calbar,.srbar,.leadbar,.daybar,.chbar,[class^="hf-"],.hf';
function viewerLock(root){
  if(!ME||!ME.viewer)return;
  const all=['users','lists','targets'].includes(VIEW);
  (root||document).querySelectorAll('input,select,textarea').forEach(el=>{
    if(el.disabled||el.closest(VIEWER_FREE))return;
    if(all&&el.closest('#main')||el.closest('td')||el.closest('#lead-modal'))el.disabled=true;
  });
}
function viewerWatch(){
  let t=null;
  new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>viewerLock(),30);})
    .observe(document.body,{childList:true,subtree:true});
}
/* roles that read and never work a lead: no lead window from a list */
/* Installation visits (2 Dec 2026, client): one job can be installed in
   several visits - product A on the 2nd-10th, product B on the 15th-20th -
   each with its own team. Visit 1 stays in installation_start/end/team, so
   everything that reads those still works; visits 2+ live in
   leads.install_visits [{start,end,team}]. instVisits is the ONLY reader that
   puts them together (council, 2 Dec 2026): every screen asks it. */
const instVisits=l=>{
  const v=[];
  if(l&&l.installation_start)v.push({start:localDay(l.installation_start),end:l.installation_end?localDay(l.installation_end):null,team:l.installation_team||''});
  (l&&Array.isArray(l.install_visits)?l.install_visits:[]).forEach(x=>{
    if(x&&x.start)v.push({start:String(x.start).slice(0,10),end:x.end?String(x.end).slice(0,10):null,team:x.team||''});});
  return v.sort((a,b)=>a.start.localeCompare(b.start));
};
/* the last visit's end, or null while any visit has no end date yet */
const instLastEnd=l=>{const v=instVisits(l);if(!v.length||v.some(x=>!x.end))return null;
  return v.map(x=>x.end).sort().pop();};
/* every team that installs on this job, '' for a visit with no team yet */
const instTeams=l=>[...new Set(instVisits(l).map(x=>x.team))];
/* the visit on site on a given day, if any */
const instOnDay=(l,d)=>instVisits(l).find(x=>x.start<=d&&(!x.end||x.end>=d))||null;
/* "2-10 Dec TiTi Team; 15-20 Dec Dina Team" for tables and exports */
const visitsWord=l=>instVisits(l).map(x=>fmtDate(x.start)+(x.end?' to '+fmtDate(x.end):'')+(x.team?' '+x.team:'')).join('; ');
const viewOnly=()=>['finance','procurement','site_engineer'].includes(ME.role);
/* where a role lands when it has no Today page */
const homeRoute=()=>['procurement','site_engineer'].includes(ME.role)?'salesrep':'home';

/* EDC paperwork. Which form applies is decided by the inverter's AC output,
   not by anyone choosing: 10 kWac or under takes the short form, above it
   takes the long one. Small systems may be installed before submitting;
   large ones must be submitted first. */
/* short header, then the official wording for the tooltip — nobody reads a
   nine-word column head twice, they learn the position */
const EDC_SMALL=[['edc_doc_date','Submitted','Document submission date'],
                 ['edc_inspection_date','Inspection','Inspection date']];
const EDC_LARGE=[['edc_portal_date','Submitted','Document submission date via web portal'],
                 ['edc_approval_date','Approval','EDC approval letter received date'],
                 ['edc_meter_date','Smart meter','Smart meter installation & grid connection date'],
                 ['edc_provincial_date','Provincial','EDC provincial inspection date'],
                 ['edc_pp_date','Phnom Penh','EDC Phnom Penh inspection date']];
const kwac=l=>(Number(l.inverter_kw||0)*Number(l.inverter_pcs||0))||Number(l.inverter_kw_total||0);
/* the EDC office the paperwork actually goes to. Admin picks it per deal. */
let EDC_BRANCHES=['អគ្គិសនីកម្ពុជា សាខាវត្តភ្នំ','អគ្គិសនីកម្ពុជា សាខាអូបែកក្អម',
  'អគ្គិសនីកម្ពុជា សាខាចាក់អង្រែក្រោម','អគ្គិសនីកម្ពុជា សាខាទួលពង្រ','អគ្គិសនីកម្ពុជា សាខាអូដឹម'];
/* three states, not two: EDC applies to on-grid and hybrid, off-grid is
   genuinely exempt, and a blank system type means nobody has said yet —
   which must not be silently treated as exempt */
const edcApplies=l=>l.system_type==='On-Grid'||l.system_type==='Hybrid';
const edcExempt=l=>l.system_type==='Off-Grid';
/* null means we cannot tell yet, because the inverter spec is missing */
const edcFields=l=>!edcApplies(l)||kwac(l)<=0?null:(kwac(l)<=10?EDC_SMALL:EDC_LARGE);
/* admin decides whether a won deal is submitted to EDC: Need to submit (the
   default) or Don't need to submit - a battery added to a system EDC already
   knows, say (client, 11 Nov 2026). Don't need leaves every EDC count and list
   except Edit EDC; the deal stays a sale and a project everywhere else. */
/* An add-on goes to EDC only when it makes the inverter bigger than the deal
   it adds to (council, 20 Nov 2026: New deal copies the installed inverter, so
   "has an inverter" says nothing). With no first deal on record, only an
   add-on carrying an inverter goes. Admin's Don't need still wins. */
const KWAC_BY_ID={};
const addonNoEdc=l=>{if(!isAddon(l))return false;const own=kwac(l);
  const base=l.parent_lead_id&&KWAC_BY_ID[l.parent_lead_id]!=null?KWAC_BY_ID[l.parent_lead_id]:0;
  return !(own>base);};
const edcCovered=l=>l.edc_needed===false||addonNoEdc(l);
const edcNeedSel=(l,id)=>`<select ${id?`id="${id}" `:''}onclick="event.stopPropagation()" onchange="edcNeedSave('${l.id}',this)">
  <option value="1" ${l.edc_needed===false?'':'selected'}>Need to submit</option><option value="0" ${l.edc_needed===false?'selected':''}>Don't need to submit</option></select>`;
/* the Yes / No switch on EDC > Edit EDC */
const edcNeedSw=l=>{const no=l.edc_needed===false;
  return `<div class="ynsw" role="group" aria-label="Submit to EDC"><button type="button" class="${no?'':'on'}" onclick="edcNeedSave('${l.id}',{value:'1'})">Yes</button><button type="button" class="${no?'on':''}" onclick="edcNeedSave('${l.id}',{value:'0'})">No</button></div>`;};
async function edcNeedSave(id,el){
  if(ME.role!=='admin')return;
  const v=el.value==='1';
  const {error}=await sb.from('leads').update({edc_needed:v}).eq('id',id);
  if(error){toast('Could not save. '+why(error));return;}
  await logActivity(id,'edit',null,null,'EDC submission: '+(v?'Need to submit':"Don't need to submit"));
  const d=typeof DEALS!=='undefined'&&DEALS.find(x=>x.id===id);
  if(d){d.edc_needed=v;if(typeof redrawDeal==='function')redrawDeal(id);}
  toast('Saved');
}
const edcDone=l=>{const f=edcFields(l);return f?f.filter(([k])=>l[k]).length:0;};
/* marketing keeps ownership of these stages even after a salesperson is
   assigned — must match the leads_select / leads_update policies */
const EARLY_STAGES=['info_gathering','telling_price','pending_quotation'];
/* Two rules, split by the lead's own date (client's instruction, 28 Sep 2026).
   The leads the workbook brought in, up to the last import on 27 Sep, are
   qualified exactly as the workbook says: on its Leads sheet, which is having a
   ref ID. From 28 Sep the stage decides, Telling Price onward, as it always
   did - so moving a new lead back unqualifies it again. */
/* moved to the end of August on 29 Sep 2026: September leads are qualified by
   stage, Telling Price onward, like every lead after them */
const EXCEL_QUAL_UNTIL='2026-08-31';
function qualText(l){
  if((l.lead_date||localDay(l.created_at))<=EXCEL_QUAL_UNTIL)
    return l.ref_id?'Qualified':l.stage_code===LOST?'Disqualified':'Not qualified yet';
  /* from September: a phone number AND Telling Price onward (Kevin, 29 Sep 2026) */
  if(QUALIFIED_STAGES.includes(l.stage_code))return l.phone?'Qualified':'Not qualified yet';
  if(l.stage_code===LOST)return l.qualification==='qualified'&&l.phone?'Qualified':'Disqualified';
  return 'Not qualified yet';
}
/* Two kinds of lost, counted apart (29 Sep 2026). A lead lost before it ever
   qualified - no number, or dropped on Information Gathering - is
   Disqualified. One that qualified and was then lost is Close Lost, the
   figure management reads. Both sit on stage closed_lost; qualText tells them
   apart. */
const isClosedLost=l=>l.stage_code===LOST&&qualText(l)==='Qualified';
const isDisqualified=l=>l.stage_code===LOST&&qualText(l)!=='Qualified';
const lostType=l=>isClosedLost(l)?'Close Lost':'Disqualified';
/* a Qualified Lead on every dashboard: qualified and not lost - a lead that
   qualified and was then lost is counted as Close Lost, never twice
   (Kevin, 29 Sep 2026) */
const isQualLead=l=>qualText(l)==='Qualified'&&l.stage_code!==LOST;
/* Why a lead was lost, for the reports (29 Sep 2026). The dropdown reason when
   sales picked one; otherwise admin's Revised remark, which the client already
   writes as a short standard phrase - so the panels read their own wording,
   with the few spelling variants folded together. */
const LOST_WORDING={
  "customer don't want to install now":"Customer don't want to install solar now",
  'suspect competitor. so decide to close.':'Suspect Competitor.',
  'customer just want to know the information':'Customer just want to know the price',
  'customer want only installment':'Customer want direct installment with Solarworks'
};
function lostReasonOf(l){
  if(l.lost_reason&&l.lost_reason!=='Not qualified')return l.lost_reason;
  const r=(l.lost_note_revised||'').trim();
  if(!r)return 'Not recorded';
  return LOST_WORDING[r.toLowerCase()]||r;
}
function qualPill(l){
  const t=qualText(l);
  if(t==='Qualified')return '<span class="badge b-on">qualified</span>';
  if(t==='Disqualified')return '<span class="badge b-off">disqualified</span>';
  return '<span class="days" style="display:inline">not yet</span>';
}
function stagePill(code,l){
  if(l&&l.won_wait)return `<span class="stagepill" style="background:#f3e6c4;color:#7a5a12">${esc(WAIT_LABEL)}</span>`;
  const st=STAGES.find(s=>s.stage_code===code)||{stage_name:code};
  const [bg,fg]=(STAGE_COLORS[code]||'#eee|#555').split('|');
  return `<span class="stagepill" style="background:${bg};color:${fg}">${esc(st.stage_name)}</span>`;
}

/* ---------------- auth ---------------- */
async function doLogin(){
  const btn=$('li-btn');btn.disabled=true;$('li-err').textContent='';
  const {error}=await sb.auth.signInWithPassword({email:$('li-email').value.trim(),password:$('li-pass').value});
  btn.disabled=false;
  if(error){$('li-err').textContent='Sign in failed. Check your email and password.';return;}
  window.JUST_SIGNED=true;boot();
}
async function doLogout(){await sb.auth.signOut();location.reload();}
/* Change password (17 Nov 2026): anyone signed in sets their own. It goes
   straight to Supabase auth for the session in hand - nobody else sees it and
   no email is needed, which matters because .local addresses receive none. */
function pwOpen(){
  $('lead-modal').innerHTML=`
    <h2>Change password</h2>
    <div class="sub">${esc(ME.full_name||'')}</div>
    <div class="section"><div class="grid2">
      <div><label>New password</label><input id="pw-new" type="password" autocomplete="new-password"></div>
      <div><label>Type it again</label><input id="pw-again" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')pwSave()"></div>
    </div></div>
    <div class="modal-actions"><button class="btn-line" onclick="closeLead()">Cancel</button>
      <button class="btn-sun" onclick="pwSave()">Save password</button></div>`;
  $('lead-overlay').classList.add('open');
  $('pw-new').focus();
}
async function pwSave(){
  const a=$('pw-new').value, b=$('pw-again').value;
  if(a.length<8){needField('pw-new','At least 8 characters');return;}
  if(a!==b){needField('pw-again','The two do not match');return;}
  const {error}=await sb.auth.updateUser({password:a});
  if(error){toast('Could not change it. '+(error.message||''));return;}
  closeLead();toast('Password changed');
}

/* AN EXPIRED SESSION LOOKS EXACTLY LIKE A REFUSED ROLE, AND IT IS NOT ONE.
   ME is read once at boot, so the interface carries on looking signed in long
   after the token behind it has gone: the nav is there, the leads are on
   screen, and then the first write comes back 42501 because auth.uid() is
   null and every policy tests against it. The app then said "Your role is not
   allowed to do that", which sent marketing to us believing they had lost a
   permission. Reproduced on the live site: sign in, drop the session, keep ME,
   and the insert fails with exactly that message.

   So a write that is refused checks whether anybody is still signed in, and if
   nobody is, says so and returns to the login screen. */
let AUTH_LOST=false;
function sessionLost(){
  if(AUTH_LOST)return;
  AUTH_LOST=true;
  /* ME is deliberately left alone. Every render function reads ME.role, so
     clearing it turns one dead token into a crash on the next route. The
     login screen is in front now and go() refuses to run; the stale copy
     behind it is never read again. */
  const lv=$('login-view'), av=$('app-view'), err=$('li-err');
  if(lv)lv.style.display='flex';
  if(av)av.style.display='none';
  if(err)err.textContent='Your session expired. Please sign in again \u2014 nothing you typed was saved.';
}
/* called on a refused write; the check is a round trip, so it runs after the
   toast rather than holding it up */
async function checkSession(){
  const {data}=await sb.auth.getSession();
  if(!data||!data.session){sessionLost();return false;}
  return true;
}
/* supabase-js gives up on a refresh token it cannot renew by signing out, so
   this catches the same thing a moment earlier - before the next write */
sb.auth.onAuthStateChange((event)=>{
  if(event==='SIGNED_OUT'&&ME)sessionLost();
});

async function boot(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){$('login-view').style.display='flex';$('app-view').style.display='none';return;}
  const {data:prof,error}=await sb.from('profiles').select('*').eq('id',session.user.id).single();
  if(error||!prof||!prof.is_active){
    $('li-err').textContent='Your account has no active CRM profile. Contact your admin.';
    await sb.auth.signOut();return;
  }
  /* sales and engineer are one role now. An account still marked engineer in
     the database behaves as a salesperson until the profile is converted. */
  if(prof.role==='engineer')prof.role='sales';
  /* viewer (Low Chee Hok, 1 Dec 2026): sees every screen admin sees, changes
     nothing. Shown as admin; writes stopped by netFetch and by RLS. */
  if(prof.role==='viewer'){prof.role='admin';prof.viewer=true;}
  ME=prof;
  logLogin();
  loadBells();watchBells();if(typeof liveStart==='function'&&!window.LIVE_ON){window.LIVE_ON=true;liveStart();}
  setInterval(loadBells,120000);
  const [stg,stf]=await Promise.all([
    sb.from('lead_stages').select('*').eq('is_active',true).order('sort_order'),
    /* joined_date rides along because the sales summary prints it. Without it
       that column could only ever show a dash, whatever was set on Users. */
    sb.from('profiles').select('id,full_name,email,staff_id,role,is_active,joined_date,sales_off').order('full_name')
  ]);
  STAGES=stg.data||[];STAFF=stf.data||[];
  await loadVocab();
  $('login-view').style.display='none';$('app-view').style.display='flex';
  /* the name only (client, 20 Nov 2026) */
  $('who').innerHTML=`<b>${esc(ME.full_name)}</b>`;
  $('foot-pw').innerHTML=icon('key');$('foot-out').innerHTML=icon('out');
  if(ME.role==='site_engineer')LEADSCOPE='won';
  document.body.classList.toggle('readdeals',ME.role==='procurement');
  document.body.classList.toggle('viewer',!!ME.viewer);
  if(ME.viewer)viewerWatch();
  buildNav();go(routeRead()||homeRoute());followUpToday();
}

/* Login history (client, 4 Dec 2026): one row each time the app is opened
   signed in, or a password sign-in. Written only through log_login(), which
   records the caller and nobody else. A failed write never stops the app. */
function deviceWord(){
  const u=navigator.userAgent;
  const os=/iPhone|iPad/.test(u)?'iPhone':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'Mac':/Linux/.test(u)?'Linux':'Other';
  const br=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'Browser';
  return os+' · '+br;
}
function logLogin(){
  const kind=window.JUST_SIGNED?'signin':'open';window.JUST_SIGNED=false;
  sb.rpc('log_login',{p_kind:kind,p_device:deviceWord()}).then(()=>{},()=>{});
}

/* What is waiting on you, shown once at login: leads due for follow-up today,
   and won deals whose BOQ has never been released. A won deal with no BOQ
   blocks the install, and nothing else in the app shouts about it. */
async function followUpToday(){
  if(!['sales','manager','admin'].includes(ME.role))return;
  const today=new Date().toISOString().slice(0,10);
  const mine=q=>ME.role==='sales'?q.eq('assigned_to',ME.id):q;
  let [{data:due},{data:boq}]=await Promise.all([
    mine(sb.from('leads').select('id,ref_id,customer_name,phone,stage_code')
      .eq('is_deleted',false).eq('next_follow_up',today)),
    mine(sb.from('leads').select('id,ref_id,customer_name,phone,stage_code,boq_status,stage_entered_at,deal_type')
      .eq('is_deleted',false).eq('stage_code',WON).not('sr_approved_at','is',null).or('boq_status.is.null,boq_status.neq.Done'))
  ]);
  /* a service-only deal has no BOQ to release */
  boq=(boq||[]).filter(l=>!isService(l));
  const nDue=(due||[]).length, nBoq=boq.length;
  if(!nDue&&!nBoq)return;
  const item=(l,meta)=>`<div class="tl-item rowlink" style="cursor:pointer" onclick="openLead('${l.id}')">
      <div class="t-head"><span class="refid">${esc(l.ref_id||'')}</span> ${esc(l.customer_name)}</div>
      <div class="t-meta">${meta}</div></div>`;
  /* Got it sits beside the heading: since the import the list runs to 26 won
     deals, and a button at the foot meant scrolling the whole card to close it */
  $('lead-modal').innerHTML=`
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px">
      <h2>${nBoq?'Waiting on you':'Follow up today'}</h2>
      <button class="btn-sun" onclick="closeLead()" style="flex-shrink:0">Got it</button>
    </div>
    <div class="sub">${[nDue?`${nDue} follow-up${nDue>1?'s':''} due today`:'',
       nBoq?`${nBoq} won deal${nBoq>1?'s':''} with no BOQ released`:''].filter(Boolean).join(' · ')}.</div>
    ${nBoq?`<div class="section sec-eng"><h4>BOQ not released</h4>
      <div class="timeline">${boq.map(l=>item(l,
        `won ${fmtDate(l.stage_entered_at)} · BOQ ${esc(l.boq_status||'not set')}`)).join('')}</div>
    </div>`:''}
    ${nDue?`<div class="section sec-sales"><h4>Follow up today</h4>
      <div class="timeline">${due.map(l=>item(l,
        `${esc(l.phone||'no phone')} · ${stagePill(l.stage_code)}`)).join('')}</div>
    </div>`:''}`;
  $('lead-overlay').classList.add('open');
  /* the second reminder: the card is read once and dismissed, so an
     outstanding BOQ comes back as a pop a moment later */
  /* it waits for the card to be closed: on a bare four-second timer it landed
     in the top-right corner over the card's own Got it button */
  const pop=()=>popNotice({kind:'boq',lead_id:boq[0].id,
    message:nBoq===1?`${boq[0].customer_name} is won with no BOQ released.`
      :`${nBoq} won deals have no BOQ released. ${boq[0].customer_name} is the oldest.`});
  const whenClosed=()=>$('lead-overlay').classList.contains('open')?setTimeout(whenClosed,1000):setTimeout(pop,1500);
  if(nBoq)setTimeout(whenClosed,4000);
}

/* 16px stroke glyphs, inline so the app keeps its one-request, no-dependency
   shape. Drawn at 24 and scaled by the stylesheet. */
const ICON={
  home:'M3 11l9-7 9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  leads:'M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M11 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M17 13a4 4 0 0 1 4 4v1',
  pool:'M4 6h16v12H4zM4 10h16M9 6v12',
  new:'M12 5v14M5 12h14',
  quots:'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4',
  reports:'M4 20V11M10 20V4M16 20v-6M21 20H3',
  proj:'M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6',
  edc:'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  fin:'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  /* a pencil over a ruled sheet: correcting the won deals */
  deals:'M4 5h9M4 10h6M4 15h4M14 19l1-4 6-6 3 3-6 6z',
  /* a spanner: the case is opened after the job is finished */
  aftersale:'M14.7 6.3a4 4 0 0 0-5.4 5.4l-5 5a1.5 1.5 0 0 0 2.1 2.1l5-5a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.1-2.1z',
  users:'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  targets:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 12h.01',
  inc:'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  /* a ledger: one ruled row per won deal */
  salesrep:'M4 4h16v16H4zM4 9h16M4 14h16M9 4v16',
  /* two sheets, one over the other: the same customer twice */
  dups:'M8 8h11v12H8zM5 16V4h11',
  cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  /* bullets and rules: the editable dropdown lists */
  lists:'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  key:'M14.5 4a5.5 5.5 0 1 1-4.9 8L4 17.6V20h3v-2h2v-2h2l1.5-1.5A5.5 5.5 0 0 1 14.5 4M16 8h.01',
  out:'M10 4H5v16h5M15 8l4 4-4 4M19 12H9'
};
/* every item draws its own glyph (17 Nov 2026): the house stood in for four */
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]||ICON.home}"/></svg>`;
const navBtn=([k,l])=>`<button id="nav-${k}" onclick="go('${k}')">`
  +icon(k)+`${l}</button>`;
/* Grouped rather than folded away. Nesting would cost the four-item roles a
   click to save the nine-item one some room, which is the wrong trade. */
function buildNav(){
  /* the site engineer only ever works won deals, so that is all they get */
  /* the site engineer reads the Sales Report and the Calendar (client, 17 Nov 2026) */
  if(ME.role==='site_engineer'){
    $('nav').innerHTML=[['salesrep','Sales Report'],['cal','Calendar']].map(navBtn).join('');
    return;
  }
  /* procurement reads; the manager also gets the two dashboards */
  if(ME.role==='procurement'){
    $('nav').innerHTML=[['salesrep','Sales Report'],['cal','Calendar'],['proj','Projects'],...(procMgr()?[['reports','Reports']]:[])].map(navBtn).join('');
    return;
  }
  /* finance only ever works won deals and their money */
  if(ME.role==='finance'){
    $('nav').innerHTML=[['home','Today'],['quots','Quotations'],['fin','Finance'],['salesrep','Sales Report'],
      ...(finMgr()?[['inc','Incentive']]:[]),['cal','Calendar'],...(finMgr()?[['reports','Reports']]:[])].map(navBtn).join('');
    return;
  }
  const work=[['home','Today'],['leads','Leads']];
  if(['manager','admin'].includes(ME.role)) work.push(['pool','Unassigned']);
  /* same name and same phone number (30 Sep 2026) */
  if(['manager','admin'].includes(ME.role)) work.push(['dups','Duplicates']);
  /* sales take leads, they do not make them (manager's rule, 28 Sep 2026) */
  if(['marketing','manager','admin'].includes(ME.role)) work.push(['new','New lead']);
  const money=[];
  /* the quotation log carries prices, so it follows quotations_select rather
     than being a wider list that happens to look harmless */
  if(['sales','manager','admin'].includes(ME.role)) money.push(['quots','Quotations']);
  if(canFinance()) money.push(['fin','Finance']);
  /* every won deal on one row, the client's Sales Report sheet (5 Oct 2026) */
  if(['admin','manager','marketing'].includes(ME.role)) money.push(['salesrep','Sales Report']);
  /* Commissions came out on 27 Aug 2026. Sales are not paid on the value of a
     deal, they are paid by the incentive scheme, so a screen of per-deal
     commissions described a way of paying people that does not happen. The
     table and its win trigger are still there; nothing reads them. */
  if(['admin','manager'].includes(ME.role)) money.push(['inc','Incentive']);
  const admin=[];
  if(ME.role==='admin') admin.push(['edc','EDC']);
  if(ME.role==='admin') admin.push(['proj','Projects']);
  /* every team with a dashboard of its own reaches it here; the scope switch
     inside decides which one they actually see */
  /* the manager runs sales and marketing; after-sale is the installation
     team's record and is not theirs (27 Aug 2026) */
  if(['admin','sales','site_engineer','manager'].includes(ME.role)) admin.push(['cal','Calendar']);
  if(['admin','sales','site_engineer','manager'].includes(ME.role)) admin.push(['aftersale','After-sale']);
  if(['marketing','sales','manager','admin'].includes(ME.role)) admin.push(['reports','Reports']);
  if(ME.role==='admin') admin.push(['users','Users']);
  /* the manager sets the targets their two teams are measured against
     (10 Sep 2026, Kevin's call) */
  if(['admin','manager'].includes(ME.role)) admin.push(['targets','Targets']);
  if(ME.role==='admin') admin.push(['lists','Lists']);
  const group=(label,items)=>items.length
    ?`<span class="navlabel">${label}</span>`+items.map(navBtn).join('') :'';
  $('nav').innerHTML=group('Leads and Process',work)+group('Financials',money)+group('Admin &amp; Reports',admin);
}
function go(v){
  /* nothing renders once the session has gone - the login screen is up and a
     render would only read a profile that no longer has a token behind it */
  if(AUTH_LOST)return;
  CURVIEW=v;
  NAVGEN++;
  VIEW=v;
  /* EDC's Edit deals widens main for its table; every other screen reads at 1180 */
  $('main').style.maxWidth='';
  document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
  const nb=$('nav-'+v);if(nb)nb.classList.add('active');
  const crumb=$('crumb');if(crumb)crumb.textContent=nb?nb.textContent.trim():'';
  /* Leads keeps whichever slice you were last looking at, so closing a won
     deal drops you back on Won rather than bouncing you to Active */
  ({home:renderHome,leads:()=>renderLeads(LEADSCOPE),
    pool:renderPool,dups:renderDups,new:renderNew,quots:renderQuots,reports:renderReports,
    edc:renderEdc,proj:renderProjects,fin:renderFinance,aftersale:renderAfterSale,users:renderUsers,
    targets:renderTargets,inc:renderIncentive,lists:renderLists,salesrep:renderWonSheet,cal:renderCalendar}[v])();
  if(v!=='reports')routeWrite();
}

/* ---------------- the page in the address (28 Oct 2026) ----------------
   A refresh used to drop everyone back on Today. The screen, and for Reports
   the tab, window and dates, now ride in the hash - #reports/mgmt/month - so
   a refresh reopens the same page, Back works and a page can be bookmarked.
   Each render still checks the role, so a typed hash opens nothing new. */
const ROUTES=['home','leads','pool','dups','new','quots','reports','edc','proj','fin','aftersale','users','targets','inc','lists','salesrep','cal'];
let ROUTE_NOW='';
function routeWrite(){
  let h=VIEW||'home';
  if(VIEW==='reports'){
    h+='/'+(REPSCOPE||'')+'/'+(REPPERIOD||'month');
    if(REPFROM||REPTO)h+='/'+(REPFROM||'')+'/'+(REPTO||'');
    if(REPSCOPE==='sales'&&typeof SALEVIEW!=='undefined')h+='~'+SALEVIEW;
  }
  ROUTE_NOW=h;
  if(location.hash.slice(1)!==h)history.pushState(null,'','#'+h);
}
/* reads the hash into the report state and returns the screen to open */
function routeRead(){
  const raw=decodeURIComponent(location.hash.slice(1));
  if(!raw)return '';
  const [path,sv]=raw.split('~');
  const [v,scope,period,from,to]=path.split('/');
  if(!ROUTES.includes(v))return '';
  if(v==='reports'){
    if(scope)REPSCOPE=scope;
    REPPERIOD=period==='custom'||REP_PERIODS.some(x=>x[0]===period)?period:'month';
    REPFROM=from||'';REPTO=to||'';
    if(sv&&typeof SALEVIEW!=='undefined')SALEVIEW=sv;
  }
  return v;
}
window.addEventListener('popstate',()=>{
  if(typeof ME==='undefined'||!ME||decodeURIComponent(location.hash.slice(1))===ROUTE_NOW)return;
  const v=routeRead();if(v)go(v);
});

/* ---------------- editable lists ---------------- */
/* Which dropdowns admin may edit, and the global each one fills. Only lists
   nothing branches on are here: system type, BOQ status, contract status,
   after-sale status and channel read their exact values somewhere in the app
   and would break quietly if renamed, so they stay in code. */
let OFF_REASONS=['Holiday','Sick leave','Annual leave','Rain','Customer not ready','Other'];
const VOCAB_LISTS=[
  ['panel_brand','Panel brand',()=>PANEL_BRANDS,v=>PANEL_BRANDS=v,'Shown when the sale engineer keys the system in.'],
  ['inverter_brand','Inverter brand',()=>INVERTER_BRANDS,v=>INVERTER_BRANDS=v,'A brand with no part number in the code still saves; it prints without one.'],
  ['battery_brand','Battery brand',()=>BATTERY_BRANDS,v=>BATTERY_BRANDS=v,'A brand with no part number in the code still saves; it prints without one.'],
  ['roof_type','Roof type',()=>ROOF_TYPES,v=>ROOF_TYPES=v,''],
  ['phase_type','Ampere & phase',()=>PHASE_TYPES,v=>PHASE_TYPES=v,'Each value must contain 1P or 3P. The inverter part number is worked out from it.'],
  ['customer_type','Customer type',()=>CUSTOMER_TYPES,v=>CUSTOMER_TYPES=v,'The first value is what a new lead starts on.'],
  ['install_team','Installation team',()=>INSTALL_TEAMS,v=>INSTALL_TEAMS=v,'The operations report groups by whatever this holds.'],
  ['lost_reason','Close Lost reason',()=>LOST_REASONS,v=>LOST_REASONS=v,'Offered as a numbered list when a lead is moved to Close Lost.'],
  ['as_cause','After-sale cause',()=>AS_CAUSES,v=>AS_CAUSES=v,''],
  ['account_type','Type of account',()=>ACCOUNT_TYPES,v=>ACCOUNT_TYPES=v,''],
  ['edc_branch','EDC branch',()=>EDC_BRANCHES,v=>EDC_BRANCHES=v,''],
  ['agent','Agent',()=>AGENTS,v=>AGENTS=v,'Picked on a lead when the sub-channel is Agent.'],
  ['as_pic','After-sale PIC',()=>AS_PICS,v=>AS_PICS=v,'Picked as PIC on an after-sale case.'],
  ['off_reason','Days not worked reason',()=>OFF_REASONS,v=>OFF_REASONS=v,'Picked when admin adds a day not worked on a job.'],
  ['lead_desc','Lead description',()=>LEAD_DESCS,v=>LEAD_DESCS=v,'Picked on a lead; Other lets the sale engineer type their own.']
];
/* the Description on a lead (client, 8 Dec 2026); the Lists screen replaces it */
let LEAD_DESCS=['Hospital','Bank','Industrial'];
/* Loaded once at login. A value hidden on the Lists screen leaves the
   dropdowns, but a lead already carrying it still shows it - see optList. */
async function loadVocab(){
  loadProducts();
  const {data,error}=await sb.from('vocabularies')
    .select('*').eq('is_active',true).order('sort_order');
  /* 42P01 is the table not existing yet. Either way the fallbacks above stand,
     because an empty dropdown is worse than a slightly stale one. */
  if(error){console.error('lists',error);return;}
  if(!data||!data.length)return;
  for(const [key,,,set] of VOCAB_LISTS){
    const vals=data.filter(r=>r.list_key===key).map(r=>r.value);
    if(vals.length)set(vals);
  }
  INSTALL_TEAM_DETAIL={};
  data.filter(r=>r.list_key==='install_team'&&r.detail).forEach(r=>{INSTALL_TEAM_DETAIL[r.value]=r.detail;});
}

async function loadProducts(){
  const {data,error}=await sb.from('products').select('*').eq('is_active',true).order('sort_order');
  if(error){console.error('products',error);return;}
  PRODUCTS=data||[];
}

/* ---------------- data ---------------- */
/* PostgREST returns at most 1,000 rows and says nothing about the rest, so an
   unlimited select handed back a third of the 2,832 leads imported on 23 Sep
   2026 - every list and report short, no error anywhere. Anything that can
   grow past that goes through here a page at a time. `build` returns a fresh
   query each call, because a Supabase query cannot be awaited twice. */
/* Which screen asked. go() and renderReports move it on. A screen takes
   seconds to load since the import, and two loads in flight both write to
   #main when they land - so leaving a report half-loaded, or clicking
   Management then Marketing, could leave you looking at the one you left. */
let NAVGEN=0;
/* a render that waits on anything but fetchAll asks this before it draws, or
   it paints over the page the person has gone to (30 Dec 2026) */
const stillHere=()=>{const g=NAVGEN;return ()=>g===NAVGEN;};
const abandoned=()=>new Promise(()=>{});
/* What has been read, kept for a minute. Moving between screens used to
   download all 2,832 leads again each time. A cached read is used only while
   DATAVER is where it was when the read began - any save, by anyone on this
   screen, throws it away - and only for the same person and the same query.
   Others' changes arrive within the minute, or at once on a notification. */
const CACHE=new Map(), PENDING=new Map(), CACHE_MS=60000;
/* Reports show what is kept at once, for up to half an hour, and check the
   database behind it; if anything came back different the report is drawn
   again where it stands (8 Oct 2026 - Management took 4s on every visit after
   the minute ran out). Only Reports: a list somebody works from must be live.
   A save still throws everything away through DATAVER, as before. */
let CURVIEW='', REDRAW=null;
const STALE_MS=30*60000;
function quietRedraw(gen){
  clearTimeout(REDRAW);
  REDRAW=setTimeout(()=>{
    if(gen!==NAVGEN||CURVIEW!=='reports'||AUTH_LOST)return;
    if($('lead-overlay').classList.contains('open')||[...document.querySelectorAll('.zoombox')].some(z=>getComputedStyle(z).display!=='none'))return;
    const y=scrollY;
    renderReports(true).then(()=>scrollTo(0,y));
  },400);
}
/* the download itself, shared: two screens asking for the same query at once
   wait on one request. It always settles, whoever has moved on. */
function loadAll(build,key,ver){
  const pk=key+'|'+ver;
  if(PENDING.has(pk))return PENDING.get(pk);
  const p=(async()=>{
    const out=[];
    /* four pages at once rather than one after another: 2,832 leads took
       3.6s in three trips and one round covers them */
    for(let from=0;;from+=4000){
      const pages=await Promise.all([0,1,2,3].map(k=>
        build().range(from+k*1000,from+k*1000+999)));
      for(const {data,error} of pages){
        if(error)throw error;
        out.push(...(data||[]));
        if(!data||data.length<1000){
          CACHE.set(key,{ver,at:Date.now(),rows:out});
          for(const [k,v] of CACHE)if(Date.now()-v.at>STALE_MS)CACHE.delete(k);
          return out;
        }
      }
    }
  })().finally(()=>PENDING.delete(pk));
  PENDING.set(pk,p);
  return p;
}
/* Data that arrives after the person has moved on is dropped: the promise
   never settles, so the stale render stops at its await instead of painting
   over the screen they went to. Each caller gets its own copy of the list. */
async function fetchAll(build){
  const gen=NAVGEN, ver=DATAVER;
  const key=(ME&&ME.id||'')+' '+build().url;
  const hit=CACHE.get(key);
  if(hit&&hit.ver===ver&&Date.now()-hit.at<CACHE_MS)return hit.rows.slice();
  if(hit&&hit.ver===ver&&CURVIEW==='reports'&&Date.now()-hit.at<STALE_MS){
    if(!PENDING.has(key+'|'+ver))loadAll(build,key,ver).then(rows=>{
      if(rows.length!==hit.rows.length||JSON.stringify(rows)!==JSON.stringify(hit.rows))quietRedraw(gen);
    },()=>{});
    return hit.rows.slice();
  }
  const rows=await loadAll(build,key,ver);
  if(gen!==NAVGEN)return abandoned();
  return rows.slice();
}
/* An id list travels in the URL, and 2,800 ids is a 100KB address nothing
   will carry. A short list goes 200 at a time, all batches at once. A long
   one - admin and the manager see every lead - reads the table whole and
   keeps the rows asked for: fifteen trips per table had made opening Leads
   take 17 seconds. Row Level Security still decides what comes back.
   The build must order on something unique, or paging can repeat rows. */
async function byLeadIds(build,ids){
  if(ids.length>400){
    const want=new Set(ids);
    return (await fetchAll(build)).filter(r=>want.has(r.lead_id));
  }
  const chunks=[];
  for(let i=0;i<ids.length;i+=200)chunks.push(ids.slice(i,i+200));
  const parts=await Promise.all(chunks.map(c=>fetchAll(()=>build().in('lead_id',c))));
  return parts.flat();
}
/* fetchAll in the {data,error} shape a plain await returns, so a caller that
   destructures {data:x} changes nothing but the one line. The build must be
   ordered on something unique, or rows past the first thousand can repeat. */
const rowsOf=build=>fetchAll(build).then(data=>({data}),error=>({data:null,error}));
/* Whether a lost lead had a quotation out: 'after' or 'before'. Read off the
   quotations, never the stage - sales quote without moving it. Quotations are
   always made in the CRM (Kevin, 23 Sep 2026), and the client's Quotation
   Information sheet, imported the same day, is every quotation they sent
   before that - confirmed complete. So a lead with no quotation was never
   priced. There was an 'unknown' for the imported leads until that sheet
   arrived; it is gone because the question it stood for was answered. */
/* After a quotation: a quotation saved in the CRM, or the stage history
   reaching Telling Price or any later stage - a price was given once the
   lead got that far (Kevin, 30 Sep 2026; the client's Activity Log, loaded
   the same day, carries the history from before the CRM).
   QUOTED_LOG is filled by loadQuotedLog() before any screen asks. */
let QUOTED_LOG=new Set();
async function loadQuotedLog(){
  const rows=await fetchAll(()=>sb.from('lead_activities').select('lead_id')
    .eq('activity_type','stage_change')
    .in('to_stage',['telling_price','pending_quotation','quotation_sent','follow_up','agreement_signoff']).order('id'));
  QUOTED_LOG=new Set(rows.map(r=>r.lead_id));
}
function quoteStage(l,hasQuote){
  return hasQuote||QUOTED_LOG.has(l.id)?'after':'before';
}
const QUOTE_STAGE_TEXT={after:'After quotation',before:'Before quotation',unknown:'Unknown'};
/* the dashboards' form: no leads is an empty list, and a failed read is logged
   and treated as empty, as the .then(r=>r.data||[]) it replaced did */
function repByIds(build,ids){
  if(!ids.length)return Promise.resolve([]);
  return byLeadIds(build,ids).catch(e=>{console.error(e);return[];});
}
async function fetchLeads(extra){
  /* id breaks ties: imported leads carry created_at at 03:00 on their lead
     date, so hundreds share one timestamp, and paging on it alone would shuffle
     them between pages - dropping some and repeating others */
  try{
    return gateWon(await fetchAll(()=>{
      const q=sb.from('leads').select('*').eq('is_deleted',false)
        .order('created_at',{ascending:false}).order('id');
      return extra?extra(q):q;
    }));
  }catch(error){toast('Could not load leads');console.error(error);return[];}
}
/* A won deal waits for admin's Approve before anything after the win may start
   (client, 17 Nov 2026): BOQ, installation, EDC, Finance, and every count of a
   win. Until then every list reads it as one step short of won - Agreement
   Sign-off, flagged won_wait - so no screen has to remember the rule. The
   lead window reads the lead itself and shows the real stage. Finance and the
   site engineer work only on approved deals, so they are not handed it at all.
   Once approved it counts on the day it was closed (stage_entered_at). */
const WAIT_STAGE='agreement_signoff', WAIT_LABEL='Won · waiting for approval';
const wonWaiting=l=>l.stage_code===WON&&!l.sr_approved_at;
function gateWon(rows){
  rows.forEach(l=>{KWAC_BY_ID[l.id]=kwac(l);if(wonWaiting(l)){l.won_wait=true;l.stage_code=WAIT_STAGE;}});
  return ['finance','site_engineer'].includes(ME.role)?rows.filter(l=>!l.won_wait):rows;
}
/* the won deals work may start on: approved ones only */
async function fetchWon(){return (await fetchLeads(q=>q.eq('stage_code',WON))).filter(l=>!l.won_wait);}
/* A repeat purchase takes the first deal's ref plus a count - 202605-00047-2,
   then -3 - so the number itself says which customer it follows (28 Sep 2026).
   Any suffix on the parent is stripped first, so a third deal opened from the
   second is still -3. fn_lead_flow only issues a ref when there is none, so a
   ref set here survives qualification. No parent ref, no suffix: null. */
async function repeatRef(parentRef){
  if(!parentRef)return null;
  const base=parentRef.replace(/-\d{1,2}$/,'');
  const {data}=await sb.from('leads').select('ref_id').like('ref_id',base+'-%');
  let n=1;
  (data||[]).forEach(r=>{const m=/-(\d{1,2})$/.exec(r.ref_id.slice(base.length));if(m)n=Math.max(n,+m[1]);});
  return base+'-'+(n+1);
}
