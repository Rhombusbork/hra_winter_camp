const CATS={cl:['고전','--c-classic'],sp:['특강','--c-special'],bz:['경영','--c-biz'],et:['기타','--c-etc'],op:['운영','--c-ops']};
const DAYS=[['1/26','화'],['1/27','수'],['1/28','목'],['1/29','금'],['1/30','토'],['1/31','일'],['2/1','월'],['2/2','화']];
const $=id=>document.getElementById(id), el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const byId=Object.fromEntries(S.map(s=>[s.id,s])), pad=n=>String(n).padStart(2,'0');
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('camp:'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('camp:'+k,JSON.stringify(v))}catch(e){}}};
const time=s=>`${pad(s.s)}:00~${pad(s.e-1)}:50`;

/* 구분 필터 */
const off=new Set();let only=false;
function filter(){document.querySelectorAll('.card[data-id]').forEach(c=>{const s=byId[c.dataset.id],d=off.has(s.cat)||(only&&!s.task);c.classList.toggle('dim',d);c.tabIndex=d?-1:0})}
for(const[k,[n,v]]of Object.entries(CATS)){const b=el('button','chip',`<i style="--dot:var(${v})"></i>${n}`);b.type='button';b.setAttribute('aria-pressed','true');
  b.onclick=()=>{off.has(k)?off.delete(k):off.add(k);b.classList.toggle('off',off.has(k));b.setAttribute('aria-pressed',!off.has(k));filter()};$('legend').append(b)}
{const b=el('button','chip tasks','<i></i>과제 있는 수업만');b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{only=!only;b.setAttribute('aria-pressed',only);filter()};$('legend').append(b)}

/* 시간표 */
function card(s){
  const b=el('button',`card ${s.cat}${s.cat==='op'?' ops':''}${s.reserve?' reserve':''}${s.e-s.s===1?' one':''}`);b.type='button';b.dataset.id=s.id;
  b.innerHTML=`<span class="who">${s.label||s.who}</span>`+(s.sub?`<span class="sub">${s.sub}</span>`:'')+(s.reserve?'<span class="sub" style="color:#ffb0a6;font-weight:700;margin-top:auto">예비) 강대현<br>한국 경제사</span>':'')+(s.task?'<span class="dot" title="과제 있음"></span>':'');
  b.onclick=()=>openClass(s.id);return b}
const R=h=>h-6,grid=$('grid');
DAYS.forEach(([d,w],i)=>{const e=el('div','dayhead',`<span>${i+1}일차</span><b>${d} (${w})</b>`);e.style.gridArea=`1/${i+2}`;grid.append(e)});
for(let h=8;h<=22;h++){const e=el('div','hour',h);e.style.gridRow=R(h);grid.append(e)}
[[8,3,10,'<span>08:00</span> 아침 식사'],[12,2,10,'<span>12:00</span> 점심 식사'],[18,2,9,'<span>18:00</span> 저녁 식사'],[22,2,9,'22:00 정리, 자유시간, 취침']].forEach(([h,a,z,t])=>{const e=el('div','meal'+(h===22?' free':''),t);e.style.gridRow=R(h);e.style.gridColumn=`${a}/${z}`;grid.append(e)});
S.forEach(s=>{const c=card(s);c.style.gridColumn=s.day+1;c.style.gridRow=`${R(s.s)}/${R(s.e)}`;grid.append(c)});
let day=1;
DAYS.forEach(([d,w],i)=>{const b=el('button','',`${i+1}일차<b>${d} (${w})</b>`);b.type='button';b.role='tab';b.onclick=()=>{day=i+1;list()};$('daytabs').append(b)});
function list(){
  [...$('daytabs').children].forEach((b,i)=>b.setAttribute('aria-selected',i+1===day));
  const rows=S.filter(s=>s.day===day).map(s=>[s.s+(s.s===8?.1:0),`${pad(s.s)}:00<br>${pad(s.e-1)}:50`,card(s)]);
  if(day>1)rows.push([8,'08:00',el('div','mealrow','아침 식사')]);rows.push([12,'12:00',el('div','mealrow','점심 식사')]);if(day<8)rows.push([18,'18:00',el('div','mealrow','저녁 식사')]);
  $('dayitems').replaceChildren(...rows.sort((a,b)=>a[0]-b[0]).map(([,t,n])=>{const r=el('div','row',`<time>${t}</time>`);r.append(n);return r}));filter()}
const views=[...$('viewToggle').children],setView=v=>{document.body.dataset.view=v;views.forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};
views.forEach(b=>b.onclick=()=>{setView(b.dataset.v);mem.set('view',b.dataset.v)});
setView(mem.get('view',matchMedia('(max-width:860px)').matches?'list':'grid'));list();

/* 수업 내용 창 */
const dlg=$('dlg'),li=a=>a.map(x=>`<li>${x}</li>`).join('');
const block=d=>({h:()=>`<h3>${d.x}</h3>`,p:()=>`<p>${d.x}</p>`,lead:()=>`<p class="lead">${d.x}</p>`,grp:()=>`<p class="grp">${d.x}</p>`,note:()=>`<p class="lead">${d.x}</p>`,
  ul:()=>`<ul>${li(d.items)}</ul>`,ol:()=>`<ol start="${d.start||1}">${li(d.items)}</ol>`,kv:()=>`<ul>${li(d.items.map(([k,v])=>`${k}: ${v}`))}</ul>`,
  todo:()=>`<ul>${li(d.items.map(([k,v])=>k+(v?`<br><small>${v}</small>`:'')))}</ul>`,links:()=>`<ul>${li(d.items.map(([k,u])=>`<a href="${u}" target="_blank" rel="noopener">${k}</a>`))}</ul>`}[d.t]||(()=>''))();
