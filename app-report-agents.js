/* ---------------- AGENT REPORT (8 Oct 2026) ----------------
   Third Party > Agent leads, per agent and per month the agent sent the
   customer (lead date): referred, qualified, not qualified, Close Won,
   Close Lost, contract value of the won deals, and what those customers have
   paid. Follows the report dates on lead date. Admin and manager. */
async function renderAgentReport(){
  if(!['admin','manager'].includes(ME.role)){$('main').innerHTML=blank('Agent report is for admin and the manager','');return;}
  const range=repRange(REPPERIOD);
  const all=await fetchLeads(q=>q.eq('lead_sub_channel','Agent'));
  const rows=all.filter(l=>{const d=localDay(l.lead_date||l.created_at);return d>=range[0]&&d<=range[1];});
  const ids=rows.map(l=>l.id);
  const [fins,finrows,pays]=ids.length?await Promise.all([
    repByIds(()=>sb.from('lead_financials').select('lead_id,final_sale_usd').order('lead_id'),ids),
    repByIds(()=>sb.from('lead_finance').select('lead_id,contract_total_usd,interest_usd,vat_usd,loan_from').order('lead_id'),ids),
    repByIds(()=>sb.from('lead_payments').select('lead_id,amount_usd').order('id'),ids)]):[[],[],[]];
  const sale={},contract={},paid={};
  fins.forEach(f=>sale[f.lead_id]=Number(f.final_sale_usd||0));
  finrows.forEach(f=>{if(f.contract_total_usd!=null)contract[f.lead_id]=Number(f.contract_total_usd);}); /* contract only (client, 3 Dec 2026) */
  pays.forEach(p=>paid[p.lead_id]=(paid[p.lead_id]||0)+Number(p.amount_usd||0));
  const won=l=>l.stage_code===WON;
  const sum=set=>({n:set.length,q:set.filter(l=>qualText(l)==='Qualified').length,
    won:set.filter(won).length,lost:set.filter(isClosedLost).length,
    value:set.filter(won).reduce((a,l)=>a+(contract[l.id]??sale[l.id]??0),0),
    paid:set.reduce((a,l)=>a+(paid[l.id]||0),0)});
  const cells=s=>`<td>${s.n}</td><td>${s.q}</td><td>${s.n-s.q}</td><td>${s.won}</td><td>${s.lost}</td>
    <td class="nowrap">${repCash(s.value)}</td><td class="nowrap">${repCash(s.paid)}</td>`;
  const agents=[...new Set(rows.map(l=>l.agent_name||'(no agent picked)'))].sort();
  const body=agents.map(a=>{
    const mine=rows.filter(l=>(l.agent_name||'(no agent picked)')===a);
    const months=[...new Set(mine.map(l=>localDay(l.lead_date||l.created_at).slice(0,7)))].sort();
    return months.map((m,i)=>`<tr>${i===0?`<td rowspan="${months.length+1}"><b class="nm">${esc(a)}</b></td>`:''}
        <td class="nowrap">${esc(monthName(m))}</td>${cells(sum(mine.filter(l=>localDay(l.lead_date||l.created_at).startsWith(m))))}</tr>`).join('')
      +`<tr class="srtotal"><td><b>Total</b></td>${cells(sum(mine))}</tr>`;
  }).join('');
  const t=sum(rows);
  $('main').innerHTML=repBar('Agent report')+`
    <div class="kpis seven five">
      ${kpi({label:'Leads referred',value:t.n,lead:true})}
      ${kpi({label:'Qualified',value:t.q})}
      ${kpi({label:'Close Won',value:t.won})}
      ${kpi({label:'Contract value',value:repCash(t.value)})}
      ${kpi({label:'Payment collected',value:repCash(t.paid)})}
    </div>
    <div class="section" style="margin-top:16px">${rows.length?`<div class="tablewrap"><table class="table-compact"><thead><tr>
      <th>Agent</th><th>Month referred</th><th>Leads</th><th>Qualified</th><th>Not qualified</th>
      <th>Close Won</th><th>Close Lost</th><th>Contract value</th><th>Payment collected</th></tr></thead>
      <tbody>${body}</tbody></table></div>`:blank('No agent leads in these dates','')}</div>`;
}

