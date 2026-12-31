/* 조원별 할 일. 체크, 낸 파일, 아카이브는 Apps Script 가 쌓아 둔 기록(EVENTS)을 처음부터 읽어 만든다. API 가 없으면 체크만 이 기기에 남긴다 */
let MEMBERS=[],API='',TOKEN='',EVENTS=[],WHO=null,loaded=false,doneOpen=false,queue=Promise.resolve();
const PENDING=[],NOTE={},MAX=25; // MB
const plain=h=>new DOMParser().parseFromString(h,'text/html').body.textContent;
const all=()=>MEMBERS.flatMap(m=>m.mine.map(t=>({...t,who:m.name}))),taskOf=id=>all().find(t=>t.id===id);
const labelOf=id=>{const t=taskOf(id);return t?`${t.who} ${plain(t.what)}`:id};
// 9월 이후는 2026년, 나머지는 2027년. 날짜가 없으면 맨 뒤
const dueAt=t=>{const m=/(\d+)\/(\d+)/.exec(t.due||'');return m?new Date(+m[1]>=9?2026:2027,m[1]-1,+m[2]+1).getTime():Infinity};
const byDue=(a,b)=>{const x=dueAt(a),y=dueAt(b);return x===y?0:x-y};
const day_=t=>new Date(t).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'});
const when=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const button=(text,cls,fn)=>{const b=el('button',cls);b.type='button';b.textContent=text;b.onclick=fn;return b};

function state(){
  const done=new Set(),files={},gone={};
  if(!API)MEMBERS.forEach(m=>mem.get('done:'+m.name,[]).forEach(id=>done.add(/^mine\d+$/.test(id)?m.mine[id.slice(4)]?.id:id)));
  for(const e of [...EVENTS,...PENDING]){
    if(e.type==='check')e.on?done.add(e.task):done.delete(e.task);
    else if(e.type==='file'||e.type==='link')(files[e.task]??=[]).push({...e,hidden:false});
    else if(e.type==='hide'||e.type==='unhide'){const f=(files[e.task]||[]).find(f=>f.n===e.file);if(f)f.hidden=e.type==='hide'}
    else if(e.type==='archive')e.tasks.forEach(id=>gone[id]??=e.t);
    else if(e.type==='restore')delete gone[e.task]}
  return{done,files,gone}}

/* 저장소와 주고받기. 순서가 섞이지 않게 하나씩 보낸다 */
function call(body){
  const run=queue.then(async()=>{
    const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({token:TOKEN,...body})}),d=await r.json();
    if(!d.ok)throw new Error(d.error);if(d.events.length>=EVENTS.length)EVENTS=d.events;loaded=true});
  queue=run.catch(()=>{});return run}
async function send(ev,label){ // 화면을 먼저 바꾸고, 저장하지 못하면 되돌린다
  const p={...ev,t:new Date().toISOString()};PENDING.push(p);draw();say('');
  try{await call({...ev,label})}catch(x){say('저장하지 못해서 되돌려 놓았어요. 인터넷을 확인하고 다시 눌러 주세요')}
  PENDING.splice(PENDING.indexOf(p),1);draw()}
const say=t=>{$('syncMsg').textContent=t};
async function refresh(){if(!API)return;
  try{await call({type:'list'});say('')}catch(x){say(loaded?'':'체크와 파일을 불러오지 못했어요. 새로고침해 주세요')}draw()}
addEventListener('visibilitychange',()=>{if(!document.hidden&&MEMBERS.length)refresh()});
addEventListener('beforeunload',e=>{if(PENDING.length||Object.values(NOTE).some(n=>n.busy))e.preventDefault()});

const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]||'');r.onerror=no;r.readAsDataURL(f)});
async function upload(id,list){
  const bad=[];let i=0;
  for(const f of list){NOTE[id]={busy:true,text:`${f.name} 올리는 중${list.length>1?` (${++i}/${list.length})`:''}`};draw();
    if(f.size>MAX*1048576){bad.push(`${f.name}: ${MAX}MB보다 커요. 드라이브나 유튜브에 올리고 링크로 내 주세요`);continue}
    if(!f.size){bad.push(`${f.name}: 빈 파일이에요`);continue}
    try{await call({type:'file',task:id,label:labelOf(id),name:f.name,mime:f.type,data:await read(f)})}
    catch(x){await call({type:'list'}).catch(()=>{});bad.push(`${f.name}: 올렸는지 확인하지 못했어요. 목록에 없으면 다시 내 주세요`)}}
  if(bad.length)NOTE[id]={text:bad.join('\n')};else delete NOTE[id];draw()}
function addLink(id){
  let url=prompt('낼 링크를 붙여 넣어 주세요');if(!url||!(url=url.trim()))return;
  if(!/^https?:\/\/\S+$/i.test(url)){NOTE[id]={text:'https://로 시작하는 주소를 넣어 주세요'};return draw()}
  delete NOTE[id];send({type:'link',task:id,url,name:url.replace(/^https?:\/\/(www\.)?/i,'').slice(0,60)},labelOf(id))}

