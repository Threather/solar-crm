/* ---------------- QUOTATION DOCUMENT ----------------
   Khmer taken from the client's own workbook, so it is their wording, not a
   translation. Every string lives here: corrections are one edit, not thirty.
   Anything the app cannot work out is printed as a fill-in box. */
const QT_KM={
  lang:'km', letters:['ក','ខ','គ','ឃ'], n1:'១', n2:'២', n3:'៣', yr:'ឆ្នាំ', perfWarranty:'ធានាលើប្រសិទ្ធភាព',
  company:'SOLARWORKS SOLUTIONS CO., LTD.',
  addr1:'#Plot A, VTRUST Tower, F1 Office, 2nd Floor, Street 169',
  addr2:'Village 12, Sangkat Veal Vong, Khan 7 Makara, Phnom Penh',
  tel:'Tel : (855) 85 200 222',
  title:'សម្រង់តម្លៃ',
  cust:'ឈ្មោះអតិថិជន:', addr:'អាស័យដ្ឋាន:', phone:'លេខទូរស័ព្ទ:', date:'កាលបរិច្ចេទ:',
  vat:'លេខអត្ដសញ្ញាណកម្ម(VATTIN):', systype:'ប្រភេទប្រព័ន្ធសូឡា:',
  valid:'សុពលភាព:', validDays:'៧ ថ្ងៃ',
  size:'ទំហំប្រព័ន្ធសូឡា:', battsize:'ទំហំអាគុយសូឡា:',
  /* the phase in this line is the one the sale engineer keyed in, read off
     ampere_phase the same way the inverter part number reads it. A lead
     with no phase keyed in prints no bracket rather than guessing 1 - the
     box is editable and a blank asks to be filled in. */
  project:'គម្រោង', projectVal:ph=>': ការទិញដាច់'+(ph?' ('+ph+' ហ្វា)':''),
  /* the project reference is the lead's own ref ID, so a customer and the
     office are talking about the same deal. It falls back to N/A only for a
     lead that has not qualified yet and so has no ref. The team reference is
     still N/A - nothing in the app issues one. */
  projectref:'លេខសម្គាល់គម្រោង', teamref:'លេខសម្គាល់ក្រុម', na:': N/A',
  no:'ល.រ', desc:'បរិយាយ', img:'រូបភាព', qty:'ចំនួន', warranty:'ការធានា',
  supply:'ផ្គត់ផ្គង់, រចនា, និង តម្លើងបន្ទះសូឡា',
  mgmtFor:(sys,kwp)=>'ការគ្រប់គ្រងសម្រាប់ប្រភេទប្រព័ន្ធសូឡា '+(sys||'')+' ដែលបានស្នើរ ទំហំ '+kwp+' kWp',
  s1:'ការគ្រប់គ្រង',
  s1a:'ជូនដំណឹងដល់ អគ្គិសនីកម្ពុជា (EDC) ឬ អាជ្ញាធរអគ្គិសនីមូលដ្ឋាន',
  s1b:'រួមបញ្ចូលថ្លៃសេវាសម្រាប់៖',
  s1c:'ក. ប្លង់បច្ចេកទេសអគ្គិសនី AC/DC',
  s1d:'ខ. គ្រប់គ្រងគម្រោង រៀបចំឯកសារ និងការដាក់ពាក្យស្នើសុំទៅកាន់អាជ្ញាធរពាក់ព័ន្ធ',
  s1e:'គ. ធ្វើតេស្តប្រព័ន្ធ និងដាក់ឱ្យដំណើរការ',
  s1f:'ឃ. សេវាកម្មតម្លើង កម្លាំងពលកម្ម ការដឹកជញ្ជូន ការស្នាក់នៅ និងអាហារ',
  s2:'គ្រឿងបង្គំសំខាន់ៗ',
  s2a:'ក. ផ្ទាំងសូឡា', s2b:'ខ. អាំងវែទ័រ', s2c:'គ. អាគុយ', s2d:'ឃ. គ្រឿងបង្គុំប្រព័ន្ធសូឡា',
  model:'ម៉ូដែល', panelsize:'ទំហំផ្ទាំងសូឡា', invsize:'ទំហំអាំងវែទ័រ', battcap:'ទំហំអាគុយ',
  warrantyN:n=>'ការធានា: '+n+' ឆ្នាំ', perfWarrantyN:n=>'ធានាលើប្រសិទ្ធភាព: '+n+' ឆ្នាំ',
  unitPanel:'ផ្ទាំង', unitPiece:'គ្រឿង', unitSet:'ឈុត',
  /* one line, worded by the roof it sits on (client, 14 Oct 2026) */
  mountLines:roof=>{const r=roof||'';
    return ['ជើងទម្រសូឡា'+(/zinc/i.test(r)?' សម្រាប់ដំបូលស័ង្កសី':/tile/i.test(r)?' សម្រាប់ដំបូលក្បឿង'
      :/rc|awning|concrete/i.test(r)?' សម្រាប់ដំបូលបេតុង':/ground/i.test(r)?' សម្រាប់ជើងទម្រលើដី':'')];},
  s3:'គ្រឿងបង្គុំប្រព័ន្ធអគ្គិសនី',
  /* bold parts and brands from the client's own marked-up sheet (2 Dec 2026) */
  elec:['ប្រអប់រត់ខ្សែភ្លើង, ទុយោការពារខ្សែភ្លើង <b>(ជីប ម៉ុង)</b>','ខ្សែ <b>AC (1x1C-16mm2) ប្រវែង 3.5m</b> ពីទូរឌឺសង់ទ័រ',
    'ខ្សែដី <b>(1x1C-6mm2) 100m</b> សម្រាប់ផ្ទាំងសូឡា និង អាំងវែទ័រ','ខ្សែ <b>DC (ការពារពីកាំរស្មី UV-4mm2) 200m</b>',
    'ទូរភ្លើង AC/DC','ឌីសុងទ័រ <b>AC (Chint)</b> / ឌីសុងទ័រ <b>DC (Suntree)</b>','<b>SPD DC &amp; AC (Chint)</b>','<b>ATS</b>'],
  elecWty:'ធានារយៈពេល 1ឆ្នាំ', brandOnly:true,  /* 2 -> 1 year: client, 18 Dec 2026 */
  payHead:'*ដំណាក់កាលទូទាត់ប្រាក់៖',
  pay1:'ក. ទូទាត់ ៤០% នៅថ្ងៃដែលអតិថិជនចុះហត្ថលេខាទៅលើសម្រង់តម្លៃ',
  pay2:'ខ. ទូទាត់ ៥០% នៅថ្ងៃដែលសម្ភារៈសូឡាបានដឹកជញ្ជូនទៅដល់ទីតាំងរបស់អតិថិជន',
  pay3:'គ. ទូទាត់ ១០% នៅថ្ងៃដែលប្រព័ន្ធសូឡាបានតម្លើងរួចរាល់ ដោយបានបញ្ចប់ការតេស្ដ និង ដាក់អោយដំណើរការប្រព័ន្ធសូឡាបានជោគជ័យ',
  sysprice:'តម្លៃប្រព័ន្ធ', total:'តម្លៃសរុប (ដុល្លា):',
  discount:'បញ្ចុះតម្លៃ', netTotal:'សរុប/Total :',
  vat10:'អាករលើតម្លៃបន្ថែម/VAT 10% :', grand:'សរុបរួមទាំងអាករ/Grand Total :',
  eff:'ប្រសិទ្ធភាពប្រព័ន្ធសូឡា៖',
  bill:'ថ្លៃវិក័យប័ត្រអគ្គិសនី', perMonth:'ដុល្លា/ខែ',
  tariff:'តម្លៃឯកតា (វិក័យប័ត្រអគ្គិសនី)', perKwh:'ដុល្លា/kWh',
  yearly:'បរិមាណថាមពលសូឡាផលិតបានប្រចាំឆ្នាំ', perYear:'kWh/ឆ្នាំ',
  produced:'តម្លៃថាមពលដែលបានផលិត', usdYear:'USD/ឆ្នាំ',
  exported:'ថ្លៃប៉ះប៉ូវទៅកាន់អគ្គិសនីកម្ពុជា',
  saved:'ប្រាក់សន្សំបាន', savedMonth:'ប្រាក់សន្សំបានប្រចាំខែ', usdMonth:'USD/ខែ',
  payback:'រយៈពេលស្រង់ដើមត្រលប់មកវិញ', months:'ខែ', years:'ឆ្នាំ',
  note:'*ចំណាំ៖',
  f1:'១. លទ្ធផលដែលបានបង្ហាញ គឺជាការប៉ាន់ស្មានពី PVsyst ដោយផ្អែកលើទិន្នន័យប្រវត្តិសាស្រ្ត។ ប្រសិទ្ធភាពពិតប្រាកដនៃប្រព័ន្ធអាចខុសគ្នា អាស្រ័យលើអាកាសធាតុ លក្ខខណ្ឌទីតាំង និងកត្តាផ្សេងៗ។',
  f2:'២. ប្រាក់សន្សំជាក់ស្តែងអាចខុសគ្នា អាស្រ័យលើឥរិយាបថប្រើប្រាស់អគ្គិសនីរបស់អតិថិជន។',
  f3:'៣. តម្លៃដែលបានបង្ហាញក្នុងសម្រង់តម្លៃនេះ គ្រាន់តែជាការប៉ាន់ស្មានប៉ុណ្ណោះ។ តម្លៃចុងក្រោយនឹងផ្តល់ជូនបន្ទាប់ពីការត្រួតពិនិត្យជាក់ស្ដែងនៅទីតាំងផ្ទាល់របស់អតិថិជន។',
  f4:'៤. វិក័យប័ត្រអគ្គិសនី ការប្រើប្រាស់អគ្គិសនីជាមធ្យមរបស់អតិថិជន គឺផ្អែកលើព័ត៌មានដែលអតិថិជនបានផ្តល់ជូន។',
  terms:'លក្ខខណ្ឌផ្សេងៗ',
  t1:'សេវាថែទាំ', t1w:'ធានា ១ ឆ្នាំ',
  t1a:'ការត្រួតពិនិត្យទូទៅ ១ ដងរួមមាន៖',
  t1b:'ក. ត្រួតពិនិត្យហ្វុយហ្ស៊ីប (DC) , តង់ស្យុង AC/DC',
  t1c:'ខ. ត្រួតពិនិត្យប្រអប់ភ្លើង, MCB, តភ្ជាប់ចរន្ដ និង ខ្សែរដី',
  t1d:'គ. ត្រួតពិនិត្យចរន្ដ និង តង់ស្យុង',
  t1e:'រួមបញ្ចូលការផ្លាស់ប្តូរនូវឧបករណ៍ដូចខាងក្រោមចំនួន ១ដង',
  t1f:'ក. ហ្វុយហ្ស៊ីប    ខ. គ្រាប់ (ដុំភ្ជាប់) MC4 Connector    គ. AC/DC, MCB',
  t2:'រយៈពេលដឹកជញ្ជូន',
  t2a:'ក. សម្រាប់លំនៅឋាន៖ រយៈពេល ៧ ទៅ ១០ ថ្ងៃ បន្ទាប់ពីទទួលបានប្រាក់កក់',
  t2b:'ខ. សម្រាប់ឧស្សាហកម្ម និង ពាណិជ្ជកម្ម៖ រយៈពេល ៦ ទៅ ៨ សប្ដាហ៍បន្ទាប់ពីទទួលបានប្រាក់កក់',
  t2c:'*ចំណាំ: រយៈពេលដឹកជញ្ជូនអាចនឹងពន្យារពេល ដោយសារកត្តាដែលមិនអាចរំពឹងទុកបាន ដូចជា ការយឺតយ៉ាវពីអ្នកផ្គត់ផ្គង់ បញ្ហាការដឹកជញ្ជូន ឬស្ថានភាពផ្សេងៗទៀត។',
  t2d:'ចំណាំ: ការផ្លាស់ប្តូរឧបករណ៍ផ្សេងៗ នឹងធ្វើឡើងតែក្នុងករណីមានការបរាជ័យក្នុងប្រតិបត្តិការប៉ុណ្ណោះ (មិនរាប់បញ្ចូលការខូចខាតដែលបង្កឡើងដោយកំហុសមនុស្ស ការប្រើប្រាស់ខុសបច្ចេកទេស ឬកត្តាខាងក្រៅឡើយ)។',
  agree1:'តាមរយៈសម្រង់តម្លៃនេះ',
  agree2:'ខ្ញុំសូមឯកភាពទទួលយកការដេញថ្លៃសម្រាប់គម្រោងថាមពលពន្លឺ',
  agree3:'ព្រះអាទិត្យ យោងតាមលក្ខខណ្ឌបច្ចេកទេសក្នុងសម្រង់តម្លៃនេះ',
  approved:'អនុម័តដោយ:', approverName:'ឈ្មោះ៖ ជួប ពិសី',
  approverRole:'តួនាទី៖ ប្រធានផ្នែកលក់ និង ទីផ្សារ',
  custSign:'ហត្ថលេខាអតិថិជន និង ត្រា', signName:'ឈ្មោះ :', signDate:'កាលបរិច្ឆេទ :',
  dots:'………………………………….', dots2:'....................................................................',
  page:'Page'
};
/* The English sheet (28 Sep 2026): the sales team pick Khmer or English per
   customer. Translated line for line from the Khmer above, same keys, same
   layout - so a correction to one language is one edit here, and the document
   code never knows which language it is printing. */
