// Simple & robust JS (English UI)
const $ = (s, r=document)=>r.querySelector(s);

function setNav(){
  const t=$('.nav-toggle'), m=$('#nav-menu');
  if(!t||!m) return;
  t.addEventListener('click',()=>{
    const o=m.classList.toggle('open'); t.setAttribute('aria-expanded', String(o));
  });
}

const fallbackIdeas=[
  {activity:'Do a 10‑minute stretch',type:'relaxation',participants:1,price:0,accessibility:0.1,key:'local-1'},
  {activity:'Call a relative',type:'social',participants:2,price:0,accessibility:0.1,key:'local-2'},
  {activity:'Clean five files on your desktop',type:'busywork',participants:1,price:0,accessibility:0.2,key:'local-3'},
  {activity:'Cook a 3‑ingredient omelet',type:'cooking',participants:1,price:0.2,accessibility:0.2,key:'local-4'},
  {activity:'Learn one guitar chord',type:'music',participants:1,price:0,accessibility:0.4,key:'local-5'},
  {activity:'Phone‑free walk for 15 minutes',type:'relaxation',participants:1,price:0,accessibility:0.1,key:'local-6'},
];

const API={
  base:'https://www.boredapi.com/api',
  async random(){return fetchJSON(`${this.base}/activity?_=${Date.now()}`)},
  async search(filters){
    const p=new URLSearchParams(filters); p.set('_',Date.now());
    return fetchJSON(`${this.base}/activity?`+p.toString());
  }
};

async function fetchJSON(url){
  const res=await fetch(url,{
    method:'GET',mode:'cors',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',
    headers:{'Accept':'application/json'}
  });
  if(!res.ok) throw new TypeError('Network '+res.status);
  return res.json();
}

function renderCard(act, el){
  const offline=act._fallback?`<span class="badge">offline</span>`:'';
  el.innerHTML=`<div class="activity">
    <h2>${act.activity}</h2>
    <div>${offline}
      <span class="badge">type: ${act.type}</span>
      <span class="badge">participants: ${act.participants}</span>
      <span class="badge">budget: ${act.price}</span>
      <span class="badge">ease: ${act.accessibility}</span>
    </div>
    <p class="muted">id: ${act.key}</p>
  </div>`;
}

function saveHistory(act){
  const key='ideas_history_v1';
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  list.unshift({when:new Date().toISOString(), text:act.activity});
  localStorage.setItem(key, JSON.stringify(list.slice(0,5)));
  const ul=$('#historyList'); if(ul){ ul.innerHTML=list.slice(0,5).map(x=>`<li>${x.text}</li>`).join(''); }
}

async function safeRandom(){
  try{
    const act=await API.random();
    if(!act||!act.activity) throw 0;
    return {...act,_fallback:false};
  }catch(_){
    const idea=fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)];
    return {...idea,_fallback:true};
  }
}

async function buildList(filters,n=8){
  const out=[], tries=Math.max(n*3,12);
  for(let i=0;i<tries && out.length<n;i++){
    let act;
    try{
      act=await API.search(filters);
      if(!act||!act.activity) throw 0;
      act._fallback=false;
    }catch(_){
      act={...fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)],_fallback:true};
    }
    const okPrice=act.price>=parseFloat(filters.minprice||0)&&act.price<=parseFloat(filters.maxprice||1);
    const okAcc=act.accessibility>=parseFloat(filters.minaccessibility||0)&&act.accessibility<=parseFloat(filters.maxaccessibility||1);
    if(okPrice&&okAcc){ out.push({...act, key: act.key || ('local-'+i)}); }
  }
  const seen=new Set();
  return out.filter(x=>{const k=x.activity.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true;});
}

function onIndex(){
  const btn=$('#randomBtn'), card=$('#activityCard');
  if(!btn||!card) return;
  btn.addEventListener('click', async ()=>{
    card.setAttribute('aria-busy','true');
    card.innerHTML=`<p class="muted">Thinking…</p>`;
    const act=await safeRandom();
    renderCard(act, card); saveHistory(act);
    card.setAttribute('aria-busy','false');
  });
  const key='ideas_history_v1'; const list=JSON.parse(localStorage.getItem(key)||'[]');
  if(list.length){ const ul=$('#historyList'); if(ul){ ul.innerHTML=list.map(x=>`<li>${x.text}</li>`).join(''); } }
}

function onActivities(){
  const form=$('#filters'), results=$('#results');
  if(!form||!results) return;
  const bind=(id,out)=>{ const i=$('#'+id), o=$('#'+out); if(i&&o){ i.addEventListener('input',()=>o.textContent=i.value); o.textContent=i.value; } };
  bind('minprice','minpriceOut'); bind('maxprice','maxpriceOut'); bind('minaccessibility','minaccessibilityOut'); bind('maxaccessibility','maxaccessibilityOut');
  $('#clearBtn').addEventListener('click',()=>{ form.reset(); results.innerHTML=''; });

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    results.innerHTML=`<div class="card"><p class="muted">Picking ideas…</p></div>`;
    const data=new FormData(form); const filters={};
    for(const [k,v] of data.entries()){ if(v) filters[k]=v; }
    filters.minprice=$('#minprice').value; filters.maxprice=$('#maxprice').value;
    filters.minaccessibility=$('#minaccessibility').value; filters.maxaccessibility=$('#maxaccessibility').value;
    const items=await buildList(filters,8);
    results.innerHTML='';
    if(!items.length){ results.innerHTML=`<div class="card"><p>No results. Loosen your filters.</p></div>`; return; }
    for(const act of items){
      const div=document.createElement('div'); div.className='card'; renderCard(act, div); results.appendChild(div); saveHistory(act);
    }
  });
}

document.addEventListener('DOMContentLoaded',()=>{
  setNav(); onIndex(); onActivities();
});