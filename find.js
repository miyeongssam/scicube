// 문제 찾기(원장 2026-12-24 「고쳐서 올려」): 위 줄 돋보기 → #/찾기/{친 글}. 출처를 어떤 꼴로 쳐도, 태그나 문제 속 낱말로도 찾는다
(function(){
// 문제 찾기: 연도 · 월 · 학년 · 과목 · 번호를 어떤 꼴로 쳐도 읽는다(띄어쓰기 · 점 · 줄표 · 0 없어도)
window.scParse=function(s){const f={};let t=' '+s.normalize('NFKC').toLowerCase().replace(/[()\[\],·_~]/g,' ')+' ';const cut=(r,fn)=>{let hit=false;t=t.replace(r,(...a)=>{hit=true;fn(...a);return ' '});return hit};
 cut(/고\s*([123])(?!\d)|([123])\s*학년/,(m,a,b)=>f.g='고'+(a||b));
 if(!f.g)cut(/고\s*([123])(?=\d)/,(m,a)=>f.g='고'+a);
 // 과목 + (번호): che2-04 · che204 · ch2 4 · 화학2 4번 · 화2-4 · 화학ii
 const E={physics:'phy',phy:'phy',ph:'phy',chem:'che',che:'che',ch:'che',bio:'bio',bi:'bio',ear:'ear',es:'ear',sci:'sci'},K={물:'phy',화:'che',생:'bio',지:'ear'};
 const num='(?:\\s*[-.]?\\s*(\\d{1,2})(?!\\d)\\s*번?)?';
 cut(new RegExp('(통합\\s*과학|통과|sci)(?:1(?=\\s*-|\\s+\\d))?'+num),(m,a,n)=>{f.s='sci';if(n)f.n=+n})||
 cut(new RegExp('(?:(physics|phy|ph|chem|che|ch|bio|bi|ear|es)|(?<![가-힣])(물리학|물리|물(?=\\s*[12i])|화학|화(?=\\s*[12i])|생명과학|생명|생물|생(?=\\s*[12i])|지구과학|지구|지(?=\\s*[12i]))(?=[\\s\\d\\-.i]|$))\\s*(ii|i|[12])?'+num),(m,e,k,r,n)=>{f.s=(e?E[e]:K[k[0]])+(r?(r==='ii'||r==='2'?'2':'1'):'');if(n)f.n=+n});
 cut(/(\d{1,2})\s*번/,(m,n)=>{if(f.n==null)f.n=+n});
 // 연도 + 월: 201307 · 20137 · 2013.7 · 2013년 7월 · 13년 7월 · 13.07
 cut(/(20[0-3]\d)\s*(?:년|학년도)?\s*[-.\/]?\s*(1[0-2]|0?[1-9])(?!\d)\s*월?/,(m,y,mo)=>{f.y=y;f.m=+mo})||
 cut(/(20[0-3]\d)\s*년?/,(m,y)=>f.y=y)||
 cut(/(?<!\d)([12]\d)\s*(?:년\s*|[-.\/])\s*(1[0-2]|0?[1-9])(?!\d)\s*월?/,(m,y,mo)=>{f.y='20'+y;f.m=+mo})||
 cut(/(?<!\d)([12]\d)(0[1-9]|1[0-2])(?!\d)/,(m,y,mo)=>{f.y='20'+y;f.m=+mo})||
 cut(/(?<!\d)([12]\d)\s*년/,(m,y)=>f.y='20'+y);
 cut(/(1[0-2]|0?[1-9])\s*월/,(m,k)=>f.m=+k);
 cut(/수능/,()=>f.m=f.m||11);cut(/모의고사|모의평가|모평|학력평가|학평|평가원|교육청|기출/g,()=>{});
 if(f.n==null&&(f.y||f.s))cut(/(?<![\d.])0?(\d{1,2})(?![\d.%])(?=\s|$)/,(m,n)=>f.n=+n);
 f.w=t.replace(/[-.]/g,' ').split(/\s+/).filter(Boolean);return f};
// 태그로 찾기(원장 2026-12-25 「탄성, 위치 에너지처럼 모두 맞는 것만」): 쉼표로 나눈 말이 모두 맞는 문항만.
// 말이 태그 이름과 똑같으면 그 태그와 그 말로 끝나는 태그(위치에너지 → 탄성위치에너지 · 단원 이름은 빼고) · 아니면 그 글자가 든 태그나 문제 글. 연도 · 과목 · 번호는 위 scParse로
const N=t=>t.normalize('NFKC').toLowerCase().replace(/\s/g,'');
let IX=null;
// 뜻이 여럿인 말은 태그가 「주기(운동)」「주기(주기율표)」처럼 나뉘어 온다(2026-12-27). 「주기」를 치면 모두 묶어 보이고 뜻 단추를 맨 위에
const SP={기기와발전:'기기와 발전',지구시스템:'지구 시스템',광합성색소:'광합성 색소',수소생산:'수소 생산',물의성질:'물의 성질',물의밀도:'물의 밀도',전자기유도:'전자기 유도',전기분해:'전기 분해',식물군집:'식물 군집',생명체구성:'생명체 구성',비생물요소:'비생물 요소',효소종류:'효소 종류',소비전력:'소비 전력',이온수:'이온 수',분자수:'분자 수'};
function ix(){if(IX)return IX;const tag=new Map(),show={},sense={},nm={};
 Object.values(byId).forEach(q=>(q['태그']||[]).forEach(t=>{const k=N(t);if(!k)return;if(!tag.has(k))tag.set(k,new Set());tag.get(k).add(q.id);show[k]=show[k]||t}));
 // 보이는 이름은 띄어 쓴 것(단원 이름 · 개념 카드 이름)을 먼저
 Object.values(C).forEach(c=>{[c['이름'],...String(c['다른이름']||'').split(' · ')].forEach(n=>{if(n&&show[N(n)])show[N(n)]=n})});
 const unit=new Set();Object.values(byId).forEach(q=>{const n=UNAME(keyOf(q)),k=N(n||'');if(!k)return;unit.add(k);unit.add(N(q['단원키'].split(':')[1]||''));if(show[k])show[k]=n});
 Object.values(C).forEach(c=>{[c['이름'],...String(c['다른이름']||'').split(' · ')].forEach(n=>{if(n&&!nm[N(n)])nm[N(n)]=n})});
 tag.forEach((_,k)=>{const m=/^(.+?)\((.+)\)$/.exec(k);if(!m)return;(sense[m[1]]=sense[m[1]]||[]).push(k);const o=/^(.+?)\((.+)\)$/.exec(show[k]);show[k]=(nm[m[1]]||o[1])+' ('+(SP[m[2]]||o[2])+')'});
 Object.keys(sense).forEach(b=>{if(sense[b].length<2)delete sense[b]});
 return IX={tag,show,unit,sense}}
// 태그 하나가 가리키는 문항 — 「비분리 · 부도체 · 무중력」처럼 앞에 붙어 다른 뜻이 되는 말은 넣지 않는다
const ts={};function tagSet(w){if(ts[w])return ts[w];const {tag,unit,sense}=ix(),s=new Set(tag.get(w));(sense[w]||[]).forEach(k=>tag.get(k).forEach(i=>s.add(i)));
 if(w.length>1)tag.forEach((v,k)=>{if(k!==w&&k.endsWith(w)&&!unit.has(k)&&!/^[비부반무]$/.test(k.slice(0,-w.length)))v.forEach(i=>s.add(i))});return ts[w]=s}
const stemN=q=>q._n=q._n||N(q['문제'].replace(/<[^>]+>/g,''));
const wordQ=(q,w)=>{const {tag,sense}=ix();if(tag.has(w)||sense[w])return tagSet(w).has(q.id);return tagPart(w).has(q.id)||stemN(q).includes(w)};
const tp={};function tagPart(w){if(tp[w])return tp[w];const s=new Set();ix().tag.forEach((v,k)=>{if(k.includes(w))v.forEach(i=>s.add(i))});return tp[w]=s}
const ORD=(a,b)=>(+b['메타']['연도']*100+ +b['메타']['월'])-(+a['메타']['연도']*100+ +a['메타']['월'])||(a.id<b.id?-1:1);
function srcQ(q,g){const M=q['메타'],p=q.id.split('-');
 return !(g.s&&!(p[3]||'').startsWith(g.s)||g.g&&M['학년']!==g.g||g.y&&M['연도']!==g.y||g.m&&+M['월']!==g.m||g.n!=null&&+p[p.length-1]!==g.n)}
// 말 하나(쉼표 사이) → 맞는지 보는 함수
function test(part){const w=N(part);if(ix().tag.has(w)||ix().sense[w])return q=>wordQ(q,w);
 const f=scParse(part),src=!!(f.s||f.g||f.y||f.m||f.n!=null),ws=f.w.map(N);
 if(src&&!ws.length)return q=>srcQ(q,f);
 if(tagPart(w).size)return q=>wordQ(q,w);
 if(src){const W=part.split(/\s+/).map(N).filter(Boolean),alt=f.s&&!/[12]$/.test(f.s)&&!f.g&&!f.y&&!f.m&&f.n==null;   // 「화학 반응」처럼 과목 이름이 낱말인 때
  return q=>srcQ(q,f)&&ws.every(x=>wordQ(q,x))||alt&&W.every(x=>wordQ(q,x))}
 return q=>ws.every(x=>wordQ(q,x))}
const parts=v=>v.split(/[,，]/).map(x=>x.trim()).filter(Boolean);
window.scFindQ=function(s){window.scLoose='';const P=parts(s);if(!P.length)return [];
 const T=P.map(test),r=Object.values(byId).filter(q=>T.every(t=>t(q))).sort(ORD);
 if(r.length||P.length>1)return r;
 // 출처로 찾았는데 하나도 없으면 조건을 하나씩 빼서 가장 가까운 것
 const f=scParse(P[0]);if(f.w.length)return r;
 for(const k of ['g','n','m','s','y'])if(f[k]!=null){const g={...f};delete g[k];if(!(g.s||g.g||g.y||g.m||g.n!=null))continue;const l=Object.values(byId).filter(q=>srcQ(q,g)).sort(ORD);if(l.length){window.scLoose=k;return l}}
 return r};
const adm=()=>!!window.scIsAdmin;
let hid=false,cur=null,shown=50,picked='',y0=0;const sel=new Set();
// 고를 태그: 앞에 적은 말에 모두 맞는 문항이 있는 태그만, 많은 것부터 8개. 같은 문항만 가리키는 비슷한 말은 하나로
function sugg(v){const a=v.split(/[,，]/),last=a.pop(),w=N(last),{tag,show,sense}=ix(),S=sense[w]||[];if(!w||picked===w&&!S.length)return [];
 const T=a.map(x=>x.trim()).filter(Boolean).map(test),ok={},pass=i=>ok[i]!=null?ok[i]:(ok[i]=(!byId[i]['숨김']||hid)&&T.every(t=>t(byId[i]))),g={};
 if(!tag.has(w)&&/^[\d.\-]+$/.test(w))return [];
 tag.forEach((_,k)=>{if(!k.includes(w)||S.length&&!S.includes(k)&&(w.length<2||!k.endsWith(w)&&!k.startsWith(w)))return;const l=[...tagSet(k)].filter(pass).sort();if(!l.length)return;const key=l.join();if(!g[key]||k===w||S.includes(k)||g[key][2]!==w&&k.includes('위치에너지'))g[key]=[show[k],l.length,k]});
 const r=Object.values(g).sort((x,z)=>S.includes(z[2])-S.includes(x[2])||(z[2]===w)-(x[2]===w)||z[1]-x[1]).slice(0,8);
 return r.length===1&&r[0][2]===w?[]:r}
const sub=t=>esc(t).replace(/([A-Z][a-z]?|\))(\d+)/g,'$1<sub>$2</sub>');
function row(q){return `<div class="fr2"><label><input type="checkbox" data-i="${q.id}" ${sel.has(q.id)?'checked':''} aria-label="고르기"></label><a class="frow" href="#/문항/${q.id}"><b>${esc(srcCode(q['출처']))}</b>${q['숨김']?'<span class="hid">학생에게 안 보임</span>':''}<span class="t">${sub(stemFirst(q))}</span><span class="u">${esc(UNAME(keyOf(q)))}</span></a></div>`}
function bar(ids){const n=ids.filter(i=>sel.has(i)).length,a=document.getElementById('fAll'),b=document.getElementById('fGo');if(!a)return;a.checked=n>0&&n===ids.length;a.indeterminate=n>0&&n<ids.length;b.disabled=!n;b.textContent=n?n+'문항 풀기':'풀 문제를 고르세요'}
function list(v){const R=document.getElementById('fr');if(!R)return;if(!v.trim()){R.innerHTML='';return}
 const M=scFindQ(v),h=M.filter(q=>q['숨김']).length,L=M.filter(q=>!q['숨김']||hid),ids=L.map(q=>q.id),sg=sugg(v),H=adm()&&h?`<label class="sub"><input type="checkbox" id="fHid" ${hid?'checked':''}>숨긴 ${h}문항도 보기</label>`:'';
 R.innerHTML=(sg.length?`<div class="sg">${sg.map(([t,n])=>`<button data-t="${esc(t)}">${esc(t)}<span>${n}</span></button>`).join('')}</div>`:'')
  +(L.length?`<div class="fbar"><label><input type="checkbox" id="fAll">전체 선택</label><span class="sub">${window.scLoose?'딱 맞는 문제가 없어 가까운 문제 ':''}${L.length}문항</span>${H}<button class="btn btn-p" id="fGo"></button></div><div id="fl">${L.slice(0,shown).map(row).join('')}</div>${L.length>shown?'<div class="fmore"><button class="btn btn-s" id="fMore">더 보기</button></div>':''}`
   :`<div class="fbar"><span class="sub">찾는 문제가 없어요</span>${H}</div>`);
 R.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const i=document.getElementById('fq'),a=i.value.split(/[,，]/);a.pop();picked=N(b.dataset.t);i.value=[...a.map(x=>x.trim()).filter(Boolean),b.dataset.t].join(', ');go(i.value)});
 const X=document.getElementById('fHid');if(X)X.onchange=()=>{hid=X.checked;if(!hid)ids.forEach(i=>{if(byId[i]['숨김'])sel.delete(i)});list(v)};
 if(!L.length)return;
 const wire=()=>R.querySelectorAll('[data-i]').forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.i):sel.delete(c.dataset.i);bar(ids)});wire();
 document.getElementById('fAll').onchange=e=>{ids.forEach(i=>e.target.checked?sel.add(i):sel.delete(i));R.querySelectorAll('[data-i]').forEach(c=>c.checked=sel.has(c.dataset.i));bar(ids)};
 const more=document.getElementById('fMore');if(more)more.onclick=()=>{document.getElementById('fl').insertAdjacentHTML('beforeend',L.slice(shown,shown+50).map(row).join(''));shown+=50;wire();if(L.length<=shown)more.parentNode.remove()};
 document.getElementById('fGo').onclick=()=>{const p=ids.filter(i=>sel.has(i));if(p.length)startSess(parts(v).join(', '),p)};
 R.onclick=e=>{const a=e.target.closest('a.frow');if(!a)return;y0=scrollY;const id=decodeURIComponent(a.getAttribute('href')).slice(5),S=sess();
  try{sessionStorage.setItem('sc.findL',JSON.stringify({v:parts(v).join(', '),ids}))}catch(x){}   // 문항 화면이 이 차례로 넘긴다
  if(S&&S.ids.includes(id))saveSess(null)};   // 풀다 멈춘 시험지에 든 문항이라도 찾기에서는 그 문항만 연다(시험지는 내 시험지에 그대로)
 bar(ids)}