const QT_EN={
  lang:'en', letters:['A','B','C','D'], n1:'1', n2:'2', n3:'3', yr:'years', perfWarranty:'Performance warranty',
  company:QT_KM.company, addr1:QT_KM.addr1, addr2:QT_KM.addr2, tel:QT_KM.tel,
  title:'QUOTATION',
  cust:'Customer name:', addr:'Address:', phone:'Phone number:', date:'Date:',
  vat:'VAT TIN:', systype:'Solar system type:',
  valid:'Validity:', validDays:'7 days',
  size:'Solar system size:', battsize:'Battery size:',
  project:'Project', projectVal:ph=>': Outright purchase'+(ph?' ('+ph+' phase)':''),
  projectref:'Project reference', teamref:'Team reference', na:': N/A',
  no:'No.', desc:'Description', img:'Picture', qty:'Quantity', warranty:'Warranty',
  supply:'Supply, design and installation of solar panels',
  mgmtFor:(sys,kwp)=>'Management of the proposed '+(sys||'')+' solar system, '+kwp+' kWp',
  s1:'Management',
  s1a:'Notification to Electricité du Cambodge (EDC) or the local electricity authority',
  s1b:'Includes service fees for:',
  s1c:'A. AC/DC electrical technical drawings',
  s1d:'B. Project management, documentation and applications to the relevant authorities',
  s1e:'C. System testing and commissioning',
  s1f:'D. Installation service, labour, transport, accommodation and meals',
  s2:'Main components',
  s2a:'A. Solar panels', s2b:'B. Inverter', s2c:'C. Battery', s2d:'D. Mounting system',
  model:'Model', panelsize:'Panel size', invsize:'Inverter size', battcap:'Battery capacity',
  warrantyN:n=>'Warranty: '+n+' years', perfWarrantyN:n=>'Performance warranty: '+n+' years',
  unitPanel:'pcs', unitPiece:'pcs', unitSet:'set',
  mountLines:()=>['Solar mounting structure','End and mid clamps','Tile hooks and L-feet','Rail splices','Bolts…'],
  s3:'Electrical balance of system',
  /* the same lines as the Khmer, bold where the client marked it (2 Dec 2026) */
  elec:['Cable trays and cable supports <b>(Chip Mong)</b>','<b>AC cable (1x1C-16mm2), 3.5 m</b> from the distribution board',
    'Earth cable <b>(1x1C-6mm2), 100 m</b> for panels and inverter','<b>DC cable (UV protected, 4mm2), 200 m</b>','AC/DC distribution box',
    'Breakers <b>AC (Chint)</b> / <b>DC (Suntree)</b>','<b>SPD DC &amp; AC (Chint)</b>','<b>ATS</b>'],
  elecWty:'Warranty: 1 year', brandOnly:false,  /* client, 18 Dec 2026 */
  payHead:'*Payment terms:',
  pay1:'A. 40% on the day the customer signs this quotation',
  pay2:'B. 50% on the day the solar equipment is delivered to the customer\'s site',
  pay3:'C. 10% on the day installation is complete, the system tested and successfully commissioned',
  sysprice:'System price', total:'Total price (USD):',
  discount:'Discount', netTotal:'Total :',
  vat10:'VAT 10% :', grand:'Grand Total :',
  eff:'Solar system performance:',
  bill:'Electricity bill', perMonth:'USD/month',
  tariff:'Unit price (electricity bill)', perKwh:'USD/kWh',
  yearly:'Annual solar energy produced', perYear:'kWh/year',
  produced:'Value of energy produced', usdYear:'USD/year',
  exported:'Compensation fee to EDC',
  saved:'Savings', savedMonth:'Monthly savings', usdMonth:'USD/month',
  payback:'Payback period', months:'months', years:'years',
  note:'*Note:',
  f1:'1. The results shown are PVsyst estimates based on historical data. Actual system performance may differ depending on weather, site conditions and other factors.',
  f2:'2. Actual savings may differ depending on the customer\'s electricity usage.',
  f3:'3. The prices in this quotation are estimates only. The final price will be given after an inspection at the customer\'s site.',
  f4:'4. The electricity bill and the customer\'s average electricity usage are based on information provided by the customer.',
  terms:'Other terms',
  t1:'Maintenance service', t1w:'1-year warranty',
  t1a:'One general inspection, including:',
  t1b:'A. Checking DC fuses and AC/DC voltage',
  t1c:'B. Checking the distribution box, MCBs, connections and earth cable',
  t1d:'C. Checking current and voltage',
  t1e:'Includes one replacement of the following parts:',
  t1f:'A. Fuses    B. MC4 connectors    C. AC/DC MCBs',
  t2:'Delivery time',
  t2a:'A. Residential: 7 to 10 days after the deposit is received',
  t2b:'B. Industrial and commercial: 6 to 8 weeks after the deposit is received',
  t2c:'*Note: Delivery may be delayed by unforeseen factors such as supplier delays, transport problems or other circumstances.',
  t2d:'Note: Parts are replaced only in case of operational failure (excluding damage caused by human error, improper use or external factors).',
  agree1:'By this quotation,',
  agree2:'I agree to accept the offer for the solar',
  agree3:'energy project under the technical terms of this quotation',
  approved:'Approved by:', approverName:'Name: Choub Pisey',
  approverRole:'Position: Head of Sales and Marketing',
  custSign:'Customer signature and stamp', signName:'Name :', signDate:'Date :',
  dots:QT_KM.dots, dots2:QT_KM.dots2,
  page:'Page'
};
let QT=QT_KM;
/* EDC's published compensation rate card, banded by inverter kWac. The band
   under 10 kWac is blank on their sheet, which means no fee — the same
   threshold EDC paperwork already turns on. Ceilings are inclusive: "over 10
   up to 50" means 10 itself pays nothing. */
const EDC_RATES=[[10,0],[50,0.037],[100,0.047],[200,0.052],[500,0.055],[1000,0.058],[Infinity,0.06]];
/* null, not zero, when the size is unknown: a blank box asks to be filled in,
   a zero looks like an answer. The same reasoning prints the rate box empty
   rather than 0 at a band EDC charges nothing for - Kevin, 15 Sep 2026. The
   fee beside it still works out to 0.00, because an empty box reads as
   nothing, and whoever is quoting can type a rate in if EDC ever charges. */
function edcRate(kwac){
  const k=Number(kwac||0);
  if(!k)return null;
  for(const [ceiling,rate] of EDC_RATES) if(k<=ceiling) return rate;
  return 0.06;
}
/* Deye's SG05LP hybrid range is named by size and phase, so the part number is
   a formula. The sizes are listed rather than derived because inventing a
   SUN-9K would put a part number on a customer's quotation that cannot be
   ordered. Phase comes from the ampere/phase field, which already carries
   1P or 3P. */
const DEYE_SG05LP={'1':[7,8,10],'3':[5,6,8,10,12]};
/* Yinergy's HI-LV hybrids are single-phase only and stocked at 6 and 8 kW.
   A 3P job on this brand is not a part number we can print. */
const YINERGY_HI_LV=[6,8];
/* Urayzero stock one model and its part number does not carry the phase, so
   this is a plain lookup on size and says nothing about 1P or 3P. */
const URAYZERO={10:'LABCT10KW-WIFI'};
/* Admin edits the brand lists, so a brand is matched on what it says rather
   than on one exact string. ANTI-DARK was shortened to AD on the Lists screen
   on 9 Sep 2026 and every SCAE-A part number and photo went with it. The
   answer is to read the name loosely, not to stop her editing: add whatever
   spelling turns up here and the part numbers follow it. */
const BRAND_PATTERNS={
  panel:{LONGi:/longi/i},
  inverter:{Deye:/^deye$/i, Yinergy:/^yinergy$/i, Urayzero:/^uray.?zero$/i},
  battery:{'ANTI-DARK':/anti.?dark|^ad$/i, Yinergy:/^yinergy$/i, Deye:/^deye$/i}
};
const isBrand=(kind,name,brand)=>BRAND_PATTERNS[kind][name].test((brand||'').trim());
function phaseNum(phaseType){return /3P/.test(phaseType||'')?'3':/1P/.test(phaseType||'')?'1':'';}
function inverterModelCode(brand,kw,phaseType){
  const p=phaseNum(phaseType);
  const n=Number(kw||0);
  if(isBrand('inverter','Urayzero',brand))return URAYZERO[n]||'';
  if(isBrand('inverter','Yinergy',brand))
    return (p==='1'&&YINERGY_HI_LV.includes(n))?'HI-1P'+n+'K-LV':'';
  if(!isBrand('inverter','Deye',brand))return '';
  if(!p||!n||!DEYE_SG05LP[p].includes(n))return '';
  return 'SUN-'+n+'K-SG05LP'+p+'-EU-SM2';
}
/* ANTI-DARK's SCAE-A rack is 51.2V throughout, so the part number is the
   amp-hour rating and the capacity follows from it: 100Ah is 5.12 kWh, 200Ah
   is 10.24, 300Ah is 15.36. Listed rather than derived for the same reason as
   the inverters — only these three are stocked. */
const SCAE_A=[[5.12,100],[10.24,200],[15.36,300]];
/* Yinergy's BLW wall battery is named by its capacity, so the part number is
   the kWh itself. Two sizes are stocked. */
const YINERGY_BLW=[4.8,9.6];
/* Deye's F-series battery is named by its capacity, the same shape as the
   Yinergy BLW. One size stocked. */
const DEYE_BATT={16:'SE-F16'};
function batteryModelCode(brand,kwhEach){
  const k=Number(kwhEach||0);
  if(isBrand('battery','Deye',brand))return DEYE_BATT[k]||'';
  if(isBrand('battery','Yinergy',brand)){
    const y=YINERGY_BLW.find(kwh=>Math.abs(kwh-k)<0.01);
    return y?'BLW '+y:'';
  }
  if(!isBrand('battery','ANTI-DARK',brand))return '';
  const hit=SCAE_A.find(([kwh])=>Math.abs(kwh-k)<0.01);
  return hit?'SCAE-A-51.2-'+hit[1]:'';
}
/* LONGi's part numbers are not a formula — HGD at 625W, HYD at 645W — so this
   stays a plain lookup on the wattage the app already stores. */
const LONGI_LR8={625:'LR8-66HGD-625M',645:'LR8-66HYD-645M',650:'LR8-66HYD-650M'};
function panelModelCode(brand,watt){
  if(!isBrand('panel','LONGi',brand))return '';
  return LONGI_LR8[Number(watt||0)]||'';
}
/* One photo per product family. The Deye SG05LP units share a casing and the
   Yinergy models do too, so those are one file each; the ANTI-DARK racks
   differ by size and get one apiece. Files live in img/. A file that is not
   there hides its own cell rather than printing a broken image on a
   customer's quotation.

   **Replacing a photo means a new filename.** The version stamp in index.html
   covers scripts and styles, not images, so overwriting img/foo.png leaves
   every browser that has already seen it printing the old one - which is why
   the Deye photo is deye-sg05lp-v2.png (15 Sep 2026). */
const PRODUCT_IMG={
  'LABCT10KW-WIFI':'img/urayzero-labct.png',
  'SE-F16':'img/deye-se-f16.png',
  'HI-1P6K-LV':'img/yinergy-hi-lv.png',
  'HI-1P8K-LV':'img/yinergy-hi-lv.png',
  'BLW 4.8':'img/yinergy-blw.png',
  'BLW 9.6':'img/yinergy-blw.png',
  'SCAE-A-51.2-100':'img/scae-a-51-2-100.png',
  'SCAE-A-51.2-200':'img/scae-a-51-2-200.png',
  'SCAE-A-51.2-300':'img/scae-a-51-2-300.png'
};
/* A panel is a panel: every brand is the same blue rectangle, so they share
   one photo and it shows even where no part number derives. An inverter and a
   battery are not interchangeable to look at, so those stay keyed off the
   part number and an unmatched brand shows nothing rather than the wrong box. */
function imgForCode(model,kind,brand,size){
  if(model){
    if(/^SUN-\d+K-SG05LP[13]-EU-SM2$/.test(model))return 'img/deye-sg05lp-v3.png';
    if(PRODUCT_IMG[model])return PRODUCT_IMG[model];
  }
  if(kind==='Panel')return 'img/panel.png';
  /* An inverter with no ampere-and-phase keyed in derives no part number,
     because SG05LP1 and SG05LP3 are different things to order. The casing is
     the same either way, so the picture can still be shown - but only at a
     size they actually stock, so an unstockable size stays blank the way its
     part number does. A photo of the wrong hardware is the same mistake as an
     invented part number. */
  if(kind==='Inverter'&&size){
    const n=Number(size)||0;
    if(isBrand('inverter','Deye',brand)
       &&(DEYE_SG05LP['1'].includes(n)||DEYE_SG05LP['3'].includes(n)))return 'img/deye-sg05lp-v3.png';
    if(isBrand('inverter','Yinergy',brand)&&YINERGY_HI_LV.includes(n))return 'img/yinergy-hi-lv.png';
    if(isBrand('inverter','Urayzero',brand)&&URAYZERO[n])return 'img/urayzero-labct.png';
  }
  return '';
}
/* An On-Grid system has no battery, so the battery block comes off the
   quotation and the mounting block moves up a letter with it (15 Sep 2026).
   The Khmer letter is stripped off the stored label and re-issued by position,
   so the labels themselves stay exactly as the client wrote them. Matched
   loosely, like the brands, because admin edits the system-type list - and
   "Off-Grid" carries no "on", so it cannot match by accident. */
/* Products (14 Oct 2026): admin keeps the models, codes and photos on
   Lists > Products, in the products table. PRODUCTS holds its rows once
   loaded; until then, or if the read fails, the constants above answer, so a
   quotation never loses its codes and photos to a bad connection.
   A brand matches loosely, the same way BRAND_PATTERNS does: AD is ANTI-DARK. */
