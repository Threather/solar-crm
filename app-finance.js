/* ---------------- FINANCE ----------------
   Won deals with the money attached: what the contract says, what has been
   paid, what is left. Contract total is kept separate from the sale value
   sales recorded at closing, so a disagreement between them is visible
   rather than quietly overwritten. */
const sysLine=l=>[l.system_type,l.panel_kwp?l.panel_kwp+' kWp':null,
  l.inverter_kw_total?l.inverter_kw_total+' kW':null].filter(Boolean).join(' · ')||'—';
const finPaid=r=>(r.payments||[]).reduce((a,p)=>a+Number(p.amount_usd||0),0);
/* An extra charge belongs to the payment it turned up with, not to the
   contract: one deal can pick up several, and one flat field on the contract
   could only ever hold the last one. */
const finFees=r=>(r.payments||[]).reduce((a,p)=>a+Number(p.other_fee_usd||0),0);
/* The contract is the sale value the customer accepted plus anything agreed on
   top of it at signing. Nobody retypes the quotation price: the only number a
   person enters here is the addition, and the reason for it. Deals contracted
   before this was derived keep whatever total was typed at the time. */
const finContract=r=>r.fin?.contract_extra_usd==null&&r.fin?.contract_total_usd!=null
  ? Number(r.fin.contract_total_usd)
  : Number(r.final_sale_usd??r.fin?.contract_total_usd??0)+Number(r.fin?.contract_extra_usd||0);
/* interest on a loan (26 Oct 2026): the contract stays as signed, the customer
   owes contract + interest, and every report reads that */
const finInterest=r=>coInt(r.fin);
/* VAT on the deal (28 Oct 2026): typed by finance, the customer pays it on top */
const finVat=r=>Number(r.fin?.vat_usd||0);
const finWithInterest=r=>finContract(r)+finInterest(r)+finVat(r);
const finDue=r=>finWithInterest(r)+finFees(r);
/* what is still owed, less a balance admin closed (25 Dec 2026). Contract,
   collected and the incentive never read the closed part. */
const finLeft=r=>finDue(r)-finPaid(r);
const finClosed=r=>closedNow(r.fin,finLeft(r));
/* a cent of rounding is not a balance */
const finZero=b=>Math.abs(b)<=0.005?0:b;
const finBal=r=>finZero(finLeft(r)-finClosed(r));
const finClosedDone=r=>finClosed(r)>0&&finBal(r)<=0.005;
/* a Han loan is its own debt, customer to Han (19 Oct 2026) */
/* Han personal account = 'Han': typed once - amount, monthly payment, end date;
   everyone is told on the end date (23 Oct 2026). Han company account =
   'Company': the normal payments. */
const LOAN_WORD={Han:'Loan with Han personal account',Company:'Loan with Han company account'};
/* the card being looked at, so the derived total can be recomputed as the
   addition is typed */
let FINROW=null;
/* stored as well as derived, so the finance CSV and anything reading
   lead_finance directly still see one number */
function finTotalNow(){
  if(!FINROW)return null;
  const base=FINROW.final_sale_usd??FINROW.fin?.contract_total_usd??0;
  return Number(base)+Number($('f-extra')?.value||0);
}
/* the total follows the addition as it is typed, the same way kWp follows
   watt x pcs */
function finTotal(){
  const t=$('f-total');if(t)t.value=fmtMoney(finTotalNow());
}
/* due today or overdue, and only while there is still money outstanding */
const finFollowDue=r=>!!r.fin?.follow_up_date&&r.fin.follow_up_date<=localDay(new Date())&&finBal(r)>0;

async function renderFinance(){
  /* not on anyone else's nav, so not reachable by typing the route either */
  if(!canFinance()){
    $('main').innerHTML=blank('Finance is not open to your role','Ask an admin if you need a contract or a payment recorded.');return;}
  $('main').style.maxWidth='none';
  $('main').innerHTML=SKEL;
  const leads=await fetchWon();
  const ids=leads.map(l=>l.id);
  const [{data:fins},{data:pays},{data:sale},{data:expd}]=await Promise.all([
    rowsOf(()=>sb.from('lead_finance').select('*').order('lead_id')),
    rowsOf(()=>sb.from('lead_payments').select('*').order('paid_on').order('id')),
    rowsOf(()=>sb.from('lead_financials').select('lead_id,final_sale_usd').order('lead_id')),
    rowsOf(()=>sb.from('lead_expected_payments').select('*').order('expected_on').order('id'))
  ]);
  const finBy=Object.fromEntries((fins||[]).map(f=>[f.lead_id,f]));
  const saleBy=Object.fromEntries((sale||[]).map(f=>[f.lead_id,f.final_sale_usd]));
  FINROWS=leads.map(l=>({...l,fin:finBy[l.id]||null,final_sale_usd:saleBy[l.id]??null,
    payments:(pays||[]).filter(p=>p.lead_id===l.id),
    expected:(expd||[]).filter(p=>p.lead_id===l.id)}));

  const contracted=FINROWS.filter(r=>r.fin?.contract_signed_date);
  const totalDue=FINROWS.reduce((a,r)=>a+finDue(r),0);
  const totalPaid=FINROWS.reduce((a,r)=>a+finPaid(r),0);
  const dueNow=FINROWS.filter(r=>finFollowDue(r));
  /* Outstanding payment is what customers have promised to pay THIS calendar
     month, as admin keys it on each card - the same figure as Management's box
     (28 Sep 2026). The balance still owed overall is the Still owing list. */
  const thisMonth=localDay(new Date()).slice(0,7);
  /* less what has already come in this month (expStill, 8 Oct 2026) */
  const promisedThisMonth=FINROWS.reduce((a,r)=>a+finExpLeft(r),0);
  $('main').innerHTML=`
    <h2 style="margin-bottom:6px">Finance</h2>
    <p style="color:var(--ink-soft);font-size:13px;margin-bottom:14px">Won deals. Open a row to record the contract and its payments.</p>
    <div class="stats">
      <div class="stat hero ${promisedThisMonth>0?'alert':''}"><div class="n">${fmtMoney(promisedThisMonth)}</div><div class="l">Outstanding payment · ${esc(monthName(thisMonth))}</div></div>
      <div class="stat"><div class="n">${dueNow.length}</div><div class="l">Follow up now</div></div>
      <div class="stat"><div class="n">${fmtMoney(totalPaid)}</div><div class="l">Payment collected</div></div>
      <div class="stat"><div class="n">${FINROWS.length}</div><div class="l">Close Won</div></div>
      <div class="stat"><div class="n">${contracted.length}</div><div class="l">Contract signed</div></div>
    </div>
    <div class="toolbar">
      <div class="scope">
        <button class="${FINSCOPE==='owing'?'on':''}" onclick="setFinScope('owing')">Still owing</button>
        <button class="${FINSCOPE==='paid'?'on':''}" onclick="setFinScope('paid')">Paid in full</button>
        <button class="${FINSCOPE==='pay'?'on':''}" onclick="setFinScope('pay')">Payments</button>
      </div>
      <input placeholder="Search customer or ref ID…" oninput="FILTER.q=this.value;drawFinance()" value="${esc(FILTER.q||'')}">
      ${FINSCOPE==='pay'||FINSCOPE==='paid'?`
      <span class="daterange" title="${FINSCOPE==='paid'?'Finished paying':'Paid'}">
        <input type="date" value="${esc(FINFILTER.from||'')}" onchange="setFinFilter('from',this.value)" title="Paid from">
        to
        <input type="date" value="${esc(FINFILTER.to||'')}" onchange="setFinFilter('to',this.value)" title="Paid to">
      </span>
      <button class="btn-line" onclick="setFinMonth(0)">This month</button>
      <button class="btn-line" onclick="setFinMonth(1)">Last month</button>`:''}
      <button class="btn-line" onclick="clearFinFilters()">Clear</button>
      <span class="spacer"></span>
      <button class="btn-line" onclick="${FINSCOPE==='pay'?'exportPayments()':'exportFinance()'}">Export CSV</button>
    </div>
    <div class="srgroups" id="finchips" role="group" aria-label="Columns" style="margin-bottom:10px"></div>
    <div id="finnote"></div>
    <div class="srtop" id="fintop" onscroll="finSync(this)"><div></div></div>
    <div class="tablewrap srwrap" id="finwrap"></div>
    <div id="finfoot"></div>`;
  drawFinance();
}
/* a deal that owes nothing is finished work, not today's work */
const finSettled=r=>finDue(r)>0&&finBal(r)<=0.005;
/* owing means money is owed. A won deal with no sale value owes nothing that can
   be counted, so it is named under the list rather than sitting in it at $0 (28 Sep 2026) */
