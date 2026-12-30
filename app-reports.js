/* ---------------- CSV EXPORT ----------------
   Everyone exports, but only what RLS already lets them read, so a sales
   export contains that salesperson's leads and nothing else. */
function csvCell(v){
  let s=v==null?'':String(v);
  /* Excel executes a cell starting with these, so defuse it */
  if(/^[=+\-@\t\r]/.test(s)) s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function downloadCSV(name,headers,rows){
  if(!rows.length){toast('Nothing to export');return;}
  const csv=[headers,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
  /* the BOM is what stops Excel mangling Khmer text and accented names */
  const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));
  const a=document.createElement('a');
  a.href=url; a.download=`${name}-${localDay(new Date())}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast(`Exported ${rows.length} row${rows.length>1?'s':''}`);
}
const stageName=c=>(STAGES.find(s=>s.stage_code===c)||{}).stage_name||c||'';

/* who sent a Third Party customer, as the Leads table's Referred by column */
const refWho=l=>l.lead_channel==='Third_Party'?(l.agent_name||l.referrer_name||''):'';
/* the Quotations group of the Leads table, for the export (17 Nov 2026):
   how many, the package, the latest price and date, the range, the one in use */
function quotCells(l){
  const qs=l.quots||[]; if(!qs.length)return ['','','','','','',''];
  const A=quotNums(l,qs);
  return [qs.length,qPack(A.main),A.latest,localDay(qs[0].released_date||qs[0].created_at),
    A.min,A.max,A.used??''];
}
function exportLeads(){
  /* an export must not hand back what the screen withholds, so marketing gets
     the same columns their table shows and nothing else - date first, as on
     screen, so the two read the same way round */
  if(ME.role==='marketing'){
    downloadCSV('leads',['Date','Customer','Description','Customer type','Phone','Sale engineer','Channel','Sub-channel','Referred by','Address','Marketing follow-up'],
      filteredLeads().map(l=>[l.lead_date||localDay(l.created_at),l.customer_name,l.lead_description,l.customer_type,l.phone,staffName(l.assigned_to),
        l.lead_channel||l.lead_source,l.lead_sub_channel,refWho(l),l.site_address,l.mkt_follow_up_date]));
    return;
  }
  /* the Lost tab exports what the Lost table shows - which kind of lost, when,
     before or after a quotation, and both remarks - so a filtered list (Type
     Close Lost, Lost Sept 2026) comes out as the same rows (29 Sep 2026) */
  if(LEADSCOPE==='lost'){
    downloadCSV('lost-leads',['Lead date','Ref ID','Customer','Description','Phone','Customer type','Deal type','New / Existing','Channel','Sub-channel','Referred by',
      'Sale engineer','Type','Lost date','Quotation','Remark','Revised remark','Latest remark date','Latest remark'],
      filteredLeads().map(l=>[l.lead_date||localDay(l.created_at),l.ref_id,l.customer_name,l.lead_description,l.phone,l.customer_type,dealWord(l),isExisting(l)?'Existing':'New',
        l.lead_channel,l.lead_sub_channel,refWho(l),staffName(l.assigned_to),lostType(l),localDay(l.stage_entered_at),
        QUOTE_STAGE_TEXT[quoteStage(l,!!l.last_quot)],l.lost_note,l.lost_note_revised,
        remarkDate(l.last_remark),l.last_remark?.note]));
    return;
  }
  /* the sale value only appears for roles the database serves it to, so an
     export can never leak what the screen hides */
  const money=canSeeMoney();
  const rpt=LEADSCOPE==='repeat';
  const rows=filteredLeads().map(l=>[
    l.lead_date||localDay(l.created_at),l.ref_id,...(rpt?[firstDeal(l)?.ref_id||'']:[]),l.customer_name,l.lead_description,l.phone,l.customer_type,l.won_wait?WAIT_LABEL:stageName(l.stage_code),
    l.stage_code===WON?localDay(l.stage_entered_at):'',dealWord(l),isExisting(l)?'Existing':'New',
    l.lead_channel,l.lead_sub_channel,refWho(l),l.event_name,l.event_date,
    l.site_address,l.commune,l.district,l.province||l.city_province,l.site_type,
    l.monthly_bill_usd,staffName(l.assigned_to),
    l.next_follow_up,qualText(l),
    /* Aging, as the table shows it (12 Nov 2026) */
    l.created_at?daysIn(l.created_at):'',l.stage_entered_at?daysIn(l.stage_entered_at):'',
    ...(money?[l.final_sale_usd,...quotCells(l)]:[]),
    l.roof_type,l.system_type,l.phase_type,l.panel_brand,l.panel_watt,l.panel_pcs,l.panel_kwp,
    l.inverter_brand,l.inverter_kw,l.inverter_pcs,l.inverter_kw_total,
    l.battery_brand,l.battery_kwh,l.site_link,
    staffName(l.site_engineer_id),l.installation_team,
    l.delivery_date,l.installation_start,l.installation_end,instVisits(l).length>1?visitsWord(l):'',
    l.inverter_kw_total,l.edc_fee_usd,l.edc_doc_date,l.edc_inspection_date,
    l.edc_portal_date,l.edc_approval_date,l.edc_meter_date,
    l.edc_provincial_date,l.edc_pp_date,
    staffName(l.created_by),localDay(l.created_at),
    remarkDate(l.last_remark),l.last_remark?.note]);
  downloadCSV(LEADSCOPE==='won'?'won-deals':LEADSCOPE==='lost'?'lost-leads':LEADSCOPE==='all'?'all-leads':rpt?'existing-customers':'leads',
    ['Lead date','Ref ID',...(rpt?['First deal']:[]),'Customer','Description','Phone','Customer type','Stage','Close Won date','Deal type','New / Existing',
    'Channel','Sub-channel','Referred by','Event name','Event date',
    'Address','Commune','District','Province','Type of site',
    'Monthly bill (USD)','Sale engineer',
    'Next follow-up','Qualification','Days old','Days in stage',
    ...(money?['Final sale (USD)','Quotations','Package','Latest quotation (USD)','Latest quotation date','Lowest quotation (USD)','Highest quotation (USD)','In use (USD)']:[]),
    'Roof type','System type','Ampere & phase','Panel brand','Panel watt','Panel pcs','Panel kWp',
    'Inverter brand','Inverter kW each','Inverter pcs','Inverter total kW',
    'Battery brand','Battery kWh','Location link',
    'Site engineer','Installation team',
    'Delivery date','Installation start','Installation end','More visits',
    'kWac','EDC price (USD)','EDC doc submission','EDC inspection',
    'EDC portal submission','EDC approval letter','EDC smart meter & grid',
    'EDC provincial inspection','EDC Phnom Penh inspection',
    'Created by','Created','Latest remark date','Latest remark'],rows);
}
function exportQuots(){
  downloadCSV('quotations',['Ref ID','Customer','Type','Address','Commune','District','Province','System type','Ampere & phase',
    'Roof type','Panel brand','Panel watt','Panel pcs','Panel kWp',
    'Inverter brand','Inverter kW each','Inverter pcs','Inverter total kW',
    'Battery brand','Battery kWh','Price (USD)','After discount (USD)','Released','By'],
    filteredQuots().map(q=>[q.leads?.ref_id,q.leads?.customer_name,qTypeName(q),q.leads?.site_address,q.leads?.commune,q.leads?.district,q.leads?.province||q.leads?.city_province,q.system_type,q.ampere_phase,
      q.roof_type,q.panel_brand,q.panel_watt,q.panel_pcs,q.panel_kwp,
      q.inverter_brand,q.inverter_kw,q.inverter_pcs,q.inverter_kw_total,
      q.battery_brand,q.battery_kwh,
      q.price_usd,qNet(q),q.released_date?localDay(q.released_date):'',staffName(q.provided_by)]));
}


/* ---------------- REPORTS ----------------
   Channel colours are the five validated categorical slots - viz-1, viz-2,
   viz-good, viz-3, viz-4 - assigned to a fixed channel and never by rank, so
   filtering the list never repaints the channels that survive. A lead with no
   channel folds into viz-mute rather than earning a sixth hue: "Other" is a
   residual, not a category. Every one clears 3:1 against the card; the worst
   colourblind pair is 14.1, just under the 15 floor, which is the case that is
   legal with a legend and direct labels - and these charts carry both.

   Four dashboards behind a scope switch that shows only what the role is
   entitled to: Sales, Marketing and Operations for the three teams, and
   Management over them. Each was built from a reference the client wrote or
   drew, so they stay four separate screens rather than one long page, and
   their block headings are theirs and are not tidied. */
/* 'all', not 'mtd'. The month-to-date preset was removed on 20 Aug with week
   and month, but the default was left pointing at it - so every report opened
   with NO preset lit, behaving as All time while the buttons said otherwise.
   repRange() falls through to the all-time branch for an unknown value, which
   is why it looked right and read wrong. */
/* THE REPORTS OPEN ON THIS MONTH (25 Sep 2026, the client's wish) and roll to
   the next month on the 1st by themselves; All time is still one press away */
let REPSCOPE='', REPPERIOD='month', REPFILTER={person:'',team:'',channel:''};
/* Which report a role may see, and which one exists yet. The reports land one
   at a time, so a scope whose renderer has not shipped is left out rather than
   offered as a button that opens a blank page. */
const REP_RENDER={mgmt:'renderMgmtReport',sales:'renderSalesReport',ops:'renderOpsReport',mkt:'renderMktReport',agents:'renderAgentReport',compare:'renderCompareReport',year:'renderYearReport'};
function repScopes(){
  const s=[];
  /* the management board leads, and only for the two roles it is drawn for */
  if(['manager','admin'].includes(ME.role)||finMgr()||procMgr())s.push(['mgmt','Management']);
  if(['sales','manager','admin'].includes(ME.role))s.push(['sales','Sales']);
  if(ME.role==='admin'||procMgr())s.push(['ops','Operations']);
  /* the sales manager runs marketing as well as sales, so they get both
     dashboards; operations is a different team and stays out */
  if(['marketing','manager','admin'].includes(ME.role))s.push(['mkt','Marketing']);
  /* Third Party agents (8 Oct 2026) */
  /* Agents moved into Sales > Third Party (26 Oct 2026) */
  /* two whole months of Management side by side (23 Oct 2026) */
  /* Compare moved into Sales, after MoM (client, 28 Oct 2026) */
  /* Yearly moved into Sales, after MoM (client, 4 Dec 2026) */
  return s.filter(([k])=>typeof window[REP_RENDER[k]]==='function');
}
/* Two presets and a pair of dates. A week and a month were guesses at which
   window somebody wants; picking the dates answers it exactly, and the two
   that are worth a single click stay as buttons. */
/* This week and Last month added 7 Oct 2026: the client found typing both
   dates for the commonest windows too slow */
const REP_PERIODS=[['today','Today'],['week','This week'],['month','This month'],['lastmonth','Last month'],['all','All time']];
let REPFROM='', REPTO='';
/* every report reads the same window, so the switch means one thing everywhere */
function repRange(p){
  const now=new Date(), d=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(p==='today')return [localDay(d),localDay(d)];
  if(p==='month')return [localDay(new Date(d.getFullYear(),d.getMonth(),1)),localDay(d)];
  /* the week starts on Monday */
  if(p==='week')return [localDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7))),localDay(d)];
  if(p==='lastmonth')return [localDay(new Date(d.getFullYear(),d.getMonth()-1,1)),localDay(new Date(d.getFullYear(),d.getMonth(),0))];
  if(p==='custom')return [REPFROM||'1970-01-01', REPTO||localDay(d)];
  return ['1970-01-01',localDay(d)];
}
/* Two forms of the same thing. The short one goes on a tile, where a full
   date range would push the label over three lines; the sentence goes once at
   the top, where the exact dates belong. */
function repPeriodWord(){
  if(REPPERIOD==='today')return 'today';
  if(REPPERIOD==='all')return 'ever';
  if(REPPERIOD==='month')return 'this month';
  if(REPPERIOD==='week')return 'this week';
  if(REPPERIOD==='lastmonth')return 'last month';
  return 'in range';
}
function repWindowSentence(){
  if(REPPERIOD==='all')return 'Everything on record.';
  if(REPPERIOD==='today')return 'For today.';
  if(REPPERIOD==='month'){const d=new Date();
    return 'This month, '+fmtDate(localDay(new Date(d.getFullYear(),d.getMonth(),1)))+' to '+fmtDate(localDay(d))+'.';}
  if(REPPERIOD==='week'||REPPERIOD==='lastmonth'){const r=repRange(REPPERIOD);
    return (REPPERIOD==='week'?'This week, ':'Last month, ')+fmtDate(r[0])+' to '+fmtDate(r[1])+'.';}
  if(REPFROM&&REPTO)return 'From '+fmtDate(REPFROM)+' to '+fmtDate(REPTO)+'.';
  if(REPFROM)return 'Since '+fmtDate(REPFROM)+'.';
  if(REPTO)return 'Up to '+fmtDate(REPTO)+'.';
  return 'Pick a date range.';
}
const inRange=(v,r)=>{const d=localDay(v);return !!d&&d>=r[0]&&d<=r[1];};
/* whole days between two dates, null when either end is missing — an average
   must never quietly count a blank as zero */
function daysBetween(a,b){
  if(!a||!b)return null;
  const x=new Date(localDay(a)),y=new Date(localDay(b));
  const n=Math.round((y-x)/86400000);
  return isNaN(n)?null:n;
}
const avgDays=arr=>{const v=arr.filter(n=>n!==null&&n>=0);
  return v.length?{avg:(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1),n:v.length}:{avg:'—',n:0};};

function setRepScope(v){REPSCOPE=v;REPFILTER={person:'',team:'',channel:''};renderReports();}
/* pressing a preset drops the dates, and picking a date drops the preset —
   otherwise the buttons and the boxes would disagree about what is showing */
function setRepPeriod(v){REPPERIOD=v;REPFROM='';REPTO='';renderReports();}
function setRepDates(which,v){
  if(which==='from')REPFROM=v; else REPTO=v;
  REPPERIOD=(REPFROM||REPTO)?'custom':'month';
  renderReports();
}
function setRepFilter(k,v){REPFILTER[k]=v;renderReports();}

async function renderReports(quiet){
  const scopes=repScopes();
  if(!scopes.length){$('main').innerHTML=blank('No report for your team',
    'Reports are built per team and yours does not have one yet.');return;}
  if(!scopes.find(([k])=>k===REPSCOPE))REPSCOPE=scopes[0][0];
  routeWrite();
  /* a new scope, period or date range is a new screen: whatever the last one
     was still loading must not land on top of it */
  NAVGEN++;
  /* the screen being left stays up while the next one is drawn; the loading
     shape only shows if that takes longer than a blink (8 Oct 2026) */
  const gen=NAVGEN, was=$('main').firstElementChild;
  const t=quiet?null:setTimeout(()=>{if(gen===NAVGEN&&$('main').firstElementChild===was)$('main').innerHTML=SKEL;},300);
  try{return await window[REP_RENDER[REPSCOPE]]();}finally{clearTimeout(t);}
}
/* the switch bar every report sits under */
function repBar(title,extra){
  ZOOMS=[];XREG=[];XPEND=[];
  const scopes=repScopes();
  return `<h2 style="margin-bottom:4px">${esc(title)}</h2>
    <div class="sub" style="color:var(--ink-soft);font-size:13px;margin-bottom:14px">${esc(repWindowSentence())}</div>
    <div class="toolbar">
      ${scopes.length>1?`<div class="scope" role="group" aria-label="Which report">${scopes.map(([k,l])=>
        `<button class="${REPSCOPE===k?'on':''}" aria-pressed="${REPSCOPE===k}" onclick="setRepScope('${k}')">${l}</button>`).join('')}</div>`:''}
      <div class="scope" role="group" aria-label="Period">${REP_PERIODS.map(([k,l])=>
        `<button class="${REPPERIOD===k?'on':''}" aria-pressed="${REPPERIOD===k}" onclick="setRepPeriod('${k}')">${l}</button>`).join('')}</div>
      <div class="daterange">
        <input type="date" value="${REPFROM}" onchange="setRepDates('from',this.value)" title="From" aria-label="From">
        <span>to</span>
        <input type="date" value="${REPTO}" onchange="setRepDates('to',this.value)" title="To" aria-label="To">
      </div>
      ${extra||''}
      <button class="btn-line" onclick="repExportXlsx()" style="margin-left:auto">Export Excel</button>
      <button class="btn-line" onclick="repExportPdf()">Export PDF</button>
    </div>`;
}
/* Every dashboard exports the same way: landscape A4, photographed the way the
   quotation's Download PDF is, toolbar left out.

   EACH ROW IS PHOTOGRAPHED ON ITS OWN AND ROWS ARE STACKED WHOLE. The first
   version photographed the page in one piece and cut it at measured positions;
   the picture and the measurements never quite agreed, and every cut landed
   through the top of a row of cards. A row that is its own picture cannot be
   cut. Only a block taller than a whole page (a long table) is sliced. */
function repExportUnits(main){
  const skip=el=>el.matches('.toolbar,.saleview')||!el.offsetHeight;
  const out=[];
  const walk=el=>[...el.children].forEach(c=>{
    if(skip(c))return;
    if(c.matches('.salerep')){walk(c);return;}
    /* a table section's person holder is a heading plus a table: one unit */
    out.push(c);
  });
  walk(main);
  return out;
}
async function repExportPdf(){
  const main=$('main');
  const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');
    s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);});
  try{
    toast('Preparing PDF…');
    if(!window.html2canvas) await load('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    if(!window.jspdf) await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    /* PRINTED ON WHITE PAPER, NOT THE SCREEN'S. Each row used to carry the app's
       warm background into the picture, so a page read as beige strips pasted
       on white. .exporting whitens the page, outlines the cards so they still
       read as cards, and drops the on-screen title - the PDF prints its own
       heading and page numbers instead. */
    const bg='#ffffff';
    const title=$('main').querySelector('h2')?.textContent||'Report';
    const when=repWindowSentence();
    main.classList.add('exporting');
    /* a chart pushed to the foot of its card by an automatic top margin was
       drawn by html2canvas that margin lower again, so it lost its bottom
       strip - the salesperson names
       (Kevin, 29 Sep 2026). For the capture the gap moves onto whatever sits
       above the chart, and is put back afterwards. */
    const pinned=[];
    main.querySelectorAll('svg').forEach(s=>{
      const mt=parseFloat(getComputedStyle(s).marginTop)||0, p=s.previousElementSibling;
      if(!mt||!p)return;
      pinned.push([s,s.getAttribute('style')],[p,p.getAttribute('style')]);
      p.style.setProperty('margin-bottom',(parseFloat(getComputedStyle(p).marginBottom)+mt)+'px','important');
      s.style.setProperty('margin-top','0','important');});
    const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'landscape'});
    const PW=297,PH=210,M=10,TOP=17,BOT=12,w=PW-2*M,room=PH-TOP-BOT,GAP=4;
    const shots=[];
    try{
      const units=repExportUnits(main);
      /* scaled to the widest block, not to the screen with its padding, so the
         content spans the page and sits centred rather than hugging the left */
      const mmPerPx=w/Math.max(1,...units.map(el=>el.getBoundingClientRect().width));
      for(const el of units){
        const c=await window.html2canvas(el,{scale:2,backgroundColor:bg,useCORS:true,logging:false});
        const r=el.getBoundingClientRect();
        /* where each table row ends, so a block taller than a page is cut
           between rows rather than through one (8 Oct 2026, the Operations
           project list printed rows split across pages) */
        const k=c.height/Math.max(1,r.height);
        const cuts=[...el.querySelectorAll('tr')].map(tr=>Math.round((tr.getBoundingClientRect().bottom-r.top)*k));
        /* a heading stays on the page with whatever follows it */
        shots.push({c,cuts,wmm:r.width*mmPerPx,hmm:r.height*mmPerPx,
          glue:el.matches('h3,.mg-head,.mg-band,.person,.sechead,p')});
      }
    }finally{main.classList.remove('exporting');
      pinned.reverse().forEach(([s,was])=>was==null?s.removeAttribute('style'):s.setAttribute('style',was));}
    let y=TOP,started=false;
    const place=(img,x,wmm,hmm)=>{pdf.addImage(img,'JPEG',x,y,wmm,hmm);y+=hmm+GAP;started=true;};
    const newPage=()=>{pdf.addPage();y=TOP;};
    for(let i=0;i<shots.length;i++){
      const s=shots[i];
      /* the height this unit needs on the page, with any heading glued to what follows */
      let need=s.hmm;
      for(let j=i;shots[j]&&shots[j].glue&&shots[j+1];j++)need+=GAP+shots[j+1].hmm;
      if(started&&y+Math.min(need,room)>PH-BOT)newPage();
      /* a block that rendered at nothing (off screen) has nothing to print */
      if(!s.c.width||!s.c.height)continue;
      if(s.hmm<=room){place(s.c.toDataURL('image/jpeg',0.92),M+(w-s.wmm)/2,s.wmm,s.hmm);continue;}
      /* taller than a page: slice it, one page at a time */
      const pxPerMm=s.c.height/s.hmm;
      let sy=0;
      while(sy<s.c.height-2){
        if(PH-BOT-y<10){newPage();}
        const avail=(PH-BOT-y);let hpx=Math.min(s.c.height-sy,Math.floor(avail*pxPerMm));
        if(sy+hpx<s.c.height-2){const cut=s.cuts.filter(v=>v>sy+40&&v<=sy+hpx).pop();if(cut)hpx=cut-sy;}
        const part=document.createElement('canvas');part.width=s.c.width;part.height=hpx;
        part.getContext('2d').drawImage(s.c,0,sy,s.c.width,hpx,0,0,s.c.width,hpx);
        place(part.toDataURL('image/jpeg',0.92),M,s.wmm,hpx/pxPerMm);
        sy+=hpx;
        if(sy<s.c.height-2)newPage();
      }
    }
    /* a running head and a page count on every page, drawn by the PDF itself */
    const n=pdf.getNumberOfPages(), printed=fmtDate(localDay(new Date()));
    for(let i=1;i<=n;i++){
      pdf.setPage(i);
      pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.setTextColor(26,23,20);
      pdf.text('Solarworks CRM  ·  '+title,M,10.5);
      pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(107,104,98);
      pdf.text(when+'  ·  printed '+printed,PW-M,10.5,{align:'right'});
      pdf.setDrawColor(174,83,45);pdf.setLineWidth(0.5);pdf.line(M,13,PW-M,13);
      pdf.setFontSize(8);pdf.text('Page '+i+' of '+n,PW/2,PH-5,{align:'center'});
    }
    const scope=(repScopes().find(([k])=>k===REPSCOPE)||[,'Report'])[1];
    pdf.save(`${scope} dashboard ${localDay(new Date())}.pdf`);
  }catch(e){console.error(e);toast('Export failed');}
}
/* a labelled block of figures, the shape every section of the client's
   document takes */
function repPanel(title,body,wide){
  if(XPEND.length)XREG.push({title,tables:XPEND.splice(0)});
  return `<div class="panel${wide?' wide':''}"><h4>${esc(title)}</h4>${body}</div>`;
}
function repFigs(pairs){
  return `<div class="figs">`+pairs.map(([label,value,note])=>
    `<div class="fig"><div class="fv">${value}</div><div class="fl">${esc(label)}</div>`+
    (note?`<div class="fn">${esc(note)}</div>`:'')+`</div>`).join('')+`</div>`;
}

/* Targets for a month, read once and shared by whichever report needs them.
   Company-wide rows carry a null profile_id; per-person rows carry theirs. */
/* A TARGET CARRIES FORWARD until somebody sets a new one (25 Sep 2026, the
   client's rule): October with nothing typed uses September's. So every row up
   to the month is read, oldest first, and a later month overwrites an earlier
   one metric by metric. The Targets screen opens pre-filled the same way. */
async function loadTargets(monthISO){
  const {data,error}=await rowsOf(()=>sb.from('targets').select('*').lte('month',monthISO).order('month').order('id'));
  if(error){console.error(error);return {company:{},person:{}};}
  const company={},person={};
  (data||[]).forEach(t=>{
    if(t.profile_id){(person[t.profile_id]=person[t.profile_id]||{})[t.metric]=Number(t.value);}
    else company[t.metric]=Number(t.value);
  });
  return {company,person};
}
const monthStart=d=>{const x=d?new Date(d):new Date();return localDay(new Date(x.getFullYear(),x.getMonth(),1));};

/* How far a lead actually got. The current stage cannot tell you: a lost lead
   sitting on closed_lost may have had a quotation out. The stage_change log
   does know, so "ever reached" is read from there and the current stage is
   folded in for leads that have not moved since. */
async function loadStageHistory(ids){
  const reached={};
  ids.forEach(id=>reached[id]=new Set());
  /* through byLeadIds like every other lookup: this loop went 200 ids at a
     time one after another, fifteen trips, and was most of the seven seconds
     the Marketing report took after the import */
  const data=await repByIds(()=>sb.from('lead_activities')
    .select('lead_id,to_stage,created_at').eq('activity_type','stage_change').order('id'),ids);
  data.forEach(a=>{if(a.to_stage&&reached[a.lead_id])reached[a.lead_id].add(a.to_stage);});
  return reached;
}
/* stage order, so "reached quotation sent or beyond" is one comparison.
   Close Lost sorts last in the list and so outranks Close Won, but it is an
   outcome rather than a rung: a lead marked lost from Info Gathering has
   reached nothing. It is excluded from both the current stage and the history,
   or every lost lead counts as quoted and won. */
const stageRank=code=>{const i=STAGES.findIndex(s=>s.stage_code===code);return i<0?-1:i;};
function everReached(reached,l,code){
  if(stageRank(l.stage_code)>=stageRank(code)&&l.stage_code!==LOST)return true;
  const set=reached[l.id];
  if(!set)return false;
  for(const c of set)if(c!==LOST&&stageRank(c)>=stageRank(code))return true;
  return false;
}

const CH_ORDER=['Digital_Marketing','Third_Party','Direct_Sales','Offline_Marketing','Other'];
/* the validated categorical set, not six hexes of their own - two of the old
   ones sat under the 3:1 floor a mark needs against the card. "Other" is the
   residual bucket and takes the recessive tone on purpose. */
const CH_COLOR={Digital_Marketing:'var(--viz-1)',Third_Party:'var(--viz-2)',Direct_Sales:'var(--viz-good)',
                Offline_Marketing:'var(--viz-3)',Existing_Customer:'var(--viz-4)',Other:'var(--viz-mute)'};
const chOf=l=>CH_ORDER.includes(l.lead_channel)?l.lead_channel:'Other';

/* An axis divided by four lands on whatever quarter of the maximum happens to
   be - $10,000 gives a step of 1,750 and gridlines at 0, 2k, 4k, 5k, 7k, which
   reads as an arithmetic mistake rather than a scale. This rounds the step up
   to a 1, 2, 2.5 or 5 of its own magnitude. Counts of ten or fewer keep the
   old whole-number step, because a scale of 2.5 leads is nonsense. */
function axisStep(max){
  if(max<=10)return Math.max(1,Math.ceil(max/4));
  const raw=max/4, mag=Math.pow(10,Math.floor(Math.log10(raw))), n=raw/mag;
  return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*mag;
}
/* Stacked column chart, hand-rolled SVG: no chart library, no build step. */
/* ---- report graphics ----------------------------------------------------
   Four forms for four questions. Drawing every one of them as the same bar is
   how a report stops being read, so: a funnel for what survives each step, a
   split for one ratio, a ranking for who holds what, a duration for how long
   something takes. Each keeps its figure written on it — no legends, and no
   number that exists only inside a picture. */

/* how many survive each step. Every bar is a share of the first, so the
   drop-off is the gap rather than something to work out. */
function gFunnel(steps,opts){
  const o=opts||{};
  const base=Math.max(1,steps[0]?steps[0][1]:1);
  /* base is floored at 1 so the arithmetic is safe, which meant an empty
     funnel printed "0%" against every rung - including its own top, which is
     100% by definition. With nothing in it there is no share to state. */
  const empty=!(steps[0]&&Number(steps[0][1])>0);
  return `<div class="gfunnel">`+steps.map(([k,v,color])=>{
    const pc=Math.round((v/base)*100);
    return `<div class="row"><span class="k">${esc(k)}</span>
      <span class="track"><span class="fill" style="width:${Math.max(v?4:0,pc)}%;background:${color||'var(--viz-1)'}">${v?`<b>${esc(o.fmt?o.fmt(v):v)}</b>`:''}</span></span>
      <span class="pc">${empty?'—':pc+'%'}</span></div>`;
  }).join('')+`</div>`+(o.cap?`<div class="cap" style="margin-top:12px">${esc(o.cap)}</div>`:'');
}
/* two numbers whose proportion is the whole story */
function gSplit(parts,left,right){
  const total=parts.reduce((a,p)=>a+Number(p[1]||0),0)||1;
  /* a part carries an optional short word, so the text fits inside a narrow
     part instead of being cut off; a very narrow one shows only its share */
  return `<div class="gsplit">`+parts.map(([label,v,color,short])=>{
    const w=(Number(v||0)/total)*100;
    if(w<=0)return '';
    const txt=w>=22?`${short||label} ${Math.round(w)}%`:w>=9?`${Math.round(w)}%`:'';
    return `<span style="width:${w}%;background:${color}" title="${esc(label)}: ${esc(v)}">${esc(txt)}</span>`;
  }).join('')+`</div>`+(left||right?`
  <div class="gsplit-l"><span>${esc(left||'')}</span><span>${esc(right||'')}</span></div>`:'');
}
/* Share of a whole as a pie. Asked for by Kevin on 27 Sep 2026 for the
   installation teams; the ledger under it carries the exact figures, so the
   slices only have to show the proportion. Slices are drawn as SVG paths with
   a thin card-coloured gap between them. */
function gPie(parts,caption){
  xpend('Figures',['Item','Value'],(parts||[]).map(r=>[r[0],r[1]]));
  const P=parts.filter(p=>Number(p[1])>0);
  const total=P.reduce((a,p)=>a+Number(p[1]),0);
  if(!total)return '';
  const R=80,C=90;let a0=-Math.PI/2;
  const pt=a=>`${(C+R*Math.cos(a)).toFixed(2)} ${(C+R*Math.sin(a)).toFixed(2)}`;
  const slices=P.length===1
    ?`<circle cx="${C}" cy="${C}" r="${R}" fill="${P[0][2]}"><title>${esc(P[0][0])}: ${P[0][1]}</title></circle>`
    :P.map(([label,v,color])=>{
      const a1=a0+Number(v)/total*Math.PI*2;
      const d=`M${C} ${C} L${pt(a0)} A${R} ${R} 0 ${a1-a0>Math.PI?1:0} 1 ${pt(a1)}Z`;
      a0=a1;
      return `<path d="${d}" fill="${color}" stroke="var(--card)" stroke-width="2"><title>${esc(label)}: ${v}</title></path>`;
    }).join('');
  return `<div class="gpie"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(caption||'')}">${slices}</svg>
    ${caption?`<div class="cap">${esc(caption)}</div>`:''}</div>`;
}
/* who holds what, longest first.
   A pipeline is the exception on both counts: its rungs have a fixed order and
   an empty one is a fact about the pipeline, not a row to leave out. `order`
   keeps the list as given and `keepZero` keeps the empty rungs on it. */
function gRank(items,opts){
  xpend('Figures',['Item','Value'],(items||[]).map(r=>[r[0],r[1]]));
  const o=opts||{};
  let rows=[...items];
  if(!o.keepZero)rows=rows.filter(r=>Number(r[1]||0)>0);
  if(!o.order)rows=rows.sort((a,b)=>b[1]-a[1]);
  rows=rows.slice(0,o.limit||8);
  if(!rows.length)return blank('Nothing to rank yet',o.emptyWhy||'This fills in as deals are recorded.');
  const max=Math.max(1,...rows.map(r=>Number(r[1])));
  return `<div class="grank${o.wrap?' wrap':''}">`+rows.map(([k,v])=>
    `<div class="row"><span class="k" title="${esc(k)}">${esc(k)}</span>
      <span class="track"><span class="fill" style="width:${Math.round((v/max)*100)}%;background:${o.color||'var(--viz-1)'}"></span></span>
      <span class="v">${esc(o.fmt?o.fmt(v):v)}</span></div>`).join('')+`</div>`;
}
/* how long each step takes. Laid on one timeline against the longest, so a
   slow step is long rather than merely a bigger number. */
function gDuration(rows,opts){
  const o=opts||{};
  const miss=v=>v==null||v==='—'||v==='';
  const known=rows.filter(r=>!miss(r[1]));
  if(!known.length)return blank('No turnaround yet',o.emptyWhy||'This needs dates at both ends of a step.');
  const max=Math.max(...known.map(r=>Number(r[1])))||1;
  return `<div class="gdur">`+rows.map(([k,v,n])=>
    `<div class="row"><span class="k">${esc(k)}</span>
      <span class="track">${miss(v)?'':`<span class="seg" style="left:0;width:${Math.max(3,Math.round((v/max)*100))}%"></span>`}</span>
      <span class="v">${miss(v)?'<span>no data yet</span>':`<b>${esc(v)}</b> days${n?` <span>· ${esc(n)}</span>`:''}`}</span></div>`).join('')+`</div>`;
}
/* One cell of a detail table: the figure, and a hairline bar under it sized
   against the largest value in that column. Scannable down the column without
   reading, and the number is still there for whoever wants it. */
function numCell(v,max,opts){
  const o=opts||{};
  const n=Number(v||0);
  const text=o.fmt?o.fmt(v):(v==null?'—':v);
  if(!n)return `<td class="numcell zero">${esc(o.zero!==undefined?o.zero:text)}</td>`;
  const w=max>0?Math.max(2,Math.round((n/max)*100)):0;
  return `<td class="numcell${o.good?' good':''}"><b>${esc(text)}</b>
    <span class="cb"><i style="width:${w}%"></i></span></td>`;
}
/* the largest value in a column, so every bar in it shares one scale */
const colMax=(rows,pick)=>Math.max(0,...rows.map(r=>Number(pick(r)||0)));
/* A headline figure with the movement and a sentence, the one thing worth
   taking from the dashboards Kevin keeps sending. The chip is only passed in
   where this month against last is genuinely derivable from dates on the rows.
   A snapshot — how many leads are open right now — has no history and gets no
   chip, because inventing one is how a report starts lying. */
function kpi(o){
  XREG.push({box:true,title:o.label,value:o.value,rows:o.x||null});
  const d=o.delta;
  const chip=d==null?'' :
    `<span class="chip ${d>0?'up':d<0?'down':''}" title="this month against ${esc(o.deltaOf||'last month')} — the figure above follows the window, this does not">${d>0?'+':''}${d}% <span style="font-weight:500;opacity:.75">vs ${esc(o.deltaOf||'last')}</span></span>`;
  return `<div class="kpi${o.lead?' lead':''}${o.alert?' alert':''}${o.click?' kpiclick':''}"${o.click?` onclick="${o.click}"`:''}>
    <div class="top"><span class="l">${esc(o.label)}</span>${chip}</div>
    <div class="n">${esc(o.value)}</div>
    ${o.note?`<div class="note">${esc(o.note)}</div>`:''}
    ${o.sub?`<div class="sub">${esc(o.sub)}</div>`:''}
  </div>`;
}
/* this calendar month against the one before it, from dates already on the
   rows. Returns null when last month has nothing to compare against, because
   a jump from zero is a percentage nobody can read. */
function momPct(thisMonth,lastMonth){
  if(!lastMonth)return null;
  return Math.round(((thisMonth-lastMonth)/lastMonth)*100);
}
/* Distribution. One dot per deal on a value scale, with the median marked.
   Twelve won deals would make a histogram of three lumpy bins; the dots show
   the real spread and the outlier, which is the part worth seeing. */
function gDots(values,opts){
  const o=opts||{};
  const v=values.filter(x=>Number(x)>0).map(Number).sort((a,b)=>a-b);
  if(!v.length)return blank('Nothing to spread yet',o.emptyWhy||'This fills in as deals are won.');
  const min=v[0], max=v[v.length-1], span=(max-min)||1;
  const mid=v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2;
  const fmt=o.fmt||(x=>x);
  const at=x=>((x-min)/span)*100;
  return `<div class="gdots">
    <div class="strip">
      <div class="axis"></div>
      <div class="med" style="left:${at(mid)}%" title="median ${esc(fmt(mid))}"></div>
      ${v.map(x=>`<span class="dot${x>=mid*2?' big':''}" style="left:${at(x)}%;top:22px" title="${esc(fmt(x))}"></span>`).join('')}
    </div>
    <div class="ends"><span>${esc(fmt(min))}</span><span>median ${esc(fmt(mid))}</span><span>${esc(fmt(max))}</span></div>
  </div>`;
}
/* Deviation. Distance above or below target from a centre line, so over and
   under are opposite directions rather than two numbers to compare. */
function gDeviation(rows,opts){
  const o=opts||{};
  const known=rows.filter(r=>r[2]);
  if(!known.length)return blank('No targets set',o.emptyWhy||'Set targets under the Targets screen.');
  const pcts=known.map(([k,v,t])=>[k,Math.round((Number(v)/Number(t))*100)-100]);
  const reach=Math.max(60,...pcts.map(p=>Math.abs(p[1])));
  return `<div class="gdev">`+pcts.map(([k,d])=>{
    const half=Math.min(50,Math.abs(d)/reach*50);
    return `<div class="row"><span class="k" title="${esc(k)}">${esc(k)}</span>
      <span class="track"><span class="zero" style="left:50%"></span>
        <span class="fill" style="${d>=0?`left:50%;width:${half}%;background:var(--ok)`:`right:50%;width:${half}%;background:var(--bad)`}"></span>
      </span>
      <span class="v ${d>=0?'up':'down'}">${d>=0?'+':''}${d}%</span></div>`;
  }).join('')+`</div>`;
}
/* actual against a target. The notch is the target, so falling short is a gap
   rather than a subtraction the reader has to do. Over-target simply runs past
   the notch, which is the honest picture and something a gauge cannot draw. */
function gBullet(label,value,target,opts){
  const o=opts||{};
  const v=Number(value||0), t=Number(target||0);
  const fmt=o.fmt||(x=>x);
  if(!t) return `<div class="gbullet">
      <div class="top"><span class="k">${esc(label)}</span><span class="v">${esc(fmt(v))}</span></div>
      <div class="track"><span class="fill" style="width:100%;background:${o.color||'var(--viz-1)'};opacity:.25"></span></div>
      <div class="foot"><span>${esc(o.emptyWhy||'no target set')}</span><span></span></div>
    </div>`;
  const scale=Math.max(v,t)*1.08;
  const pc=Math.round(v/t*100);
  return `<div class="gbullet">
    <div class="top"><span class="k">${esc(label)}</span><span class="v">${esc(fmt(v))}</span></div>
    <div class="track">
      <span class="fill" style="width:${Math.min(100,(v/scale)*100)}%;background:${pc>=100?'var(--ok)':(o.color||'var(--viz-1)')}"></span>
      <span class="mark" style="left:${(t/scale)*100}%"></span>
    </div>
    <div class="foot"><span>${pc}% of target</span><span>target ${esc(fmt(t))}</span></div>
  </div>`;
}
/* Actual against target for several steps at once, two bars to a row. gBullet
   says the same thing for ONE measure; this is the form for a list of them,
   and it is what the operations sheet draws. Both bars share one scale, so a
   step that is twice another's is twice as long on the page. */
function gPair(rows,opts){
  xpend('Figures',['Step','Actual','Target','n'],(rows||[]).map(r=>[r[0],r[1],r[2]==null?'':r[2],r[3]==null?'':r[3]]));
  const o=opts||{};
  const has=rows.filter(r=>r[1]!=null&&r[1]!=='\u2014');
  if(!has.length)return blank('No turnaround yet',o.emptyWhy||'This needs a date at both ends of a step.');
  const max=Math.max(1,...rows.map(r=>Math.max(Number(r[1])||0,Number(r[2])||0)));
  const w=v=>Math.max(2,Math.round((Number(v)||0)/max*100));
  /* An average never counts a blank as zero, and every average in this app
     prints how many rows it used - a 5.0 day turnaround off one project is
     not the same claim as one off forty. Row shape is [label, actual, target,
     sampleCount]; the count is optional. */
  return `<div class="gpair">`+rows.map(([k,v,t,n])=>{
    const miss=v==null||v==='\u2014';
    const over=!miss&&t&&Number(v)>Number(t);
    return `<div class="row">
      <span class="k">${esc(k)}</span>
      <span class="bars">
        <span class="b act${over?' over':''}" style="width:${miss?0:w(v)}%"></span>
        <span class="b tgt" style="width:${t?w(t):0}%"></span>
      </span>
      <span class="v">${miss?'<i>no data</i>':`<b>${esc(v)}d</b>`}${t?` <span>/ ${esc(t)}d</span>`:''}${!miss&&n?`<span class="n">${esc(n)}</span>`:''}</span>
    </div>`;}).join('')+`</div>
    <div class="legend" style="margin:10px 0 0">
      <span><i style="background:var(--viz-1)"></i>Actual</span>
      <span><i style="background:var(--viz-mute)"></i>Target</span></div>`;
}
/* the one figure a report leads with, and the sentence under it */
function leadFig(label,value,note,warn){
  return `<div class="lead-fig${warn?' warn':''}">
    <div class="fl">${esc(label)}</div>
    <div class="fv">${esc(value)}</div>
    ${note?`<div class="fn">${esc(note)}</div>`:''}
  </div>`;
}
/* everything that is not the headline, aligned so it reads down a column */
function ledger(rows){
  /* [label, value, note, colour]. The colour draws a swatch before the label,
     so a ledger under a stacked bar says which band is which - the bar itself
     can only label the segments wide enough to hold a word. */
  return `<div class="ledger">`+rows.map(([k,v,n,c])=>
    `<div class="row"><span class="k">${c?`<i class="sw" style="background:${esc(c)}"></i>`:''}${esc(k)}</span>`
    +`<span class="v">${v}</span>${n?`<span class="n">${esc(n)}</span>`:''}</div>`).join('')+`</div>`;
}
/* One series over time. Research and this data agree on the same answer: with
   a few dozen rows, columns against a zero baseline with the figure written on
   each one beat a donut, a gauge or a trend line — none of which can be read
   accurately at this size, and two of which we have no history to draw. The
   figure is labelled on the column rather than in a legend, and the same
   numbers are repeated as a table underneath so nothing is only in a picture. */
/* ---- ZOOM (2 Oct 2026) ----
   Every chart drawn by colChart, groupChart or lineChart can be clicked open
   in a large window, where ticks choose which bars and which series to show
   and the scale follows - so a 4 beside a 531 becomes readable by hiding the
   531. The registry is cleared each time a report draws (repBar). */
let ZOOMS=[], ZOOM=null;
function zoomAttr(kind,labels,data,o){
  if(o._z)return '';
  /* o.zoom: open a fuller drawing than the card shows - the stage totals open
     as the same bars split by when the lead came in */
  const id=ZOOMS.push(o.zoom?{...o.zoom,o:{...o.zoom.o,title:o.title,cap:o.zoom.o.cap||o.cap}}:{kind,labels,data,o})-1;
  return ` data-zoom="${id}" onclick="zoomChart(${id})" title="Click to enlarge"`;
}
function zoomChart(id){
  const z=ZOOMS[id];if(!z)return;
  ZOOM={z,showL:new Set(z.labels.map((_,i)=>i)),showS:new Set((z.kind==='col'?[]:z.data).map((_,i)=>i)),split:true};
  let el=$('zoombox');
  if(!el){el=document.createElement('div');el.id='zoombox';el.className='zoombox';
    el.onclick=e=>{if(e.target===el)zoomClose();};document.body.appendChild(el);}
  el.style.display='flex';zoomDraw();
}
/* o.sheets: a function giving {sheet name: [row objects]} - the leads behind
   each bar, one sheet per bar, so whoever reads the chart can see who is in
   it (Kevin, 2 Oct 2026). SheetJS is loaded only when somebody exports. */
async function zoomExport(){
  if(!ZOOM||!ZOOM.z.o.sheets)return;
  if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);})
    .catch(()=>toast('Could not load the Excel writer'));
  if(!window.XLSX)return;
  const wb=XLSX.utils.book_new();
  Object.entries(ZOOM.z.o.sheets()).forEach(([name,rows])=>{
    const ws=rows.length?XLSX.utils.json_to_sheet(rows):XLSX.utils.aoa_to_sheet([['No leads']]);
    XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31));});
  XLSX.writeFile(wb,(ZOOM.z.o.title||'Chart')+' - '+repPeriodWord()+'.xlsx');
}
function zoomClose(){const el=$('zoombox');if(el)el.style.display='none';ZOOM=null;}
function zoomToggle(kind,i){if(!ZOOM)return;
  if(kind==='split')ZOOM.split=!ZOOM.split;
  else{const s=kind==='l'?ZOOM.showL:ZOOM.showS;
    if(s.has(i)){if(s.size>1)s.delete(i);}else s.add(i);}
  zoomDraw();}
function zoomDraw(){
  const {z,showL,showS,split}=ZOOM, o=z.o;
  const keep=[...showL].sort((a,b)=>a-b);
  const pick=arr=>Array.isArray(arr)?keep.map(i=>arr[i]):arr;
  const opts={...o,compact:false,_z:true,title:'',cap:'',table:false};
  let chart='', ticksS='';
  if(z.kind==='col'){
    chart=colChart(keep.map(i=>z.labels[i]),keep.map(i=>z.data[i]),{...opts,colors:pick(o.colors)});
  }else{
    let ser=z.data.map((s,si)=>({...s,si})).filter(s=>showS.has(s.si));
    ticksS=z.data.length>1?z.data.map((s,si)=>`<label><input type="checkbox" ${showS.has(si)?'checked':''} onchange="zoomToggle('s',${si})"> ${esc(s.name)}</label>`).join(''):'';
    if(z.kind==='group'){
      ser=ser.map(s=>({...s,color:pick(s.color),values:keep.map(i=>s.values[i])}));
      /* split off: one bar per label, the parts added together */
      if(o.stacked&&!split&&ser.length>1)ser=[{name:'Total',color:ser[ser.length-1].color,
        values:keep.map((_,k)=>ser.reduce((a,s)=>a+Number(s.values[k]||0),0))}];
      chart=groupChart(keep.map(i=>z.labels[i]),ser,opts);
    }else{
      chart=lineChart(keep.map(i=>z.labels[i]),ser.map(s=>({...s,values:keep.map(i=>s.values[i])})),opts);
    }
  }
  /* a line runs along time, so its points are not ticked off one by one */
  const ticksL=z.kind==='line'||o.noTicks?'':z.labels.map((l,i)=>`<label><input type="checkbox" ${showL.has(i)?'checked':''} onchange="zoomToggle('l',${i})"> ${esc(l)}</label>`).join('');
  $('zoombox').innerHTML=`<div class="zoompanel" role="dialog" aria-label="${esc(o.title||'Chart')}">
    <div class="zoomhead"><h3>${esc(o.title||'')}</h3><span>${o.sheets?`<button class="btn-line" onclick="zoomExport()">Export Excel</button> `:''}<button class="btn-line" onclick="zoomClose()">Close</button></span></div>
    ${o.cap?`<div class="cap">${esc(o.cap)}</div>`:''}
    ${ticksL?`<div class="zoomticks">${ticksL}</div>`:''}
    ${ticksS?`<div class="zoomticks">${ticksS}</div>`:''}
    ${z.kind==='group'&&o.stacked&&z.data.length>1?`<div class="zoomticks"><label><input type="checkbox" ${split?'checked':''} onchange="zoomToggle('split')"> Split by part</label></div>`:''}
    ${chart}</div>`;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ZOOM)zoomClose();});

function colChart(labels,values,opts){
  const o=opts||{};
  const fmt=o.fmt||(v=>String(v));
  /* compact is for a chart sharing a row with another. The viewBox scales to
     the width it lands in, so a full-width 760 drawing squeezed into half a
     row takes its 10px labels down to five with it. The compact grid is drawn
     at the width it will actually occupy, so the type comes out the size it
     says. */
  const C=!!o.compact;
  const W=C?372:760, PL=C?30:52, PR=C?8:12, PT=C?14:18,
        PH=C?118:200, AX=C?26:34, H=PT+PH+AX;
  const plotW=W-PL-PR;
  const max=Math.max(1,...values);
  const step=axisStep(max);
  const top=step*4;
  const y=v=>PT+PH-(v/top)*PH;
  const band=plotW/Math.max(1,labels.length);
  const bw=Math.min(C?42:52,band*0.56);
  const R=4;
  const topPath=(x,yy,w,h,r)=>`M${x},${yy+h}V${yy+r}a${r},${r} 0 0 1 ${r},-${r}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}V${yy+h}Z`;
  let grid='',bars='',xlab='';
  for(let i=0;i<=4;i++){
    const v=step*i, yy=y(v);
    grid+=`<text class="tick" x="${PL-(C?5:8)}" y="${yy+3}" text-anchor="end">${esc(o.axisFmt?o.axisFmt(v):v)}</text>`;
  }
  labels.forEach((lab,i)=>{
    const v=values[i]||0;
    const cx=PL+band*i+band/2, x=cx-bw/2;
    const yy=y(v), h=PT+PH-yy;
    /* a colour per column where the columns mean different things - the four
       stages of the funnel - and one colour for the rest */
    const fill=(o.colors&&o.colors[i])||o.color||'var(--viz-1)';
    if(v>0) bars+=(h>R*2?`<path d="${topPath(x,yy,bw,h,R)}" fill="${fill}">`
                        :`<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(1,h)}" fill="${fill}">`)
        + `<title>${esc(lab)}: ${esc(fmt(v))}</title>`
        + (h>R*2?'</path>':'</rect>');
    if(v>0) bars+=`<text class="seglabel" x="${cx}" y="${yy-6}" text-anchor="middle" style="fill:var(--ink-2)">${esc(fmt(v))}</text>`;
  });
  const ax=axisLabels(labels,band,i=>PL+band*i+band/2,PT+PH+(C?15:18));
  xlab=ax.svg;
  return `
  <div class="chartcard"${zoomAttr('col',labels,values,o)}>
    <h3>${esc(o.title||'')}</h3>
    ${o.cap?`<div class="cap">${esc(o.cap)}</div>`:''}
    <svg class="chartsvg" viewBox="0 0 ${W} ${H+ax.extra}" role="img" aria-label="${esc(o.title||'chart')}"${ax.extra?' style="overflow:visible"':''}>
      ${grid}${bars}${xlab}
      <line x1="${PL}" y1="${PT+PH}" x2="${W-PR}" y2="${PT+PH}" stroke="var(--line)" stroke-width="1"/>
    </svg>
  </div>`
  /* The table repeats the chart so nothing lives only in a picture. Two
     columns that are already labelled with their own figures do not need
     saying a third time, so a caller can turn it off. */
  +(o.table===false?'':`
  <div class="tablewrap" style="margin-bottom:18px"><table style="min-width:420px"><thead><tr>
    <th>${esc(o.xhead||'Month')}</th><th>${esc(o.yhead||'Value')}</th>
  </tr></thead><tbody>${labels.map((lab,i)=>`<tr><td>${esc(lab)}</td><td>${esc(fmt(values[i]||0))}</td></tr>`).join('')}</tbody></table></div>`);
}
/* Two or three series across the same categories, drawn as columns side by
   side inside each category rather than stacked. Stacking answers "what does
   this person's book add up to"; grouping answers "how do these two compare,
   for each person", which is the question Residential against C&I asks. Reuses
   colChart's geometry, including compact. */