const brandKey=s=>(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function sameBrand(kind,a,b){
  if(!a||!b)return false;
  if(brandKey(a)===brandKey(b))return true;
  return Object.values(BRAND_PATTERNS[kind]||{}).some(re=>re.test(a.trim())&&re.test(b.trim()));
}
/* the row for this brand and size; a row with a phase needs that phase for
   its code, but still gives its photo when no phase was keyed in */
function prodFind(kind,brand,size,phase){
  const n=Number(size||0);
  const hits=(PRODUCTS||[]).filter(r=>r.kind===kind&&r.brand&&sameBrand(kind,r.brand,brand)
    &&r.size!=null&&Math.abs(Number(r.size)-n)<0.01);
  return hits.find(r=>!r.phase||r.phase===phase)||null;
}
function prodPhotoRow(kind,brand,size){
  const n=Number(size||0);
  return (PRODUCTS||[]).find(r=>r.kind===kind&&r.brand&&sameBrand(kind,r.brand,brand)
    &&r.size!=null&&Math.abs(Number(r.size)-n)<0.01&&r.photo_url)||null;
}
const useProducts=()=>Array.isArray(PRODUCTS)&&PRODUCTS.length>0;
function inverterModel(brand,kw,phaseType){
  if(!useProducts())return inverterModelCode(brand,kw,phaseType);
  const r=prodFind('inverter',brand,kw,phaseNum(phaseType));
  return r&&(!r.phase||phaseNum(phaseType))?(r.model_code||''):'';
}
function batteryModel(brand,kwhEach){
  if(!useProducts())return batteryModelCode(brand,kwhEach);
  const r=prodFind('battery',brand,kwhEach,'');return r?(r.model_code||''):'';
}
function panelModel(brand,watt){
  if(!useProducts())return panelModelCode(brand,watt);
  const r=prodFind('panel',brand,watt,'');return r?(r.model_code||''):'';
}
/* the shared pictures: every panel, the mounting set, the electrical set */
function sharedPhoto(kind,dflt){
  if(!useProducts())return dflt;
  const r=PRODUCTS.find(x=>x.kind===kind&&!x.brand&&x.photo_url);
  return r?r.photo_url:dflt;
}
function imgFor(model,kind,brand,size){
  if(!useProducts())return imgForCode(model,kind,brand,size);
  const k=(kind||'').toLowerCase();
  const r=prodPhotoRow(k,brand,size);
  if(r)return r.photo_url;
  return k==='panel'?sharedPhoto('panel',''):'';
}
const isTallPhoto=src=>/deye-sg05lp/.test(src||'')||(PRODUCTS||[]).some(r=>r.tall&&r.photo_url===src);
/* the model line, both languages, written the way the client's product list
   is (23 Oct 2026): code - brand (size). Inverters carry no size except the
   Urayzero; a product with no code prints its brand alone. */
function modelLine(code,brand,kind,size){
  const b=(brand||'').trim();
  if(!code)return b;
  const n=Number(size||0);
  const sz=kind==='panel'&&n?' ('+n+' W)':kind==='battery'&&n?' ('+n+' kWh)'
    :kind==='inverter'&&n&&/uray/i.test(b)?' ('+n+' kW)':'';
  return code+(b?' - '+b:'')+sz;
}
const KH_LETTERS=['ក','ខ','គ','ឃ'];
const khLabel=(i,text)=>QT.letters[i]+'. '+String(text).replace(/^([ក-៿]|[A-D])\.\s*/,'');
const isOnGrid=sys=>/on[\s-]?grid/i.test(sys||'');
/* a blank the salesperson fills in on screen before printing */
const qb=(w,val)=>`<span class="fill" contenteditable="true" style="min-width:${w}px">${val==null?'':esc(String(val))}</span>`;
const qnum=n=>n||n===0?Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'';

function printQuote(quotId,leadId,lang,docId){
  /* a saved copy: the window must open inside the click or the browser
     blocks it, so it opens first and is filled once the copy has loaded */
  if(docId)return qdocOpen(quotId,leadId,docId);
  /* the quotation itself keeps its own saved edits too (Save changes, 21 Oct
     2026): stored as copy "A" of that language and opened in its place */
  return qdocOpenOriginal(quotId,leadId,lang==='en'?'en':'km');
}
function printQuoteFresh(quotId,leadId,lang,w){
  /* Khmer unless English is asked for; every string on the sheet reads QT */
  QT=lang==='en'?QT_EN:QT_KM;
  const q=(QUOTS||[]).find(x=>x.id===quotId)||(LEADQUOTS||[]).find(x=>x.id===quotId);
  if(!q){toast('Could not find that quotation');return;}
  const l=(LEADS||[]).find(x=>x.id===(leadId||q.lead_id))||q.leads||{};
  const kwp=Number(q.panel_kwp||0)||((Number(q.panel_watt||0)*Number(q.panel_pcs||0))/1000);
  const kwac=(Number(q.inverter_kw||0)*Number(q.inverter_pcs||0))||Number(q.inverter_kw_total||0);
  const addr=[l.site_address,l.commune,l.district,l.province||l.city_province].filter(Boolean).join(', ');
  const price=Number(q.price_usd||0);
  /* their own workbook: kWp x 4 peak sun hours x 365 days */
  const annual=Math.round(kwp*4*365);
  /* The line turns on inverter kWac, which is what EDC's own card bands on,
     and only above 10: EDC charges nothing at 10 or under, so there is no fee
     to state. Settled 15 Sep 2026 after a day of it - briefly keyed to panel
     kWp, briefly shown at exactly 10 with a blank rate, and this is where it
     landed. The rate box still prints blank rather than 0 if a band ever
     works out at nothing. */
  const edcRateUsd=edcRate(kwac);
  /* the document opens on about:blank, so a relative img src would resolve
     against nothing — every picture needs the app's own address in front */
  const base=location.origin+location.pathname.replace(/[^/]*$/,'');
  w.document.open();
  w.document.write(quoteHtml(q,l,{kwp,kwac,addr,price,annual,edcRate:edcRateUsd,base}));
  w.document.close();
  qdocBind(w,q.id,lang==='en'?'en':'km',null,'');
}
/* the sheet as quoteHtml builds it for this quotation, without opening it */
function quoteSheetHtml(q,leadId,lang){
  QT=lang==='en'?QT_EN:QT_KM;
  const l=(LEADS||[]).find(x=>x.id===(leadId||q.lead_id))||q.leads||{};
  const kwp=Number(q.panel_kwp||0)||((Number(q.panel_watt||0)*Number(q.panel_pcs||0))/1000);
  const kwac=(Number(q.inverter_kw||0)*Number(q.inverter_pcs||0))||Number(q.inverter_kw_total||0);
  const addr=[l.site_address,l.commune,l.district,l.province||l.city_province].filter(Boolean).join(', ');
  const base=location.origin+location.pathname.replace(/[^/]*$/,'');
  return quoteHtml(q,l,{kwp,kwac,addr,price:Number(q.price_usd||0),annual:Math.round(kwp*4*365),edcRate:edcRate(kwac),base});
}

/* ---------------- saved copies (quotation_docs, 14 Oct 2026) ----------------
   A is the quotation itself, built fresh every time and never stored, so it
   cannot change. A copy is the edited sheet kept as HTML - never a new
   quotations row, so the log, the before/after counts and Use this one are
   untouched, and the price still comes from the quotation.
   Saved HTML is opened by other people, so it is cleaned on the way in and
   on the way out: no scripts, no handlers except the photo's own. */
/* sheets saved before 18 Dec 2026 still carry page two's Warranty column and
   the parts-replacement lines; the client had both removed, so they come off
   whenever a saved sheet is opened (the stored copy is left as it was) */
function qdocP2Trim(doc){
  /* payback reads in years since 25 Dec 2026; the figure itself is worked out
     again by the sheet's script, so only its unit is saved text */
  const pay=doc.getElementById('o-pay'),unit=pay&&pay.nextElementSibling;
  if(unit)unit.textContent=/[a-z]/i.test(unit.textContent)?QT_EN.years:QT_KM.years;
  /* the electrical set's warranty is 1 year now (client, 18 Dec 2026) */
  doc.querySelectorAll('.sheet .wty').forEach(e=>{if(/ធានារយៈពេល\s*2\s*ឆ្នាំ/.test(e.textContent))e.textContent='ធានារយៈពេល 1ឆ្នាំ';});
  doc.querySelectorAll('.sheet.p2 table.items').forEach(t=>{
    const h=t.tHead&&t.tHead.rows[0];
    if(h&&h.cells.length===3){
      h.cells[2].remove();
      [...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{if(r.cells.length===3)r.cells[2].remove();}));
      const cg=t.querySelector('colgroup');if(cg)cg.innerHTML='<col style="width:14%"><col style="width:86%">';
    }
    const parts=[QT_KM.t1e,QT_EN.t1e].map(x=>x.replace(/\s+/g,''));
    t.querySelectorAll('.ind').forEach(d=>{const tx=d.textContent.replace(/\s+/g,'');
      if(parts.some(p=>tx.includes(p))){const n=d.nextElementSibling;if(n&&n.classList.contains('ind2')&&/MC4/.test(n.textContent))n.remove();d.remove();}});
  });
}
function qdocClean(html){
  const d=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');
  d.querySelectorAll('script,iframe,object,embed,link,meta,base,form').forEach(e=>e.remove());
  d.querySelectorAll('*').forEach(e=>{[...e.attributes].forEach(a=>{
    const n=a.name.toLowerCase(),v=(a.value||'').trim();
    if(n.startsWith('on')&&!(n==='onerror'&&v==='this.remove()'))e.removeAttribute(a.name);
    else if((n==='href'||n==='src'||n==='xlink:href')&&/^\s*javascript:/i.test(v))e.removeAttribute(a.name);
  });});
  return d.body.firstChild.innerHTML;
}
function qdocBind(w,qid,lang,docId,label){
  try{w.__qid=qid;w.__lang=lang;w.__docId=docId;
    const u=w.document.getElementById('qd-upd'),lb=w.document.getElementById('qd-label');
    if(u)u.style.display='';
    if(lb)lb.textContent=label&&label!=='A'?'Copy '+label:'';
    if(label&&label!=='A')w.document.title='Copy '+label;
  }catch(e){}
}
async function qdocSave(w,update){
  if(!['sales','manager','admin'].includes(ME.role)){w.alert('Only sales, the manager and admin save quotations.');return;}
  const d=w.document;
  /* a tick is a property, not an attribute; write it down so the copy keeps it */
  d.querySelectorAll('input[type=checkbox]').forEach(i=>i.checked?i.setAttribute('checked',''):i.removeAttribute('checked'));
  const html=qdocClean([...d.querySelectorAll('.sheet')].map(s=>s.outerHTML).join('\n'));
  const vatOn=(d.getElementById('vat-on')||{}).checked!==false;
  const t=d.getElementById(vatOn?'o-grand':'o-net');
  const shown=t?(parseFloat((t.innerText||'').replace(/[^0-9.]/g,''))||null):null;
  /* the price before VAT, which is what a sale value is everywhere else */
  const total=shown==null?null:(vatOn?Math.round(shown/1.1*100)/100:shown);
  if(update&&!w.__docId){
    /* the first Save changes on the quotation itself stores it as A */
    const {data,error}=await sb.from('quotation_docs').insert({quotation_id:w.__qid,lang:w.__lang||'km',label:'A',
      sheet_html:html,total_usd:total,created_by:ME.id}).select('id').single();
    if(error){w.alert('Could not save. '+why(error));return;}
    qdocBind(w,w.__qid,w.__lang,data.id,'A');w.alert('Saved');qdocsFill();quotTotalSaved(w.__qid,total);return;
  }
  if(update&&w.__docId){
    const {data,error}=await sb.from('quotation_docs').update({sheet_html:html,total_usd:total,updated_at:new Date().toISOString()})
      .eq('id',w.__docId).select('id');
    if(error||!data||!data.length){w.alert('Could not save. '+(error?why(error):'Only the person who made this copy, the manager or admin can change it.'));return;}
    w.alert('Saved');qdocsFill();quotTotalSaved(w.__qid,total);return;
  }
  /* Save as new copy makes a real quotation (Kevin, 21 Oct 2026): the same
     system as the one it came from, the price on this sheet, released today
     by whoever saved it - its own card, on the Quotations page, counted like
     any other. The edited sheet is kept as that quotation's own saved version. */
  if(total==null||!(total>0)){w.alert('This sheet has no price to save.');return;}
  let src=(LEADQUOTS||[]).find(x=>x.id===w.__qid)||(QUOTS||[]).find(x=>x.id===w.__qid);
  if(!src){const r=await sb.from('quotations').select('*').eq('id',w.__qid).single();src=r.data;}
  if(!src){w.alert('Could not find the quotation this came from.');return;}
  const keep=['lead_id','quote_type','roof_type','system_type','ampere_phase','panel_pcs','panel_brand','panel_watt','panel_kwp',
    'inverter_kw','inverter_brand','inverter_pcs','inverter_kw_total','battery_pcs','battery_kwh_each','battery_kwh','battery_brand'];
  const row={provided_by:ME.id,price_usd:total};keep.forEach(k=>{if(src[k]!==undefined)row[k]=src[k];});
  const {data:nq,error:qe}=await sb.from('quotations').insert(row).select().single();
  if(qe){w.alert('Could not save. '+why(qe));return;}
  const {data:nd,error:de}=await sb.from('quotation_docs').insert({quotation_id:nq.id,lang:w.__lang||'km',label:'A',
    sheet_html:html,total_usd:total,created_by:ME.id}).select('id').single();
  if(de){w.alert('The new quotation was saved, but not its edits. '+why(de));}
  await logActivity(nq.lead_id,'note',null,null,'Quotation released: $'+total+(qType(nq)==='general'?'':' ('+qTypeName(nq)+')'));
  qdocBind(w,nq.id,w.__lang,nd?nd.id:null,'A');
  /* the lead window, if it is open, gets the new card where it stands */
  LEADQUOTS=[nq,...(LEADQUOTS||[])];
  const list=$('quot-list');
  if(list){const none=list.querySelector('.quot-none');if(none)none.remove();
    list.insertAdjacentHTML('afterbegin',quotCard(nq,nq.lead_id,true,false,true));}
  const qn=$('quot-n');if(qn)qn.textContent=LEADQUOTS.length;
  qdocsFill();
  w.alert('Saved as a new quotation: '+fmtMoney(total));
}
async function qdocOpenOriginal(quotId,leadId,lang){
  const w=window.open('','_blank');
  if(!w){toast('Allow pop-ups to print the quotation');return;}
  w.document.write('<p style="font:14px sans-serif;padding:20px">Opening…</p>');
  const {data}=await sb.from('quotation_docs').select('id').eq('quotation_id',quotId).eq('lang',lang).eq('label','A').limit(1);
  if(data&&data.length)return qdocOpen(quotId,leadId,data[0].id,w);
  printQuoteFresh(quotId,leadId,lang,w);
}
async function qdocOpen(quotId,leadId,docId,win){
  const w=win||window.open('','_blank');
  if(!w){toast('Allow pop-ups to open the copy');return;}
  if(!win)w.document.write('<p style="font:14px sans-serif;padding:20px">Opening…</p>');
  const {data:row,error}=await sb.from('quotation_docs').select('*').eq('id',docId).single();
  let q=(QUOTS||[]).find(x=>x.id===quotId)||(LEADQUOTS||[]).find(x=>x.id===quotId);
  if(!q&&row){const r=await sb.from('quotations').select('*').eq('id',row.quotation_id).single();q=r.data;}
  if(error||!row||!q){w.document.body.innerHTML='<p style="font:14px sans-serif;padding:20px">Could not open this copy.</p>';return;}
  const doc=new DOMParser().parseFromString(quoteSheetHtml(q,leadId,row.lang),'text/html');
  const saved=new DOMParser().parseFromString(qdocClean(row.sheet_html),'text/html').querySelectorAll('.sheet');
  const old=[...doc.querySelectorAll('.sheet')];
  if(saved.length&&old.length){
    saved.forEach(sh=>old[0].parentNode.insertBefore(doc.importNode(sh,true),old[0]));
    old.forEach(e=>e.remove());
  }
  qdocP2Trim(doc);
  w.document.open();w.document.write('<!doctype html>'+doc.documentElement.outerHTML);w.document.close();
  qdocBind(w,q.id,row.lang,row.id,row.label||'');
}
/* the copies under each quotation card, filled after the cards are drawn */
const b0use=()=>!!$('quot-list');
async function qdocsFill(){
  const boxes=[...document.querySelectorAll('.qdocs[data-q]')];
  const ids=[...new Set(boxes.map(b=>b.dataset.q))];
  if(!ids.length)return;
  const {data,error}=await sb.from('quotation_docs').select('id,quotation_id,lang,label,total_usd,created_by,updated_at')
    .in('quotation_id',ids).order('created_at');
  if(error){console.error('copies',error);return;}
  const canUse=['sales','manager','admin'].includes(ME.role)&&b0use();
  const saleNow=$('d-sale')?Number(normNum($('d-sale').value)):null;
  boxes.forEach(b=>{
    const rows=(data||[]).filter(r=>r.quotation_id===b.dataset.q&&r.label!=='A');
    const chosen=b.closest('.qcard')&&b.closest('.qcard').classList.contains('qcard-on');
    /* one quiet row per copy under its quotation: name, then Open, Use this
       one and a soft Delete (21 Oct 2026) */
    b.innerHTML=rows.map(r=>`<div class="qdoc" title="${esc(staffName(r.created_by))}, ${esc(fmtDate(r.updated_at))}">
      <span class="qdoc-n">Copy ${esc(r.label||'')} · ${r.lang==='en'?'English':'ខ្មែរ'}${r.total_usd!=null?' · <b>'+esc(fmtMoney(r.total_usd))+'</b>':''}</span>
      <button class="btn-mini" onclick="printQuote('${r.quotation_id}','${b.dataset.lead||''}','${r.lang}','${r.id}')">Open</button>
      ${chosen&&r.total_usd!=null&&saleNow===Number(r.total_usd)?'<span class="qtag">In use</span>'
        :(canUse&&b.dataset.lead&&r.total_usd!=null?`<button class="btn-mini" onclick="useQuot('${r.quotation_id}','${b.dataset.lead}',${Number(r.total_usd)},'${esc(r.label||'')}')">Use this one</button>`:'')}
      ${(r.created_by===ME.id||['manager','admin'].includes(ME.role))?`<button class="btn-mini qdoc-del" onclick="qdocDelete('${r.id}')">Delete</button>`:''}
    </div>`).join('');
  });
}
async function qdocDelete(id){
  if(!confirm('Delete this copy? The quotation itself stays.'))return;
  const {data,error}=await sb.from('quotation_docs').delete().eq('id',id).select('id');
  if(error||!data||!data.length){toast('Could not delete. '+(error?why(error):'Only its author, the manager or admin can.'));return;}
  toast('Copy deleted');qdocsFill();
}

