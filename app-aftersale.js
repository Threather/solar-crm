/* ---------------- AFTER-SALE ----------------
   What happens after the system is on the roof and the money is in. A customer
   phones a year later with a fault; this is where that case lives.

   One row per case, not fields on the lead — the same customer can raise a
   problem in year one and another in year three, and each has its own dates,
   its own cause and its own solution. Their earlier cases are shown beside a
   new one, so whoever takes the call can see this is the third time that
   inverter has failed. */
let AS_CAUSES=['Installation issue','Sale error','Customer issue','Product issue',
                 'Internal issue','Technical issue','Learn more'];
const AS_STATUS=['Pending','Solved'];
let ASROWS=[], ASFOUND=[], ASPICK=null, ASFILTER={q:''};
/* two tabs, like the Calendar (client, 30 Nov 2026): the complaint cases, and
   the yearly check-up / clean and notes of every finished installation, which
   used to sit in the lead window */
let ASTAB='rep', AIROWS=[], AIF={q:'',due:''};
const asTabs=()=>`<div class="scope" style="margin-bottom:14px">
  <button class="${ASTAB==='rep'?'on':''}" onclick="ASTAB='rep';renderAfterSale()">After-sale report</button>
  <button class="${ASTAB==='inst'?'on':''}" onclick="ASTAB='inst';renderAfterSale()">After installation</button></div>`;
/* heading filters (28 Oct 2026): one reader per column, ticks in ASHF */
const asLeadMonth=r=>{const d=r.leads?.lead_date||r.leads?.created_at;return d?monthName(localDay(d).slice(0,7)):'Not recorded';};
const AS_COLS={
  lm:['Lead month',asLeadMonth],
  im:['Issue date',r=>r.issue_date?monthName(r.issue_date.slice(0,7)):'Not recorded'],
  lvl:['Level',r=>{const n=asLevelN(r);return n?ordWord(n):'None yet';}],
  st:['Status',r=>r.status||'Pending'],
  ca:['Caused by',r=>r.cause||'Not recorded'],
  pic:['PIC',r=>asPicOf(r)||'Not recorded'],
  sb:['Solved by',r=>r.solved_by||'Not recorded']};
let ASHF={};

