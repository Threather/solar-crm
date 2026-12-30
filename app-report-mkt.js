/* ---------------- MARKETING REPORT ----------------
   The client's Daily Marketing Report, in their sections and their order.
   Cost per lead needs a spend figure and the target needs a number, both set
   by admin on the Targets screen. Where one is missing this says so rather
   than dividing by nothing and printing a confident zero. */
/* admin types the month's target, budget and spend straight into the summary
   card (client, 2 Nov 2026); same rows as the Targets screen, for MKMONTH */
let MKMONTH=null;
const mkBox=(metric,v,int)=>ME.role!=='admin'?null
  :numBox('mk-'+metric,v,{money:1,attrs:`class="mkin" placeholder="—" onchange="mkSave('${metric}',this)"`},int);
async function mkSave(metric,el){
  const raw=el.value.trim();
  const {error}=await sb.from('targets').delete()
    .eq('month',MKMONTH).is('profile_id',null).eq('metric',metric);
  if(error){toast('Could not save. '+why(error));return;}
  if(raw!==''){
    const ins=await sb.from('targets').insert({month:MKMONTH,profile_id:null,metric,value:Number(normNum(raw)),
      updated_by:ME.id,updated_at:new Date().toISOString()});
    if(ins.error){toast('Could not save. '+why(ins.error));return;}
  }
  toast('Saved for '+monthName(MKMONTH.slice(0,7)));
  mkClose();await renderMktReport();mkOpen();
}
/* the month's figures live behind the Cost per Qualified Lead box, which keeps
   showing its figure until it is clicked (client, 4 Nov 2026) */
let MKSUM=null;
function mkClose(){const w=$('mkpop');if(w)w.remove();}
function mkOpen(){
  if(!MKSUM)return;
  const w=document.createElement('div');
  w.id='mkpop';w.className='calpopbg';
  w.onclick=e=>{if(e.target===w)mkClose();};
  w.innerHTML=`<div class="calpop"><div class="calpophead"><div><b>Cost per Qualified Lead</b><span>${esc(monthName(MKMONTH.slice(0,7)))}</span></div>
    <button class="lsx" title="Close" onclick="mkClose()">×</button></div>${MKSUM}</div>`;
  document.body.appendChild(w);
}
const MKT_CH=['Digital_Marketing','Offline_Marketing','Third_Party','Direct_Sales'];

/* marketing read only the leads they created, so their dashboard counted
   fewer than everyone else's. The view mkt_dash_leads gives them every lead
   with name, channel, dates and status only - no phone number, no money
   (client, 2 Nov 2026). Falls back to their own leads if it is missing. */