/* ---------------- EAC APPLICATION, COMPONENT & MATERIAL (25 Dec 2026) ----------------
   The client's own two sheets (docs/quotation-templates in the backup repo),
   each one page. They share General's stylesheet, toolbar, VAT tick, discount
   lines, saving and downloads; only the body is their own. The Khmer is the
   client's with its slips put right; the English is ours, line for line. */
const QX_KM={letters:['ក','ខ','គ','ឃ','ង'],n:['១','២','៣'],
  tin:'លេខអត្ដសញ្ញាណកម្ម(VATTIN):', invsize:'ទំហំអាំងវែទ័រ:', panelTotal:'ទំហំសរុបសូឡា:', remark:'ចំណាំ',
  e1:'ឧបករណ៍រួមមានក្នុងប្រព័ន្ធដែលស្នើរ', panel:'ផ្ទាំងសូឡា', inverter:'អាំងវែទ័រ', battery:'អាគុយ',
  e2:'ការប្រឹក្សា, ចុះត្រួតពិនិត្យ និងសិក្សាផ្ទាល់',
  e2l:['ត្រួតពិនិត្យលើប្រព័ន្ធ ខ្សែដី','ត្រួតពិនិត្យទូរភ្លើង អាគុយ និងអាំងវែទ័រ','ត្រួតពិនិត្យលើប្រព័ន្ធសូឡា','ពិនិត្យមើលសំណុំរចនាសម្ព័ន្ធដំឡើង (Mounting Structure)','ប្រព័ន្ធខ្សែភ្លើង ។ល។'],
  e3:'សេវាកម្មរៀបចំឯកសារ និងសម្របសម្រួលការស្នើសុំតភ្ជាប់ចរន្តអគ្គិសនីជាមួយសូឡា',
  e3l:['ជូនដំណឹងដល់ អគ្គិសនីកម្ពុជា (EDC) ឬ អាជ្ញាធរអគ្គិសនីមូលដ្ឋាន','រៀបចំឯកសារ និងការដាក់ពាក្យស្នើសុំទៅកាន់អាជ្ញាធរពាក់ព័ន្ធ តាំងពីដើមរហូតដល់ប្រព័ន្ធសូឡាដំណើរការបានជោគជ័យ','ការធ្វើតេស្តប្រព័ន្ធ និងការដាក់ឱ្យដំណើរការ','ប្លង់បច្ចេកទេសអគ្គិសនី AC/DC ។ល។'],
  eNotes:['១. ថ្លៃសេវារៀបចំឯកសារ: ជាថ្លៃឈ្នួលពលកម្ម និងការសម្របសម្រួលរបស់ក្រុមការងារយើងខ្ញុំតែប៉ុណ្ណោះ។',
    '២. គ្រប់ការចំណាយទាំងអស់ដែលទាក់ទងនឹងការទិញសម្ភារៈ (ខ្សែភ្លើង, នាឡិកាស្តង់, ឬឧបករណ៍បច្ចេកទេសផ្សេងៗ) គឺ មិនត្រូវបានរួមបញ្ចូលក្នុងថ្លៃសេវារៀបចំឯកសារនេះទេ',
    '៣. ក្នុងករណីមានការបន្ថែម ឬកែប្រែឧបករណ៍/សម្ភារៈ តាមតម្រូវការជាក់ស្តែងរបស់អាជ្ញាធរពាក់ព័ន្ធ ម្ចាស់ផ្ទះត្រូវទទួលខុសត្រូវរាល់ការចំណាយទាំងនោះដោយផ្ទាល់។'],
  eTotal:'តម្លៃសរុប', ePayHead:'* ដំណាក់កាលនៃការបង់ប្រាក់៖',
  ePay:['១. ការបង់ប្រាក់ ៥០% ៖ ទូទាត់នៅថ្ងៃដែលភាគី (ខ) បានយល់ព្រមប្រើប្រាស់សេវាកម្មភាគី (ក)',
    '២. ការបង់ប្រាក់ ៥០% ៖ ទូទាត់នៅពេលដែលភាគី (ខ) បានទទួលលិខិតអនុញ្ញាតសម្រាប់តម្លើងសូឡាពីអាជ្ញាធរអគ្គិសនីកម្ពុជា'],
  c1:'គ្រឿងសំខាន់ៗនៃប្រព័ន្ធដែលនឹងបន្ថែម', mount:'គ្រឿងបង្គុំប្រព័ន្ធសូឡា',
  mountLine:r=>'គ្រឿងបង្គុំទម្រសូឡា'+(/zinc/i.test(r)?' ប្រភេទដំបូល ស័ង្កសី':/tile/i.test(r)?' ប្រភេទដំបូល ក្បឿង':/rc|awning|concrete/i.test(r)?' ប្រភេទដំបូល បេតុង':/ground/i.test(r)?' សម្រាប់ជើងទម្រលើដី':''),
  c2:'គ្រឿងបង្គុំអគ្គិសនីដែលត្រូវបន្ថែម',
  wires:['ខ្សែភ្លើង AC','ខ្សែភ្លើង DC','ខ្សែដី'], box:'ប្រអប់ភ្លើងចំនួន', dc:'ឧបករណ៍ការពារ DC', ac:'ឧបករណ៍ការពារ AC', ats:'ATS ចំនួន', sets:'ឈុត',
  payTitle:'លក្ខខណ្ឌក្នុងការទូទាត់ប្រាក់', price:'តម្លៃ', cPayHead:'# ការទូទាត់ប្រាក់', cPay:'ក. ទូទាត់ ១០០% នៅថ្ងៃដែលតម្លើងជូនអតិថិជនរួចរាល់',
  phase:(p,s)=>[p?p+'-Phase':'',s||'',s?'System':''].filter(Boolean).join(' '),
  agreed:'បានយល់ព្រម', sign:'ហត្ថលេខា', signDate:'កាលបរិច្ឆេទ', prepared:'រៀបចំដោយ:', name:'ឈ្មោះ៖'};
const QX_EN={letters:['A','B','C','D','E'],n:['1','2','3'],
  tin:'VAT TIN:', invsize:'Inverter size:', panelTotal:'Total solar size:', remark:'Remark',
  e1:'Equipment included in the proposed system', panel:'Solar panels', inverter:'Inverter', battery:'Battery',
  e2:'Consultation, site inspection and on-site study',
  e2l:['Inspection of the earthing system','Inspection of the distribution box, battery and inverter','Inspection of the solar system','Inspection of the mounting structure','Electrical wiring, etc.'],
  e3:'Documentation and coordination of the application to connect solar to the electricity grid',
  e3l:['Notification to Electricité du Cambodge (EDC) or the local electricity authority','Preparing documents and submitting applications to the relevant authorities, from the start until the solar system is successfully in operation','System testing and commissioning','AC/DC electrical technical drawings, etc.'],
  eNotes:['1. Documentation service fee: covers the labour and coordination of our team only.',
    '2. All costs of purchasing materials (electrical cable, standard meters or other technical equipment) are not included in this documentation service fee.',
    '3. If equipment or materials must be added or changed as the relevant authorities require, the house owner is directly responsible for all of those costs.'],
  eTotal:'Total price', ePayHead:'* Payment stages:',
  ePay:['1. 50% payment: on the day Party (B) agrees to use the services of Party (A)',
    '2. 50% payment: when Party (B) has received the permit to install solar from the Cambodian electricity authority'],
  c1:'Main components to be added', mount:'Solar mounting system',
  mountLine:r=>'Solar mounting structure'+(/zinc/i.test(r)?', zinc roof':/tile/i.test(r)?', tile roof':/rc|awning|concrete/i.test(r)?', concrete roof':/ground/i.test(r)?', ground mounted':''),
  c2:'Electrical components to be added',
  wires:['AC cable','DC cable','Earth cable'], box:'Distribution boxes:', dc:'DC protection devices', ac:'AC protection devices', ats:'ATS:', sets:'set(s)',
  payTitle:'Payment terms', price:'Price', cPayHead:'# Payment', cPay:'A. 100% on the day installation for the customer is complete',
  phase:QX_KM.phase,
  agreed:'Agreed by', sign:'Signature', signDate:'Date', prepared:'Prepared by:', name:'Name:'};
