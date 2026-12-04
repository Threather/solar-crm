/* ---------------- USERS (admin) ---------------- */
async function renderUsers(){
  if(ME.role!=='admin'){
    $('main').innerHTML=blank('Users are admin only','Ask an admin to add or change an account.');return;}
  const {data:users}=await sb.from('profiles').select('*').order('created_at');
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
  $('main').innerHTML=`
    <h2 style="margin-bottom:10px">Users</h2>${tabs}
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
