/* ---------------- USERS (admin) ---------------- */
async function renderUsers(){
  if(ME.role!=='admin'){
    $('main').innerHTML=blank('Users are admin only','Ask an admin to add or change an account.');return;}
  const here=stillHere();
  const {data:users}=await sb.from('profiles').select('*').order('created_at');
  if(!here())return;
  LOGUSERS=users||[];
  /* three tabs (4 Dec 2026): the accounts, who logged in, what they changed */
  const tabs=`<div class="scope" role="group" aria-label="View" style="margin-bottom:14px">${[['users','Users'],['login','Login history'],['activity','Activity']]
    .map(([k,l])=>`<button class="${USERTAB===k?'on':''}" aria-pressed="${USERTAB===k}" onclick="USERTAB='${k}';renderUsers()">${l}</button>`).join('')}</div>`;
  if(USERTAB!=='users'){
    $('main').innerHTML=`<h2 style="margin-bottom:10px">Users</h2>${tabs}<div id="${USERTAB==='login'?'loginhist':'actlog'}"></div>`;
    return USERTAB==='login'?drawLoginHist():drawActivity();
  }
  /* the latest login row per person: one small read each, all at once */
  const seen={};await Promise.all((users||[]).map(u=>sb.from('login_log').select('at').eq('user_id',u.id)
    .order('at',{ascending:false}).limit(1).then(r=>{if(r.data&&r.data[0])seen[u.id]=r.data[0].at;},()=>{})));
  if(!here())return;
  $('main').innerHTML=`
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px"><h2 style="margin:0">Users</h2><span class="spacer" style="flex:1"></span><button class="btn-line" onclick="exportEverything()">Export everything</button></div>${tabs}
    <div class="hint"><b>Adding a new user is a two-step job:</b><br>
      1. Supabase dashboard: Authentication → Users → Add user → email + temporary password.<br>
      2. Here: fill this form to give them a CRM profile, then send them the temp password privately.</div>
    <div style="background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px;max-width:720px;margin-bottom:18px">
      <div class="grid2">
        <div><label>Email (must exactly match the auth user)</label><input id="u-email"></div>
        <div><label>Staff ID</label><input id="u-staff" placeholder="e.g. ENG001"></div>
        <div><label>Full name</label><input id="u-name"></div>
        <div><label>Role</label><select id="u-role">
          <option value="marketing">marketing</option><option value="sales">sale engineer</option>
          <option value="site_engineer">site_engineer (installation)</option>
          <option value="finance:manager">finance manager</option>
          <option value="finance">finance executive</option>
          <option value="procurement:manager">procurement manager</option>
          <option value="procurement">procurement executive</option>
          <option value="manager">sales manager (sales + marketing)</option><option value="admin">admin</option><option value="viewer">viewer (sees all, changes nothing)</option></select></div>
      </div>
      <div class="modal-actions"><button class="btn-sun" onclick="createProfile()">Create profile</button></div>
    </div>
    <div class="tablewrap"><table><thead><tr>
      <th>Name</th><th>Email</th><th>Staff ID</th><th>Role</th><th>Joined</th><th>Last seen</th><th>Status</th><th></th>
    </tr></thead><tbody>`+(users||[]).map(u=>`
      <tr><td><b>${esc(u.full_name)}</b></td><td>${esc(u.email)}</td><td>${esc(u.staff_id)}</td><td>${esc(roleWord(u))}</td>
      <td><input type="date" style="min-width:140px" value="${u.joined_date||''}" onchange="setJoined('${u.id}',this.value)" title="Drives the 90-day probation rate on the incentive"></td>
      <td class="nowrap">${seen[u.id]?esc(khTime(seen[u.id])):'—'}</td>
      <td>${u.is_active?'<span class="badge b-on">active</span>':'<span class="badge b-off">inactive</span>'}</td>
      <td>${u.id===ME.id?'':`<button class="btn-line" onclick="toggleUser('${u.id}',${!u.is_active})">${u.is_active?'Deactivate':'Reactivate'}</button>`}</td>
      </tr>`).join('')+`</tbody></table></div>`;
}
let USERTAB='users';