function fileLine(f,canHide){
  const p=el('div','got'),a=el('a');a.textContent=f.name;a.target='_blank';a.rel='noopener noreferrer';
  a.href=f.type==='file'?`https://drive.google.com/file/d/${encodeURIComponent(f.id)}/view`:/^https?:\/\//i.test(f.url)?f.url:'#';
  const s=el('small');s.textContent=when(f.t);p.append(a,s);
  if(canHide&&f.n){const b=button('빼기','quiet',()=>{if(confirm(`「${f.name}」을 목록에서 뺄까요?\n아카이브의 바뀐 기록에서 되돌릴 수 있어요.`))send({type:'hide',task:f.task,file:f.n},labelOf(f.task))});b.setAttribute('aria-label',f.name+' 목록에서 빼기');p.append(b)}
  return p}

function row(t,s){
  const done=s.done.has(t.id),late=!done&&dueAt(t)<=Date.now(),r=el('li',done?'done':late?'late':'');
  r.innerHTML=`<label><input type="checkbox"${done?' checked':''}><span class="d">${t.due}${late?'<em>마감 지남</em>':''}</span><span class="w">${t.what}${t.sub?`<small>${t.sub}</small>`:''}</span></label>`;
  const box=r.querySelector('input');box.dataset.k=t.id;box.disabled=!!API&&!loaded;
  box.onchange=()=>{const on=box.checked;if(API)return send({type:'check',task:t.id,on},labelOf(t.id));
    const d=state().done;on?d.add(t.id):d.delete(t.id);mem.set('done:'+t.who,MEMBERS.find(m=>m.name===t.who).mine.map(x=>x.id).filter(x=>d.has(x)));draw()};
  const more=el('div','more');(s.files[t.id]||[]).filter(f=>!f.hidden).forEach(f=>more.append(fileLine(f,true)));
  const n=NOTE[t.id];if(n){const p=el('p',n.busy?'note busy':'note');p.setAttribute('role',n.busy?'status':'alert');p.textContent=n.text;more.append(p)}
  const acts=el('div','acts');
  if(API){const inp=el('input');inp.type='file';inp.multiple=true;inp.hidden=true;inp.onchange=()=>{if(inp.files.length)upload(t.id,[...inp.files])};
    const f=button('파일 내기','todo-open',()=>inp.click()),l=button('링크 내기','todo-open',()=>addLink(t.id));
    f.dataset.k='f'+t.id;l.dataset.k='l'+t.id;f.disabled=l.disabled=!loaded||!!n?.busy;acts.append(inp,f,l)}
  if(t.cls)acts.append(button('수업 보기','todo-open',()=>openClass(t.cls)));
  if(acts.children.length)more.append(acts);r.append(more);return r}

function draw(){
  const s=state(),m=MEMBERS.find(x=>x.name===WHO),box=$('person'),key=document.activeElement?.dataset?.k;
  [...$('names').children].forEach(b=>b.setAttribute('aria-expanded',!!m&&b.textContent===WHO));
  $('tools').hidden=!API;$('meet').disabled=$('archive').disabled=!loaded;$('files').hidden=!!API||!$('openFolder').href;
  box.hidden=!m;if(!m)return;
  const mine=m.mine.filter(t=>!s.gone[t.id]).map(t=>({...t,who:m.name})).sort(byDue),left=mine.filter(t=>!s.done.has(t.id)),done=mine.filter(t=>s.done.has(t.id));
  box.innerHTML='<h3><span></span><small></small></h3>';box.querySelector('span').textContent=m.name;
  box.querySelector('small').textContent=API&&!loaded?'불러오는 중':`${left.length}개 남음`;
  if(left.length){const u=el('ul');u.append(...left.map(t=>row(t,s)));box.append(u)}else box.append(el('p','none','남은 할 일이 없어요'));
  if(done.length){const d=el('details'),u=el('ul');d.open=doneOpen;d.append(el('summary','',`끝낸 일 ${done.length}개`),u);u.append(...done.map(t=>row(t,s)));d.ontoggle=()=>{doneOpen=d.open};box.append(d)}
  if(key){const to=[...box.querySelectorAll('[data-k]')].find(x=>x.dataset.k===key);(to?.closest('details:not([open])')?.querySelector('summary')||to)?.focus({preventScroll:true})}}

