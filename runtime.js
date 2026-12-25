async function PansosAPI(action,payload={},sessionToken=''){try{const r=await fetch('https://script.google.com/macros/s/AKfycbzo7X-oS0zMQ2P3FhhBNi2SsyWdSOGWjALe1R0YlLkClZlevVdH7TckoH-18eY3C5F2sQ/exec',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,apiVersion:'1.0',requestId:crypto.randomUUID(),sessionToken,payload})});const d=await r.json();return d}catch(e){return {ok:false,code:'CONNECTION_ERROR'}}}window.PansosAccess={async check(code){const r=await PansosAPI('validateInvitation',{code});if(r.ok&&r.data?.accessToken){handoffToken=r.data.accessToken;try{sessionStorage.setItem('ps-access-token',handoffToken)}catch(e){}}return r}};
// HF02: scoped parent/frame handoff; file origins are opaque.
let handoffToken='';
const handoffOrigin=location.protocol==='file:'?'null':location.origin;
const handoffTarget=handoffOrigin==='null'?'*':handoffOrigin;
function storedAccess(){try{return sessionStorage.getItem('ps-access-token')||''}catch(e){return ''}}
function clearStoredAccess(){try{sessionStorage.removeItem('ps-access-token')}catch(e){}}
window.addEventListener('message',e=>{
 const frame=document.getElementById('arrival');
 if(!frame||e.source!==frame.contentWindow||e.origin!==handoffOrigin)return;
 if(e.data?.type==='ps-hf02-request'&&typeof e.data.id==='string')e.source.postMessage({type:'ps-hf02-response',id:e.data.id,token:handoffToken||storedAccess()},handoffTarget);
 if(e.data?.type==='ps-hf02-consumed'){handoffToken='';clearStoredAccess()}
});
function requestAccess(){
 if(window.parent===window)return Promise.resolve(storedAccess());
 return new Promise(resolve=>{
 const id=crypto.randomUUID();
 function finish(token){clearTimeout(timer);window.removeEventListener('message',receive);resolve(token)}
 function receive(e){if(e.source===window.parent&&e.origin===handoffOrigin&&e.data?.type==='ps-hf02-response'&&e.data.id===id)finish(typeof e.data.token==='string'?e.data.token:'')}
 const timer=setTimeout(()=>finish(''),2000);
 window.addEventListener('message',receive);window.parent.postMessage({type:'ps-hf02-request',id},handoffTarget);
 });
}
function consumeAccess(){clearStoredAccess();if(window.parent!==window)window.parent.postMessage({type:'ps-hf02-consumed'},handoffTarget)}

// HF03-r2: estimated waiting progress; confirmed success gets a paint opportunity.
function PansosProgress(target,busyTarget=target,track=false){
 const cls=track?'ps-progress-track':'ps-progress';const start=performance.now();let frame=0,stopped=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const paint=p=>target.style.setProperty('--ps-progress',p+'%');
 target.classList.add(cls);busyTarget.setAttribute('aria-busy','true');paint(reduced?25:0);
 function tick(now){if(stopped)return;paint(Math.min(90,90*(1-Math.exp(-(now-start)/1500))));frame=requestAnimationFrame(tick)}
 if(!reduced)frame=requestAnimationFrame(tick);
 return {async success(){if(stopped)return;cancelAnimationFrame(frame);paint(100);if(!document.hidden)await new Promise(resolve=>{let first=0,second=0;function done(){cancelAnimationFrame(first);cancelAnimationFrame(second);document.removeEventListener('visibilitychange',visibility);resolve()}function visibility(){if(document.hidden)done()}document.addEventListener('visibilitychange',visibility);first=requestAnimationFrame(()=>{second=requestAnimationFrame(done)})})},stop(){stopped=true;cancelAnimationFrame(frame);target.classList.remove(cls);target.style.removeProperty('--ps-progress');busyTarget.removeAttribute('aria-busy')}}
}
