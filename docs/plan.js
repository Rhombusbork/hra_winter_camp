/* 과제 계획. 마감일은 조교단 사이트에서 가져온 DUE 를 그대로 쓰고, 계획은 members.json 의 plan 을 비밀번호로 푼 뒤 그린다 */
const text=(t,c,x)=>{const e=el(t,c);e.textContent=x;return e};
const seeClass=id=>{const b=button('수업 보기','todo-open',()=>openClass(id));return b};
function drawDue(){
  const today=new Date(new Date().toLocaleDateString('en-US',{timeZone:'Asia/Seoul'})).getTime();
  $('planDue').replaceChildren(...DUE.map(d=>{
    const m=/(\d+)월\s*(\d+)일/.exec(d.date),n=m?Math.round((new Date(+m[1]>=9?2026:2027,m[1]-1,+m[2])-today)/864e5):null,l=el('li',n<0&&n!==null?'past':'');
    l.append(text('b','',d.date),text('span','',plain(d.what)),text('em','',n===null?'':n<0?'지남':n?`${n}일 남음`:'오늘'));
    if(d.cls&&byId[d.cls])l.append(seeClass(d.cls));return l}))}
function drawPlan(p){
  if(!p)return;$('planHint').textContent=p.note;const body=$('planBody');body.replaceChildren();
  const rows=(title,list)=>{const u=el('ul','due-list weeks');u.append(...list.map(([k,v,w])=>{const l=el('li'),s=text('span','',v);if(w)s.append(text('small','',`기다리는 동안: ${w}`));l.append(text('b','',k),s);return l}));body.append(text('h3','weeks-title',title),u)};
  if(p.discuss){rows('함께 정할 것',p.discuss);body.append(text('h3','weeks-title','과제별 순서'))}
  for(const t of p.tasks){const a=el('article','task'),h=el('div','task-head'),o=el('ol','steps');
    h.append(text('h3','',t.name),text('span','',`${t.when} 발표`));if(t.cls&&byId[t.cls])h.append(seeClass(t.cls));
    o.append(...t.steps.map(s=>text('li','',s)));
    const d=el('details'),dl=el('dl');d.append(text('summary','','할 일 자세히'),dl);
    for(const[k,v]of[['나가서 할 일',t.out],['정리하고 만들 일',t.make]])if(v){const r=el('div');r.append(text('dt','',k),text('dd','',v));dl.append(r)}
    if(t.link){const r=el('div'),dd=el('dd'),x=text('a','',t.link[0]);x.href=t.link[1];x.target='_blank';x.rel='noopener';dd.append(x);r.append(text('dt','','고칠 곳'),dd);dl.append(r)}
    if(t.how){const r=el('div'),dd=el('dd'),l=el('ol');l.append(...t.how.map(x=>text('li','',x)));dd.append(l);r.append(text('dt','','조사 방식'),dd);dl.append(r)}
    a.append(h,o,d);body.append(a)}
  rows('언제 무엇을 할까요',p.weeks);if(p.weeksNote)body.lastChild.before(text('p','weeks-note',p.weeksNote))}