async function renderAfterSale(){
  if(!['admin','sales','manager'].includes(ME.role)){
    $('main').innerHTML=blank('After-sale is not open to your role','Ask an admin if you need a case raised.');return;}
  $('main').innerHTML=SKEL;
  if(ASTAB==='inst')return renderAfterInst();
  /* leads and after_sales have one foreign key between them, but naming it
     keeps this safe if a second one is ever added */
  const {data,error}=await rowsOf(()=>sb.from('after_sales')
    .select('*, leads!after_sales_lead_id_fkey(ref_id,lead_date,created_at,customer_name,phone,site_address,commune,district,province,city_province,assigned_to,site_engineer_id,system_type,panel_kwp,inverter_kw,inverter_pcs,stage_entered_at)')
    .order('issue_date',{ascending:false}).order('id'));
  if(error){$('main').innerHTML=blank('Could not load after-sale cases',why(error));console.error(error);return;}
  ASROWS=data||[];
  paintAfterSale();
}
function asFiltered(){
  let rows=ASROWS;
  Object.entries(ASHF).forEach(([k,v])=>{if(v&&v.length)rows=rows.filter(r=>v.includes(AS_COLS[k][1](r)));});
  if(ASFILTER.q){const q=ASFILTER.q.toLowerCase();
    rows=rows.filter(r=>(r.leads?.customer_name||'').toLowerCase().includes(q)
      ||(r.leads?.ref_id||'').toLowerCase().includes(q)
      ||(r.leads?.phone||'').includes(q));}
  return rows;
}
function paintAfterSale(){
  const open=ASROWS.filter(r=>(r.status||'Pending')!=='Solved');
  const overThird=ASROWS.filter(r=>asLevelN(r)>=3);
  $('main').innerHTML=asTabs()+`
    <h2 style="margin-bottom:4px">After-sale report</h2>
    <p style="color:var(--ink-soft);font-size:13px;margin-bottom:14px">A problem raised by a customer after handover, and how far it got. Find the customer by reference ID, name or phone number.</p>

    <div class="stats">
      <div class="stat hero ${open.length?'alert':''}"><div class="n">${open.length}</div><div class="l">Still pending</div></div>
      <div class="stat"><div class="n">${ASROWS.length}</div><div class="l">Cases raised</div></div>
      <div class="stat"><div class="n">${ASROWS.length-open.length}</div><div class="l">Solved</div></div>
      <div class="stat"><div class="n">${overThird.length}</div><div class="l">Reached third level</div></div>
    </div>

    <div class="section sec-eng" style="margin-bottom:18px">
      <h4>Raise a case for a customer</h4>
      <div class="grid2">
        <div style="grid-column:1/-1"><label>Reference ID, name or phone number</label>
          <input id="as-find" placeholder="202608-00009, June or 0889898890" onkeydown="if(event.key==='Enter'){event.preventDefault();asFind();}"></div>
      </div>
      <div class="modal-actions"><button class="btn-line" onclick="asFind()">Find customer</button></div>
      <div id="as-found"></div>
    </div>

    <div class="toolbar">
      <input placeholder="Search a case by customer, ref or phone…" value="${esc(ASFILTER.q||'')}" oninput="ASFILTER.q=this.value;asDraw()">
      <button class="btn-line" onclick="ASFILTER={q:''};ASHF={};paintAfterSale()">Clear</button>
      <span class="spacer"></span>
      <button class="btn-line" onclick="exportAfterSale()">Export CSV</button>
    </div>
    <div id="as-chips"></div>
    <div class="tablewrap" id="as-wrap"></div>`;
  asDraw();
}
function asDraw(){
  const rows=asFiltered();
  $('as-chips').innerHTML=hfChips(Object.keys(AS_COLS).map(k=>[AS_COLS[k][0],ASHF[k],`asHfSet('${k}',[])`]),'ASHF={};asDraw()');
  if(!rows.length){$('as-wrap').innerHTML=(ASFILTER.q||Object.values(ASHF).some(v=>v&&v.length))
    ?blank('No matches','No case fits the current search and filters.')
    :blank('No cases yet','Find a customer above to raise the first one.');return;}
  /* how far it got, read off the dates rather than stored twice */
  const lvl=r=>{const n=asLevelN(r);return n?ordWord(n):'—';};
  $('as-wrap').innerHTML=`<table class="table-compact"><thead><tr>
    <th style="width:104px">Ref ID</th><th>Customer</th><th style="width:110px">Phone</th>
    <th style="width:104px">${asHead('lm')}</th><th style="width:110px">${asHead('im')}</th>
    <th style="width:80px">${asHead('lvl')}</th><th style="width:104px">${asHead('st')}</th>
    <th style="width:140px">${asHead('ca')}</th><th style="width:130px">${asHead('pic')}</th>
    <th style="width:130px">${asHead('sb')}</th><th style="width:110px">Turnaround</th><th>Problem</th>
  </tr></thead><tbody>`+rows.map(r=>`
    <tr class="rowlink" onclick="asOpen('${r.id}')">
      <td class="refid">${esc(r.leads?.ref_id||'—')}</td>
      <td><b class="asclamp">${esc(r.leads?.customer_name||'—')}</b></td>
      <td class="phone">${r.leads?.phone?phoneCell(r.leads.phone):'<span class="quiet">—</span>'}</td>
      <td class="nowrap">${esc(asLeadMonth(r))}</td>
      <td class="nowrap">${fmtDate(r.issue_date)}</td>
      <td>${esc(lvl(r))}</td>
      <td>${(r.status||'Pending')==='Solved'
        ?'<span class="mark mark-done">Solved</span>'
        :'<span class="mark mark-open">Pending</span>'}</td>
      <td><span class="asclamp">${esc(r.cause||'—')}</span></td>
      <td><span class="asclamp">${esc(asPicOf(r)||'—')}</span></td>
      <td><span class="asclamp">${esc(r.solved_by||'—')}</span></td>
      <td class="nowrap">${asTurnText(r)}</td>
      <td class="rem"><span class="asclamp" title="${esc([r.problem_detail,r.status_remark].filter(Boolean).join(' — '))}">${esc(r.problem_detail||'')}</span></td>
    </tr>`).join('')+`</tbody></table>`;
}
function asHead(k){return hfHead(AS_COLS[k][0],(ASHF[k]||[]).length,`asHfOpen(event,'${k}')`);}
/* values counted from the rows the other filters leave, Excel style */
function asHfOpen(ev,k){
  const keep=ASHF[k];ASHF[k]=[];const base=asFiltered();ASHF[k]=keep;
  const n={};base.forEach(r=>{const v=AS_COLS[k][1](r);n[v]=(n[v]||0)+1;});
  hfOpen(ev,{title:AS_COLS[k][0],values:Object.entries(n).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),
    selected:ASHF[k]||[],apply:v=>asHfSet(k,v)});}
