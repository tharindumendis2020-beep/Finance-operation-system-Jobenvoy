// Syncs the app's saved data with Supabase. Loaded after app.js.
(()=>{
const SUPABASE_URL='https://wbkftfdwbkakewyopfto.supabase.co';
const SUPABASE_KEY='sb_publishable_8H-rU-VQdKSvqNiGSmvBdw_YR2slpsl'; // never the secret or service_role key
const DATA='jefin-ops-v1',META='jefin-sync';
if(SUPABASE_URL.startsWith('PASTE')||!window.supabase)return;
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let ready=false,busy=false;
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h};
const local=()=>localStorage.getItem(DATA)||'';
const meta=()=>JSON.parse(localStorage.getItem(META)||'null');
const mark=(v,h)=>localStorage.setItem(META,JSON.stringify({v,h}));

const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:50;display:none;place-items:center;background:var(--bg)';
box.innerHTML='<div class="dlg" style="max-width:340px"><h3>Sign in</h3><label>Email<input id="c-e" type="email"></label><label>Password<input id="c-p" type="password"></label><div class="sub" id="c-m"></div><button class="b p" id="c-go">Sign in</button></div>';
document.body.appendChild(box);
const q=id=>box.querySelector(id);
q('#c-go').onclick=async()=>{
  const{error}=await db.auth.signInWithPassword({email:q('#c-e').value,password:q('#c-p').value});
  if(error){q('#c-m').textContent=error.message;return}
  box.style.display='none';check();
};

const out=document.createElement('button');
out.className='b';out.textContent='Sign out';
out.style.cssText='position:fixed;right:12px;bottom:12px;z-index:16';
out.onclick=async()=>{await db.auth.signOut();location.reload()};
document.body.appendChild(out);

async function push(version){
  const s=local();
  const{data,error}=await db.from('app_state')
    .update({data:JSON.parse(s),version:version+1,updated_at:new Date().toISOString()})
    .eq('id','main').eq('version',version).select('version');
  if(error){toast('Cloud save failed: '+error.message);return false}
  if(!data.length)return false; // someone else saved first
  mark(version+1,hash(s));return true;
}
function pull(row){
  localStorage.setItem('jefin-before-sync',local());
  localStorage.setItem(DATA,JSON.stringify(row.data));
  mark(row.version,null);location.reload();
}
async function check(){
  if(busy)return;busy=true;
  try{
    const{data:row,error}=await db.from('app_state').select('data,version').eq('id','main').single();
    if(error){toast('No cloud access: '+error.message);return}
    const m=meta();
    if(!row.data){
      if(confirm('Cloud is empty. Upload the data in this browser?'))ready=await push(row.version);
    }else if(!m){
      if(confirm('Load cloud data? It replaces the data in this browser.'))pull(row);
    }else if(row.version>m.v){
      const dirty=m.h!==null&&m.h!==hash(local());
      if(!dirty||confirm('Someone else saved changes. Load them? Your unsynced changes will be replaced.'))pull(row);
      else ready=false;
    }else{
      if(m.h===null)mark(m.v,hash(local()));
      ready=true;
    }
  }finally{busy=false}
}
setInterval(async()=>{
  const m=meta();
  if(!ready||busy||!m||m.h===hash(local()))return;
  busy=true;
  const ok=await push(m.v);
  busy=false;
  if(!ok)check();
},3000);
window.addEventListener('focus',()=>{if(ready)check()});
db.auth.getSession().then(({data})=>{if(data.session)check();else box.style.display='grid'});
})();