/* ---------------- LOGIN HISTORY (4 Dec 2026, client) ----------------
   Every sign-in and every time the app was opened signed in, newest first.
   Written by log_login() at boot; admin (and the viewer) read it. */
let LOGUSERS=[], LOGF={who:'',from:'',to:'',kind:''};
const khTime=t=>new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Phnom_Penh',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function setLogF(k,v){LOGF[k]=v;drawLoginHist();}
async function drawLoginHist(){
  const box=$('loginhist');if(!box)return;
  if(!LOGF.from&&!LOGF.to){const d=new Date();d.setDate(d.getDate()-30);LOGF.from=localDay(d);}
  const rows=await fetchAll(()=>{let q=sb.from('login_log').select('id,user_id,at,kind,device');
    if(LOGF.who)q=q.eq('user_id',LOGF.who);
    if(LOGF.kind)q=q.eq('kind',LOGF.kind);
    /* the date boxes are Cambodia days */
    if(LOGF.from)q=q.gte('at',LOGF.from+'T00:00:00+07:00');
    if(LOGF.to)q=q.lte('at',LOGF.to+'T23:59:59+07:00');
    return q.order('at',{ascending:false}).order('id',{ascending:false});});
  if(!$('loginhist'))return;
  const by={};LOGUSERS.forEach(u=>by[u.id]=u);
  const KIND={signin:'Signed in',open:'Opened the app'};
  const people=new Set(rows.map(r=>r.user_id)).size;
  LOGROWS=rows.map(r=>[khTime(r.at),by[r.user_id]?.full_name||'—',by[r.user_id]?roleWord(by[r.user_id]):'',KIND[r.kind]||r.kind,r.device||'']);
  box.innerHTML=`<div class="toolbar">
      <select onchange="setLogF('who',this.value)" style="max-width:220px"><option value="">Everyone</option>
        ${LOGUSERS.filter(u=>u.is_active||u.id===LOGF.who).map(u=>`<option value="${u.id}" ${LOGF.who===u.id?'selected':''}>${esc(u.full_name)}</option>`).join('')}</select>
      <select onchange="setLogF('kind',this.value)" style="max-width:180px"><option value="">Sign-ins and opens</option>
        <option value="signin" ${LOGF.kind==='signin'?'selected':''}>Signed in</option><option value="open" ${LOGF.kind==='open'?'selected':''}>Opened the app</option></select>
      <input type="date" value="${LOGF.from}" onchange="setLogF('from',this.value)"> to <input type="date" value="${LOGF.to}" onchange="setLogF('to',this.value)">
      <span class="spacer"></span><span style="color:var(--ink-soft);font-size:13px">${rows.length} ${rows.length===1?"login":"logins"} · ${people} ${people===1?'person':'people'}</span>
      <button class="btn-line" onclick="downloadCSV('login-history',['When (Cambodia)','Name','Role','What','Device'],LOGROWS)">Export CSV</button>
    </div>
    ${rows.length?`<div class="tablewrap"><table class="table-compact" style="min-width:0"><thead><tr><th>When</th><th>Name</th><th>Role</th><th>What</th><th>Device</th></tr></thead><tbody>
      ${LOGROWS.slice(0,500).map(r=>`<tr><td class="nowrap">${esc(r[0])}</td><td><b class="nm">${esc(r[1])}</b></td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td></tr>`).join('')}
    </tbody></table></div>${rows.length>500?`<div style="color:var(--ink-soft);font-size:13px;margin-top:6px">First 500 of ${rows.length} on screen; Export CSV has all.</div>`:''}`
    :`<div style="color:var(--ink-soft);padding:14px 0">No logins in these dates.</div>`}`;
}
let LOGROWS=[];
async function createProfile(){
  const email=$('u-email').value.trim().toLowerCase();
  const staff=$('u-staff').value.trim(),name=$('u-name').value.trim(),[role,sub]=$('u-role').value.split(':');
  if(!email||!staff||!name){toast('All fields are required');return;}
  const {error}=await sb.rpc('admin_create_profile',{p_email:email,p_staff_id:staff,p_full_name:name,p_role:role});
  if(error){toast(error.message.includes('not found')?'No auth user with that email. Do step 1 first.':'Create failed');console.error(error);return;}
  if(sub){const r=await sb.from('profiles').update({sub_role:sub}).eq('email',email);
    if(r.error){toast('Profile created, but the manager level did not save. '+why(r.error));renderUsers();return;}}
  toast('Profile created');renderUsers();
}
/* the joining date is what puts somebody on the probation rate, so it is
   editable here rather than only at creation */