function asHfSet(k,v){ASHF[k]=v;asDraw();}
/* the same lookup the repeat-customer flow uses: nobody remembers a reference
   from a year ago, but the customer knows their own number */
async function asFind(){
  const q=($('as-find').value||'').trim();
  const box=$('as-found');
  if(!q){box.innerHTML='';toast('Type a reference ID, name or phone number');return;}
  const like='%'+q.replace(/[%,]/g,'')+'%';
  const {data,error}=await sb.from('leads').select('*')
    .eq('is_deleted',false)
    .or('ref_id.ilike.'+like+',customer_name.ilike.'+like+',phone.ilike.'+like)
    .order('created_at',{ascending:false}).limit(6);
  if(error){box.innerHTML='';toast('Could not search. '+why(error));console.error(error);return;}
  if(!(data||[]).length){
    box.innerHTML=blank('Nobody found','Check the reference ID, name or phone number. You only see customers on leads you are allowed to open.');
    return;}
  ASFOUND=data;
  box.innerHTML=data.map((l,i)=>`<div class="qcard">
      <b>${esc(l.customer_name||'No name')}</b> · ${esc(l.ref_id||'no ref')} · ${esc(l.phone||'no phone')}
      <span class="days">${esc(stageName(l.stage_code))}${l.stage_code===WON?' · Closed-Won '+fmtDate(l.stage_entered_at):''} · ${esc(sysLine(l)||'no system recorded')}</span>
      <div class="acts"><button class="btn-mini" onclick="asNew(${i})">Raise a case</button></div>
    </div>`).join('');
}
function asNew(i){
  const l=ASFOUND[i];
  if(!l)return;
  asCard(null,l);
}
async function asOpen(id){
  const r=ASROWS.find(x=>x.id===id);
  if(!r)return;
  const {data:l}=await sb.from('leads').select('*').eq('id',r.lead_id).maybeSingle();
  asCard(r,l||r.leads||{id:r.lead_id});
}
/* one case, with the customer above it and their earlier cases beside it */
function asCard(r,l){
  ASPICK={caseId:r?r.id:null,leadId:l.id};
  const past=ASROWS.filter(x=>x.lead_id===l.id&&(!r||x.id!==r.id));
  const g=k=>r?(r[k]??''):'';
  const staffOpts=optList(asPicList(),r?asPicOf(r):'',false);
  const site=[l.site_address,l.commune,l.district,l.province||l.city_province].filter(Boolean).join(', ');
  $('lead-modal').innerHTML=`
    <h2>${esc(l.customer_name||'')} <span class="refid">${esc(l.ref_id||'')}</span></h2>
    <div class="sub">${esc(l.phone||'no phone')} · ${esc(sysLine(l)||'no system recorded')}${l.stage_entered_at?' · Closed-Won '+fmtDate(l.stage_entered_at):''}</div>

    ${past.length?`<div class="hint" style="border-left-color:var(--own-eng);color:var(--own-eng)">
      <b>${past.length} earlier case${past.length>1?'s':''} for this customer.</b>
      ${past.map(p=>esc(fmtDate(p.issue_date)+' · '+(p.cause||'no cause recorded')+' · '+(p.status||'Pending'))).join(' · ')}
    </div>`:''}

    <div class="section sec-cust"><h4>Customer</h4>
      <div class="grid2">
        <div><label>Name</label><input value="${esc(l.customer_name||'')}" disabled></div>
        <div><label>Phone</label><input value="${esc(l.phone||'')}" disabled></div>
        <div><label>Sale engineer</label><input value="${esc(staffName(l.assigned_to))}" disabled></div>
        <div><label>Site engineer</label><input value="${esc(l.site_engineer_id?staffName(l.site_engineer_id):'none')}" disabled></div>
        <div style="grid-column:1/-1"><label>Site</label><input value="${esc(site||'—')}" disabled></div>
      </div>
    </div>

    <div class="section sec-install"><h4>The problem</h4>
      <div class="grid2">
        <div><label>Issue date</label><input id="as-issue" type="date" value="${esc(g('issue_date'))}"></div>
        <div><label>Problem status</label><select id="as-status">${optList(AS_STATUS,g('status')||'Pending',false)}</select></div>
        <div><label>Caused by</label><select id="as-cause">${optList(AS_CAUSES,g('cause'))}</select></div>
        <div><label>Occurred from</label><input id="as-from" value="${esc(g('cause_from'))}" placeholder="What it came from"></div>
        <div style="grid-column:1/-1"><label>Details of the problem</label><textarea id="as-detail" rows="3" placeholder="What the customer reported">${esc(g('problem_detail'))}</textarea></div>
        <div style="grid-column:1/-1"><label>Why it is still pending</label><input id="as-remark" value="${esc(g('status_remark'))}" placeholder="Only if it is not solved yet"></div>
      </div>
    </div>

    <div class="section sec-eng"><h4>Solving it</h4>
      <div class="grid3">
        <div><label>First level solved</label><input id="as-l1" type="date" value="${esc(g('level1_date'))}"></div>
        <div><label>Solved by</label><input id="as-by" value="${esc(g('solved_by'))}" placeholder="Site engineer or installer name"></div>
        <div><label>PIC</label><select id="as-pic"><option value="">—</option>${staffOpts}</select></div>
        <div style="grid-column:1/-1"><label>Solution</label><textarea id="as-solution" rows="3" placeholder="What was actually done">${esc(g('solution'))}</textarea></div>
        <!-- each later level is a full step: date, who went, PIC, what was done (14 Oct 2026) -->
        <div id="as-levels" style="grid-column:1/-1">${asLevels(r||{}).map((lv,n)=>asLevelBlock(n+2,lv)).join('')}</div>
        <div style="grid-column:1/-1"><a class="aslink" id="as-more" onclick="asNextLevel()">+ ${LEVEL_WORD[asLevels(r||{}).length+2]} level</a></div>
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn-sun" onclick="asSave()">${r?'Save case':'Create case'}</button>
      <button class="btn-line" onclick="closeLead()">Close</button>
      ${(r&&ME.role==='admin')?`<span class="spacer"></span>
        <button class="btn-danger" onclick="asDelete('${r.id}')" title="A case raised by mistake. The database allows this for admin only.">Delete case</button>`:''}
    </div>`;
  $('lead-overlay').classList.add('open');
}
async function asSave(){
  if(!ASPICK)return;
  const v=id=>{const e=$(id);return e?e.value.trim():'';};
  const row={
    lead_id:ASPICK.leadId,
    issue_date:v('as-issue')||null,
    level1_date:v('as-l1')||null,
    solved_by:v('as-by')||null,
    pic_name:v('as-pic')||null,
    pic_id:(STAFF.find(x=>x.full_name===v('as-pic'))||{}).id||null,
    status:v('as-status')||'Pending',
    status_remark:v('as-remark')||null,
    cause:v('as-cause')||null,
    cause_from:v('as-from')||null,
    problem_detail:v('as-detail')||null,
    solution:v('as-solution')||null,
    updated_by:ME.id,updated_at:new Date().toISOString()};
  /* the later levels, empty blocks dropped; the 2nd and 3rd dates are also
     kept in their own columns, which older screens and the backup read */
  const more=[...document.querySelectorAll('#as-levels .aslevel')].map(b=>({
    date:b.querySelector('.lv-date').value||null, by:b.querySelector('.lv-by').value.trim()||null,
    pic:b.querySelector('.lv-pic').value||null, solution:b.querySelector('.lv-sol').value.trim()||null}))
    .filter(x=>x.date||x.by||x.pic||x.solution);
  row.more_levels=more;
  row.level2_date=more[0]?.date||null;
  row.level3_date=more[1]?.date||null;
  /* a case with neither a date nor a description is an empty row nobody can
     act on, and it would sit in the pending count for ever */
  if(!row.issue_date&&!row.problem_detail){toast('Set the issue date, or describe the problem');return;}
  /* solved means solved: without a dated level the record says it was fixed
     and cannot say when, which is what breaks a turnaround figure later */
  if(row.status==='Solved'&&!row.level1_date&&!more.some(x=>x.date)){
    toast('Date the level it was solved at before marking it Solved');return;}
  const q=ASPICK.caseId
    ? sb.from('after_sales').update(row).eq('id',ASPICK.caseId)
    : sb.from('after_sales').insert(row);
  const {error}=await q;
  if(error){toast('Could not save the case. '+why(error));console.error(error);return;}
  toast(ASPICK.caseId?'Case saved':'Case created');
  closeLead();renderAfterSale();
}
/* a case raised on the wrong customer is worth removing rather than leaving
   as a solved-forever row; the database allows it for admin only */