const finOwing=r=>finBal(r)>0.005;
const finNoValue=r=>!(finDue(r)>0);
const finInScope=r=>FINSCOPE==='paid'?finSettled(r):finOwing(r);
/* the day a settled deal finished paying: the payment that took the balance
   to zero (2 Dec 2026, client) - what Paid in full's dates filter on */
function finSettledOn(r){
  const due=finDue(r);let run=0;
  for(const p of [...(r.payments||[])].filter(x=>x.paid_on).sort((a,b)=>String(a.paid_on).localeCompare(String(b.paid_on)))){
    run+=Number(p.amount_usd||0);
    if(due-run<=0.005)return localDay(p.paid_on);}
  return finClosedDone(r)&&r.fin.closed_at?localDay(r.fin.closed_at):null;
}
/* finance works its list by contract, by account type, by whose customer it is
   and by what is due — so those are the filters, not a second search box */
function setFinFilter(k,v){FINFILTER[k]=v;drawFinance();}
function clearFinFilters(){FILTER.q='';FCF={};FINPAGE=0;FINFILTER={status:'',acct:'',eng:'',due:'',exp:'',from:'',to:''};renderFinance();}
/* the two questions finance actually asks of a payment list */
function setFinMonth(back){
  const n=new Date(), d=new Date(n.getFullYear(),n.getMonth()-back,1);
  const end=new Date(d.getFullYear(),d.getMonth()+1,0);
  FINFILTER.from=localDay(d);FINFILTER.to=localDay(end);
  renderFinance();
}
/* Every payment, across every customer, as its own list. The deal screens
   answer "who still owes"; this answers "what came in, and when" — which the
   card could only ever answer one customer at a time. */
function allPayments(){
  const out=[];
  FINROWS.forEach(r=>(r.payments||[]).forEach(p=>out.push({...p,lead:r})));
  let rows=out.filter(p=>p.paid_on);
  if(FINFILTER.from)rows=rows.filter(p=>localDay(p.paid_on)>=FINFILTER.from);
  if(FINFILTER.to)rows=rows.filter(p=>localDay(p.paid_on)<=FINFILTER.to);
  if(FILTER.q){const s=FILTER.q.toLowerCase();
    rows=rows.filter(p=>(p.lead.customer_name||'').toLowerCase().includes(s)
      ||(p.lead.ref_id||'').toLowerCase().includes(s));}
  rows=finColFiltered(rows,FIN_PAYCOLS);
  return rows.sort((a,b)=>localDay(b.paid_on).localeCompare(localDay(a.paid_on)));
}
function drawPayments(){
  const rows=allPayments();
  const total=rows.reduce((a,p)=>a+Number(p.amount_usd||0),0);
  const fees=rows.reduce((a,p)=>a+Number(p.other_fee_usd||0),0);
  const word=FINFILTER.from||FINFILTER.to
    ? (FINFILTER.from?fmtDate(FINFILTER.from):'the start')+' to '+(FINFILTER.to?fmtDate(FINFILTER.to):'today')
    : 'all time';
  $('finnote').innerHTML=`<p class="days" style="margin:0 0 8px">${rows.length} payment${rows.length===1?'':'s'} · ${esc(word)} · <b>${fmtMoney(total)}</b> received${fees?' · '+fmtMoney(fees)+' in fees on top':''}</p>`;
  finTable(rows,FIN_PAYCOLS,FIN_PAYGROUPS,p=>p.lead.id,p=>p.lead,
    blank('No payments in this period','Widen the dates, or clear the search. Payments are recorded on a deal.'),'');
}
function exportPayments(){
  const rows=allPayments();
  downloadCSV('payments',['Date','Customer','Type of account','Ref ID','Amount (USD)',
    'Other fee (USD)','What the fee was for','Sale engineer','Note','Contract remark'],
    rows.map(p=>[localDay(p.paid_on),p.lead.customer_name,p.lead.fin?.account_type,p.lead.ref_id,
      p.amount_usd,p.other_fee_usd,p.other_fee_note,
      staffName(p.lead.assigned_to),p.note,p.lead.fin?.finance_remark]));
}
/* the next promised payment: the earliest one dated this month or later, so a
   date already passed this month still shows, in amber (8 Oct 2026) */
/* this month's promises still to come for one deal */
function finExpLeft(r){
  if(finClosedDone(r))return 0;
  const d=new Date(),a=localDay(new Date(d.getFullYear(),d.getMonth(),1)),b=localDay(new Date(d.getFullYear(),d.getMonth()+1,0));
  return expStill(r.expected||[],r.payments||[],a,b).by[r.id]||0;
}
/* the amount shown beside the next promise: this month's still to come, or a
   later month's as promised */
function finNextAmt(r){
  const e=finNextExp(r);if(!e)return 0;
  return e.expected_on.slice(0,7)<=localDay(new Date()).slice(0,7)?finExpLeft(r):Number(e.amount_usd||0);
}
/* an earlier month's promise still unpaid is carried, so it shows first, with
   its own date in amber (2 Nov 2026) */