function groupChart(labels,series,opts){
  const o=opts||{};
  const C=!!o.compact;
  const W=C?372:760, PL=C?30:52, PR=C?8:12, PT=C?14:18,
        PH=C?118:200, AX=C?26:34, H=PT+PH+AX;
  const plotW=W-PL-PR;
  const ST=!!o.stacked;
  /* stacked asks how tall the whole column is; grouped asks how tall any one
     bar is, so the two scales come off different numbers */
  const all=ST
    ?labels.map((_,i)=>series.reduce((a,sr)=>a+Number(sr.values[i]||0),0))
    :series.reduce((a,s)=>a.concat(s.values),[]);
  const max=Math.max(1,...all.map(Number));
  const step=axisStep(max);
  const top=step*4;
  const y=v=>PT+PH-(v/top)*PH;
  const band=plotW/Math.max(1,labels.length);
  const n=Math.max(1,series.length);
  const inner=2, GAP=2;
  const bw=Math.min(C?22:34,(band*0.66-inner*(n-1))/n);
  const bwS=Math.min(C?40:52,band*0.56);
  const R=3;
  const topPath=(x,yy,w,h,r)=>`M${x},${yy+h}V${yy+r}a${r},${r} 0 0 1 ${r},-${r}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}V${yy+h}Z`;
  let grid='',bars='',xlab='';
  for(let i=0;i<=4;i++){
    const v=step*i, yy=y(v);
    grid+=`<text class="tick" x="${PL-(C?5:8)}" y="${yy+3}" text-anchor="end">${v}</text>`;
  }
  labels.forEach((lab,li)=>{
    const groupW=ST?bwS:bw*n+inner*(n-1);
    const left=PL+band*li+(band-groupW)/2;
    let acc=0, sideY=Infinity;
    /* stacked labels, decided per column (2 Oct 2026): a column with one part
       says its number once, above it; a column whose parts are all tall
       enough labels each inside; otherwise the parts are written small above
       the total ("29 + 3") instead of colliding beside a thin bar */
    const partsV=ST?series.map(s=>Number(s.values[li]||0)):[];
    const nz=partsV.filter(v=>v>0);
    const inside=ST&&nz.length>1&&nz.every(v=>y(0)-y(v)>=16);
    const above=ST&&nz.length>1&&!inside;
    series.forEach((sr,si)=>{
      /* a grouped column can be split in two inside itself (parts), bottom
         part first, total on top - the orange "active" bar on Management
         (29 Sep 2026) */
      if(!ST&&sr.parts){
        const x=left+si*(bw+inner); let a=0;
        sr.parts.forEach((pt,pi)=>{
          const v=Number(pt.values[li]||0); if(!v){return;}
          const yy=y(a+v); let h=y(a)-y(a+v);
          const last=sr.parts.slice(pi+1).every(o=>!Number(o.values[li]));
          if(pi>0&&h>GAP)h-=GAP;
          bars+=(last&&h>R*2?`<path d="${topPath(x,yy,bw,h,R)}" fill="${pt.color}">`:`<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(1,h)}" fill="${pt.color}">`)
            +`<title>${esc(lab)} · ${esc(pt.name)}: ${v}</title>`+(last&&h>R*2?'</path>':'</rect>');
          if(h>=12)bars+=`<text class="seglabel" x="${x+bw/2}" y="${yy+h/2+3}" text-anchor="middle">${v}</text>`;
          a+=v;
        });
        if(a>0)bars+=`<text class="seglabel" x="${x+bw/2}" y="${y(a)-4}" text-anchor="middle" style="fill:var(--ink-2)">${a}</text>`;
        return;
      }
      const v=Number(sr.values[li]||0);
      /* stacked: every segment sits on the one below, in the same column.
         Grouped: each series gets its own column beside the others. */
      const x=ST?left:left+si*(bw+inner);
      const w=ST?bwS:bw;
      const yy=ST?y(acc+v):y(v);
      let h=ST?(y(acc)-y(acc+v)):(PT+PH-yy);
      const capped=!ST||si===series.length-1||series.slice(si+1).every(o=>!Number(o.values[li]));
      if(ST&&si>0&&h>GAP)h-=GAP;
      /* a series may colour each column its own way - Won green, Lost orange -
         so a word keeps one colour across every chart (2 Oct 2026) */
      const fillC=Array.isArray(sr.color)?sr.color[li]:sr.color;
      if(v>0) bars+=(capped&&h>R*2?`<path d="${topPath(x,yy,w,h,R)}" fill="${fillC}">`
                          :`<rect x="${x}" y="${yy}" width="${w}" height="${Math.max(1,h)}" fill="${fillC}">`)
          + `<title>${esc(lab)} \u00b7 ${esc(sr.name)}: ${v}</title>`
          + (capped&&h>R*2?'</path>':'</rect>');
      /* each part of a split column says its number: inside when it fits,
         otherwise to the right of the bar, nudged up so two thin parts do
         not print on top of each other (Kevin, 5 Oct 2026) */
      if(v>0&&ST&&nz.length>1){
        if(h>=16) bars+=`<text class="seglabel" x="${x+w/2}" y="${yy+h/2+3}" text-anchor="middle">${v}</text>`;
        /* o.noSide: thin parts stay unlabelled - hover names them (28 Oct 2026) */
        else if(!o.noSide){let ty=Math.min(yy+h/2+3,sideY-(C?10:12));sideY=ty;
          bars+=`<text class="seglabel" x="${x+w+4}" y="${ty}" text-anchor="start" style="fill:var(--ink-2)">${v}${o.sideNames?' '+esc(sr.name):''}</text>`;}
      }
      /* o.noValues: no figure over each bar, for money that would overlap (3 Dec 2026) */
      if(v>0&&!ST&&!o.noValues) bars+=`<text class="seglabel" x="${x+w/2}" y="${yy-4}" text-anchor="middle" style="fill:var(--ink-2)">${v}</text>`;
      acc+=v;
    });
    /* a stacked column carries its own total above it, the way his sheet
       labels each bar - the segments inside it carry their own parts */
    if(ST&&acc>0) bars+=`<text class="seglabel" x="${left+bwS/2}" y="${y(acc)-5}" text-anchor="middle" style="fill:var(--ink-2)">${acc}</text>`;
    /* no "432 + 9" above the total - the total only (Kevin, 2 Oct 2026) */
  });
  const ax=axisLabels(labels,band,i=>PL+band*i+band/2,PT+PH+(C?15:18));
  xlab=ax.svg;
  return `
  <div class="chartcard"${zoomAttr('group',labels,series,o)}>
    <h3>${esc(o.title||'')}</h3>
    ${o.cap?`<div class="cap">${esc(o.cap)}</div>`:''}
    ${o.legend===false?'':`<div class="legend">${series.flatMap(sr=>sr.parts||[sr]).map(sr=>`<span>${(Array.isArray(sr.color)?[...new Set(sr.color.filter((c,k)=>Number(sr.values[k])>0&&series.some(o=>o!==sr&&Array.isArray(o.color)&&o.color[k]!==c)))]:[sr.color]).map(c=>`<i style="background:${c}"></i>`).join('')}${esc(sr.name)}</span>`).join('')}</div>`}
    <svg class="chartsvg" viewBox="0 0 ${W} ${H+ax.extra}" role="img" aria-label="${esc(o.title||'chart')}"${ax.extra?' style="overflow:visible"':''}>
      ${grid}${bars}${xlab}
      <line x1="${PL}" y1="${PT+PH}" x2="${W-PR}" y2="${PT+PH}" stroke="var(--line)" stroke-width="1"/>
    </svg>
    ${o.after||''}
  </div>`;
}
/* One or two series over time as lines, which is what he drew for the lead
   trend and the conversion rate. A line says "this is a path through time" in
   a way columns do not, and with two series it is the only form where the gap
   between them reads as the thing itself. Points are marked, because with a
   handful of months the segments between them are the only data there is.
   Shares colChart's geometry, compact included. */