/* ---------------- THIRD PARTY (26 Oct 2026, client's drawing) ----------------
   Sales > Third Party: Staff, Non-Staff and Agent, each by the month the lead
   came in (lead date), within the report dates. Agent adds the agent's name.
   Leads received, qualified, Close Won, contract value of the won deals
   (contract only since 3 Dec 2026) and what those customers have paid. Replaces the
   separate Agents report. */
async function thirdPartyHtml(MONTHS){
  /* MoM: the same months as the other MoM tables, every one shown (28 Oct 2026) */
  const all=await fetchLeads(q=>q.eq('lead_channel','Third_Party'));
  const day=l=>localDay(l.lead_date||l.created_at);
  /* every month from the first Third Party lead to the last month shown, so the
     totals are the whole history (client, 3 Dec 2026) */
  const endM=[...MONTHS].sort().pop();
  const firstM=all.map(l=>day(l).slice(0,7)).filter(Boolean).sort()[0];
  if(firstM&&endM&&firstM<endM){MONTHS=[];for(let m=firstM;m<=endM;){MONTHS.push(m);
    let [y,mo]=m.split('-').map(Number);mo++;if(mo>12){mo=1;y++;}m=`${y}-${String(mo).padStart(2,'0')}`;}}
  const rows=all.filter(l=>MONTHS.includes(day(l).slice(0,7)));
  /* the agent summary adds up every lead an agent ever sent, so the money is
     read for those as well as for the months shown (12 Nov 2026) */
  const agAll=all.filter(l=>l.lead_sub_channel==='Agent');
  const ids=[...new Set([...rows,...agAll].map(l=>l.id))];
  const [fins,finrows,pays]=ids.length?await Promise.all([
    repByIds(()=>sb.from('lead_financials').select('lead_id,final_sale_usd').order('lead_id'),ids),
    repByIds(()=>sb.from('lead_finance').select('lead_id,contract_total_usd,interest_usd,vat_usd,loan_from').order('lead_id'),ids),
    repByIds(()=>sb.from('lead_payments').select('lead_id,amount_usd').order('id'),ids)]):[[],[],[]];
  const sale={},contract={},paid={};
  fins.forEach(f=>sale[f.lead_id]=Number(f.final_sale_usd||0));
  finrows.forEach(f=>{if(f.contract_total_usd!=null)contract[f.lead_id]=Number(f.contract_total_usd);}); /* contract only (client, 3 Dec 2026) */
  pays.forEach(p=>paid[p.lead_id]=(paid[p.lead_id]||0)+Number(p.amount_usd||0));
  const won=l=>l.stage_code===WON;
  const sum=set=>({n:set.length,q:set.filter(l=>qualText(l)==='Qualified').length,won:set.filter(won).length,
    lost:set.filter(isClosedLost).length,disq:set.filter(isDisqualified).length,
    value:set.filter(won).reduce((a,l)=>a+(contract[l.id]??sale[l.id]??0),0),
    paid:set.reduce((a,l)=>a+(paid[l.id]||0),0)});
  /* Close Lost on Staff and Non Staff too (client, 30 Nov 2026) */
  const cells=s=>`<td>${s.n}</td><td>${s.q}</td><td>${s.won}</td><td>${s.lost}</td><td>${s.disq}</td>
    <td class="nowrap">${repCash(s.value)}</td><td class="nowrap">${repCash(s.paid)}</td>`;
  const head=`<th>Lead received</th><th>Qualified</th><th>Close Won</th><th>Close Lost</th><th>Disqualified</th><th>Contract value</th><th>Payment collection</th>`;
  const monthsOf=()=>MONTHS;
  const inM=(set,m)=>set.filter(l=>day(l).startsWith(m));
  const xl=set=>set.map(l=>({Ref:l.ref_id||'',Customer:l.customer_name||'',Sub:l.lead_sub_channel||'',Agent:l.agent_name||'',
    'Lead date':day(l),Qualified:qualText(l),Stage:stageName(l.stage_code),
    'Contract value':won(l)?(contract[l.id]??sale[l.id]??0):'',Paid:paid[l.id]||0}));
  const byMonth=(title,sub)=>{const subs=[].concat(sub);const set=rows.filter(l=>subs.includes(l.lead_sub_channel));xrows({[title]:xl(set)});
    return repPanel(title,MONTHS.length?`<div class="tablewrap"><table class="table-compact"><thead><tr><th>Month</th>${head}</tr></thead>
      <tbody>${monthsOf(set).map(m=>`<tr><td class="nowrap">${esc(monthName(m))}</td>${cells(sum(inM(set,m)))}</tr>`).join('')}</tbody>
      <tfoot><tr class="srtotal"><td><b>Total</b></td>${cells(sum(set))}</tr></tfoot></table></div>`
      :blank('No months to show yet',''));};
  const ag=rows.filter(l=>l.lead_sub_channel==='Agent');
  const nameOf=l=>l.agent_name||'(no agent picked)';
  const names=[...new Set(ag.map(nameOf))].sort();
  /* the agent tables carry Close Lost as well (qualified, then lost) */
  const cellsA=s=>`<td>${s.n}</td><td>${s.q}</td><td>${s.won}</td><td>${s.lost}</td><td>${s.disq}</td>
    <td class="nowrap">${repCash(s.value)}</td><td class="nowrap">${repCash(s.paid)}</td>`;
  const headA=`<th>Lead received</th><th>Qualified</th><th>Close Won</th><th>Close Lost</th><th>Disqualified</th><th>Contract value</th><th>Payment collection</th>`;
  /* one row per agent, every lead they ever sent, most leads first */
  const per=[...new Set(agAll.map(nameOf))].map(a=>[a,sum(agAll.filter(l=>nameOf(l)===a))])
    .sort((x,y)=>y[1].n-x[1].n||x[0].localeCompare(y[0]));
  const tAll=sum(agAll);
  const money=v=>Math.round(v*100)/100;
  xpend('Per agent, all time',['Agent name','Lead received','Qualified','Close Won','Close Lost','Disqualified','Contract value','Payment collection'],
    [...per,['Total',tAll]].map(([a,s])=>[a,s.n,s.q,s.won,s.lost,s.disq,money(s.value),money(s.paid)]));
  xrows({'Agent leads, all time':xl(agAll)});
  const agentSum=repPanel('Agent summary — all time',agAll.length?`<div class="tablewrap"><table class="table-compact"><thead><tr><th>Agent name</th>${headA}</tr></thead>
    <tbody>${per.map(([a,s])=>`<tr><td><b class="nm">${esc(a)}</b></td>${cellsA(s)}</tr>`).join('')}</tbody>
    <tfoot><tr class="srtotal"><td><b>Total</b></td>${cellsA(tAll)}</tr></tfoot></table></div>`
    :blank('No agent leads yet',''));
  xrows({Agent:xl(ag)});
  const agent=repPanel('Agent — by month',ag.length?`<div class="tablewrap"><table class="table-compact"><thead><tr><th>Month</th><th>Agent name</th>${headA}</tr></thead>
    <tbody>${monthsOf(ag).map(m=>{const inm=inM(ag,m);const here=names.filter(a=>inm.some(l=>nameOf(l)===a));
      if(!here.length)return `<tr class="quietrow"><td class="nowrap">${esc(monthName(m))}</td><td>—</td>${cellsA(sum([]))}</tr>`;
      return here.map(a=>`<tr><td class="nowrap">${esc(monthName(m))}</td><td><b class="nm">${esc(a)}</b></td>${cellsA(sum(inm.filter(l=>nameOf(l)===a)))}</tr>`).join('');}).join('')}</tbody>
    <tfoot><tr class="srtotal"><td colspan="2"><b>Total</b></td>${cellsA(sum(ag))}</tr></tfoot></table></div>`
    :blank('No months to show yet',''));
  return `<h3 class="sechead">MoM — Third Party</h3>
    <div>${byMonth("Staff","Staff")}</div><div style="margin-top:16px">${byMonth("One-Time Referral",["One-Time Referral","Non-Staff"])}</div>
    <div style="margin-top:16px">${byMonth("Customer to Customer","Customer to Customer")}</div>
    <div style="margin-top:16px">${agentSum}</div>
    <div style="margin-top:16px">${agent}</div>`;
}