function finNextExp(r){
  if(finClosedDone(r))return null;
  const m0=localDay(new Date()).slice(0,7)+'-01', ex=r.expected||[];
  if(finExpLeft(r)>0.005){const old=ex.filter(p=>(p.expected_on||'')<m0).sort((a,b)=>b.expected_on.localeCompare(a.expected_on))[0];if(old)return old;}
  return ex.filter(p=>(p.expected_on||'')>=m0)
    .sort((a,b)=>a.expected_on.localeCompare(b.expected_on))[0]||null;
}
function finExpWord(r){
  const e=finNextExp(r), t=localDay(new Date()), m=t.slice(0,7);
  const d=new Date();const nm=localDay(new Date(d.getFullYear(),d.getMonth()+1,1)).slice(0,7);
  if(!e)return finBal(r)>0.005?'none':'';
  if(e.expected_on<t&&finBal(r)>0.005&&finNextAmt(r)>0.005)return 'passed';
  return e.expected_on.slice(0,7)===m?'this':e.expected_on.slice(0,7)===nm?'next':'later';
}
function filteredFin(){
  let rows=FINROWS.filter(finInScope);
  if(FILTER.q){const s=FILTER.q.toLowerCase();
    rows=rows.filter(r=>(r.customer_name||'').toLowerCase().includes(s)||(r.ref_id||'').toLowerCase().includes(s));}
  if(FINFILTER.status)rows=rows.filter(r=>FINFILTER.status==='__none'
    ?!r.fin?.contract_status : r.fin?.contract_status===FINFILTER.status);
  if(FINFILTER.acct)rows=rows.filter(r=>FINFILTER.acct==='__none'
    ?!r.fin?.account_type : r.fin?.account_type===FINFILTER.acct);
  if(FINFILTER.eng)rows=rows.filter(r=>r.assigned_to===FINFILTER.eng);
  if(FINSCOPE==='paid'&&(FINFILTER.from||FINFILTER.to))rows=rows.filter(r=>{const d=finSettledOn(r);
    return d&&(!FINFILTER.from||d>=FINFILTER.from)&&(!FINFILTER.to||d<=FINFILTER.to);});
  if(FINFILTER.due==='over')rows=rows.filter(r=>finFollowDue(r));
  if(FINFILTER.due==='none')rows=rows.filter(r=>!r.fin?.follow_up_date&&finBal(r)>0);
  if(FINFILTER.exp==='this')rows=rows.filter(r=>['this','passed'].includes(finExpWord(r))&&finNextExp(r).expected_on.slice(0,7)===localDay(new Date()).slice(0,7));
  else if(FINFILTER.exp)rows=rows.filter(r=>finExpWord(r)===FINFILTER.exp);
  return finColFiltered(rows,FIN_DEALCOLS);
}
/* switching scope clears the filters, since a contract filter means nothing on
   a payment list and a date range means nothing on a deal list */
function setFinScope(v){
  if(FINSCOPE===v)return;
  FINSCOPE=v;FILTER.q='';FCF={};FINPAGE=0;FINFILTER={status:'',acct:'',eng:'',due:'',exp:'',from:'',to:''};
  renderFinance();
}
const finFiltered=()=>!!((FINSCOPE==='paid'&&(FINFILTER.from||FINFILTER.to))||FILTER.q||Object.values(FCF).some(v=>v.length)||FINFILTER.status||FINFILTER.acct||FINFILTER.eng||FINFILTER.due||FINFILTER.exp);
/* Laid out like the Leads tables (client, 5 Nov 2026): coloured column groups
   with chips, filters in the headings, a No column, Ref ID and Customer pinned,
   pages of 50. A column is {h, g group, f filter value, c cell}. */
let FCF={}, FINPAGE=0;
const FIN_PAGE=50;
const finQ='<span class="quiet">—</span>';
const FIN_DEALGROUPS=[['contract','Contract','deal'],['money','Money','money'],['exp','Expected','edc'],['follow','Follow-up','inst'],['rem','Remarks','cust']];
const FIN_PAYGROUPS=[['pay','Payment','pay'],['contract','Contract','deal'],['rem','Remarks','cust']];
const FIN_DEALCOLS=[
  {h:'Type of account',g:'contract',f:r=>r.fin?.account_type||'Not set',c:r=>r.fin?.account_type?esc(r.fin.account_type):finQ},
  {h:'Phone',g:'contract',cls:'phone',c:r=>r.phone?(/[a-z@]/i.test(r.phone)?`<span class="handle">${esc(r.phone)}</span>`:phoneCell(r.phone)):finQ},
  {h:'Contract',g:'contract',f:r=>r.fin?.contract_status||'Not recorded',c:r=>`${esc(r.fin?.contract_status||'—')}<span class="days nm">${r.fin?.contract_signed_date?fmtDate(r.fin.contract_signed_date):''}</span>`},
  {h:'Sale engineer',g:'contract',f:r=>r.assigned_to?staffName(r.assigned_to):'Not assigned',c:r=>`<span class="nm">${esc(staffName(r.assigned_to))}</span>`},
  {h:'Balance',g:'money',c:r=>{const b=finBal(r);return `<b class="${b>0.005?'overdue':''}">${fmtMoney(b)}</b>${finClosed(r)?`<span class="days">${fmtMoney(finClosed(r))} closed by admin</span>`:''}`;}},
  {h:'Paid',g:'money',c:r=>`${fmtMoney(finPaid(r))}<span class="days">${r.payments.length} payment${r.payments.length===1?'':'s'}</span>`},
  {h:'Total due',g:'money',c:r=>fmtMoney(finDue(r))},
  {h:'Expected date',g:'exp',cls:'nowrap',f:r=>{const e=finNextExp(r);return e?monthName(e.expected_on.slice(0,7)):'Nothing promised';},
    c:r=>{const e=finNextExp(r);return e?`<b class="${finExpWord(r)==='passed'?'amber':''}">${fmtDate(e.expected_on)}</b>`:finQ;}},
  {h:'Expected amount',g:'exp',cls:'nowrap',c:r=>finNextExp(r)?`<b>${fmtMoney(finNextAmt(r))}</b>${finExpAhead(r)>Math.max(0,finBal(r))+0.005?'<span class="days planover" title="Expected is more than still owed">over owed</span>':''}`:finQ},
  {h:'Follow-up',g:'follow',cls:'nowrap',f:r=>!r.fin?.follow_up_date?'No date set':finFollowDue(r)?'Due now':'Later',
    c:r=>r.fin?.follow_up_date?`<b class="${finFollowDue(r)?'overdue':''}">${fmtDate(r.fin.follow_up_date)}</b>`:'—'},
  {h:'Remark',g:'rem',cls:'rem',c:r=>(r.fin?.finance_remark?`<span class="clamp" title="${esc(r.fin.finance_remark)}">${esc(r.fin.finance_remark)}</span>`:finQ)+(r.fin?.payment_term?`<span class="days">${esc(r.fin.payment_term)}</span>`:'')}
];
const FIN_PAYCOLS=[
  {h:'Date',g:'pay',cls:'nowrap',f:p=>monthName(localDay(p.paid_on).slice(0,7)),c:p=>fmtDate(p.paid_on)},
  {h:'Amount',g:'pay',cls:'numcell',c:p=>`<b>${fmtMoney(p.amount_usd)}</b>`},
  {h:'Other fee',g:'pay',c:p=>Number(p.other_fee_usd||0)?fmtMoney(p.other_fee_usd):finQ},
  {h:'Type of account',g:'contract',f:p=>p.lead.fin?.account_type||'Not set',c:p=>p.lead.fin?.account_type?esc(p.lead.fin.account_type):finQ},
  {h:'Sale engineer',g:'contract',f:p=>p.lead.assigned_to?staffName(p.lead.assigned_to):'Not assigned',c:p=>`<span class="nm">${esc(staffName(p.lead.assigned_to))}</span>`},
  {h:'Note',g:'rem',c:p=>`${esc(p.note||'')}${p.other_fee_note?`<span class="days">fee: ${esc(p.other_fee_note)}</span>`:''}`},
  {h:'Remark',g:'rem',cls:'rem',c:p=>p.lead.fin?.finance_remark?esc(p.lead.fin.finance_remark):finQ}
];
const finCols=()=>FINSCOPE==='pay'?FIN_PAYCOLS:FIN_DEALCOLS;
function finColFiltered(rows,cols,skip){
  cols.forEach(c=>{const v=FCF[c.h];if(c.h===skip||!c.f||!v||!v.length)return;const w=new Set(v);rows=rows.filter(r=>w.has(c.f(r)));});
  return rows;
}
function finColOpen(ev,h){
  const col=finCols().find(c=>c.h===h), saved=FCF[h];
  FCF[h]=[];
  const base=FINSCOPE==='pay'?allPayments():filteredFin();
  FCF[h]=saved;
  const cnt={};finColFiltered(base,finCols(),h).forEach(r=>{const v=col.f(r);cnt[v]=(cnt[v]||0)+1;});
  hfOpen(ev,{title:h,values:Object.keys(cnt).sort().map(v=>[v,cnt[v]]),selected:FCF[h]||[],apply:sel=>{FCF[h]=sel;FINPAGE=0;drawFinance();}});
}
const finKey=()=>'fingroups:'+(ME&&ME.id);
const finNoKey=()=>'finno:'+(ME&&ME.id);
function finHidden(){try{return JSON.parse(localStorage.getItem(finKey())||'[]');}catch(e){return [];}}
function finToggle(g){const h=new Set(finHidden());h.has(g)?h.delete(g):h.add(g);
  try{localStorage.setItem(finKey(),JSON.stringify([...h]));}catch(e){}drawFinance();}