async function setJoined(id,v){
  const {error}=await sb.from('profiles').update({joined_date:v||null}).eq('id',id);
  if(error){toast('Could not save the date. '+why(error));console.error(error);return;}
  toast('Joining date saved');
}
async function toggleUser(id,active){
  const {error}=await sb.from('profiles').update({is_active:active}).eq('id',id);
  if(error){toast('Failed');return;}toast(active?'User reactivated':'User deactivated');renderUsers();
}


/* ---------------- ACTIVITY (4 Dec 2026, client) ----------------
   Every add, change and delete on the main tables, written by the database
   trigger fn_audit into audit_log - who, when, and before -> after for each
   field that changed. Admin (and the viewer) read it. */
let ACTF={who:'',from:'',to:'',tbl:'',act:'',q:''}, ACTROWS=[];
const ACT_TBL={leads:'Lead',lead_financials:'Sale value',lead_finance:'Contract',lead_payments:'Payment',
  lead_expected_payments:'Expected payment',quotations:'Quotation',quotation_docs:'Quotation sheet',
  after_sales:'After-sale case',install_days_off:'Day not worked',lead_activities:'Remark / stage',
  profiles:'User',targets:'Target',vocabularies:'List value',agent_details:'Agent',
  incentive_settings:'Incentive settings',products:'Product',edc_branch_pins:'EDC branch',loan_repayments:'Loan repayment'};