async function asDelete(id){
  const r=ASROWS.find(x=>x.id===id);
  if(!r)return;
  if(!confirm('Delete this case for '+(r.leads?.customer_name||'this customer')+'? It cannot be undone.'))return;
  const {error}=await sb.from('after_sales').delete().eq('id',id);
  if(error){toast('Could not delete it. '+why(error));console.error(error);return;}
  toast('Case deleted');closeLead();renderAfterSale();
}
function exportAfterSale(){
  const rows=asFiltered();
  if(!rows.length){toast('Nothing to export');return;}
  downloadCSV('after-sale',['Ref ID','Customer','Phone','Lead month','Issue date','Status','Why pending',
    'Caused by','Occurred from','Problem','Solution',
    'First level','Second level','Third level','Solved by','PIC','Later levels','Turnaround (days)','Raised'],
    rows.map(r=>[r.leads?.ref_id,r.leads?.customer_name,r.leads?.phone,asLeadMonth(r),r.issue_date,
      r.status||'Pending',r.status_remark,r.cause,r.cause_from,r.problem_detail,r.solution,
      r.level1_date,r.level2_date,r.level3_date,r.solved_by,
      asPicOf(r),asLevels(r).map((x,n)=>ordWord(n+2)+': '+[x.date,x.by,x.pic,x.solution].filter(Boolean).join(' · ')).join(' | '),asTurn(r)?.days??'',localDay(r.created_at)]));
}