function openClass(id){const s=byId[id];if(!s)return;const[d,w]=DAYS[s.day-1];
  $('sheet').className='sheet '+s.cat;$('dCat').textContent=s.kind;$('dTitle').textContent=s.label||s.who;$('dTopic').textContent=s.topic||'';
  $('dWhen').textContent=`${d} (${w}) ${time(s)}`;$('dWho').textContent=s.cat==='op'?'운영':s.who;$('dHrs').textContent=`${s.e-s.s}시간`;
  $('dBody').innerHTML=(s.detail||[]).map(block).join('')||'<p class="empty">아직 안내된 내용이 없어요.</p>';dlg.showModal();$('dBody').scrollTop=0}
$('dClose').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
DUE.forEach(d=>{const l=el('li'),b=el(d.cls?'button':'div','',`<b>${d.date}</b><span>${d.what}</span>`);if(d.cls){b.type='button';b.onclick=()=>openClass(d.cls)}l.append(b);$('due').append(l)});
$('changed').textContent=CHANGED;

/* 조원별 할 일 */
let MEMBERS=[];
function show(name,move){
  const m=MEMBERS.find(x=>x.name===name);[...$('names').children].forEach(b=>b.setAttribute('aria-expanded',!!m&&b.textContent===name));
  const box=$('person');box.hidden=!m;if(!m)return;
  const done=new Set(mem.get('done:'+name,[])),total=m.mine.length;
  box.innerHTML=`<h3>${name}<small id="count"></small></h3><ul></ul>`;
  const count=()=>$('count').textContent=`${total}개 중 ${done.size}개 끝냄`,u=box.querySelector('ul');
  m.mine.forEach((t,i)=>{
    const id='mine'+i,r=el('li',done.has(id)?'done':'');
    r.innerHTML=`<label><input type="checkbox"${done.has(id)?' checked':''}><span class="d">${t.due}</span><span class="w">${t.what}${t.sub?`<small>${t.sub}</small>`:''}</span></label>`;
    r.querySelector('input').onchange=e=>{e.target.checked?done.add(id):done.delete(id);r.classList.toggle('done',e.target.checked);mem.set('done:'+name,[...done]);count()};
    if(t.cls){const b=el('button','todo-open','수업 보기');b.type='button';b.setAttribute('aria-label',t.what+' 수업 보기');b.onclick=()=>openClass(t.cls);r.append(b)}
    u.append(r)});
  count();mem.set('who',name);if(move)box.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'})}
function unlock({team,members,folder}){if(folder){$('fileList').src=`https://drive.google.com/embeddedfolderview?id=${folder}#list`;$('openFolder').href=`https://drive.google.com/drive/folders/${folder}`;$('files').hidden=false}
MEMBERS=members;$('lock').hidden=true;$('names').hidden=false;$('teamTitle').textContent=`${team} 조원별 할 일`;$('hint').textContent='이름을 누르면 그 사람의 할 일이 나와요';
MEMBERS.forEach(({name})=>{const b=el('button','',name);b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','person');
  b.onclick=()=>show(b.getAttribute('aria-expanded')==='true'?null:name,true);$('names').append(b)});
show(mem.get('who',null))}

/* 비밀번호로 풀기. 푼 열쇠를 이 기기에 남겨 다음에는 묻지 않는다 */
const un64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),to64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const encrypted=fetch('members.enc.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('load');return r.json()});encrypted.catch(()=>{});
const decrypt=async(raw,e)=>{const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(e.iv)},k,un64(e.data))))};
$('lock').onsubmit=async ev=>{ev.preventDefault();const msg=$('pwMsg'),go=$('pwGo');msg.textContent='확인하는 중이에요';go.disabled=true;let e;
  try{e=await encrypted}catch(x){msg.textContent='할 일을 불러오지 못했어요. 새로고침해 주세요';go.disabled=false;return}
  try{const base=await crypto.subtle.importKey('raw',new TextEncoder().encode($('pw').value.trim()),'PBKDF2',false,['deriveBits']);
    const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:un64(e.salt),iterations:e.iter},base,256);
    const d=await decrypt(raw,e);mem.set('key',{salt:e.salt,raw:to64(raw)});msg.textContent='';unlock(d)}
  catch(x){msg.textContent='비밀번호가 맞지 않아요';$('pw').select()}
  go.disabled=false};
(async()=>{const k=mem.get('key',null);if(!k)return;try{const e=await encrypted;if(k.salt===e.salt)unlock(await decrypt(un64(k.raw),e))}catch(x){}})();

/* 시간표와 할 일 전환. 주소 끝에 #todo 를 붙이면 할 일부터 열린다 */
const pages=[...$('pages').children];
function page(){const p=location.hash==='#todo'?'todo':'time';
  $('pageTime').hidden=p!=='time';$('pageTodo').hidden=p!=='todo';$('title').textContent=p==='time'?'2027 겨울 캠프 시간표':'2027 겨울 캠프 할 일';
  pages.forEach(a=>a.dataset.p===p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}
pages.forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.getAttribute('href'));page()});
addEventListener('popstate',page);addEventListener('hashchange',page);page();