async function mktRows(){
  if(ME.role!=='marketing')return fetchLeads(q=>q);
  try{
    const rows=await fetchAll(()=>sb.from('mkt_dash_leads').select('*').order('created_at',{ascending:false}).order('id'));
    /* a win still waiting for approval is not a win here either; the view
       carries sr_approved_at from 17 Nov 2026, and without it nothing waits */
    return gateWon(rows.map(l=>({...l,phone:l.has_phone?'yes':null,sr_approved_at:'sr_approved_at' in l?l.sr_approved_at:'x'})));
  }catch(e){console.error(e);return fetchLeads(q=>q);}
}
async function renderMktReport(){
  const rows=await mktRows();
  const range=repRange(REPPERIOD);
  const per=repPeriodWord();
  /* the month the boxes and the summary card speak for is the month of the
     window's last day, not today's - September picked reads September */
  const todayD=localDay(new Date());
  const viewEnd=REPPERIOD==='all'||range[1]>todayD?todayD:range[1];
  const mStart=viewEnd.slice(0,8)+'01';
  const mEnd=(()=>{const [y,m]=mStart.split('-').map(Number);return localDay(new Date(y,m,0));})();
  MKMONTH=mStart;
  const [tg,reached]=await Promise.all([loadTargets(mStart),loadStageHistory(rows.map(l=>l.id))]);

  /* lead_date is the day the lead came in and created_at only the day it was
     typed up. The other three dashboards read it that way; this one did not,
     so a backdated lead landed in a different month here than everywhere
     else. */
  const dayOf=l=>l.lead_date||l.created_at;
  const inWin=l=>REPPERIOD==='all'||inRange(dayOf(l),range);
  const got=rows.filter(inWin);
  const byCh=c=>got.filter(l=>chOf(l)===c).length;

  const qualified=got.filter(l=>isQualLead(l));
  const disqualified=got.filter(l=>qualText(l)==='Disqualified');
  const qualRate=got.length?Math.round(qualified.length/got.length*100):null;

  /* month to date is the frame the target is set in, whatever window is shown */
  const mtd=rows.filter(l=>inRange(dayOf(l),[mStart,mEnd<todayD?mEnd:todayD]));
  const todayRows=rows.filter(l=>inRange(dayOf(l),repRange('today')));
  const leadTarget=tg.company.leads??null;
  /* budget is what may be spent, spent is what has been. Both are company rows
     on the Targets screen, set by the manager each month - the same place
     every other target in this app lives. */
  const budget=tg.company.spend??null;
  const spend=tg.company.spend_actual??null;
  const cpl=spend!=null&&mtd.length?spend/mtd.length:null;
  const mtdQual=mtd.filter(l=>isQualLead(l));
  const cpql=spend!=null&&mtdQual.length?spend/mtdQual.length:null;
  const targetCpl=budget!=null&&leadTarget?budget/leadTarget:null;

  /* Pacing: leads so far against where the month should have got to by today,
     at a straight line. It follows the month, never the window switch - a
     figure about how this month is going cannot answer for "all time". */
  const dim=Number(mEnd.slice(8));
  const dayNow=mEnd<todayD?dim:Number(todayD.slice(8));
  const expectedByNow=leadTarget?leadTarget*(dayNow/dim):null;
  const pacing=expectedByNow?Math.round((mtd.length-expectedByNow)/expectedByNow*100):null;

  /* his sheet breaks digital down by sub-channel, which is where the money
     actually goes - Facebook against Telegram, not "digital" as one lump */
  const subs=[...new Set(got.filter(l=>l.lead_sub_channel).map(l=>l.lead_sub_channel))].sort();
  const subQ=s=>got.filter(l=>l.lead_sub_channel===s&&isQualLead(l)).length;
  const subD=s=>got.filter(l=>l.lead_sub_channel===s&&!isQualLead(l)).length;

  /* "contact captured" can only mean a phone number: the app records no email
     on a lead. Marketing capture it once and then only admin may change it. */
  const capture=MKT_CH.map(c=>{const set=got.filter(l=>chOf(l)===c);
    return [c.replace(/_/g,' '),set.length,set.filter(l=>l.phone).length];})
    .filter(r=>r[1]>0);

  /* cumulative leads by day of this month against a straight line to target */
  const days=Array.from({length:dayNow},(_,i)=>i+1);
  /* counted per day by re-scanning every lead, which is a full scan for each
     of up to 31 days - and it read created_at, not the lead's own date, so it
     disagreed with the KPI above it. Bucketed once. */
  const perDay={};
  rows.forEach(l=>{const d=localDay(dayOf(l));perDay[d]=(perDay[d]||0)+1;});
  const cumActual=[];let run=0;
  days.forEach(d=>{run+=perDay[mStart.slice(0,8)+String(d).padStart(2,'0')]||0;cumActual.push(run);});
  const cumTarget=leadTarget?days.map(d=>Math.round(leadTarget*(d/dim))):null;

  /* conversion is measured on the window's own leads, so it answers "of what
     came in, how much moved" rather than mixing cohorts */
  const toQuot=got.filter(l=>everReached(reached,l,'quotation_sent'));
  const toWon=got.filter(l=>everReached(reached,l,WON));
  const pct=repPct, cash=repCash;

  /* the month charts show one calendar year, the year of the dates picked,
     up to today in the current year (client, 5 Nov 2026) */
  const yearNow=viewEnd.slice(0,4);
  const yearEnd=yearNow===todayD.slice(0,4)?Number(todayD.slice(5,7)):12;
  const months=[...Array(yearEnd)].map((_,i)=>yearNow+'-'+String(i+1).padStart(2,'0'));
  const counts={};
  months.forEach(m=>{counts[m]={};CH_ORDER.forEach(c=>counts[m][c]=0);});
  rows.forEach(l=>{const m=localDay(dayOf(l)).slice(0,7);if(counts[m])counts[m][chOf(l)]++;});
  const used=CH_ORDER.filter(c=>months.some(m=>counts[m][c]>0));

  const bar=(label,n,total,cls)=>`<div class="row${cls||''}">
      <span class="nm">${esc(label)}</span>
      <span class="track"><span class="fill" style="width:${total?Math.round(n/total*100):0}%"></span></span>
      <span class="ct">${n}</span></div>`;
  const missing=[leadTarget==null?'Lead target':'',spend==null?'marketing spend':''].filter(Boolean);
  const digital=got.filter(l=>l.lead_channel==='Digital_Marketing');
  /* Marketing owns customer identity, not where the deal has got to, so their
     own copy of this report drops qualification and the funnel. Admin, who
     reaches the same report through the scope switch, keeps all of it. */
  /* marketing see qualified and disqualified on this dashboard (Kevin, 28 Oct
     2026); their lead list still hides the stage */
  const noStage=false;

  /* leads carry a creation date, so this month against last is real */
  const thisM=mStart.slice(0,7);
  const prevM=(()=>{const [y,m]=thisM.split('-').map(Number);
    const d=new Date(y,m-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');})();
  const inMonth=(l,m)=>localDay(dayOf(l)).slice(0,7)===m;
  const madeIn=m=>rows.filter(l=>inMonth(l,m)).length;
  const prevWord=monthName(prevM);

  /* laid out like Management and Operations (council, 28 Oct 2026): logo and
     facts, dark band, the boxes, then panels with big headings */
  const xl=l=>({Ref:l.ref_id||'',Customer:l.customer_name||'',Channel:String(chOf(l)).replace(/_/g,' '),Sub:l.lead_sub_channel||'','Lead date':localDay(dayOf(l)),Phone:l.phone?'Yes':'No',Status:qualText(l)});
  const mkEnd=range[1]<localDay(new Date())?range[1]:localDay(new Date());
  const mkStart=REPPERIOD==='all'?(rows.map(l=>localDay(dayOf(l))).filter(Boolean).sort()[0]||mkEnd):range[0];
  const mkDays=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5)+1;
  const mkFmt=d=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const mkOne=mkStart.slice(8)==='01'&&mkStart.slice(0,7)===mkEnd.slice(0,7);
  const mkBand=(mkOne?new Date(mkStart+'T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'})
    :mkFmt(mkStart)+' - '+mkFmt(mkEnd)).toUpperCase();

  /* the counts every block below reads (council, 28 Oct 2026): leads, with a
     phone, qualified, closed-lost, disqualified, not yet - the same tests the
     Management board uses - and qualified by lead month, last against this */
  /* qualified = ever qualified, lost since or not - Management's rule, so
     the two boards agree; Close Lost is the part of it lost since */
  const everQ=l=>qualText(l)==='Qualified';
  const qualAll=got.filter(everQ);
  const withPhone=got.filter(l=>l.phone);
  const closedLost=got.filter(isClosedLost);
  const disq=got.filter(isDisqualified);
  const qThis=rows.filter(l=>inMonth(l,thisM)&&everQ(l));
  const qPrev=rows.filter(l=>inMonth(l,prevM)&&everQ(l));
  const cpqlM=spend!=null&&qThis.length?spend/qThis.length:null;
  /* the boxes count marketing's own two channels only (client, 29 Oct 2026) */
  const isMk=l=>['Digital_Marketing','Offline_Marketing'].includes(chOf(l));
  const kG=got.filter(isMk),kPh=withPhone.filter(isMk),kQ=qualAll.filter(isMk),kD=disq.filter(isMk);
  const kT=qThis.filter(isMk),kP=qPrev.filter(isMk);
  const kMade=m=>rows.filter(l=>isMk(l)&&inMonth(l,m)).length;
  const kCpql=spend!=null&&kT.length?spend/kT.length:null;
  const cnt=set=>{const q=set.filter(everQ).length,c=set.filter(isClosedLost).length,d=set.filter(isDisqualified).length;
    return {n:set.length,ph:set.filter(l=>l.phone).length,q,c,d,y:set.length-q-d};};
  /* a plain 0, not a dash (client, 10 Dec 2026) */
  const ZERO='<span class="quiet">0</span>';
  const z=v=>v?v:ZERO;
  const pc=(a,b)=>b&&a?` <span class="quiet">${Math.round(a/b*100)}%</span>`:'';
  const MIX=[['Qualified, still open','var(--c-qual)'],['Close Lost','var(--c-lost)'],['Disqualified','var(--c-disq)']];
  const mix=s=>s.n?`<span class="sqmix">${[s.q-s.c,s.c,s.d].map((v,i)=>v?`<i style="width:${v/s.n*100}%;background:${MIX[i][1]}" title="${MIX[i][0]}: ${v}"></i>`:'').join('')}</span>`:'';
  const trend=(a,b)=>`${z(a)} <span class="quiet">→</span> <b>${z(b)}</b>${b>a?' <span class="cmpup">▲</span>':b<a?' <span class="cmpdown">▼</span>':''}`;
  /* her drawing (10 Dec 2026): every channel and sub-channel always has a
     row, even at 0; Facebook, Staff, Non-Staff and Agent show their sum and
     open on a click. Each lead lands on exactly one leaf, so the rows add up
     to the total. Old names (Facebook, Telegram, Non-Staff) count as their
     new rows. */
  /* 11 Dec 2026: Facebook opens to Messenger and Telegram only; Message,
     Comment and Other are all Messenger */
  const DM_FB={'Facebook - Messenger':'Messenger','Facebook - Message':'Messenger','Messenger':'Messenger','Facebook - Telegram':'Telegram','Telegram':'Telegram',
    'Facebook - Comment':'Messenger','Comment':'Messenger','Facebook - Other':'Messenger','Facebook':'Messenger'};
  const pathOf=l=>{const c=chOf(l),sub=l.lead_sub_channel||'';
    if(c==='Digital_Marketing'&&DM_FB[sub])return [c,'Facebook',DM_FB[sub]];
    /* Website opens to Website - Call and Website - Telegram; Call is a plain
       row (client, 22 Dec 2026) */
    if(c==='Digital_Marketing'&&['Website - Call','Website - Telegram'].includes(sub))return [c,'Website',sub];
    if(c==='Third_Party'){
      if(sub==='Staff')return [c,'Staff',l.referrer_name||'(no name)'];
      if(sub==='Agent')return [c,'Non-Staff','Agent',l.agent_name||'(no agent picked)'];
      if(sub==='Non-Staff'||sub==='One-Time Referral')return [c,'Non-Staff','One-Time Referral'];
      /* its own row beside Staff and Non-Staff, the referring customer under it (client, 17 Dec 2026) */
      if(sub==='Customer to Customer')return [c,'Customer to Customer',l.referrer_name||'(no name)'];}
    return [c,sub||'(no sub-channel)'];};
  const dsNames=STAFF.filter(x=>['sales','manager'].includes(x.role)&&x.is_active&&!x.sales_off).map(x=>x.full_name).concat(['Han']);
  const SKEL=[['Digital_Marketing','Facebook','Messenger'],['Digital_Marketing','Facebook','Telegram'],['Digital_Marketing','Tik Tok'],
    ['Digital_Marketing','Instagram'],['Digital_Marketing','Call'],['Digital_Marketing','Website','Website - Call'],['Digital_Marketing','Website','Website - Telegram'],['Offline_Marketing','Ground Activation'],['Offline_Marketing','Walk-In'],
    ...dsNames.map(n=>['Direct_Sales',n]),['Third_Party','Staff'],
    ['Third_Party','Non-Staff','Agent'],['Third_Party','Non-Staff','One-Time Referral'],['Third_Party','Customer to Customer']];
  const root={kids:[],by:{}};
  const nodeAt=path=>{let n=root;path.forEach(k=>{if(!n.by[k]){const m={name:k,kids:[],by:{},set:[],all:[]};n.by[k]=m;n.kids.push(m);}n=n.by[k];});return n;};
  [...MKT_CH,'Other'].forEach(c=>nodeAt([c]));SKEL.forEach(nodeAt);
  const place=(l,key)=>{let n=root;for(const k of pathOf(l)){if(!n.by[k]){const m={name:k,kids:[],by:{},set:[],all:[]};n.by[k]=m;n.kids.push(m);}n=n.by[k];n[key].push(l);}};
  got.forEach(l=>place(l,'set'));rows.forEach(l=>place(l,'all'));
  /* won in the window, whatever month the lead came in - a referrer with a
     win counts as active that month (11 Dec 2026) */
  const wonIn=l=>l.stage_code==='closed_won'&&l.stage_entered_at&&localDay(l.stage_entered_at)>=mkStart&&localDay(l.stage_entered_at)<=mkEnd;
  const placeW=l=>{let n=root;for(const k of pathOf(l)){if(!n.by[k])return;n=n.by[k];(n.won=n.won||[]).push(l);}};
  rows.filter(wonIn).forEach(placeW);
  const skelKey=new Set(SKEL.flatMap(p=>p.map((_,i)=>p.slice(0,i+1).join('>'))));
  /* drop the empty Other channel and nameless empty leaves; keep the drawing's rows at 0 */
  root.kids=root.kids.filter(n=>n.name!=='Other'||n.set.length);
  /* her rule (11 Dec 2026): rows that are not in her drawing show only when
     they hold leads; under Third Party only people (and Agent / One-Time
     Referral) with a lead or a win in the window show */
  const active=n=>n.set.length>0||(n.won||[]).length>0;
  const prune=(n,path)=>{n.kids=n.kids.filter(k=>{const kp=[...path,k.name],key=kp.join('>');
      const inTP=kp[0]==='Third_Party'&&kp.length>=3;
      return inTP?active(k):(skelKey.has(key)||k.set.length>0);});
    n.kids.forEach(k=>prune(k,[...path,k.name]));};
  root.kids.forEach(c=>prune(c,[c.name]));
  let NID=0;const flat=[];
  const walk=(n,depth,anc,path)=>{n.id='sc'+(NID++);n.depth=depth;n.anc=anc;n.path=path;flat.push(n);
    n.kids.sort((x,y)=>{const sx=skelKey.has([...path,x.name].join('>')),sy=skelKey.has([...path,y.name].join('>'));
      if(sx!==sy)return sx?-1:1;if(sx&&sy)return 0;return y.set.length-x.set.length;});
    n.kids.forEach(k=>walk(k,depth+1,depth>=1?[...anc,n.id]:anc,[...path,k.name]));};
  root.kids.forEach(c=>walk(c,0,[],[c.name]));
  const shown=n=>n.anc.every(id=>MKOPEN.has(id));
  const line=n=>{const s=cnt(n.set),all=n.all;
    const qa=all.filter(l=>inMonth(l,prevM)&&everQ(l)).length,qb=all.filter(l=>inMonth(l,thisM)&&everQ(l)).length;
    const can=n.depth>=1&&n.kids.length, open=MKOPEN.has(n.id);
    const label=n.depth===0?`<b>${esc(n.name.replace(/_/g,' '))}</b>`
      :`<span class="scsub" style="padding-left:${(n.depth-1)*18}px">${can?`<span class="sccaret">${open?'▾':'▸'}</span> `:''}${esc(n.name)}</span>`;
    return `<tr class="${n.depth===0?'scch':'scsubrow'}${can?' sctog':''}" data-id="${n.id}" data-anc="${n.anc.join(' ')}"${can?` onclick="scToggle('${n.id}')"`:''}${shown(n)?'':' style="display:none"'}>
      <td>${label}</td><td><b>${s.n}</b></td><td>${z(s.ph)}</td><td>${z(s.q)}</td><td>${z(s.c)}</td><td>${z(s.d)}</td><td>${z(s.y)}</td><td><b>${s.n?Math.round(s.q/s.n*100)+'%':'<span class="quiet">0%</span>'}</b></td>
      <td class="nowrap">${trend(qa,qb)}</td><td>${mix(s)}</td></tr>`;};
  xrows({'Channel scorecard':flat.map(n=>{const s=cnt(n.set);return {Channel:n.path[0].replace(/_/g,' '),'Sub-channel':n.path.slice(1).join(' > ')||'(all)',
    Leads:s.n,'With phone':s.ph,Qualified:s.q,'Close Lost':s.c,Disqualified:s.d,'Not yet':s.y,
    ['Qualified '+prevWord]:n.all.filter(l=>inMonth(l,prevM)&&everQ(l)).length,['Qualified '+monthName(thisM)]:n.all.filter(l=>inMonth(l,thisM)&&everQ(l)).length};})});
  const T=cnt(got);
  const scorecard=got.length?`<div class="tablewrap"><table class="table-compact sctable"><thead><tr>
      <th>Channel / Sub-channel</th><th>Leads</th><th>With phone</th><th>Qualified</th><th>Close Lost</th><th>Disqualified</th><th>Not yet</th><th>Qualified %</th>
      <th>Qualified ${esc(prevWord)} → ${esc(monthName(thisM))}</th>
      <th><span class="sclegend">${MIX.map(([k,c])=>`<i style="background:${c}" title="${k}"></i>`).join('')}</span>Mix</th></tr></thead><tbody>`
    +flat.map(line).join('')
    +`</tbody><tfoot><tr class="srtotal"><td><b>Total</b></td><td><b>${T.n}</b></td><td><b>${T.ph}</b></td><td><b>${T.q}</b></td><td><b>${T.c}</b></td><td><b>${T.d}</b></td><td><b>${T.y}</b></td><td><b>${T.n?Math.round(T.q/T.n*100)+'%':''}</b></td>
      <td class="nowrap"><b>${qPrev.length} → ${qThis.length}</b></td><td></td></tr></tfoot></table></div>`
    :blank('No leads in this window','');

  /* qualified per channel per lead month, last twelve months */
  const qMonths=months;
  const CHCOL={Digital_Marketing:'var(--viz-1)',Offline_Marketing:'var(--viz-3)',Third_Party:'var(--viz-2)',Direct_Sales:'var(--viz-good)',Existing_Customer:'var(--viz-4)',Other:'var(--viz-mute)'};
  const qSeries=[...MKT_CH,'Other'].map(c=>({name:c.replace(/_/g,' '),color:CHCOL[c],
    values:qMonths.map(m=>rows.filter(l=>chOf(l)===c&&inMonth(l,m)&&everQ(l)).length)})).filter(s=>s.values.some(Boolean));
  /* best sub-channels by qualification rate - only those with enough leads to mean it */
  const rateRows=[...new Set(got.map(l=>l.lead_sub_channel).filter(Boolean))]
    .map(n=>{const s=got.filter(l=>l.lead_sub_channel===n);return [n,s.length,s.filter(everQ).length];})
    .filter(r=>r[1]>=2).sort((a,b)=>b[2]/b[1]-a[2]/a[1]||b[1]-a[1]).map(r=>[r[0]+' ('+r[1]+')',Math.round(r[2]/r[1]*100)]);

  MKSUM=ledger([
    ['Monthly lead target',mkBox('leads',leadTarget,true)??(leadTarget??'—'),leadTarget?mtd.length+' so far':''],
    ['Monthly budget',mkBox('spend',budget)??(budget==null?'—':fmtMoney(budget)),''],
    ['Money spent',mkBox('spend_actual',spend)??(spend==null?'—':fmtMoney(spend)),''],
    ['Cost per lead',cpl==null?'—':'$'+cpl.toFixed(2),targetCpl==null?'':'target $'+targetCpl.toFixed(2)],
    ['Pacing',pacing==null?'—':(pacing>0?'+':'')+pacing+'%',
      pacing==null?'':(pacing>=0?'ahead':'behind')+' on day '+dayNow+' of '+dim]
  ]);
  $('main').innerHTML=repBar('Marketing dashboard')+`
    <div class="mg-head">
      <img src="img/logo.png" alt="Solarworks" onerror="this.remove()">
      <div class="mg-facts">
        <span>Start date</span><b>${esc(mkFmt(mkStart))}</b>
        <span>Today</span><b>${esc(mkFmt(mkEnd))}</b>
        <span>Days passed</span><b>${mkDays(mkStart,mkEnd)}</b>
      </div>
    </div>
    <div class="mg-band">${esc(mkBand)} MARKETING DASHBOARD</div>
    <div class="kpis seven mk6">
      ${kpi({label:'Leads Received',value:kG.length,lead:true,x:kG.map(xl),
        delta:momPct(kMade(thisM),kMade(prevM)),deltaOf:prevWord})}
      ${kpi({label:'With Phone',value:kPh.length+(kG.length?' ('+Math.round(kPh.length/kG.length*100)+'%)':''),x:kPh.map(xl)})}
      ${kpi({label:'Qualified',value:kQ.length+(kG.length?' ('+Math.round(kQ.length/kG.length*100)+'%)':''),x:kQ.map(xl)})}
      ${kpi({label:'Disqualified',value:kD.length,x:kD.map(xl)})}
      ${kpi({label:'Qualified '+monthName(thisM),value:kT.length,x:kT.map(xl),
        delta:momPct(kT.length,kP.length),deltaOf:prevWord})}
      ${kpi({label:'Cost per Qualified Lead',value:cash(kCpql),click:'mkOpen()'})}
    </div>

    <div class="homegrid level mgrid">
      ${leadTarget&&days.length>1
        ?lineChart(days.map(String),
          [{name:'Actual',color:'var(--viz-1)',values:cumActual},
           {name:'Target',color:'var(--viz-2)',values:cumTarget}],
          {title:'MTD trend, target vs actual',compact:true})
        : repPanel('MTD trend, target vs actual',blank('No lead target set',''))}
      ${repPanel('Conversion funnel',xrows({'With phone':withPhone.map(xl),'Won':toWon.map(xl)})+gFunnel([
        ['Leads',got.length,'var(--viz-s1)'],
        ['With phone',withPhone.length,'var(--viz-s3)'],
        ['Qualified',qualAll.length,'var(--c-qual)'],
        ['Won',toWon.length,'var(--viz-good)']
      ])+ledger([
        ['Lead to phone',pct(withPhone.length,got.length)],
        ['Phone to qualified',pct(qualAll.length,withPhone.length)],
        ['Lead to won',pct(toWon.length,got.length)]
      ]))}
    </div>

    <div class="homegrid level mgrid">
      ${qSeries.length?groupChart(qMonths.map(monthName),qSeries,{title:'Qualified by channel, '+yearNow,stacked:true,compact:true,noSide:true})
        :repPanel('Qualified by channel, '+yearNow,blank('Nothing to chart yet',''))}
      ${repPanel('Sub-channels by qualification rate',rateRows.length
        ?gRank(rateRows,{color:'var(--c-qual)',order:true,keepZero:true,limit:rateRows.length,fmt:v=>v+'%'})
        :blank('No sub-channel with 2 leads or more',''))}
    </div>

    <div class="homegrid level mgrid mkpair">
      ${colChart(MKT_CH.map(c=>c.replace(/_/g,' ')),MKT_CH.map(c=>byCh(c)),
        {title:'Lead gen by channel type',color:'var(--viz-1)',table:false})}
      ${months.length?barChart(months,counts,used)
        :repPanel('Leads by channel, '+yearNow,blank('Nothing to chart yet',''))}
      ${repPanel('Channel scorecard',scorecard)}
    </div>`;
}

/* the scorecard's open rows survive a redraw (10 Dec 2026) */
const MKOPEN=new Set();
function scToggle(id){
  MKOPEN.has(id)?MKOPEN.delete(id):MKOPEN.add(id);
  document.querySelectorAll('.sctable tr[data-id]').forEach(tr=>{
    const anc=(tr.dataset.anc||'').split(' ').filter(Boolean);
    tr.style.display=anc.every(a=>MKOPEN.has(a))?'':'none';
    const c=tr.querySelector('.sccaret');if(c)c.textContent=MKOPEN.has(tr.dataset.id)?'▾':'▸';});
}
