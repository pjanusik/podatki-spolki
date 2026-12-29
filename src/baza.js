// Logowanie i baza danych (Supabase). Udostępnia stronie obiekt self.app.
import {createClient} from '@supabase/supabase-js';
const cfg=self.BAZA||{},$=i=>document.getElementById(i),msg=t=>{$('lgM').textContent=t};
let go;const inside=new Promise(r=>go=r);
self.app={use:async n=>n==='db'?inside:n==='downloads'?{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}}:null};
if(!/^https?:/.test(cfg.url||'')||!cfg.key||/WKLEJ/.test(cfg.key)){msg('Aplikacja nie jest jeszcze podłączona. Uzupełnij plik config.js.');$('lgF').querySelectorAll('input,button').forEach(e=>e.disabled=true)}
else{
  const sb=createClient(cfg.url,cfg.key,{auth:{storage:sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  const T=()=>AbortSignal.timeout(15000),why=e=>new Error(e.code==='42501'||e.code==='PGRST301'?'to konto nie ma uprawnień':/fetch|abort|timeout|network/i.test(e.message+e.name)?'baza nie odpowiada; sprawdź internet, a jeśli działa, wznów bazę w panelu Supabase':e.message);
  const ok=r=>{if(r.error)throw why(r.error);return r.data};
  const subs=[];let last='',busy=0,seq=0;
  async function all(){let out=[];for(;;){const d=ok(await sb.from('dane').select('col,id,data').order('col').order('id').range(out.length,out.length+999).abortSignal(T()));out=out.concat(d);if(d.length<1000)return out}}
  async function load(){const s=seq;let d;try{const m=ok(await sb.rpc('mam_dostep').abortSignal(T()));if(!m)throw new Error('to konto nie ma uprawnień');d=await all()}catch(e){if(!last)subs.forEach(s=>s.bad(why(e)));return}
    if(busy||s!==seq)return;const j=JSON.stringify(d);if(j===last)return;last=j;
    subs.forEach(s=>s.f({docs:d.filter(x=>x.col===s.c).map(x=>({id:x.id,data:()=>x.data}))}))}
  const net=async p=>{busy++;seq++;try{ok(await p())}catch(e){throw why(e)}finally{busy--}};
  const one=p=>{const i=p.indexOf('/');return{col:p.slice(0,i),id:p.slice(i+1)}};
  let t;const db={doc:p=>({set:d=>net(()=>sb.from('dane').upsert({...one(p),data:d}).abortSignal(T())),delete:()=>net(()=>sb.from('dane').delete().match(one(p)).abortSignal(T()))}),
    collection:c=>({onSnapshot:(f,bad)=>{subs.push({c,f,bad});clearTimeout(t);t=setTimeout(load,0)}})};
  // Zmiany drugiej osoby: przy powrocie do karty i co minutę.
  setInterval(()=>document.visibilityState==='visible'&&subs.length&&load(),60000);document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'&&subs.length&&load());
  let was=false;const show=s=>{document.body.classList.toggle('out',!s);if(s){was=true;$('who').textContent=s.user.email;go(db)}else if(was)location.reload()};
  sb.auth.onAuthStateChange((e,s)=>setTimeout(()=>show(s),0));
  const err=e=>msg({invalid_credentials:'Nieprawidłowy e-mail lub hasło.',over_request_rate_limit:'Za dużo prób. Odczekaj kilka minut.'}[e.code]||'Nie udało się: '+why(e).message+'.');
  $('lgF').onsubmit=async e=>{e.preventDefault();const email=$('lgE').value.trim(),password=$('lgP').value;if(!email||!password)return msg('Wpisz e-mail i hasło.');msg('Loguję…');const r=await sb.auth.signInWithPassword({email,password});if(r.error)err(r.error);else{$('lgP').value='';msg('')}};
  $('logout').onclick=async()=>{await sb.auth.signOut({scope:'local'});location.reload()};
  $('npO').onclick=()=>{$('npF').hidden=!$('npF').hidden;if(!$('npF').hidden)$('npP').focus()};
  $('npF').onsubmit=async e=>{e.preventDefault();const p=$('npP').value;if(p.length<12)return $('npM').textContent='Hasło musi mieć co najmniej 12 znaków.';const r=await sb.auth.updateUser({password:p});$('npP').value='';$('npM').textContent=r.error?'Nie zmieniono: '+why(r.error).message:'Hasło zmienione.'};
}
