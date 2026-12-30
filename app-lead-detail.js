/* ---------------- LEAD DETAIL ---------------- */
async function openLead(id){
  const [{data:l,error},{data:acts},{data:quots},{data:fin}]=await Promise.all([
    sb.from('leads').select('*').eq('id',id).single(),
    sb.from('lead_activities').select('*').eq('lead_id',id).order('created_at',{ascending:false}),
    sb.from('quotations').select('*').eq('lead_id',id).order('created_at',{ascending:false}),
    /* returns nothing at all for marketing and the site engineer — the
       database refuses the row, the interface is not what hides it */
    sb.from('lead_financials').select('final_sale_usd,loan_from,loan_paid_on,payment_plan').eq('lead_id',id).maybeSingle()
  ]);
  if(error||!l){toast('Could not open lead');return;}
  /* a customer's other deals, so neither end of an expansion looks like a
     duplicate lead somebody forgot to close */
  const [{data:parent},{data:children},{data:qtot}]=await Promise.all([
    l.parent_lead_id
      ? sb.from('leads').select('id,ref_id,customer_name,stage_entered_at').eq('id',l.parent_lead_id).maybeSingle()
      : Promise.resolve({data:null}),
    sb.from('leads').select('id,ref_id,stage_code').eq('parent_lead_id',id).eq('is_deleted',false),
    (quots||[]).length?sb.from('quotation_docs').select('quotation_id,total_usd,updated_at').eq('label','A').in('quotation_id',quots.map(q=>q.id)):Promise.resolve({data:[]})
  ]);
  (quots||[]).forEach(q=>delete QNET[q.id]);Object.assign(QNET,qnetMap(qtot));LEADACTS=acts||[];
  /* sales may not be able to read the first deal: its ref and won date come
     from the database's own lookup */
  let first=parent;
  if(!first&&l.parent_lead_id&&canSeeMoney()){if(!FIRSTD[id])await loadFirstDeals();first=FIRSTD[id]||null;}
  const isAdmin=ME.role==='admin';
  const isSales=ME.role==='sales'&&l.assigned_to===ME.id;
  /* marketing owns their own leads, plus anything still in an early stage */
  const isMkt=ME.role==='marketing'&&(l.created_by===ME.id||EARLY_STAGES.includes(l.stage_code));
  const isSiteEng=ME.role==='site_engineer'&&l.site_engineer_id===ME.id;
  /* The sales and marketing manager does everything their two teams do
     (10 Sep 2026). They already saw every lead and every sale value; now they
     can key in a system, quote, and own customer identity as well. Kevin's
     call - a manager who cannot do their people's job cannot cover for them. */
  const isMgr=ME.role==='manager';
  /* a channel picked by mistake can be put right by whoever picks it -
     marketing on their own lead - and by the manager and admin (30 Sep 2026) */
  const canChan=isAdmin||isMgr||(ME.role==='marketing'&&l.created_by===ME.id);
  const canAssign=isAdmin||isMgr;
  /* sales and engineering are one role now, so the owner does the key-in too */
  const canEng=isAdmin||isSales||isMgr;
  /* Each role gets its own part of the lead and nothing else. The
     specification box belongs to whoever builds and prices a system, so
     marketing, finance and the site engineer do not see it — the site
     engineer reads BOQ and the map link from their own Installation box,
     which carries both already. */
  const seeEng=['sales','manager','admin'].includes(ME.role);
  /* installation belongs to the site engineer and the roles that hand work
     to them. Finance read the delivery confirmation on their own screen. */
  const seeInstall=['sales','manager','admin','site_engineer'].includes(ME.role);
  /* stage, follow-up and remarks are the day-to-day, open to whoever works the lead */
  const canSales=isAdmin||isMgr||isSales||isMkt;
  /* customer identity is marketing's to keep. Sales get one pass at it, then it
     locks; admin can reopen it. */
  const canCustomer=isAdmin||isMkt||isMgr||(isSales&&!l.customer_locked);
  /* Marketing capture a phone number once. After that only admin can change
     it: a number quietly corrected is a lead that silently becomes a
     different customer, and the round-robin has already assigned it. */
  /* the manager gets both teams' rules on the phone, not a wider one: they may
     capture a number that is not there, or correct one while the customer box
     is still open, exactly as marketing and sales may. */
  /* a past month's lead lost with no number - the nightly job disqualifies
     those - takes no number afterwards; only admin may (Kevin, 2 Oct 2026) */
  const pastNoPhone=l.stage_code===LOST&&!l.phone
    &&(l.lead_date||localDay(l.created_at)).slice(0,7)<localDay(new Date()).slice(0,7);
  const canPhone=isAdmin||(!pastNoPhone&&((isMkt&&!l.phone)||(isSales&&!l.customer_locked)
    ||(isMgr&&(!l.phone||!l.customer_locked))));
  const phoneLocked=isMkt&&!!l.phone;
  const custLocked=isSales&&l.customer_locked;
  /* matches quotations_insert: the salesperson on the lead, or admin */
  const canQuote=isAdmin||isSales||isMgr;
  const canSite=isAdmin||isSiteEng;
  const canMoney=isAdmin||isMgr||isSales;
  const contacted=(acts||[]).filter(a=>['call','note','stage_change'].includes(a.activity_type)).length;
  /* what sales asks first: how old, how stale, what was quoted, what was said */
  LEADQUOTS=quots||[];LEADFIN=fin||{};
  LEADPLAN=Array.isArray(fin?.payment_plan)?fin.payment_plan:[];PLANLEAD=l;PLANDOCTOT={};
  if(LEADPLAN.length)setTimeout(()=>planLoadBase().then(()=>{const w=$('d-planwrap');if(w&&PLANLEAD===l)w.innerHTML=planView(!!w.querySelector('button'));}),0);
  const lastQuots=quotLatest(quots);
  /* newest first, by the day the contact happened rather than the day it was typed */
  /* the Remarks box is what was said to the customer; the app's own lines
     stay in the history tab below, which is the audit trail */
  const allRemarks=humanNotes(acts).sort((x,y)=>remarkDate(y).localeCompare(remarkDate(x)));
  const recentNotes=allRemarks.slice(0,3);
  const canEditAny=(canSales||canEng||canSite||canAssign)&&!ME.viewer;

  /* someone who cannot see the sale value must not be able to close a deal
     either, or they hit the "enter the final sale value" guard with no field
     to fill it in */
  const stageList=canMoney?STAGES:STAGES.filter(s=>!TERMINAL.includes(s.stage_code)||s.stage_code===l.stage_code);
  const stgOpts=stageList.map(s=>opt(s.stage_code,l.stage_code).replace(`>${esc(s.stage_code)}<`,`>${esc(s.stage_name)}<`)).join('');
  /* assignment dropdowns: always include current assignee even if role changed (bug fix) */
  const salesPeople=assignable(l.assigned_to);
  const salesOpts=`<option value="">Pool (unassigned)</option>`+salesPeople.map(s=>`<option value="${s.id}" ${s.id===l.assigned_to?'selected':''}>${esc(assignLabel(s))}</option>`).join('');
  const PV=l.province||l.city_province||'Phnom Penh';

  /* Marketing owns customer identity, not where the deal has got to. They get
     their own date and the remark box and nothing else: no stage, no sales
     follow-up, no BOQ, no close date, no lost reason. */
  const mktWorkHtml=`<div class="section sec-sales"><h4>Working</h4>
      <div class="grid2">
        <div><label>Marketing follow-up</label><input id="d-mktfollow" type="date" value="${l.mkt_follow_up_date||''}" title="Marketing's own date, separate from the sales follow-up"></div>
      </div>
      <label style="margin-top:10px;display:block">Add remark</label>
      <div class="noterow">
        <input id="d-notedate" type="date" value="${localDay(new Date())}" title="The day it happened">
        <textarea id="d-note" rows="2" placeholder="What happened?"></textarea>
      </div>
    </div>`;
  /* each role opens on the part of the lead that is theirs to fill in */
  const workHtml=isMkt?mktWorkHtml:canSales?`<div class="section sec-sales"><div class="workhead"><h4>Working</h4>
        ${canEng?`<div class="exsw" role="group" aria-label="Customer"><button type="button" data-v="0" aria-pressed="${!isExisting(l)}" onclick="dExist(0)">New Customer</button><button type="button" data-v="1" aria-pressed="${isExisting(l)}" onclick="dExist(1)">Existing Customer</button></div>
        <input type="hidden" id="d-exist" value="${isExisting(l)?1:0}">`:''}</div>
      <div class="grid2">
        <div><label>Stage</label><select id="d-stage">${stgOpts}</select>${wonWaiting(l)?`<div class="waitline">Waiting for admin approval</div>`:''}</div>
        <div><label>Next follow-up</label><input id="d-follow" type="date" value="${l.next_follow_up||''}"></div>
        ${canMoney?`<div id="d-salewrap" style="display:${(l.stage_code===WON||fin?.final_sale_usd!=null)?'block':'none'}">
          <label>Final sale value (USD)</label>${numBox('d-sale',fin?.final_sale_usd,{money:1})}</div>`:''}
        ${canMoney&&fin?.loan_from?`<div><label>Loan</label><div class="loanline ${fin.loan_paid_on?'paid':''}">${fin.loan_from==='Han'?'Han personal loan · '+(fin.loan_paid_on?'paid off '+esc(fmtDate(fin.loan_paid_on)):'running'):'Han company loan · '+(fin.loan_paid_on?'paid in full '+esc(fmtDate(fin.loan_paid_on)):'still paying')}</div></div>`:''}

        ${seeEng?`<div><label>Deal type</label><select id="d-dtype" onchange="dDealType()" ${canEng?'':'disabled'}>
          ${Object.entries(DEAL_KINDS).map(([k,w])=>`<option value="${k}" ${dealKind(l)===w?'selected':''}>${w}</option>`).join('')}</select>
          <input id="d-dother" value="${esc(l.deal_type_other||'')}" placeholder="What kind of deal is it?" ${canEng?'':'disabled'} style="margin-top:6px;${l.deal_type==='other'?'':'display:none'}"></div>
        <div id="d-svcwrap" ${isService(l)?'':'style="display:none"'}><label>Services</label>
          <div class="svcticks">${DEAL_SERVICES.map(v=>`<label><input type="checkbox" class="d-svc" value="${esc(v)}" ${(l.deal_services||[]).includes(v)?'checked':''} ${canEng?'':'disabled'} onchange="dSvcSync()"> ${esc(v)}</label>`).join('')}</div>
          <input type="hidden" id="d-svcs" value="${esc((l.deal_services||[]).join(','))}"></div>
        <div class="d-boqbox" ${isService(l)?'style="display:none"':''}><label>BOQ release</label><select id="d-boq" ${canEng?'':'disabled'}>${optList(BOQ_STATUS,l.boq_status)}</select></div>
        <div class="d-boqbox" ${isService(l)?'style="display:none"':''}><label>BOQ date</label><input id="d-boqdate" type="date" value="${l.boq_date||''}" ${canEng?'':'disabled'}></div>
        <div><label>Estimated close date</label><input id="d-closedate" type="date" value="${l.expected_close_date||''}" ${canEng?'':'disabled'} title="Optional. When you expect this to be signed — usually set once the quotation has gone out."></div>`:''}
        ${canMoney&&(LEADPLAN.length||l.stage_code==='agreement_signoff')?`<div style="grid-column:1/-1" id="d-planwrap">${planView(canEng)}</div>`:''}
        ${l.stage_code===LOST?`<!-- Remark is sales' own words; Revised remark is admin's standard wording
             of it, which the dashboards count (Kevin, 29 Sep 2026) -->
        <div style="grid-column:1/-1"><label>Remark</label><input id="d-lostnote" value="${esc(l.lost_note||'')}" placeholder="Why the customer did not go ahead" ${canSales?'':'disabled'}></div>
        <div style="grid-column:1/-1"><label>Revised remark</label><input id="d-lostrev" value="${esc(l.lost_note_revised||'')}" placeholder="Standard wording, set by admin" ${isAdmin?'':'disabled'}></div>`:''}
        ${(isMkt||isAdmin||ME.role==='manager')?`<div><label>Marketing follow-up</label><input id="d-mktfollow" type="date" value="${l.mkt_follow_up_date||''}" ${(isMkt||isAdmin)?'':'disabled'} title="Marketing's own date, separate from the sales follow-up"></div>`:''}
      </div>
      <label style="margin-top:10px;display:block">Add remark</label>
      <div class="noterow">
        <input id="d-notedate" type="date" value="${localDay(new Date())}" title="The day it happened">
        <textarea id="d-note" rows="2" placeholder="What happened?"></textarea>
      </div>
    </div>`:'';
  /* the contact log stays, the money in it does not. The app writes the
     quotation price into a remark and anyone can type one into a note, so any
     figure is masked for the roles that see no money: marketing, and the site
     engineer, who reads the specification but never the price. */
  const hideMoney=['marketing','site_engineer'].includes(ME.role);
  const noteFor=n=>hideMoney?String(n||'').replace(/\$\s?[\d,]+(?:\.\d+)?/g,'$—'):n;
  const remarkHtml=recentNotes.length?`<div class="recent"><h4>Remarks (${allRemarks.length})</h4>${recentNotes.map(a=>`
      <div class="r-item"><div class="r-meta">${fmtDate(remarkDate(a))} · ${esc(staffName(a.actor_id))}</div>
      <div class="r-note">${esc(noteFor(a.note))}</div></div>`).join('')}
      ${(allRemarks.length>recentNotes.length&&!isMkt)?`<span class="days">${allRemarks.length-recentNotes.length} more in the history below</span>`:''}</div>`:'';
  const custHtml=`<div class="section sec-cust"><h4>Customer${custLocked?' · locked':''}</h4>
      ${custLocked?'<p class="lockmsg">Already corrected once. Ask an admin to reopen it.</p>':''}
      <div class="grid2">
        <div><label>Customer name</label><input id="d-name" value="${esc(l.customer_name||'')}" ${canCustomer?'':'disabled'}></div>
        <div><label>Customer type</label><select id="d-ctype" ${canCustomer?'':'disabled'}>${optList(CUSTOMER_TYPES,l.customer_type)}</select></div>
        ${(()=>{/* Description (client, 8 Dec 2026): a list admin keeps on Lists,
           or Other with the words typed. Sales, manager, admin write it. */
          const v=l.lead_description||'', inList=!v||LEAD_DESCS.includes(v), dis=canEng?'':'disabled';
          return `<div><label>Description</label><select id="d-descsel" ${dis} onchange="dDescPick()">
            <option value=""${v?'':' selected'}>—</option>${LEAD_DESCS.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')}
            <option value="__other"${inList?'':' selected'}>Other</option></select>
            <input id="d-desc" value="${esc(v)}" ${dis} placeholder="Type the description" style="margin-top:6px;${inList?'display:none':''}"></div>`;})()}
        <div><label>Phone${phoneLocked?' · captured':''}</label><input id="d-phone" value="${esc(l.phone||'')}" placeholder="Not captured yet" ${canPhone?'':'disabled'}${phoneLocked?' title="Already captured. Ask an admin to change it."':''}></div>
        ${isMkt?'':`<div><label>Qualification</label><input value="${qualText(l)}" disabled title="Follows the stage. Qualified from Telling Price onwards."></div>`}
        <div><label>Assigned sale engineer</label><select id="d-assign" ${canAssign?'':'disabled'}>${salesOpts}</select></div>
        ${canChan?`<div><label>Channel</label><select id="d-chan" onchange="dSubChan()">${optList(Object.keys(CHANNELS),l.lead_channel,false)}</select></div>
        <div><label>Sub-channel</label><select id="d-sub" onchange="dSubAgent()">${optList(subChanOf(l.lead_channel),l.lead_sub_channel)}</select></div>
        <div id="d-agentwrap" ${l.lead_sub_channel==='Agent'?'':'style="display:none"'}><label>Agent</label><select id="d-agent">${optList(AGENTS,l.agent_name||'')}</select></div>`
        :`<div><label>Channel</label><input value="${esc(l.lead_channel||l.lead_source||'—')}${l.lead_sub_channel?' / '+esc(l.lead_sub_channel):''}" disabled></div>
        ${l.agent_name?`<div><label>Agent</label><input value="${esc(l.agent_name)}" disabled></div>`:''}`}
        ${canChan||isAdmin
          /* whoever may change the channel gets what New lead shows for it:
             the referrer for Third Party, the event for Offline Marketing,
             following the channel as it is changed (30 Nov 2026). Admin
             still corrects the referrer on any lead (30 Sep 2026). */
          ?`<div class="d-refwrap" ${l.lead_channel==='Third_Party'||(isAdmin&&(l.referrer_name||l.referrer_phone))?'':'style="display:none"'}><label>Referrer name</label><input id="d-refname" value="${esc(l.referrer_name||'')}"></div>
            <div class="d-refwrap" ${l.lead_channel==='Third_Party'||(isAdmin&&(l.referrer_name||l.referrer_phone))?'':'style="display:none"'}><label>Referrer phone</label><input id="d-refphone" value="${esc(l.referrer_phone||'')}"></div>
            <div class="d-evwrap" ${l.lead_channel==='Offline_Marketing'?'':'style="display:none"'}><label>Event name</label><input id="d-evname" value="${esc(l.event_name||'')}"></div>
            <div class="d-evwrap" ${l.lead_channel==='Offline_Marketing'?'':'style="display:none"'}><label>Event date</label><input id="d-evdate" type="date" value="${l.event_date||''}"></div>`
          :(l.referrer_name&&!isMkt)?`<div><label>Referrer</label><input value="${esc(l.referrer_name)} ${esc(l.referrer_phone||'')}" disabled></div>`:''}
        ${isAdmin&&l.customer_locked?`<div><label>Customer lock</label><button class="btn-line" onclick="unlockCustomer('${l.id}')">Reopen for sales</button></div>`:''}
      </div>
    </div>

    <div class="section sec-addr"><h4>Site</h4>
      <div class="grid2">
        <div style="grid-column:1/-1"><label>Address</label><input id="d-addr" value="${esc(l.site_address||'')}" ${canCustomer?'':'disabled'}></div>
        <div><label>Province / City</label><select id="d-prov" onchange="dProv()" ${canCustomer?'':'disabled'}>${optList(PROVINCES,PV,false)}</select></div>
        <div><label>District</label><select id="d-district" onchange="dDist()" ${canCustomer?'':'disabled'}>${optList(Object.keys(GEO[PV]||{}),l.district)}</select></div>
        <div><label>Commune</label><select id="d-commune" ${canCustomer?'':'disabled'}>${optList(((GEO[PV]||{})[l.district])||[],l.commune)}</select></div>
        <div><label>Type of site</label><input id="d-sitetype" value="${esc(l.site_type||'')}" ${canCustomer?'':'disabled'}></div>
        <div><label>Monthly bill (USD)</label>${numBox('d-bill',l.monthly_bill_usd,{money:1,attrs:canCustomer?'':'disabled'})}</div>
      </div>
    </div>`;
  const custFirst=ME.role==='marketing';
  /* Working comes first for whoever can quote — stage, follow-up and the
     remark box are the daily touch — and the key-in box sits directly under
     it, above customer and site. For everyone else the key-in box is
     reference and stays at the bottom. */
  const engFirst=canQuote;
  const engHtml=seeEng?`<div class="section sec-eng"><h4>Sale Engineer key-in ${l.assigned_to?('· '+esc(staffName(l.assigned_to))):''}</h4>
      <div class="grid3">
        <div><label>Roof type</label><select id="d-roof" ${canEng?'':'disabled'}>${optList(ROOF_TYPES,l.roof_type)}</select></div>
        <div><label>System type</label><select id="d-sys" ${canEng?'':'disabled'}>${optList(SYSTEM_TYPES,l.system_type)}</select></div>
        <div><label>Ampere &amp; phase</label><select id="d-phase" ${canEng?'':'disabled'}>${optList(PHASE_TYPES,l.phase_type)}</select></div>
        <div><label>Panel brand</label><select id="d-pbrand" ${canEng?'':'disabled'}>${optList(PANEL_BRANDS,l.panel_brand)}</select></div>
        <div><label>Panel watt (W)</label>${numBox('d-pwatt',l.panel_watt,{then:'dKwp()',attrs:canEng?'':'disabled'},true)}</div>
        <div><label>Panel (pcs)</label>${numBox('d-pcs',l.panel_pcs,{then:'dKwp()',attrs:canEng?'':'disabled'},true)}</div>
        <div><label>Panel (kWp), auto</label><input id="d-kwp" type="number" step="0.01" value="${l.panel_kwp??''}" readonly title="watt × pcs ÷ 1000"></div>
        <div><label>Inverter brand</label><select id="d-ibrand" ${canEng?'':'disabled'}>${optList(INVERTER_BRANDS,l.inverter_brand)}</select></div>
        <div><label>Inverter (kW each)</label>${numBox('d-inv',l.inverter_kw,{attrs:canEng?'':'disabled'})}</div>
        <div><label>Inverter (pcs)</label>${numBox('d-ipcs',l.inverter_pcs,{attrs:canEng?'':'disabled'},true)}</div>
        <div><label>Battery brand</label><select id="d-bbrand" ${canEng?'':'disabled'}>${optList(BATTERY_BRANDS,l.battery_brand)}</select></div>
        <div><label>Battery (kWh each)</label>${numBox('d-beach',l.battery_kwh_each,{then:'dBatt()',attrs:canEng?'':'disabled'})}</div>
        <div><label>Battery (pcs)</label>${numBox('d-bpcs',l.battery_pcs,{then:'dBatt()',attrs:canEng?'':'disabled'},true)}</div>
        <div><label>Battery total (kWh), auto</label><input id="d-batt" value="${esc(l.battery_kwh||'')}" readonly title="kWh each x pcs"></div>
        <div style="grid-column:1/-1"><label>Location link to the house</label><input id="d-sitelink" type="url" placeholder="https://maps.app.goo.gl/…" value="${esc(l.site_link||'')}" ${canEng?'':'disabled'} title="The sale engineer pastes the map link here; the site engineer uses it to find the house"></div>
      </div>
      <div id="d-kit" class="kit"></div>

      ${canQuote?`<div class="quotbar">
        <div><label>Quotation type</label><select id="q-type">${QUOTE_TYPES.map(([k,w])=>`<option value="${k}">${esc(w)}</option>`).join('')}</select></div>
        <div><label>Price (USD)</label>${numBox('q-price','',{money:1,attrs:'placeholder="Price for this option"'})}</div>
        <button class="btn-sun" onclick="addQuot('${l.id}')" title="Saves the specification above as a quotation, priced">Save as quotation</button>
      </div>`:''}

      <div class="quothead">Quotations (<span id="quot-n">${(quots||[]).length}</span>)</div>
      <div id="quot-list">${(quots||[]).map(q=>quotCard(q,l.id,canEng,quotInUse(q,l,fin),canQuote)).join('')
        ||'<p class="quot-none">No quotations yet.</p>'}</div>
    </div>`:'';

  $('lead-modal').innerHTML=`
    <h2>${esc(l.customer_name)} <span class="refid">${esc(isMkt?'':(l.ref_id||''))}</span></h2>
    <div class="sub">${esc(l.phone||'no phone yet')} · ${esc(l.customer_type||'')} · created ${fmtDate(l.created_at)} by ${esc(staffName(l.created_by))} · contacted ${contacted}×</div>
    ${first?`<div class="hint" style="border-left-color:var(--own-eng);color:var(--own-eng)">
      Follows ${parent?`<span class="rowlink" style="cursor:pointer;text-decoration:underline" onclick="openLead('${parent.id}')">${esc(parent.ref_id||'the earlier deal')}</span>`:esc(first.ref_id||'the earlier deal')}, won ${fmtDate(first.stage_entered_at)}. That deal keeps its own value and history.
    </div>`:''}
    ${(children||[]).length?`<div class="hint" style="border-left-color:var(--own-eng);color:var(--own-eng)">
      ${children.length} later deal${children.length>1?'s':''} for this customer:
      ${children.map(c=>`<span class="rowlink" style="cursor:pointer;text-decoration:underline" onclick="openLead('${c.id}')">${esc(c.ref_id||'no ref yet')}</span>`).join(' · ')}
    </div>`:''}

    <div class="leadbar">
      <div class="facts">${isSiteEng?`
        <span>delivery <b>${l.delivery_date?fmtDate(l.delivery_date):'not set'}</b></span>
        <span>install <b>${l.installation_start?fmtDate(l.installation_start):'not set'}</b></span>
        <span>BOQ <b>${esc(l.boq_status||'not set')}</b></span>`:isMkt?`
        <span><b>${daysIn(l.created_at)}d</b> old</span>`:`
        <span><b>${daysIn(l.created_at)}d</b> old</span>
        <span><b>${daysIn(l.stage_entered_at)}d</b> in stage</span>
        <span>follow-up <b>${l.next_follow_up?fmtDate(l.next_follow_up):'—'}</b></span>
        ${fin?.final_sale_usd!=null
          ?`<span>using <b>${fmtMoney(fin.final_sale_usd)}</b></span>`
          :`<span>latest quote <b>${lastQuots.length?fmtMoney(quotSum(lastQuots)):'none'}</b>${lastQuots.length>1?' ('+lastQuots.length+' types)':''}</span>`}`}
      </div>
      <div class="barbtns">
        ${canEditAny?`<span class="switch" id="lockbtn" role="switch" aria-checked="false" onclick="toggleLock()" title="Slide to edit, slide back to save"><i></i></span>`:''}
        <button class="btn-line" onclick="closeLead()">Close</button>
      </div>
    </div>

    <div class="tabs">
      <button id="tab-b-detail" class="on" onclick="leadTab('detail')">Details</button>
      ${isMkt?'':`<button id="tab-b-hist" onclick="leadTab('hist')">History (${(acts||[]).length})</button>`}
    </div>

    <div id="tab-detail">
    ${isSiteEng?siteBox(l,canSite,true,isAdmin):''}

    ${custFirst?custHtml:''}

    ${workHtml}

    ${engFirst?engHtml:''}

    ${remarkHtml}

    ${custFirst?'':custHtml}

    ${engFirst?'':engHtml}

    ${(l.stage_code===WON&&!wonWaiting(l)&&!isSiteEng&&seeInstall)?siteBox(l,canSite,false,isAdmin):''}

    ${(l.stage_code===WON&&!wonWaiting(l)&&(canQuote||ME.role==='manager'))?`<div class="modal-actions">
      <button class="btn-line" onclick="newDealFrom('${l.id}')" title="Start a second deal for this customer — more panels, a battery — with their details and current system already filled in">New deal for this customer</button>
    </div>`:''}

    ${/* the manager deletes as well as admin (Kevin, 30 Sep 2026) - a soft delete */''}${isAdmin||ME.role==='manager'?`<div class="modal-actions"><button class="btn-danger" onclick="softDelete('${l.id}')">Delete lead</button></div>`:''}

    </div>

    <div id="tab-hist" style="display:none">
    <div class="timeline">${isMkt?'':(acts||[]).map(a=>`
      <div class="tl-item">
        <div class="t-head">${esc(a.activity_type==='stage_change'?`Stage: ${a.from_stage||'—'} → ${a.to_stage}`:a.activity_type)}</div>
        <div class="t-meta">${a.note_date?fmtDate(a.note_date)+' · ':''}${esc(staffName(a.actor_id))} · ${fmtDT(a.created_at)}</div>
        ${a.note?`<div class="t-note">${esc(noteFor(a.note))}</div>`:''}
      </div>`).join('')||blank('No history yet','Calls, notes and stage changes are recorded here as the lead moves.')}
    </div>
    </div>`;
  $('lead-overlay').classList.add('open');
  const stSel=$('d-stage');
  if(stSel)stSel.onchange=()=>{const w=$('d-salewrap');if(w)w.style.display=stSel.value===WON?'block':'none';};
  /* a lead opens read-only: one stray click must not move a stage */
  LEADSAVE={id:l.id,stage:l.stage_code,assign:l.assigned_to||'',eng:l.current_engineer_id||''};
  /* the brand and phase pickers have no oninput of their own, so the kit strip
     listens to the whole box rather than each field restating it */
  const eng=$('lead-modal').querySelector('.sec-eng');
  if(eng){eng.addEventListener('change',dKit);dKit();}
  markLockable();setLock(true);qdocsFill();discCheck();
}
/* everything openLead left enabled is what Edit unlocks and Lock puts back */
function markLockable(){
  document.querySelectorAll('#lead-modal input,#lead-modal select,#lead-modal textarea,#lead-modal .exsw button')
    .forEach(e=>{if(!e.disabled&&!e.readOnly){e.dataset.lockable='1';e.dataset.orig=e.value;}});
}
function setLock(on){
  LEADLOCK=on;
  document.querySelectorAll('#lead-modal [data-lockable]').forEach(e=>{e.disabled=on;});
  const b=$('lockbtn');
  if(b){b.classList.toggle('on',!on);b.setAttribute('aria-checked',String(!on));}
}
/* the switch is the whole control: slide it on to edit, slide it back to save */
function toggleLock(){
  if(LEADLOCK){setLock(false);return;}
  if(LEADSAVE)saveLead(LEADSAVE.id,LEADSAVE.stage,LEADSAVE.assign,LEADSAVE.eng,true);
  else setLock(true);
}
/* the log is a place you go to, not a thing you scroll past */
function leadTab(which){
  $('tab-detail').style.display=which==='detail'?'':'none';
  $('tab-hist').style.display=which==='hist'?'':'none';
  $('tab-b-detail').classList.toggle('on',which==='detail');
  $('tab-b-hist').classList.toggle('on',which==='hist');
}
function closeLead(){$('lead-overlay').classList.remove('open');}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('lead-overlay').classList.contains('open'))closeLead();
});
/* panel kWp = watt × pcs ÷ 1000 */
function kwp(w,p){const n=(Number(w)||0)*(Number(p)||0)/1000;return n?n.toFixed(2):'';}
function dKwp(){$('d-kwp').value=kwp($('d-pwatt').value,$('d-pcs').value);dKit();}
/* battery total is each x pcs, the same shape as the inverter */
function dBatt(){const n=(Number($('d-beach').value)||0)*(Number($('d-bpcs').value)||0);$('d-batt').value=n?n.toFixed(2):'';dKit();}
/* What is actually being sold, shown as it is keyed in. The part number is
   the same one the quotation document prints, so a wrong brand or a size
   nobody stocks is visible here rather than on a customer's sheet. */
