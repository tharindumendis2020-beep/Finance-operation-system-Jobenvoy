try{const t=localStorage.getItem('jefin-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const r2=n=>Math.round((Number(n)||0)*100)/100;
const money=n=>'LKR '+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const uid=()=>Math.random().toString(36).slice(2,9);
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const today=ymd(new Date());
const KEY='jefin-ops-v1';

async function dl(name,data){
 try{
  const blob=data instanceof Blob?data:new Blob([data],{type:'application/octet-stream'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  return true;
 }catch(e){
  toast('Could not save the file.');
  return false;
 }
}

const addDays=(d,n)=>{const x=new Date(String(d).slice(0,10)+'T12:00:00');x.setDate(x.getDate()+n);return ymd(x)};
const sum=a=>a.reduce((x,y)=>x+Number(y.amt||0),0);

const DEF_ACCTS=[
  'CASH IN HAND',
  'CASH IN HAND Buraeu and Visa',
  'CASH IN HAND C',
  'Sampath Bank-XXXX1(USD)-Globle',
  'Sampath Bank-XXXX2-Globle',
  'Sampath Bank-XXXX3-Globle',
  'Commercial Bank C/A - LKR - XXXX4 - Local',
  'Commercial Bank C/A - LKR - XXXX5',
  'Commercial Bank C/A - LKR - MM- XXXX6 Local',
  'Sampath Bank - Card(Bureau) - LKR- XXXX7'
];

const seed=()=>({
  month:today.slice(0,7),
  accts:[...DEF_ACCTS],
  bills:[
    {id:uid(),supplier:'Lanka Cloud Hosting',inv:'LCH-4412',due:addDays(today,-6),amt:184500,status:'Pending',dedType:'None',dedAmt:0},
    {id:uid(),supplier:'Colombo Office Rentals',inv:'COR-1209',due:addDays(today,3),amt:420000,status:'Approved',dedType:'WHT',dedAmt:21000},
    {id:uid(),supplier:'Dialog Axiata',inv:'DA-88231',due:addDays(today,9),amt:62350.75,status:'Pending',dedType:'None',dedAmt:0},
    {id:uid(),supplier:'Ceylon Electricity Board',inv:'CEB-5530',due:addDays(today,12),amt:48910,status:'Pending',dedType:'None',dedAmt:0},
    {id:uid(),supplier:'LinkedIn Recruiter',inv:'LI-77120',due:addDays(today,-20),amt:315000,status:'Paid',dedType:'None',dedAmt:0}
  ],
  pays:[{id:uid(),date:addDays(today,-18),payee:'LinkedIn Recruiter',ref:'LI-77120',method:'Bank transfer',from:DEF_ACCTS[4],amt:315000}],
  pr:[
    {id:uid(),month:today.slice(0,7),name:'Employee A',kind:'Salary',amt:185000,from:DEF_ACCTS[4]},
    {id:uid(),month:today.slice(0,7),name:'Employee B',kind:'Salary',amt:142500,from:DEF_ACCTS[4]},
    {id:uid(),month:today.slice(0,7),name:'EPF and ETF',kind:'Other',amt:63400,from:DEF_ACCTS[4]}
  ],
  tasks:{}
});

let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.bills))S=seed();
S.accts=Array.isArray(S.accts)&&S.accts.length?S.accts:[...DEF_ACCTS];
let ACCTS=S.accts;
S.pays=Array.isArray(S.pays)?S.pays:[];
S.pr=Array.isArray(S.pr)?S.pr:[];
S.tasks=S.tasks||{};
S.banks=S.banks||{};
S.hist=S.hist||[];
S.freq=S.freq||{};
S.sc=S.sc||{};
S.rec=S.rec||{};
S.budget=S.budget||{};
S.fx=S.fx||{USD:0,date:''};
S.irdPaid=S.irdPaid||{};

function nk(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,' ')}
function bankOf(n){const k=nk(n),B=S.banks||{};if(B[k])return B[k];if(k.length>=4){const m=Object.keys(B).find(x=>x.length>=4&&(x.includes(k)||k.includes(x)));if(m)return B[m]}return {}}
function bd(o){const b=bankOf(o.supplier||o.payee);return{bank:o.bank||b.bank||'',branch:o.branch||b.branch||'',acc:o.acc||b.acc||''}}
function learn(o){const n=o.supplier||o.payee||o.party;if(n&&o.cat){S.sc[nk(n)]=o.cat}if(!n||!(o.bank||o.acc||o.branch))return;const c=S.banks[nk(n)]||{};S.banks[nk(n)]={name:n,bank:o.bank||c.bank||'',branch:o.branch||c.branch||'',acc:o.acc||c.acc||''}}
function fill(o){const b=bankOf(o.supplier||o.payee);['bank','branch','acc'].forEach(k=>{if(!o[k]&&b[k])o[k]=b[k]});return o}
function detect(t){let o={};const r=parseERP(t)[0];if(r)o={...r};
 const g=re=>{const m=t.match(re);return m?m[1].trim():''};
 if(!o.supplier)o.supplier=g(/(?:supplier|payee|vendor)\s*[:\-]\s*([^\n;,]+)/i);
 if(!o.inv)o.inv=g(/(?:invoice|inv)\.?\s*(?:no\.?|number|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\/\-]{2,})/i);
 if(!o.due){const d=pdate(g(/due(?:\s*date)?\s*[:\-]?\s*([\d\/\-]{8,10})/i));if(d)o.due=d}
 if(!o.amt){const a=g(/(?:amount|total|balance)\s*(?:\(?LKR\)?)?\s*[:\-]?\s*(?:LKR|Rs\.?)?\s*([\d,]+(?:\.\d{1,2})?)/i);if(a)o.amt=parseFloat(a.replace(/,/g,''))}
 const b=bankFrom(t.split(/\n|,|;|\t/).map(x=>x.trim()),null);['bank','branch','acc'].forEach(k=>{if(!o[k]&&b[k])o[k]=b[k]});
 return o}

