'use strict';
const all=(q,root=document)=>[...root.querySelectorAll(q)], one=q=>document.querySelector(q);
const state={act:1,found:[],theme:null};
const gate=document.body.dataset.gate;
const door=indice.find(row=>row[4].endsWith('#f-'+gate));
const cellar=indice.find(row=>row[4]==='lugares/cisterna/index.html');
function gateName(){
  return state.found.includes(gate)&&state.act>=cellar[3]?cellar[0]:door[0];
}
function load(){
  for(const store of ['localStorage','sessionStorage']){
    try {
      const saved=JSON.parse(window[store].getItem('calico'));
      if(saved&&[1,2,3,4,5].includes(saved.act)&&Array.isArray(saved.found)){
        Object.assign(state,saved);
        return;
      }
    } catch {}
  }
}
function save(){
  for(const store of ['localStorage','sessionStorage']){
    try {window[store].setItem('calico',JSON.stringify(state));
      if(store==='sessionStorage')notice('Tu avance solo dura mientras esta pestaña siga abierta.');
      return;
    } catch {}
  }
  notice('Almacenamiento bloqueado. Al cambiar de página se perderá tu avance.');
}
function notice(text){
  all('.progress small').forEach(el=>el.textContent=text);
  one('.storageNote').hidden=false;
  one('.storageNote').textContent=text;
}
const dark=matchMedia('(prefers-color-scheme: dark)');
const anchors=all('[data-anchor]').map(target=>[target,document.getElementById(target.dataset.anchor)]);
function refresh(){
  const night=state.theme?state.theme==='night':dark.matches;
  document.documentElement.dataset.theme=night?'night':'day';
  one('.eclipse').setAttribute('aria-pressed',night);
  one('.act').textContent=state.act===5?'Final':'Acto '+state.act;
  all('[data-act]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.act===state.act));
  all('[data-check]').forEach(b=>b.checked=state.found.includes(b.dataset.check));
  meters();
  all('.count').forEach(c=>c.textContent='Hallazgos marcados · '+state.found.length);
  all('[data-max]').forEach(e=>e.hidden=+e.dataset.max<state.act);
  all('[data-min]').forEach(e=>e.hidden=+e.dataset.min>state.act);
  all('.cover').forEach(d=>{
    const auto=+d.dataset.level<=state.act;
    d.classList.toggle('auto',auto);
    d.open=auto;
  });
  for(const [target,proxy] of anchors){
    const locked=target.closest('.cover:not([open])');
    (locked?target:proxy).removeAttribute('id');
    (locked?proxy:target).id=target.dataset.anchor;
  }
}
function revealImage(img){
  if(!img.dataset.set)return;
  img.srcset=img.dataset.set;
  img.src=img.dataset.src;
  delete img.dataset.set;
  img.classList.remove('defer');
}
const near=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){revealImage(e.target);near.unobserve(e.target)}
},{rootMargin:'80px 0px'});
all('img.defer').forEach(img=>near.observe(img));
const pending=one('.pendingOnly');
function showPending(){
  if(!pending)return;
  for(const row of all('.find')){
    const box=row.parentElement.closest('.cover.slim')||row;
    box.hidden=pending.getAttribute('aria-pressed')==='true'&&row.querySelector('input').checked;
    if(row!==box)row.hidden=box.hidden;
  }
}
if(pending)pending.onclick=()=>{
  pending.setAttribute('aria-pressed',pending.getAttribute('aria-pressed')!=='true');
  showPending();
};
function meters(){
  showPending();
  all('[data-canal]').forEach(el=>el.textContent=gateName());
  all('[data-items]').forEach(el=>{
    const ids=el.dataset.items.split(' '),done=ids.filter(i=>state.found.includes(i)).length;
    el.querySelector('b').textContent=done+' / '+ids.length;
    el.querySelector('i').style.setProperty('--done',100*done/ids.length+'%');
    el.setAttribute('aria-label',done+' de '+ids.length+' hallazgos marcados');
  });
}
function goToHint(){
  const target=document.getElementById(location.hash.slice(1));
  if(!target||target.closest('.cover:not([open])'))return;
  const group=target.closest('.kind[hidden]');
  if(group){
    group.closest('.map').querySelector('[data-filter="'+group.dataset.kind+'"]').click();
    target.scrollIntoView({block:'start'});
  }
  if(target.classList.contains('anchor')){
    const item=one('[data-anchor="'+target.id+'"]');
    if(!item)return;
    const closed=all('.cover:not([open])').find(d=>d.contains(item));
    (closed||item).scrollIntoView({block:'start'});
    return;
  }
  if(target.nextElementSibling?.classList.contains('hint')&&target.matches('h3')){
    target.nextElementSibling.open=true;
    target.scrollIntoView({block:'start'});
  }
}
addEventListener('hashchange',goToHint);
requestAnimationFrame(goToHint);
all('.strip').forEach(row=>{
  let x=0,left=0,moved=false;
  row.ondragstart=e=>e.preventDefault();
  row.onpointerdown=e=>{
    if(e.pointerType!=='mouse')return;
    x=e.clientX;left=row.scrollLeft;moved=false;
    row.onpointermove=m=>{
      if(Math.abs(m.clientX-x)<5&&!moved)return;
      row.setPointerCapture(e.pointerId);moved=true;row.scrollLeft=left+x-m.clientX;
    };
  };
  row.onpointerup=row.onpointercancel=()=>{row.onpointermove=null};
  row.addEventListener('click',e=>{if(moved){e.preventDefault();moved=false}},true);
  row.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();row.scrollBy(e.key==='ArrowLeft'?-280:280,0);
    }
  };
});