/* Axis labels that fit. After the import a year of months sat on axes that
   had only ever held two or three, and "Oct 2025 Nov 2025..." ran into one
   another. Month labels (monthName's "Oct 2025") shorten to the month, with
   the year only where it changes; then, if they would still collide in the
   room each has, every k-th is kept - the first always, the last when there
   is room for it. The full label stays in each point's tooltip.
   Only for time: a category axis that dropped labels would leave bars with
   no name, so colChart calls this only when its labels are months. */
const isMonthAxis=labels=>labels.length>1&&labels.every(l=>/^\S+ \d{4}$/.test(String(l)));
function fitTicks(labels,slot){
  const n=labels.length;
  const m=labels.map(l=>/^(\S+) (\d{4})$/.exec(String(l)));
  const months=isMonthAxis(labels);
  const widest=months?Math.max(...m.map(x=>x[1].length))+4:Math.max(1,...labels.map(l=>String(l).length));
  const k=Math.max(1,Math.ceil((widest*5.8+8)/Math.max(1,slot)));
  /* the last label is always shown; if it is not on the step, it takes the
     place of the one before it, or the two would sit side by side */
  const last=n-1, lastMul=Math.floor(last/k)*k;
  const show=i=>i===last||(i%k===0&&!(i===lastMul&&lastMul!==last));
  let year=null;
  return labels.map((l,i)=>{
    if(!show(i))return '';
    if(!months)return String(l);
    const [,mon,yr]=m[i];
    const out=yr!==year?`${mon} ’${yr.slice(2)}`:mon;
    year=yr;
    return out;
  });
}
/* The x-axis of a column or grouped chart. Months shorten and thin as above.
   Categories keep every name - a bar with no name cannot be read - so names
   that will not fit side by side are tilted, and the chart grows underneath
   to hold them. The imported sub-channels, eighteen of them and some twenty
   characters long, are what made this necessary. Over 22 characters a name is
   cut with an ellipsis; the whole of it is in the bar's tooltip. */
