// 문제 찾기(원장 2026-12-24 「고쳐서 올려」): 위 줄 돋보기 → #/찾기/{친 글}. 출처를 어떤 꼴로 쳐도, 문제 속 낱말로도 찾는다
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
window.scFindQ=function(s){const f=scParse(s);window.scLoose='';
 const run=g=>Object.values(byId).filter(q=>{const M=q['메타'],p=q.id.split('-');
  if(g.s&&!(p[3]||'').startsWith(g.s)||g.g&&M['학년']!==g.g||g.y&&M['연도']!==g.y||g.m&&+M['월']!==g.m||g.n!=null&&+p[p.length-1]!==g.n)return false;
  if(g.w.length){q._t=q._t||(q['문제'].replace(/<[^>]+>/g,'')+' '+q['소단원']).toLowerCase();return g.w.every(x=>q._t.includes(x))}
  return !!(g.s||g.g||g.y||g.m||g.n!=null)}).sort((a,b)=>(+b['메타']['연도']*100+ +b['메타']['월'])-(+a['메타']['연도']*100+ +a['메타']['월'])||(a.id<b.id?-1:1));
 let r=run(f);
 if(f.w.length&&f.s&&!/[12]$/.test(f.s)&&!f.y&&!f.m&&f.n==null){const h=new Set(r.map(q=>q.id)),W=s.toLowerCase().split(/\s+/).filter(Boolean);r=run({w:W}).filter(q=>!h.has(q.id)).concat(r)}
 if(r.length||!s.trim())return r;
 // 하나도 없으면 조건을 하나씩 빼서 가장 가까운 것
 for(const k of ['g','n','m','s','y'])if(f[k]!=null){const g={...f};delete g[k];r=run(g);if(r.length){window.scLoose=k;return r}}
 return r};

const sub=t=>esc(t).replace(/([A-Z][a-z]?|\))(\d+)/g,'$1<sub>$2</sub>');
function list(v){const R=document.getElementById('fr');if(!R)return;if(!v.trim()){R.innerHTML='';return}
 const r=scFindQ(v);R.innerHTML=`<div class="sub">${r.length?(window.scLoose?'딱 맞는 문제가 없어 가까운 문제 ':'')+r.length+'문항':'찾는 문제가 없어요'}${r.length>50?' · 앞 50문항':''}</div>`+r.slice(0,50).map(q=>`<a class="frow" href="#/문항/${q.id}"><b>${esc(srcCode(q['출처']))}</b><span class="t">${sub(stemFirst(q))}</span><span class="u">${esc(UNAME(keyOf(q)))}</span></a>`).join('')}
window.scFindV=function(v){const V=document.getElementById('view');document.body.classList.remove('done');
 V.innerHTML='<h1>문제 찾기</h1><input type="search" class="search" id="fq" placeholder="예: 2013 7월 화학2 4번" aria-label="문제 찾기" autocomplete="off" enterkeyhint="search"><div id="fr"></div>';
 const i=document.getElementById('fq');i.value=v||'';let t=0;
 i.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{if(!i.isConnected)return;scFindHash('#/찾기/'+encodeURIComponent(i.value));list(i.value)},150)};
 i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)i.blur()};list(i.value);if(!i.value)i.focus()};
const top=document.querySelector('.top .in');
if(top&&!document.getElementById('findB')){const b=document.createElement('button');b.id='findB';b.className='ibtn fbtn';b.title='문제 찾기';b.setAttribute('aria-label','문제 찾기');
 b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
 b.onclick=()=>{if(/^#\/찾기/.test(decodeURIComponent(location.hash))){const i=document.getElementById('fq');if(i){i.focus();i.select()}}else location.hash='#/찾기/'};
 top.querySelector('.crumb').after(b)}
if(/^#\/찾기/.test(decodeURIComponent(location.hash)))route();   // 찾기 주소에서 새로 고침한 때
})();