function finNoOn(){try{const v=localStorage.getItem(finNoKey());if(v!=null)return v==='1';}catch(e){}return ME.role==='admin';}
function finNoToggle(){const on=!finNoOn();try{localStorage.setItem(finNoKey(),on?'1':'0');}catch(e){}drawFinance();}
function finSync(el){const o=el.id==='fintop'?$('finwrap'):$('fintop');if(o&&o.scrollLeft!==el.scrollLeft)o.scrollLeft=el.scrollLeft;}
function finTable(rows,cols,groups,idOf,leadOf,empty,foot){
  const hide=new Set(finHidden()), no=finNoOn();
  $('finchips').innerHTML=groups.map(([g,l,k])=>`<button class="${hide.has(g)?'':'on'} srg-${k}" aria-pressed="${!hide.has(g)}" onclick="finToggle('${g}')"><i></i>${l}</button>`).join('')
    +`<button class="${no?'on':''} srg-pin" aria-pressed="${no}" onclick="finNoToggle()"><i></i>No</button>`;
  const w=$('finwrap'), top=$('fintop');
  if(!rows.length){w.innerHTML=empty;top.style.display='none';$('finfoot').innerHTML=foot;return;}
  const pages=Math.ceil(rows.length/FIN_PAGE);if(FINPAGE>=pages)FINPAGE=0;
  const from=FINPAGE*FIN_PAGE, part=rows.slice(from,from+FIN_PAGE), show=cols.filter(c=>!hide.has(c.g));
  const runs=[];show.forEach(c=>{const L=runs[runs.length-1];if(L&&L.g===c.g)L.n++;else runs.push({g:c.g,n:1});});
  const name=g=>groups.find(x=>x[0]===g);
  const pin=(n,x)=>`srpin srpin${n}${x?' '+x:''}`;
  const head=c=>`<th>${c.f?hfHead(c.h,(FCF[c.h]||[]).length>0,`finColOpen(event,'${c.h}')`):esc(c.h)}</th>`;
  w.innerHTML=`<table class="table-compact fintable srtable lgtable${no?'':' nono'}"><thead>
    <tr class="srband"><th colspan="${no?3:2}" class="srg-pin srpin srpin0"></th>${runs.map(x=>`<th colspan="${x.n}" class="srg-${name(x.g)[2]}">${esc(name(x.g)[1])}</th>`).join('')}</tr>
    <tr>${no?`<th class="${pin(0)}">No</th>`:''}<th class="${pin(1)}">Ref ID</th><th class="${pin(2)}">Customer</th>${show.map(head).join('')}</tr></thead><tbody>`
    +part.map((r,i)=>{const l=leadOf(r);return `<tr class="rowlink" onclick="openFinance('${idOf(r)}')">${no?`<td class="${pin(0)}">${from+i+1}</td>`:''}
      <td class="${pin(1,'refid')}">${esc(l.ref_id||'—')}</td><td class="${pin(2,'cust')}"><b>${esc(l.customer_name)}</b></td>
      ${show.map(c=>`<td${c.cls?` class="${c.cls}"`:''}>${c.c(r)}</td>`).join('')}</tr>`;}).join('')+`</tbody></table>`;
  $('finfoot').innerHTML=(pages>1?`<div class="toolbar" style="margin-top:10px"><button class="btn-line" ${FINPAGE?'':'disabled'} onclick="FINPAGE--;drawFinance()">Previous</button>
    <span class="days">${from+1}–${from+part.length} of ${rows.length}</span><button class="btn-line" ${FINPAGE<pages-1?'':'disabled'} onclick="FINPAGE++;drawFinance()">Next</button></div>`:'')+foot;
  w.onscroll=()=>finSync(w);
  requestAnimationFrame(()=>{top.firstElementChild.style.width=w.scrollWidth+'px';top.style.display=w.scrollWidth>w.clientWidth?'':'none';});
}
function drawFinance(){
  if(FINSCOPE==='pay')return drawPayments();
  const rows=filteredFin();
  const all=FINROWS.filter(finInScope);
  const novalue=FINSCOPE==='owing'?FINROWS.filter(finNoValue):[];
  const nvNote=novalue.length?`<p class="days" style="margin:0;padding:10px 12px">${novalue.length} won deal${novalue.length===1?'':'s'} with no sale value, not listed: ${novalue.map(r=>`<a style="cursor:pointer;text-decoration:underline" onclick="openFinance('${r.id}')">${esc(r.customer_name)}</a>`).join(', ')}</p>`:'';
  const empty=finFiltered()
    ?blank('No matches','No deal fits the current search and filters. Clear them to see everything.')
    :FINSCOPE==='paid'?blank('Nothing settled yet','Deals move here once the balance reaches zero.')
    :blank('Nothing outstanding','Every won deal has been paid in full.');
  /* the figures above count the whole list, so when a filter is on, say what
     is actually on screen rather than letting the two disagree in silence */
  $('finnote').innerHTML=finFiltered()
    ? `<p class="days" style="margin:0 0 8px">Showing ${rows.length} of ${all.length} deals · ${fmtMoney(rows.reduce((a,r)=>a+finBal(r),0))} outstanding in this selection</p>`
    : '';
  finTable(rows,FIN_DEALCOLS,FIN_DEALGROUPS,r=>r.id,r=>r,empty,nvNote);
}