function axisLabels(labels,band,cxOf,y0){
  const mid=(t,i)=>`<text class="tick" x="${cxOf(i)}" y="${y0}" text-anchor="middle">${esc(t)}</text>`;
  if(isMonthAxis(labels))
    return {svg:fitTicks(labels,band).map((t,i)=>t?mid(t,i):'').join(''),extra:0};
  const cut=s=>{s=String(s);return s.length>22?s.slice(0,21)+'…':s;};
  const names=labels.map(cut);
  const widest=Math.max(1,...names.map(s=>s.length))*5.8;
  if(widest+8<=band)return {svg:names.map(mid).join(''),extra:0};
  const A=35, s=Math.sin(A*Math.PI/180);
  return {
    svg:names.map((t,i)=>`<text class="tick" x="${cxOf(i)}" y="${y0-3}" text-anchor="end"
      transform="rotate(-${A} ${cxOf(i)} ${y0-3})"><title>${esc(labels[i])}</title>${esc(t)}</text>`).join(''),
    extra:Math.ceil(widest*s)};
}
function lineChart(labels,series,opts){
  const o=opts||{};
  const C=!!o.compact;
  const W=C?372:760, PL=C?30:52, PR=C?10:14, PT=C?14:18,
        PH=C?118:200, AX=C?26:34, H=PT+PH+AX;
  const plotW=W-PL-PR;
  const all=series.reduce((a,sr)=>a.concat(sr.values),[]).map(Number);
  const max=Math.max(1,...all);
  const step=axisStep(max);
  const top=step*4;
  const y=v=>PT+PH-(v/top)*PH;
  const n=Math.max(1,labels.length);
  const x=i=>n===1?PL+plotW/2:PL+(plotW/(n-1))*i;
  let grid='',lines='',xlab='';
  for(let i=0;i<=4;i++){
    const v=step*i, yy=y(v);
    grid+=`<text class="tick" x="${PL-(C?5:8)}" y="${yy+3}" text-anchor="end">${v}</text>`;
  }
  series.forEach(sr=>{
    const pts=sr.values.map((v,i)=>x(i)+','+y(Number(v||0))).join(' ');
    if(labels.length>1)
      lines+=`<polyline points="${pts}" fill="none" stroke="${sr.color}" stroke-width="2"
               stroke-linejoin="round" stroke-linecap="round"/>`;
    sr.values.forEach((v,i)=>{
      lines+=`<circle cx="${x(i)}" cy="${y(Number(v||0))}" r="${C?2.6:3.2}" fill="${sr.color}">`
           + `<title>${esc(labels[i])} · ${esc(sr.name)}: ${Number(v||0)}</title></circle>`;
      /* the client's sheet writes every point's figure beside it */
      if(o.values) lines+=`<text class="seglabel" x="${x(i)}" y="${y(Number(v||0))-6}" text-anchor="middle"
        style="fill:${sr.color};font-size:${C?8.5:10}px">${esc(o.fmt?o.fmt(Number(v||0)):Number(v||0))}</text>`;
    });
  });
  const ticks=fitTicks(labels,n>1?plotW/(n-1):plotW);
  ticks.forEach((lab,i)=>{
    if(lab)xlab+=`<text class="tick" x="${x(i)}" y="${PT+PH+(C?15:18)}" text-anchor="middle">${esc(lab)}</text>`;
  });
  return `
  <div class="chartcard"${zoomAttr('line',labels,series,o)}>
    <h3>${esc(o.title||'')}</h3>
    ${o.cap?`<div class="cap">${esc(o.cap)}</div>`:''}
    <div class="legend">${series.flatMap(sr=>sr.parts||[sr]).map(sr=>`<span>${(Array.isArray(sr.color)?[...new Set(sr.color.filter((c,k)=>Number(sr.values[k])>0&&series.some(o=>o!==sr&&Array.isArray(o.color)&&o.color[k]!==c)))]:[sr.color]).map(c=>`<i style="background:${c}"></i>`).join('')}${esc(sr.name)}</span>`).join('')}</div>
    <svg class="chartsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title||'chart')}">
      ${grid}${lines}${xlab}
      <line x1="${PL}" y1="${PT+PH}" x2="${W-PR}" y2="${PT+PH}" stroke="var(--line)" stroke-width="1"/>
    </svg>
  </div>`;
}
/* ONE MONEY FORMAT FOR ALL FOUR DASHBOARDS. Each had copied its own `cash`
   into itself and they had drifted: two rounded to the dollar and marketing
   kept cents, so the same figure read $1,234 on one screen and $1,233.50 on
   the next. */