function dKit(){
  const box=$('d-kit'); if(!box)return;
  const g=id=>{const e=$(id);return e?e.value:'';};
  const parts=[
    ['Panel',  panelModel(g('d-pbrand'),g('d-pwatt')),   g('d-pbrand'), g('d-pcs'), g('d-pwatt')],
    ['Inverter',inverterModel(g('d-ibrand'),g('d-inv'),g('d-phase')), g('d-ibrand'), g('d-ipcs'), g('d-inv')],
    ['Battery', batteryModel(g('d-bbrand'),g('d-beach')), g('d-bbrand'), g('d-bpcs'), g('d-beach')]
  ].filter(([,,brand])=>brand);
  if(!parts.length){box.innerHTML='';return;}
  box.innerHTML=parts.map(([kind,model,brand,pcs,size])=>{
    const img=imgFor(model,kind,brand,size);
    return `<div class="kit-item">
      <div class="kit-pic">${img?`<img src="${esc(img)}" alt="" onerror="this.remove()">`:''}</div>
      <div class="kit-txt"><b>${esc(model||brand)}</b>
        <span>${esc(kind)}${pcs?' · '+esc(pcs)+' pcs':''}${model?'':' · no part number'}</span></div>
    </div>`;}).join('');
}
/* inverters are quoted in kW each, so the total is a plain multiply */
function dProv(){
  const d=GEO[$('d-prov').value]||{};
  $('d-district').innerHTML=optList(Object.keys(d),'');
  dDist();
}
function dDist(){
  const list=(GEO[$('d-prov').value]||{})[$('d-district').value]||[];
  $('d-commune').innerHTML=optList(list,'');
}

