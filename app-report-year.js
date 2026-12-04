/* ---------------- YEARLY (3 Dec 2026) ----------------
   One calendar year, month by month. Each month is counted by mgmtCompute, the
   same function the Management board and Compare draw from, so a month here
   reads exactly what the board reads for that month. Months still to come are
   left blank, never 0. Manager and admin. */
let YEARPICK='';

function yearOptions(){
  const now=new Date().getFullYear(), out=[];
  for(let y=now;y>=2025;y--)out.push(String(y));
  return out;
}
function setYearPick(v){YEARPICK=v;renderReports();}

async function renderYearReport(){
  if(!['manager','admin'].includes(ME.role)){
    $('main').innerHTML=blank('Not your report','Yearly is for the manager and admin.');return;}
  if(!YEARPICK)YEARPICK=String(new Date().getFullYear());
  const gen=NAVGEN;ZOOMS=[];XREG=[];XPEND=[];
  const y=YEARPICK, thisM=localDay(new Date()).slice(0,7);
  const months=Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0'));
  const live=months.filter(m=>m<=thisM);
  const last=m=>{const [a,b]=m.split('-').map(Number);return localDay(new Date(a,b,0));};
  const F=await Promise.all(live.map(m=>mgmtCompute('custom',[m+'-01',last(m)],monthName(m))));
  if(gen!==NAVGEN)return;
  const cash=repCash;
  /* contract value of every deal won in the month, held by someone or not -
     the board's per-person pie leaves an unassigned deal out */
  const wonIds=[...new Set(F.flatMap(f=>f.wonSet.map(l=>l.id)))];
  const [fins,sales]=wonIds.length?await Promise.all([
    repByIds(()=>sb.from('lead_finance').select('lead_id,contract_total_usd,interest_usd,vat_usd,loan_from').order('lead_id'),wonIds),
    repByIds(()=>sb.from('lead_financials').select('lead_id,final_sale_usd').order('lead_id'),wonIds)]):[[],[]];
  if(gen!==NAVGEN)return;
  const finBy={},saleBy={};fins.forEach(r=>finBy[r.lead_id]=r);sales.forEach(r=>saleBy[r.lead_id]=r.final_sale_usd);
  const valueOf=l=>Number(finBy[l.id]?.contract_total_usd??saleBy[l.id]??0)+coInt(finBy[l.id])+Number(finBy[l.id]?.vat_usd||0);
  /* one row of figures per month; a month still to come is null */
  const per=months.map((m,i)=>{const f=F[i];if(!f)return null;
    const raw=f.got.length;
    const conv=CONV_HISTORY[m]?CONV_HISTORY[m][1]/CONV_HISTORY[m][0]*100
      :(f.madeIn(m).length?f.qualIn(m).length/f.madeIn(m).length*100:null);
    return {raw,mkt:f.mktLeads,target:f.leadTarget||0,qual:f.qN,disq:f.dN,won:f.wN+f.wE,lost:f.lN+f.lE,
      quot:f.quotRows.reduce((a,r)=>a+r[1],0),tcv:f.wonSet.reduce((a,l)=>a+valueOf(l),0),coll:f.mtdCollected,conv};});
  const got=per.filter(Boolean);
  const tot=k=>got.reduce((a,r)=>a+Number(r[k]||0),0);
  const T={raw:tot('raw'),mkt:tot('mkt'),target:tot('target'),qual:tot('qual'),disq:tot('disq'),won:tot('won'),
    lost:tot('lost'),quot:tot('quot'),tcv:tot('tcv'),coll:tot('coll')};
  /* the year's conversion is its qualified over its raw, not an average of months */
  const convY=(()=>{let r=0,q=0;months.forEach((m,i)=>{if(!per[i])return;
    if(CONV_HISTORY[m]){r+=CONV_HISTORY[m][0];q+=CONV_HISTORY[m][1];}
    else{r+=F[i].madeIn(m).length;q+=F[i].qualIn(m).length;}});return r?q/r*100:null;})();
  const pct=v=>v==null?'—':v.toFixed(2)+'%';
  const labels=months.map(m=>monthName(m).split(' ')[0]);
  const col=k=>per.map(r=>r?Math.round(Number(r[k]||0)):null);
  const moneyAxis=v=>!v?'$0':v>=1000?'$'+(v/1000)+'k':'$'+v;

  const def=[['Raw lead (all channels)','raw','n'],['Raw lead (marketing)','mkt','n'],['Raw lead target','target','n'],
    ['Qualified','qual','n'],['Disqualified','disq','n'],['Closed-Won','won','n'],['Closed-Lost','lost','n'],
    ['Conversion %','conv','pct'],['Quotations sent','quot','n'],['Contract value','tcv','cash'],['Payment collected','coll','cash']];
  const fmt=(v,k)=>v==null?'':k==='cash'?cash(v):k==='pct'?pct(v):String(v);
  xpend('Month by month',['Item',...labels,'Year'],def.map(([l,k,t])=>[l,...per.map(r=>r?(t==='pct'?(r[k]==null?'':+r[k].toFixed(2)):r[k]):''),
    t==='pct'?(convY==null?'':+convY.toFixed(2)):T[k]]));
  const table=`<div class="section yeartable"><div class="tablewrap"><table class="table-compact" style="min-width:0;font-size:12px"><thead><tr><th></th>
    ${labels.map(l=>`<th class="num">${esc(l)}</th>`).join('')}<th class="num">${esc(y)}</th></tr></thead><tbody>
    ${def.map(([l,k,t])=>`<tr><td class="nowrap"><b>${esc(l)}</b></td>${per.map(r=>`<td class="num nowrap">${r?fmt(r[k],t):''}</td>`).join('')}
      <td class="num nowrap"><b>${t==='pct'?pct(convY):fmt(T[k],t)}</b></td></tr>`).join('')}</tbody></table></div></div>`;

  $('main').innerHTML=`
    <h2 style="margin-bottom:4px">Yearly report</h2>
    <div class="sub" style="color:var(--ink-soft);font-size:13px;margin-bottom:14px">January to December ${esc(y)}${y===thisM.slice(0,4)?', to '+esc(monthName(thisM)):''}.</div>
    <div class="toolbar">
      <div class="scope" role="group" aria-label="Which report">${repScopes().map(([k,l])=>
        `<button class="${REPSCOPE===k?'on':''}" aria-pressed="${REPSCOPE===k}" onclick="setRepScope('${k}')">${l}</button>`).join('')}</div>
      <div class="scope" role="group" aria-label="Year">${yearOptions().map(v=>
        `<button class="${YEARPICK===v?'on':''}" aria-pressed="${YEARPICK===v}" onclick="setYearPick('${v}')">${v}</button>`).join('')}</div>
      <button class="btn-line" onclick="repExportXlsx()" style="margin-left:auto">Export Excel</button> <button class="btn-line" onclick="repExportPdf()">Export PDF</button>
    </div>
    <div class="homegrid three" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      ${kpi({label:'Payment collected',value:cash(T.coll)})}
      ${kpi({label:'Contract value',value:cash(T.tcv)})}
      ${kpi({label:'Closed-Won',value:T.won})}
      ${kpi({label:'Raw lead',value:T.raw})}
      ${kpi({label:'Qualified',value:T.qual})}
      ${kpi({label:'Conversion %',value:pct(convY)})}
    </div>
    <div class="homegrid mgrid cmpgrid2">
      ${groupChart(labels,[{name:'Raw lead',color:'var(--c-raw)',values:col('raw')},{name:'Qualified',color:'var(--c-qual)',values:col('qual')}],
        {title:'Leads per month',compact:true})}
      ${groupChart(labels,[{name:'Closed-Won',color:'var(--c-won)',values:col('won')},{name:'Closed-Lost',color:'var(--c-lost)',values:col('lost')}],
        {title:'Won and lost per month',compact:true})}
    </div>
    <div class="homegrid mgrid cmpgrid2">
      ${groupChart(labels,[{name:'Contract value',color:'var(--viz-2)',values:col('tcv')},{name:'Payment collected',color:'var(--viz-1)',values:col('coll')}],
        {title:'Money per month',compact:true,noValues:true})}
      ${lineChart(labels,[{name:'Conversion',color:'var(--viz-1)',values:per.map(r=>r&&r.conv!=null?+r.conv.toFixed(2):null)}],
        {title:'Conversion % from raw lead to qualified lead',compact:true,values:true,fmt:v=>v.toFixed(2)+'%'})}
    </div>
    ${table}`;
  /* it lives under Sales now (4 Dec 2026): the Sales tabs sit under the toolbar, Yearly lit */
  const tb=$('main').querySelector('.toolbar');if(tb)tb.insertAdjacentHTML('afterend',saleTabs());
}