const repCash=v=>v==null?'\u2014':fmtMoney(Math.round(v));
const repPct=(a,b)=>b?Math.round(a/b*100)+'%':'\u2014';
/* An empty chart keeps its own card. Swapping to a panel changed the heading's
   size and typeface, so a dashboard with no data yet looked like two systems
   bolted together. */
const emptyChart=(title,why,detail)=>`<div class="chartcard">
  <h3>${esc(title)}</h3>${blank(esc(why),esc(detail||''))}</div>`;
/* the last twelve months a report can talk about, oldest first */
function lastMonths(rows,dateOf,n){
  const keys=[...new Set((rows||[]).map(r=>localDay(dateOf(r)).slice(0,7)).filter(Boolean))].sort().slice(-(n||12));
  /* A month with no rows used to be dropped from the series entirely, so a
     quiet month closed the gap between its neighbours and the axis said time
     had not passed. The range is filled in. */
  if(keys.length<2)return keys;
  const out=[],[y0,m0]=keys[0].split('-').map(Number),[y1,m1]=keys[keys.length-1].split('-').map(Number);
  for(let y=y0,m=m0;y<y1||(y===y1&&m<=m1);m++){
    if(m>12){m=1;y++;}
    out.push(y+'-'+String(m).padStart(2,'0'));
    if(out.length>240)break;
  }
  return out.slice(-(n||12));
}
function barChart(months,counts,used){
  const W=760,PL=42,PR=12,PT=12,PH=210,AX=34,H=PT+PH+AX;
  const plotW=W-PL-PR;
  const max=Math.max(1,...months.map(m=>used.reduce((a,c)=>a+counts[m][c],0)));
  const step=axisStep(max);
  const top=step*4;
  const y=v=>PT+PH-(v/top)*PH;
  const band=plotW/months.length;
  const bw=Math.min(46,band*0.58);
  const GAP=2, R=4;
  const topPath=(x,yy,w,h,r)=>`M${x},${yy+h}V${yy+r}a${r},${r} 0 0 1 ${r},-${r}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}V${yy+h}Z`;

  let grid='',bars='',xlab='';
  for(let i=0;i<=4;i++){
    const v=step*i, yy=y(v);
    grid+=`<text class="tick" x="${PL-8}" y="${yy+3}" text-anchor="end">${v}</text>`;
  }
  months.forEach((m,mi)=>{
    const cx=PL+band*mi+band/2, x=cx-bw/2;
    let acc=0;
    const stack=used.filter(c=>counts[m][c]>0);
    stack.forEach((c,si)=>{
      const v=counts[m][c];
      const y0=y(acc), y1=y(acc+v);
      let h=y0-y1; const isTop=si===stack.length-1;
      if(si>0){h-=GAP;}
      const yy=y1;
      bars+= (isTop&&h>R*2 ? `<path d="${topPath(x,yy,bw,h,R)}" fill="${CH_COLOR[c]}">`
                           : `<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(1,h)}" fill="${CH_COLOR[c]}">`)
           + `<title>${esc(monthName(m))} · ${esc(c.replace(/_/g,' '))}: ${v}</title>`
           + (isTop&&h>R*2?'</path>':'</rect>');
      if(h>=14&&bw>=22) bars+=`<text class="seglabel" x="${cx}" y="${yy+h/2+3}" text-anchor="middle">${v}</text>`;
      acc+=v;
    });
    xlab+=`<text class="tick" x="${cx}" y="${PT+PH+18}" text-anchor="middle">${esc(monthName(m))}</text>`;
  });

  const legend=used.map(c=>`<span><i style="background:${CH_COLOR[c]}"></i>${esc(c.replace(/_/g,' '))}</span>`).join('');
  const rows=months.map(m=>`<tr><td>${esc(monthName(m))}</td>${used.map(c=>`<td>${counts[m][c]||0}</td>`).join('')}
      <td><b>${used.reduce((a,c)=>a+counts[m][c],0)}</b></td></tr>`).join('');

  return `
  <div class="chartcard">
    <h3>Leads per month by channel</h3>
    <div class="cap">Leads grouped by the month they were created and the channel they came from.</div>
    <div class="legend">${legend}</div>
    <svg class="chartsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Leads per month by channel">
      ${grid}${bars}${xlab}
      <line x1="${PL}" y1="${PT+PH}" x2="${W-PR}" y2="${PT+PH}" stroke="var(--line)" stroke-width="1"/>
    </svg>
  </div>
  <div class="tablewrap" style="margin-bottom:18px"><table style="min-width:520px"><thead><tr>
    <th>Month</th>${used.map(c=>`<th>${esc(c.replace(/_/g,' '))}</th>`).join('')}<th>Total</th>
  </tr></thead><tbody>${rows}</tbody><tfoot><tr><td><b>Total</b></td>${used.map(c=>`<td><b>${months.reduce((a,m)=>a+(counts[m][c]||0),0)}</b></td>`).join('')}
    <td><b>${months.reduce((a,m)=>a+used.reduce((b,c)=>b+(counts[m][c]||0),0),0)}</b></td></tr></tfoot></table></div>`;
}

