import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const garageConfig=window.SELLBOT_CONFIG||window.APP_CONFIG||{};
const url=garageConfig.SUPABASE_URL||'';
const key=garageConfig.SUPABASE_ANON_KEY||'';
const status=document.getElementById('boardStatus');
const list=document.getElementById('leaderboardList');
const nameInput=document.getElementById('playerName');
let client=null,ready=false;
const setStatus=s=>{if(status)status.textContent=s;};
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function connect(){
 if(!url||!key||key.includes('YOUR_')||key.includes('PASTE_')){setStatus('Leaderboard configuration is missing. Check the shared Garage Operations config.js.');return;}
 try{
  client=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true}});
  const {data,error}=await client.auth.getSession();if(error)throw error;
  if(!data.session){const sign=await client.auth.signInAnonymously();if(sign.error)throw sign.error;}
  ready=true;setStatus('Connected to global MA3 KENYA scores.');
  // Import this device's existing best score once, so earlier local play is
  // not lost when the online leaderboard is first enabled.
  try {
   const {data:{user}}=await client.auth.getUser();
   const career=JSON.parse(localStorage.getItem('ma3kenya_career_v1')||'{}');
   const savedBest=Math.max(0,Math.floor(Number(career.best)||0));
   const marker='ma3_leaderboard_imported_'+(user?.id||'');
   if(user&&savedBest>0&&!localStorage.getItem(marker)){
    const display_name=(nameInput?.value||'Nganya Driver').trim().slice(0,18)||'Nganya Driver';
    const {error:importError}=await client.from('ma3_leaderboard_scores').insert({
     user_id:user.id,display_name,score:savedBest,route:'Previous local best',mode:'Career record'
    });
    if(importError)throw importError;
    localStorage.setItem(marker,'1');
    setStatus('Your previous best of '+savedBest.toLocaleString()+' points has been added to the global leaderboard.');
   }
  } catch(importError) { console.warn('Previous local score import:',importError); }
  await refresh();
 }catch(e){setStatus('Leaderboard connection: '+(e.message||'setup incomplete')+'. Enable Anonymous Sign-Ins in Supabase Auth.');}
}
async function refresh(){
 if(!ready||!client)return;
 try{
  const {data,error}=await client.from('ma3_leaderboard_scores').select('display_name,score,route,mode,created_at').order('score',{ascending:false}).limit(10);
  if(error)throw error;
  list.innerHTML=data.length?data.map((r,i)=>'<li><b>#'+(i+1)+' '+escapeHtml(r.display_name)+'</b><span>'+Number(r.score).toLocaleString()+' pts · '+escapeHtml(r.route)+' · '+escapeHtml(r.mode)+'</span></li>').join(''):'<li>No scores yet. Set the first record!</li>';
  setStatus('Global top 10 · refreshed just now');
 }catch(e){setStatus('Leaderboard table not ready: '+e.message);}
}
window.addEventListener('ma3:run-ended',async e=>{
 if(!ready||!client)return;
 const score=Math.max(0,Math.floor(Number(e.detail?.score)||0));if(!score)return;
 const display_name=(nameInput?.value||'Nganya Driver').trim().slice(0,18)||'Nganya Driver';
 try{
  const {data:{user}}=await client.auth.getUser();if(!user)throw new Error('Player session missing');
  const {error}=await client.from('ma3_leaderboard_scores').insert({user_id:user.id,display_name,score,route:String(e.detail.route||'Nairobi').slice(0,40),mode:String(e.detail.mode||'Classic').slice(0,30)});
  if(error)throw error;setStatus('Score submitted to the global leaderboard!');await refresh();
 }catch(err){setStatus('Score could not be submitted: '+err.message);}
});
document.getElementById('refreshBoard')?.addEventListener('click',refresh);
connect();