const ACT_DO={insert:'Added',update:'Changed',delete:'Deleted'};
function setActF(k,v){ACTF[k]=v;drawActivity();}
function actVal(k,v){
  if(v==null||v==='')return '(empty)';
  if(typeof v==='object')v=JSON.stringify(v);
  v=String(v);
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(v)){const p=LOGUSERS.find(u=>u.id===v);if(p)return p.full_name;}
  if(/stage/.test(k)){const st=STAGES.find(s=>s.stage_code===v);if(st)return st.stage_name;}
  return v.length>80?v.slice(0,80)+'…':v;
}
const actField=k=>k.replace(/_usd$/,' ($)').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
function actDetail(r){
  const c=r.changes||{};
  if(r.action==='update')return Object.entries(c).map(([k,[a,b]])=>actField(k)+': '+actVal(k,a)+' → '+actVal(k,b)).join('; ');
  const keys=['customer_name','phone','note','from_stage','to_stage','amount_usd','paid_on','price_usd','expected_on',
    'issue_date','problem_detail','off_on','reason','metric','month','value','list_key','full_name','role','name','brand','model_code'];
  return keys.filter(k=>c[k]!=null&&c[k]!=='').map(k=>actField(k)+': '+actVal(k,c[k])).join('; ');
}
async function drawActivity(){
  const box=$('actlog');if(!box)return;
  if(!ACTF.from&&!ACTF.to){const d=new Date();d.setDate(d.getDate()-7);ACTF.from=localDay(d);}
  const [rows,leads]=await Promise.all([fetchAll(()=>{let q=sb.from('audit_log').select('*');
      if(ACTF.who)q=ACTF.who==='system'?q.is('user_id',null):q.eq('user_id',ACTF.who);
      if(ACTF.tbl)q=q.eq('tbl',ACTF.tbl);
      if(ACTF.act)q=q.eq('action',ACTF.act);
      if(ACTF.from)q=q.gte('at',ACTF.from+'T00:00:00+07:00');
      if(ACTF.to)q=q.lte('at',ACTF.to+'T23:59:59+07:00');
      return q.order('at',{ascending:false}).order('id',{ascending:false});}),
    fetchAll(()=>sb.from('leads').select('id,ref_id,customer_name').order('id'))]);
  if(!$('actlog'))return;
  const L={};leads.forEach(l=>L[l.id]=l);
  const by={};LOGUSERS.forEach(u=>by[u.id]=u);
  let all=rows.map(r=>{const l=L[r.lead_id];return [khTime(r.at),r.user_id?(by[r.user_id]?.full_name||'—'):'System',
    (ACT_DO[r.action]||r.action)+' '+(ACT_TBL[r.tbl]||r.tbl),l?(l.ref_id||''):'',l?l.customer_name:'',actDetail(r)];});
  const q=ACTF.q.trim().toLowerCase();
  if(q)all=all.filter(r=>(r[3]+' '+r[4]+' '+r[5]).toLowerCase().includes(q));
  ACTROWS=all;
  const opt=(v,l,cur)=>`<option value="${v}" ${cur===v?'selected':''}>${esc(l)}</option>`;
  box.innerHTML=`<div class="toolbar">
      <select onchange="setActF('who',this.value)" style="max-width:200px">${opt('','Everyone',ACTF.who)}
        ${LOGUSERS.filter(u=>u.is_active||u.id===ACTF.who).map(u=>opt(u.id,u.full_name,ACTF.who)).join('')}${opt('system','System',ACTF.who)}</select>
      <select onchange="setActF('tbl',this.value)" style="max-width:190px">${opt('','Everything',ACTF.tbl)}
        ${Object.entries(ACT_TBL).map(([k,l])=>opt(k,l,ACTF.tbl)).join('')}</select>
      <select onchange="setActF('act',this.value)" style="max-width:150px">${opt('','Add, change, delete',ACTF.act)}
        ${Object.entries(ACT_DO).map(([k,l])=>opt(k,l,ACTF.act)).join('')}</select>
      <input type="date" value="${ACTF.from}" onchange="setActF('from',this.value)"> to <input type="date" value="${ACTF.to}" onchange="setActF('to',this.value)">
      <input placeholder="Ref, customer or word" value="${esc(ACTF.q)}" onchange="setActF('q',this.value)" style="max-width:200px">
      <span class="spacer"></span><span style="color:var(--ink-soft);font-size:13px">${all.length} ${all.length===1?'action':'actions'}</span>
      <button class="btn-line" onclick="downloadCSV('activity',['When (Cambodia)','Who','What','Ref','Customer','Details'],ACTROWS)">Export CSV</button>
    </div>
    ${all.length?`<div class="tablewrap"><table class="table-compact" style="min-width:0"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Ref</th><th>Customer</th><th>Details</th></tr></thead><tbody>
      ${all.slice(0,500).map(r=>`<tr><td class="nowrap">${esc(r[0])}</td><td><b class="nm">${esc(r[1])}</b></td><td class="nowrap">${esc(r[2])}</td>
        <td class="nowrap">${esc(r[3])}</td><td>${esc(r[4])}</td><td style="max-width:520px">${esc(r[5])}</td></tr>`).join('')}
    </tbody></table></div>${all.length>500?`<div style="color:var(--ink-soft);font-size:13px;margin-top:6px">First 500 of ${all.length} on screen; Export CSV has all.</div>`:''}`
    :`<div style="color:var(--ink-soft);padding:14px 0">Nothing in these dates.</div>`}`;
}

/* ---------------- EXPORT EVERYTHING (11 Dec 2026, client) ----------------
   One Excel file, three sheets, admin only: Leads (one row per customer,
   every field, won-deal money as extra columns), Timeline (one row per thing
   that happened: payments, promised payments, quotations, remarks, stage
   moves, after-sale cases) and Settings (users, lists, products, agents,
   targets, incentive). Ids are written as names. */