const MN=['january','february','march','april','may','june','july','august','september','october','november','december'];
let PAYIMP={month:'',emps:[],sm:{}};
const mlabel=m=>{const q=String(m||'').split('-');const n=MN[+q[1]-1]||'';return n.charAt(0).toUpperCase()+n.slice(1)+' '+q[0]};
function eomDate(m,k,wd){const q=m.split('-').map(Number);const d=new Date(Date.UTC(q[0],q[1]+k,0));if(wd)while(d.getUTCDay()===0||d.getUTCDay()===6)d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
function amtOf(s){const m=String(s||'').replace(/LKR\.?/ig,'').trim().match(/^-?[\d,]*\d(?:\.\d{1,2})?$/);return m?parseFloat(m[0].replace(/,/g,'')):NaN}
const qInfo=m=>{const[y,mo]=String(m||today.slice(0,7)).split('-').map(Number),n=Math.ceil(mo/3),dm=n*3+1;return{k:y+'-Q'+n,y,n,name:'Q'+n+' '+['Jan–Mar','Apr–Jun','Jul–Sep','Oct–Dec'][n-1],due:(dm>12?y+1:y)+'-'+p2(dm>12?1:dm)+'-15'}};

function netPayable(b){
 const gross=Number(b.amt)||0;
 const ded=Number(b.dedAmt)||0;
 return b.dedType&&b.dedType!=='None'?Math.max(0,r2(gross-ded)):gross;
}
function irdRollup(){
 const map={};
 const add=(key,label,kind,due,amt)=>{
  if(!(amt>0))return;
  if(!map[key])map[key]={key,label,kind,due,amt:0};
  map[key].amt=r2(map[key].amt+amt);
 };
 S.bills.forEach(b=>{
  const ded=Number(b.dedAmt)||0;
  if(!ded||!b.dedType||b.dedType==='None')return;
  const dm=mOf(b.idate||b.due||today);
  if(b.dedType==='WHT'){
   const q=dm.split('-').map(Number);
   const due=new Date(Date.UTC(q[0],q[1],15)).toISOString().slice(0,10);
   add('WHT-'+dm,'WHT deductions ('+mlabel(dm)+')','WHT',due,ded);
  }else if(b.dedType==='Stamp duty'){
   const qi=qInfo(dm);
   add('STAMP-'+qi.k,'Stamp duty ('+qi.name+' '+qi.y+')','Stamp duty',qi.due,ded);
  }
 });
 S.pr.forEach(p=>{
  const k=String(p.key||'').toUpperCase(),n=String(p.name||'').toLowerCase();
  if(k.endsWith('-STAMP')||/stamp\s*duty/.test(n)){
   const qi=qInfo(p.month||today.slice(0,7));
   add('STAMP-'+qi.k,'Stamp duty ('+qi.name+' '+qi.y+')','Stamp duty',qi.due,Number(p.amt)||0);
  }
 });
 return Object.values(map).sort((a,b)=>a.due.localeCompare(b.due)).map(item=>{
  const paid=r2(Number((S.irdPaid||{})[item.key]||0));
  return{...item,paid,bal:Math.max(0,r2(item.amt-paid))};
 });
}
function irdSectionHtml(){
 const rows=irdRollup();
 if(!rows.length)return '';
 return `<h3 class="sec" style="margin-top:28px">IRD statutory liabilities (WHT &amp; quarterly Stamp duty)</h3>
 <div class="wrap"><table><thead><tr><th>Liability</th><th>Type</th><th>Due date</th><th class="n">Total</th><th class="n">Paid</th><th class="n">Balance</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.label)}</b></td><td>${esc(r.kind)}</td><td>${r.due}</td><td class="n">${money(r.amt)}</td><td class="n ok">${money(r.paid)}</td><td class="n ${r.bal>0.005?'warn':'ok'}"><b>${money(r.bal)}</b></td><td class="n">${r.bal>0.005?`<button class="b p" data-a="ird-pay" data-k="${esc(r.key)}" data-bal="${r.bal}">Record IRD payment</button>`:'<span class="pill Paid">Paid</span>'}</td></tr>`).join('')}</tbody></table></div>`;
}

function parsePayroll(t){
 const emps=[],sm={};
 const mm=t.match(/(january|february|march|april|may|june|july|august|september|october|november|december)\s+(20\d\d)/i);
 const month=mm?mm[2]+'-'+p2(MN.indexOf(mm[1].toLowerCase())+1):'';
 const rows=/\t/.test(t)?tsv(t):t.split('\n').map(l=>l.trim().split(/\s{2,}/));
 const LAB=[[/stamp duty/i,'stamp'],[/^apit/i,'apit'],[/epf employee/i,'epfEe'],[/epf employer/i,'epfEr'],[/etf employer/i,'etf'],[/^net pay/i,'net'],[/total bank transferred/i,'bank'],[/total gross pay/i,'gross']];
 for(const r of rows){
  const c=r.map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);if(!c.length)continue;const line=c.join(' ');
  const i=c.findIndex(x=>/^(\d{9}[VvXx]|\d{12})$/.test(x));
  if(i>=0){const amt=amtOf(c[c.length-1]);if(isNaN(amt))continue;const bi=c.findIndex(x=>/bank/i.test(x));const rest=c.slice(bi>=0?bi+2:i+2,c.length-1);emps.push({no:/^\d{1,5}$/.test(c[0])&&i>0?c[0]:'',nic:c[i],name:c[i+1]||'',bank:bi>=0?c[bi]:'',branch:bi>=0?(c[bi+1]||''):'',acc:rest.find(x=>/^\d{6,16}$/.test(x))||'',amt});continue}
  const l=LAB.find(z=>z[0].test(line));if(l){const n=line.match(/-?[\d,]+\.\d{2}/g);if(n)sm[l[1]]=parseFloat(n[n.length-1].replace(/,/g,''))}
 }
 return{month,emps,sm}
}
function mkStamp(i,m){S.keys=S.keys||{};S.stq=S.stq||{};const key='PR-'+m+'-STAMP',ex=S.pr.find(x=>x.key===key);S.keys[key]=1;S.stq[key]=1;if(ex){ex.amt=i.amt;ex.name=i.label}else S.pr.push({id:uid(),month:m,kind:'Statutory',key,name:i.label,amt:i.amt,from:''})}
function autoStat(){S.keys=S.keys||{};let n=0;
 S.bills.forEach(b=>{const k=/^PR-(\d{4})-(\d\d|Q\d)-(APIT|EPF|ETF|STAMP)$/.exec(b.inv||'');if(!k||b.auto||b.status==='Paid'||S.pays.some(p=>p.bill===b.id))return;
  if(b.due>today||bal(b)<=0)return;
  const bb=bd({payee:b.supplier}),ln=S.pr.find(x=>x.key===b.inv);
  S.pays.push({id:uid(),st:'Pending',bill:b.id,pr:ln?ln.id:undefined,date:b.due,payee:b.supplier,ref:b.inv,method:'Bank transfer',from:S.payFrom||ACCTS[0],cat:b.cat||'',amt:bal(b),bank:bb.bank,branch:bb.branch,acc:bb.acc});b.auto=1;n++});
 if(n)toast(n+' unpaid payroll payment'+(n===1?'':'s')+' due now added to Payments as Pending.');return n}
function payItems(P,m){const s=P.sm,q=m.split('-').map(Number),L=[];const n15=new Date(Date.UTC(q[0],q[1],15)).toISOString().slice(0,10),nl=eomDate(m,1,true);
 if(s.stamp)L.push({key:'STAMP',label:'Stamp duty, '+qInfo(m).name+' (rolled up to Payables)',payee:'Inland Revenue Department (Stamp Duty)',amt:s.stamp,due:qInfo(m).due});
 if(s.apit)L.push({key:'APIT',label:'APIT (due 15th of next month)',payee:'Inland Revenue Department (APIT)',amt:s.apit,due:n15});
 if(s.epfEe||s.epfEr)L.push({key:'EPF',label:'EPF (employee '+money(s.epfEe||0)+' + employer '+money(s.epfEr||0)+')',payee:'Employees Provident Fund (Central Bank)',amt:r2((s.epfEe||0)+(s.epfEr||0)),due:nl});
 if(s.etf)L.push({key:'ETF',label:'ETF (employer)',payee:'Employees Trust Fund Board',amt:s.etf,due:nl});
 return L}
function mergePay(r){const P=PAYIMP;if(r.emps.length)P.emps=r.emps;Object.assign(P.sm,r.sm);if(r.month){P.month=r.month;const d=$('#pd');if(d)d.value=eomDate(r.month,0,false)}renderPay()}
function renderPay(){const P=PAYIMP,m=P.month||S.month,L=[];
 if(P.emps.length)L.push('<tr><td>Salaries, '+P.emps.length+' employees</td><td>Bank transfers</td><td class="n">'+money(sum(P.emps))+'</td></tr>');
 payItems(P,m).forEach(i=>L.push('<tr><td>'+esc(i.label)+'</td><td>'+esc(i.payee)+', due '+i.due+'</td><td class="n">'+money(i.amt)+'</td></tr>'));
 $('#pv').innerHTML=L.length?'<div class="sub">Month: '+mlabel(m)+'</div><div class="wrap"><table style="min-width:0"><thead><tr><th>Item</th><th>Payee</th><th class="n">Amount</th></tr></thead><tbody>'+L.join('')+'</tbody></table></div>':'<div class="sub">Nothing recognised yet. Upload or paste a pay sheet or payroll summary.</div>'}
async function readPayFile(file){const m=$('#pvm');m.textContent='Reading '+file.name+'...';
 try{const ext=(file.name.split('.').pop()||'').toLowerCase();let r;
  if(/^(csv|tsv|txt)$/.test(ext)||file.type.startsWith('text/'))r=parsePayroll(await file.text());
  else if(/^xlsx?$/.test(ext)){if(!window.XLSX)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=window.XLSX.read(await file.arrayBuffer());r=parsePayroll(wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:'\t'})).join('\n'))}
  else if(ext==='pdf'||file.type==='application/pdf'){r=parsePayroll(await pdfText(file))}
  else throw{code:'type'};
  mergePay(r);m.textContent=file.name+' read. Check the list below, then record it.'}
 catch(x){m.textContent='Could not read this file. Try CSV, Excel, PDF with selectable text, or paste the table.'}}
function openPayrollImport(){PAYIMP={month:'',emps:[],sm:{}};
 open(`<h3>Import payroll</h3><div class="sub" style="margin-bottom:10px">Upload a pay sheet or payroll summary (PDF, Excel or CSV), or paste the table.</div><label>Upload file<input type="file" id="pf" accept="application/pdf,.csv,.tsv,.txt,.xls,.xlsx"></label><label>Or paste the table<textarea id="pt" rows="4"></textarea></label><div class="sub" id="pvm"></div><div id="pv"></div><label style="margin-top:10px">Paid from (company account)<select id="pfm">${ACCTS.map(a=>`<option>${esc(a)}</option>`).join('')}</select></label><label>Salary payment date<input type="date" id="pd" value="${eomDate(S.month,0,false)}"></label><div class="row" style="justify-content:flex-end"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="pr-record">Record in system</button></div>`);
 renderPay();$('#pf').addEventListener('change',e=>{if(e.target.files[0])readPayFile(e.target.files[0])});$('#pt').addEventListener('input',e=>{if(e.target.value.trim())mergePay(parsePayroll(e.target.value))})}
function recordPayroll(){const P=PAYIMP,m=P.month||S.month,from=$('#pfm').value,pd=$('#pd').value||eomDate(m,0,false);
 if(!P.emps.length&&!Object.keys(P.sm).length){$('#pvm').textContent='Nothing to record yet.';return}
 S.keys=S.keys||{};S.payFrom=from;
 const mk=(key,line,bill)=>{const ob=S.bills.find(b=>b.inv===key);if(S.keys[key]){if(ob)ob.amt=bill.amt;if(line){const l=S.pr.find(x=>x.key===key);if(l){l.amt=line.amt;l.name=line.name}}return}S.keys[key]=1;if(line)S.pr.push({id:uid(),month:m,kind:'Statutory',key,...line});S.bills.push({id:uid(),inv:key,status:'Pending',...bill});if(!/-SAL$/.test(key))hist({supplier:bill.supplier,due:bill.due,amt:bill.amt,inv:key})};
 P.emps.forEach(e=>{const rec={name:e.name,nic:e.nic,empno:e.no,bank:e.bank,branch:e.branch,acc:e.acc,amt:e.amt,from};const ex=S.pr.find(x=>x.month===m&&x.kind==='Salary'&&(nk(x.name)===nk(e.name)||(e.nic&&x.nic===e.nic)));if(ex)Object.assign(ex,rec);else S.pr.push({id:uid(),month:m,kind:'Salary',...rec});learn({supplier:e.name,bank:e.bank,branch:e.branch,acc:e.acc})});
 payItems(P,m).forEach(i=>i.key==='STAMP'?mkStamp(i,m):mk('PR-'+m+'-'+i.key,{name:i.label,amt:i.amt,from:''},{supplier:i.payee,due:i.due,amt:i.amt,desc:i.label+' for '+mlabel(m),cat:CATKEY[i.key]}));
 const sal=P.emps.length?sum(P.emps):(P.sm.bank||P.sm.net||0);
 if(sal)mk('PR-'+m+'-SAL',null,{supplier:'Salaries '+mlabel(m),due:pd,amt:r2(sal),desc:'Net pay, bank transfers',cat:'Salary'});
 autoStat();S.month=m;view='pr';shut();render()}
function prKey(p){const st=p.kind==='Statutory',q=st&&S.stq&&S.stq[p.key]&&/-STAMP$/.test(p.key);return st?(q?'PR-'+qInfo(p.month).k+'-STAMP':p.key):p.kind==='Salary'?'PR-'+p.month+'-SAL':''}
function prDue(p){const k=prKey(p),b=k&&S.bills.find(x=>x.inv===k);return b?b.due:/-STAMP$/.test(p.key||'')?qInfo(p.month).due:''}
function prPaid(p){const k=prKey(p),b=k&&S.bills.find(x=>x.inv===k);if(k&&!b&&S.keys&&S.keys[k])return p.amt;const c=S.pays.filter(x=>x.pr===p.id&&x.st!=='Pending').reduce((a,x)=>a+x.amt,0),v=p.kind==='Statutory'&&b&&b.amt?paidOf(b)*p.amt/b.amt:0;return Math.min(p.amt,Math.max(c,v))}
const prTot=r=>r.reduce((o,p)=>{o.a+=p.amt;o.p+=prPaid(p);return o},{a:0,p:0});
function prAct(p){const key=p.kind==='Statutory'?p.key:p.kind==='Salary'?'PR-'+p.month+'-SAL':'';const bill=key?S.bills.find(b=>b.inv===key):null;
 const conf=S.pays.filter(x=>x.pr===p.id&&x.st!=='Pending').reduce((a,x)=>a+x.amt,0),pend=S.pays.filter(x=>x.pr===p.id&&x.st==='Pending').reduce((a,x)=>a+x.amt,0);
 if(conf>=p.amt-0.005||(key&&!bill&&S.keys&&S.keys[key]))return '<span class="pill Paid">Paid</span>';
 return (pend?'<span class="pill Pending">Pending</span>':'')+(pend<p.amt-0.005?`<button class="b p" data-a="pay-pr" data-id="${p.id}">Add payment</button>`:'')}
function dashSide(){const m=S.month;const pend=S.pays.filter(p=>p.st==='Pending').sort((a,b)=>a.date.localeCompare(b.date));const pr=S.pr.filter(p=>p.month===m);
 return chqSide()+`<h3 class="sec">Payments waiting to be marked paid</h3><div class="wrap"><table style="min-width:0"><tbody>${pend.slice(0,6).map(p=>`<tr><td>${esc(p.payee)}<div class="sub">${p.date}, ${esc(p.from||'')}</div></td><td class="n">${money(p.amt)}</td></tr>`).join('')||'<tr><td class="empty">No pending payments.</td></tr>'}</tbody></table></div><h3 class="sec">Payroll, ${mlabel(m)}</h3><div class="wrap"><table style="min-width:0"><tbody><tr><td>Salaries (${pr.filter(x=>x.kind==='Salary').length} employees)</td><td class="n">${money(sum(pr.filter(x=>x.kind==='Salary')))}</td></tr><tr><td>Statutory (APIT, EPF, ETF)</td><td class="n">${money(sum(pr.filter(x=>x.kind==='Statutory'&&!/stamp/i.test(x.key||x.name||''))))}</td></tr></tbody></table></div>`}

let RACC='',STMT={lines:[],close:null},RCPT={list:[]},DTAB='ov',CFALL=false,CFM='',BCFM='',CMPA='',CMPM='',CATIDS=[],PCA='CASH IN HAND',PCALL=false,PETTY={rows:[]};
const TRANSFER='Internal transfer (not in cash flow)';
function pclean(s){return String(s||'').replace(/\u00e2\u20ac\u2122/g,'\u2019').replace(/\s*\u00e2[\u0080-\u009f\u20ac\u2018-\u201d\u2122]*\s*/g,' - ').replace(/\s+/g,' ').trim()}
function guessPetty(d,isIn){d=String(d).toLowerCase();const has=n=>catList('all').includes(n)?n:'';
 if(/petty cash (box|reimbursement)|reimbursement from .*petty|cash transfer to maintain|transfer to petty/.test(d))return TRANSFER;
 if(isIn)return '';
 const R=[[/dialog|cdma/,'Dialog Voice CDMA Charges'],[/\bslt\b|fax/,'SLT Voice & Fax Charges'],[/print|stationery|id card|letterhead/,'Printing & Stationery'],[/pantry|panty/,'Pantry Items'],[/birthday|welfare|fun friday/,'Staff Welfare Expenses'],[/travel|transport|taxi|fuel/,'Travelling & Transportation Cost'],[/training/,'Staff Training & Development'],[/mobile bill/,'Staff Mobile Charges'],[/ad spend|fb boost|advertis|boosting/,'Advertising & Promotion Expenses'],[/postage|courier|delivery/,'Postage and Delivery Charges'],[/door|repair|maint|upkeep|clean/,'Office Upkeep & Maintenance'],[/stamp/,'Stamp Duty Expenses']];
 for(const r of R)if(r[0].test(d))return has(r[1]);return ''}
function parsePetty(t){const rows=/\t/.test(t)?tsv(t):t.split('\n').map(l=>l.trim().split(/\s{2,}/));let H=null;const res=[];
 for(const r of rows){const c=r.map(x=>String(x).replace(/\s+/g,' ').trim()),low=c.map(x=>x.toLowerCase());
  if(low.includes('date')&&low.includes('in')&&low.includes('out')){H={date:low.indexOf('date'),bal:low.findIndex(x=>/ongoing|balance/.test(x)),in:low.indexOf('in'),out:low.indexOf('out'),bill:low.findIndex(x=>/bill/.test(x)),ref:low.findIndex(x=>/refund|payable/.test(x)),desc:low.findIndex(x=>/vendor|remark|description/.test(x)),doc:low.findIndex(x=>/doc/.test(x))};continue}
  const P=H||{date:0,bal:1,in:2,out:3,bill:4,ref:5,desc:6,doc:7},date=sdate(c[P.date]);if(!date)continue;
  const g=i=>i>=0?amtOf(c[i]):NaN,inn=g(P.in)||0,out=g(P.out)||0;if(!inn&&!out)continue;
  res.push({date,desc:pclean(c[P.desc]),doc:(c[P.doc]||'').trim(),inn,out,bill:g(P.bill)||0,refund:g(P.ref)||0,bal:g(P.bal)})}
 return res}
function pettyPrev(){const L=PETTY.rows;$('#pv2').innerHTML=L.length?'<div class="sub">'+L.length+' rows found. Money in '+money(L.reduce((x,r)=>x+r.inn,0))+', money out '+money(L.reduce((x,r)=>x+r.out,0))+'.</div>':'<div class="sub">No rows recognised yet.</div>'}
function openPettyImport(){PETTY={rows:[]};
 open(`<h3>Import petty cash sheet</h3><div class="sub" style="margin-bottom:10px">Account ${esc(PCA)}. Upload Excel or CSV, or paste rows copied from Excel.</div><label>Upload file<input type="file" id="pf2" accept=".csv,.tsv,.txt,.xls,.xlsx"></label><label>Or paste the rows<textarea id="pt2" rows="4"></textarea></label><div class="sub" id="pm"></div><div id="pv2"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="pc-go">Add to petty cash</button></div>`);
 pettyPrev();$('#pf2').addEventListener('change',e=>{if(e.target.files[0])readPettyFile(e.target.files[0])});$('#pt2').addEventListener('input',e=>{PETTY.rows=parsePetty(e.target.value);pettyPrev()})}
async function readPettyFile(file){const m=$('#pm');m.textContent='Reading '+file.name+'...';
 try{const ext=(file.name.split('.').pop()||'').toLowerCase();
  if(/^(csv|tsv|txt)$/.test(ext)||file.type.startsWith('text/'))PETTY.rows=parsePetty(await file.text());
  else if(/^xlsx?$/.test(ext)){if(!window.XLSX)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=window.XLSX.read(await file.arrayBuffer(),{cellDates:false});PETTY.rows=parsePetty(wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:'\t',dateNF:'dd.mm.yyyy'})).join('\n'))}
  else throw{code:'type'};
  pettyPrev();m.textContent=file.name+' read. Check the count, then add it.'}
 catch(x){m.textContent='Could not read this file. Use CSV, Excel, or paste the rows.'}}
function pettyGo(){const R=RC(PCA),sorted=[...PETTY.rows].sort((x,y)=>x.date.localeCompare(y.date)),ex=new Set(R.entries.map(e=>[e.date,e.ref||'',e.amt].join('|')));let n=0;
 sorted.forEach(r=>{const amt=r2(r.inn-r.out),k=[r.date,r.doc||'',amt].join('|');if(ex.has(k))return;ex.add(k);R.entries.push({id:uid(),date:r.date,desc:r.desc,amt,cat:guessPetty(r.desc,amt>0),ref:r.doc||'',bill:r.bill||0,refund:r.refund||0});n++});
 const f=sorted[0];if(f&&!startM(PCA)&&f.bal!=null&&!isNaN(f.bal)){const key=mOf(f.date);(R.bal[key]=R.bal[key]||{}).open=r2(f.bal+f.out-f.inn)}
 PCALL=true;shut();render();toast(n+' petty cash row'+(n===1?'':'s')+' added.')}
function pettyView(){const a=PCA,R=RC(a),s=startM(a),all=bookAll(a).filter(i=>mOf(i.date)>=(s||'')),open=s?+R.bal[s].open:0;let run=open;const L=all.map(i=>{run+=i.amt;return{...i,run}});const f=FLT.petty,act=hasFlt('petty'),base=PCALL||act?L:L.filter(i=>mOf(i.date)===S.month),shown=base.filter(i=>inRange(i.date,f.from,f.to)&&matchQ(f.q,[i.doc,i.desc,i.cat,i.amt,Math.abs(i.amt),i.date,i.bill,i.refund]));
 const ti=sum(shown.filter(i=>i.amt>0)),to=-sum(shown.filter(i=>i.amt<0));
 const rows=shown.map(i=>`<tr><td>${i.date}</td><td>${esc(i.doc||'')}</td><td>${esc(i.desc)}${(i.bill||i.refund)?`<div class="sub">${i.bill?'Bill '+money(i.bill):''}${i.bill&&i.refund?', ':''}${i.refund?'Refund / payable '+money(i.refund):''}</div>`:''}</td><td>${catSel(i)}</td><td class="n">${i.amt>0?money(i.amt):''}</td><td class="n">${i.amt<0?money(-i.amt):''}</td><td class="n">${money(i.run)}</td><td class="n">${i.src==='entry'?`<button class="b d" data-a="pc-del" data-id="${i.id}">Delete</button>`:''}</td></tr>`).join('')||`<tr><td colspan="8" class="empty">${act?'No petty cash entries match the current search or date range.':'No petty cash entries'+(PCALL?'':' in '+S.month)+'. Import the petty cash sheet or record an entry.'}</td></tr>`;
 return `<div class="top"><div><h2>Petty cash book</h2><div class="sub">${a==='CASH IN HAND'?'Linked to CASH IN HAND via internal transfers.':'Cash in hand. Every receipt and payment, with the ongoing balance'}</div></div><div class="row"><select data-a="pc-acct" style="width:auto">${ACCTS.filter(isCash).map(x=>`<option ${x===a?'selected':''}>${esc(x)}</option>`).join('')}</select>${monthPick()}<label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="pc-all" ${PCALL?'checked':''}> All months</label><button class="b" data-a="pc-import">Import petty cash sheet</button><button class="b p" data-a="pc-add">Record entry</button></div></div>
 ${fltBar('petty','Search doc number, vendor/remarks, category, amount',shown.length,base.length)}
 <div class="strip"><div><span>Opening balance</span><input type="number" step="0.01" data-a="pc-open" value="${s?r2(open):''}" style="width:150px"></div><div><b>${money(ti)}</b><span>Money in${act?' (filtered)':PCALL?'':', '+mlabel(S.month)}</span></div><div><b>${money(to)}</b><span>Money out</span></div><div><b>${money(run)}</b><span>Balance now</span></div></div>
 <div class="wrap"><table><thead><tr><th>Date</th><th>Doc number</th><th>Vendor / remarks</th><th>Category</th><th class="n">In</th><th class="n">Out</th><th class="n">Ongoing balance</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`}

const CATKEY={STAMP:'Stamp Duty',APIT:'APIT Expenses',EPF:'EPF(20%)',ETF:'ETF(3%)',SAL:'Salary'};
function defCats(){return{out:[
{g:'Direct Expenses',items:['Cost of Service - Travelling Charges','Cost of Service - Bureau Charges','Cost of Service - Visa Charges','Cost of Service - Cess Charges','Cost of Service - Ticket Charges','Cost of Service - Other Expenses','Cost of Service - Commission fee','Cost of Service - Cost of Reimbursement','Cost of Service - Candidate Interview Expenses','Cost of Service - Candidate Recruitment Expenses','Cost of Service - SLBFE Licens','Cost of Service - Refund','Cost of Service - Bones','Cost of Service - Marketing Cost','Cost of Service - Recruiter Professional Services (RPS) Linkedin']},
{g:'Marketing Expenses',items:['Advertising & Promotion Expenses']},
{g:'Administration Expenses',items:['Printing & Stationery','SLT Voice & Fax Charges','Dialog Voice CDMA Charges','Travelling & Transportation Cost','IT Subscription Fee','Deployment Commission - Client','Documentation Charges','Donations','Legal Charges','Electricity Charges','IT Related Expenses','Miscellaneous Expenses','Office Equipment Expenses','Office Upkeep & Maintenance','Postage and Delivery Charges','Rental Charges','Secretarial Fees','Stamp Duty Expenses','ERP System Charges','Vehicle Repair & Maint Expenses','Water Charges(Director’s Residence)','Professional Charges','HR System Cost','Bank Service Charges','Audit fees','Parking Cost','Website development & maintenance (AWS Hosting )','Staff insursnce Expenses','Staff Training & Development','Pantry Items','Directors’ Current A/C - Mr.Fareed','Director Fees','Pettey Cash Expenses']},
{g:'Other Cost Of Employees',items:['Staff Mobile Charges','Leave Encashment','Staff Welfare Expenses','Parking Charges','Staff Incentives','Staff Loans','HR Online System Expenses','Consultancy fees']},
{g:'Finance Expenses',items:['Bank Overdraft Interest','Loan Repayment','Payments to Loan for Intercompany','Payment for Mr.Fareed’s Vehicle Lease payment','Payment for Mr.Fareed’s Vehicle Insurance']},
{g:'Inter company repayments',items:['Inter company repayments']},
{g:'Administration Payroll Cost',items:['EPF(20%)','ETF(3%)','Special Allowance','Bonus','Salary','Travel Allowance','Internship Allowance','Budgetary Allowance','APIT Expenses','Stamp Duty','EPF Outstanding and Surcharges','ETF Outstanding and Surcharges']},
{g:'Other expenses',items:['Other expenses']}],
in:[
{g:'Global Division',items:['Foreign Service Income - Candidate Revenue','Foreign Service Income - Reimbursement of Expenses','Local Service Income','Bureau Refund','Local Service Income - Candidate Deployment']},
{g:'Other Cash Inflows',items:['Interest Income','Cash Inflows from Loans']},
{g:'Local Division',items:['Direct Executive Search Income','Job Posting Income - Paid Category']}]}}
S.cats=S.cats||defCats();

function catList(dir){const C=S.cats||defCats(),f=k=>C[k].flatMap(G=>G.items);const L=dir==='all'?[...f('in'),...f('out')]:f(dir);return['Uncategorised',...new Set(L),TRANSFER]}
function supCat(n){return (S.sc||{})[nk(n)]||''}
function payCat(p){return p.kind==='Salary'?'Salary':(p.kind==='Statutory'?(CATKEY[String(p.key).split('-').pop()]||''):'')}
function guessCat(l){const d=String(l.desc).toLowerCase(),has=n=>catList('all').includes(n)?n:'';if(l.dr>0){if(/interest/.test(d))return has('Bank Overdraft Interest');if(/charge|fee|commission/.test(d))return has('Bank Service Charges')}else if(/interest/.test(d))return has('Interest Income');return ''}
function catOptions(dir,sel){const g=S.cats[dir].map(G=>`<optgroup label="${esc(G.g)}">${G.items.map(n=>`<option value="${esc(n)}" ${n===sel?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');return '<option value="">Uncategorised</option><option value="'+TRANSFER+'" '+(sel===TRANSFER?'selected':'')+'>'+TRANSFER+'</option>'+g}
function catSel(i){return `<select data-a="cat-set" data-src="${i.src}" data-id="${i.src==='entry'?i.id:i.pid}" style="width:190px">${catOptions(i.amt<0?'out':'in',i.cat)}</select>`}
function addCat(d){const k=d.dir==='Inflow'?'in':'out',gn=String(d.g).trim(),nm=String(d.name).trim();if(!gn||!nm)return;let G=S.cats[k].find(x=>x.g.toLowerCase()===gn.toLowerCase());if(!G){G={g:gn,items:[]};S.cats[k].push(G)}if(!G.items.some(x=>x.toLowerCase()===nm.toLowerCase()))G.items.push(nm)}
function catDialog(ids){CATIDS=ids;open(`<h3>Set category for ${ids.length} payment${ids.length>1?'s':''}</h3><label>Category<select id="cg">${catList('out').map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><div class="row" style="justify-content:flex-end"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="cat-go">Apply</button></div>`)}
function recEntryForm(){form('Record entry for '+RACC,[{k:'date',l:'Date',t:'date'},{k:'kind',l:'Direction',o:['Money in','Money out']},{k:'cat',l:'Category',get o(){return catList('all')}},{k:'party',l:'Customer or payee',opt:1},{k:'ref',l:'Reference',opt:1},{k:'amt',l:'Amount ('+ccy(RACC)+')',t:'number'},{k:'note',l:'Note',opt:1}],{date:today},d=>{const inn=d.kind==='Money in';RC(RACC).entries.push({id:uid(),date:d.date,desc:[d.cat||d.kind,d.party].filter(Boolean).join(': ')+(d.ref?' ('+d.ref+')':'')+(d.note?', '+d.note:''),amt:inn?d.amt:-d.amt,cat:d.cat,party:d.party,ref:d.ref})})}
function catsView(){const sec=(dir,t)=>`<h3 class="sec">${t}</h3><div class="wrap" style="margin-bottom:28px"><table style="min-width:0"><tbody>${S.cats[dir].map((G,gi)=>`<tr><td colspan="2" style="font-weight:600;background:var(--tint)">${esc(G.g)}</td></tr>`+G.items.map((n,ii)=>`<tr><td style="padding-left:22px">${esc(n)}</td><td class="n"><button class="b d" data-a="cat-del" data-d="${dir}" data-gi="${gi}" data-ii="${ii}">Delete</button></td></tr>`).join('')).join('')}</tbody></table></div>`;
 return `<div class="top"><div><h2>Categories</h2><div class="sub">Used on payments and receipts and in the actual cash flow.</div></div><button class="b p" data-a="cat-add">Add category</button></div><div class="cols" style="grid-template-columns:1fr 1fr"><section>${sec('out','Outflow categories')}</section><aside>${sec('in','Inflow categories')}</aside></div>`}

let CFY=0,CFC=null,CFAOA=[],BCFAOA=[],CMPAOA=[];
const fyOf=m=>+m.slice(5)>=4?+m.slice(0,4):+m.slice(0,4)-1;
const fyOptions=y0=>{const cy=fyOf(today.slice(0,7)),arr=[];for(let y=cy-3;y<=cy+10;y++)arr.push(y);if(!arr.includes(y0))arr.push(y0);return [...new Set(arr)].sort((a,b)=>a-b)};
const shM=m=>{const n=MN[+m.slice(5)-1];return n.charAt(0).toUpperCase()+n.slice(1,3)+' '+m.slice(2,4)};
function balAt(a,m){const R=RC(a),ks=Object.keys(R.bal).filter(k=>R.bal[k].open!==undefined&&R.bal[k].open!==''&&!isNaN(+R.bal[k].open)).sort(),s=ks.filter(k=>k<=m).pop();if(!s)return null;return +R.bal[s].open+sum(bookAll(a).filter(i=>mOf(i.date)>=s&&mOf(i.date)<m))}
function cfSeries(y0){const ms=[...Array(12)].map((_,i)=>(y0+(3+i>=12?1:0))+'-'+p2((3+i)%12+1)),idx=Object.fromEntries(ms.map((m,i)=>[m,i])),K={in:new Set(catList('in')),out:new Set(catList('out'))},LM={},E=()=>Array.from({length:12},()=>[]);
 Object.values(S.rec||{}).forEach(r=>(r.lines||[]).forEach(l=>{if(l.match)LM[l.match]=l}));
 const D={in:{},out:{}},U={in:Array(12).fill(0),out:Array(12).fill(0)},UI={in:E(),out:E()};
 const add=(dir,cat,date,amt,d)=>{if(!date||!amt||cat===TRANSFER)return;const i=idx[mOf(date)];if(i===undefined)return;
  if(cat&&cat!=='Uncategorised'&&K[dir].has(cat)){const o=D[dir][cat]||(D[dir][cat]={v:Array(12).fill(0),it:E()});o.v[i]+=amt;o.it[i].push({date,amt,d})}else{U[dir][i]+=amt;UI[dir][i].push({date,amt,d})}};
 S.pays.filter(p=>p.st!=='Pending').forEach(p=>add('out',p.cat,p.method==='Cheque'?(p.clr||(LM['p:'+p.id]||{}).date):p.date,p.amt,p.payee+(p.ref?' ('+p.ref+')':'')));
 Object.entries(S.rec||{}).forEach(([a,r])=>(r.entries||[]).forEach(e=>add(e.amt<0?'out':'in',e.cat,e.date,Math.abs(e.amt)*(ccy(a)==='USD'?(fxr()||1):1),e.desc)));
 const op=ms.map(m=>{let t=0,any=false;ACCTS.forEach(a=>{const b=balAt(a,m);if(b!==null){t+=b*(ccy(a)==='USD'?(fxr()||1):1);any=true}});return any?t:null});
 return{ms,D,U,UI,op}}

function cfView(){
 const y0=CFY||fyOf(S.month),X=cfSeries(y0);CFC=X;const ms=X.ms,Z=()=>Array(12).fill(0),ad=(a,b)=>a.map((x,i)=>x+b[i]),fmt=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const mi=CFM&&ms.includes(CFM)?ms.indexOf(CFM):-1,visCols=mi>=0?[mi]:[...Array(12).keys()];
 const body=[],aoa=[['Description','Notes',...visCols.map(i=>shM(ms[i])),'Total']];let nn=0;
 const row=(cls,label,v,o={})=>{
  const sg=o.sg||1,vals=visCols.map(i=>v[i]);
  const tot=mi>=0?(vals[0]===null?null:vals[0]*sg):(o.tot!==undefined?o.tot:v.reduce((a,x)=>a+(x||0),0)*sg);
  body.push(`<tr class="${cls}"><td>${esc(label)}</td><td class="sub">${o.note?'( Note '+p2(o.note)+')':''}</td>${visCols.map(i=>{const x=v[i],s=x===null?null:x*sg,cl=o.cat&&x;return `<td class="n ${s<0?'bad':''} ${cl?'cl':''}" ${cl?`data-a="cf-cell" data-d="${o.dir}" data-c="${esc(o.cat)}" data-i="${i}"`:''}>${s===null?'':(s||cls!=='item'&&cls!=='unc'?fmt(s):'')}</td>`}).join('')}<td class="n ${tot<0?'bad':''}">${tot===null?'':fmt(tot)}</td></tr>`);
  aoa.push([label,o.note?'( Note '+p2(o.note)+')':'',...vals.map(x=>x===null?'':x*sg),tot===null?'':tot])
 };
 const head=t=>{body.push(`<tr class="grp"><td colspan="${visCols.length+3}">${esc(t)}</td></tr>`);aoa.push([t])};
 const side=dir=>{const sg=dir==='out'?-1:1;let tot=Z();S.cats[dir].forEach(G=>{const gv=Z();G.items.forEach(n=>{const o=X.D[dir][n];if(o)o.v.forEach((x,i)=>gv[i]+=x)});const its=G.items.filter(n=>CFALL||(X.D[dir][n]&&X.D[dir][n].v.some(Boolean)));if(!its.length&&!gv.some(Boolean))return;
   head(G.g);its.forEach(n=>row('item',n,X.D[dir][n]?X.D[dir][n].v:Z(),{sg,dir,cat:n}));row('tot','Total '+G.g,gv,{sg,note:++nn});tot=ad(tot,gv)});
  if(X.U[dir].some(Boolean)){row('unc','Uncategorised',X.U[dir],{sg,dir,cat:'__unc'});tot=ad(tot,X.U[dir])}return tot};
 const hasOp=X.op.some(x=>x!==null);row('big','Opening balance',X.op,{tot:X.op[0]});
 head('Inflows');const I=side('in');row('big','Total Inflow',I);
 head('Outflows');const O=side('out');row('big','Total Outflow',O,{sg:-1});
 const net=I.map((x,i)=>x-O[i]);row('big','Net cash flow',net);
 row('big','Closing balance',net.map((x,i)=>X.op[i]===null?null:X.op[i]+x),{tot:X.op[11]===null?null:X.op[11]+net[11]});
 CFAOA=aoa;const unc=X.U.in.concat(X.U.out).some(Boolean);
 const fys=fyOptions(y0),sumCol=a=>mi>=0?a[mi]:a.reduce((x,y)=>x+y,0);
 return `<div class="top"><div><h2>Actual cash flow</h2><div class="sub">Money actually received and paid, by month${mi>=0?' ('+mlabel(ms[mi])+')':''}. Click any figure to see its transactions.</div></div><div class="row"><label style="margin:0">Financial year <select data-a="cf-fy" style="width:auto">${fys.map(y=>`<option value="${y}" ${y===y0?'selected':''}>${y}/${String(y+1).slice(2)} (Apr ${y} to Mar ${y+1})</option>`).join('')}</select></label><label style="margin:0">Month <select data-a="cf-m" style="width:auto"><option value="">All 12 months</option>${ms.map(m=>`<option value="${m}" ${m===CFM?'selected':''}>${mlabel(m)}</option>`).join('')}</select></label><label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="cf-all" ${CFALL?'checked':''}> Show all categories</label><button class="b p" data-a="cf-xls">Download Excel</button></div></div>
 <div class="strip"><div><b>${money(sumCol(I))}</b><span>Total inflow${mi>=0?', '+shM(ms[mi]):', FY '+y0+'/'+String(y0+1).slice(2)}</span></div><div><b>${money(sumCol(O))}</b><span>Total outflow</span></div><div><b class="${sumCol(net)<0?'bad':'ok'}">${money(sumCol(net))}</b><span>Net cash flow</span></div><div><b class="${unc?'warn':''}">${unc?'Yes':'None'}</b><span>Uncategorised items</span></div></div>
 ${hasOp?'':'<div class="sub" style="margin-bottom:8px">Opening and closing balances stay blank until you set an opening balance in Bank reconciliation.</div>'}
 <div class="wrap" style="max-height:72vh;overflow:auto"><table class="cft"><thead><tr><th>Description</th><th>Notes</th>${visCols.map(i=>`<th class="n">${shM(ms[i])}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${body.join('')}</tbody></table></div>`}

function budgetOf(y0){S.budget=S.budget||{};const B=S.budget[y0]||(S.budget[y0]={open:null,in:{},out:{}});B.in=B.in||{};B.out=B.out||{};return B}
function budgetSeries(y0){
 const ms=[...Array(12)].map((_,i)=>(y0+(3+i>=12?1:0))+'-'+p2((3+i)%12+1));
 const B=budgetOf(y0),Z=()=>Array(12).fill(0);
 const getArr=(dir,cat)=>{const src=(B[dir]||{})[cat];return Array.isArray(src)?ms.map((_,i)=>+src[i]||0):Z()};
 const D={in:{},out:{}};
 ['in','out'].forEach(dir=>S.cats[dir].forEach(G=>G.items.forEach(n=>{D[dir][n]=getArr(dir,n)})));
 const baseOp=(B.open===null||B.open===undefined||B.open==='')?null:+B.open;
 const op=Array(12).fill(null),cl=Array(12).fill(null),net=Z(),I=Z(),O=Z();
 ['in','out'].forEach(dir=>Object.values(D[dir]).forEach(arr=>arr.forEach((v,i)=>{if(dir==='in')I[i]+=v;else O[i]+=v})));
 let cur=baseOp;
 for(let i=0;i<12;i++){net[i]=I[i]-O[i];op[i]=cur;cl[i]=cur===null?null:cur+net[i];if(cur!==null)cur=cl[i]}
 return{ms,D,I,O,net,op,cl,baseOp};
}
function bcfView(){
 const y0=CFY||fyOf(S.month),X=budgetSeries(y0),ms=X.ms,Z=()=>Array(12).fill(0),ad=(a,b)=>a.map((x,i)=>x+b[i]),fmt=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const mi=BCFM&&ms.includes(BCFM)?ms.indexOf(BCFM):-1,visCols=mi>=0?[mi]:[...Array(12).keys()];
 const body=[],aoa=[['Description','Notes',...visCols.map(i=>shM(ms[i])),'Total']];let nn=0;
 const row=(cls,label,v,o={})=>{
  const sg=o.sg||1,vals=visCols.map(i=>v[i]);
  const tot=mi>=0?(vals[0]===null?null:vals[0]*sg):(o.tot!==undefined?o.tot:v.reduce((a,x)=>a+(x||0),0)*sg);
  body.push(`<tr class="${cls}"><td>${esc(label)}</td><td class="sub">${o.note?'( Note '+p2(o.note)+')':''}</td>${visCols.map(i=>{const x=v[i],s=x===null?null:x*sg;return `<td class="n ${s<0?'bad':''}">${s===null?'':(s||cls!=='item'?fmt(s):'')}</td>`}).join('')}<td class="n ${tot<0?'bad':''}">${tot===null?'':fmt(tot)}</td></tr>`);
  aoa.push([label,o.note?'( Note '+p2(o.note)+')':'',...vals.map(x=>x===null?'':x*sg),tot===null?'':tot])
 };
 const head=t=>{body.push(`<tr class="grp"><td colspan="${visCols.length+3}">${esc(t)}</td></tr>`);aoa.push([t])};
 const side=dir=>{const sg=dir==='out'?-1:1;let tot=Z();S.cats[dir].forEach(G=>{const gv=Z();G.items.forEach(n=>{const arr=X.D[dir][n]||Z();arr.forEach((x,i)=>gv[i]+=x)});const its=G.items.filter(n=>CFALL||(X.D[dir][n]||Z()).some(Boolean));if(!its.length&&!gv.some(Boolean))return;
   head(G.g);
   its.forEach(n=>{
    const arr=X.D[dir][n]||Z(),rt=mi>=0?arr[mi]:arr.reduce((a,x)=>a+x,0);
    body.push(`<tr class="item"><td>${esc(n)}</td><td class="sub"></td>${visCols.map(i=>`<td class="n"><input class="bginp" type="number" step="0.01" min="0" data-a="bcf-cell" data-y="${y0}" data-d="${dir}" data-c="${esc(n)}" data-i="${i}" value="${arr[i]?r2(arr[i]):''}" placeholder="0.00"></td>`).join('')}<td class="n">${fmt(rt*sg)}</td></tr>`);
    aoa.push([n,'',...visCols.map(i=>arr[i]*sg),rt*sg]);
   });
   row('tot','Total '+G.g,gv,{sg,note:++nn});tot=ad(tot,gv);
  });return tot};
 row('big','Opening balance',X.op,{tot:X.op[0]});
 head('Budgeted Inflows');const I=side('in');row('big','Total Budgeted Inflow',I);
 head('Budgeted Outflows');const O=side('out');row('big','Total Budgeted Outflow',O,{sg:-1});
 row('big','Net budgeted cash flow',X.net);
 row('big','Closing balance',X.cl,{tot:X.cl[11]});
 BCFAOA=aoa;
 const fys=fyOptions(y0),sumCol=a=>mi>=0?a[mi]:a.reduce((x,y)=>x+y,0);
 return `<div class="top"><div><h2>Budget cash flow</h2><div class="sub">Plan monthly inflows and outflows${mi>=0?' ('+mlabel(ms[mi])+')':''}. Opening balance carries forward automatically.</div></div><div class="row"><label style="margin:0">Financial year <select data-a="cf-fy" style="width:auto">${fys.map(y=>`<option value="${y}" ${y===y0?'selected':''}>${y}/${String(y+1).slice(2)} (Apr ${y} to Mar ${y+1})</option>`).join('')}</select></label><label style="margin:0">Month <select data-a="bcf-m" style="width:auto"><option value="">All 12 months</option>${ms.map(m=>`<option value="${m}" ${m===BCFM?'selected':''}>${mlabel(m)}</option>`).join('')}</select></label><label style="margin:0">Opening LKR <input type="number" step="0.01" data-a="bcf-open" data-y="${y0}" value="${X.baseOp===null?'':r2(X.baseOp)}" style="width:140px" placeholder="Optional"></label><button class="b" data-a="bcf-copy">Copy from Actual</button><button class="b d" data-a="bcf-clear">Clear year</button><label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="cf-all" ${CFALL?'checked':''}> Show all categories</label><button class="b p" data-a="bcf-xls">Download Excel</button></div></div>
 <div class="strip"><div><b>${money(sumCol(I))}</b><span>Budgeted inflow${mi>=0?', '+shM(ms[mi]):''}</span></div><div><b>${money(sumCol(O))}</b><span>Budgeted outflow</span></div><div><b class="${sumCol(X.net)<0?'bad':'ok'}">${money(sumCol(X.net))}</b><span>Net budgeted cash flow</span></div><div><b>${X.cl[mi>=0?mi:11]===null?'-':money(X.cl[mi>=0?mi:11])}</b><span>Closing balance</span></div></div>
 <div class="wrap" style="max-height:72vh;overflow:auto"><table class="cft"><thead><tr><th>Description</th><th>Notes</th>${visCols.map(i=>`<th class="n">${shM(ms[i])}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${body.join('')}</tbody></table></div>`}

function cmpView(){
 const y0=CFY||fyOf(S.month),A=cfSeries(y0),B=budgetSeries(y0),ms=A.ms,fmt=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const mi=CMPM&&ms.includes(CMPM)?ms.indexOf(CMPM):-1;
 const sumArr=(arr,sg=1)=>mi>=0?(arr[mi]||0)*sg:(arr.reduce((x,y)=>x+(y||0),0)*sg);
 const body=[],aoa=[['Category','Direction','Actual','Budget','Variance','Variance %']];
 const addSec=(dir,label)=>{
  const sg=dir==='out'?-1:1;
  body.push(`<tr class="grp"><td colspan="6">${esc(label)}</td></tr>`);aoa.push([label]);
  let aTot=0,bTot=0;
  S.cats[dir].forEach(G=>G.items.forEach(n=>{
   const av=sumArr((A.D[dir][n]&&A.D[dir][n].v)||Array(12).fill(0),sg);
   const bv=sumArr(B.D[dir][n]||Array(12).fill(0),sg);
   if(!av&&!bv&&!CFALL)return;
   aTot+=av;bTot+=bv;
   const vr=av-bv,pct=bv?((vr/Math.abs(bv))*100).toFixed(1)+'%':'—';
   const cls=dir==='in'?(vr<0?'bad':'ok'):(vr<0?'ok':'bad');
   body.push(`<tr class="item"><td>${esc(n)}</td><td>${dir==='in'?'Inflow':'Outflow'}</td><td class="n">${fmt(av)}</td><td class="n">${fmt(bv)}</td><td class="n ${vr?cls:''}">${fmt(vr)}</td><td class="n ${vr?cls:''}">${pct}</td></tr>`);
   aoa.push([n,dir==='in'?'Inflow':'Outflow',av,bv,vr,pct]);
  }));
  const vr=aTot-bTot,pct=bTot?((vr/Math.abs(bTot))*100).toFixed(1)+'%':'—';
  body.push(`<tr class="big"><td>Total ${label}</td><td></td><td class="n">${fmt(aTot)}</td><td class="n">${fmt(bTot)}</td><td class="n">${fmt(vr)}</td><td class="n">${pct}</td></tr>`);
  aoa.push(['Total '+label,'',aTot,bTot,vr,pct]);
  return{aTot,bTot};
 };
 const I=addSec('in','Inflows'),O=addSec('out','Outflows');
 const aNet=I.aTot+O.aTot,bNet=I.bTot+O.bTot,nVar=aNet-bNet;
 body.push(`<tr class="big"><td>Net cash flow</td><td></td><td class="n ${aNet<0?'bad':'ok'}">${fmt(aNet)}</td><td class="n ${bNet<0?'bad':'ok'}">${fmt(bNet)}</td><td class="n ${nVar<0?'bad':'ok'}">${fmt(nVar)}</td><td class="n">${bNet?((nVar/Math.abs(bNet))*100).toFixed(1)+'%':'—'}</td></tr>`);
 aoa.push(['Net cash flow','',aNet,bNet,nVar,bNet?((nVar/Math.abs(bNet))*100).toFixed(1)+'%':'—']);
 CMPAOA=aoa;
 const fys=fyOptions(y0);
 return `<div class="top"><div><h2>Budget vs Actual</h2><div class="sub">Variance comparison for FY ${y0}/${String(y0+1).slice(2)}${mi>=0?' ('+mlabel(ms[mi])+')':''}</div></div><div class="row"><label style="margin:0">Financial year <select data-a="cf-fy" style="width:auto">${fys.map(y=>`<option value="${y}" ${y===y0?'selected':''}>${y}/${String(y+1).slice(2)} (Apr ${y} to Mar ${y+1})</option>`).join('')}</select></label><label style="margin:0">Month <select data-a="cmp-m" style="width:auto"><option value="">All 12 months</option>${ms.map(m=>`<option value="${m}" ${m===CMPM?'selected':''}>${mlabel(m)}</option>`).join('')}</select></label><label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="cf-all" ${CFALL?'checked':''}> Show all categories</label><button class="b p" data-a="cmp-xls">Download Excel</button></div></div>
 <div class="strip"><div><b>${money(I.aTot)}</b><span>Actual inflow</span></div><div><b>${money(I.bTot)}</b><span>Budget inflow</span></div><div><b>${money(Math.abs(O.aTot))}</b><span>Actual outflow</span></div><div><b class="${nVar<0?'bad':'ok'}">${money(nVar)}</b><span>Net variance</span></div></div>
 <div class="wrap"><table><thead><tr><th>Category</th><th>Direction</th><th class="n">Actual</th><th class="n">Budget</th><th class="n">Variance</th><th class="n">Variance %</th></tr></thead><tbody>${body.join('')}</tbody></table></div>`}

function psView(){
 const open=S.bills.filter(b=>b.status!=='Paid'),bySup={};
 let tOver=0,t7=0,t30=0,tLater=0,tPend=0,tBal=0;
 open.forEach(b=>{
  const bl=bal(b),pn=pendOf(b),days=Math.round((new Date(b.due+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);
  const k=nk(b.supplier)||b.supplier;
  const s=bySup[k]||(bySup[k]={name:b.supplier,cnt:0,over:0,d7:0,d30:0,later:0,pend:0,bal:0});
  s.cnt++;s.bal+=bl;s.pend+=pn;tBal+=bl;tPend+=pn;
  if(days<0){s.over+=bl;tOver+=bl}else if(days<=7){s.d7+=bl;t7+=bl}else if(days<=30){s.d30+=bl;t30+=bl}else{s.later+=bl;tLater+=bl}
 });
 const rows=Object.values(bySup).sort((a,b)=>b.bal-a.bal);
 const prRows=S.pr;
 const prBucket=p=>{
  if(p.kind==='Salary')return 'Salary';
  const k=String(p.key||'').toUpperCase(),n=String(p.name||'').toLowerCase();
  if(k.endsWith('-EPF')||/\bepf\b/.test(n))return 'EPF';
  if(k.endsWith('-ETF')||/\betf\b/.test(n))return 'ETF';
  if(k.endsWith('-APIT')||/\bapit\b/.test(n))return 'APIT';
  if(k.endsWith('-STAMP')||/stamp\s*duty/.test(n))return 'Stamp duty';
  return p.kind||'Other';
 };
 const prEmps=prRows.filter(p=>p.kind==='Salary').map(p=>{const pd=prPaid(p);return{name:p.name,nic:p.nic||'',month:p.month||'',amt:p.amt,paid:pd,rem:Math.max(0,p.amt-pd)}});
 const statKeys=['EPF','ETF','APIT'];
 const statMap=Object.fromEntries(statKeys.map(k=>[k,{item:k,cnt:0,amt:0,paid:0,rem:0}]));
 const otherStat=[];
 prRows.filter(p=>p.kind!=='Salary'&&prBucket(p)!=='Stamp duty').forEach(p=>{
  const bkt=prBucket(p),pd=prPaid(p),rem=Math.max(0,p.amt-pd);
  if(statMap[bkt]){statMap[bkt].cnt++;statMap[bkt].amt+=p.amt;statMap[bkt].paid+=pd;statMap[bkt].rem+=rem}
  else otherStat.push({item:p.name||bkt,cnt:1,amt:p.amt,paid:pd,rem})
 });
 const prNoStamp=prRows.filter(p=>prBucket(p)!=='Stamp duty');
 const prTotSum=prTot(prNoStamp);
 const empTot=prTot(prRows.filter(p=>p.kind==='Salary'));
 return `<div class="top"><div><h2>Payables summary</h2><div class="sub">Supplier-wise outstanding balances and aging schedule as of ${today}</div></div><div class="row">${monthPick()}<button class="b p" data-a="ps-xls">Download Excel</button></div></div>
 <div class="strip"><div><b class="${tOver?'bad':''}">${money(tOver)}</b><span>Overdue</span></div><div><b>${money(t7)}</b><span>Due in 0–7 days</span></div><div><b>${money(t30)}</b><span>Due in 8–30 days</span></div><div><b>${money(tBal)}</b><span>Total balance (${open.length})</span></div></div>
 <div class="wrap"><table><thead><tr><th>Supplier</th><th class="n">Invoices</th><th class="n">Overdue</th><th class="n">0–7 days</th><th class="n">8–30 days</th><th class="n">&gt;30 days</th><th class="n">Pending payment</th><th class="n">Balance</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n">${r.cnt}</td><td class="n ${r.over?'bad':''}">${money(r.over)}</td><td class="n">${money(r.d7)}</td><td class="n">${money(r.d30)}</td><td class="n">${money(r.later)}</td><td class="n ${r.pend?'warn':''}">${money(r.pend)}</td><td class="n"><b>${money(r.bal)}</b></td></tr>`).join('')||'<tr><td colspan="8" class="empty">No open payables.</td></tr>'}</tbody><tfoot><tr><td>Total</td><td class="n">${open.length}</td><td class="n">${money(tOver)}</td><td class="n">${money(t7)}</td><td class="n">${money(t30)}</td><td class="n">${money(tLater)}</td><td class="n">${money(tPend)}</td><td class="n">${money(tBal)}</td></tr></tfoot></table></div>
 ${irdSectionHtml()}
 <h3 class="sec" style="margin-top:28px">Total payroll summary (all months)</h3>
 <div class="wrap" style="margin-bottom:18px"><table><thead><tr><th>Employee (Salary)</th><th>Month</th><th class="n">Salary</th><th class="n">Paid</th><th class="n">Balance</th></tr></thead><tbody>${prEmps.map(e=>`<tr><td>${esc(e.name)}${e.nic?`<div class="sub">NIC ${esc(e.nic)}</div>`:''}</td><td>${esc(e.month||'-')}</td><td class="n">${money(e.amt)}</td><td class="n ok">${money(e.paid)}</td><td class="n ${e.rem>0.005?'warn':'ok'}"><b>${money(e.rem)}</b></td></tr>`).join('')||'<tr><td colspan="5" class="empty">No employee salaries recorded.</td></tr>'}</tbody><tfoot><tr><td colspan="2">Total salaries (${prEmps.length})</td><td class="n">${money(empTot.a)}</td><td class="n">${money(empTot.p)}</td><td class="n">${money(Math.max(0,empTot.a-empTot.p))}</td></tr></tfoot></table></div>
 <div class="wrap"><table><thead><tr><th>Statutory / Other payroll item</th><th class="n">Lines</th><th class="n">Total</th><th class="n">Paid</th><th class="n">Balance</th></tr></thead><tbody>${[...statKeys.map(k=>statMap[k]),...otherStat].map(g=>`<tr><td><b>${esc(g.item)}</b></td><td class="n">${g.cnt}</td><td class="n">${money(g.amt)}</td><td class="n ok">${money(g.paid)}</td><td class="n ${g.rem>0.005?'warn':'ok'}"><b>${money(g.rem)}</b></td></tr>`).join('')}</tbody><tfoot><tr><td>Total payroll (Salaries + EPF + ETF + APIT)</td><td class="n">${prNoStamp.length}</td><td class="n">${money(prTotSum.a)}</td><td class="n">${money(prTotSum.p)}</td><td class="n">${money(Math.max(0,prTotSum.a-prTotSum.p))}</td></tr></tfoot></table></div>`}

function dash(){
 const t=`<div class="row" style="margin-bottom:18px"><button class="b ${DTAB==='ov'?'p':''}" data-a="dtab" data-t="ov">Overview</button><button class="b ${DTAB==='cf'?'p':''}" data-a="dtab" data-t="cf">Actual cash flow</button><button class="b ${DTAB==='bcf'?'p':''}" data-a="dtab" data-t="bcf">Budget cash flow</button><button class="b ${DTAB==='cmp'?'p':''}" data-a="dtab" data-t="cmp">Budget vs Actual</button><button class="b ${DTAB==='cb'?'p':''}" data-a="dtab" data-t="cb">Cash and bank</button></div>`;
 return t+(DTAB==='cf'?cfView():DTAB==='bcf'?bcfView():DTAB==='cmp'?cmpView():DTAB==='cb'?cbView():dashOv());
}

const ccy=a=>/\(usd\)/i.test(String(a))?'USD':'LKR',fxr=()=>+((S.fx||{}).USD)||0;
const fmtC=(a,v)=>ccy(a)+' '+Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
let TRN={rows:[]};
function matchAcct(t){t=String(t||'').toLowerCase();if(!t.trim())return'';
 const nums=(t.match(/\d{3,}/g)||[]).filter(g=>!/^(19|20)\d\d$/.test(g));
 if(nums.length){let c=ACCTS.filter(a=>{const rs=String(a).match(/\d{3,}/g)||[];return rs.some(r=>nums.some(g=>r.endsWith(g)||(g.length>=r.length&&g.endsWith(r))))});
  if(c.length>1){const k=/sampath/.test(t)?'sampath':/commercial/.test(t)?'commercial':'';if(k)c=c.filter(a=>a.toLowerCase().includes(k))}if(c.length===1)return c[0]}
 if(/bureau|buraeu/.test(t)&&/cash/.test(t))return ACCTS[1]||ACCTS[0];
 if(/cash\s*in\s*hand\s*(\(\s*c\s*\)|c\b)/.test(t))return ACCTS[2]||ACCTS[0];
 if(/cash\s*in\s*hand|petty\s*cash/.test(t))return ACCTS[0];return''}
function addTransfer(o){const id=uid(),cf=ccy(o.from),ct=ccy(o.to);let a2=o.amt2||o.amt;if(cf!==ct&&!o.amt2){const r=fxr();if(!r)return false;a2=cf==='USD'?o.amt*r:o.amt/r}
 const x=(o.ref?' ('+o.ref+')':'')+(o.note?', '+o.note:'');RC(o.from).entries.push({id:uid(),date:o.date,desc:'Transfer to '+o.to+x,amt:-o.amt,cat:TRANSFER,ref:o.ref||'',tid:id});RC(o.to).entries.push({id:uid(),date:o.date,desc:'Transfer from '+o.from+x,amt:a2,cat:TRANSFER,ref:o.ref||'',tid:id});return true}
function parseTransfers(t){const out=[];tsv(String(t).replace(/\r/g,'')).map(r=>r.map(c=>String(c).replace(/\s+/g,' ').trim())).filter(r=>r.some(Boolean)).forEach(r=>{const j=r.join(' '),bt=(j.match(/[A-Z]{2,4}\/BT\/\d+/)||[])[0],dt=(j.match(/\d{4}-\d{2}-\d{2}/)||[])[0];if(!bt||!dt)return;
  let ai=-1;for(let i=r.length-1;i>=0;i--)if(/\d[\d,]*\.\d{2}/.test(r[i])){ai=i;break}if(ai<0)return;const amt=parseFloat(r[ai].match(/\d[\d,]*\.\d{2}/)[0].replace(/,/g,'')),cs=r.slice(0,ai).filter(Boolean),ci=cs.indexOf(bt),rest=cs.slice(ci+1).filter(c=>c!==dt),to=rest.length>1?rest[rest.length-1]:'',from=rest.length>2?rest[rest.length-2]:'',nar=rest.slice(0,Math.max(1,rest.length-2)).join(' '),m=nar.match(/(?:from\s+)?(.+?)\s+to\s+(.+)/i);
  let f=m?matchAcct(m[1]):'',tt=m?matchAcct(m[2]):'';f=f||matchAcct(from);tt=tt||matchAcct(to);
  out.push({bt,date:dt,amt,nar,from:f,to:tt,dup:ACCTS.some(a=>RC(a).entries.some(e=>e.ref===bt))})});return out}
function trDlg(){const L=TRN.rows,sel=(i,k,v)=>`<select data-a="tr-${k}" data-i="${i}"><option value="">Choose account</option>${ACCTS.map(a=>`<option ${a===v?'selected':''}>${esc(a)}</option>`).join('')}</select>`;
 open(`<h3>Bank transfers from the ERP</h3>${L.length?`<div class="sub" style="margin-bottom:8px">Check the accounts, then add.</div><div class="wrap"><table style="min-width:640px"><thead><tr><th>Date</th><th>Code</th><th>Narration</th><th class="n">Amount</th><th>From</th><th>To</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${x.date}</td><td>${esc(x.bt)}${x.dup?'<div class="sub">Already added</div>':''}</td><td>${esc(x.nar)}</td><td class="n">${money(x.amt)}</td><td>${sel(i,'from',x.from)}</td><td>${sel(i,'to',x.to)}</td></tr>`).join('')}</tbody></table></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="tr-go">Add transfers</button></div>`:`<div class="sub" style="margin-bottom:8px">Paste the rows of the bank transfer list from the ERP.</div><textarea id="tp" rows="8"></textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="tr-read">Read transfers</button></div><div class="sub" id="tm" style="margin-top:8px"></div>`}`)}

function cbView(){
 const m=S.month,U=uncashed(),R={bank:'',cash:''},T={bank:0,cash:0,u:0},mv=[];
 let noFx=false,cMain=null,cC=null;
 const fm=(a,v)=>v?fmtC(a,v):'';
 const rate=fxr();
 const inM=d=>PCALL||mOf(d)===m;
 ACCTS.forEach(a=>{
  const cash=isCash(a),usd=ccy(a)==='USD',b=acctBal(a),bk=bookAll(a).filter(i=>inM(i.date)),inn=sum(bk.filter(i=>i.amt>0)),out=-sum(bk.filter(i=>i.amt<0)),u=cash?0:U.filter(p=>p.from===a).reduce((x,p)=>x+(usd&&rate?p.amt/rate:p.amt),0);
  bk.forEach(i=>mv.push({...i,a}));
  const lk=v=>usd?(rate?v*rate:0):v;
  if(usd&&!rate)noFx=true;
  if(b!==null){T[cash?'cash':'bank']+=lk(b);T.u+=lk(u)}
  if(a==='CASH IN HAND')cMain=b;
  if(a==='CASH IN HAND C')cC=b;
  const nb=b===null?'<span class="sub">Set the opening balance in Bank reconciliation</span>':null;
  const curUsd=b===null?null:b+u;
  const lkrMain=b===null?'':(usd?(rate?money(b*rate):'<span class="sub">Enter the USD rate</span>'):fmtC(a,b));
  const subCcy=usd&&b!==null?`<div class="sub">${fmtC(a,b)}</div>`:'';
  const noteCash=a==='CASH IN HAND'?'<div class="sub">Petty cash · internal transfers</div>':(a==='CASH IN HAND C'?'<div class="sub">Separate cash balance</div>':'');
  R[cash?'cash':'bank']+=cash
   ?`<tr><td>${esc(a)}${noteCash}</td><td class="n ok">${fm(a,inn)}</td><td class="n bad">${fm(a,out)}</td><td class="n">${nb||fmtC(a,b)}</td></tr>`
   :`<tr><td>${esc(a)}${usd?'<div class="sub">US dollar account · LKR shown first</div>':''}</td><td class="n ok">${fm(a,inn)}</td><td class="n bad">${fm(a,out)}</td><td class="n">${nb||fmtC(a,curUsd)}</td><td class="n">${u?fmtC(a,u):''}</td><td class="n"><b>${nb?'':lkrMain}</b>${subCcy}</td><td class="n">${usd&&b!==null?(rate?fmtC(a,b):'<span class="sub">Enter the USD rate</span>'):''}</td></tr>`;
 });
 mv.sort((x,y)=>y.date.localeCompare(x.date));
 const trs=[];ACCTS.forEach(a=>RC(a).entries.filter(e=>e.tid&&e.amt<0&&inM(e.date)).forEach(e=>{const to=ACCTS.find(b=>RC(b).entries.some(x=>x.tid===e.tid&&x.amt>0));trs.push({e,a,to})}));trs.sort((x,y)=>y.e.date.localeCompare(x.e.date));
 const hasUsd=ACCTS.some(a=>ccy(a)==='USD');
 const fxDate=(S.fx||{}).date||'';
 return `<div class="top"><div><h2>Cash and bank</h2><div class="sub">Current balance is the balance at the bank. Available balance is what is left after unpresented cheques.</div></div><div class="row">${monthPick()}<label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="pc-all" ${PCALL?'checked':''}> All months</label><button class="b" data-a="tr-paste">Paste transfers from ERP</button><button class="b p" data-a="tr-add">Add transfer</button></div></div>
 ${hasUsd?`<div class="row" style="margin-bottom:12px"><label style="margin:0">US dollar rate (LKR for 1 USD)<input type="number" step="0.01" min="0" data-a="fx" value="${rate||''}" style="width:130px" placeholder="Enter rate"></label><label style="margin:0">Rate date<input type="date" data-a="fx-date" value="${esc(fxDate)}" style="width:155px"></label><button class="b" data-a="fx-auto">Auto-update rate</button>${noFx?'<span class="sub">USD balances are left out of the LKR totals until you enter the rate.</span>':''}</div>`:''}
 <div class="strip"><div><b>${money(T.bank)}</b><span>Available in banks</span></div><div><b>${cMain===null?'-':money(cMain)}</b><span>CASH IN HAND (Petty cash)</span></div><div><b>${cC===null?'-':money(cC)}</b><span>CASH IN HAND C</span></div><div><b class="${T.u?'warn':''}">${money(T.u)}</b><span>Unpresented cheques</span></div><div><b>${money(T.bank+T.cash)}</b><span>Total available</span></div></div>
 <h3 class="sec">Bank accounts</h3><div class="wrap" style="margin-bottom:24px"><table><thead><tr><th>Account</th><th class="n">Money in${PCALL?' (all months)':', '+mlabel(m)}</th><th class="n">Money out</th><th class="n">Current balance</th><th class="n">Unpresented cheques</th><th class="n">Available (LKR primary)</th><th class="n">USD amount</th></tr></thead><tbody>${R.bank||'<tr><td colspan="7" class="empty">No bank accounts.</td></tr>'}</tbody></table></div>
 <h3 class="sec">Cash</h3><div class="wrap" style="margin-bottom:24px"><table><thead><tr><th>Account</th><th class="n">Money in${PCALL?' (all months)':', '+mlabel(m)}</th><th class="n">Money out</th><th class="n">Balance</th></tr></thead><tbody>${R.cash||'<tr><td colspan="4" class="empty">No cash accounts.</td></tr>'}</tbody></table></div>
 <h3 class="sec">Transfers between company accounts${PCALL?' (all months)':', '+mlabel(m)}</h3><div class="wrap" style="margin-bottom:24px"><table><thead><tr><th>Date</th><th>From</th><th>To</th><th>Details</th><th class="n">Amount</th><th></th></tr></thead><tbody>${trs.map(x=>`<tr><td>${x.e.date}</td><td>${esc(x.a)}</td><td>${esc(x.to||'')}</td><td>${esc(x.e.ref||'')}</td><td class="n">${fmtC(x.a,-x.e.amt)}</td><td class="n"><button class="b d" data-a="tr-del" data-id="${x.e.tid}">Delete</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">No transfers found. Add one, or paste the bank transfer list from the ERP.</td></tr>'}</tbody></table></div>
 <h3 class="sec">Latest movements${PCALL?' (all months)':', '+mlabel(m)}</h3><div class="wrap"><table><thead><tr><th>Date</th><th>Account</th><th>Description</th><th class="n">Money in</th><th class="n">Money out</th></tr></thead><tbody>${mv.slice(0,30).map(i=>`<tr><td>${i.date}</td><td>${esc(i.a)}</td><td>${esc(i.desc||'')}</td><td class="n ok">${i.amt>0?fmtC(i.a,i.amt):''}</td><td class="n bad">${i.amt<0?fmtC(i.a,-i.amt):''}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No movements found.</td></tr>'}</tbody></table></div>`}

async function autoFx(force){
 S.fx=S.fx||{USD:0,date:''};
 if(!force&&S.fx.date===today&&S.fx.USD>0)return;
 if(typeof fetch!=='function')return;
 try{
  const res=await fetch('https://open.er-api.com/v6/latest/USD');
  if(!res.ok)return;
  const data=await res.json();
  const r=data&&data.rates&&Number(data.rates.LKR);
  if(r>0){S.fx.USD=r2(r);S.fx.date=today;save();if(view==='dash'&&DTAB==='cb')render();if(force)toast('USD rate updated to LKR '+S.fx.USD+' ('+today+').');}
 }catch(e){if(force)toast('Could not fetch USD rate automatically.');}
}

function CK(){return new Set(Object.values(S.rec||{}).flatMap(r=>(r.lines||[]).map(l=>l.match).filter(Boolean)))}
function acctBal(a){const R=RC(a),ks=Object.keys(R.bal).filter(k=>R.bal[k].open!==undefined&&R.bal[k].open!==''&&!isNaN(+R.bal[k].open)).sort();if(!ks.length)return null;const cur=today.slice(0,7),s=ks.filter(k=>k<=cur).pop()||ks[0];return +R.bal[s].open+sum(bookAll(a).filter(i=>mOf(i.date)>=s))}
function uncashed(){const ck=CK();return S.pays.filter(p=>p.method==='Cheque'&&p.st!=='Pending'&&!p.clr&&!isCash(p.from)&&!ck.has('p:'+p.id))}
function chqSide(){const L=uncashed().sort((a,b)=>a.date.localeCompare(b.date));return `<h3 class="sec">Unpresented cheques (${L.length})</h3><div class="wrap"><table style="min-width:0"><tbody>${L.map(p=>`<tr><td>${esc(p.payee)}<div class="sub">${p.date}${p.chq?', cheque '+esc(p.chq):''}, ${esc(p.from||'')}</div></td><td class="n">${money(p.amt)}</td><td class="n"><button class="b" data-a="chq-cash" data-id="${p.id}">Cashed</button></td></tr>`).join('')||'<tr><td class="empty">No uncashed cheques.</td></tr>'}</tbody></table></div>`}

function parseRcpt(t){const out=[],re=/([A-Z]{2,}\/[A-Z]{2,}\/\d+)/g,idx=[];let m;while((m=re.exec(t)))idx.push({i:m.index,doc:m[1]});
 idx.forEach((x,k)=>{const blk=t.slice(x.i,k+1<idx.length?idx[k+1].i:t.length).replace(/\s+/g,' ');const g=r=>{const q=blk.match(r);return q?q[1].trim():''};
  const party=g(/customer name\s*:\s*(.+?)(?=\s+(?:document date|type|comments|ref no)\s*:|$)/i),dd=g(/document date\s*:\s*([0-9\/.\-]+)/i),type=g(/type\s*:\s*(.+?)(?=\s+(?:comments|ref no|customer name|document date)\s*:|$)/i),note=g(/comments\s*:\s*(.+?)(?=\s+(?:ref no|type|document date|customer name)\s*:|$)/i),ref=g(/ref no\s*:\s*(\S+)/i);
  const am=blk.match(/LKR\.?\s*:?\s*(-?[\d,]+\.\d{2})/i)||blk.match(/(-?[\d,]*\d\.\d{2})(?!.*\d\.\d{2})/);const amt=am?parseFloat(am[1].replace(/,/g,'')):0;
  if(amt>0)out.push({doc:x.doc,party,date:sdate(dd)||today,type,note,ref,amt})});
 return out}
function rcptPrev(){const L=RCPT.list;$('#rv').innerHTML=L.length?`<div class="wrap"><table style="min-width:0"><thead><tr><th>Receipt</th><th>Date</th><th class="n">Amount</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.party||'Customer')}<div class="sub">${esc(x.doc)}${x.ref?', ref '+esc(x.ref):''}</div></td><td>${x.date}</td><td class="n">${money(x.amt)}</td></tr>`).join('')}</tbody></table></div><div class="sub" style="margin-top:6px">${L.length} receipt${L.length>1?'s':''}, total ${money(L.reduce((a,x)=>a+x.amt,0))}.</div>`:'<div class="sub">No receipts recognised yet.</div>'}
function openRcpt(){RCPT={list:[]};
 open(`<h3>Record receipts from ERP</h3><label>Account<select id="ra">${ACCTS.map(x=>`<option ${x===RACC?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label>Category<select id="rcat">${catList('in').map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Paste the rows<textarea id="rt" rows="5"></textarea></label><div class="sub" id="rm"></div><div id="rv"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="rcpt-go">Record receipts</button></div>`);
 rcptPrev();$('#rt').addEventListener('input',e=>{RCPT.list=parseRcpt(e.target.value);rcptPrev()})}
function rcptGo(){const acct=$('#ra').value,R=RC(acct),sel=$('#rcat').value;let n=0,mx='';RCPT.list.forEach(x=>{if(Object.values(S.rec||{}).some(r=>(r.entries||[]).some(e=>e.ref===x.doc)))return;const d=x.date||today,cat=sel!=='Uncategorised'?sel:((S.sc||{})[nk(x.party)]||'');R.entries.push({id:uid(),date:d,desc:'Receipt: '+(x.party||'Customer')+' ('+x.doc+')',amt:x.amt,cat:cat,party:x.party,ref:x.doc,ref2:x.ref,note:x.note});if(cat&&x.party){S.sc[nk(x.party)]=cat}n++;if(d>mx)mx=d});
 const sk=RCPT.list.length-n;RACC=acct;if(mx)S.month=mOf(mx);shut();render();toast(n+' receipt'+(n===1?'':'s')+' recorded'+(sk?', '+sk+' already recorded':'')+'.')}

const isCash=a=>/^cash/i.test(String(a));
const mOf=d=>String(d).slice(0,7);
function nextM(m){const q=m.split('-').map(Number),d=new Date(Date.UTC(q[0],q[1],1));return d.getUTCFullYear()+'-'+p2(d.getUTCMonth()+1)}
function RC(a){S.rec=S.rec||{};const r=S.rec[a]||(S.rec[a]={});r.lines=r.lines||[];r.entries=r.entries||[];r.bal=r.bal||{};return r}
function bookAll(a){const R=RC(a);return[...S.pays.filter(p=>p.from===a&&p.st!=='Pending').map(p=>({key:'p:'+p.id,date:p.date,desc:p.payee+(p.ref?' ('+p.ref+')':'')+(p.chq?', cheque '+p.chq:''),amt:-(ccy(a)==='USD'&&fxr()?p.amt/fxr():p.amt),src:'pay',refs:[p.ref,p.chq].filter(Boolean).join(' '),chq:p.method==='Cheque',clr:p.clr||'',pid:p.id,cat:p.cat||'',doc:p.ref||''})),...R.entries.map(e=>({key:'e:'+e.id,date:e.date,desc:e.desc,amt:e.amt,src:'entry',id:e.id,refs:[e.ref,e.ref2].filter(Boolean).join(' '),cat:e.cat||'',doc:e.ref||'',bill:e.bill||0,refund:e.refund||0}))].sort((x,y)=>x.date.localeCompare(y.date))}
function startM(a){const R=RC(a),ks=Object.keys(R.bal).filter(k=>R.bal[k].open!==undefined&&R.bal[k].open!==''&&!isNaN(+R.bal[k].open)).sort();return ks.length?ks[0]:''}
function bookUpTo(a,m){const s=startM(a);return bookAll(a).filter(i=>mOf(i.date)<=m&&mOf(i.date)>=s)}
function openOf(a,m){const R=RC(a),ks=Object.keys(R.bal).filter(k=>R.bal[k].open!==undefined&&R.bal[k].open!==''&&!isNaN(+R.bal[k].open)&&k<=m).sort();if(!ks.length)return 0;let x=ks[ks.length-1],v=+R.bal[x].open;while(x<m){v+=sum(bookAll(a).filter(i=>mOf(i.date)===x));x=nextM(x)}return v}
function recSum(a,m){const R=RC(a),cash=isCash(a),all=bookUpTo(a,m),lm={};R.lines.forEach(l=>{if(l.match)lm[l.match]=l});
 const outk=all.filter(i=>{const l=lm[i.key];return (!l||mOf(l.date)>m)&&!(i.clr&&mOf(i.clr)<=m)}).map(i=>i.key);
 const cur=all.filter(i=>mOf(i.date)===m),out=all.filter(i=>outk.includes(i.key));
 const show=[...new Map([...cur,...out].map(i=>[i.key,i])).values()].sort((x,y)=>x.date.localeCompare(y.date));
 const L=R.lines.filter(l=>mOf(l.date)===m).sort((x,y)=>x.date.localeCompare(y.date));
 const open=openOf(a,m),mov=sum(cur),book=open+mov,b=R.bal[m]||{},close=(b.close===undefined||b.close==='')?null:+b.close;
 const unp=-sum(out.filter(i=>i.amt<0)),chq=-sum(out.filter(i=>i.amt<0&&i.chq)),dit=sum(out.filter(i=>i.amt>0));
 const un=L.filter(l=>!l.match),sc=un.reduce((x,l)=>x+(+l.cr||0),0),sd=un.reduce((x,l)=>x+(+l.dr||0),0);
 const bankAdj=close===null?null:(cash?close:close-unp+dit),bookAdj=cash?book:book+sc-sd;
 return{all,show,out:outk,L,open,mov,book,close,unp,chq,dit,sc,sd,bankAdj,bookAdj,diff:bankAdj===null?null:r2(bankAdj-bookAdj)}}
function autoMatch(a,m){const R=RC(a),all=bookUpTo(a,m),used=new Set(R.lines.map(l=>l.match).filter(Boolean));let n=0;
 R.lines.filter(l=>!l.match&&mOf(l.date)===m).forEach(l=>{const want=l.dr>0?-l.dr:+l.cr,dd=i=>Math.abs(new Date(i.date)-new Date(l.date))/864e5;const C=all.filter(i=>!used.has(i.key)&&Math.abs(i.amt-want)<0.005&&dd(i)<=20);if(!C.length)return;const hit=i=>String(i.refs||'').split(/\s+/).some(t=>t.length>=4&&String(l.desc).toLowerCase().includes(t.toLowerCase()))?0:1;C.sort((x,y)=>hit(x)-hit(y)||dd(x)-dd(y));l.match=C[0].key;used.add(C[0].key);n++});return n}
function matchDialog(id){const R=RC(RACC),l=R.lines.find(x=>x.id===id);if(!l)return;const z=recSum(RACC,mOf(l.date)),used=new Set(R.lines.map(x=>x.match).filter(Boolean)),want=l.dr>0?-l.dr:+l.cr;
 const C=z.all.filter(i=>!used.has(i.key)&&(l.dr>0?i.amt<0:i.amt>0)).sort((x,y)=>Math.abs(x.amt-want)-Math.abs(y.amt-want)).slice(0,12);
 open(`<h3>Match statement line</h3><div class="sub" style="margin-bottom:10px">${l.date}, ${esc(l.desc)}, ${money(l.dr>0?l.dr:l.cr)}</div>${C.length?`<table style="min-width:0"><tbody>${C.map(i=>`<tr><td>${i.date}<div class="sub">${esc(i.desc)}</div></td><td class="n">${money(Math.abs(i.amt))}</td><td class="n"><button class="b p" data-a="rec-pick" data-id="${l.id}" data-k="${i.key}">Match</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty">No unmatched book items to match.</div>'}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b" data-a="shut">Cancel</button></div>`)}
function sdate(s){s=String(s||'').trim();let m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+p2(m[2])+'-'+p2(m[1])}if(/^\d{4}-\d\d-\d\d$/.test(s))return s;m=s.match(/^(\d{1,2})[ -]([A-Za-z]{3})[a-z]*[ ,-]*(\d{2,4})$/);if(m){const i=MN.findIndex(x=>x.startsWith(m[2].toLowerCase()));if(i>=0){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+p2(i+1)+'-'+p2(m[1])}}return ''}
function parseStmt(t){const rows=/\t/.test(t)?tsv(t):t.split('\n').map(l=>l.trim().split(/\s{2,}/));let H=null;const out=[];
 for(const r of rows){const c=r.map(x=>x.replace(/\s+/g,' ').trim()),low=c.map(x=>x.toLowerCase());
  const hi=low.findIndex(x=>/^(debit|withdrawal|dr)/.test(x)),ci=low.findIndex(x=>/^(credit|deposit|cr)/.test(x));
  if(hi>=0&&ci>=0&&!c.some(x=>sdate(x))){H={dr:hi,cr:ci,date:low.findIndex(x=>/date/.test(x)),desc:low.findIndex(x=>/desc|particular|narration|details/.test(x)),ref:low.findIndex(x=>/ref|cheque|chq/.test(x))};continue}
  const di=c.findIndex(x=>sdate(x));if(di<0)continue;const date=sdate(c[di]);let dr=0,cr=0,desc='',ref='';
  if(H){const g=i=>i>=0?(amtOf(c[i])||0):0;dr=g(H.dr);cr=g(H.cr);desc=H.desc>=0?c[H.desc]:'';ref=H.ref>=0?c[H.ref]:''}
  if(!desc)desc=c.filter((x,i)=>i!==di&&x&&isNaN(amtOf(x))).sort((x,y)=>y.length-x.length)[0]||'';
  if(!H){const nums=c.filter(x=>/\d\.\d{2}$/.test(x)).map(amtOf).filter(x=>!isNaN(x));if(nums.length>=3){dr=nums[nums.length-3];cr=nums[nums.length-2]}else if(nums.length===2){if(/\bcr\b/i.test(c.join(' ')))cr=nums[0];else dr=Math.abs(nums[0])}else if(nums.length===1)dr=nums[0]}
  if(dr||cr)out.push({date,desc,ref,dr:Math.abs(dr),cr:Math.abs(cr)})}
 return out}
function stmtPrev(){const L=STMT.lines;$('#sv').innerHTML=L.length?'<div class="sub">'+L.length+' lines found. Money out '+money(L.reduce((x,l)=>x+l.dr,0))+', money in '+money(L.reduce((x,l)=>x+l.cr,0))+'.</div>':'<div class="sub">No lines recognised yet.</div>'}
function openStmtImport(){STMT={lines:[],close:null};
 open(`<h3>Import bank statement</h3><label>Upload file<input type="file" id="sf" accept=".csv,.tsv,.txt,.xls,.xlsx"></label><label>Or paste the rows<textarea id="st" rows="4"></textarea></label><div class="sub" id="sm"></div><div id="sv"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="stmt-go">Add to statement</button></div>`);
 stmtPrev();$('#sf').addEventListener('change',e=>{if(e.target.files[0])readStmtFile(e.target.files[0])});$('#st').addEventListener('input',e=>{STMT.lines=parseStmt(e.target.value);STMT.close=null;stmtPrev()})}
async function readStmtFile(file){const m=$('#sm');m.textContent='Reading '+file.name+'...';
 try{const ext=(file.name.split('.').pop()||'').toLowerCase();
  if(/^(csv|tsv|txt)$/.test(ext)||file.type.startsWith('text/')){STMT.lines=parseStmt(await file.text());STMT.close=null}
  else if(/^xlsx?$/.test(ext)){if(!window.XLSX)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=window.XLSX.read(await file.arrayBuffer());STMT.lines=parseStmt(wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:'\t'})).join('\n'));STMT.close=null}
  else throw{code:'type'};
  stmtPrev();m.textContent=file.name+' read.'}
 catch(x){m.textContent='Could not read this file.'}}
function stmtGo(){const R=RC(RACC);let n=0,mx='';STMT.lines.forEach(l=>{const k=[l.date,l.desc,l.ref||'',l.dr,l.cr].join('|');if(R.lines.some(x=>[x.date,x.desc,x.ref||'',x.dr,x.cr].join('|')===k))return;R.lines.push({id:uid(),match:'',...l,ref:l.ref||''});n++;if(l.date>mx)mx=l.date});
 if(mx)S.month=mOf(mx);shut();render();toast(n+' statement line'+(n===1?'':'s')+' added.')}
function recView(){const a=RACC,m=S.month,cash=isCash(a),z=recSum(a,m);
 const inp=(f,v)=>`<input type="number" step="0.01" data-a="rec-bal" data-f="${f}" value="${v==null?'':r2(v)}" style="width:150px">`;
 const stat=z.diff===null?`<span class="pill Pending">Enter ${cash?'counted cash':'statement closing balance'}</span>`:Math.abs(z.diff)<0.005?'<span class="pill Paid">Reconciled</span>':`<span class="pill Overdue">Difference ${money(z.diff)}</span>`;
 const rr=(t,v,bd)=>`<tr><td${bd?' style="font-weight:600"':''}>${t}</td><td class="n"${bd?' style="font-weight:600"':''}>${v==null?'-':money(v)}</td></tr>`;
 const stmtRows=z.L.map(l=>{const it=l.match?z.all.find(i=>i.key===l.match):null;return `<tr><td>${l.date}</td><td>${esc(l.desc)}${l.ref?`<div class="sub">${esc(l.ref)}</div>`:''}</td><td class="n">${l.dr>0?money(l.dr):''}</td><td class="n">${l.cr>0?money(l.cr):''}</td><td>${l.match?`<span class="pill Paid">Matched</span><div class="sub">${esc(it?it.desc:'Book entry')}</div>`:'<span class="pill Pending">Not in books</span>'}</td><td class="n"><span class="row" style="justify-content:flex-end">${l.match?`<button class="b" data-a="rec-unmatch" data-id="${l.id}">Unmatch</button>`:`<button class="b p" data-a="rec-match" data-id="${l.id}">Match</button><button class="b" data-a="rec-book" data-id="${l.id}">Add to books</button>`}<button class="b d" data-a="rec-del-line" data-id="${l.id}">Delete</button></span></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">No statement lines for this month.</td></tr>';
 const bookRows=z.show.map(i=>`<tr><td>${i.date}</td><td>${esc(i.desc)}</td><td>${catSel(i)}</td><td class="n">${i.amt<0?money(-i.amt):''}</td><td class="n">${i.amt>0?money(i.amt):''}</td>${cash?'':`<td>${z.out.includes(i.key)?(i.chq?'<span class="pill Pending">Cheque not cashed</span>':'<span class="pill Pending">Not on statement</span>'):'<span class="pill Paid">On statement</span>'}</td>`}<td class="n">${i.src==='entry'?`<button class="b d" data-a="rec-del-entry" data-id="${i.id}">Delete</button>`:(i.chq&&z.out.includes(i.key)?`<button class="b" data-a="chq-cash" data-id="${i.pid}">Cheque cashed</button>`:'')}</td></tr>`).join('')||`<tr><td colspan="7" class="empty">No payments from this account in ${m}.</td></tr>`;
 const rec=cash?rr('Balance per books',z.book)+rr('Cash counted',z.close)+rr('Difference',z.diff,1):rr('Balance per bank statement',z.close)+rr('Less: cheques issued, not yet cashed',z.close===null?null:-z.chq)+rr('Less: other payments not yet on the statement',z.close===null?null:-(z.unp-z.chq))+rr('Add: deposits not yet on the statement',z.close===null?null:z.dit)+rr('Adjusted bank balance',z.bankAdj,1)+rr('Balance per books',z.book)+rr('Add: statement credits not in books',z.sc)+rr('Less: statement debits not in books',-z.sd)+rr('Adjusted book balance',z.bookAdj,1)+rr('Difference',z.diff,1);
 return `<div class="top"><div><h2>Bank reconciliation</h2><div class="sub">Each bank account and cash is reconciled on its own</div></div><div class="row"><select data-a="rec-acct" style="width:auto">${ACCTS.map(x=>`<option ${x===a?'selected':''}>${esc(x)}</option>`).join('')}</select>${monthPick()}</div></div>
 <div class="strip"><div><span>Opening balance, books</span>${inp('open',z.open)}</div><div><b>${money(z.mov)}</b><span>Movement in ${m}</span></div><div><b>${money(z.book)}</b><span>Balance per books</span></div><div><span>${cash?'Cash counted':'Statement closing balance'}</span>${inp('close',z.close)}</div><div><b>${stat}</b></div></div>
 <div class="cols"><section>${cash?'':`<div class="top" style="margin-bottom:8px"><h3 class="sec" style="margin:0">Bank statement</h3><div class="row"><button class="b" data-a="rec-import">Import statement</button><button class="b" data-a="rec-line-add">Add line</button><button class="b p" data-a="rec-auto">Auto-match</button></div></div><div class="wrap" style="margin-bottom:28px"><table><thead><tr><th>Date</th><th>Description</th><th class="n">Debit</th><th class="n">Credit</th><th>Status</th><th></th></tr></thead><tbody>${stmtRows}</tbody></table></div>`}<div class="top" style="margin-bottom:8px"><h3 class="sec" style="margin:0">Books for this account</h3><span class="row"><button class="b" data-a="rec-rcpt">Paste receipts from ERP</button><button class="b p" data-a="rec-entry-add">Record entry</button></span></div><div class="wrap"><table><thead><tr><th>Date</th><th>Item</th><th>Category</th><th class="n">Money out</th><th class="n">Money in</th>${cash?'':'<th>Statement</th>'}<th></th></tr></thead><tbody>${bookRows}</tbody></table></div></section><aside><h3 class="sec">Reconciliation statement, ${mlabel(m)}</h3><div class="wrap"><table style="min-width:0"><tbody>${rec}</tbody></table></div></aside></div>`}

let SEL={bills:[],pays:[],pr:[]},BULK=[],DLG_IDS=[];
function months(d){const q=String(d).split('-');return +q[0]*12+(+q[1]-1)}
function detectEvery(dues){const ms=[...new Set(dues.map(months))].sort((a,b)=>a-b);const c={};for(let i=1;i<ms.length;i++){const g=ms[i]-ms[i-1];if([1,3,6,12].includes(g))c[g]=(c[g]||0)+1}const k=Object.keys(c).sort((a,b)=>c[b]-c[a]||a-b)[0];return k?+k:0}
function refreshFreq(k,name){const f=S.freq[k];if(f&&f.manual)return;const e=detectEvery(S.hist.filter(h=>h.k===k).map(h=>h.due));if(e)S.freq[k]={name,every:e,manual:false};else if(f)delete S.freq[k]}
function hist(o){const n=o.supplier;if(!n||!o.due)return;const k=nk(n);if(S.hist.some(h=>h.k===k&&h.inv===(o.inv||'')&&h.due===o.due))return;S.hist.push({k,name:n,due:o.due,amt:Number(o.amt)||0,inv:o.inv||''});refreshFreq(k,n)}
function setFreq(name,label){const m={Monthly:1,Quarterly:3,'Half-yearly':6,Yearly:12,'One-time':0};S.freq[nk(name)]={name,every:m[label]||0,manual:true}}
function saveBill(d){const{freq,...r}=d;S.bills.push({id:uid(),desc:PENDESC,...r});PENDESC='';hist(r);if(freq&&freq!=='Auto')setFreq(r.supplier,freq)}
function fq(b){const f=S.freq[nk(b.supplier)];return f&&f.every?`<div class="sub">Billed ${({1:'monthly',3:'quarterly',6:'half-yearly',12:'yearly'})[f.every]}${f.manual?'':' (detected)'}</div>`:''}
function expected(){const out=[],cur=months(today);Object.keys(S.freq||{}).forEach(k=>{const f=S.freq[k];if(!f.every)return;const hs=(S.hist||[]).filter(h=>h.k===k).sort((a,b)=>a.due.localeCompare(b.due));if(!hs.length)return;const last=hs[hs.length-1],nm=months(last.due)+f.every;if(nm>cur)return;const y=Math.floor(nm/12),mo=nm%12+1,dim=new Date(Date.UTC(y,mo,0)).getUTCDate(),day=Math.min(+last.due.slice(8,10),dim);out.push({k,name:f.name,every:f.every,due:y+'-'+p2(mo)+'-'+p2(day),amt:last.amt,late:cur-nm,last:last.due})});return out.sort((a,b)=>a.due.localeCompare(b.due))}
function expSec(){const L=expected();if(!L.length)return '';const fl={1:'Monthly',3:'Quarterly',6:'Half-yearly',12:'Yearly'};
 return `<h3 class="sec warn">Recurring invoices not booked yet (${L.length})</h3><div class="wrap" style="margin-bottom:28px"><table><thead><tr><th>Supplier</th><th>Expected</th><th class="n">Last amount</th><th></th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.name)}<div class="sub">${fl[x.every]}, last invoice due ${x.last}</div></td><td>${x.due}</td><td class="n">${money(x.amt)}</td><td class="n"><span class="row" style="justify-content:flex-end"><button class="b p" data-a="book-exp" data-k="${esc(x.k)}">Book invoice</button><button class="b" data-a="skip-exp" data-k="${esc(x.k)}">Skip</button></span></td></tr>`).join('')}</tbody></table></div>`}
function recModal(){const F=S.freq||{},ks=Object.keys(F),fl={0:'Not tracked',1:'Monthly',3:'Quarterly',6:'Half-yearly',12:'Yearly'};
 open(`<h3>Recurring suppliers</h3>${ks.length?`<table style="min-width:0"><tbody>${ks.map(k=>{const f=F[k];return `<tr><td>${esc(f.name)}</td><td class="n"><select data-a="rec-set" data-k="${esc(k)}" style="width:auto"><option value="auto">Auto-detect</option>${[1,3,6,12,0].map(v=>`<option value="${v}" ${f.manual&&f.every===v?'selected':''}>${fl[v]}</option>`).join('')}</select></td></tr>`}).join('')}</tbody></table>`:'<div class="empty">No recurring suppliers yet.</div>'}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b p" data-a="shut">Done</button></div>`)}
function dateDialog(ids){const L=ids.map(id=>find('pays',id)).filter(p=>p&&p.st==='Pending');if(!L.length){toast('Only Pending payments can be moved to a new date.');return}DLG_IDS=L.map(p=>p.id);
 open(`<h3>Change date for ${L.length} payment${L.length>1?'s':''}</h3><label>New payment date<input type="date" id="nd" value="${addDays(today,1)}"></label><div class="row" style="justify-content:flex-end"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="nd-go">Change date</button></div>`)}
function selBar(k,acts){const n=SEL[k].filter(id=>S[k].some(x=>x.id===id)).length;if(!n)return '';return `<div class="bar"><b>${n} selected</b>${acts.map(a=>`<button class="b ${a[2]||''}" data-a="bulk" data-k="${k}" data-op="${a[0]}">${a[1]}</button>`).join('')}<button class="b" data-a="sel-clear" data-k="${k}">Clear</button></div>`}
const FLT={bills:{q:'',from:'',to:''},pays:{q:'',from:'',to:''},pr:{q:'',from:'',to:''},petty:{q:'',from:'',to:''}};
const hasFlt=k=>{const f=FLT[k];return !!(f&&(f.q.trim()||f.from||f.to))};
const inRange=(d,fr,to)=>{const x=String(d||'').slice(0,10);if(!x&&(fr||to))return false;if(fr&&x<fr)return false;if(to&&x>to)return false;return true};
const matchQ=(q,vals)=>{const t=String(q||'').trim().toLowerCase();if(!t)return true;const h=vals.filter(v=>v!==undefined&&v!==null&&v!=='').join(' ').toLowerCase();return t.split(/\s+/).every(w=>h.includes(w))};
function fltBar(k,ph,shown,total){const f=FLT[k],act=hasFlt(k);return `<div class="fbar"><div class="fg grow"><label class="fl">Search details</label><input type="search" data-flt="${k}" data-fk="q" value="${esc(f.q)}" placeholder="${esc(ph)}" autocomplete="off"></div><div class="fg"><label class="fl">From date</label><input type="date" data-flt="${k}" data-fk="from" value="${esc(f.from)}"></div><div class="fg"><label class="fl">To date</label><input type="date" data-flt="${k}" data-fk="to" value="${esc(f.to)}"></div>${act?`<button type="button" class="b" data-a="flt-clr" data-k="${k}">Clear filters</button>`:''}<span class="fcnt">${act?`Showing ${shown} of ${total}`:`${shown} item${shown===1?'':'s'}`}</span></div>`}
function renderKeepFocus(){const el=document.activeElement,flt=el&&el.dataset?el.dataset.flt:null,fk=el&&el.dataset?el.dataset.fk:null,ss=el&&typeof el.selectionStart==='number'?el.selectionStart:null,se=el&&typeof el.selectionEnd==='number'?el.selectionEnd:null;render();if(flt&&fk){const n=document.querySelector(`[data-flt="${flt}"][data-fk="${fk}"]`);if(n){n.focus();try{if(ss!==null&&se!==null)n.setSelectionRange(ss,se)}catch(e){}}}}
function filtBills(){const f=FLT.bills;return S.bills.filter(b=>{if(!inRange(b.due,f.from,f.to))return false;const qb=bd(b);return matchQ(f.q,[b.supplier,b.inv,b.desc,b.cat,b.dedType,eff(b),b.status,b.due,b.amt,bal(b),qb.bank,qb.branch,qb.acc])}).sort((a,b)=>a.due.localeCompare(b.due))}
function filtPays(){const f=FLT.pays;return S.pays.filter(p=>{if(!inRange(p.date,f.from,f.to))return false;const qb=bd(p);return matchQ(f.q,[p.payee,p.ref,p.method,p.chq,p.from,p.cat,p.st||'Paid',p.date,p.amt,qb.bank,qb.branch,qb.acc])}).sort((a,b)=>b.date.localeCompare(a.date))}
function filtPr(){const f=FLT.pr,act=hasFlt('pr'),src=(act||PCALL)?S.pr:S.pr.filter(p=>p.month===S.month);return src.filter(p=>{const dd=prDue(p),md=p.month+'-01',me=eomDate(p.month,0,false);const okDate=!f.from&&!f.to?true:(dd?inRange(dd,f.from,f.to):((!f.from||me>=f.from)&&(!f.to||md<=f.to)));if(!okDate)return false;const qb=bd({payee:p.name,bank:p.bank,branch:p.branch,acc:p.acc});return matchQ(f.q,[p.name,p.nic,p.empno,p.kind,p.from,p.month,dd,p.amt,qb.bank,qb.branch,qb.acc])})}
function visIds(k){return k==='bills'?filtBills().map(b=>b.id):k==='pays'?filtPays().map(p=>p.id):k==='pr'?filtPr().map(p=>p.id):S[k].map(x=>x.id)}
function allSel(k){const v=visIds(k);return v.length&&v.every(id=>SEL[k].includes(id))?'checked':''}
function settle(p){p.st='Paid';const bl=p.bill&&find('bills',p.bill);if(bl&&paidOf(bl)>=netPayable(bl)-0.005)S.bills=S.bills.filter(x=>x.id!==bl.id)}
function bulkPay(items,withLine){BULK=items;if(!items.length){toast('Nothing to pay.');return}
 open(`<h3>Add ${items.length} payment${items.length>1?'s':''}</h3><label>Date<input type="date" id="bd" value="${today}"></label><label>Paid from<select id="bf">${withLine?'<option value="">Account on each line</option>':''}${ACCTS.map(a=>`<option>${esc(a)}</option>`).join('')}</select></label><div class="row" style="justify-content:flex-end"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="bulk-go">Add payments</button></div>`)}
function bulkOp(k,op,ids){
 if(k==='pays'){
  if(op==='paid'){ids.forEach(id=>{const p=find('pays',id);if(p&&p.st==='Pending')settle(p)})}
  else if(op==='date'){dateDialog(ids);return}
  else if(op==='cat'){catDialog(ids);return}
  else if(op==='reject'){ids.forEach(id=>{const p=find('pays',id);if(p&&p.st==='Pending')S.pays=S.pays.filter(x=>x.id!==id)})}
  else if(op==='delete'){ids.forEach(id=>{S.pays=S.pays.filter(x=>x.id!==id)})}
 }else if(k==='bills'){
  if(op==='pay'){bulkPay(ids.map(id=>find('bills',id)).filter(b=>b&&b.status!=='Paid').map(b=>({payee:b.supplier,ref:b.inv,amt:r2(bal(b)-pendOf(b)),...bd(b),bill:b.id,cat:b.cat||supCat(b.supplier)})).filter(i=>i.amt>0.005),false);return}
  if(op==='delete')S.bills=S.bills.filter(b=>!ids.includes(b.id))
 }else if(k==='pr'){
  if(op==='pay'){const items=ids.map(id=>find('pr',id)).filter(Boolean).map(p=>{const key=p.kind==='Statutory'?p.key:p.kind==='Salary'?'PR-'+p.month+'-SAL':'';const bill=key?S.bills.find(b=>b.inv===key):null;if(key&&!bill&&S.keys&&S.keys[key])return null;const got=S.pays.filter(x=>x.pr===p.id).reduce((a,x)=>a+x.amt,0);const rem=r2(p.amt-got);if(rem<=0.005)return null;const py=p.kind==='Salary'?p.name:(bill?bill.supplier:p.name);return{payee:py,ref:p.kind==='Salary'?('PR-'+p.month+'-'+(p.empno||p.name)):(key||p.name),amt:rem,...bd({payee:py,bank:p.bank,branch:p.branch,acc:p.acc}),bill:bill?bill.id:undefined,pr:p.id,from:p.from,cat:payCat(p)}}).filter(Boolean);bulkPay(items,true);return}
  if(op==='delete')S.pr=S.pr.filter(p=>!ids.includes(p.id))
 }
 SEL[k]=[];render()}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),5000)}