/* Levels after the first. A case saved before more_levels existed carries
   only 2nd/3rd dates, which become blocks of their own. */
const LEVEL_WORD=['','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth'];
const ordWord=n=>['','1st','2nd','3rd'][n]||n+'th';
function asLevels(r){
  if(Array.isArray(r.more_levels)&&r.more_levels.length)return r.more_levels;
  return [r.level2_date,r.level3_date].filter(Boolean).map(d=>({date:d}));
}
const asLevelN=r=>{const m=asLevels(r).length;return m?1+m:(r.level1_date?1:0);};
function asLevelBlock(n,lv){
  lv=lv||{};
  return `<div class="aslevel"><h5>${LEVEL_WORD[n]||n+'th'} level</h5><div class="grid3">
    <div><label>${LEVEL_WORD[n]||n+'th'} level solved</label><input class="lv-date" type="date" value="${esc(lv.date||'')}"></div>
    <div><label>Solved by</label><input class="lv-by" value="${esc(lv.by||'')}" placeholder="Site engineer or installer name"></div>
    <div><label>PIC</label><select class="lv-pic"><option value="">—</option>${optList(asPicList(),lv.pic||'',false)}</select></div>
    <div style="grid-column:1/-1"><label>Solution</label><textarea class="lv-sol" rows="2" placeholder="What was done at this level">${esc(lv.solution||'')}</textarea></div>
  </div></div>`;
}
function asNextLevel(){
  const box=$('as-levels'),n=box.children.length+2;
  box.insertAdjacentHTML('beforeend',asLevelBlock(n));
  box.lastElementChild.querySelector('.lv-date').focus();
  $('as-more').textContent='+ '+(LEVEL_WORD[n+1]||(n+1)+'th')+' level';
}

/* who is PIC on a case: the name picked from Lists, or the staff account older cases carry */
const asPicOf=r=>r.pic_name||(r.pic_id?staffName(r.pic_id):'');

/* Turnaround (14 Oct 2026): a solved case, issue date to the last level it was
   solved at; a pending one, issue date to today */