/* a box that belongs to the sheet: while every box on its line is empty the
   line is faint on screen and does not print (optSweep, in the sheet's script) */
const optBox=(w,v)=>`<span class="fill opt" contenteditable="true" style="min-width:${w}px">${v==null?'':esc(String(v))}</span>`;
function quoteExtraSheet(q,l,c,cell){
  const X=QT.lang==='en'?QX_EN:QX_KM, eac=qType(q)==='eac';
  const code={panel:panelModel(q.panel_brand,q.panel_watt),inv:inverterModel(q.inverter_brand,q.inverter_kw,q.ampere_phase),
    batt:batteryModel(q.battery_brand,q.battery_kwh_each||q.battery_kwh)};
  const has=(...v)=>v.some(x=>x!=null&&x!==''&&Number(x)!==0);
  const P=has(q.panel_brand,q.panel_pcs,q.panel_watt),I=has(q.inverter_brand,q.inverter_kw,q.inverter_pcs),
    B=has(q.battery_brand,q.battery_pcs,q.battery_kwh_each,q.battery_kwh)&&!(eac&&isOnGrid(q.system_type));
  const kv=(k,v)=>`<div class="ind">* <span class="kv">${k}</span>: ${v}</div>`;
  const wty=x=>`<span class="wty">${x||QT.warranty}: ${qb(16)} ${QT.yr}</span>`;
  const it=v=>`<span class="it">${esc(v)}</span>`;
  const battEach=q.battery_kwh_each||q.battery_kwh||'';
  /* the equipment, in the order of their sheet, only what was keyed in */
  const parts=[];
  if(P)parts.push([X.panel,kv(QT.model,it(modelLine(code.panel,q.panel_brand,'panel',q.panel_watt)))+kv(QT.panelsize,(q.panel_watt||'')+' Wp'),
    (q.panel_pcs||'')+' '+QT.unitPanel,wty()+wty(QT.perfWarranty),imgFor(code.panel,'Panel',q.panel_brand,q.panel_watt)]);
  if(I)parts.push([X.inverter,kv(QT.model,it(modelLine(code.inv,q.inverter_brand,'inverter',q.inverter_kw)+(eac&&q.system_type&&!code.inv.toLowerCase().includes(q.system_type.toLowerCase())?' ('+q.system_type+')':'')))+kv(QT.invsize,(q.inverter_kw||'')+' kWac'),
    (q.inverter_pcs||'')+' '+QT.unitPiece,wty(),imgFor(code.inv,'Inverter',q.inverter_brand,q.inverter_kw)]);
  if(B)parts.push([X.battery,kv(QT.model,it(modelLine(code.batt,q.battery_brand,'battery',battEach)))+kv(QT.battcap,esc(String(battEach))+' kWh'),
    (q.battery_pcs||'')+' '+QT.unitPiece,wty(),imgFor(code.batt,'Battery',q.battery_brand,battEach)]);
  if(!eac&&P)parts.push([X.mount,'<div class="ind">* '+X.mountLine(q.roof_type||l.roof_type||'')+'</div>',qb(26,'1')+' '+QT.unitSet,'',sharedPhoto('mounting','img/mounting.png')]);
  const lab=(i,t)=>X.letters[i]+'. '+t;
  let no=0;
  const equip=parts.length?`<tr class="comp"><td class="n" rowspan="${parts.length+1}">${X.n[no++]}</td><td class="sec2">${eac?X.e1:X.c1}</td><td class="q"></td><td class="im"></td></tr>`
    +parts.map((p,i)=>`<tr class="comp"><td>${lab(i,p[0])}${p[1]}</td><td class="q">${p[2]}${eac?'':p[3]}</td><td class="im">${eac?'':cell(c.base,p[4])}</td></tr>`).join(''):'';
  const list=(head,lines)=>`<tr><td class="n">${X.n[no++]}</td><td><span class="sec2">${head}</span>${lines.map((t,i)=>`<div class="ind">${lab(i,t)}</div>`).join('')}</td><td class="q">1 ${QT.unitSet}</td><td class="im"></td></tr>`;
  const kwac=c.kwac?+c.kwac.toFixed(2):'', type=eac?(q.system_type||''):X.phase(phaseNum(q.ampere_phase),q.system_type);
  const meta=(k,v,k2,v2)=>`<tr><td class="lab">${k}</td><td>${v}</td><td class="lab">${k2||''}</td><td>${v2||''}</td></tr>`;
  const size=(v,u)=>`<span class="num">${qb(26,v)}</span> <span class="unit">${u}</span>`;
  const top=`<table class="meta"><colgroup><col style="width:15%"><col style="width:45%"><col style="width:15%"><col style="width:25%"></colgroup>
    <tr><td class="lab">${QT.cust}</td><td class="val">${esc(l.customer_name||'')}</td><td></td><td></td></tr>
    ${meta(QT.addr,esc(c.addr))}
    ${meta(QT.phone,esc(l.phone||''),QT.date,'<b>'+fmtDate(q.released_date||q.created_at)+'</b>')}
    ${eac?`<tr class="optline"><td class="lab">${X.tin}</td><td>${optBox(120)}</td><td></td><td></td></tr>`:''}
    ${meta(QT.systype,qb(60,type),QT.valid,qb(40,QT.validDays))}
    ${eac||P?meta(eac?X.panelTotal:QT.size,size(c.kwp?c.kwp.toFixed(2):'','kWp')):''}
    ${eac||I?meta(X.invsize,size(kwac,'kWac')):''}
    ${B?meta(QT.battsize,size(q.battery_kwh||'','kWh')):''}</table>`;
  const wire=t=>`<div class="ind optline">* ${t} (${optBox(60)}) ${optBox(34)} m</div>`;
  const count=(t,u)=>`<div class="ind optline">* ${t} ${optBox(30)}${u?' '+u:''}</div>`;
  const body=eac?equip+list(X.e2,X.e2l)+list(X.e3,X.e3l)
    :equip+`<tr class="optgroup"><td class="n">${X.n[no]}</td><td><span class="sec2">${X.c2}</span>${X.wires.map(wire).join('')}${count(X.box)}${count(X.dc,X.sets)}${count(X.ac,X.sets)}${count(X.ats)}</td>
      <td class="q">1 ${QT.unitSet}</td><td class="im">${cell(c.base,sharedPhoto('electrical','img/electrical.jpg'))}</td></tr>`;
  const amt=v=>`<span class="amt"><span class="cur">$</span><span>${v}</span></span>`;
  const left=eac
    ?[`<div class="warnlab"><b>${QT.note}</b></div>${X.eNotes.map(t=>'<div>'+t+'</div>').join('')}`,X.eTotal,`<div class="warnlab"><b>${X.ePayHead}</b></div>${X.ePay.map(t=>'<div><b>'+t+'</b></div>').join('')}`]
    :[`<b>${X.payTitle}</b>`,X.price,`<div><b>${X.cPayHead}</b></div><div><b>${X.cPay}</b></div>`];
  return `<div class="sheet qx" data-kind="${qType(q)}" contenteditable="true">
  <div class="hdr"><img class="logo qbrand" src="${c.base}img/logo.png" alt="" onerror="this.remove()">
    <div class="co"><span class="qbrand"><b>${QT.company}</b><br></span>${QT.addr1}<br>${QT.addr2}<br>${QT.tel}</div></div>
  <h1>${QT.title}</h1>${top}
  <table class="items"><colgroup><col class="c-n"><col class="c-d"><col class="c-q"><col class="c-i"></colgroup>
    <thead><tr><th>${QT.no}</th><th>${QT.desc}</th><th>${QT.qty}</th><th>${eac?X.remark:QT.img}</th></tr></thead><tbody>${body}</tbody></table>
  <table class="money"><colgroup><col class="c-l"><col class="c-v"></colgroup>
    <tr><td class="qxnote">${left[0]}</td><td class="hd">${left[1]}</td></tr>
    <tr><td class="qxnote">${left[2]}</td><td class="v" id="p-cell">${amt(qnum(c.price))}</td></tr>
    <tr id="r-vat"><td class="tot">${QT.vat10}</td><td class="v" id="o-vat"></td></tr>
    <tr id="r-grand"><td class="tot">${QT.grand}</td><td class="v paid" id="o-grand"></td></tr>
    <tr id="r-d1"><td class="dlab"><span class="box lbl" contenteditable="true">${QT.discount}</span></td><td class="v"><span class="box num" id="f-d1" contenteditable="true"></span></td></tr>
    <tr id="r-d2"><td class="dlab"><span class="box lbl" contenteditable="true"></span></td><td class="v"><span class="box num" id="f-d2" contenteditable="true"></span></td></tr>
    <tr id="r-net"><td class="tot">${QT.netTotal}</td><td class="v paid" id="o-net"></td></tr></table>
  ${VATBOX}
  <div class="sign">
    <div>${eac?`<div>${QT.approved}</div><div class="dots">${QT.dots}</div><div><b>${QT.approverName}</b></div><div>${QT.approverRole}</div>`
      :`<div>${X.prepared}</div><div class="dots">${QT.dots}</div><div><b>${X.name} ${esc(staffName(q.provided_by))}</b></div>`}
      <div class="qbrand"><b>${QT.company}</b></div></div>
    <div style="text-align:center"><div><b>${X.agreed}</b></div><div class="dots">${QT.dots}</div><div>${X.sign}</div><div style="margin-top:4mm">${QT.dots}</div><div>${X.signDate}</div></div>
  </div>
</div>`;
}
const VATBOX=`<div class="vatbox" contenteditable="false">
    <label><input type="checkbox" id="vat-on" checked> Include VAT (10%)</label>
    <label id="disc-box"><input type="checkbox" id="disc-on"> Add a discount line</label>
    <label id="disc2-box"><input type="checkbox" id="disc2-on"> One more line</label>
  </div>`;