function openFinance(id){
  const r=FINROWS.find(x=>x.id===id); if(!r)return;
  FINROW=r;
  const f=r.fin||{}, paid=finPaid(r), due=finDue(r);
  $('lead-modal').innerHTML=`
    <h2>${esc(r.customer_name)} <span class="refid">${esc(r.ref_id||'')}</span></h2>
    <div class="sub">${esc(staffName(r.assigned_to))} · ${esc(r.lead_channel||'—')} · received ${fmtDate(r.created_at)} · Close Won ${fmtDate(r.stage_entered_at)}</div>

    ${siteSpec(r,true)}

    <div class="section sec-sales"><h4>Deal</h4>
      <div class="grid3">
        <div><label>System</label><input value="${esc(sysLine(r))}" disabled></div>
        <div><label>Sale value recorded at closing</label><input value="${fmtMoney(r.final_sale_usd)}" disabled></div>
        <div><label>Site</label><input value="${esc([r.site_address,r.commune,r.district,r.province||r.city_province].filter(Boolean).join(', ')||'—')}" disabled></div>
      </div>
    </div>

    <div class="section sec-fin"><h4>Contract</h4>
      <div class="grid3">
        <div><label>Contract status</label><select id="f-status">${optList(CONTRACT_STATUS,f.contract_status)}</select></div>
        <div><label>Date signed</label><input id="f-signed" type="date" value="${f.contract_signed_date||''}"></div>
        <div><label>Contract total (USD)</label><input id="f-total" value="${fmtMoney(finContract(r))}" disabled title="The sale value at closing, plus anything additional"></div>
        <div><label>Interest (USD)</label>${numBox('f-int',f.interest_usd,{money:1,then:'finIntNow()',attrs:'placeholder="Only on a loan"'})}</div>
        <div><label>VAT (USD)</label>${numBox('f-vat',f.vat_usd,{money:1,then:'finIntNow()',attrs:'placeholder="Only if charged"'})}</div>
        <div><label>Customer pays (USD)</label><input id="f-withint" value="${fmtMoney(finWithInterest(r))}" disabled></div>
        <div><label>Additional (USD)</label>${numBox('f-extra',f.contract_extra_usd,{money:1,then:'finTotal()',attrs:'placeholder="Only if there is more"'})}</div>
        <div style="grid-column:2/-1"><label>What it is for</label><input id="f-extranote" value="${esc(f.contract_extra_note||'')}" placeholder="Optional"></div>
        <div><label>Type of account</label><select id="f-acct">${optList(ACCOUNT_TYPES,f.account_type)}</select></div>
        <div style="grid-column:2/-1"><label>Payment term</label><input id="f-term" value="${esc(f.payment_term||'')}" placeholder="50% deposit, 50% on completion"></div>
        <!-- who lent the money (19 Oct 2026): the database rings the bell when a loan deal reaches $0 -->
        <div><label>Payment</label><select id="f-loan" onchange="document.querySelectorAll('.f-hanbox').forEach(e=>e.style.display=this.value?'':'none')"><option value="" ${f.loan_from?'':'selected'}>Pay in full</option>${['Company','Han'].map(v=>`<option value="${v}" ${f.loan_from===v?'selected':''}>${LOAN_WORD[v]}</option>`).join('')}</select></div>
        <div class="f-hanbox" ${f.loan_from?'':'style="display:none"'}><label>Loan amount (USD)</label>${numBox('f-loanamt',f.loan_amount_usd,{money:1})}</div>
        <div class="f-hanbox" ${f.loan_from?'':'style="display:none"'}><label>Monthly payment (USD)</label>${numBox('f-loanmon',f.loan_monthly_usd,{money:1})}</div>
        <div class="f-hanbox" ${f.loan_from?'':'style="display:none"'}><label>End date</label><input id="f-loanend" type="date" value="${f.loan_end_date||''}"></div>
        ${finLoanOff(r)}
        <div style="grid-column:1/-1"><label>Remark</label><textarea id="f-remark" rows="2" placeholder="Anything worth knowing about this contract">${esc(f.finance_remark||'')}</textarea></div>
      </div>
      <div class="modal-actions"><button class="btn-sun" onclick="saveFinance('${r.id}')">Save contract</button></div>
    </div>

    <div class="section sec-fin"><h4>Record a payment</h4>
      <div class="grid3">
        <div><label>Date</label><input id="p-date" type="date"></div>
        <div><label>Amount (USD)</label>${numBox('p-amt','',{money:1})}</div>
        <div><label>Note</label><input id="p-note" placeholder="Deposit, second instalment…"></div>
        <div><label>Other fee (USD)</label>${numBox('p-fee','',{money:1,attrs:'placeholder="Only if there is one"'})}</div>
        <div style="grid-column:2/-1"><label>What the fee is for</label><input id="p-feenote" placeholder="Extra battery, longer cable run…"></div>
      </div>
      <div class="modal-actions"><button class="btn-sun" onclick="addPayment('${r.id}')">Add payment</button></div>
    </div>

    <div class="section sec-fin"><h4>Payments (${r.payments.length})</h4>
      ${r.payments.length?`<div class="tablewrap"><table class="table-compact"><thead><tr>
        <th style="width:34px">#</th><th style="width:120px">Date</th><th style="width:100px">Amount</th>
        <th style="width:100px">Other fee</th><th style="width:110px">Still owing after</th>
        <th>Note</th><th style="width:86px"></th></tr></thead><tbody>`
        +(()=>{
          /* a running balance turns three separate figures into a story: what
             was left to pay the moment each one landed */
          let run=0;
          return r.payments.map((p,i)=>{
            run+=Number(p.amount_usd||0);
            const left=due-run;
            return `<tr>
              <td>${i+1}</td><td class="nowrap">${fmtDate(p.paid_on)}${p.count_month?`<span class="days">counted in ${esc(monthName(p.count_month.slice(0,7)))}${ME.role==='admin'?` · <a class="lnk" onclick="setCountMonth('${p.id}','','${r.id}')">undo</a>`:''}</span>`:''}</td>
              <td><b>${fmtMoney(p.amount_usd)}</b></td>
              <td>${Number(p.other_fee_usd||0)?fmtMoney(p.other_fee_usd):'<span class="quiet">—</span>'}</td>
              <td class="nowrap ${left<=0?'':'overdue'}">${left<=0?'<span class="mark mark-done">settled</span>':fmtMoney(left)}</td>
              <td>${esc(p.note||'')}${p.other_fee_note?`<span class="days">fee: ${esc(p.other_fee_note)}</span>`:''}</td>
              <td class="nowrap" style="text-align:right">${ME.role==='admin'&&!p.count_month?`<a class="lnk cmlink" onclick="cmEdit(this,'${p.id}','${r.id}')">Count in other month</a> `:''}<button class="btn-mini" onclick="deletePayment('${p.id}','${r.id}')">Remove</button></td>
            </tr>`;}).join('');
        })()+`</tbody></table></div>`
        :'<p style="font-size:13px;color:var(--ink-soft);margin:6px 0">No payments recorded.</p>'}
    </div>

    <!-- what the customer has promised to pay and when: one row, or one per
         instalment. Admin keys it in; the Management dashboard adds up the
         rows dated this month. -->
    <div class="section sec-fin"><h4>Expected payments (${r.expected.length})</h4>
      ${finExpOver(r)}
      ${r.expected.length?`<div class="tablewrap"><table class="table-compact"><thead><tr>
        <th style="width:120px">Expected on</th><th style="width:110px">Amount</th><th>Note</th>
        ${ME.role==='admin'?'<th style="width:150px"></th>':''}</tr></thead><tbody>
        ${r.expected.map(p=>`<tr id="exp-${p.id}">
          <td class="nowrap ${p.expected_on<localDay(new Date())?'overdue':''}">${fmtDate(p.expected_on)}</td>
          <td><b>${fmtMoney(p.amount_usd)}</b></td><td>${esc(p.note||'')}</td>
          ${ME.role==='admin'?`<td class="nowrap" style="text-align:right"><button class="btn-mini" onclick="editExpected('${p.id}','${r.id}')">Edit</button> <button class="btn-mini" onclick="deleteExpected('${p.id}')">Remove</button></td>`:''}
        </tr>`).join('')}</tbody></table></div>`
        :'<p style="font-size:13px;color:var(--ink-soft);margin:6px 0">Nothing expected yet.</p>'}
      ${ME.role==='admin'?`<div class="grid3" style="margin-top:10px">
        <div><label>Expected on</label><input id="e-date" type="date"></div>
        <div><label>Amount (USD)</label>${numBox('e-amt','',{money:1})}</div>
        <div><label>Note</label><input id="e-note" placeholder="Second instalment…"></div>
      </div>
      <div class="modal-actions"><button class="btn-sun" onclick="addExpected('${r.id}')">Add expected payment</button></div>`:''}
    </div>

    <div class="section sec-fin"><h4>Delivery and installation</h4>
      <div class="grid2">
        <div><label>Planned by the site engineer</label><input value="${r.delivery_date?fmtDate(r.delivery_date):'not set'}" disabled></div>
        <div><label>Arrived at the customer</label><input value="${r.delivery_confirmed_at?fmtDT(r.delivery_confirmed_at):'not confirmed yet'}" disabled></div>
        <div><label>Installation finished</label><input value="${r.installation_confirmed_at?fmtDT(r.installation_confirmed_at)+' · '+staffName(r.installation_confirmed_by):'not confirmed yet'}" disabled></div>
        <div style="align-self:end;display:flex;gap:8px;flex-wrap:wrap">
          ${!r.delivery_confirmed_at?`<button class="btn-line" onclick="confirmArrived('${r.id}',${JSON.stringify(r.customer_name||'')})">Confirm it arrived</button>`:''}
          ${!r.installation_confirmed_at?`<button class="btn-line" onclick="confirmInstalled('${r.id}',${JSON.stringify(r.customer_name||'')})">Confirm install finished</button>`:''}
        </div>
      </div>
    </div>

    <div class="section sec-fin"><h4>Next follow-up</h4>
      <div class="grid3">
        <div><label>Date</label><input id="f-follow" type="date" value="${f.follow_up_date||''}"></div>
        <div style="align-self:end"><button class="btn-sun" onclick="saveFollowUp('${r.id}')">Save date</button></div>
        <div style="align-self:end"><button class="btn-line" onclick="skipFollowUp('${r.id}')">Skip a month</button></div>
        <div style="grid-column:1/-1"><span class="days">Recording a payment moves this on a month by itself.</span></div>
      </div>
    </div>

    <div class="section sec-fin"><h4>Balance</h4>
      <div class="grid3">
        <div><label>Total due</label><input value="${fmtMoney(due)}" disabled></div>
        <div><label>Paid</label><input value="${fmtMoney(paid)}" disabled></div>
        <div><label>Outstanding</label><input value="${fmtMoney(finBal(r))}" disabled></div>
      </div>
      ${finCloseLine(r)}
    </div>

    <div class="modal-actions"><button class="btn-line" onclick="closeLead()">Close</button></div>`;
  $('lead-overlay').classList.add('open');finWhy(r.id);
}
/* Close balance (client, 25 Dec 2026): admin closes what the company will not
   receive. The database refuses anyone else, and keeps the reason in a table
   only admin reads. */