let PENDESC='';
function loadJS(u){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function pdfLib(){const B='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';if(!window.pdfjsLib)await loadJS(B+'pdf.min.js');const G=window.pdfjsLib.GlobalWorkerOptions;if(!/^blob:/.test(G.workerSrc||'')){try{const r=await fetch(B+'pdf.worker.min.js');if(!r.ok)throw 0;G.workerSrc=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'}))}catch(e){await loadJS(B+'pdf.worker.min.js');G.workerSrc=B+'pdf.worker.min.js'}}}
const rowTxt=r=>{r=r.filter(t=>t.str.trim()).sort((a,b)=>a.transform[4]-b.transform[4]);let s='',p=null;r.forEach(t=>{if(p){const g=t.transform[4]-(p.transform[4]+p.width);s+=g>(p.height||10)*1.2?'  ':g>1?' ':''}s+=t.str.trim();p=t});return s};
async function pdfText(file){await pdfLib();const doc=await window.pdfjsLib.getDocument({data:await file.arrayBuffer(),verbosity:0}).promise,out=[];
 for(let i=1;i<=doc.numPages;i++){const c=await(await doc.getPage(i)).getTextContent(),rows={};c.items.forEach(t=>{const y=Math.round(t.transform[5]/3);(rows[y]=rows[y]||[]).push(t)});
  Object.keys(rows).map(Number).sort((a,b)=>b-a).forEach(y=>out.push(rowTxt(rows[y])))}return out.join('\n')}
function applyInv(o){const set=(k,v)=>{const el=$('#f [name='+k+']');if(el&&v)el.value=v};set('supplier',o.supplier);const se=$('#f [name=supplier]');if(se)se.dispatchEvent(new Event('input',{bubbles:true}));['inv','due','amt','bank','branch','acc'].forEach(k=>set(k,o[k]));const kb=o.supplier?bankOf(o.supplier):{};const dup=!!(o.supplier&&o.inv&&S.bills.some(b=>b.inv===o.inv&&nk(b.supplier)===nk(o.supplier)));return{known:kb.acc||kb.bank,name:kb.name||o.supplier,dup}}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function dparse(s){s=String(s||'');let m=s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);if(m)return m[1]+'-'+p2(m[2])+'-'+p2(m[3]);
 m=s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m)return m[3]+'-'+p2(m[2])+'-'+p2(m[1]);
 m=s.match(/(\d{1,2})(?:st|nd|rd|th)?[ \-]+([A-Za-z]{3})[a-z]*\.?,?[ \-]+(\d{4})/);if(m&&MON[m[2].toLowerCase()])return m[3]+'-'+p2(MON[m[2].toLowerCase()])+'-'+p2(m[1]);
 m=s.match(/([A-Za-z]{3})[a-z]*\.? +(\d{1,2})(?:st|nd|rd|th)?,? +(\d{4})/);if(m&&MON[m[1].toLowerCase()])return m[3]+'-'+p2(MON[m[1].toLowerCase()])+'-'+p2(m[2]);return''}
function parseInvText(t){
 const R=String(t).split('\n').map(x=>x.trim()).filter(Boolean),L=R.map(x=>x.replace(/\s+/g,' ')),all=L.join('\n'),o={},norm=s=>String(s||'').toLowerCase().replace(/private/g,'pvt').replace(/limited/g,'ltd').replace(/[^a-z0-9]/g,''),na=norm(all);
 const known=[...new Set([...S.bills.map(b=>b.supplier),...S.pays.map(p=>p.payee),...Object.values(S.banks||{}).map(b=>b.name),...(S.hist||[]).map(h=>h.name)].filter(x=>x&&norm(x).length>3&&!/job\s*envoy/i.test(x)))].sort((a,b)=>b.length-a.length);
 const lab=all.match(/(?:supplier(?:\s*name)?|vendor(?:\s*name)?|payee|bill(?:ed)?\s*(?:from|by)|sold\s*by|pay\s*to|from)\s*[:\-]\s*([^\n;,|]+)/i);
 const suf=/(\bpvt\b|\bltd\b|\blimited\b|\bplc\b|\bprivate\b|\bllc\b|\binc\b|\bcompany\b|\bholdings\b|\benterprises\b)/i;
 const ok=x=>x.length>=3&&x.length<=70&&/[A-Za-z]{3}/.test(x)&&!/job\s*envoy|bill to|customer|attention|invoice|receipt/i.test(x);
 const cand=R.slice(0,30).flatMap(l=>l.split(/\s{2,}/).map(x=>x.trim())).filter(ok).find(x=>suf.test(x))||'';
 const kn=known.find(n=>{const k=norm(n);return k.length>=4&&na.includes(k)})||'';
 o.supplier=kn||(lab?lab[1].trim():'')||cand||'';
 const invM=all.match(/(?:invoice|inv|bill|document|doc)\s*(?:no|number|#)\.?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\/\-]{2,})/i)||all.match(/\b([A-Z]{2,6}[\-\/]\d{3,}(?:[\-\/]\d+)*)\b/);
 if(invM)o.inv=invM[1];
 const dueM=all.match(/\b(?:due(?:\s*date)?|payment\s*due|pay\s*by)\s*[:\-]?\s*([^\n]+)/i);
 if(dueM)o.due=dparse(dueM[1]);
 const all$=(all.match(/\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2}/g)||[]).map(v=>parseFloat(v.replace(/,/g,'')));
 if(all$.length)o.amt=Math.max(...all$);
 const bkM=all.match(/\bbank(?:\s*name)?\s*[:\-]\s*([^\n,;|]+)/i),brM=all.match(/\bbranch\s*[:\-]\s*([^\n,;|]+)/i),acM=all.match(/\b(?:a\/c|acc(?:ount)?)\s*(?:no|number|#)?\.?\s*[:\-]?\s*(\d[\d\- ]{5,}\d)/i);
 if(bkM)o.bank=bkM[1].trim();if(brM)o.branch=brM[1].trim();if(acM)o.acc=acM[1].replace(/[\s\-]/g,'');
 return o;
}
function payFill(o){const set=(k,v)=>{const el=$('#f [name='+k+']');if(el&&v!==undefined&&v!=='')el.value=v};
 const bl=S.bills.find(b=>o.inv&&b.inv===o.inv&&(!o.supplier||nk(b.supplier)===nk(o.supplier)))||S.bills.find(b=>o.inv&&b.inv===o.inv);
 set('payee',bl?bl.supplier:o.supplier);const pe=$('#f [name=payee]');if(pe)pe.dispatchEvent(new Event('input',{bubbles:true}));
 set('ref',o.inv);set('amt',bl?bal(bl):o.amt);if(bl&&bl.cat)set('cat',bl.cat);['bank','branch','acc'].forEach(k=>set(k,o[k]));const hb=$('#f [name=bill]');if(hb)hb.value=bl?bl.id:'';return bl}
function payBox(){const f=$('#f');if(!f)return;const hb=document.createElement('input');hb.type='hidden';hb.name='bill';f.appendChild(hb);
 const w=document.createElement('label');w.innerHTML='Paste payment/invoice details or upload invoice PDF<textarea id="pb" rows="2"></textarea><input type="file" id="pbf" accept="application/pdf"><span class="sub" id="pbm"></span>';f.insertBefore(w,f.firstChild);
 const msg=(o,bl)=>{$('#pbm').textContent=o.supplier||bl?'Payee found: '+(bl?bl.supplier:o.supplier)+(bl?'. Matched invoice '+bl.inv+', balance '+money(bal(bl))+'.':'. No matching invoice in Payables.'):'Could not find a payee.'};
 $('#pb').addEventListener('input',e=>{const v=e.target.value.trim();if(!v)return;const only=S.bills.find(b=>b.inv.toLowerCase()===v.toLowerCase());const o=only?{inv:only.inv,supplier:only.supplier}:(parseERP(v)[0]?detect(v):parseInvText(v));msg(o,payFill(o))});
 $('#pbf').addEventListener('change',async e=>{const fl=e.target.files[0];if(!fl)return;$('#pbm').textContent='Reading...';let t='';try{t=await pdfText(fl)}catch(x){}const o=parseInvText(t);msg(o,payFill(o))})}
function initUpload(){$('#af').addEventListener('change',async e=>{const file=e.target.files[0];const m=$('#afm');if(!file)return;m.textContent='Reading the invoice...';
 try{if(/pdf/i.test(file.type)||/\.pdf$/i.test(file.name)){let t='';try{t=await pdfText(file)}catch(e){}if(!t.trim()){m.textContent='No selectable text found. Paste invoice text below.';return}
  const o=parseInvText(t),a=applyInv(o);m.textContent='Detected: '+(o.supplier||'no supplier')+(o.inv?', '+o.inv:'')+(o.amt?', '+money(o.amt):'')+(a.known?' (bank details auto-filled)':'')+(a.dup?' — already in Payables':'');return}
  m.textContent='Upload a PDF with selectable text or paste details below.'}
 catch(x){m.textContent='Could not read this invoice.'}})}
function autoBox(){const f=$('#f');if(!f)return;const w=document.createElement('label');w.innerHTML='Paste invoice details to auto-fill<textarea id="ab" rows="3"></textarea><span class="sub" id="am"></span>';f.insertBefore(w,f.firstChild);const u=document.createElement('label');u.innerHTML='Upload invoice PDF to auto-read<input type="file" id="af" accept="application/pdf"><span class="sub" id="afm"></span>';f.insertBefore(u,f.firstChild);initUpload();
 $('#ab').addEventListener('input',e=>{const tv=e.target.value,pe=parseERP(tv)[0]?detect(tv):{},pp=parseInvText(tv),o={...pe};Object.keys(pp).forEach(k=>{if(pp[k]!==''&&pp[k]!==undefined)o[k]=pp[k]});const a=applyInv(o);$('#am').textContent='Detected: '+(o.supplier||'no supplier')+(o.inv?', '+o.inv:'')+(o.amt?', '+money(o.amt):'')+(a.dup?' — already in Payables':'')})}
function names(){return[...new Set([...S.bills.map(b=>b.supplier),...S.pays.map(p=>p.payee),...Object.values(S.banks||{}).map(b=>b.name)].filter(Boolean))]}
[...S.bills,...S.pays].forEach(learn);S.bills=S.bills.filter(b=>b.status!=='Paid');S.bills.forEach(hist);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!save.w){save.w=1;toast('Could not save in this browser. Use Backup and restore.')}}};
const eff=b=>b.status!=='Paid'&&b.due<today?'Overdue':b.status;
const paidOf=b=>S.pays.filter(p=>p.bill===b.id&&p.st!=='Pending').reduce((x,p)=>x+Number(p.amt||0),0);
const pendOf=b=>S.pays.filter(p=>p.bill===b.id&&p.st==='Pending').reduce((x,p)=>x+Number(p.amt||0),0);
const bal=b=>b.status==='Paid'?0:Math.max(0,netPayable(b)-paidOf(b));
const bsum=a=>a.reduce((x,b)=>x+bal(b),0);
const bk=o=>{const b=bd(o);return (b.bank||b.acc||b.branch)?`<div class="sub">${esc([b.bank,b.branch&&('Branch: '+b.branch),b.acc&&('A/C '+b.acc)].filter(Boolean).join(', '))}</div>`:''};
let view='dash';
const VIEWS=[['dash','Dashboard'],['cf','Actual cash flow'],['bcf','Budget cash flow'],['cmp','Budget vs Actual'],['ps','Payables summary'],['bills','Payables'],['pays','Payments'],['pr','Payroll'],['bank','Bank'],['rec','Bank reconciliation'],['petty','Petty cash'],['cats','Categories']];
const IC={"bank":'<path d="M3 10l9-6 9 6M4 10v8M10 10v8M14 10v8M20 10v8M2 20h20"/>',"cf":'<path d="M3 20h18M6 16v-5M11 16V6M16 16v-8"/>',"bcf":'<path d="M4 19h16M7 15V9m5 6V5m5 10v-4"/>',"cmp":'<path d="M3 12h18M8 7l-4 5 4 5M16 7l4 5-4 5"/>',"ps":'<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>',"dash":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/>","bills":"<path d=\"M6 3h9l4 4v14H6z\"/><path d=\"M9 12h7M9 16h7\"/>","pays":"<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M3 10h18\"/>","pr":"<circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6\"/><circle cx=\"17\" cy=\"9\" r=\"2.4\"/><path d=\"M17 14c2.6 0 4 2 4 5\"/>","rec":"<path d=\"M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18\"/>","petty":"<path d=\"M4 7h14a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 7V6a2 2 0 012-2h10\"/><circle cx=\"16\" cy=\"13.5\" r=\"1.2\"/>","cats":"<path d=\"M3 12V4h8l10 10-8 8z\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.3\"/>","theme":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3\"/>","backup":"<path d=\"M12 4v11M7 10l5 5 5-5M4 20h16\"/>"};
const ico=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
function renderNav(){$('#nav').innerHTML='<div class="brand"><span class="mk">JE</span><span class="lb"><b>JobEnvoy Finance</b><small>Payments operations · LKR</small></span></div>'+VIEWS.map(v=>`<button data-v="${v[0]}" class="${view===v[0]?'on':''}" title="${v[1]}">${ico(v[0])}<span class="lb">${v[1]}</span></button>`).join('')+'<span class="sp"></span><button data-a="theme" title="Theme">'+ico('theme')+'<span class="lb">Theme: '+(document.documentElement.dataset.theme||'auto')+'</span></button><button data-a="backup" title="Backup and restore">'+ico('backup')+'<span class="lb">Backup and restore</span></button>'}
const monthPick=()=>`<input type="month" value="${S.month}" data-a="month" aria-label="Month">`;

function dashOv(){
 const m=S.month,open=S.bills.filter(b=>b.status!=='Paid'),od=open.filter(b=>b.due<today);
 const paid=S.pays.filter(p=>p.date.startsWith(m)&&p.st!=='Pending'),pr=S.pr.filter(p=>p.month===m);
 const soon=open.filter(b=>b.due<=addDays(today,30)).sort((a,b)=>a.due.localeCompare(b.due));
 return `<div class="top"><div><h2>Dashboard</h2><div class="sub">Where payments stand for the selected month</div></div><div class="row">${monthPick()}</div></div>
 <div class="strip"><div><b>${money(bsum(open))}</b><span>Outstanding payables (${open.length})</span></div><div><b class="${od.length?'bad':''}">${money(bsum(od))}</b><span>Overdue (${od.length})</span></div><div><b>${money(sum(paid))}</b><span>Paid in ${m}</span></div><div><b>${money(sum(pr))}</b><span>Payroll payable in ${m}</span></div></div>
 <div class="cols"><section>${expSec()}<h3 class="sec">Due within 30 days or overdue</h3>
 <div class="wrap"><table><thead><tr><th>Supplier</th><th>Invoice</th><th>Due</th><th>Status</th><th class="n">Amount</th></tr></thead><tbody>${soon.map(b=>`<tr><td>${esc(b.supplier)}</td><td>${esc(b.inv)}</td><td>${b.due}</td><td><span class="pill ${eff(b)}">${eff(b)}</span></td><td class="n">${money(bal(b))}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Nothing due. Add supplier invoices under Payables.</td></tr>'}</tbody></table></div></section><aside>${dashSide()}</aside></div>`}

function bills(){
 const rows=filtBills();
 return `<div class="top"><div><h2>Payables</h2><div class="sub">Supplier invoices and IRD statutory liabilities (WHT &amp; quarterly Stamp duty)</div></div><div class="row"><button class="b" data-a="recurring">Recurring suppliers</button><button class="b" data-a="paste-erp">Paste from ERP</button><button class="b p" data-a="add-bill">Add invoice</button></div></div>${fltBar('bills','Search supplier, invoice, description, bank, category, deduction, status, amount',rows.length,S.bills.length)}${selBar('bills',[['pay','Add payment','p'],['delete','Delete','d']])}
 <div class="wrap"><table><thead><tr><th style="width:34px"><input type="checkbox" data-a="sel-all" data-k="bills" ${allSel('bills')} aria-label="Select all"></th><th>Supplier</th><th>Invoice</th><th>Invoice date</th><th>Due</th><th>Status</th><th class="n">Gross</th><th class="n">Deduction</th><th class="n">Net payable</th><th class="n">Paid</th><th class="n">Balance</th><th></th></tr></thead><tbody>${rows.map(b=>`<tr><td><input type="checkbox" data-a="sel" data-k="bills" data-id="${b.id}" ${SEL.bills.includes(b.id)?'checked':''} aria-label="Select"></td><td>${esc(b.supplier)}${b.desc?`<div class="sub">${esc(b.desc)}</div>`:''}${bk(b)}${fq(b)}${S.pays.some(p=>p.bill===b.id&&p.st==='Pending')?'<div class="sub warn">Payment waiting to be marked paid</div>':''}</td><td>${esc(b.inv)}</td><td>${b.idate||''}</td><td>${b.due}</td><td><span class="pill ${eff(b)}">${eff(b)}</span></td><td class="n">${money(b.amt)}</td><td class="n">${b.dedType&&b.dedType!=='None'&&b.dedAmt?`<span class="sub">${esc(b.dedType)}:</span> ${money(b.dedAmt)}`:'-'}</td><td class="n">${money(netPayable(b))}</td><td class="n">${money(paidOf(b))}</td><td class="n"><b>${money(bal(b))}</b></td><td class="n"><span class="row" style="justify-content:flex-end">${b.status==='Paid'?'':`<button class="b p" data-a="pay-bill" data-id="${b.id}">Add payment</button>`}<button class="b" data-a="edit-bill" data-id="${b.id}">Edit</button><button class="b d" data-a="del" data-k="bills" data-id="${b.id}">Delete</button></span></td></tr>`).join('')||`<tr><td colspan="12" class="empty">${hasFlt('bills')?'No invoices match the current search or date range.':'No invoices yet. Add the first one.'}</td></tr>`}</tbody><tfoot><tr><td colspan="10">${hasFlt('bills')?'Filtered outstanding balance':'Outstanding balance'}</td><td class="n">${money(bsum(rows))}</td><td></td></tr></tfoot></table></div>
 ${irdSectionHtml()}`}

function pays(){
 const rows=filtPays();
 return `<div class="top"><div><h2>Payments</h2><div class="sub">Every payment made, newest first</div></div><div class="row"><button class="b" data-a="paste-erp-pay">Paste from ERP</button><button class="b p" data-a="add-pay">Record payment</button></div></div>${fltBar('pays','Search payee, reference, method, cheque no, account, category, status, amount',rows.length,S.pays.length)}${selBar('pays',[['paid','Paid','p'],['date','Change date'],['cat','Set category'],['reject','Reject','d'],['delete','Delete','d']])}
 <div class="wrap"><table><thead><tr><th style="width:34px"><input type="checkbox" data-a="sel-all" data-k="pays" ${allSel('pays')} aria-label="Select all"></th><th>Date</th><th>Payee</th><th>Reference</th><th>Method</th><th>Paid from</th><th class="n">Amount</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td><input type="checkbox" data-a="sel" data-k="pays" data-id="${p.id}" ${SEL.pays.includes(p.id)?'checked':''} aria-label="Select"></td><td>${p.date}</td><td>${esc(p.payee)}${bk(p)}${p.cat?`<div class="sub">${esc(p.cat)}</div>`:''}</td><td>${esc(p.ref)}</td><td>${esc(p.method)}${p.chq?`<div class="sub">No. ${esc(p.chq)}</div>`:''}</td><td>${esc(p.from||'-')}</td><td class="n">${money(p.amt)}</td><td class="n"><span class="row" style="justify-content:flex-end">${p.st==='Pending'?`<span class="pill Pending">Pending</span><button class="b p" data-a="mark-paid" data-id="${p.id}">Paid</button><button class="b d" data-a="reject" data-id="${p.id}">Reject</button>`:`<span class="pill Paid">Paid</span><button class="b d" data-a="del" data-k="pays" data-id="${p.id}">Delete</button>`}</span></td></tr>`).join('')||`<tr><td colspan="8" class="empty">No payments recorded yet.</td></tr>`}</tbody><tfoot><tr><td colspan="6">Total paid</td><td class="n">${money(sum(rows.filter(p=>p.st!=='Pending')))}</td><td></td></tr></tfoot></table></div>`}

function pr(){
 const m=S.month,act=hasFlt('pr'),rows=filtPr(),base=(act||PCALL)?S.pr.length:S.pr.filter(p=>p.month===m).length;
 return `<div class="top"><div><h2>Payroll</h2><div class="sub">Salaries and payroll costs. Stamp duty is rolled up quarterly into Payables.</div></div><div class="row">${monthPick()}<label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="pc-all" ${PCALL?'checked':''}> All months</label><button class="b" data-a="import-pr">Import payroll</button><button class="b" data-a="pay-all-sal">Add all salary payments</button><button class="b p" data-a="add-pr">Add line</button></div></div>${fltBar('pr','Search name, NIC, emp no, type, account, bank (searches all months when active)',rows.length,base)}${selBar('pr',[['pay','Add payment','p'],['delete','Delete','d']])}
 ${(t=>`<div class="strip"><div><b>${money(t.a)}</b><span>${act?'Filtered payroll total':PCALL?'Total payroll (all months)':'Total payroll, '+mlabel(m)}</span></div><div><b class="ok">${money(t.p)}</b><span>Paid</span></div><div><b class="${t.a-t.p>0.005?'warn':'ok'}">${money(Math.max(0,t.a-t.p))}</b><span>Balance to pay</span></div></div>`)(prTot(rows))}
 <div class="wrap"><table><thead><tr><th style="width:34px"><input type="checkbox" data-a="sel-all" data-k="pr" ${allSel('pr')} aria-label="Select all"></th><th>Name or item</th><th>Type</th><th>Paid from</th><th class="n">Amount</th><th class="n">Paid</th><th class="n">Balance</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td><input type="checkbox" data-a="sel" data-k="pr" data-id="${p.id}" ${SEL.pr.includes(p.id)?'checked':''} aria-label="Select"></td><td>${esc(p.name)}${(act||PCALL)?`<div class="sub">${mlabel(p.month)}</div>`:''}${p.nic?`<div class="sub">NIC ${esc(p.nic)}${p.empno?', employee no. '+esc(p.empno):''}</div>`:''}${bk(p)}${p.kind==='Statutory'&&prDue(p)?`<div class="sub">Due ${prDue(p)}</div>`:''}</td><td>${p.kind}</td><td>${esc(p.from||'-')}</td><td class="n">${money(p.amt)}</td><td class="n">${money(prPaid(p))}</td><td class="n ${p.amt-prPaid(p)>0.005?'warn':'ok'}">${money(Math.max(0,p.amt-prPaid(p)))}</td><td class="n"><span class="row" style="justify-content:flex-end">${prAct(p)}<button class="b d" data-a="del" data-k="pr" data-id="${p.id}">Delete</button></span></td></tr>`).join('')||`<tr><td colspan="8" class="empty">No payroll lines found.</td></tr>`}</tbody><tfoot><tr><td colspan="4">Salaries ${money(sum(rows.filter(r=>r.kind==='Salary')))}, statutory ${money(sum(rows.filter(r=>r.kind==='Statutory')))}</td><td class="n">${money(sum(rows))}</td><td class="n">${money(prTot(rows).p)}</td><td class="n">${money(Math.max(0,sum(rows)-prTot(rows).p))}</td><td></td></tr></tfoot></table></div>`}

function bankView(){
 const m=S.month,trs=[];
 ACCTS.forEach(a=>RC(a).entries.filter(e=>e.tid&&e.amt<0&&(PCALL||mOf(e.date)===m)).forEach(e=>{
  const to=ACCTS.find(b=>RC(b).entries.some(x=>x.tid===e.tid&&x.amt>0));
  trs.push({e,a,to});
 }));
 trs.sort((x,y)=>y.e.date.localeCompare(x.e.date));
 return `<div class="top"><div><h2>Bank</h2><div class="sub">Inter-bank transfers, add new bank accounts, and rename existing bank accounts</div></div><div class="row">${monthPick()}<label style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="pc-all" ${PCALL?'checked':''}> All months</label><button class="b" data-a="tr-paste">Paste transfers from ERP</button><button class="b" data-a="acct-add">Add bank account</button><button class="b p" data-a="tr-add">Bank transfer</button></div></div>
 <h3 class="sec">Bank &amp; cash accounts (${ACCTS.length})</h3>
 <div class="wrap" style="margin-bottom:24px"><table><thead><tr><th>Account name</th><th>Type</th><th>Currency</th><th class="n">Balance</th><th></th></tr></thead><tbody>${ACCTS.map(a=>{const b=acctBal(a),cash=isCash(a),usd=ccy(a)==='USD';return `<tr><td><b>${esc(a)}</b></td><td>${cash?'Cash':'Bank'}</td><td>${usd?'USD':'LKR'}</td><td class="n">${b===null?'<span class="sub">—</span>':fmtC(a,b)}</td><td class="n"><button class="b" data-a="acct-ren" data-n="${esc(a)}">Rename</button></td></tr>`}).join('')}</tbody></table></div>
 <h3 class="sec">Bank transfers${PCALL?' (all months)':', '+mlabel(m)}</h3>
 <div class="wrap"><table><thead><tr><th>Date</th><th>From</th><th>To</th><th>Details</th><th class="n">Amount</th><th></th></tr></thead><tbody>${trs.map(x=>`<tr><td>${x.e.date}</td><td>${esc(x.a)}</td><td>${esc(x.to||'')}</td><td>${esc(x.e.ref||'')}</td><td class="n">${fmtC(x.a,-x.e.amt)}</td><td class="n"><button class="b d" data-a="tr-del" data-id="${x.e.tid}">Delete</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">No bank transfers found.</td></tr>'}</tbody></table></div>`;
}

function render(){renderNav();$('#main').innerHTML={dash,bills,pays,pr,ps:psView,bank:bankView,rec:recView,petty:pettyView,cats:catsView}[view]();save()}
function open(html){$('#dlg').style.maxWidth='';$('#dlg').innerHTML=html;$('#modal').classList.add('on')}
function shut(){$('#modal').classList.remove('on')}
function form(title,fields,vals,onSave){
 open(`<h3>${title}</h3><form id="f">${fields.map(f=>`<label>${f.l}${f.o?`<select name="${f.k}">${f.o.map(o=>`<option ${vals[f.k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`:`<input name="${f.k}" ${(f.k==='supplier'||f.k==='payee')?'list="sl" autocomplete="off"':''} type="${f.t||'text'}" ${f.t==='number'?'step="0.01" min="0"':''} value="${esc(vals[f.k]??'')}" ${f.opt?'':'required'}>`}</label>`).join('')}<div class="row" style="justify-content:flex-end"><button type="button" class="b" data-a="shut">Cancel</button><button class="b p" type="submit">Save</button></div><datalist id="sl">${names().map(n=>`<option value="${esc(n)}">`).join('')}</datalist></form>`);
 $('#f').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));fields.forEach(f=>{if(f.t==='number')d[f.k]=parseFloat(d[f.k])||0});if(d.cat==='Uncategorised')d.cat='';onSave(d);learn(d);shut();render()};
 const nm=$('#f [name=supplier],#f [name=payee]');if(nm){const af=()=>{const sc=(S.sc||{})[nk(nm.value)],ce=$('#f [name=cat]');if(sc&&ce&&!ce.dataset.u&&[...ce.options].some(o=>o.value===sc))ce.value=sc;const b=bankOf(nm.value);if(!(b.bank||b.acc||b.branch))return;['bank','branch','acc'].forEach(k=>{const el=$('#f [name='+k+']');if(el&&!el.dataset.u)el.value=b[k]||''})};nm.addEventListener('input',af);nm.addEventListener('change',af);$('#f').addEventListener('input',e=>{if(['bank','branch','acc','cat'].includes(e.target.name))e.target.dataset.u=1})}
 const first=$('#f input,#f select');first&&first.focus()}

RACC=ACCTS.find(a=>!/^cash/i.test(a))||ACCTS[0];
const BF=[
 {k:'supplier',l:'Supplier'},
 {k:'inv',l:'Invoice number'},
 {k:'idate',l:'Invoice date',t:'date',opt:1},
 {k:'due',l:'Due date',t:'date'},
 {k:'amt',l:'Amount (LKR)',t:'number'},
 {k:'dedType',l:'Deduction type',o:['None','WHT','Stamp duty']},
 {k:'dedAmt',l:'Deduction amount (LKR)',t:'number',opt:1},
 {k:'status',l:'Status',o:['Pending','Approved']},
 {k:'freq',l:'Billing frequency',o:['Auto','Monthly','Quarterly','Half-yearly','Yearly','One-time']},
 {k:'cat',l:'Category (for cash flow)',get o(){return catList('out')}},
 {k:'bank',l:'Bank',opt:1},
 {k:'branch',l:'Branch',opt:1},
 {k:'acc',l:'Bank account number',opt:1}
];
const PF=[
 {k:'date',l:'Date',t:'date'},
 {k:'payee',l:'Payee'},
 {k:'ref',l:'Reference'},
 {k:'method',l:'Method',o:['Bank transfer','Cheque','Cash','Card']},
 {k:'chq',l:'Cheque number (cheque payments only)',opt:1},
 {k:'from',l:'Paid from (company account)',get o(){return ACCTS}},
 {k:'cat',l:'Category (for cash flow)',get o(){return catList('out')}},
 {k:'amt',l:'Amount (LKR)',t:'number'},
 {k:'bank',l:'Payee bank',opt:1},
 {k:'branch',l:'Payee branch',opt:1},
 {k:'acc',l:'Payee account number',opt:1}
];
const find=(k,id)=>S[k].find(x=>x.id===id);
let ERP=[];
function tsv(t){const rows=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"'&&c==='')q=true;else if(ch==='\t'){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}r.push(c);rows.push(r);return rows}
function pdate(s){s=(s||'').trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return m[3]+'-'+p2(m[1])+'-'+p2(m[2]);m=s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);if(m)return m[3]+'-'+p2(m[2])+'-'+p2(m[1]);return /^\d{4}-\d\d-\d\d$/.test(s)?s:''}
function bankFrom(cells,H){const o={};
 if(H){if(H.bank>=0)o.bank=cells[H.bank]||'';if(H.branch>=0)o.branch=cells[H.branch]||'';if(H.acc>=0)o.acc=(cells[H.acc]||'').replace(/\s+/g,'');return o}
 for(const x of cells){let m;
  if(m=x.match(/^bank(?: name)?\s*[:\-]\s*(.+)$/i))o.bank=m[1].trim();
  else if(m=x.match(/^branch\s*[:\-]\s*(.+)$/i))o.branch=m[1].trim();
  else if(m=x.match(/^(?:bank\s*)?(?:account|a\/c)(?:\s*(?:no|number|#))?\s*[:\-]?\s*(\d[\d -]{5,})$/i))o.acc=m[1].replace(/\s+/g,'');
  else if(!o.bank&&x.split(' ').length<=5&&/\b(bank|plc)\b|^(boc|hnb|ntb|ndb|nsb|dfcc|sampath|seylan|cargills|pan asia|commercial|peoples|amana)\b/i.test(x)&&!/\/[A-Z]/.test(x))o.bank=x;
  else if(!o.acc&&/^\d{8,18}$/.test(x.replace(/[\s-]/g,''))&&!/\./.test(x)&&!pdate(x))o.acc=x.replace(/[\s-]/g,'')}
 return o}
function parseERP(t){const out=[];let sup='',bkd={},H=null;const rows=/\t/.test(t)?tsv(t):t.split('\n').map(l=>l.trim().split(/\s{2,}/));
 for(const r of rows){const cells=r.map(x=>x.replace(/\s+/g,' ').trim());
  const sc=cells.find(x=>/\/SUP\//i.test(x));
  if(sc){sup=sc.replace(/^[A-Z0-9]+\/SUP\/\d+\s*-\s*/i,'').trim();bkd={}}
  const hd=cells.findIndex(x=>/^bank( name)?$/i.test(x));if(hd>=0&&cells.some(x=>/^branch$/i.test(x))){H={bank:hd,branch:cells.findIndex(x=>/^branch$/i.test(x)),acc:cells.findIndex(x=>/account|a\/c/i.test(x))};continue}
  const bf=bankFrom(cells,H);Object.keys(bf).forEach(k=>{if(bf[k])bkd[k]=bf[k]});
  const doc=cells.find(x=>/^[A-Z]{2,}\/[A-Z]{2,}\/\d+$/i.test(x)&&!/\/SUP\//i.test(x));
  if(!doc)continue;
  const dates=cells.map(pdate).filter(Boolean);
  const nums=cells.filter(x=>/^-?[\d,]+\.\d{2}$/.test(x)).map(x=>parseFloat(x.replace(/,/g,'')));
  const desc=cells.filter(x=>x.length>12&&!pdate(x)&&x!==doc&&x!==sc).sort((a,b)=>b.length-a.length)[0]||'';
  out.push({...bkd,supplier:sup,inv:doc,date:dates[0]||today,due:dates[1]||dates[0]||today,amt:nums.length?nums[nums.length-1]:0,desc})}
 return out}

document.addEventListener('click',e=>{
 if(e.target.id==='modal')return shut();
 const v=e.target.closest('[data-v]');if(v){view=v.dataset.v;if(view==='cf'){view='dash';DTAB='cf'}else if(view==='bcf'){view='dash';DTAB='bcf'}else if(view==='cmp'){view='dash';DTAB='cmp'}SEL={bills:[],pays:[],pr:[]};return render()}
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id;
 if(a==='shut')shut();
 else if(a==='add-bill'){PENDESC='';form('Add invoice',BF,{idate:today,due:today,status:'Pending',dedType:'None',dedAmt:0},saveBill);autoBox()}
 else if(a==='edit-bill'){const bl=find('bills',id);form('Edit invoice',BF,{dedType:'None',dedAmt:0,...bl},d=>{const{freq,...r}=d;Object.assign(bl,r);if(freq&&freq!=='Auto')setFreq(r.supplier,freq)})}
 else if(a==='pay-bill'){const bl=find('bills',id);form('Add payment for '+esc(bl.inv),PF,{date:today,payee:bl.supplier,ref:bl.inv,method:'Bank transfer',amt:Math.max(0,r2(bal(bl)-pendOf(bl))),cat:bl.cat||supCat(bl.supplier),...bd(bl)},d=>{S.pays.push({id:uid(),bill:bl.id,st:'Pending',...d})})}
 else if(a==='ird-pay'){const key=b.dataset.k,rem=parseFloat(b.dataset.bal)||0;form('Record IRD payment ('+key+')',[{k:'date',l:'Date',t:'date'},{k:'from',l:'Paid from',get o(){return ACCTS}},{k:'amt',l:'Amount (LKR)',t:'number'}],{date:today,amt:rem,from:ACCTS[4]||ACCTS[0]},d=>{S.irdPaid=S.irdPaid||{};S.irdPaid[key]=r2((S.irdPaid[key]||0)+d.amt);S.pays.push({id:uid(),st:'Paid',date:d.date,payee:'Inland Revenue Department',ref:key,method:'Bank transfer',from:d.from,cat:'Stamp Duty Expenses',amt:d.amt});toast('IRD payment recorded.')})}
 else if(a==='paste-erp'||a==='paste-erp-pay'){const ap=a==='paste-erp-pay';ERP=[];open(`<h3>Paste from ERP</h3><label>Add as<select id="em"><option value="bill" ${ap?'':'selected'}>Payables</option><option value="pay" ${ap?'selected':''}>Payments</option></select></label><label>Payment date<input type="date" id="ed" value="${today}"></label><label>Paid from<select id="ef">${ACCTS.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label>Pasted rows<textarea id="et" rows="6"></textarea></label><div id="ev"></div><div class="row" style="justify-content:flex-end"><button class="b" data-a="shut">Cancel</button><button class="b p" data-a="erp-go">Import rows</button></div>`)}
 else if(a==='erp-go'){const asPay=$('#em').value==='pay',d=$('#ed').value||today;let n=0;ERP.forEach(x=>{fill(x);learn(x);if(asPay){if(S.pays.some(p=>p.ref===x.inv))return;S.pays.push({id:uid(),date:d,payee:x.supplier,ref:x.inv,method:isCash($('#ef').value)?'Cash':'Bank transfer',from:$('#ef').value,amt:x.amt,bank:x.bank,branch:x.branch,acc:x.acc});const bl=S.bills.find(b=>b.inv===x.inv);if(bl)S.bills=S.bills.filter(b=>b!==bl)}else{if(S.bills.some(p=>p.inv===x.inv&&p.supplier===x.supplier))return;S.bills.push({id:uid(),supplier:x.supplier,inv:x.inv,due:x.due,amt:x.amt,status:'Pending',dedType:'None',dedAmt:0,desc:x.desc,bank:x.bank,branch:x.branch,acc:x.acc});hist(x)}n++});shut();view=asPay?'pays':'bills';render()}
 else if(a==='acct-add'){form('Add bank account',[{k:'name',l:'Account name (include (USD) for USD accounts)'}],{},d=>{const n=String(d.name||'').trim();if(!n)return;if(ACCTS.includes(n)){toast('Account already exists.');return}ACCTS.push(n);S.accts=ACCTS;toast('Added account: '+n)})}
 else if(a==='acct-ren'){const old=b.dataset.n;form('Rename account',[{k:'name',l:'New account name'}],{name:old},d=>{const n=String(d.name||'').trim();if(!n||n===old)return;if(ACCTS.includes(n)){toast('An account with that name already exists.');return}const idx=ACCTS.indexOf(old);if(idx>=0)ACCTS[idx]=n;S.accts=ACCTS;if(S.rec&&S.rec[old]){S.rec[n]=S.rec[old];delete S.rec[old]}S.pays.forEach(p=>{if(p.from===old)p.from=n});S.pr.forEach(p=>{if(p.from===old)p.from=n});if(RACC===old)RACC=n;if(PCA===old)PCA=n;if(S.payFrom===old)S.payFrom=n;toast('Renamed to '+n)})}
 else if(a==='pay-pr'){const p=find('pr',id);const key=p.kind==='Statutory'?p.key:p.kind==='Salary'?'PR-'+p.month+'-SAL':'';const bill=key?S.bills.find(b=>b.inv===key):null;const got=S.pays.filter(x=>x.pr===p.id).reduce((a,x)=>a+x.amt,0);const cash=isCash(p.from||'');const py=p.kind==='Salary'?p.name:(bill?bill.supplier:p.name);const bb=bd({payee:py,bank:p.bank,branch:p.branch,acc:p.acc});form('Add payment: '+esc(py),PF,{date:today,payee:py,ref:key||p.name,method:cash?'Cash':'Bank transfer',from:p.from||ACCTS[0],cat:payCat(p),amt:Math.max(0,r2(p.amt-got)),...bb},d=>{S.pays.push({id:uid(),st:'Pending',pr:p.id,bill:bill?bill.id:undefined,...d})})}
 else if(a==='pay-all-sal'){const m=S.month,key='PR-'+m+'-SAL',bill=S.bills.find(b=>b.inv===key);let n=0;S.pr.filter(p=>p.month===m&&p.kind==='Salary').forEach(p=>{const got=S.pays.filter(x=>x.pr===p.id).reduce((a,x)=>a+x.amt,0),rem=r2(p.amt-got);if(rem<=0.005)return;const cash=isCash(p.from||'');S.pays.push({id:uid(),st:'Pending',pr:p.id,bill:bill?bill.id:undefined,date:today,payee:p.name,ref:'PR-'+m+'-'+(p.empno||p.name),method:cash?'Cash':'Bank transfer',from:p.from||ACCTS[0],cat:'Salary',amt:rem,bank:p.bank,branch:p.branch,acc:p.acc});n++});view='pays';render();toast(n+' salary payment(s) queued as Pending.')}
 else if(a==='reject'){if(b.dataset.arm){S.pays=S.pays.filter(x=>x.id!==id);render();toast('Payment rejected.')}else{b.dataset.arm=1;b.textContent='Confirm reject';setTimeout(()=>{b.dataset.arm='';b.textContent='Reject'},3000)}}
 else if(a==='sel'){const k=b.dataset.k,l=SEL[k],i=l.indexOf(id);if(i>=0)l.splice(i,1);else l.push(id);render()}
 else if(a==='sel-all'){const k=b.dataset.k,v=visIds(k);SEL[k]=v.length&&v.every(x=>SEL[k].includes(x))?[]:v;render()}
 else if(a==='sel-clear'){SEL[b.dataset.k]=[];render()}
 else if(a==='flt-clr'){FLT[b.dataset.k]={q:'',from:'',to:''};render()}
 else if(a==='bulk'){const k=b.dataset.k,op=b.dataset.op,ids=SEL[k].filter(x=>visIds(k).includes(x));if(!ids.length)return;if((op==='delete'||op==='reject')&&!b.dataset.arm){b.dataset.arm=1;const t=b.textContent;b.textContent='Confirm ('+ids.length+')';setTimeout(()=>{b.dataset.arm='';b.textContent=t},3000);return}bulkOp(k,op,ids)}
 else if(a==='bulk-go'){const d=$('#bd').value||today,f=$('#bf').value;BULK.forEach(i=>{const fr=f||i.from||ACCTS[0];S.pays.push({id:uid(),st:'Pending',date:d,payee:i.payee,ref:i.ref,method:isCash(fr)?'Cash':'Bank transfer',from:fr,amt:i.amt,bank:i.bank,branch:i.branch,acc:i.acc,bill:i.bill,pr:i.pr,cat:i.cat||''})});BULK=[];SEL={bills:[],pays:[],pr:[]};shut();render()}
 else if(a==='nd-go'){const d=$('#nd').value;if(!d)return;DLG_IDS.forEach(i=>{const p=find('pays',i);if(p){if(!p.orig)p.orig=p.date;p.date=d}});DLG_IDS=[];SEL.pays=[];shut();render()}
 else if(a==='book-exp'){const x=expected().find(e=>e.k===b.dataset.k);if(!x)return;view='bills';render();PENDESC='';form('Add invoice',BF,{supplier:x.name,due:x.due,amt:x.amt,status:'Pending',dedType:'None',dedAmt:0,...bd({supplier:x.name})},saveBill);autoBox()}
 else if(a==='skip-exp'){const x=expected().find(e=>e.k===b.dataset.k);if(!x)return;S.hist.push({k:x.k,name:x.name,due:x.due,amt:x.amt,inv:'(skipped)',skip:true});render()}
 else if(a==='recurring')recModal();
 else if(a==='rec-line-add')form('Add statement line',[{k:'date',l:'Date',t:'date'},{k:'desc',l:'Description'},{k:'ref',l:'Reference',opt:1},{k:'dr',l:'Debit',t:'number',opt:1},{k:'cr',l:'Credit',t:'number',opt:1}],{date:today},d=>RC(RACC).lines.push({id:uid(),match:'',...d}));
 else if(a==='rec-rcpt')openRcpt();
 else if(a==='rcpt-go')rcptGo();
 else if(a==='rec-entry-add')recEntryForm();
 else if(a==='rec-import')openStmtImport();
 else if(a==='stmt-go')stmtGo();
 else if(a==='rec-auto'){const n=autoMatch(RACC,S.month);render();toast(n+' line(s) matched.')}
 else if(a==='rec-match')matchDialog(id);
 else if(a==='rec-pick'){const l=RC(RACC).lines.find(x=>x.id===id);if(l)l.match=b.dataset.k;shut();render()}
 else if(a==='rec-unmatch'){const l=RC(RACC).lines.find(x=>x.id===id);if(l)l.match='';render()}
 else if(a==='rec-book'){const R=RC(RACC),l=R.lines.find(x=>x.id===id);if(l){const e={id:uid(),date:l.date,desc:l.desc||'Bank entry',amt:l.cr>0?+l.cr:-(+l.dr),cat:guessCat(l)};R.entries.push(e);l.match='e:'+e.id}render()}
 else if(a==='rec-del-line'){const R=RC(RACC);R.lines=R.lines.filter(x=>x.id!==id);render()}
 else if(a==='rec-del-entry'){const R=RC(RACC);R.lines.forEach(l=>{if(l.match==='e:'+id)l.match=''});R.entries=R.entries.filter(x=>x.id!==id);render()}
 else if(a==='chq-cash'){const p=find('pays',id);if(p){p.clr=today;render()}}
 else if(a==='dtab'){DTAB=b.dataset.t;render()}
 else if(a==='cf-all'){CFALL=!CFALL;render()}
 else if(a==='fx-auto'){autoFx(true)}
 else if(a==='bcf-copy'){const y0=CFY||fyOf(S.month),X=cfSeries(y0),B=budgetOf(y0);B.open=X.op[0];['in','out'].forEach(dir=>S.cats[dir].forEach(G=>G.items.forEach(n=>{const o=X.D[dir][n];if(o)B[dir][n]=o.v.map(v=>r2(v))})));render();toast('Copied actuals into budget.')}
 else if(a==='bcf-clear'){if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirm clear';setTimeout(()=>{b.dataset.arm='';b.textContent='Clear year'},3000);return}delete S.budget[CFY||fyOf(S.month)];render()}
 else if(a==='cf-xls'||a==='bcf-xls'||a==='cmp-xls'){(async()=>{if(!window.XLSX)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=XLSX.utils.book_new(),aoa=a==='cf-xls'?CFAOA:a==='bcf-xls'?BCFAOA:CMPAOA,name=a==='cf-xls'?'Actual cash flow':a==='bcf-xls'?'Budget cash flow':'Budget vs Actual';XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),name);await dl(name+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}))})().catch(()=>toast('Could not create Excel file.'))}
 else if(a==='ps-xls'){(async()=>{if(!window.XLSX)await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=XLSX.utils.book_new();const open=S.bills.filter(b=>b.status!=='Paid'),bySup={};open.forEach(b=>{const bl=bal(b),pn=pendOf(b),days=Math.round((new Date(b.due+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);const k=nk(b.supplier)||b.supplier;const s=bySup[k]||(bySup[k]={name:b.supplier,cnt:0,over:0,d7:0,d30:0,later:0,pend:0,bal:0});s.cnt++;s.bal+=bl;s.pend+=pn;if(days<0)s.over+=bl;else if(days<=7)s.d7+=bl;else if(days<=30)s.d30+=bl;else s.later+=bl});XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Supplier','Invoices','Overdue','0-7 days','8-30 days','>30 days','Pending','Balance'],...Object.values(bySup).map(r=>[r.name,r.cnt,r.over,r.d7,r.d30,r.later,r.pend,r.bal])]),'Payables summary');await dl('Payables summary '+today+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}))})().catch(()=>toast('Could not create Excel file.'))}
 else if(a==='cat-add')form('Add category',[{k:'dir',l:'Type',o:['Outflow','Inflow']},{k:'g',l:'Group'},{k:'name',l:'Category name'}],{dir:'Outflow'},addCat);
 else if(a==='cat-del'){if(b.dataset.arm){const L=S.cats[b.dataset.d],G=L[+b.dataset.gi];G.items.splice(+b.dataset.ii,1);if(!G.items.length)L.splice(+b.dataset.gi,1);render()}else{b.dataset.arm=1;b.textContent='Confirm delete';setTimeout(()=>{b.dataset.arm='';b.textContent='Delete'},3000)}}
 else if(a==='cat-go'){const v=$('#cg').value,c=v==='Uncategorised'?'':v;CATIDS.forEach(i=>{const p=find('pays',i);if(p)p.cat=c});CATIDS=[];SEL.pays=[];shut();render()}
 else if(a==='pc-all'){PCALL=!PCALL;render()}
 else if(a==='pc-add')form('Record petty cash entry',[{k:'date',l:'Date',t:'date'},{k:'kind',l:'Direction',o:['Money out','Money in']},{k:'cat',l:'Category',get o(){return catList('all')}},{k:'doc',l:'Doc number',opt:1},{k:'desc',l:'Vendor / remarks'},{k:'amt',l:'Amount (LKR)',t:'number'}],{date:today},d=>RC(PCA).entries.push({id:uid(),date:d.date,desc:d.desc,amt:d.kind==='Money in'?d.amt:-d.amt,cat:d.cat,ref:d.doc}));
 else if(a==='pc-import')openPettyImport();
 else if(a==='pc-go')pettyGo();
 else if(a==='pc-del'){const R=RC(PCA);R.entries=R.entries.filter(x=>x.id!==id);render()}
 else if(a==='mark-paid'){const p=find('pays',id);if(p){settle(p);render()}}
 else if(a==='add-pay'){form('Record payment',PF,{date:today,method:'Bank transfer'},d=>S.pays.push({id:uid(),st:'Pending',...d}));payBox()}
 else if(a==='add-pr')form('Add payroll line',[{k:'name',l:'Name or item'},{k:'kind',l:'Type',o:['Salary','Statutory','Other']},{k:'from',l:'Paid from',get o(){return ACCTS}},{k:'amt',l:'Amount (LKR)',t:'number'}],{kind:'Salary'},d=>S.pr.push({id:uid(),month:S.month,...d}));
 else if(a==='del'){if(b.dataset.arm){S[b.dataset.k]=S[b.dataset.k].filter(x=>x.id!==id);render()}else{b.dataset.arm=1;b.textContent='Confirm delete';setTimeout(()=>{b.dataset.arm='';b.textContent='Delete'},3000)}}
 else if(a==='import-pr')openPayrollImport();
 else if(a==='pr-record')recordPayroll();
 else if(a==='tr-add'){form('Transfer between company accounts',[{k:'date',l:'Date',t:'date'},{k:'from',l:'From account',get o(){return ACCTS}},{k:'to',l:'To account',get o(){return ACCTS}},{k:'amt',l:'Amount',t:'number'},{k:'amt2',l:'Amount received (if diff currency)',t:'number',opt:1},{k:'ref',l:'Reference',opt:1},{k:'note',l:'Note',opt:1}],{date:today,to:ACCTS[1]||ACCTS[0]},d=>{if(d.from===d.to||!(d.amt>0)){toast('Choose two different accounts.');return}if(!addTransfer(d))toast('Enter USD rate first.')})}
 else if(a==='tr-paste'){TRN={rows:[]};trDlg()}
 else if(a==='tr-read'){const r=parseTransfers($('#tp').value);if(!r.length){$('#tm').textContent='No transfers found.';return}TRN={rows:r};trDlg()}
 else if(a==='tr-go'){TRN.rows.forEach(x=>{if(!x.dup&&x.from&&x.to&&x.from!==x.to)addTransfer({date:x.date,from:x.from,to:x.to,amt:x.amt,ref:x.bt,note:x.nar})});shut();render()}
 else if(a==='tr-del'){ACCTS.forEach(x=>{const R=RC(x);R.entries=R.entries.filter(e=>e.tid!==id)});render()}
 else if(a==='cf-cell'){const d=b.dataset.d,c=b.dataset.c,i=+b.dataset.i,X=CFC,it=c==='__unc'?X.UI[d][i]:((X.D[d][c]||{}).it||[])[i]||[];open(`<h3>${esc(c==='__unc'?'Uncategorised':c)}, ${shM(X.ms[i])}</h3><div class="wrap"><table style="min-width:0"><thead><tr><th>Date</th><th>Details</th><th class="n">Amount</th></tr></thead><tbody>${[...it].sort((x,y)=>x.date.localeCompare(y.date)).map(t=>`<tr><td>${t.date}</td><td>${esc(t.d||'')}</td><td class="n">${money(t.amt)}</td></tr>`).join('')}</tbody></table></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b" data-a="shut">Close</button></div>`)}
 else if(a==='theme'){const r=document.documentElement,n={'':'light',light:'dark',dark:''}[r.dataset.theme||''];n?r.dataset.theme=n:delete r.dataset.theme;try{n?localStorage.setItem('jefin-theme',n):localStorage.removeItem('jefin-theme')}catch(x){}render()}
 else if(a==='backup'){open(`<h3>Backup and restore</h3><div class="row" style="margin-bottom:10px"><button class="b p" data-a="dl-json">Download JSON backup</button><label class="b" style="margin:0;cursor:pointer">Import JSON file<input type="file" id="bk-file" accept=".json,application/json" style="display:none"></label></div><label>Backup JSON<textarea id="bk" rows="9">${esc(JSON.stringify(S))}</textarea></label><div class="sub" id="bm"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="b" data-a="shut">Close</button><button class="b p" data-a="restore">Restore</button></div>`);$('#bk-file').addEventListener('change',async ev=>{const f=ev.target.files[0];if(!f)return;$('#bk').value=await f.text();$('#bm').textContent='Loaded '+f.name})}
 else if(a==='dl-json'){dl('jobenvoy-finance-'+today+'.json',JSON.stringify(S,null,2)).then(ok=>{if(ok)toast('JSON backup saved.')})}
 else if(a==='restore'){try{const d=JSON.parse($('#bk').value);if(!Array.isArray(d.bills)||!Array.isArray(d.pays)||!Array.isArray(d.pr))throw 0;S={tasks:{},banks:{},hist:[],freq:{},sc:{},rec:{},budget:{},fx:{USD:0,date:''},irdPaid:{},accts:[...DEF_ACCTS],cats:defCats(),...d};ACCTS=S.accts;shut();render();toast('Backup restored.')}catch(x){$('#bm').textContent='Invalid backup JSON.'}}
});

document.addEventListener('change',e=>{
 const da=e.target.dataset.a;
 if(da==='fx'){S.fx=S.fx||{USD:0,date:''};S.fx.USD=parseFloat(e.target.value)||0;S.fx.date=S.fx.date||today;render();return}
 if(da==='fx-date'){S.fx=S.fx||{USD:0,date:''};S.fx.date=e.target.value;save();return}
 if(da==='tr-from'||da==='tr-to'){TRN.rows[+e.target.dataset.i][da.slice(3)]=e.target.value;return}
 if(da==='cf-fy'){CFY=+e.target.value;CFM='';BCFM='';CMPM='';render();return}
 if(da==='cf-m'){CFM=e.target.value;render();return}
 if(da==='bcf-m'){BCFM=e.target.value;render();return}
 if(da==='cmp-m'){CMPM=e.target.value;render();return}
 if(da==='bcf-open'){const y0=+e.target.dataset.y||CFY||fyOf(S.month),B=budgetOf(y0);B.open=e.target.value===''?'':+e.target.value;render();return}
 if(da==='bcf-cell'){const y0=+e.target.dataset.y||CFY||fyOf(S.month),d=e.target.dataset.d,c=e.target.dataset.c,i=+e.target.dataset.i,B=budgetOf(y0);const arr=Array.isArray(B[d][c])?B[d][c]:Array(12).fill(0);arr[i]=parseFloat(e.target.value)||0;B[d][c]=arr;render();return}
 if(da==='pc-acct'){PCA=e.target.value;render();return}
 if(da==='pc-open'){const R=RC(PCA),all=bookAll(PCA),key=startM(PCA)||(all[0]?mOf(all[0].date):S.month);(R.bal[key]=R.bal[key]||{}).open=e.target.value===''?'':+e.target.value;render();return}
 if(da==='cat-set'){const v=e.target.value,id=e.target.dataset.id,o=e.target.dataset.src==='pay'?find('pays',id):Object.values(S.rec||{}).flatMap(r=>r.entries||[]).find(x=>x.id===id);if(o){o.cat=v;render()}return}
 if(da==='rec-acct'){RACC=e.target.value;render();return}
 if(da==='rec-bal'){const R=RC(RACC),bl=R.bal[S.month]||(R.bal[S.month]={});bl[e.target.dataset.f]=e.target.value===''?'':+e.target.value;render();return}
 if(da==='rec-set'){const k=e.target.dataset.k,f=S.freq[k];if(f){const v=e.target.value;if(v==='auto'){f.manual=false;refreshFreq(k,f.name)}else{f.every=+v;f.manual=true}render()}return}
 if(da==='month'&&e.target.value){S.month=e.target.value;SEL={bills:[],pays:[],pr:[]};render()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.flt){FLT[e.target.dataset.flt][e.target.dataset.fk]=e.target.value;renderKeepFocus();return}if(e.target.id!=='et')return;ERP=parseERP(e.target.value).map(fill);$('#ev').innerHTML=ERP.length?`<div class="sub">${ERP.length} row(s) found.</div>`:'<div class="sub">No rows recognised yet.</div>'});
autoStat();
autoFx(false);
render();