async function exportEverything(){
  if(ME.role!=='admin'){toast('Admin only');return;}
  toast('Building the export…');
  if(!window.XLSX)await new Promise((ok,no)=>{const x=document.createElement('script');
    x.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';x.onload=ok;x.onerror=no;document.head.appendChild(x);});
  const all=(t,o)=>fetchAll(()=>sb.from(t).select('*').order(o||'id'));
  const safe=p=>p.then(r=>r,()=>[]);
  const [leads,fin,fins,pays,exp,quots,acts,cases,profs,vocab,prods,agents,targets,incset,locks]=await Promise.all([
    all('leads'),safe(all('lead_finance','lead_id')),safe(all('lead_financials','lead_id')),safe(all('lead_payments')),
    safe(all('lead_expected_payments')),safe(all('quotations')),safe(all('lead_activities')),safe(all('after_sales')),
    safe(all('profiles')),safe(all('vocabularies')),safe(all('products')),safe(all('agent_details','name')),
    safe(all('targets')),safe(all('incentive_settings')),safe(all('incentive_locks','month'))]);
  await loadQNet();
  const who={};profs.forEach(p=>who[p.id]=p.full_name);
  const L={};leads.forEach(l=>L[l.id]=l);
  const nice=k=>k.replace(/_usd$/,' (USD)').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
  const isId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/.test(v);
  const val=v=>v==null?'':isId(v)?(who[v]||(L[v]?(L[v].ref_id||L[v].customer_name):v)):typeof v==='object'?JSON.stringify(v):v;
  const F={};fin.forEach(r=>F[r.lead_id]=r);const S={};fins.forEach(r=>S[r.lead_id]=r);
  /* sheet 1: one row per lead */
  const skip=new Set(['id','ref_id','customer_name','stage_code','qualification','assigned_to','is_deleted']);
  const leadRows=leads.map(l=>{const o={'Ref ID':l.ref_id||'','Customer':l.customer_name||'',
      'Stage':stageName(l.stage_code),'Qualification':qualText(l),'Lost type':l.stage_code==='closed_lost'?lostType(l):'',
      'Salesperson':who[l.assigned_to]||'','Deleted':l.is_deleted?'Yes':''};
    Object.keys(l).forEach(k=>{if(!skip.has(k)&&!(nice(k) in o))o[nice(k)]=val(l[k]);});
    const s=S[l.id];if(s){o['Sale value (USD)']=s.final_sale_usd??'';o['Loan paid on']=s.loan_paid_on||'';}
    const f=F[l.id];if(f)Object.keys(f).forEach(k=>{if(k!=='lead_id')o['Contract: '+nice(k)]=val(f[k]);});
    return o;});
  /* sheet 2: one row per event, oldest first */
  const ref=id=>(L[id]||{}).ref_id||'',cust=id=>(L[id]||{}).customer_name||'';
  const ev=[];
  const push=(date,type,lead,by,amount,details)=>ev.push({'Date':date?String(date).slice(0,10):'','Type':type,'Ref ID':ref(lead),'Customer':cust(lead),
    'Who':who[by]||'','Amount (USD)':amount??'','Details':details||''});
  pays.forEach(p=>push(p.paid_on,'Payment',p.lead_id,p.created_by,Number(p.amount_usd||0),
    [p.note,p.other_fee_usd?('Fee '+p.other_fee_usd+(p.other_fee_note?' '+p.other_fee_note:'')):'',p.count_month?('Counted in '+String(p.count_month).slice(0,7)):''].filter(Boolean).join(' · ')));
  exp.forEach(p=>push(p.expected_on,'Promised payment',p.lead_id,p.created_by,Number(p.amount_usd||0),p.note));
  quots.forEach(q=>push(q.released_date||q.created_at,'Quotation',q.lead_id,q.provided_by,qNet(q),
    [qTypeName(q),qNet(q)<Number(q.price_usd)?'before discount '+fmtMoney(q.price_usd):'',q.system_type,q.ampere_phase,q.panel_pcs!=null?q.panel_pcs+' pcs '+(q.panel_brand||'')+(q.panel_watt?' '+q.panel_watt+'W':''):'',
     q.inverter_brand?(q.inverter_pcs||1)+' x '+q.inverter_brand+' '+(q.inverter_kw||'')+'kW':'',
     q.battery_brand?q.battery_brand+' '+(q.battery_kwh||'')+'kWh':'',q.note].filter(Boolean).join(' · ')));
  acts.forEach(a=>{const stage=a.activity_type==='stage_change';
    push(a.note_date||a.created_at,stage?'Stage move':a.activity_type==='note'?'Remark':nice(a.activity_type||'Remark'),a.lead_id,a.actor_id,'',
      stage?[a.from_stage?stageName(a.from_stage):'',stageName(a.to_stage)].filter(Boolean).join(' → ')+(a.note?' · '+a.note:''):a.note);});
  cases.forEach(c=>push(c.issue_date||c.created_at,'After-sale case',c.lead_id,c.created_by,'',
    ['Status: '+(c.status||''),c.cause?'Cause: '+c.cause:'',c.problem_detail?'Problem: '+c.problem_detail:'',c.solution?'Solution: '+c.solution:'',
     c.solved_by?'Solved by: '+c.solved_by:'',c.pic_name?'PIC: '+c.pic_name:'',
     [c.level1_date,c.level2_date,c.level3_date].filter(Boolean).length?'Levels: '+[c.level1_date,c.level2_date,c.level3_date].filter(Boolean).join(', '):''].filter(Boolean).join(' · ')));
  ev.sort((a,b)=>String(a.Date).localeCompare(String(b.Date)));
  /* sheet 3: settings, one block per section */
  const set=[];const row=(sec,o)=>set.push(Object.assign({'Section':sec},o));
  profs.forEach(p=>row('User',{'Name':p.full_name,'Detail 1':p.email,'Detail 2':roleWord?roleWord(p):p.role,'Detail 3':p.is_active?'On':'Off',
    'Detail 4':p.joined_date?'Joined '+p.joined_date:'','Detail 5':p.probation_until?'Probation until '+p.probation_until+(p.probation_pct!=null?' at '+p.probation_pct+'%':''):'',
    'Detail 6':p.position||'','Detail 7':p.sales_off?'Off the sales team':''}));
  vocab.forEach(v=>row('List: '+((VOCAB_LISTS.find(x=>x[0]===v.list_key)||[])[1]||v.list_key),{'Name':v.value,'Detail 1':v.is_active?'In use':'Hidden','Detail 2':v.detail||''}));
  prods.forEach(p=>row('Product',{'Name':[p.brand,p.size].filter(Boolean).join(' '),'Detail 1':p.kind,'Detail 2':p.model_code||'','Detail 3':p.phase||'','Detail 4':p.is_active?'In use':'Hidden'}));
  agents.forEach(a=>row('Agent',{'Name':a.name,'Detail 1':a.phone||'','Detail 2':a.bank_name||'','Detail 3':a.bank_account||'','Detail 4':a.bank_account_name||'','Detail 5':a.contract_date?'Contract '+a.contract_date:''}));
  targets.forEach(t=>row('Target',{'Name':t.metric,'Detail 1':String(t.month).slice(0,7),'Detail 2':t.profile_id?(who[t.profile_id]||''):'Company','Detail 3':t.value}));
  incset.forEach(s=>row('Incentive settings',{'Name':'Tiers','Detail 1':JSON.stringify(s.tiers),'Detail 2':'Override '+s.override_pct+'%','Detail 3':'Held '+s.held_pct+'% for '+s.held_months+' months'}));
  locks.forEach(k=>row('Incentive locked month',{'Name':String(k.month).slice(0,7),'Detail 1':'Locked '+String(k.locked_at).slice(0,10),'Detail 2':who[k.locked_by]||''}));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(leadRows),'Leads');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(ev),'Timeline');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(set),'Settings');
  XLSX.writeFile(wb,'solarworks-everything-'+localDay(new Date())+'.xlsx',{compression:true});
  EXPORTED={leads:leadRows.length,events:ev.length,settings:set.length};
  toast('Exported: '+leadRows.length+' leads, '+ev.length+' timeline rows, '+set.length+' settings');
}
let EXPORTED=null;