function finCloseLine(r){
  const admin=ME.role==='admin'&&!ME.viewer,f=r.fin||{};
  if(finClosed(r)>0)return `<div class="closedline"><div><b>Balance closed by admin</b> · ${fmtMoney(finClosed(r))}${f.closed_at?' · '+esc(fmtDate(f.closed_at)):''}<div class="days" id="fin-why"></div></div>
    ${admin?`<button class="btn-line" onclick="finReopen('${r.id}')">Undo</button>`:''}</div>`;
  return admin&&finBal(r)>0.005?`<div class="modal-actions"><button class="btn-line" onclick="finCloseAsk('${r.id}')">Close balance</button></div>`:'';
}
async function finWhy(id){
  if(ME.role!=='admin'||ME.viewer||!$('fin-why'))return;
  const {data}=await sb.from('balance_close_reasons').select('reason').eq('lead_id',id).maybeSingle();
  if(data&&$('fin-why')&&FINROW&&FINROW.id===id)$('fin-why').textContent=data.reason;
}
function finCloseAsk(id){
  const r=FINROWS.find(x=>x.id===id);if(!r)return;
  const amt=Math.round(finLeft(r)*100)/100;
  const box=document.createElement('div');box.className='planback';
  box.innerHTML=`<div class="planbox" role="dialog" aria-modal="true" aria-label="Close balance">
    <h3>Close balance</h3><div class="sub">${esc(r.customer_name)} · ${esc(r.ref_id||'')}</div>
    <div class="closesum"><span>Will not be received</span><b>${fmtMoney(amt)}</b></div>
    <label for="cb-why">Reason (optional, only admin sees it)</label><textarea id="cb-why" rows="2"></textarea>
    <div class="planfoot"><button type="button" class="btn-line" id="cb-x">Cancel</button><button type="button" class="btn-sun" id="cb-ok">Close balance</button></div></div>`;
  document.body.appendChild(box);
  const close=planEsc(box,()=>{});
  $('cb-x').onclick=()=>close(null);
  $('cb-ok').onclick=async()=>{
    const why_=$('cb-why').value.trim();$('cb-ok').disabled=true;
    const {error}=await sb.from('lead_finance').upsert({lead_id:id,closed_usd:amt,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
    if(error){$('cb-ok').disabled=false;toast('Could not close it. '+why(error));console.error(error);return;}
    let re=null;
    if(why_)re=(await sb.from('balance_close_reasons').upsert({lead_id:id,reason:why_,created_by:ME.id},{onConflict:'lead_id'})).error;
    else await sb.from('balance_close_reasons').delete().eq('lead_id',id);
    await logActivity(id,'edit',null,null,'Balance closed by admin: '+fmtMoney(amt));
    close(null);toast(re?'Balance closed, but the reason did not save':'Balance closed');closeLead();renderFinance();
  };
  $('cb-why').focus();
}
async function finReopen(id){
  if(!confirm('Open this balance again?\n\nThe deal goes back to Still owing.'))return;
  const {error}=await sb.from('lead_finance').update({closed_usd:null,updated_by:ME.id,updated_at:new Date().toISOString()}).eq('lead_id',id);
  if(error){toast('Could not undo it. '+why(error));return;}
  await sb.from('balance_close_reasons').delete().eq('lead_id',id);
  await logActivity(id,'edit',null,null,'Balance opened again');
  toast('Balance opened again');closeLead();renderFinance();
}
/* Han personal account: the customer repays Han, which the system never sees,
   so admin says when it is done. The database rings the bell (25 Dec 2026). */
function finLoanOff(r){
  const f=r.fin||{};if(f.loan_from!=='Han')return '';
  const admin=ME.role==='admin'&&!ME.viewer;
  return `<div class="f-hanbox loanoff"><label>Loan with Han</label>${f.loan_off_on
    ?`<div class="loanline paid">Paid off ${esc(fmtDate(f.loan_off_on))}${admin?` <button type="button" class="btn-mini" onclick="finLoanOffSet('${r.id}',false)">Undo</button>`:''}</div>`
    :admin?`<button type="button" class="btn-line" onclick="finLoanOffSet('${r.id}',true)">Loan paid off</button>`:'<div class="loanline">Running</div>'}</div>`;
}
async function finLoanOffSet(id,on){
  const r=FINROWS.find(x=>x.id===id);if(!r)return;
  if(!confirm(on?'Mark the loan of '+(r.customer_name||'this customer')+' as paid off?\n\nEveryone is told now to return the collateral.':'Undo Loan paid off?\n\nThe loan shows as running again.'))return;
  const {error}=await sb.from('lead_finance').update({loan_off_on:on?localDay(new Date()):null,updated_by:ME.id,updated_at:new Date().toISOString()}).eq('lead_id',id);
  if(error){toast('Could not save. '+why(error));return;}
  await logActivity(id,'edit',null,null,on?'Loan marked paid off':'Loan paid off undone');
  toast(on?'Loan paid off. Everyone has been told.':'Loan is running again');closeLead();renderFinance();
}
/* the read-only Contract + interest follows the boxes as they are typed */
function finIntNow(){const t=$('f-withint');if(!t)return;
  t.value=fmtMoney(finTotalNow()+Number(normNum($('f-int').value)||0)+Number(normNum($('f-vat').value)||0));}
async function saveFinance(id){
  const row={lead_id:id,
    contract_status:$('f-status').value||null,
    contract_signed_date:$('f-signed').value||null,
    contract_total_usd:finTotalNow(),
    contract_extra_usd:$('f-extra').value||null,
    contract_extra_note:$('f-extranote').value.trim()||null,
    account_type:$('f-acct').value||null,
    payment_term:$('f-term').value.trim()||null,
    interest_usd:normNum($('f-int').value)||null,
    vat_usd:normNum($('f-vat').value)||null,
    loan_from:$('f-loan').value||null,
    loan_amount_usd:$('f-loan').value?(normNum($('f-loanamt').value)||null):null,
    loan_monthly_usd:$('f-loan').value?(normNum($('f-loanmon').value)||null):null,
    loan_end_date:$('f-loan').value?($('f-loanend').value||null):null,
    finance_remark:$('f-remark').value.trim()||null,
    follow_up_date:$('f-follow').value||null,
    updated_by:ME.id,updated_at:new Date().toISOString()};
  const {error}=await sb.from('lead_finance').upsert(row,{onConflict:'lead_id'});
  if(error){toast('Could not save the contract. '+why(error));console.error(error);return;}
  toast('Contract saved');closeLead();renderFinance();
}
/* whoever is standing there when the goods land confirms it, and everyone
   hears about it — this used to be admin only, which meant the person who
   actually saw the delivery had to go and find someone */
async function confirmArrived(id,name){
  const {error}=await sb.from('leads').update({delivery_confirmed_at:new Date().toISOString()}).eq('id',id);
  if(error){toast('Could not confirm it. '+why(error));console.error(error);return;}
  await notify('delivered',id,`Delivered: ${name||'a customer'} received their system`);
  await logActivity(id,'edit',null,null,'Delivery confirmed as arrived');
  toast('Delivery confirmed');closeLead();go(VIEW);
}
/* the install being finished is what finance are waiting on to chase the last
   payment, so it is a company-wide notification like the delivery */
async function confirmInstalled(id,name){
  if(!confirm('Confirm the installation is finished?\n\nEveryone is notified, and it cannot be undone from the app.'))return;
  const {error}=await sb.from('leads').update({
    installation_confirmed_at:new Date().toISOString(),
    installation_confirmed_by:ME.id}).eq('id',id);
  if(error){toast('Could not confirm it. '+why(error));console.error(error);return;}
  await notify('installed',id,`Installation finished: ${name||'a customer'}, confirmed by ${staffName(ME.id)}`);
  await logActivity(id,'edit',null,null,'Installation confirmed as finished');
  toast('Installation confirmed');closeLead();go(VIEW);
}
/* The date had no save of its own: it was written by Save contract, three
   sections above and named for something else, so finance typed a date, found
   nothing to press and lost it on closing. */
async function saveFollowUp(id){
  const {error}=await sb.from('lead_finance')
    .upsert({lead_id:id,follow_up_date:$('f-follow').value||null,
             updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
  if(error){toast('Could not save the date. '+why(error));console.error(error);return;}
  toast($('f-follow').value?'Follow-up set for '+fmtDate($('f-follow').value):'Follow-up cleared');
  closeLead();renderFinance();
}
/* the customer paid ahead, so this month's follow-up is not needed */
async function skipFollowUp(id){
  const cur=$('f-follow').value;
  if(!cur){toast('Set a follow-up date first');return;}
  const next=addMonths(cur,1);
  const {error}=await sb.from('lead_finance')
    .upsert({lead_id:id,follow_up_date:next,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
  if(error){toast('Could not move the follow-up');console.error(error);return;}
  toast('Follow-up moved to '+fmtDate(next));closeLead();renderFinance();
}
/* which month the reports count a payment in; blank = the month it was paid.
   The paid date itself is never changed (Kevin, 5 Oct 2026). */
/* count a payment in another month's reports, for the rare payment
   management wants moved; the paid date never changes (Kevin, 5 Oct 2026).
   Hidden behind a link so an ordinary row looks as it always did. */
function cmEdit(el,pid,leadId){
  const now=new Date(), y=now.getFullYear(), m=now.getMonth();
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  el.outerHTML=`<span class="cmedit"><select id="cm-m-${pid}">${months.map((n,i)=>`<option value="${String(i+1).padStart(2,'0')}" ${i===(m+11)%12?'selected':''}>${n}</option>`).join('')}</select>
    <select id="cm-y-${pid}">${[y-1,y,y+1].map(v=>`<option ${v===(m===0?y-1:y)?'selected':''}>${v}</option>`).join('')}</select>
    <button class="btn-mini" onclick="setCountMonth('${pid}',$('cm-y-${pid}').value+'-'+$('cm-m-${pid}').value,'${leadId}')">Save</button>
    <a class="lnk" onclick="openFinance('${leadId}')">Cancel</a></span> `;
}
async function setCountMonth(pid,v,leadId){
  const {error}=await sb.from('lead_payments').update({count_month:v?v+'-01':null}).eq('id',pid);
  if(error){toast('Could not save. '+why(error));console.error(error);return;}
  toast(v?'Counted in '+monthName(v)+' in reports':'Counted in the month paid');
  if(leadId)openFinance(leadId);
}
async function addPayment(id){
  const amt=$('p-amt').value;
  if(!amt){toast('Enter the amount');return;}
  /* the fee is optional: most payments carry none */
  const {error}=await sb.from('lead_payments').insert({lead_id:id,
    paid_on:$('p-date').value||null,amount_usd:amt,
    other_fee_usd:$('p-fee').value||null,
    other_fee_note:$('p-feenote').value.trim()||null,
    note:$('p-note').value.trim()||null,created_by:ME.id});
  if(error){toast('Could not add the payment. '+why(error));console.error(error);return;}
  /* this month is settled, so the follow-up rolls to the same day next month */
  const cur=$('f-follow')?$('f-follow').value:'';
  if(cur)await sb.from('lead_finance')
    .upsert({lead_id:id,follow_up_date:addMonths(cur,1),updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
  toast('Payment added');closeLead();renderFinance();
}
/* promised payments still to come against what is still owed: more is
   allowed, but flagged in red (client, 18 Dec 2026). Still to come = this
   month's unpaid promises (carried ones included) plus every later month's. */
function finExpAhead(r){
  if(finClosedDone(r))return 0;
  const m=localDay(new Date()).slice(0,7);
  return finExpLeft(r)+(r.expected||[]).filter(e=>(e.expected_on||'').slice(0,7)>m).reduce((a,e)=>a+Number(e.amount_usd||0),0);
}
function finExpOver(r){
  const owe=Math.max(0,finBal(r)),ex=finExpAhead(r);
  return ex>owe+0.005?`<div class="planover">Expected ${fmtMoney(ex)} is ${fmtMoney(ex-owe)} more than the ${fmtMoney(owe)} still owed</div>`:'';
}
async function addExpected(id){
  if(!$('e-date').value){needField('e-date','Pick the date it is expected');return;}
  if(!Number($('e-amt').value)){needField('e-amt','Enter the amount');return;}
  const {error}=await sb.from('lead_expected_payments').insert({lead_id:id,
    expected_on:$('e-date').value,amount_usd:$('e-amt').value,
    note:$('e-note').value.trim()||null,created_by:ME.id});
  if(error){toast('Could not add it. '+why(error));console.error(error);return;}
  toast('Expected payment added');closeLead();renderFinance();
}
/* the promise corrected in place (client, 30 Dec 2026): date, amount, note.
   It keeps the moment it was first keyed in, so a payment made since still
   comes off it (expStill). */
function editExpected(eid,leadId){
  const r=FINROWS.find(x=>x.id===leadId),p=r&&r.expected.find(x=>x.id===eid),tr=$('exp-'+eid);if(!p||!tr)return;
  tr.classList.add('expedit');
  tr.innerHTML=`<td colspan="4"><div class="grid3">
      <div><label for="ee-date-${eid}">Expected on</label><input id="ee-date-${eid}" type="date" value="${esc(p.expected_on||'')}"></div>
      <div><label for="ee-amt-${eid}">Amount (USD)</label>${numBox('ee-amt-'+eid,p.amount_usd,{money:1})}</div>
      <div><label for="ee-note-${eid}">Note</label><input id="ee-note-${eid}" value="${esc(p.note||'')}"></div></div>
    <div class="expbtns"><button class="btn-line" onclick="openFinance('${leadId}')">Cancel</button><button class="btn-sun" onclick="saveExpected('${eid}','${leadId}',this)">Save</button></div></td>`;
  $('ee-amt-'+eid).focus();
}
async function saveExpected(eid,leadId,btn){
  const on=$('ee-date-'+eid).value,amt=Number(normNum($('ee-amt-'+eid).value));
  if(!on){needField('ee-date-'+eid,'Pick the date it is expected');return;}
  if(!(amt>0)){needField('ee-amt-'+eid,'Enter the amount');return;}
  btn.disabled=true;
  const {data,error}=await sb.from('lead_expected_payments').update({expected_on:on,amount_usd:amt,note:$('ee-note-'+eid).value.trim()||null}).eq('id',eid).select('id');
  if(error||!data||!data.length){btn.disabled=false;toast('Could not save it. '+(error?why(error):'Only admin can change it.'));return;}
  toast('Expected payment saved');await renderFinance();openFinance(leadId);
}
async function deleteExpected(eid){
  if(!confirm('Remove this expected payment?'))return;
  const {error}=await sb.from('lead_expected_payments').delete().eq('id',eid);
  if(error){toast('Could not remove it. '+why(error));return;}
  toast('Expected payment removed');closeLead();renderFinance();
}
async function deletePayment(pid,leadId){
  if(!confirm('Remove this payment?'))return;
  const {error}=await sb.from('lead_payments').delete().eq('id',pid);
  if(error){toast('Could not remove it');return;}
  toast('Payment removed');closeLead();renderFinance();
}
function exportFinance(){
  downloadCSV('finance',['Ref ID','Customer','Close Won month','Received','Sale engineer',
    'Channel','Sub-channel','System type','Panel kWp','Inverter total kW',
    'Sale value (USD)','Contract total (USD)','Interest (USD)','VAT (USD)','Customer pays (USD)','Contract status','Date signed',
    'Type of account','Payment term','Payment','Loan amount (USD)','Monthly payment (USD)','Loan end date','Remark','Next follow-up',
    'Other fees (USD)','What the fees were for',
    'Payments','Paid (USD)','Total due (USD)','Balance closed (USD)','Outstanding (USD)','Next expected date','Next expected (USD)'],
    filteredFin().map(r=>[r.ref_id,r.customer_name,
      r.stage_entered_at?localDay(r.stage_entered_at).slice(0,7):'',
      localDay(r.created_at),staffName(r.assigned_to),
      r.lead_channel,r.lead_sub_channel,r.system_type,r.panel_kwp,r.inverter_kw_total,
      r.final_sale_usd,r.fin?.contract_total_usd,Number(r.fin?.interest_usd||0)||'',finVat(r)||'',finWithInterest(r),r.fin?.contract_status,r.fin?.contract_signed_date,
      r.fin?.account_type,r.fin?.payment_term,(LOAN_WORD[r.fin?.loan_from]||'Pay in full'),
      r.fin?.loan_from?Number(r.fin.loan_amount_usd||0):'',r.fin?.loan_from?Number(r.fin.loan_monthly_usd||0):'',r.fin?.loan_from?(r.fin.loan_end_date||''):'',
      r.fin?.finance_remark,
      r.fin?.follow_up_date,finFees(r)||'',
      (r.payments||[]).map(p=>p.other_fee_note).filter(Boolean).join('; '),
      r.payments.length,finPaid(r),finDue(r),finClosed(r)||'',finBal(r),
      finNextExp(r)?.expected_on||'',finNextExp(r)?finNextAmt(r):'']));
}