function asTurn(r){
  if(!r.issue_date)return null;
  const solved=(r.status||'Pending')==='Solved';
  const done=[r.level1_date,...asLevels(r).map(x=>x.date)].filter(Boolean).sort().pop();
  const end=solved?done:localDay(new Date());
  if(!end)return null;
  const days=Math.max(0,Math.round((new Date(end+'T00:00:00')-new Date(r.issue_date+'T00:00:00'))/864e5));
  return {days,solved};
}
function asTurnText(r){
  const t=asTurn(r);if(!t)return '<span class="quiet">—</span>';
  const d=t.days+' day'+(t.days===1?'':'s');
  return `<b>${d}</b>`;
}

/* ---------------- After installation (30 Nov 2026) ----------------
   Every finished installation (instDoneOn: confirmed, or an end date that has
   passed), one row each, typed straight into the table and saved on change
   like EDC > Edit EDC. Admin and the manager edit every row, sales their own
   customers - leads_update already limits sales to those. */
/* 2 Dec 2026 (client): Contact date after Installed, and how many check-ups
   and cleans the agreement gives, each before its own due date. The qty is
   admin's to type; a contact date also writes a dated remark, so every call
   stays on record while the table shows the last one. */
const AI_COLS=[['service_contact_date','Contact date','date'],['service_checkup_qty','Qty check-up','qty'],['service_checkup_date','Check-up due','date'],
  ['service_clean_qty','Qty clean','qty'],['service_clean_date','Clean due','date'],
  ['service_general_note','General information or issue','text'],['service_technical_note','Technical issue','text'],['service_other_note','Other','text']];
/* More than one date per row (client, 2 Dec 2026): Check-up due and Clean due
   show as many boxes as their Qty says; Contact date grows with its (+). The
   first date stays in its own column, the rest in service_*_more. */
const AI_MORE={service_contact_date:'service_contact_more',service_checkup_date:'service_checkup_more',service_clean_date:'service_clean_more'};
const AI_QTY={service_checkup_date:'service_checkup_qty',service_clean_date:'service_clean_qty'};
const aiMoreOf=(l,k)=>Array.isArray(l[AI_MORE[k]])?l[AI_MORE[k]]:[];
const aiBoxes=(l,k)=>AI_QTY[k]?Math.max(1,Number(l[AI_QTY[k]])||1):1+aiMoreOf(l,k).length;
const aiDates=(l,k)=>[l[k]||null,...Array.from({length:aiBoxes(l,k)-1},(_,i)=>aiMoreOf(l,k)[i]||null)].filter(Boolean);
const aiDue=l=>[...aiDates(l,'service_checkup_date'),...aiDates(l,'service_clean_date')];
/* heading filters, like Excel (2 Dec 2026): one reader per column, ticks in AIHF */
const aiMon=d=>d?monthName(String(d).slice(0,7)):'Not set';
const AI_HF={eng:['Sale engineer',l=>staffName(l.assigned_to)],inst:['Installed',l=>aiMon(localDay(instDoneOn(l)))],
  service_contact_date:['Contact date',l=>{const d=aiDates(l,'service_contact_date');return d.length?d.map(aiMon):'Not set';}],
  service_checkup_qty:['Qty check-up',l=>l.service_checkup_qty==null?'Not set':String(l.service_checkup_qty)],
  service_checkup_date:['Check-up due',l=>{const d=aiDates(l,'service_checkup_date');return d.length?d.map(aiMon):'Not set';}],
  service_clean_qty:['Qty clean',l=>l.service_clean_qty==null?'Not set':String(l.service_clean_qty)],
  service_clean_date:['Clean due',l=>{const d=aiDates(l,'service_clean_date');return d.length?d.map(aiMon):'Not set';}],
  service_general_note:['General information or issue',l=>l.service_general_note?'Written':'Empty'],
  service_technical_note:['Technical issue',l=>l.service_technical_note?'Written':'Empty'],
  service_other_note:['Other',l=>l.service_other_note?'Written':'Empty']};
let AIHF={};
function aiHead(k,label){const c=AI_HF[k];return c?hfHead(label,(AIHF[k]||[]).length,`aiHfOpen(event,'${k}')`):esc(label);}
function aiHfOpen(ev,k){
  const keep=AIHF[k];AIHF[k]=[];const base=aiRows();AIHF[k]=keep;
  const n={};base.forEach(l=>{[...new Set([].concat(AI_HF[k][1](l)))].forEach(v=>{n[v]=(n[v]||0)+1;});});
  hfOpen(ev,{title:AI_HF[k][0],values:Object.entries(n).sort((a,b)=>String(a[0]).localeCompare(String(b[0]),undefined,{numeric:true})),
    selected:AIHF[k]||[],apply:v=>{AIHF[k]=v;aiDraw();}});}