function quoteHtml(q,l,c){
  /* onerror empties the cell, so a photo that has not been added yet leaves a
     blank box on the sheet instead of a broken-image icon */
  /* their column order: number, description, quantity, picture */
  /* A portrait photo at the same height as a square one reads as half the
     size - the Deye inverter stands 609x937 beside an 11mm square panel. TALL
     lets those use more height so the three products look alike on the sheet. */
  /* a photo admin uploaded is a full address already; the img/ ones need the app's */
  const cell=(base,img)=>img?`<img class="${isTallPhoto(img)?'tall':''}" src="${esc((/^https?:/.test(img)?'':(base||''))+img)}" alt="" onerror="this.remove()">`:'';
  const row=(no,desc,qty,img)=>`<tr><td class="n">${no||''}</td><td>${desc}</td>`
    +`<td class="q">${qty||''}</td><td class="im">${cell(c.base,img)}</td></tr>`;
  /* one product inside the components row: description, quantity with its
     warranty under it, photo. No rules - the outer row draws the only ones. */
  /* a component is an ordinary row of the items table, not a row of a table
     nested inside it. Two tables can never resolve their columns to the same
     subpixel, and the step where one met the other was visible on paper. */
  const grpRow=(desc,qty,wty,img,base)=>`<tr class="comp"><td>${desc}</td>`
    +`<td class="q">${qty||''}${wty||''}</td><td class="im">${cell(base,img)}</td></tr>`;
  /* the part number, worked out from what the salesperson already keyed in */
  const mPanel=panelModel(q.panel_brand,q.panel_watt);
  const mInv=inverterModel(q.inverter_brand,q.inverter_kw,q.ampere_phase);
  const mBatt=batteryModel(q.battery_brand,q.battery_kwh_each||q.battery_kwh);
  const onGrid=isOnGrid(q.system_type);
  const recalc=`<scr`+`ipt>
    function recalc(){
      /* a row can be absent from the sheet entirely - EDC compensation is not
         printed below 10 kWac - so a missing box reads as nothing, not a crash */
      const g=id=>{const e=document.getElementById(id);
        return e?(parseFloat((e.innerText||'').replace(/[^0-9.]/g,''))||0):0;};
      const put=(id,v)=>{const e=document.getElementById(id);if(e)e.innerText=v;};
      const f=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
      const price=${c.price||0};
      /* the band rate off EDC's card. It used to print beside the label as an
         editable box; the customer's sheet only needs the fee, so the rate is
         held here and the figure is still derived rather than typed. */
      const edcRate=${Number(c.edcRate)||0};
      const vat=price*0.10;
      document.getElementById('o-vat').innerHTML='<span class="amt"><span class="cur">$</span><span>'+f(vat)+'</span></span>';
      document.getElementById('o-grand').innerHTML='<span class="amt"><span class="cur">$</span><span>'+f(price+vat)+'</span></span>';
      /* off VAT the price is negotiated: whatever is typed on the two lines
         comes off, and the total is worked out rather than typed, so nobody
         does the sum by hand on a customer's sheet. The lines only count while
         they are on the sheet - a figure typed, then taken off by unticking,
         must not keep coming off the total. */
      /* only a line that is on the sheet comes off the total */
      const shown=id=>{const e=document.getElementById(id);
        return !!e&&getComputedStyle(e).display!=='none';};
      const net=price-(shown('r-d1')?g('f-d1'):0)-(shown('r-d2')?g('f-d2'):0);
      document.getElementById('o-net').innerHTML='<span class="amt"><span class="cur">$</span><span>'+f(net)+'</span></span>';
      /* the two service sheets have no savings block */
      if(!document.getElementById('o-year')){optSweep();return;}
      const val=g('f-annual')*g('f-tariff');
      /* EDC compensation is the band rate on everything produced in the year,
         so it follows the annual figure instead of being typed again */
      const exp=g('f-annual')*edcRate;
      put('o-export',f(exp));
      const year=val-exp, mon=year/12;
      document.getElementById('o-prod').innerText=f(val);
      document.getElementById('o-year').innerText=f(year);
      document.getElementById('o-mon').innerText=f(mon);
      /* Payback in YEARS (client, 25 Dec 2026; it read months from 11 Sep):
         the total over the monthly saving, over twelve. It follows the VAT
         tick, because a customer quoted without VAT never pays the grand
         total and should not be shown earning it back. */
      const total=document.getElementById('vat-on').checked?price+vat:net;
      document.getElementById('o-pay').innerText=mon>0?f(total/mon/12):'';
    }
    /* a line whose boxes are all empty does not print, and a group whose lines
       are all empty goes with them */
    function optSweep(){
      document.querySelectorAll('.optline').forEach(function(e){
        const b=[].slice.call(e.querySelectorAll('.opt'));
        e.classList.toggle('optempty',!b.some(function(x){return x.innerText.trim();}));});
      document.querySelectorAll('.optgroup').forEach(function(e){
        e.classList.toggle('optempty',!e.querySelector('.optline:not(.optempty)'));});
    }
    /* some customers are quoted with VAT and some without, so the two lines
       come off the sheet rather than being crossed out by hand */
    /* a sheet saved before 10 Dec 2026 has no .qbrand marks: find its logo,
       the company name heading each page and the one in the signature box */
    function qbrandMark(){
      document.querySelectorAll('img.logo').forEach(function(e){e.classList.add('qbrand');});
      document.querySelectorAll('.co').forEach(function(co){
        const b=co.querySelector('b');if(!b||b.closest('.qbrand'))return;
        const sp=document.createElement('span');sp.className='qbrand';b.parentNode.insertBefore(sp,b);sp.appendChild(b);
        if(sp.nextSibling&&sp.nextSibling.nodeName==='BR')sp.appendChild(sp.nextSibling);});
      document.querySelectorAll('.sheet div > b').forEach(function(b){
        const dv=b.parentNode;if(dv.classList.contains('qbrand')||dv.children.length!==1)return;
        if(/SOLARWORKS SOLUTIONS/i.test(b.textContent)&&!dv.closest('.co'))dv.classList.add('qbrand');});
    }
    function vatToggle(){
      qbrandMark();
      const on=document.getElementById('vat-on').checked;
      document.getElementById('r-vat').style.display=on?'':'none';
      document.getElementById('r-grand').style.display=on?'':'none';
      /* the negotiated total is the other half of the same switch: with VAT
         the customer pays the grand total, without it they pay a negotiated
         price, and only one of those can be on the sheet at a time */
      document.getElementById('r-net').style.display=on?'none':'';
      /* a discount is the exception, not the rule, so the two lines are off
         the sheet until someone asks for them - and the tick that asks for
         them is meaningless while VAT is on */
      document.getElementById('disc-box').style.display=on?'none':'';
      /* without VAT the whole company header goes - logo, name, address and
         phone - on every page, and the name in the signature box with it
         (client, 25 Dec 2026) */
      document.querySelectorAll('.hdr,.qbrand').forEach(e=>{e.style.display=on?'':'none';});
      discToggle();
    }
    /* one line per tick. A second is offered only once the first is on the
       sheet, because most quotations need neither and an unused line prints as
       an empty box on a customer's sheet. */
    function discToggle(){
      const one=document.getElementById('disc-on').checked
                &&!document.getElementById('vat-on').checked;
      const two=one&&document.getElementById('disc2-on').checked;
      /* With VAT off and nothing coming off the price, the subtotal and the
         payable total are the same figure printed twice. Only the yellow one
         stays. A discount line brings the subtotal back, because then the two
         differ and the sheet has to show the arithmetic. */
      const bare=one?false:!document.getElementById('vat-on').checked;
      const sub=document.getElementById('r-sub'),pc=document.getElementById('p-cell');
      if(sub){sub.style.display=bare?'none':'';
        document.getElementById('r-net').classList.toggle('topless',bare);}
      /* on the two service sheets the price sits beside the payment terms and
         stays; it takes the yellow when it is itself the total */
      if(pc){pc.classList.toggle('paid',bare);if(bare)document.getElementById('r-net').style.display='none';
        else if(one)document.getElementById('r-net').style.display='';}
      document.getElementById('r-d1').style.display=one?'':'none';
      document.getElementById('r-d2').style.display=two?'':'none';
      document.getElementById('disc2-box').style.display=one?'':'none';
      recalc();
    }
    /* ---- Downloads ----
       Print writes a PDF through Chrome's own dialog, which nobody finds and
       which is not a file until they go looking for one. These two buttons
       hand over a file.

       The PDF is a photograph of the sheet, not typeset text. A PDF library
       given Khmer puts the vowels in the wrong place - that is why this
       document is printed by the browser in the first place - but a picture of
       the page cannot be wrong, because it is what is on the screen. The cost
       is that its text cannot be selected or searched.

       Both hide the toolbar and the ticks first, and put the sheet into the
       state it prints in, so the file matches the paper rather than the
       editing view. */
    function dlName(ext){
      const n=(document.querySelector('.meta td.val')||{}).innerText||'quotation';
      const keep=new RegExp('[^A-Za-z0-9\u1780-\u17FF ]+','g');
      return 'Quotation-'+String(n).trim().replace(keep,'').split(' ').filter(Boolean).join('-')
             +'-'+new Date().toISOString().slice(0,10)+'.'+ext;
    }
    function asPrinted(on){
      document.querySelectorAll('.bar,.vatbox').forEach(function(e){e.style.visibility=on?'hidden':'';e.style.display=on?'none':'';});
      const id='dl-print-css';
      let st=document.getElementById(id);
      if(on&&!st){
        st=document.createElement('style');st.id=id;
        st.textContent='.fill{background:none!important;border-bottom:none!important}'
          +'.box{background:none!important;border:none!important}.optempty{display:none!important}.opt{min-width:0!important;padding:0!important}';
        document.head.appendChild(st);
      } else if(!on&&st) st.remove();
    }
    function load(src){
      return new Promise(function(ok,bad){
        const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;
        document.head.appendChild(s);
      });
    }
    async function dlPdf(btn){
      const was=btn.textContent;
      btn.textContent='Working…';btn.disabled=true;
      try{
        if(!window.html2canvas) await load('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
        if(!window.jspdf) await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        asPrinted(true);
        const sheets=document.querySelectorAll('.sheet');
        const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
        for(let i=0;i<sheets.length;i++){
          /* scale 3 is about 200dpi on A4 - sharp on paper without a file
             nobody can email */
          const canvas=await window.html2canvas(sheets[i],{scale:3,backgroundColor:'#ffffff',useCORS:true,logging:false});
          const img=canvas.toDataURL('image/jpeg',0.92);
          /* the sheet is 210mm wide and never a full 297 tall, so the height
             follows the picture rather than being stretched to the page */
          const h=Math.min(297,canvas.height*210/canvas.width);
          if(i)pdf.addPage();
          pdf.addImage(img,'JPEG',0,0,210,h);
        }
        pdf.save(dlName('pdf'));
      }catch(e){
        alert('Could not build the PDF. Use Print instead. '+e.message);
      }finally{
        asPrinted(false);btn.textContent=was;btn.disabled=false;
      }
    }
    /* Word opens HTML and keeps the Khmer as text somebody can edit, which the
       PDF cannot. Flex is beyond it, so the block at the foot of page one is
       re-emitted as a two-column table; everything else is already tables. */
    function dlWord(){
      asPrinted(true);
      const doc=document.createElement('div');
      doc.innerHTML=document.body.innerHTML;
      doc.querySelectorAll('.bar,.vatbox').forEach(function(e){e.remove();});
      doc.querySelectorAll('.hdr,.qbrand').forEach(function(e){if(e.style.display==='none')e.remove();});
      doc.querySelectorAll('.optempty').forEach(function(e){e.remove();});
      doc.querySelectorAll('.lower').forEach(function(low){
        const l=low.querySelector('.lower-l'), fn=low.querySelector('.fn');
        if(!l||!fn)return;
        const t=document.createElement('table');
        t.setAttribute('width','100%');
        const tr=document.createElement('tr');
        const td1=document.createElement('td');td1.setAttribute('valign','top');td1.appendChild(l);
        const td2=document.createElement('td');td2.setAttribute('valign','top');td2.appendChild(fn);
        tr.appendChild(td1);tr.appendChild(td2);t.appendChild(tr);
        low.parentNode.replaceChild(t,low);
      });
      /* each sheet is its own page in Word */
      const sheets=doc.querySelectorAll('.sheet');
      sheets.forEach(function(s,i){ if(i)s.style.pageBreakBefore='always'; });
      const css=document.querySelector('style').textContent;
      const html='<html xmlns:o="urn:schemas-microsoft-com:office:office" '
        +'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">'
        +'<head><meta charset="utf-8"><title>'+document.title+'</title>'
        +'<style>@page{size:A4;margin:12mm 10mm}'+css+'</style></head><body>'
        +doc.innerHTML+'</body></html>';
      asPrinted(false);
      const blob=new Blob(['﻿'+html],{type:'application/msword'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);a.download=dlName('doc');
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
    }
    document.addEventListener('input',recalc);
    document.getElementById('vat-on').addEventListener('change',vatToggle);
    document.getElementById('disc-on').addEventListener('change',discToggle);
    document.getElementById('disc2-on').addEventListener('change',discToggle);
    /* at once, not only when the photos have loaded: a saved sheet opens with
       the figures it was saved with until this runs */
    recalc();vatToggle();
    window.addEventListener('load',function(){recalc();vatToggle();});
  </scr`+`ipt>`;
  const kwpTxt=c.kwp?c.kwp.toFixed(2):'';
  return `<!doctype html><html lang="${QT.lang}"><head><meta charset="utf-8">
<title>${QT.title} ${esc(l.customer_name||'')}</title>
<style>
  /* Zero page margin, and the sheet carries its own instead. Chrome prints
     its URL, date and "1/2" into the page margin, so with no margin there is
     nowhere for them to go and they stop appearing - no ticking of "Headers
     and footers" in the print dialog, which nobody remembers to do. The
     printable area is unchanged: 210mm less 10mm each side is the same 190mm
     of content, and 297mm less 12mm top and bottom the same 273mm. */
  @page{size:A4;margin:0}
  /* 9.5px, not 10: Kevin traded type size for room between the rows on page
     one, 15 Sep 2026, after four rounds of trying to find the space anywhere
     else. Khmer at 9px on paper is a gamble and has not been taken.

     The saving goes into line-height rather than cell padding: what reads as
     cramped is the distance between the lines inside a cell, and padding only
     moves the first and last of them. Leading is expensive here - every 0.07
     of it costs the page 9mm - so 1.35 is what fits. */
  body{font-family:'Khmer OS Siemreap','Khmer OS','Noto Sans Khmer','Century Gothic',Arial,sans-serif;
       font-size:9.5px;color:#111;margin:0;line-height:1.35}
  .sheet{width:210mm;margin:0 auto;padding:12mm 10mm 12mm;box-sizing:border-box}
  .bar{display:flex;gap:12px;padding:8px 0;border-bottom:1px solid #ccc;margin-bottom:10px}
  .bar button{font:inherit;padding:6px 14px;cursor:pointer}
  .bar label{display:flex;align-items:center;gap:5px;font-size:12px;color:#333;cursor:pointer;white-space:nowrap}
  h1{font-size:17px;text-align:center;margin:1px 0}
  /* the wordmark is far wider than it is tall, so it is sized on height and
     capped on width; print-color-adjust keeps the orange from being dropped
     by a printer economising on ink */
  /* the logo sits at the left margin and the company block stays centred on
     the page, so taking the logo out does not shift the address */
  /* their sheet rules off under the header block */
  .hdr{position:relative;min-height:11mm;margin-bottom:1.5mm;
       border-bottom:1px solid #333;padding-bottom:1mm}
  .logo{position:absolute;left:0;top:0;height:10mm;max-width:52mm;object-fit:contain;
        print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .co{text-align:center;font-size:9px;line-height:1.25;color:#333}
  .co b{font-size:11px}
  table{width:100%;border-collapse:collapse}
  /* labels run up to the colon and the values start on one line, the way
     theirs reads - so the label column is right-aligned, not left */
  .meta td{padding:.5px 4px;font-size:10px;vertical-align:top}
  .meta .lab{color:#111;white-space:nowrap;text-align:right;width:1%}
  .meta .val{font-weight:bold}
  /* 32px is the width of the editable kWp box above it, so a battery that has
     a figure lines its unit up with kWp's. Narrow: the box is right-aligned,
     so every pixel of it is a gap between the label and a short number. */
  /* left-aligned, so the figure starts on the same edge as ABC and On-Grid
     above it; the fixed width still lands kWp and kWh on the same edge too.
     The editable box loses its left padding or it sits 3px in from the rest. */
  .meta .num{display:inline-block;min-width:32px;text-align:left;font-weight:bold}
  .meta .num .fill{padding-left:0}
  .meta .unit{font-weight:normal}
  /* #333, not #999: at the resolution the PDF is photographed at, a grey
     rule antialiases unevenly - the verticals came out solid and the
     horizontals washed out, which is what Kevin could see on the downloaded
     file. Near-black rules land within nine levels of each other. */
  /* EVERY RULE IS DECLARED ONCE, AND HAS TO STAY THAT WAY. border-collapse
     resolves two 1px borders to one rule on screen, but html2canvas paints
     both, so a junction where two cells declare a border photographed at 6
     device pixels against 3 where only one did - half weight and double weight
     on the same sheet, which is what the client could see. So a cell draws its
     top and its left, the table draws its own right and bottom, and no edge is
     ever declared from both sides. Adding a plain border to a cell here brings
     the heavy rules straight back. */
  .items{margin-top:2px;border:0;border-right:1px solid #333;border-bottom:1px solid #333}
  .items th,.items td{border:0;border-top:1px solid #333;border-left:1px solid #333}
  .items th{background:#eee;padding:3px;font-size:10px}
  .items td{padding:2.5px 5px;vertical-align:top}
  .items td.n{text-align:center}
  /* their column order: number, description, quantity, picture - and the
     picture column is wide enough for the photo to be read as a photo */
  .items col.c-n{width:7%} .items col.c-d{width:51%}
  .items col.c-q{width:19%} .items col.c-i{width:23%}
  .items td.im{text-align:center;vertical-align:middle}
  /* 12mm, not 16: page one has ~9mm of slack and every 0.05 of leading on it
     costs about 5mm, so the room for the text was bought from the photos */
  .items td.im img{max-width:92%;max-height:10mm;display:inline-block}
  /* 14mm against the square photos' 11: a 609x937 inverter needs the extra
     height to read as the same size as an 11mm square panel beside it */
  .items td.im img.tall{max-height:14mm}
  /* centred in the cell, like the photo beside it - a quantity pinned to the
     top of a five-line block reads as though it belongs to the first line */
  .items td.q{text-align:center;vertical-align:middle}
  /* the quantity, then the warranty under it, both in the quantity column -
     theirs carries the warranty here rather than inline in the description */
  .wty{display:block;margin-top:1px;font-size:9px;white-space:nowrap}
  .items .kvt td{border:none;padding:1.5px 4px 1.5px 0}
  /* The four components used to be one row holding a table of their own, on
     hand-rounded percentages of the cell. Two tables resolve their columns
     independently, so the verticals stepped 0.3px and 0.7px sideways where one
     met the other - straight on screen, a visible kink at 288dpi, and the
     client saw it. They are ordinary rows now, on the table's own columns, so
     there is one grid and nothing to line up. The ល.រ cell spans them.
     Every horizontal inside the block goes, the ល.រ cell included: the rows
     above and below already draw the block's own top and bottom. Giving the
     ល.រ cell them as well put two declarations on those two rules in that one
     column and one in the other three, and a doubled junction photographs
     heavier - 5 pixels against 3 at 288dpi, which is the step the client could
     see where the two met. */
  /* the first of them keeps its top border - that is the block's own top edge,
     and with cells drawing no bottom border there is nothing else to draw it */
  .items tr.comp+tr.comp td{border-top:none}
  /* no rule between one product and the next. They were separated on
     11 Sep 2026 and run together again on 15 Sep - which is how the client's
     own sheet has always had them. The column rules still run the full height
     of the row; only the horizontals go. */
  .sec{font-weight:bold}
  .sec2{font-weight:bold;font-size:11px}
  .it{font-style:italic}
  .ind{padding-left:14px}
  .ind2{padding-left:26px}
  /* the model and its value on one line with the colons in a column, the way
     theirs lines them up down the block */
  .kv{display:inline-block;min-width:120px}
  .kv2{display:inline-block;min-width:150px}
  .fill{display:inline-block;border-bottom:1px dotted #666;min-height:12px;padding:0 3px;
        background:#fffbe8;outline:none}
  /* the VAT tick lives beside the totals it changes, not up in the toolbar.
     Unticked, the VAT and grand total lines come off and the sale engineer is
     left with the price to edit - a discount or a promotion goes in by hand.
     It is a control, not part of the sheet, so it never prints. */
  .vatbox{width:auto;margin:2px 0 0 auto;text-align:right;font-size:10px;color:#555;
          display:flex;gap:14px;justify-content:flex-end}
  .vatbox label{cursor:pointer;white-space:nowrap}
  /* The items table already draws the rule they meet on, so this one draws no
     top edge at all - neither the table nor its first row. Overlapping the two
     by -1px was the old way, and in the photographed PDF it printed as a thick
     rule with a half-strength line hanging off it. */
  /* the same single-declaration model as the items table above - see the note
     there. The band closes itself at the right and the foot; every cell draws
     only its top and its left. */
  .money{margin-top:0;width:100%;border-collapse:collapse;
         border-right:1px solid #333;border-bottom:1px solid #333}
  /* open, but the sheet's own left edge carries on down through it - without
     that the table looks as though it has been cut away at the bottom left */
  /* Traced against their sheet, 15 Sep 2026: from the left edge there is
     nothing until the rule before the money column - no ល.រ rule carried down,
     no box around the label - and every totals row is ruled the full width.
     So the label simply shares one wide cell with the blank to its left, and
     that cell's own borders draw the sheet edge, the horizontals and the
     divider before the figure. */
  .money tr:first-child td{border-top:none}
  /* off VAT with no discount the subtotal row is off the sheet, so whichever
     row is left at the top has to give up its top edge in its place - the
     items table above already draws that rule */
  .money tr.topless td{border-top:none}
  .money td{border:0;border-top:1px solid #333;border-left:1px solid #333}
  /* the heading is its own row, ruled off like theirs - dropping the bottom
     border made it read as one tall merged cell with the terms below it */
  .money td.hd,.money td.lbl2{padding:3px 6px}
  .money td.tot{text-align:right;font-weight:bold}
  /* the discount sits at the right edge of its cell, in line with the
     តម្លៃសរុប above it, not adrift at the far left of the band */
  .money td.dlab{text-align:right}
  /* the same column grid as the items table above it: the terms span the
     first three columns and the price sits under the picture column, which is
     where their own sheet puts it */
  /* Their sheet leaves the area to the left of the totals open - no rules
     crossing it at all - and boxes only the label and the figure. So the band
     has three columns but the first draws no border: the blank reads as one
     continuous space, while the rows below it, the payment stages, are boxed
     the full width. The heading over the money column went on 15 Sep - with
     the price row gone it sat over nothing - and its width went to the labels,
     which had started wrapping Grand Total onto a second line. */
  .money col.c-l{width:77%} .money col.c-v{width:23%}
  /* 10px, not 11: at 11 the payment terms wrapped to a second line each and
     cost the page 5mm, which is what paid for the padding on every row above */
  .money td{padding:1.5px 6px;font-size:10px}
  /* the figure the customer actually pays, highlighted the way their own sheet
     highlights it - grand total with VAT, the negotiated total without. The
     colour has to survive a printer economising on ink, so it is forced. */
  /* the price column carries a heading above it. The payment terms are black:
     their sheet has them red, Kevin wants them black. */
  /* the payment stages, under the totals and under their own heading */
  /* the three stages read as one block: no rule between them, nor between
     them and their heading. The line under the totals and the one closing
     the band are the only horizontals left here. */
  .pay{color:#111;font-weight:bold}
  /* .money td beats a bare .pay on specificity, so these have to be written
     against the table to win */
  .money td.pay{padding:2px 6px;border-top:none}
  /* red, like the two headings at the foot of the page - it introduces the
     stages the way ចំណាំ introduces the notes */
  .money td.payhead{color:#c00000;
                    print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .money td.payhead{font-weight:bold;padding:3px 6px}
  .money td.hd{text-align:center;font-weight:bold;font-size:11px}
  .money td.paid{background:#ffe94d;font-size:13px;
                 print-color-adjust:exact;-webkit-print-color-adjust:exact}
  /* Their own sheet sets money out the way a ledger does: the sign held at the
     left of the column and the figure against the right edge, so a column of
     amounts lines up on its decimal point. */
  .money td.v{text-align:center;font-variant-numeric:tabular-nums;font-weight:bold;vertical-align:middle}
  .money .amt{display:flex;justify-content:space-between;gap:8px}
  .money .amt .cur{font-weight:bold}
  /* a typed figure that changes the total is boxed, and stays boxed in print -
     the dotted .fill underline is for blanks nobody adds up */
  .box{display:inline-block;border:1px solid #999;border-radius:2px;padding:0 4px;
       min-height:13px;background:#fffbe8;outline:none}
  /* no outline on the amount, on screen or on paper - the yellow is enough
     to say it can be typed into, and the dark rule read as part of the
     table's own grid */
  /* centred, like every other figure in this column - right-aligned inside a
     box that is itself centred put the number off to one side */
  .box.num{min-width:80px;text-align:center;font-variant-numeric:tabular-nums;
           border:none}
  /* the text sits at the right edge of its box, so it lands where តម្លៃសរុប
     and សរុប/Total sit rather than adrift 120px to their left */
  .box.lbl{min-width:100px;text-align:right;font-weight:normal}
  .sav td{padding:0 4px;font-size:10px}
  /* figure right-aligned and bold, its unit left-aligned beside it - theirs
     reads as a column of numbers with a column of units, not a sentence */
  .sav .v{text-align:right;font-variant-numeric:tabular-nums;min-width:80px;font-weight:bold}
  .sav .u{text-align:left;white-space:nowrap;padding-left:6px}
  /* the savings figures and the notes sit side by side at the foot of page
     one, the notes boxed on the right - the client's own sheet reads that way,
     and stacking them cost 25mm of a page that has none to spare.
     margin-top is 8px: it sat right under the total and read as cramped, and
     half of what it was given went back to the inverter photo. Measure page one with .vatbox hidden when judging whether it
     fits: the tick row is on screen only and is worth 5.6mm that the printer
     never sees. */
  /* the notes box and the savings table finish level: the box stretches to
     the taller of the two rather than stopping short of it */
  .lower{display:flex;gap:5mm;align-items:stretch;margin-top:8px}
  .lower-l{flex:0 0 auto}
  /* their own sheet's colours: the two headings in red, the body of both
     blocks in navy. Forced to print - a quotation that loses its colour on
     paper is not the document they recognise. */
  .lower-h{font-weight:bold;color:#c00000;
           print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .sav td{color:#111}
  .fn{flex:1;font-size:9px;color:#111;line-height:1.45;
      border:1px solid #333;border-radius:2px;padding:3px 6px;
      print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .fn b{color:#c00000}
  /* both signature blocks are bordered boxes on their sheet, and the sentence
     the customer is agreeing to sits inside the customer's own box */
  .sign{display:flex;gap:10mm;margin-top:8mm;font-size:10px;align-items:stretch}
  .sign > div{flex:1;border:1px solid #333;padding:4px 6px;min-height:42mm}
  .sign .dots{margin-top:18mm}
  /* two lines, as their sheet has it: the first ran to the width of the
     box and broke ថាមពល from ពន្លឺ, which made three */
  .agree{font-size:9px;line-height:1.5}
  /* the red italic note that stands under the terms table on their page two */
  /* the ចំណាំ label is the red part; the sentence it introduces is black */
  .rednote{color:#111;font-style:italic;font-weight:bold;margin-top:6px;font-size:10px}
  .warnlab{color:#c00000;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .p2{line-height:1.75;font-size:10px}
  .p2 .items td{padding:7px 8px}
  .p2 .items th{padding:6px}
  .p2 .items td>div{margin-top:4px}
  .p2 h1{margin:5px 0 8px}
  .p2 .rednote{margin-top:14px;line-height:1.75}
  .warn{font-weight:bold}
  .pg{text-align:right;font-size:8.5px;color:#555;margin-top:6px}
  /* an empty cell prints as nothing. It used to print a dotted rule, which
     read as a row of full stops on a customer's sheet rather than as a blank
     waiting to be filled in. */
  /* the EAC and Component sheets: one page each, so the type can breathe */
  .qx{font-size:10px;line-height:1.4}
  .qx .meta td{font-size:10px}
  .qx .items td{padding:3px 6px}.qx .items th{padding:4px}
  .qx .items td.im img{max-height:15mm}.qx .items td.im img.tall{max-height:18mm}
  .qx .wty{font-size:9.5px}
  .qx .sign{margin-top:5mm}.qx .sign>div{min-height:0}.qx .sign .dots{margin-top:14mm}
  .qx .kv{min-width:110px}
  .qx .money td{padding:3px 7px;font-size:10px}
  .qx .money td.hd{vertical-align:middle;font-size:12px}
  .qx .money td.paid{font-size:13px}
  .optempty{opacity:.45}
  @media print{
    .optempty{display:none!important}
    .opt{min-width:0!important;padding:0}
    .bar,.vatbox{display:none}.fill{background:none;border-bottom:none}
    /* both discount boxes print as plain text. They are yellow and outlined on
       screen because they are there to be typed into; on paper the line reads
       as a label beside a figure, like តម្លៃសរុប above it, and an unused one
       leaves no empty rectangle on a customer's sheet. */
    .box{background:none;border:none}
    .sheet{page-break-after:always}.sheet:last-child{page-break-after:auto}}
</style></head><body>
<div class="bar">
  <button onclick="window.print()">Print</button>
  <button onclick="dlPdf(this)">Download PDF</button>
  <button onclick="dlWord()">Download Word</button>
  <button id="qd-new" onclick="opener&&opener.qdocSave&&opener.qdocSave(window,false)">Save as new quotation</button>
  <button id="qd-upd" style="display:none" onclick="opener&&opener.qdocSave&&opener.qdocSave(window,true)">Save changes</button>
  <b id="qd-label" style="font-size:12px;align-self:center"></b>
  <span style="font-size:11px;color:#555;align-self:center">Every line can be edited. Yellow marks what changes on each quotation.</span>
</div>

${qType(q)!=='general'?quoteExtraSheet(q,l,c,cell):`<div class="sheet" contenteditable="true">
  <div class="hdr">
    <img class="logo qbrand" src="${c.base}img/logo.png" alt="" onerror="this.remove()">
    <div class="co"><span class="qbrand"><b>${QT.company}</b><br></span>${QT.addr1}<br>${QT.addr2}<br>${QT.tel}</div>
  </div>
  <h1>${QT.title}</h1>

  <!-- Their meta block: the labels run right up to the colon in a column of
       their own, the values start on one line, and only the date and the
       validity sit on the right. The project and its two references are not
       here on their sheet - they are the first row inside the items table. -->
  <table class="meta">
    <colgroup><col style="width:15%"><col style="width:45%"><col style="width:15%"><col style="width:25%"></colgroup>
    <tr><td class="lab">${QT.cust}</td><td class="val">${esc(l.customer_name||'')}</td>
        <td></td><td></td></tr>
    <tr><td class="lab">${QT.addr}</td><td>${esc(c.addr)}</td>
        <td></td><td></td></tr>
    <tr><td class="lab">${QT.phone}</td><td>${esc(l.phone||'')}</td>
        <td class="lab">${QT.date}</td><td class="val">${fmtDate(q.released_date||q.created_at)}</td></tr>
    <tr><td class="lab">${QT.systype}</td><td>${esc(q.system_type||'')}</td>
        <td class="lab">${QT.valid}</td><td>${qb(40,QT.validDays)}</td></tr>
    <tr><td class="lab">${QT.size}</td><td><span class="num">${qb(26,kwpTxt)}</span> <span class="unit">kWp</span></td>
        <td></td><td></td></tr>
    <!-- the number holds a width so kWp and kWh line up, but an empty battery
         reserved it for nothing and left kWh stranded away from its label.
         An On-Grid system has no battery at all, so the row itself goes, the
         same way its block goes from the items table. -->
    ${onGrid?'':`<tr><td class="lab">${QT.battsize}</td><td>${q.battery_kwh?`<span class="num">${esc(q.battery_kwh)}</span> `:''}<span class="unit">kWh</span></td>
        <td></td><td></td></tr>`}
  </table>

  <table class="items">
    <colgroup><col class="c-n"><col class="c-d"><col class="c-q"><col class="c-i"></colgroup>
    <thead><tr><th>${QT.no}</th><th>${QT.desc}</th><th>${QT.qty}</th><th>${QT.img}</th></tr></thead>
    <tbody>
      <!-- the project, its two references and what is being supplied open the
           table on their sheet, colons lined up in a column of their own -->
      ${row('','<table class="kvt" style="width:auto"><tr><td>'+QT.project+'</td><td class="val">'+qb(150,QT.projectVal(phaseNum(q.ampere_phase)))+'</td></tr>'
             +'<tr><td>'+QT.projectref+'</td><td class="val">'+qb(90,l.ref_id?': '+l.ref_id:QT.na)+'</td></tr>'
             +'<tr><td>'+QT.teamref+'</td><td class="val">'+qb(90,QT.na)+'</td></tr></table>'
             +QT.supply+'<br><span class="sec">'+QT.mgmtFor(q.system_type,kwpTxt)+'</span>','')}
      ${row(QT.n1,'<span class="sec">'+QT.s1+'</span>'
             +'<div class="ind">'+QT.letters[0]+'. '+QT.s1a+'</div>'
             +'<div class="ind it"><b>'+QT.s1b+'</b></div>'
             +'<div class="ind2">'+QT.s1c+'</div><div class="ind2">'+QT.s1d+'</div>'
             +'<div class="ind2">'+QT.s1e+'</div><div class="ind2">'+QT.s1f+'</div>','')}
      <!-- The four main components read as one block on their sheet, with no
           rule drawn between the panel, the inverter, the battery and the
           mounting. They are rows of this table, sharing its columns, and the
           ល.រ cell spans them. -->
      <tr class="comp"><td class="n" rowspan="${onGrid?4:5}">${QT.n2}</td>
          <td class="sec2">${QT.s2}</td><td class="q"></td><td class="im"></td></tr>
          ${grpRow(khLabel(0,QT.s2a)
             +'<div class="ind">* <span class="kv">'+QT.model+'</span>: <span class="it">'+esc(modelLine(mPanel,q.panel_brand,'panel',q.panel_watt))+'</span></div>'
             +'<div class="ind">* <span class="kv">'+QT.panelsize+'</span>: '+(q.panel_watt||'')+'Wp</div>',
             (q.panel_pcs||'')+' '+QT.unitPanel,
             '<span class="wty">'+QT.warranty+': '+qb(16)+' '+QT.yr+'</span>'
             +'<span class="wty">'+QT.perfWarranty+': '+qb(16)+' '+QT.yr+'</span>',
             imgFor(mPanel,'Panel',q.panel_brand,q.panel_watt),c.base)}
          ${grpRow(khLabel(1,QT.s2b)
             +'<div class="ind">* <span class="kv">'+QT.model+'</span>: <span class="it">'+esc(modelLine(mInv,q.inverter_brand,'inverter',q.inverter_kw))+'</span></div>'
             +'<div class="ind">* <span class="kv">'+QT.invsize+'</span>: '+(c.kwac?c.kwac.toFixed(2):'')+' kWac</div>',
             (q.inverter_pcs||'')+' '+QT.unitPiece,
             '<span class="wty">'+QT.warranty+': '+qb(16)+' '+QT.yr+'</span>',
             imgFor(mInv,'Inverter',q.inverter_brand,q.inverter_kw),c.base)}
          ${onGrid?'':grpRow(khLabel(2,QT.s2c)
             +'<div class="ind">* <span class="kv">'+QT.model+'</span>: <span class="it">'+esc(modelLine(mBatt,q.battery_brand,'battery',q.battery_kwh_each||q.battery_kwh))+'</span></div>'
             +'<div class="ind">* <span class="kv">'+QT.battcap+'</span>: '+esc(q.battery_kwh_each||q.battery_kwh||'')+' kWh</div>',
             (q.battery_pcs||'')+' '+QT.unitPiece,
             '<span class="wty">'+QT.warranty+': '+qb(16)+' '+QT.yr+'</span>',
             imgFor(mBatt,'Battery',q.battery_brand,q.battery_kwh_each||q.battery_kwh),c.base)}
          ${grpRow(khLabel(onGrid?2:3,QT.s2d)
             +QT.mountLines(q.roof_type||l.roof_type).map(t=>'<div class="ind it">* '+t+'</div>').join(''),
             qb(50,'1 '+QT.unitSet),'',
             /* rails, clamps, tile feet, L-brackets and bolts - one picture for
                the whole mounting set, the way electrical.jpg carries the
                electrical bundle. No part number: it is a set, not a product. */
             sharedPhoto('mounting','img/mounting.png'),c.base)}
      ${row(QT.n3,'<span class="sec">'+QT.s3+'</span>'
             +QT.elec.map(t=>'<div class="ind">* '+t+'</div>').join(''),
             qb(50,'1 '+QT.unitSet)+'<span class="wty">'+(QT.elecWty||QT.warranty+': '+qb(16)+' '+QT.yr)+'</span>',
             /* cables, breakers and the AC/DC boxes - one picture for the
                whole electrical set, the way their own sheet carries it. No
                part number is derived for it: it is a bundle, not a product.
                A missing file drops its own cell. */
             sharedPhoto('electrical','img/electrical.jpg'))}
    </tbody>
  </table>

  <!-- Their own sheet runs the totals first and the payment stages under them,
       below a heading of their own (15 Sep 2026). It used to carry the three
       terms beside the price, which showed the price twice. -->
  <table class="money">
    <colgroup><col class="c-l"><col class="c-v"></colgroup>
    <tr id="r-sub"><td class="tot">${QT.total}</td><td class="v"><span class="amt"><span class="cur">$</span><span>${qnum(c.price)}</span></span></td></tr>
    <tr id="r-vat"><td class="tot">${QT.vat10}</td><td class="v" id="o-vat"></td></tr>
    <tr id="r-grand"><td class="tot">${QT.grand}</td><td class="v paid" id="o-grand"></td></tr>
    <!-- Off VAT, the price is negotiated instead: two lines to name a
         discount and take it off. Both the label and the amount are typed,
         because "etc." is the point - it is not always a discount. They are
         boxed rather than underlined, since a figure that changes what the
         customer pays should not look like the dotted blanks around it. -->
    <tr id="r-d1"><td class="dlab"><span class="box lbl" contenteditable="true">${QT.discount}</span></td>
        <td class="v"><span class="box num" id="f-d1" contenteditable="true"></span></td></tr>
    <tr id="r-d2"><td class="dlab"><span class="box lbl" contenteditable="true"></span></td>
        <td class="v"><span class="box num" id="f-d2" contenteditable="true"></span></td></tr>
    <tr id="r-net"><td class="tot">${QT.netTotal}</td><td class="v paid" id="o-net"></td></tr>
    <tr><td class="payhead" colspan="2">${QT.payHead}</td></tr>
    <tr><td class="pay" colspan="2">${QT.pay1}</td></tr>
    <tr><td class="pay" colspan="2">${QT.pay2}</td></tr>
    <tr><td class="pay" colspan="2">${QT.pay3}</td></tr>
  </table>
  ${VATBOX}

  <div class="lower">
   <div class="lower-l">
    <div class="lower-h">${QT.eff}</div>
    <table class="sav" style="width:auto">
    <tr><td>${QT.bill}</td><td class="v">${qb(60,l.monthly_bill_usd||'')}</td><td class="u">${QT.perMonth}</td></tr>
    <tr><td>${QT.tariff}</td><td class="v"><span class="fill" id="f-tariff" contenteditable="true">0.183</span></td><td class="u">${QT.perKwh}</td></tr>
    <tr><td>${QT.yearly}</td><td class="v"><span class="fill" id="f-annual" contenteditable="true">${c.annual||''}</span></td><td class="u">${QT.perYear}</td></tr>
    <tr><td>${QT.produced}</td><td class="v" id="o-prod"></td><td class="u">${QT.usdYear}</td></tr>
    ${(Number(c.kwac)||0)>10?`<tr><td>${QT.exported}</td>
        <td class="v" id="o-export"></td><td class="u">${QT.usdYear}</td></tr>`:''}
    <tr><td>${QT.saved}</td><td class="v" id="o-year"></td><td class="u">${QT.usdYear}</td></tr>
    <tr><td>${QT.savedMonth}</td><td class="v" id="o-mon"></td><td class="u">${QT.usdMonth}</td></tr>
    <!-- years since 25 Dec 2026 -->
    <tr><td>${QT.payback}</td><td class="v" id="o-pay"></td><td class="u">${QT.years}</td></tr>
    </table>
   </div>
   <div class="fn"><b>${QT.note}</b><br>${QT.f1}<br>${QT.f2}<br>${QT.f3}<br>${QT.f4}</div>
  </div>
  <div class="pg">${QT.page} 1/2</div>
</div>

<div class="sheet p2" contenteditable="true">
  <div class="hdr">
    <img class="logo qbrand" src="${c.base}img/logo.png" alt="" onerror="this.remove()">
    <div class="co"><span class="qbrand"><b>${QT.company}</b><br></span>${QT.addr1}<br>${QT.addr2}<br>${QT.tel}</div>
  </div>
  <h1 style="font-size:14px">${QT.terms}</h1>
  <!-- page two: number and description; the warranty column and the parts
       replacement lines came off (client, 18 Dec 2026) -->
  <table class="items">
    <colgroup><col style="width:14%"><col style="width:86%"></colgroup>
    <thead><tr><th>${QT.no}</th><th>${QT.desc}</th></tr></thead>
    <tbody>
      <tr><td class="n">${QT.n1}</td><td><span class="sec">${QT.t1}</span>
        <div class="ind">* ${QT.t1a}</div>
        <div class="ind2 it">${QT.t1b}</div><div class="ind2 it">${QT.t1c}</div><div class="ind2 it">${QT.t1d}</div></td></tr>
      <tr><td class="n">${QT.n2}</td><td><span class="sec">${QT.t2}</span>
        <div class="ind it">${QT.t2a}</div><div class="ind it">${QT.t2b}</div>
        <div class="ind it warn"><span class="lower-h">${QT.t2c.slice(0,QT.t2c.indexOf(':')+1)}</span>${QT.t2c.slice(QT.t2c.indexOf(':')+1)}</div></td></tr>
    </tbody>
  </table>

  <!-- the red note stands under the table, and the sentence the customer is
       agreeing to sits inside the customer's own signature box -->
  <div class="rednote"><span class="warnlab">${QT.t2d.slice(0,QT.t2d.indexOf(":")+1)}</span>${QT.t2d.slice(QT.t2d.indexOf(":")+1)}</div>
  <div class="sign">
    <div>
      <div>${QT.approved}</div>
      <div class="dots">${QT.dots}</div>
      <div><b>${QT.approverName}</b></div>
      <div>${QT.approverRole}</div>
      <div class="qbrand"><b>${QT.company}</b></div>
    </div>
    <div>
      <div class="agree">${QT.agree1} ${QT.agree2}<br>${QT.agree3}</div>
      <div class="dots">${QT.dots2}</div>
      <div>${QT.custSign}</div>
      <div>${QT.signName} ${qb(120)}</div>
      <div>${QT.signDate} ${qb(120)}</div>
    </div>
  </div>
  <div class="pg">${QT.page} 2/2</div>
</div>`}
${recalc}
</body></html>`;
}