// 찾는 말이 바뀌면 고른 것을 비우고 처음부터
function go(v){if(v!==cur){cur=v;sel.clear();shown=50;y0=0}scFindHash('#/찾기/'+encodeURIComponent(v));list(v)}
window.scFindV=function(v){const V=document.getElementById('view');document.body.classList.remove('done');v=v||'';
 V.innerHTML='<h1>문제 찾기</h1><input type="search" class="search" id="fq" placeholder="예: 탄성, 위치 에너지" aria-label="문제 찾기" autocomplete="off" enterkeyhint="search"><div id="fr"></div>';
 const i=document.getElementById('fq');i.value=v;let t=0,y=y0;if(v!==cur){cur=v;sel.clear();shown=50;y=0}picked=N(v.split(/[,，]/).pop());
 i.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{if(!i.isConnected)return;picked='';go(i.value)},150)};
 i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){clearTimeout(t);picked=N(i.value.split(/[,，]/).pop());go(i.value);i.blur()}};
 list(v);if(y)setTimeout(()=>scrollTo(0,y),0);if(!v)i.focus()};   // 문제를 보고 ← 로 돌아오면 고른 것 · 보던 자리 그대로
const top=document.querySelector('.top .in');
if(top&&!document.getElementById('findB')){const b=document.createElement('button');b.id='findB';b.className='ibtn fbtn';b.title='문제 찾기';b.setAttribute('aria-label','문제 찾기');
 b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
 b.onclick=()=>{if(/^#\/찾기/.test(decodeURIComponent(location.hash))){const i=document.getElementById('fq');if(i){i.focus();i.select()}}else location.hash='#/찾기/'};
 top.querySelector('.crumb').after(b)}
if(/^#\/찾기/.test(decodeURIComponent(location.hash)))route();   // 찾기 주소에서 새로 고침한 때
})();