async function saveLead(id,oldStage,oldAssign,oldEng,keepOpen){
  const canAssign=ME.role==='admin'||ME.role==='manager';
  const upd={};
  /* only what actually changed, or opening and closing a lead would write a
     row and an "edit" line into the history every time */
  const val=id2=>{const e=$(id2);
    if(!e||e.disabled)return undefined;
    if(e.dataset.orig!==undefined&&e.dataset.orig===e.value)return undefined;
    return e.value;};

  /* Every field is gated by whether openLead rendered its input enabled, so
     the permission rules live in one place instead of being restated here. */
  /* a channel changed here needs its sub-channel, as on New lead */
  if(val('d-chan')!==undefined&&!$('d-sub').value){needField('d-sub','Pick a sub-channel');return;}
  if($('d-sub')&&!$('d-sub').disabled&&$('d-sub').value==='Agent'&&!$('d-agent').value){needField('d-agent','Pick the agent');return;}
  if($('d-sub')&&$('d-sub').value!=='Agent'&&$('d-agent'))$('d-agent').value='';
  const m={agent_name:'d-agent',referrer_name:'d-refname',referrer_phone:'d-refphone',event_name:'d-evname',event_date:'d-evdate',lead_channel:'d-chan',lead_sub_channel:'d-sub',customer_name:'d-name',customer_type:'d-ctype',lead_description:'d-desc',phone:'d-phone',
           stage_code:'d-stage',next_follow_up:'d-follow',
           site_address:'d-addr',commune:'d-commune',district:'d-district',site_type:'d-sitetype',
           monthly_bill_usd:'d-bill',
           roof_type:'d-roof',system_type:'d-sys',phase_type:'d-phase',panel_pcs:'d-pcs',
           panel_watt:'d-pwatt',panel_brand:'d-pbrand',inverter_kw:'d-inv',inverter_pcs:'d-ipcs',
           inverter_brand:'d-ibrand',
           battery_brand:'d-bbrand',battery_pcs:'d-bpcs',battery_kwh_each:'d-beach',
           site_link:'d-sitelink',
           delivery_date:'d-deliv',installation_start:'d-cstart',installation_end:'d-cend',
           installation_team:'d-team',site_notes:'d-sitenotes',
           service_checkup_date:'d-svchk',service_clean_date:'d-svclean',
           service_general_note:'d-svgen',service_technical_note:'d-svtech',
           service_other_note:'d-svother',
           boq_status:'d-boq',boq_date:'d-boqdate',deal_type:'d-dtype',deal_type_other:'d-dother',
           expected_close_date:'d-closedate',mkt_follow_up_date:'d-mktfollow',
           lost_note:'d-lostnote',lost_note_revised:'d-lostrev'};
  for(const k in m){const v=val(m[k]);if(v!==undefined)upd[k]=v.trim()||null;}
  /* deal type is never blank, and the services list is an array */
  if(upd.deal_type===null)upd.deal_type='full';
  /* Other says what it is; any other kind drops the words */
  if($('d-dtype')&&!$('d-dtype').disabled){
    if($('d-dtype').value==='other'){if(!$('d-dother').value.trim()){needField('d-dother','Type what kind of deal it is');return;}}
    else if($('d-dother').value||$('d-dother').dataset.orig)upd.deal_type_other=null;
  }
  /* New or Existing Customer: New drops the link to the first deal */
  const exist=val('d-exist');
  if(exist!==undefined){
    if(exist==='0'&&PLANLEAD&&PLANLEAD.parent_lead_id
      &&!confirm('This deal is linked to an earlier deal.\n\nMake it a New Customer and remove that link?')){dExist(1);return;}
    upd.existing_customer=exist==='1';if(exist==='0')upd.parent_lead_id=null;
  }
  {const v=val('d-svcs');if(v!==undefined)upd.deal_services=v?v.split(','):null;}
  /* installation visits 2, 3... (2 Dec 2026): written only when they changed */
  {const box=$('d-visits'),r=visRead();
    if(box&&!box.querySelector('.vis-s:disabled')){
      if(r.err){needField('d-cstart',r.err);return;}
      if(JSON.stringify(r.v)!==box.dataset.orig)upd.install_visits=r.v;}}
  if($('d-dtype')&&!$('d-dtype').disabled&&$('d-dtype').value==='service'&&!$('d-svcs').value){needField('d-dtype','Tick the services this customer bought');return;}
  const pv=val('d-prov'); if(pv!==undefined){upd.province=pv||null;upd.city_province=pv||null;}
  /* panel kWp is derived, and its input is readonly so val() skips it */
  const kw=$('d-kwp'); if(kw&&$('d-pwatt')&&!$('d-pwatt').disabled)upd.panel_kwp=kw.value||null;
  const bt=$('d-batt'); if(bt&&$('d-beach')&&!$('d-beach').disabled)upd.battery_kwh=bt.value||null;
  /* the inverter total has no box any more, but EDC still needs the number */
  if(upd.inverter_kw!==undefined||upd.inverter_pcs!==undefined){
    const t=(Number(upd.inverter_kw??0)||0)*(Number(upd.inverter_pcs??0)||0);
    upd.inverter_kw_total=t||null;
  }
  /* sales get one pass at the customer box, and it only closes behind them if
     they actually changed something in it */
  const custKeys=['customer_name','customer_type','phone','site_address','province',
                  'commune','district','site_type','monthly_bill_usd'];
  if(ME.role==='sales'&&custKeys.some(k=>upd[k]!==undefined))upd.customer_locked=true;

  /* the sale value lives in its own table, which marketing and the site
     engineer have no read or write access to at all */
  const sale=val('d-sale');
  /* what is in the box now, not what changed. "Use this one" writes the sale
     value and re-renders, so val() reports no change and the Close Won guard
     below used to read that as no sale value at all. */
  const saleNow=$('d-sale')&&!$('d-sale').disabled?$('d-sale').value.trim():'';

  /* assignment: only write if actually changed (bug fix) */
  if(canAssign){
    const a=val('d-assign');
    /* no phone, no salesperson - there is nobody for them to call (Kevin, 2 Oct 2026) */
    if(a&&a!==(oldAssign||'')&&$('d-phone')&&!$('d-phone').value.trim()){
      needField('d-phone','Add a phone number before assigning a salesperson');return;}
    if(a!==undefined&&a!==(oldAssign||'')){upd.assigned_to=a||null;upd.assigned_at=a?new Date().toISOString():null;}
  }
  /* the name is the one field that must never be blanked */
  if(upd.customer_name===null){toast('Customer name cannot be empty');return;}
  const newStage=upd.stage_code??oldStage;
  /* the reason is the whole point of the closed-lost analysis, so it is asked
     for at the moment the stage moves rather than left for someone to fill in
     later, which is to say never */
  /* moving to Close Lost asks for the Remark in the salesperson's own words;
     admin turns it into the standard Revised remark later (29 Sep 2026) */
  if(newStage===LOST&&oldStage!==LOST&&!upd.lost_note&&!$('d-lostnote')){
    const why=prompt('Remark: why did the customer not go ahead?\n\nLeave empty to write it later.');
    if(why&&why.trim())upd.lost_note=why.trim();
  }
  if(newStage===WON&&oldStage!==WON&&(!saleNow||Number(saleNow)<=0)){toast('Enter the final sale value before marking Close Won');return;}
  /* Done with no date is the state that breaks the operations report: BOQ
     turnaround is measured from this date, and the won list shows it. Read
     what is in the boxes now, not what changed, so a date already there
     counts and a status already Done still has to have one. */
  const boqNow=$('d-boq')&&!$('d-boq').disabled?$('d-boq').value:null;
  const boqDateNow=$('d-boqdate')&&!$('d-boqdate').disabled?$('d-boqdate').value.trim():null;
  /* Close Won asks for BOQ release and its date, and will not save without
     them (client, 18 Dec 2026). Service only has no BOQ, and a role that
     cannot edit BOQ is not asked. */
  const boqBox=$('d-boq')&&!$('d-boq').disabled&&$('d-boq').closest('.d-boqbox').style.display!=='none';
  if(newStage===WON&&oldStage!==WON&&boqBox&&(!boqNow||!boqDateNow)){
    const r=await boqAsk(boqNow,boqDateNow);if(!r)return;
    $('d-boq').value=r.s;$('d-boqdate').value=r.d;upd.boq_status=r.s;upd.boq_date=r.d;
  }
  /* Negotiation asks for the payment plan - up to three payments, each a
     date and an amount - and will not save without it (client, 18 Dec 2026) */
  let planNew=null;
  if(newStage==='agreement_signoff'&&oldStage!=='agreement_signoff'&&!planOk(LEADPLAN)){
    planNew=await planAsk(LEADPLAN);if(!planNew)return;
  }
  if(boqNow==='Done'&&boqDateNow===''&&upd.boq_date===undefined){toast('Set the BOQ date when BOQ release is Done');return;}
  if(!Object.keys(upd).length&&sale===undefined&&!($('d-note')&&$('d-note').value.trim())){setLock(true);return;}

  if(Object.keys(upd).length){
    const {error}=await sb.from('leads').update(upd).eq('id',id);
    if(error){toast('Save failed. '+why(error));console.error(error);return;}
    /* an existing customer with no first deal yet: the database looks for the
       earlier won deal with the same phone and the link is kept here */
    if($('d-exist')&&$('d-exist').value==='1'&&PLANLEAD&&PLANLEAD.id===id&&!PLANLEAD.parent_lead_id&&(upd.existing_customer||upd.phone)){
      const {data:fd,error:fe}=await sb.rpc('fn_first_deal',{p_lead:id},{get:true});
      if(fe)console.error(fe);
      const hit=(fd||[])[0];
      if(hit){const {error:le}=await sb.from('leads').update({parent_lead_id:hit.first_id}).eq('id',id);
        if(le){console.error(le);toast('Saved, but the first deal was not linked');}
        else{FIRSTD[id]={id:hit.first_id,ref_id:hit.first_ref,customer_name:hit.first_name,stage_code:WON,stage_entered_at:hit.first_won};}}
    }
  }
  if(planNew){
    const {error}=await sb.from('lead_financials')
      .upsert({lead_id:id,payment_plan:planNew,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
    if(error){toast('Saved, but the payment plan did not. '+why(error));console.error(error);return;}
    LEADPLAN=planNew;
  }
  if(sale!==undefined){
    const {error}=await sb.from('lead_financials')
      .upsert({lead_id:id,final_sale_usd:sale||null,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
    if(error){toast('Saved, but the sale value did not');console.error(error);return;}
  }
  const note=$('d-note')?$('d-note').value.trim():'';
  const nd=$('d-notedate')?$('d-notedate').value:'';
  if(upd.stage_code&&upd.stage_code!==oldStage)await logActivity(id,'stage_change',oldStage,upd.stage_code,note||null,nd);
  else if(note)await logActivity(id,'note',null,null,note,nd);
  else await logActivity(id,'edit',null,null,null);

  if(newStage===WON&&oldStage!==WON){
    const who=$('d-name')?$('d-name').value:'a customer';
    await notify('won',id,`Deal won: ${who}, by ${staffName(ME.id)}`);
  }
  toast(newStage===WON&&oldStage!==WON?'Saved. Waiting for admin approval.'
       :upd.stage_code==='telling_price'&&oldStage!=='telling_price'?'Saved. This lead is now qualified.'
       :'Saved');
  /* saving is not leaving: the lead stays open, locked, showing what was saved */
  go(VIEW);
  if(keepOpen)openLead(id); else closeLead();
}
/* admin reopening the customer box after sales used their one pass */
async function unlockCustomer(id){
  const {error}=await sb.from('leads').update({customer_locked:false}).eq('id',id);
  if(error){toast('Could not reopen it');console.error(error);return;}
  await logActivity(id,'edit',null,null,'Customer details reopened for sales');
  toast('Customer details reopened');closeLead();go(VIEW);
}
/* the sub-channels a channel offers; Direct Sales lists the salespeople */
function subChanOf(ch){
  /* the manager sells too, so she is a Direct Sales sub-channel (30 Sep 2026) */
  return ch==='Direct_Sales'?STAFF.filter(s=>['sales','manager'].includes(s.role)&&s.is_active).map(s=>s.full_name):(CHANNELS[ch]||[]);
}
function dSubChan(){
  const s=$('d-sub');if(!s)return;
  s.innerHTML=optList(subChanOf($('d-chan').value),'');
  const ch=$('d-chan').value;
  document.querySelectorAll('.d-refwrap').forEach(e=>e.style.display=ch==='Third_Party'?'':'none');
  document.querySelectorAll('.d-evwrap').forEach(e=>e.style.display=ch==='Offline_Marketing'?'':'none');
  dSubAgent();
}
function dSubAgent(){const w=$('d-agentwrap'),s=$('d-sub');if(w&&s)w.style.display=s.value==='Agent'?'':'none';}
async function softDelete(id){
  if(!['admin','manager'].includes(ME.role))return;
  if(!confirm('Delete this lead? It disappears from the CRM but stays in the database.'))return;
  const {error}=await sb.from('leads').update({is_deleted:true,deleted_at:new Date().toISOString(),deleted_by:ME.id}).eq('id',id);
  if(error){toast('Delete failed');return;}
  await logActivity(id,'soft_delete',null,null,null);
  toast('Lead deleted');closeLead();go('leads');
}
async function logActivity(leadId,type,from,to,note,noteDate){
  if(note&&PLANLEAD&&PLANLEAD.id===leadId)LEADACTS=[{note,created_at:new Date().toISOString()},...LEADACTS];
  await sb.from('lead_activities').insert({lead_id:leadId,actor_id:ME.id,activity_type:type,
    from_stage:from,to_stage:to,note,note_date:note?(noteDate||localDay(new Date())):null});
}

/* ---------------- QUOTATIONS ----------------
   The specification is keyed in once, in the box above. A quotation is that
   specification plus a price, so releasing one is a price and a button —
   there is no second copy of the fourteen fields to fill in. */
/* A customer who came back. A year on they want more panels or a battery, and
   the two bad options were reopening the won deal — which would overwrite its
   sale value, its EDC dates and its payment history — or retyping everything
   including the system already on their roof. This is the pattern every CRM
   settles on: a second deal on the same customer, never an edit of the first.

   The new lead carries the system as it stands today. The sale engineer edits
   it up to the total after expansion, because EDC bands are worked on total
   inverter kWac — a 10 kW customer adding 5 kW crosses onto the longer form. */
async function newDealFrom(leadId){
  if(typeof LEADLOCK!=='undefined'&&!LEADLOCK){toast('Lock the lead first, so its changes are saved');return;}
  const {data:l,error:le}=await sb.from('leads').select('*').eq('id',leadId).single();
  if(le||!l){toast('Could not read that lead. '+why(le));return;}
  /* who sent them back (client, 8 Dec 2026): nobody = the first deal's
     channel; somebody = Third Party with that referrer, who gets the credit */
  NEWDEAL=l;
  $('lead-modal').innerHTML=`
    <h2>New deal for ${esc(l.customer_name||'this customer')}</h2>
    <div class="sub">Details, site and the system installed today are copied across. This deal is not changed.</div>
    <div class="section">
      <label>Did someone refer this customer?</label>
      <select id="nd-ref" onchange="ndRefShow()">
        <option value="">No - same channel as the first deal (${esc((l.lead_channel||'no channel').replace(/_/g,' '))})</option>
        <option value="Staff">Yes - Staff</option><option value="Agent">Yes - Agent</option><option value="One-Time Referral">Yes - One-Time Referral</option><option value="Customer to Customer">Yes - Customer to Customer</option></select>
      <div id="nd-who" class="grid2" style="display:none;margin-top:10px">
        <div id="nd-namewrap"><label>Referrer name</label><input id="nd-name"></div>
        <div id="nd-phonewrap"><label>Referrer phone</label><input id="nd-phone"></div>
        <div id="nd-agentwrap" style="display:none"><label>Agent</label><select id="nd-agent">${optList(AGENTS,'')}</select></div>
      </div>
    </div>
    <div class="sub">Key in the system as it will be AFTER the expansion, not just what is being added. EDC decides which form applies on the total inverter size.</div>
    <div class="modal-actions"><button class="btn-line" onclick="openLead('${l.id}')">Cancel</button>
      <button class="btn-sun" onclick="newDealMake()">Create new deal</button></div>`;
}
let NEWDEAL=null;
function ndRefShow(){
  const v=$('nd-ref').value;
  $('nd-who').style.display=v?'grid':'none';
  $('nd-agentwrap').style.display=v==='Agent'?'':'none';
  $('nd-namewrap').style.display=$('nd-phonewrap').style.display=v&&v!=='Agent'?'':'none';
}
async function newDealMake(){
  const l=NEWDEAL;if(!l)return;
  const ref=$('nd-ref').value;
  if(ref==='Agent'&&!$('nd-agent').value){needField('nd-agent','Pick the agent');return;}
  if(ref&&ref!=='Agent'&&!$('nd-name').value.trim()){needField('nd-name','Who referred them?');return;}
  const chan=ref?{lead_channel:'Third_Party',lead_sub_channel:ref,
      agent_name:ref==='Agent'?$('nd-agent').value:null,
      referrer_name:ref==='Agent'?null:$('nd-name').value.trim(),
      referrer_phone:ref==='Agent'?null:($('nd-phone').value.trim()||null)}
    :{lead_channel:l.lead_channel,lead_sub_channel:l.lead_sub_channel,agent_name:l.agent_name,
      referrer_name:l.referrer_name,referrer_phone:l.referrer_phone};
  const copy={
    customer_name:l.customer_name,phone:l.phone,customer_type:l.customer_type,
    monthly_bill_usd:l.monthly_bill_usd,
    site_address:l.site_address,commune:l.commune,district:l.district,
    province:l.province,city_province:l.city_province,site_type:l.site_type,
    site_link:l.site_link,
    /* the system as it stands, to be edited up to the total after expansion */
    roof_type:l.roof_type,system_type:l.system_type,phase_type:l.phase_type,
    panel_brand:l.panel_brand,panel_watt:l.panel_watt,panel_pcs:l.panel_pcs,panel_kwp:l.panel_kwp,
    inverter_brand:l.inverter_brand,inverter_kw:l.inverter_kw,inverter_pcs:l.inverter_pcs,
    inverter_kw_total:l.inverter_kw_total,
    battery_brand:l.battery_brand,battery_kwh_each:l.battery_kwh_each,
    battery_pcs:l.battery_pcs,battery_kwh:l.battery_kwh,
    /* the person who sold the first system keeps the relationship */
    assigned_to:l.assigned_to,assigned_at:l.assigned_to?new Date().toISOString():null,
    site_engineer_id:l.site_engineer_id,
    ...chan,deal_type:'addon',existing_customer:true,
    parent_lead_id:l.id,created_by:ME.id,
    ref_id:await repeatRef(l.ref_id)
  };
  const {data:made,error}=await sb.from('leads').insert(copy).select().single();
  if(error){toast('Could not create it. '+why(error));console.error(error);return;}
  await logActivity(made.id,'note',null,null,
    'Expansion of '+(l.ref_id||'an earlier deal')+', which was won on '+fmtDate(l.stage_entered_at));
  await logActivity(l.id,'note',null,null,'A new deal was opened for this customer');
  toast('New deal created for '+(l.customer_name||'this customer'));
  openLead(made.id);
}
/* Which option the lead is actually following. `chosen_quotation_id` records
   it outright (added 21 Aug 2026), so two options at the same price with the
   same specification no longer both read as chosen. Leads picked before the
   column existed fall back to matching the price and the specification. */
function quotInUse(q,l,fin){
  const c=l[QUOTE_COL[qType(q)]];
  if(c)return c===q.id;
  /* only General was ever chosen by its price, before the column existed */
  if(qType(q)!=='general')return false;
  if(!fin||fin.final_sale_usd==null)return false;
  if(![Number(q.price_usd),qNet(q)].includes(Number(fin.final_sale_usd)))return false;
  /* the brands too: a matching price on a different inverter is not the one
     the lead follows (Veng Sreng Seak, 26 Oct 2026) */
  const same=(a,b)=>!a||String(a).trim().toLowerCase()===String(b||'').trim().toLowerCase();
  return (q.panel_pcs==null||Number(q.panel_pcs)===Number(l.panel_pcs))
    &&same(q.inverter_brand,l.inverter_brand)&&same(q.battery_brand,l.battery_brand);
}
function quotCard(q,leadId,canUse,inUse,canDelete){
  return `<div class="qcard${inUse?' qcard-on':''}" data-q="${q.id}"><span class="qkind qkind-${qType(q)}">${esc(qTypeName(q))}</span> <b>${fmtMoney(qNet(q))}</b>${qNet(q)<Number(q.price_usd)?` after discount (was ${fmtMoney(q.price_usd)})`:''} · ${esc(q.system_type||'—')} · ${q.panel_pcs??'—'} pcs ${esc(q.panel_brand||'')} · inv ${q.inverter_pcs??'—'} × ${q.inverter_kw??'—'}kW ${esc(q.inverter_brand||'')} · batt ${esc(q.battery_kwh||'—')} ${esc(q.battery_brand||'')}
    <span class="days">${esc(q.ampere_phase||'')} · released ${fmtDate(q.released_date||q.created_at)} by ${esc(staffName(q.provided_by))}</span>
    ${inUse?'<span class="qtag">In use</span>':''}
    <div class="acts">
      <button class="btn-mini" onclick="printQuote('${q.id}','${leadId}','km')">Quotation (ខ្មែរ)</button><button class="btn-mini" onclick="printQuote('${q.id}','${leadId}','en')">Quotation (English)</button>
      ${(canUse&&!inUse)?`<button class="btn-mini" onclick="useQuot('${q.id}','${leadId}')" title="Copy this option's specification onto the lead, so EDC, installation and the export all follow it">Use this one</button>`:''}
      ${canDelete?`<button class="btn-mini qdel" onclick="delQuot('${q.id}','${leadId}')" title="Remove this option. A quotation has no undo.">Delete</button>`:''}
    </div><div class="qdocs" data-q="${q.id}" data-lead="${leadId}"></div></div>`;
}
/* the ref ID a first quotation has just issued, shown so sales see it
   (client, 17 Nov 2026). Its own layer: the lead window stays open beneath. */
function refPop(ref){
  const w=document.createElement('div');w.className='refpopbg';
  w.innerHTML=`<div class="refpop" role="dialog" aria-label="Ref ID issued"><div class="rl">Ref ID issued</div>
    <div class="rv">${esc(ref)}</div><button class="btn-sun">OK</button></div>`;
  const close=()=>{w.remove();document.removeEventListener('keydown',key,true);};
  const key=e=>{if(e.key==='Escape'||e.key==='Enter'){e.stopPropagation();e.preventDefault();close();}};
  w.onclick=e=>{if(e.target===w||e.target.tagName==='BUTTON')close();};
  document.addEventListener('keydown',key,true);
  document.body.appendChild(w);w.querySelector('button').focus();
}
async function addQuot(leadId){
  const price=$('q-price').value;
  if(!price){toast('Price is required');return;}
  const type=$('q-type')?$('q-type').value:'general';
  const g=id=>{const e=$(id);return e?e.value:'';};
  /* the quotation keeps its own copy of the numbers, so an option still says
     what it was quoted with even if the lead changes afterwards */
  const {data,error}=await sb.from('quotations').insert({
    lead_id:leadId,provided_by:ME.id,price_usd:price,quote_type:type,
    roof_type:g('d-roof')||null,
    system_type:g('d-sys')||null,ampere_phase:g('d-phase')||null,
    panel_pcs:g('d-pcs')||null,panel_brand:g('d-pbrand')||null,
    panel_watt:g('d-pwatt')||null,panel_kwp:g('d-kwp')||null,
    inverter_kw:g('d-inv')||null,inverter_brand:g('d-ibrand')||null,
    inverter_pcs:g('d-ipcs')||null,
    inverter_kw_total:(Number(g('d-inv')||0)*Number(g('d-ipcs')||0))||null,
    battery_pcs:g('d-bpcs')||null,battery_kwh_each:g('d-beach')||null,
    battery_kwh:g('d-batt').trim()||null,battery_brand:g('d-bbrand')||null
  }).select().single();
  if(error){toast('Could not save quotation. '+why(error));console.error(error);return;}
  await logActivity(leadId,'note',null,null,'Quotation released: $'+price+(type==='general'?'':' ('+qTypeName(data)+')'));
  /* the first quotation issues the lead's ref ID (client, 17 Nov 2026) - the
     database does it on insert (trg_quot_ref); read it back so the header and
     the document show it without re-rendering the lead */
  const head=document.querySelector('#lead-modal h2 .refid');
  if(head&&!head.textContent.trim()&&ME.role!=='marketing'){
    const {data:rl}=await sb.from('leads').select('ref_id').eq('id',leadId).maybeSingle();
    if(rl&&rl.ref_id){head.textContent=rl.ref_id;
      const c=(LEADS||[]).find(x=>x.id===leadId);if(c)c.ref_id=rl.ref_id;
      refPop(rl.ref_id);}
  }
  /* the card goes in where it stands. Re-rendering the lead here would throw
     away specification edits not yet saved, which is the whole point of
     keying in and quoting in the one box. */
  LEADQUOTS=[data,...(LEADQUOTS||[])];
  const list=$('quot-list');
  if(list){
    const none=list.querySelector('.quot-none');if(none)none.remove();
    list.insertAdjacentHTML('afterbegin',quotCard(data,leadId,true,false,true));
    qdocsFill();
  }
  const n=$('quot-n');if(n)n.textContent=LEADQUOTS.length;
  $('q-price').value='';if($('q-type'))$('q-type').value='general';
  toast('Quotation saved');
  if(PLANLEAD&&PLANLEAD.id===leadId)planAfterQuote();
}
/* Removing an option. A quotation has no soft delete and no undo, hence the
   confirm - and the note on the lead afterwards, because `lead_activities` is
   the only audit trail a deleted quotation leaves.

   Two things that would otherwise go wrong. The lead may be *following* this
   option through `chosen_quotation_id`, so that is cleared in the same breath
   or the lead points at a row that is not there; the sale value is left alone,
   because what the customer agreed to pay did not change. And a delete refused
   by RLS returns no error and changes nothing - the same trap `after_sales`
   and `quotations` have both sprung before - so the row is read back and the
   card only goes when the database agrees it is gone. */
async function delQuot(quotId,leadId){
  const q=(LEADQUOTS||[]).find(x=>x.id===quotId);
  if(!q){toast('Could not find that quotation');return;}
  /* whether the lead is following this option is read off the card in front of
     them, not out of LEADS - that array is the list snapshot and is stale, or
     missing the lead entirely when one is opened straight by id */
  const card=document.querySelector('.qcard [onclick*="'+quotId+'"]')?.closest('.qcard');
  const inUse=!!card&&card.classList.contains('qcard-on');
  const lines=['Delete the '+fmtMoney(q.price_usd)+' quotation?'];
  if(inUse)lines.push('','The lead is following this option. It will no longer name a chosen quotation; the sale value stays as it is.');
  lines.push('','This cannot be undone.');
  if(!confirm(lines.join('\n')))return;
  if(inUse){
    const {error:ce}=await sb.from('leads').update({[QUOTE_COL[qType(q)]]:null}).eq('id',leadId);
    if(ce){toast('Could not release the chosen option. '+why(ce));return;}
    const inList=(LEADS||[]).find(x=>x.id===leadId);
    if(inList)inList[QUOTE_COL[qType(q)]]=null;
    if(PLANLEAD&&PLANLEAD.id===leadId)PLANLEAD[QUOTE_COL[qType(q)]]=null;
  }
  const {error}=await sb.from('quotations').delete().eq('id',quotId);
  if(error){toast('Could not delete the quotation. '+why(error));console.error(error);return;}
  /* the read-back: no error above only means nothing objected out loud */
  const {data:still}=await sb.from('quotations').select('id').eq('id',quotId).maybeSingle();
  if(still){toast('The database refused that delete. Ask an admin.');return;}
  await logActivity(leadId,'note',null,null,'Quotation deleted: '+fmtMoney(q.price_usd));
  LEADQUOTS=(LEADQUOTS||[]).filter(x=>x.id!==quotId);
  /* the card goes where it stands. Re-rendering the lead here would throw away
     specification edits not yet saved, the same reason addQuot inserts in
     place rather than reopening the lead. */
  if(card)card.remove();
  const n=$('quot-n');if(n)n.textContent=LEADQUOTS.length;
  const list=$('quot-list');
  if(list&&!LEADQUOTS.length)list.innerHTML='<p class="quot-none">No quotations yet.</p>';
  toast('Quotation deleted');
}
/* Which option is real. The lead carries the specification that EDC, the
   installation screen and the CSV all read, so with several options saved,
   this is what says which one the customer took. */
/* a saved copy (B, C...) can be the one the customer took: same specification
   as its quotation, but the price on that copy (21 Oct 2026) */
async function useQuot(quotId,leadId,copyPrice,copyLabel){
  const q0=(LEADQUOTS||[]).find(x=>x.id===quotId);
  if(!q0){toast('Could not find that quotation');return;}
  const q=copyPrice!=null?{...q0,price_usd:copyPrice,_net:copyPrice}:q0;
  const net=qNet(q),off=net<Number(q.price_usd)?' (after discount, was '+fmtMoney(q.price_usd)+')':'';
  /* one of each kind can be in use, and the sale value is their sum. Only
     General carries the system; the other two change the price alone. */
  const type=qType(q),general=type==='general';
  const lead=PLANLEAD&&PLANLEAD.id===leadId?PLANLEAD:{};
  const others=(LEADQUOTS||[]).filter(x=>qType(x)!==type&&quotInUse(x,lead,LEADFIN));
  const sale=quotSum([q,...others]),name=qTypeName(q);
  const sum=[...others,q].map(x=>qTypeName(x)+' '+fmtMoney(qNet(x))).join(' + ')+(others.length?' = '+fmtMoney(sale):'');
  const was=LEADFIN&&LEADFIN.final_sale_usd!=null&&Number(LEADFIN.final_sale_usd)!==sale?' (now '+fmtMoney(LEADFIN.final_sale_usd)+')':'';
  if(!confirm((general?'Use the '+fmtMoney(net)+off+(copyLabel?' copy '+copyLabel:'')+' option as this lead\'s specification?\n\n'
      +'EDC, installation and the export all read the lead, so they will follow this one.\n'
      :'Use the '+fmtMoney(net)+off+' '+name+' quotation?\n\nThe lead\'s system does not change.\n')
    +'The final sale value is set to '+fmtMoney(sale)+was+', and stays editable.'+(others.length?'\n\n'+sum:'')))return;
  /* a General option followed only by its price is written down now, or the new
     total would no longer match it */
  const keep=Object.fromEntries(others.map(x=>[QUOTE_COL[qType(x)],x.id]));
  const {error}=await sb.from('leads').update(!general?{...keep,[QUOTE_COL[type]]:q.id}:{...keep,
    chosen_quotation_id:q.id,
    roof_type:q.roof_type,system_type:q.system_type,phase_type:q.ampere_phase,
    panel_brand:q.panel_brand,panel_watt:q.panel_watt,panel_pcs:q.panel_pcs,panel_kwp:q.panel_kwp,
    inverter_brand:q.inverter_brand,inverter_kw:q.inverter_kw,inverter_pcs:q.inverter_pcs,
    inverter_kw_total:q.inverter_kw_total,
    battery_brand:q.battery_brand,battery_pcs:q.battery_pcs,
    battery_kwh_each:q.battery_kwh_each,battery_kwh:q.battery_kwh
  }).eq('id',leadId);
  if(error){toast('Could not apply it. '+why(error));console.error(error);return;}
  /* the option the customer took is also what the deal is worth, so the sale
     value follows it rather than being typed again from the same number */
  const {error:fe}=await sb.from('lead_financials').upsert(
    {lead_id:leadId,final_sale_usd:sale,updated_by:ME.id,updated_at:new Date().toISOString()},
    {onConflict:'lead_id'});
  if(fe)console.error(fe);
  await logActivity(leadId,'edit',null,null,
    'Sale value set to '+fmtMoney(sale)+(general?' and the lead specification set':'')+' from the '+fmtMoney(net)+' '+name+(copyLabel?' copy '+copyLabel:' quotation'));
  toast(fe?'Quotation set, but the sale value did not save':general?'This lead now follows that option':name+' is in use');
  if(!fe)LEADFIN={...LEADFIN,final_sale_usd:sale};
  if(PLANLEAD&&PLANLEAD.id===leadId){Object.assign(PLANLEAD,keep,{[QUOTE_COL[type]]:q0.id});planAfterQuote();}

  /* Update in place rather than re-opening the lead. A re-render reads the
     database back, and the lock switch is the save — so anything typed and
     not yet saved (a stage moved to Close Won, a follow-up date, a remark
     half written) would be silently thrown away. Same reason addQuot inserts
     its card by hand instead of calling openLead. */
  const put=(id,v)=>{const e=$(id);if(!e)return;e.value=v??'';if(e.dataset.orig!==undefined)e.dataset.orig=e.value;};
  if(general){
  put('d-roof',q.roof_type);put('d-sys',q.system_type);put('d-phase',q.ampere_phase);
  put('d-pbrand',q.panel_brand);put('d-pwatt',q.panel_watt);put('d-pcs',q.panel_pcs);
  put('d-ibrand',q.inverter_brand);put('d-inv',q.inverter_kw);put('d-ipcs',q.inverter_pcs);
  put('d-bbrand',q.battery_brand);put('d-beach',q.battery_kwh_each);put('d-bpcs',q.battery_pcs);
  if($('d-pwatt'))dKwp();
  if($('d-beach'))dBatt();
  }

  /* the sale value follows the option, and its box appears whether or not the
     stage has reached Close Won */
  if(!fe){
    showSale(sale);
  }

  /* one card of each kind carries the marker, so the others get their button back */
  const list=$('quot-list');
  if(list)[...list.querySelectorAll('.qcard')].forEach(card=>{
    const other=(LEADQUOTS||[]).find(x=>x.id===card.dataset.q);
    if(!other)return;
    card.outerHTML=quotCard(other,leadId,true,other.id===q.id||others.some(x=>x.id===other.id),true);
  });
  qdocsFill();
}

/* the sale value on screen, without re-opening the lead */
function showSale(sale){
  const e=$('d-sale');if(e){e.value=sale;if(e.dataset.orig!==undefined)e.dataset.orig=e.value;}
  const wrap=$('d-salewrap');if(wrap)wrap.style.display='block';
  const cell=[...document.querySelectorAll('.leadbar .facts span')].find(x=>/latest quote|^using/i.test(x.textContent.trim()));
  if(cell)cell.innerHTML='using <b>'+esc(fmtMoney(sale))+'</b>';
}
/* a sheet saved with a new total: the card shows it, and the sale value is
   asked about if the lead follows that quotation */
function quotTotalSaved(qid,total){
  if(total>0)QNET[qid]=total;
  const q=(LEADQUOTS||[]).find(x=>x.id===qid),card=document.querySelector('.qcard[data-q="'+qid+'"]');
  if(q&&card){card.outerHTML=quotCard(q,q.lead_id,!!card.querySelector('.qdel'),card.classList.contains('qcard-on'),!!card.querySelector('.qdel'));qdocsFill();}
  if(q&&$('lead-overlay').classList.contains('open'))discCheck();
}
/* The discount changed on a quotation the lead already follows (Kevin,
   30 Dec 2026). The history holds the last total somebody agreed to - Use this
   one, Change or Keep write it - so the question comes back every time the
   deal is opened until it is answered, for whoever opens it, and not again
   until the total moves. A sale value typed by hand never raises it. */
let LEADACTS=[];
function discAgreed(){
  const num=s=>Number(String(s).replace(/,/g,'').replace(/\.$/,''));
  for(const a of LEADACTS.slice().sort((x,y)=>String(y.created_at||'').localeCompare(String(x.created_at||'')))){
    const n=String(a.note||'');
    const m=n.match(/^Sale value kept at .* now \$([\d,.]+)/)||n.match(/^Sale value set to \$([\d,.]+)/)
      ||n.match(/^Lead specification and sale value set from the \$([\d,.]+) quotation$/);
    if(m)return num(m[1]);
    /* an old saved copy (B, C...) set the value: its total is not the sheet's */
    if(/^Lead specification and sale value set from .* copy /.test(n))return null;
  }
  return null;
}
function discCheck(){
  const l=PLANLEAD;if(!l||ME.viewer||$('discask')||LEADFIN.final_sale_usd==null)return;
  if(!(['admin','manager'].includes(ME.role)||(ME.role==='sales'&&l.assigned_to===ME.id)))return;
  const used=(LEADQUOTS||[]).filter(q=>l[QUOTE_COL[qType(q)]]===q.id);if(!used.length)return;
  const now=quotSum(used),sale=Number(LEADFIN.final_sale_usd),agreed=discAgreed();
  if(agreed==null||Math.abs(agreed-now)<0.05||Math.abs(sale-now)<0.05)return;
  const box=document.createElement('div');box.className='planback';box.id='discask';
  box.innerHTML=`<div class="planbox" role="alertdialog" aria-modal="true" aria-label="The quotation total changed">
    <h3>The quotation total changed</h3><div class="sub">${esc(l.customer_name||'')} · ${esc(l.ref_id||'')}</div>
    <div class="closesum"><span>Quotation in use</span><b>${fmtMoney(now)}</b></div>
    <div class="closesum" style="margin-top:8px"><span>Sale value</span><b>${fmtMoney(sale)}</b></div>
    <div class="planfoot"><button type="button" class="btn-line" id="disc-keep">Keep ${fmtMoney(sale)}</button><button type="button" class="btn-sun" id="disc-set">Change to ${fmtMoney(now)}</button></div></div>`;
  document.body.appendChild(box);
  /* no way out but the two answers: Escape must not close the lead behind it */
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();}};
  document.addEventListener('keydown',key,true);
  const close=()=>{document.removeEventListener('keydown',key,true);box.remove();};
  $('disc-keep').onclick=async()=>{close();await logActivity(l.id,'edit',null,null,'Sale value kept at '+fmtMoney(sale)+', quotation is now '+fmtMoney(now));toast('Sale value kept at '+fmtMoney(sale));};
  $('disc-set').onclick=async()=>{
    $('disc-set').disabled=$('disc-keep').disabled=true;
    const {error}=await sb.from('lead_financials').upsert({lead_id:l.id,final_sale_usd:now,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
    if(error){$('disc-set').disabled=$('disc-keep').disabled=false;toast('Could not change it. '+why(error));return;}
    LEADFIN={...LEADFIN,final_sale_usd:now};showSale(now);close();
    await logActivity(l.id,'edit',null,null,'Sale value set to '+fmtMoney(now)+', following the quotation');
    toast('Sale value changed to '+fmtMoney(now)+(await contractFollow(l.id,sale,now)?'. The contract in Finance follows.':l.stage_code===WON&&ME.role!=='admin'?'. Ask admin to check the contract in Finance.':''));
  };
  $('disc-set').focus();
}
/* Finance keeps its own contract total. It follows only when it was exactly
   the old sale value plus the additions - a contract signed at another figure
   is left alone - and only admin may write it. */
async function contractFollow(id,was,now){
  if(ME.role!=='admin')return false;
  const {data:f}=await sb.from('lead_finance').select('contract_total_usd,contract_extra_usd').eq('lead_id',id).maybeSingle();
  if(!f||f.contract_total_usd==null)return false;
  const extra=Number(f.contract_extra_usd||0);
  if(Math.abs(Number(f.contract_total_usd)-was-extra)>0.005)return false;
  const {error}=await sb.from('lead_finance').update({contract_total_usd:planCents(now+extra),updated_by:ME.id,updated_at:new Date().toISOString()}).eq('lead_id',id);
  if(error)console.error(error);return !error;
}

/* Service only shows the service ticks and hides BOQ, which it does not have */
function dExist(v){if(LEADLOCK&&!$('d-exist'))return;$('d-exist').value=String(v);
  document.querySelectorAll('.exsw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));}
const dNoBoq=()=>['service','other'].includes($('d-dtype').value);
function dDealType(){const svc=dNoBoq(),oth=$('d-dtype').value==='other';
  $('d-dother').style.display=oth?'':'none';if(oth)$('d-dother').focus();
  $('d-svcwrap').style.display=svc?'':'none';
  document.querySelectorAll('.d-boqbox').forEach(e=>e.style.display=svc?'none':'');dInstShow();}
function dSvcSync(){$('d-svcs').value=[...document.querySelectorAll('.d-svc')].filter(c=>c.checked).map(c=>c.value).join(',');dInstShow();}
/* the Installation box follows the ticks as they change */
function dInstShow(){const w=$('d-instwrap'),t=$('d-dtype');if(!w||!t)return;
  w.style.display=!dNoBoq()||$('d-svcs').value.split(',').includes('Installation')?'':'none';}

/* the Description list writes into the box; Other opens the box to type in */
function dDescPick(){
  const v=$('d-descsel').value, box=$('d-desc');
  if(v==='__other'){box.style.display='';if(LEAD_DESCS.includes(box.value)||!box.value)box.value='';box.focus();}
  else{box.style.display='none';box.value=v;}
}


/* ---------------- Payment plan (client, 18 Dec 2026) ----------------
   At Negotiation sales says when the customer will pay and how much: one
   line per payment, a date and an amount. The % list fills the amount from
   the quotation in use (or the latest); any amount can be typed instead.
   Kept on lead_financials, which marketing and the site engineer cannot read.
   Leads > Active adds these up per month for leads still on Negotiation. */
let LEADPLAN=[], PLANLEAD=null, PLANDOCTOT={}, LEADFIN={};
const PLAN_PCTS=[10,20,30,40,50,60,70,80,90,100];
const planOk=p=>Array.isArray(p)&&p.length>0&&p.every(x=>x.on&&Number(x.usd)>0);
/* the quotation's own payable total - after discount, as the saved sheet
   shows it - or its price when the sheet was never saved (client, 18 Dec 2026) */
const planQuots=()=>quotPicks(PLANLEAD||{},LEADQUOTS||[]);
function planBase(){
  return planCents(planQuots().reduce((a,q)=>{const t=PLANDOCTOT[q.id];return a+(t>0?t:Number(q.price_usd||0));},0));
}
async function planLoadBase(){
  const ids=planQuots().map(q=>q.id).filter(i=>PLANDOCTOT[i]===undefined);if(!ids.length)return;
  const {data}=await sb.from('quotation_docs').select('quotation_id,total_usd,updated_at').in('quotation_id',ids).eq('label','A').order('updated_at',{ascending:false});
  ids.forEach(i=>{const d=(data||[]).find(x=>x.quotation_id===i);PLANDOCTOT[i]=d&&Number(d.total_usd)>0?Number(d.total_usd):0;});
}
/* more than the quotation's total is allowed, but always said, in red */
function planOverLine(total,base){
  if(base&&total>base+0.005)return `<div class="planover">Total ${fmtMoney(total)} is ${fmtMoney(total-base)} over the quotation (${fmtMoney(base)})</div>`;
  /* under is allowed while typing; once saved it is flagged amber, since a
     changed quotation is the usual reason (client, 18 Dec 2026) */
  return '';
}
function planUnderLine(total,base){
  return base&&total&&total<base-0.005?`<div class="planunder">Plan ${fmtMoney(total)} · quotation ${fmtMoney(base)} · ${fmtMoney(base-total)} not planned</div>`:'';
}
/* the quotation changed on a lead with a plan: offer to update it now */
async function planAfterQuote(){
  if(!(LEADPLAN||[]).length)return;
  planQuots().forEach(q=>delete PLANDOCTOT[q.id]);
  await planLoadBase();
  const base=planBase(),tot=LEADPLAN.reduce((a,x)=>a+Number(x.usd||0),0);
  const w=$('d-planwrap');if(w)w.innerHTML=planView(!!w.querySelector('button'));
  if(!base||Math.abs(tot-base)<=0.005)return;
  if(confirm('This lead\'s payment plan is '+fmtMoney(tot)+' but the quotation is now '+fmtMoney(base)+'.\n\nUpdate the payment plan?'))planEdit();
}
function planView(canEdit){
  const p=LEADPLAN||[];
  const total=p.reduce((a,x)=>a+Number(x.usd||0),0);
  return `<label>Payment plan</label><div class="planview">${p.length?p.map((x,i)=>`<div><span>Payment ${i+1}</span><b>${fmtMoney(x.usd)}</b><span class="days">${esc(fmtDate(x.on))}</span></div>`).join('')
    +`<div class="plantot"><span>Total</span><b>${fmtMoney(total)}</b></div>`:'<span class="quiet">Not set yet</span>'}
    ${canEdit?`<button type="button" class="btn-line" onclick="planEdit()">${p.length?'Edit':'Set payment plan'}</button>`:''}</div>${planOverLine(total,planBase())}${planUnderLine(total,planBase())}`;
}
async function planEdit(){
  const p=await planAsk(LEADPLAN);if(!p)return;
  const id=PLANLEAD&&PLANLEAD.id;if(!id)return;
  const {error}=await sb.from('lead_financials')
    .upsert({lead_id:id,payment_plan:p,updated_by:ME.id,updated_at:new Date().toISOString()},{onConflict:'lead_id'});
  if(error){toast('Payment plan not saved. '+why(error));return;}
  LEADPLAN=p;const w=$('d-planwrap');if(w)w.innerHTML=planView(true);
  await logActivity(id,'edit',null,null,'Payment plan: '+p.map((x,i)=>'Payment '+(i+1)+' '+fmtMoney(x.usd)+' on '+fmtDate(x.on)).join(', '));
  toast('Payment plan saved');
}
/* the pop-up: resolves with the plan, or null when closed. One line per
   payment - date, %, amount - and the total against the quotation always in
   view under the rows (council, 22 Dec 2026). The % is never stored: it is
   read off the amount, so a typed amount shows its own share. */
/* Escape closes the pop-up on top, not the lead behind it */
function planEsc(box,done){
  const key=e=>{if(e.key!=='Escape')return;e.stopPropagation();e.preventDefault();close(null);};
  const close=v=>{document.removeEventListener('keydown',key,true);box.remove();done(v);};
  document.addEventListener('keydown',key,true);return close;
}
const planCents=v=>Math.round(Number(v||0)*100)/100;
function planPctOpts(usd,base){
  const share=base&&usd?usd/base*100:0;
  const hit=PLAN_PCTS.find(p=>Math.abs(base*p/100-usd)<0.05);
  return `<option value="">%</option>`+PLAN_PCTS.map(p=>`<option value="${p}" ${share&&p===hit?'selected':''}>${p}%</option>`).join('')
    +(share&&!hit?`<option value="own" selected>${+share.toFixed(1)}%</option>`:'');
}
async function planAsk(cur){
  /* read again every time: the sheet may have been saved with a new total */
  PLANDOCTOT={};await planLoadBase();
  return new Promise(done=>{
    const base=planBase();let uid=0;
    const row=x=>{const usd=x&&x.usd?planCents(x.usd):0,k=uid++;return `<div class="planrow">
      <span class="planlab"></span>
      <input type="date" class="plan-on" aria-label="Date" value="${esc(x&&x.on||'')}">
      <select class="plan-pct" aria-label="Percent of the quotation" ${base?'':'disabled'}>${planPctOpts(usd,base)}</select>
      <input id="plan-usd-${k}" type="text" inputmode="decimal" class="plan-usd" aria-label="Amount in USD" placeholder="0" value="${usd||''}"
        oninput="numIn(this,false,true)">
      <button type="button" class="plan-del" aria-label="Remove this payment" title="Remove">×</button>
    </div>`;};
    const box=document.createElement('div');
    box.className='planback';box.id='planback';
    box.innerHTML=`<div class="planbox planform" role="dialog" aria-modal="true" aria-label="Payment plan">
      <h3>Payment plan</h3>
      <div class="sub">${base?'Quotation '+fmtMoney(base):'No quotation yet'}</div>
      <div id="planrows"><div class="planhead"><span></span><span>Date</span><span>%</span><span>Amount (USD)</span><span></span></div>${((cur||[]).length?cur:[null]).map(row).join('')}</div>
      <button type="button" class="btn-line planadd" id="plan-add">+ Add payment</button>
      <div class="plansum" id="plansum" aria-live="polite"></div>
      <div class="planfoot"><button type="button" class="btn-line" id="plan-x">Cancel</button><button type="button" class="btn-sun" id="plan-ok">Save plan</button></div></div>`;
    document.body.appendChild(box);
    const rows=()=>[...box.querySelectorAll('.planrow')];
    const amt=r=>planCents(normNum(r.querySelector('.plan-usd').value));
    const total=()=>planCents(rows().reduce((a,r)=>a+amt(r),0));
    const paint=()=>{
      const rs=rows();rs.forEach((r,i)=>{r.querySelector('.planlab').textContent='Payment '+(i+1);
        r.querySelector('.plan-del').style.visibility=rs.length>1?'':'hidden';});
      const t=total(),d=planCents(base-t);
      $('plansum').className='plansum'+(!base||!t?'':d<0?' over':d>0?' under':' even');
      $('plansum').innerHTML=!base?`<span>Total</span><b>${fmtMoney(t)}</b>`
        :`<span>Total</span><b>${fmtMoney(t)}</b><span>of ${fmtMoney(base)}</span><em>${d<0?fmtMoney(-d)+' over the quotation':d>0?fmtMoney(d)+' left':'Matches the quotation'}</em>`;
    };
    const share=r=>{r.querySelector('.plan-pct').innerHTML=planPctOpts(amt(r),base);};
    box.addEventListener('input',e=>{if(e.target.classList.contains('plan-usd')){share(e.target.closest('.planrow'));paint();}});
    box.addEventListener('change',e=>{if(!e.target.classList.contains('plan-pct'))return;
      const r=e.target.closest('.planrow'),p=Number(e.target.value);
      if(!p){if(e.target.value==='')r.querySelector('.plan-usd').value='';paint();return;}
      let v=planCents(base*p/100);
      /* 50% + 50% of an odd total: the last one takes the stray cent */
      const left=planCents(base-total()+amt(r));if(Math.abs(left-v)<0.05)v=left;
      r.querySelector('.plan-usd').value=String(v);share(r);paint();});
    box.addEventListener('click',e=>{if(!e.target.classList.contains('plan-del'))return;
      e.target.closest('.planrow').remove();paint();});
    paint();
    const close=planEsc(box,done);
    $('plan-x').onclick=()=>close(null);
    /* a new payment starts empty; only picking a % fills an amount (Kevin, 22 Dec 2026) */
    $('plan-add').onclick=()=>{$('planrows').insertAdjacentHTML('beforeend',row(null));paint();
      const r=rows().pop();r.scrollIntoView({block:'nearest'});r.querySelector('.plan-on').focus();};
    const need=(e,m)=>{e.classList.add('plan-need');e.addEventListener('input',()=>e.classList.remove('plan-need'),{once:true});e.focus();toast(m);};
    $('plan-ok').onclick=()=>{
      const out=[];let n=0;
      for(const r of rows()){n++;
        const on=r.querySelector('.plan-on').value,usd=amt(r);
        if(!on&&!usd)continue;
        if(!on){need(r.querySelector('.plan-on'),'Pick the date for Payment '+n);return;}
        if(!(usd>0)){need(r.querySelector('.plan-usd'),'Enter the amount for Payment '+n);return;}
        out.push({on,usd});
      }
      if(!out.length){need(rows()[0].querySelector('.plan-on'),'Enter at least one payment');return;}
      const tot=planCents(out.reduce((a,x)=>a+x.usd,0));
      if(base&&tot>base+0.005&&!confirm('The payments add up to '+fmtMoney(tot)+', which is '+fmtMoney(planCents(tot-base))+' over the quotation ('+fmtMoney(base)+').\n\nSave anyway?'))return;
      close(out.sort((a,b)=>a.on.localeCompare(b.on)));
    };
    rows()[0].querySelector('.plan-on').focus();
  });
}
/* Close Won: BOQ release and its date, both required. Only the one that is
   missing is asked for (client, 30 Dec 2026). */
function boqAsk(s,d){
  return new Promise(done=>{
    const box=document.createElement('div');
    box.className='planback';
    box.innerHTML=`<div class="planbox" role="dialog" aria-label="BOQ">
      <h3>${s&&!d?'BOQ date is missing':d&&!s?'BOQ release is missing':'BOQ for this deal'}</h3>
      <div class="${s||d?'':'grid2'}"><div${s?' style="display:none"':''}><label>BOQ release</label><select id="boqa-s">${optList(BOQ_STATUS,s||'')}</select></div>
      <div${d?' style="display:none"':''}><label>BOQ date</label><input id="boqa-d" type="date" value="${esc(d||'')}"></div></div>
      <div class="planfoot"><button type="button" class="btn-line" id="boqa-x">Cancel</button><button type="button" class="btn-sun" id="boqa-ok">Save</button></div></div>`;
    document.body.appendChild(box);
    const close=planEsc(box,done);
    $('boqa-x').onclick=()=>close(null);
    $('boqa-ok').onclick=()=>{const v=$('boqa-s').value,dt=$('boqa-d').value;
      if(!v){$('boqa-s').focus();toast('Pick the BOQ release');return;}
      if(!dt){$('boqa-d').focus();toast('Pick the BOQ date');return;}
      close({s:v,d:dt});};
    $(s?'boqa-d':'boqa-s').focus();
  });
}