function stageTable(){
  const n=LEADS.length||1;
  const rows=STAGES.map(s=>{
    const c=LEADS.filter(l=>l.stage_code===s.stage_code).length;
    return `<tr><td>${stagePill(s.stage_code)}</td><td>${c}</td><td>${Math.round(c/n*100)}%</td></tr>`;
  }).join('');
  return `<h3 style="font-size:15px;margin-bottom:8px">Pipeline by stage</h3>
    <div class="tablewrap"><table style="min-width:380px"><thead><tr>
      <th>Stage</th><th>Leads</th><th>Share</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------------- QUOTATIONS TAB ---------------- */
async function renderQuots(){
  /* the log carries price_usd on every row, so it follows quotations_select
     rather than being a wider list that happens to look harmless */
  if(!['sales','manager','admin','finance'].includes(ME.role)){
    $('main').innerHTML=blank('The quotation log is not open to your role','Quotations are on the lead they belong to.');return;}
  $('main').innerHTML=SKEL;
  /* name the foreign key: since leads.chosen_quotation_id was added there are
     two relationships between these tables, and an unqualified embed is
     ambiguous (PGRST201). This one is the quotation's own lead. */
  const [{data:quots,error}]=await Promise.all([rowsOf(()=>sb.from('quotations')
    .select('*, leads!quotations_lead_id_fkey(ref_id, customer_name, site_address, commune, district, province, city_province)').order('created_at',{ascending:false}).order('id')),loadQNet()]);
  if(error){$('main').innerHTML=blank('Could not load quotations','Check your connection and refresh. If it keeps happening, tell your admin.');return;}
  QUOTS=quots||[];
  /* only offer months that actually have quotations, newest first */
  const monthKeys=[...new Set(QUOTS.map(q=>localDay(q.released_date||q.created_at).slice(0,7)))].filter(Boolean).sort().reverse();
  $('main').innerHTML=`
    <h2 style="margin-bottom:6px">Quotation log</h2>
    <div class="toolbar">
      <input placeholder="Search customer or ref ID…" value="${esc(QFILTER.q||'')}" oninput="QFILTER.q=this.value;QPAGE=0;drawQuots()">
      ${myPick(QFILTER.month,[...new Set(monthKeys.map(m=>m.slice(0,4)))],`v=>{QFILTER.month=v;QFILTER.date='';QPAGE=0;drawQuots();}`,true)}
      <input type="date" title="Released on this exact date" value="${esc(QFILTER.date||'')}" onchange="QFILTER.date=this.value;QFILTER.month='';QPAGE=0;drawQuots()">
      <button class="btn-line" onclick="QFILTER={q:'',month:'',date:''};QCF={};QPAGE=0;renderQuots()">Clear</button>
      <span class="spacer"></span>
      <button class="btn-line" onclick="exportQuots()" title="Exports the rows currently shown">Export CSV</button>
    </div>
    <div class="tablewrap" id="quotwrap"></div>`;
  drawQuots();
}
/* heading filters and pages (client, 15 Dec 2026): the log reads like Leads -
   Province, District, Commune as their own columns, a ▾ on each heading that
   sales can tick, 50 to a page */
let QCF={}, QPAGE=0;
const QCOL={
  type:['Type',q=>qTypeName(q)],
  prov:['Province',q=>q.leads?.province||q.leads?.city_province||'—'],
  dist:['District',q=>q.leads?.district||'—'],
  comm:['Commune',q=>q.leads?.commune||'—'],
  sys:['System',q=>q.system_type||'—'],
  rel:['Released',q=>{const d=localDay(q.released_date||q.created_at);return d?monthName(d.slice(0,7)):'—';}],
  by:['By',q=>q.provided_by?staffName(q.provided_by):'—']};
function qBase(){
  let rows=QUOTS;
  const day=q=>localDay(q.released_date||q.created_at);
  if(QFILTER.month)rows=rows.filter(q=>day(q).startsWith(QFILTER.month));
  if(QFILTER.date)rows=rows.filter(q=>day(q)===QFILTER.date);
  if(QFILTER.q){const s=QFILTER.q.toLowerCase();rows=rows.filter(q=>
    (q.leads?.customer_name||'').toLowerCase().includes(s)||(q.leads?.ref_id||'').toLowerCase().includes(s));}
  return rows;
}
function qCols(rows,skip){
  for(const k in QCF){if(k===skip||!QCF[k]||!QCF[k].length)continue;
    const want=new Set(QCF[k]);rows=rows.filter(q=>want.has(QCOL[k][1](q)));}
  return rows;
}
function filteredQuots(){return qCols(qBase());}
function qHead(k){const [label,f]=QCOL[k];
  return `<th>${hfHead(label,QCF[k]&&QCF[k].length,`qOpenF(event,'${k}')`)}</th>`;}
function qOpenF(ev,k){
  const [label,f]=QCOL[k];const n={};
  qCols(qBase(),k).forEach(q=>{const v=f(q);n[v]=(n[v]||0)+1;});
  const vals=Object.entries(n).sort((a,b)=>k==='rel'?String(b[0]).localeCompare(a[0]):a[0]==='—'?1:b[0]==='—'?-1:a[0].localeCompare(b[0]));
  hfOpen(ev,{title:label,values:vals,selected:QCF[k],apply:sel=>{QCF[k]=sel;QPAGE=0;drawQuots();}});
}
function qGo(n){QPAGE=n;drawQuots();const w=$('quotwrap');if(w)w.scrollIntoView({block:'start'});}
function drawQuots(){
  const rows=filteredQuots();
  const chips=hfChips(Object.keys(QCOL).map(k=>[QCOL[k][0],QCF[k],`QCF['${k}']=[];QPAGE=0;drawQuots()`]),`QCF={};QPAGE=0;drawQuots()`);
  if(!rows.length){$('quotwrap').innerHTML=chips+(QUOTS.length
    ?blank('No matches','No quotation fits the current search or filters.')
    :blank('No quotations yet','An engineer releases a quotation from inside a lead, and it is logged here.'));return;}
  const pages=Math.ceil(rows.length/50);if(QPAGE>pages-1)QPAGE=pages-1;
  const page=rows.slice(QPAGE*50,QPAGE*50+50);
  const pg=`<div class="pager"><span>${(QPAGE*50+1).toLocaleString()}–${Math.min(rows.length,QPAGE*50+50).toLocaleString()} of ${rows.length.toLocaleString()}</span>
    ${pages>1?`<button class="btn-line" onclick="qGo(0)" ${QPAGE?'':'disabled'}>First</button>
    <button class="btn-line" onclick="qGo(${QPAGE-1})" ${QPAGE?'':'disabled'}>Previous</button>
    <span class="pg">Page ${QPAGE+1} of ${pages}</span>
    <button class="btn-line" onclick="qGo(${QPAGE+1})" ${QPAGE<pages-1?'':'disabled'}>Next</button>
    <button class="btn-line" onclick="qGo(${pages-1})" ${QPAGE<pages-1?'':'disabled'}>Last</button>`:''}</div>`;
  const dash='<span class="quiet">—</span>';
  const pkg=q=>[
    q.panel_pcs!=null||q.panel_brand?`${q.panel_pcs??''} ${esc(q.panel_brand||'')}${q.panel_kwp?` <span class="quiet">${q.panel_kwp} kWp</span>`:''}`:'',
    q.inverter_kw||q.inverter_brand?`${q.inverter_pcs>1?q.inverter_pcs+' × ':''}${q.inverter_kw?q.inverter_kw+'kW ':''}${esc(q.inverter_brand||'')}`:'',
    q.battery_kwh||q.battery_brand?`${esc(q.battery_kwh||'')}${q.battery_kwh?' kWh ':''}${esc(q.battery_brand||'')}`:'']
    .map(x=>x.trim()).filter(Boolean).map(x=>`<div>${x}</div>`).join('')||dash;
  $('quotwrap').innerHTML=chips+`<table class="qlog"><thead><tr>
      <th>Customer</th>${qHead('type')}${qHead('prov')}${qHead('dist')}${qHead('comm')}${qHead('sys')}<th>Package</th><th class="num">Price</th>${qHead('rel')}${qHead('by')}<th>Quotation</th>
    </tr></thead><tbody>`+page.map(q=>`
      <tr><td class="qcust"><b>${esc(q.leads?.customer_name||'?')}</b><span class="days refid">${esc(q.leads?.ref_id||'')}</span></td>
      <td class="qtype">${esc(qTypeName(q))}</td>
      <td class="qplace">${esc(q.leads?.province||q.leads?.city_province||'')||dash}</td>
      <td class="qplace">${esc(q.leads?.district||'')||dash}</td>
      <td class="qplace">${esc(q.leads?.commune||'')||dash}</td>
      <td>${esc(q.system_type||'')||dash}<span class="days">${esc(q.ampere_phase||'')}</span></td>
      <td class="qpkg">${pkg(q)}</td>
      <td class="num"><b>${fmtMoney(qNet(q))}</b>${qNet(q)<Number(q.price_usd)?`<span class="days">was ${fmtMoney(q.price_usd)}</span>`:''}</td>
      <td>${fmtDate(q.released_date)}</td>
      <td>${esc(staffName(q.provided_by))}</td>
      <td class="qdocs"><button class="btn-line qdoc" onclick="printQuote('${q.id}',null,'km')">ខ្មែរ</button><button class="btn-line qdoc" onclick="printQuote('${q.id}',null,'en')">EN</button></td></tr>`).join('')+`</tbody></table>`+pg;
}

/* ---------------- Export Excel (26 Oct 2026, council) ----------------
   One workbook for the dashboard and window on screen: a Summary sheet with
   every box, then one sheet per chart - the figures it draws, and under them
   the rows behind each bar wherever the chart was given them (o.sheets, or
   xrows in a panel). Nothing is re-counted here: the sheets read what the
   screen was drawn from, so they cannot disagree with it. */
let XREG=[], XPEND=[];
function xpend(name,head,rows){XPEND.push({name,head,rows});}
/* rows behind a panel that has no chart helper of its own: {name:[{col:val}]} */
function xrows(sets){Object.entries(sets).forEach(([k,v])=>XPEND.push({name:k,objs:v||[]}));return '';}
function xlsxLoad(){
  if(window.XLSX)return Promise.resolve(true);
  return new Promise(ok=>{const s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload=()=>ok(true);s.onerror=()=>ok(false);document.head.appendChild(s);});
}
async function repExportXlsx(){
  if(!(await xlsxLoad())){toast('Could not load the Excel writer');return;}
  const wb=XLSX.utils.book_new(), used=new Set();
  const nameOf=t=>{let b=String(t||'Sheet').replace(/[\[\]:*?\/\\]/g,' ').trim().slice(0,28)||'Sheet',n=b,i=2;
    while(used.has(n.toLowerCase()))n=b.slice(0,25)+' ('+(i++)+')';used.add(n.toLowerCase());return n;};
  const title=(document.querySelector('#main h2')||{}).textContent||'Report';
  const when=(document.querySelector('#main .sub')||{}).textContent||'';
  const aoaObjs=objs=>{if(!objs.length)return [['0 rows']];const h=[...new Set(objs.flatMap(o=>Object.keys(o)))];
    return [h,...objs.map(o=>h.map(k=>o[k]==null?'':o[k]))];};
  const summary=[[title],[when],['Exported '+new Date().toLocaleString('en-GB')+' by '+(ME.full_name||'')+' ('+ME.role+')'],[],['Sheet','Figure','Value','Rows behind it']];
  const sheets=[];
  /* the boxes */
  XREG.filter(e=>e.box).forEach(e=>{
    let sh='';if(e.rows&&e.rows.length!=null){sh=nameOf(e.title);sheets.push([sh,aoaObjs(e.rows)]);}
    summary.push([sh||'—',e.title,e.value,e.rows?e.rows.length:'']);});
  /* the charts, in the order they were drawn */
  ZOOMS.forEach(z=>{
    const o=z.o||{}, t=o.title||'Chart', sh=nameOf(t), aoa=[[t],[]];
    if(z.kind==='col'){aoa.push(['Item','Value']);(z.labels||[]).forEach((l,i)=>aoa.push([l,z.data[i]]));}
    else{aoa.push(['Item',...z.data.map(s=>s.name)]);(z.labels||[]).forEach((l,i)=>aoa.push([l,...z.data.map(s=>s.values[i]==null?'':s.values[i])]));}
    let rows=0;
    if(typeof o.sheets==='function'){Object.entries(o.sheets()).forEach(([k,v])=>{rows+=v.length;aoa.push([],[k+' ('+v.length+')'],...aoaObjs(v));});}
    sheets.push([sh,aoa]);summary.push([sh,t,'chart',o.sheets?rows:'']);});
  /* panels drawn with lists and pies */
  XREG.filter(e=>e.tables).forEach(e=>{
    const sh=nameOf(e.title), aoa=[[e.title]];let rows=0;
    e.tables.forEach(tb=>{aoa.push([]);
      if(tb.objs){rows+=tb.objs.length;aoa.push([tb.name+' ('+tb.objs.length+')'],...aoaObjs(tb.objs));}
      else aoa.push(tb.head,...tb.rows);});
    sheets.push([sh,aoa]);summary.push([sh,e.title,'panel',rows||'']);});
  /* plain tables (Sales, Agents) go in as they read on screen */
  const taken=new Set(sheets.map(x=>String(x[0]).toLowerCase().slice(0,20)));
  document.querySelectorAll('#main table').forEach(tb=>{
    if(tb.closest('.vatbox')||!tb.rows.length)return;
    /* its heading: the nearest one above it, inside its card or before it */
    let h=null;for(let n=tb;n&&n.id!=='main'&&!h;n=n.parentElement)
      for(let p=n.previousElementSibling;p&&!h;p=p.previousElementSibling)
        h=p.matches('h2,h3,h4,.sechead,.ptitle')?p:p.querySelector&&[...p.querySelectorAll('h2,h3,h4,.sechead,.ptitle')].pop()||null;
    const t=(h&&h.textContent.trim())||'Table';
    if(taken.has(t.toLowerCase().slice(0,20)))return;
    const sh=nameOf(t), aoa=[[t],[],...[...tb.rows].map(r=>[...r.cells].map(c=>c.innerText.trim()))];
    sheets.push([sh,aoa]);summary.push([sh,t,'table',tb.rows.length-1]);});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(summary),'Summary');
  sheets.forEach(([n,aoa])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),n));
  XLSX.writeFile(wb,title+' - '+(typeof repPeriodWord==='function'?repPeriodWord():'')+'.xlsx');
  toast('Exported '+(sheets.length+1)+' sheets');
}