load();refresh();
document.documentElement.classList.add('enhanced');
try{localStorage.getItem('calico')}catch{
  try{sessionStorage.getItem('calico');notice('Tu avance solo dura mientras esta pestaña siga abierta.')}
  catch{notice('Almacenamiento bloqueado. Al cambiar de página se perderá tu avance.')}
}
addEventListener('storage',()=>{load();refresh()});
addEventListener('pageshow',e=>{if(e.persisted){load();refresh()}});
dark.onchange=()=>{if(!state.theme)refresh()};
all('.cover').forEach(d=>d.addEventListener('toggle',()=>{
  const s=d.querySelector('summary');
  s.setAttribute('aria-label',d.open?'Volver a tapar':s.textContent.replace('tapado','tapado. '));
}));
one('.eclipse').onclick=()=>{
  state.theme=document.documentElement.dataset.theme==='night'?'day':'night';
  document.documentElement.dataset.theme=state.theme;
  one('.eclipse').setAttribute('aria-pressed',state.theme==='night');save();
};
all('dialog a').forEach(a=>a.addEventListener('click',()=>a.closest('dialog').close()));
all('.cover > summary').forEach(summary=>summary.addEventListener('click',()=>{
  const cover=summary.parentElement;
  if(cover.open||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const rect=summary.getBoundingClientRect();
  const moving=document.createElement('div');
  moving.className='fold';
  moving.setAttribute('aria-hidden','true');
  moving.innerHTML=summary.innerHTML;
  moving.style.height=rect.height+'px';
  cover.append(moving);
  moving.onanimationend=moving.onanimationcancel=()=>moving.remove();
}));
all('.side>a').forEach(a=>{if(a.pathname===location.pathname.replace(/\/$/,'/index.html'))a.setAttribute('aria-current','page')});
all('[data-open]').forEach(b=>b.onclick=()=>{
  document.getElementById(b.dataset.open).showModal();
  if(b.dataset.open==='buscar'){one('#buscar input').focus();search()}
});
all('[data-act]').forEach(b=>b.onclick=()=>{state.act=+b.dataset.act;save();refresh();one('#avance').close()});
all('.erase').forEach(b=>b.onclick=()=>{state.found=[];state.act=1;save();refresh()});
all('[data-check]').forEach(b=>b.onchange=()=>{
  const id=b.dataset.check;
  state.found=state.found.filter(x=>x!==id);
  if(b.checked)state.found.push(id);
  save();
  all('[data-check]').forEach(c=>{if(c.dataset.check===id)c.checked=b.checked});
  meters();
  all('.count').forEach(c=>c.textContent='Hallazgos marcados · '+state.found.length);
});
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function similar(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return similar(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  return a.slice(i+(a.length===b.length))===b.slice(i+1);
}
function search(){
  const query=norm(one('#buscar input').value).replace(/[¿?]/g,''),box=one('#results');
  box.replaceChildren();
  if(!query)return;
  const groups=new Map();
  const entries=indice.map(row=>row===door?[gateName(),[...door[1],door[0]],...row.slice(2)]:row);
  const exact=entries.filter(([name])=>norm(name)===query);
  for(const [name,alias,type,n,path] of exact.length?exact:entries){
    const words=norm([name,...alias].join(' '));
    if(!query.split(/\s+/).every(q=>words.includes(q)||(q.length>=3&&words.split(/\s+/).some(w=>similar(q,w)))))continue;
    if(!groups.has(type))groups.set(type,[]);
    if(n>state.act&&groups.get(type).some(el=>el.dataset.mask===String(n)))continue;
    const el=document.createElement(n>state.act?'div':'a');
    if(n>state.act)el.dataset.mask=n;
    if(n>state.act)el.textContent=n===5?'Algo después de los créditos':'Algo del acto '+n;
    else {el.textContent=['pista','hallazgo'].includes(type)?name+' · '+alias[0]:name;el.href=document.body.dataset.base+path}
    groups.get(type).push(el);
  }
  for(const [type,rows] of [...groups].sort(([a],[b])=>Number(b==='pista')-Number(a==='pista'))){
    const h=document.createElement('h3');
    h.textContent=({pista:'Pistas',pagina:'Páginas',guia:'Guía',indice:'Índices',lugar:'Lugares',personaje:'Personajes',plano:'Planos',lista:'Listas',hallazgo:'Hallazgos'})[type];
    box.append(h,...rows);
  }
  if(!groups.size)box.textContent='No hay coincidencias.';
}
one('#buscar input').oninput=search;
const slider=one('.hero input');
if(slider){
  const set=v=>slider.parentElement.style.setProperty('--split',v+'%');
  let frame;
  slider.oninput=()=>{cancelAnimationFrame(frame);set(slider.value)};
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let start;
    function sway(t){
      start??=t;
      const x=Math.min(1,(t-start)/2100);
      set(50+12*Math.sin(x*2*Math.PI)*Math.sin(x*Math.PI));
      if(x<1)frame=requestAnimationFrame(sway);
    }
    frame=requestAnimationFrame(sway);
  }
}
let playing;
all('.voices').forEach(v=>{
  const rows=all('li',v),answer=v.querySelector('.response');
  all('[data-voice]',v).forEach(b=>b.onclick=()=>{
    const i=b.dataset.voice,row=rows[i];
    if(playing){playing.pause();playing.currentTime=0}
    playing=row.querySelector('audio');
    playing.play().catch(()=>{playing.style.display='block'});
    answer.querySelector('strong').textContent=row.querySelector('button').textContent;
    answer.querySelector('span').textContent=row.querySelector('span').textContent;
    all('.wheel button',v).forEach(c=>c.setAttribute('aria-pressed',c.dataset.voice===i));
  });
});
all('.map').forEach(map=>{
  const view=map.querySelector('.viewport'),surface=view.firstElementChild;
  const photo=surface.querySelector('img');
  function loadDetail(){
    if(!photo.dataset.zoomSrc)return;
    photo.srcset=photo.dataset.zoomSrc+' '+photo.getAttribute('width')+'w';
    delete photo.dataset.zoomSrc;
  }
  if(photo.dataset.zoomSrc){
    const ready=()=>surface.classList.add('ready');
    if(photo.complete)ready();
    else {
      photo.addEventListener('load',ready,{once:true});
      photo.addEventListener('error',ready,{once:true});
    }
  }
  all('[data-layer]',map).forEach(button=>button.onclick=()=>{
    const layers=all('[data-path="'+button.dataset.layer+'"]',map);
    const hide=button.getAttribute('aria-pressed')==='true';
    layers.forEach(layer=>layer.toggleAttribute('hidden',hide));
    button.setAttribute('aria-pressed',!hide);
    separate();
  });
  let centered=false;
  function separate(){
    const w=surface.clientWidth,h=surface.clientHeight,placed=[];
    if(!w||!h)return;
    if(!centered){
      const first=surface.querySelector('.pin:not([hidden])');
      if(first)view.scrollTo(first.offsetLeft-view.clientWidth/2,first.offsetTop-view.clientHeight/2);
      centered=true;
    }
    const groups=[];
    for(const pin of all('.pin',map).sort((a,b)=>Number(!!b.dataset.bundle)-Number(!!a.dataset.bundle))){
      pin.hidden=pin.dataset.filtered==='true';
      if(pin.hidden)continue;
      const radius=pin.dataset.bundle?58:26;
      const x=Math.max(radius,Math.min(w-radius,parseFloat(pin.style.left)*w/100));
      let y=Math.max(24,Math.min(h-24,parseFloat(pin.style.top)*h/100));
      for(const g of groups){
        if(g.radius>26&&Math.abs(g.x-x)<g.radius+radius&&Math.abs(g.y-y)<49){
          y=g.y+50<=h-24?g.y+50:g.y-50;
        }
      }
      const nearest=groups.filter(g=>Math.abs(g.x-x)<52&&Math.abs(g.y-y)<48)
        .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(nearest){nearest.members.push(pin);pin.hidden=true;continue}
      groups.push({x,y,radius,members:[pin]});
    }
    for(const {x,y,radius,members} of groups){
      const pin=members[0],many=members.length>1;
      pin.members=members;
      pin.dataset.title??=pin.getAttribute('aria-label');
      pin.dataset.single??=pin.innerHTML;
      pin.classList.toggle('cluster',many);
      pin.innerHTML=many?String(members.length):pin.dataset.single;
      pin.setAttribute('aria-label',many?members.length+' marcas juntas':pin.dataset.title);
      pin.style.setProperty('--dx',x-parseFloat(pin.style.left)*w/100+'px');
      pin.style.setProperty('--dy',y-parseFloat(pin.style.top)*h/100+'px');
      placed.push([x,y,radius]);
    }
    const boxes=placed.map(([x,y,r])=>[x-r,y-24,x+r,y+24]);
    const ratio=w/1200;
    const named=new Set();
    for(const label of all('.routesMap g:not([hidden]) text',map)){
      const name=label.textContent.replace(/^(Las|Los) /,'');
      if(named.has(name)){label.style.visibility='hidden';continue}
      label.style.visibility='visible';
      label.style.fontSize=Math.max(8,Math.min(20,(label.closest('.zonas')?15:12)/ratio))+'px';
      label.removeAttribute('transform');
      const r=label.getBBox();
      const shift=[0,-17,18,-34,35,-50,52].find(d=>{
        const b=[r.x*ratio-3,r.y*ratio+d-3,(r.x+r.width)*ratio+3,(r.y+r.height)*ratio+d+3];
        if(b[0]<0||b[1]<0||b[2]>w||b[3]>h||boxes.some(t=>t[0]<b[2]&&t[2]>b[0]&&t[1]<b[3]&&t[3]>b[1]))return false;
        boxes.push(b);return true;
      });
      if(shift===undefined)label.style.visibility='hidden';
      else {named.add(name);label.setAttribute('transform','translate(0 '+shift/ratio+')')}
    }
  }
  document.fonts.ready.then(separate);
  new ResizeObserver(separate).observe(surface);
  const filters=all('[data-filter]',map),whole=map.querySelector('[data-all]');
  const peek=map.querySelector('.peek'),slot=peek.querySelector('div');
  let selected;
  function closePeek(){peek.hidden=true;slot.replaceChildren();selected?.removeAttribute('aria-current')}
  peek.querySelector('button').onclick=()=>{closePeek();selected?.focus({preventScroll:true})};
  function filter(kind){
    closePeek();
    whole.setAttribute('aria-pressed',!kind);
    filters.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===kind));
    all('[data-kind]',map).forEach(e=>{
      e.hidden=!!kind&&e.dataset.kind!==kind;
      e.dataset.filtered=e.hidden;
    });
    separate();
    if(kind){
      const pin=map.querySelector('.pin:not([hidden])');
      if(pin)view.scrollTo(pin.offsetLeft-view.clientWidth/2,pin.offsetTop-view.clientHeight/2);
    }
  }
  whole.onclick=()=>filter(null);
  filters.forEach(b=>b.onclick=()=>filter(b.getAttribute('aria-pressed')==='true'?null:b.dataset.filter));
  for(const pin of all('.pin',map)){
    pin.onclick=e=>{
      e.preventDefault();closePeek();
      selected=pin;pin.setAttribute('aria-current','location');
      const entries=pin.dataset.bundle
        ?all('.kind[data-kind="'+pin.dataset.kind+'"] .entry',map)
        :pin.members.map(member=>{
          return map.querySelector('.kind .entry:is('+member.hash+',[data-anchor="'+member.hash.slice(1)+'"])');
        });
      for(const item of entries){
        const clone=item.cloneNode(true);
        clone.removeAttribute('data-anchor');
        clone.removeAttribute('id');
        clone.querySelector('.point').open=entries.length===1;
        slot.append(clone);
        all('img',clone).forEach(img=>near.observe(img));
      }
      peek.hidden=false;
      if(entries.length===1)all('img',slot).forEach(revealImage);
      peek.querySelector('button').focus({preventScroll:true});
      if(peek.getBoundingClientRect().bottom>innerHeight)peek.scrollIntoView({block:'nearest'});
    };
  }
  map.addEventListener('keydown',e=>{if(e.key==='Escape'&&!peek.hidden)peek.querySelector('button').click()});
  filter(filters.length>5?(filters.find(b=>b.textContent==='Puertas')||filters[0]).dataset.filter:null);
  function zoom(f,x=view.clientWidth/2,y=view.clientHeight/2){
    const w=surface.offsetWidth,l=view.scrollLeft,t=view.scrollTop;
    surface.style.width=Math.max(view.clientWidth,Math.min(w*f,view.clientWidth*6))+'px';
    const ratio=surface.offsetWidth/w;
    if(ratio>1&&photo.dataset.zoomSrc){
      if(photo.complete)loadDetail();
      else photo.addEventListener('load',loadDetail,{once:true});
    }
    photo.sizes=surface.offsetWidth+'px';
    view.scrollTo((l+x)*ratio-x,(t+y)*ratio-y);
  }
  all('[data-zoom]',map).forEach(b=>b.onclick=()=>zoom(1.35**+b.dataset.zoom));
  view.addEventListener('dragstart',e=>e.preventDefault());
  view.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.target.closest('a'))return;
    view.setPointerCapture(e.pointerId);
    const x=e.clientX,y=e.clientY,l=view.scrollLeft,t=view.scrollTop;
    view.onpointermove=m=>view.scrollTo(l+x-m.clientX,t+y-m.clientY);
    view.onlostpointercapture=()=>{view.onpointermove=null};
  });
  let pinch=0;
  view.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch=distance(e)});
  function distance(e){const [a,b]=e.touches;return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
  view.addEventListener('touchmove',e=>{
    if(e.touches.length!==2||!pinch)return;
    e.preventDefault();
    const [a,b]=e.touches,r=view.getBoundingClientRect(),d=distance(e);
    zoom(d/pinch,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);
    pinch=d;
  },{passive:false});
});
let pushes=0;
one('.cup').onclick=e=>{
  const b=e.currentTarget;
  pushes++;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!still)b.style.transform='translateX('+pushes*21+'px)';
  if(pushes===3){
    if(!still)b.classList.add('fall');
    b.disabled=true;
    one('footer span').textContent='Todos los días, Luna. Todos los días.';
  }
};