function show(name,move){WHO=name;doneOpen=false;draw();if(!name)return;mem.set('who',name);refresh();
  if(move)$('person').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'})}

/* 회의 정리와 아카이브 */
const box2=()=>$('box'),openBox=title=>{$('bTitle').textContent=title;$('bBody').replaceChildren();$('bFoot').replaceChildren();if(!box2().open)box2().showModal();return $('bBody')};
function meet(){
  const s=state(),body=openBox('회의 정리'),go=button('','primary',()=>{const ids=picked();box2().close();send({type:'archive',tasks:ids},ids.map(labelOf).join(', '))});
  const picked=()=>[...body.querySelectorAll('input:checked')].map(i=>i.value),count=()=>{const n=picked().length;go.textContent=n?`고른 ${n}개를 아카이브로 옮기기`:'옮길 일을 골라 주세요';go.disabled=!n};
  body.append(el('p','','이제 안 봐도 되는 일을 골라 주세요. 끝낸 일은 미리 골라 두었어요. 낸 파일은 그대로 남아요.'));
  for(const m of MEMBERS){const ts=m.mine.filter(t=>!s.gone[t.id]).sort(byDue);if(!ts.length)continue;
    const h=el('h3');h.textContent=m.name;const u=el('ul','todo');
    ts.forEach(t=>{const d=s.done.has(t.id),n=(s.files[t.id]||[]).filter(f=>!f.hidden).length;
      const l=el('li','',`<label><input type="checkbox"${d?' checked':''}><span>${t.what}<small>${t.due} · ${d?'끝냄':'아직 안 끝냄'}${n?` · 파일 ${n}개`:''}</small></span></label>`);l.querySelector('input').value=t.id;u.append(l)});
    body.append(h,u)}
  body.onchange=count;count();$('bFoot').append(go)}
function archive(){
  const s=state(),body=openBox('아카이브'),groups={};body.onchange=null;
  all().filter(t=>s.gone[t.id]).forEach(t=>(groups[s.gone[t.id]]??=[]).push(t));
  const again=(ev,label)=>{send(ev,label).then(()=>{if(box2().open)archive()});archive()};
  const keys=Object.keys(groups).sort().reverse();if(!keys.length)body.append(el('p','','아직 옮긴 일이 없어요. 회의 정리에서 옮길 수 있어요.'));
  keys.forEach(k=>{body.append(el('h3','',`${day_(k)}에 옮긴 일`));const u=el('ul','arch');
    groups[k].forEach(t=>{const l=el('li','',`<div><b></b> ${t.what}<small>${t.due}${s.done.has(t.id)?'':' · 안 끝내고 옮김'}</small></div>`);l.querySelector('b').textContent=t.who;
      (s.files[t.id]||[]).filter(f=>!f.hidden).forEach(f=>l.firstChild.append(fileLine(f)));
      l.append(button('되돌리기','todo-open',()=>again({type:'restore',task:t.id},labelOf(t.id))));u.append(l)});body.append(u)});
  const d=el('details'),u=el('ul','arch');d.append(el('summary','','바뀐 기록'),u);
  const text=e=>({check:e.on?'끝냄으로 체크':'체크를 풂',file:`파일을 냄: ${e.name}`,link:`링크를 냄: ${e.name}`,hide:'파일을 목록에서 뺌',unhide:'뺀 파일을 되돌림',archive:'아카이브로 옮김',restore:'아카이브에서 되돌림'})[e.type];
  [...EVENTS].reverse().forEach(e=>{const l=el('li'),v=el('div'),b=el('small');v.textContent=(e.tasks||[e.task]).map(labelOf).join(', ');
    const f=e.type==='hide'&&(s.files[e.task]||[]).find(f=>f.n===e.file);b.textContent=`${when(e.t)} · ${text(e)}${f?': '+f.name:''}`;v.append(b);l.append(v);
    if(f?.hidden&&!EVENTS.some(x=>x.n>e.n&&x.type==='hide'&&x.file===e.file))l.append(button('되돌리기','todo-open',()=>again({type:'unhide',task:e.task,file:e.file},labelOf(e.task))));u.append(l)});
  if(EVENTS.length)body.append(d)}

function unlock({team,members,folder,api,token,plan}){
  drawPlan(plan);
  MEMBERS=members;API=api||'';TOKEN=token||'';
  if(folder){$('openFolder').href=`https://drive.google.com/drive/folders/${folder}`;if(!API)$('fileList').src=`https://drive.google.com/embeddedfolderview?id=${folder}#list`}
  $('lock').hidden=true;$('names').hidden=false;$('teamTitle').textContent=`${team} 조원별 할 일`;$('hint').textContent='이름을 누르면 그 사람의 할 일이 나와요';
  MEMBERS.forEach(({name})=>{const b=button(name,'',()=>show(b.getAttribute('aria-expanded')==='true'?null:name,true));b.setAttribute('aria-controls','person');$('names').append(b)});
  $('meet').onclick=meet;$('archive').onclick=archive;$('bClose').onclick=()=>box2().close();box2().onclick=e=>{if(e.target===box2())box2().close()};
  const who=mem.get('who',null);if(MEMBERS.some(m=>m.name===who))show(who);else{draw();refresh()}}