const aiCan=l=>['admin','manager'].includes(ME.role)||(ME.role==='sales'&&l.assigned_to===ME.id);
const aiToday=()=>localDay(new Date());
const aiMonth=()=>aiToday().slice(0,7);
const aiOver=d=>d&&d<aiToday();
const aiThisMonth=d=>d&&d.slice(0,7)===aiMonth();
async function renderAfterInst(){
  const won=await fetchWon();
  if(VIEW!=='aftersale')return;
  AIROWS=won.filter(l=>hasPart(l,'Installation')&&instDoneOn(l))
    .sort((a,b)=>String(instDoneOn(b)).localeCompare(String(instDoneOn(a))));
  const over=AIROWS.filter(l=>aiDue(l).some(aiOver)).length;
  const month=AIROWS.filter(l=>aiDue(l).some(aiThisMonth)).length;
  const btn=(k,t)=>`<button class="${AIF.due===k?'on':''}" onclick="AIF.due='${k}';aiDraw()">${t}</button>`;
  $('main').style.maxWidth='none';
  $('main').innerHTML=asTabs()+`
    <h2 style="margin-bottom:14px">After installation</h2>
    <div class="stats">
      <div class="stat hero ${over?'alert':''}"><div class="n">${over}</div><div class="l">Overdue</div></div>
      <div class="stat"><div class="n">${month}</div><div class="l">Due this month</div></div>
      <div class="stat"><div class="n">${AIROWS.length}</div><div class="l">Finished installations</div></div>
    </div>
    <div class="toolbar">
      <input placeholder="Search customer, ref or phone…" value="${esc(AIF.q)}" oninput="AIF.q=this.value;aiDraw()">
      <div class="scope" id="ai-due">${btn('','All')}${btn('over','Overdue')}${btn('month','Due this month')}</div>
      <span class="spacer"></span>
      <button class="btn-line" onclick="exportAfterInst()">Export CSV</button>
    </div>
    <div id="ai-chips"></div>
    <div class="tablewrap" id="ai-wrap"></div>`;
  aiDraw();
}
function aiRows(){
  let rows=AIROWS;
  if(AIF.due==='over')rows=rows.filter(l=>aiDue(l).some(aiOver));
  if(AIF.due==='month')rows=rows.filter(l=>aiDue(l).some(aiThisMonth));
  Object.entries(AIHF).forEach(([k,v])=>{if(v&&v.length)rows=rows.filter(l=>[].concat(AI_HF[k][1](l)).some(x=>v.includes(x)));});
  if(AIF.q){const q=AIF.q.toLowerCase();
    rows=rows.filter(l=>[l.customer_name,l.ref_id,l.phone].some(v=>String(v||'').toLowerCase().includes(q)));}
  return rows;
}
function aiCell(l,[k,,t]){
  const v=l[k]??'', dis=aiCan(l)&&(t!=='qty'||ME.role==='admin')?'':' disabled';
  if(t==='qty')return `<td class="aiqty"><input type="text" inputmode="numeric" value="${esc(String(v))}"${dis} oninput="numIn(this,true)" onchange="aiSave('${l.id}','${k}',this)"></td>`;
  if(t==='date'){
    const due=k!=='service_contact_date', box=(val,i)=>`<input type="date"${due&&aiOver(val)?' class="aiover"':''} value="${esc(val||'')}"${dis} onchange="${i?`aiSaveMore('${l.id}','${k}',${i-1},this)`:`aiSave('${l.id}','${k}',this)`}">`;
    const more=aiMoreOf(l,k), n=aiBoxes(l,k);
    const plus=!due&&!dis?`<button class="aiplus" title="Add another contact date" onclick="aiAddContact('${l.id}')">+</button>`:'';
    return `<td class="nowrap"><div class="aidates">${[v,...Array.from({length:n-1},(_,i)=>more[i])].map(box).join('')}${plus}</div></td>`;}
  return `<td><textarea rows="2"${dis} onchange="aiSave('${l.id}','${k}',this)">${esc(v)}</textarea></td>`;
}
function aiDraw(){
  const box=$('ai-wrap');if(!box)return;
  document.querySelectorAll('#ai-due button').forEach(b=>b.classList.toggle('on',b.getAttribute('onclick').includes(`'${AIF.due}'`)));
  const rows=aiRows();
  const ch=$('ai-chips');if(ch)ch.innerHTML=hfChips(Object.keys(AI_HF).map(k=>[AI_HF[k][0],AIHF[k],`AIHF['${k}']=[];aiDraw()`]),'AIHF={};aiDraw()');
  if(!rows.length){box.innerHTML=blank(AIROWS.length?'No matches':'No finished installation yet',
    AIROWS.length?'Nothing fits the search or the filter.':'A job appears here once its installation is finished.');return;}
  box.innerHTML=`<table class="table-compact aitable"><thead><tr><th class="rowno">No</th><th>Ref ID</th><th>Customer</th><th>Phone</th>
    <th>${aiHead('eng','Sale engineer')}</th><th>${aiHead('inst','Installed')}</th>${AI_COLS.map(c=>`<th>${aiHead(c[0],c[1])}</th>`).join('')}</tr></thead><tbody>`
    +rows.map((l,i)=>`<tr><td class="rowno">${i+1}</td><td class="refid">${esc(l.ref_id||'—')}</td>
      <td><b class="nm">${esc(l.customer_name||'—')}</b></td>
      <td class="phone">${l.phone?phoneCell(l.phone):'<span class="quiet">—</span>'}</td>
      <td class="nowrap">${esc(staffName(l.assigned_to))}</td>
      <td class="nowrap">${fmtDate(localDay(instDoneOn(l)))}</td>
      ${AI_COLS.map(c=>aiCell(l,c)).join('')}</tr>`).join('')+`</tbody></table>`;
}
async function aiSave(id,k,el){
  const l=AIROWS.find(x=>x.id===id);if(!l||!aiCan(l))return;
  const qty=k.endsWith('_qty');
  if(qty&&ME.role!=='admin')return;
  const v=qty?(el.value.trim()===''?null:parseInt(el.value,10)):(el.value.trim()||null);
  const {data,error}=await sb.from('leads').update({[k]:v}).eq('id',id).select('id');
  if(error||!data||!data.length){toast('Could not save. '+(error?why(error):'Not allowed for this customer.'));el.value=l[k]||'';return;}
  l[k]=v;
  if(qty){toast('Saved');aiDraw();return;}
  if(k==='service_contact_date'&&v)logActivity(id,'note',null,null,'After installation contact: '+fmtDate(v),v);
  else if(el.type==='date')el.classList.toggle('aiover',aiOver(v));
  toast('Saved');
}
async function aiSaveMore(id,k,i,el){
  const l=AIROWS.find(x=>x.id===id);if(!l||!aiCan(l))return;
  const mk=AI_MORE[k], arr=[...aiMoreOf(l,k)];
  while(arr.length<i)arr.push(null);
  arr[i]=el.value||null;
  const {data,error}=await sb.from('leads').update({[mk]:arr}).eq('id',id).select('id');
  if(error||!data||!data.length){toast('Could not save. '+(error?why(error):'Not allowed for this customer.'));el.value=aiMoreOf(l,k)[i]||'';return;}
  l[mk]=arr;
  if(k==='service_contact_date'&&el.value)logActivity(id,'note',null,null,'After installation contact: '+fmtDate(el.value),el.value);
  else el.classList.toggle('aiover',aiOver(el.value));
  toast('Saved');
}
/* (+) on Contact date: one more empty box, kept only once a date is typed in it */
function aiAddContact(id){
  const l=AIROWS.find(x=>x.id===id);if(!l)return;
  l.service_contact_more=[...aiMoreOf(l,'service_contact_date'),null];aiDraw();
}
function exportAfterInst(){
  downloadCSV('after-installation',['Ref ID','Customer','Phone','Sale engineer','Installed',...AI_COLS.map(c=>c[1])],
    aiRows().map(l=>[l.ref_id,l.customer_name,l.phone,staffName(l.assigned_to),localDay(instDoneOn(l)),...AI_COLS.map(c=>AI_MORE[c[0]]?aiDates(l,c[0]).join('; '):(l[c[0]]??''))]));
}
