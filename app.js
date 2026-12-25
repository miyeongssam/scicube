// 사이큐브 화면 틀 1판 — 문제 · 개념 카드 · 링크 이동 (데이터: data.js, scripts/build_app.py 가 만든다)
const Q = SC['문항'], C = SC['개념'];
const byId = Object.fromEntries(Q.map(q => [q.id, q]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 선지 글: 카드의 분수 {{위 | 아래}}를 문제 글과 같은 분수 꼴로 그린다(선지는 글자 그대로라 「{{1 | 3}}」이 보이던 것 — 원장 2026-11-28 원본 대조)
// 선지 분수(2026-12-24): 「{{√ 2h | g}}」(√ 띄움) = 분수 전체를 덮는 근호 · 「{{√3 | 2}}」(붙임) = 분자에만 √ — 문제 글(build_review.math)과 같은 꼴
const RTSVG = '<span class="rs"><svg viewBox="0 0 12 40" preserveAspectRatio="none"><path d="M0.5 25 L3.5 22 L7 38.5 L11.6 0.6 L12 0.6" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg></span>';
// 선지 √(식)(2026-12-24): 문제은행 꼴 √(…)을 짝 맞는 괄호까지 읽어 가로줄이 덮는 근호로 — 「√(2gh)」가 글자 그대로 보이던 것
const chRT = t => { let i = t.indexOf('√('); while (i >= 0){ let d = 0, j = i + 1; for (; j < t.length; j++){ if (t[j] === '(') d++; else if (t[j] === ')' && !--d) break; }
  if (j < t.length){ const b = t.slice(i + 2, j); t = t.slice(0, i) + `<span class="rt${b.includes('{{') ? '' : ' rt1'}">${RTSVG}<span class="ri">${b}</span></span>` + t.slice(j + 1); }
  i = t.indexOf('√(', i + 1); } return t; };
const chTXT = s => chRT(esc(s)).replace(/\{\{\s*(?:(√)\s+)?(.+?)\s*\|\s*(.+?)\s*\}\}/g, (m, r, a, b) => { const f = `<span class="fr"><span class="nu">${a}</span><span>${b}</span></span>`; return r ? `<span class="rt">${RTSVG}<span class="ri">${f}</span></span>` : f; })
  .replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>').replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>');   // 첨자 H_{2}O · A^{−}도 문제 글처럼(2026-12-21 · 선지에 「^{−}」 글자가 그대로 보이던 것)
// 선지 그림(문제은행 새 꼴 「① ![설명](그림)」 → 서버에서 <img src="img/…" alt="…">) — 그림 태그는 그대로, 나머지 글만 바꾼다(2026-12-21)
const chHTML = s => String(s || '').split(/(<img src="[^"<>]*" alt="[^"<>]*">)/).map((p, i) => i % 2 ? p.replace('<img ', '<img class="chimg" ') : chTXT(p)).join('');
window.chHTML = chHTML;
// 표 꼴 선지(원장 11/28 E1 목업 OK): 문제 글 끝 숨은 <div class="chead">(가)|(나)|(다)</div>가 있으면 선지 「ㄱ | ㄴ | ㄷ」을 칸 맞춰 그리고 위에 머리 줄 하나
const chHead = stem => { const m = /<div class="chead">(.*?)<\/div>/.exec(stem || ''); return m ? m[1].split('|') : null; };
const chCells = s => { const keep = []; const t = s.replace(/\{\{.+?\}\}/g, m => '@@' + (keep.push(m) - 1) + '@@'); return t.split(/\s\|\s/).map(x => x.replace(/@@(\d+)@@/g, (_, i) => keep[+i]).trim()); };
const chRow = (c, head) => head ? `<span class="cg" style="--n:${head.length}">${chCells(c).map(x => `<span>${chHTML(x)}</span>`).join('')}</span>` : chHTML(c);
const chHeadHTML = (head, ox, x) => head ? `<div class="chh" aria-hidden="true">${ox ? '<span class="oxb cx"></span>' : ''}<span class="num"></span><span class="txt"><span class="cg" style="--n:${head.length}">${head.map(x => `<span>${x}</span>`).join('')}</span></span>${x ? '<span class="chx" style="visibility:hidden"></span>' : ''}</div>` : '';
window.chHead = chHead; window.chRow = chRow; window.chHeadHTML = chHeadHTML;
const view = document.getElementById('view'), panel = document.getElementById('panel');

// 푼 결과는 기기에 먼저 남기고 서버로 보낸다(sync.js)
function loadSet(k){ try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch(e){ return new Set(); } }
function saveSet(k, s){ try { localStorage.setItem(k, JSON.stringify([...s])); } catch(e){} window.scSync.set(k, s); }
// 선 아이콘(알렌처럼 32×32 테두리 단추 안에 18px)
const sv = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  q: sv('<path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><circle cx="12" cy="18" r=".6" fill="currentColor"/>'),
  memo: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  check: sv('<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.7 2.7L16 9.6"/>'),
  bm: sv('<path d="M7 4h10v16l-5-4-5 4z"/>'),
  comm: sv('<path d="M4 5h11v8H8l-4 3z"/><path d="M9 16h7l4 3v-9h-3"/>'),
  ai: sv('<path d="M4 5h16v11H9l-5 4z"/><text x="12" y="13.6" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">AI</text>'),
  ul: sv('<circle cx="5" cy="7" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="17" r="1" fill="currentColor"/><path d="M9 7h11M9 12h11M9 17h11"/>'),
  ol: sv('<path d="M4 6h1.5v4M4 10h3M4 14.5c.5-1 2.5-1 2.5.3 0 1-2.5 1.7-2.5 3.2h2.7M10 7h10M10 12h10M10 17h10"/>'),
  hi: sv('<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 21h8"/>'),
  color: sv('<path d="M7 17L12 5l5 12M8.6 13h6.8"/>'),
  back: sv('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
};
// 고른 답(정답 확인 전) — 답안지에 바로 보이도록 따로 남긴다
function loadPick(){ try { return JSON.parse(localStorage.getItem('sc.pick') || '{}'); } catch(e){ return {}; } }
function savePick(id, v){ const p = loadPick(); p[id] = v; try { localStorage.setItem('sc.pick', JSON.stringify(p)); } catch(e){}
  try { const S = JSON.parse(localStorage.getItem('sc.sess')); if (S && S.tid && !S.review && window.scSync.test) window.scSync.test(S.tid); } catch(e){} }   // 풀던 테스트의 고른 답도 서버로(다른 기기에서 이어 풀기 · D-804)
function clearRes(id){ window.scSync.cleared(id); const r = loadRes(); delete r[id]; const p = loadPick(); delete p[id];
  try { localStorage.setItem('sc.res', JSON.stringify(r)); localStorage.setItem('sc.pick', JSON.stringify(p)); } catch(e){} }
// 풀이 기록: 한 번 풀 때마다 한 줄 → 서버로 보낸다(정답률 · 평균 시간은 서버에서 계산)
function loadAttempts(){ try { return JSON.parse(localStorage.getItem('sc.attempts') || '[]'); } catch(e){ return []; } }
function logAttempt(a){ const l = loadAttempts(); l.push(Object.assign({id: crypto.randomUUID(), 날짜: new Date().toISOString()}, a)); try { localStorage.setItem('sc.attempts', JSON.stringify(l)); } catch(e){} window.scSync.attempt(); }
// 마지막 풀이 한 줄에 덧붙이기(틀린 까닭 · 찍어서 맞힘 · 다시 볼 때 — 원장 11/10 U7 · U9 · U10). 서버에도 고쳐 보낸다(sync.js)
function markLast(id, patch){ const l = loadAttempts(); for (let i = l.length - 1; i >= 0; i--) if (l[i]['문항'] === id){ Object.assign(l[i], patch, {upd: true}); break; }
  try { localStorage.setItem('sc.attempts', JSON.stringify(l)); } catch(e){} window.scSync.attempt(); }
function lastAttempt(id){ const l = loadAttempts(); for (let i = l.length - 1; i >= 0; i--) if (l[i]['문항'] === id) return l[i]; return null; }
// 길게 누르기(손가락 · 펜 0.5초) — 선지에 줄 긋기(소거법, U6). 길게 누른 뒤의 「누름」은 고르기로 치지 않는다
function longPress(el, fn){
  let t = null, x0 = 0, y0 = 0;
  const off = () => { clearTimeout(t); t = null; };
  el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; off(); t = setTimeout(() => { t = null; el.dataset.lp = '1'; fn(); }, 500); });
  el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) off(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => el.addEventListener(k, off));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
function lpEat(el){ if (el.dataset.lp){ delete el.dataset.lp; return true; } return false; }
// 시험 · 시간 잰 풀기 동안 화면이 꺼지지 않게(U5)
let wakeL = null, wakeWant = false;
async function wake(on){ wakeWant = on; try { if (on && !wakeL && navigator.wakeLock){ wakeL = await navigator.wakeLock.request('screen'); wakeL.addEventListener('release', () => { wakeL = null; }); } else if (!on && wakeL){ const w = wakeL; wakeL = null; await w.release(); } } catch(e){} }
document.addEventListener('visibilitychange', () => { if (wakeWant && document.visibilityState === 'visible') wake(true); });
window.scWake = wake;
function loadRes(){ try { return JSON.parse(localStorage.getItem('sc.res') || '{}'); } catch(e){ return {}; } }
function saveRes(id, v){ const r = loadRes(); r[id] = v; try { localStorage.setItem('sc.res', JSON.stringify(r)); } catch(e){} }

function conceptHTML(c, inPanel){
  const meta = [c['다른이름'] && '다른 이름: ' + esc(c['다른이름']), c['종류'], c['위'] && '위 개념: ' + esc(c['위'])].filter(Boolean).join(' · ');
  const secs = c['절'].map(s => `<h2>${esc(s['제목'])}</h2><div class="x">${s.html}</div>`).join('');
  // 지금 보고 있는 문제는 같은 주소라 눌러도 움직이지 않는다 → 「지금 보는 문제」로 표시하고 누르면 문제 맨 위로(원장 10/30)
  const cur = (decodeURIComponent(location.hash).match(/^#\/문항\/(.+)$/) || [])[1] || '';
  const qs = c['문항'].map(id => id === cur
    ? `<li><a href="javascript:void(0)" onclick="window.scrollTo({top:0,behavior:'smooth'})"><b>${esc(srcOf(id))}</b><span class="badge">지금 보는 문제 · 맨 위로</span></a></li>`
    : `<li><a href="#/문항/${id}"><b>${esc(srcOf(id))}</b></a></li>`).join('');
  const rel = c['관련'].map(r => `<a class="lk" href="#/개념/${esc(r['카드'])}">${esc(r['말'])}</a>`).join(' · ');
  return `<div class="cname">${esc(c['이름'])}</div><div class="cmeta">${meta}</div>${secs}
    <h2>이 개념 관련 문제 풀기 (${c['문항'].length}문항)</h2><ul class="qlist">${qs || '<li class="sub">아직 이 개념이 나오는 문제가 없습니다.</li>'}</ul>
    <h2>관련 개념</h2><div class="rel">${rel}</div>`;
}

// 개념 카드 목록(도구 · 과목 메뉴에서 같이 씀) — 원장 12/06 시안 ⑥ A: 오답 노트 · 암기 메모와 같은 단원 접기(처음엔 다 접힘)
// 소단원 안은 같은 너비 두 칸(이름 + 그 개념이 나온 문항 수, 많은 차례) · 8개만 먼저 · 「더 보기」 · code를 주면 그 과목만
function conceptListHTML(code){
  // 카드는 걸린 문항이 가장 많은 소단원에 둔다(원장 11/29 F9). 걸린 문항이 없는 카드는 「그 밖의 개념」
  const at = {};
  Object.values(C).forEach(c => { const cnt = {}; c['문항'].forEach(id => { const q = byId[id]; if (q){ const k = keyOf(q); cnt[k] = (cnt[k] || 0) + 1; } });
    const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0], k = best ? best[0] : ''; (at[k] = at[k] || []).push(c); });
  let open = {}; try { open = JSON.parse(sessionStorage.getItem('sc.cgTree') || '{}'); } catch(e){}
  const grid = cs => { cs.sort((a, b) => b['문항'].length - a['문항'].length);
    return `<div class="cg2 all">${cs.map((c, i) => `<a class="cgc" data-k="${esc((c['이름'] + ' ' + (c['다른이름'] || '')).toLowerCase())}" href="#/개념/${esc(c['이름'])}"><b>${esc(c['이름'])}</b><i>${c['문항'].length}</i></a>`).join('')}</div>`
; };   // 「N개 더 보기 · 접기 ▲」 뺌 — 소단원을 열면 다 보임(시안 ㉗)
  const box = (k, name, n, inner, empty) => `<details class="ut" data-tk="${esc(k)}" ${!empty && open[k] ? 'open' : ''} ${empty ? 'data-empty' : ''}><summary><span class="utar" aria-hidden="true">›</span><b>${esc(name)}</b>${empty ? '' : `<span class="utn">${n}개</span>`}</summary>${empty ? '' : `<div class="utl">${inner}</div>`}</details>`;
  let html = `<input class="search nbq" id="find" placeholder="개념 찾기 (예: 내성, 엘니뇨)">`;
  UNITS.filter(S => !code || S.code === code).forEach(S => {
    const all = S.majors.map((m, mi) => { const subs = m.mids.flatMap(d => d.subs).filter(u => at[u.key]); return {m, mi, subs, n: subs.reduce((t, u) => t + at[u.key].length, 0)}; });
    if (S.code !== 'IS1' && !all.some(a => a.n)) return;
    html += `<section class="cgsec">${code ? '' : `<div class="utsubj">${esc(S.name)}</div>`}` + all.map(a => S.code !== 'IS1' && !a.n ? ''
      : box(S.code + ':' + a.mi, a.m.name, a.n, a.subs.map(u => { const k2 = S.code + ':' + a.mi + '/' + u.key; return `<details class="us cgsub" data-tk="${esc(k2)}" ${open[k2] ? 'open' : ''}><summary class="utsub"><span class="utar" aria-hidden="true">›</span>${esc(u.name)}<span class="sub">${at[u.key].length}개</span></summary>${grid(at[u.key])}</details>`; }).join(''), !a.n)).join('') + '</section>';
  });
  if (!code){ const rest = Object.keys(at).filter(k => !UNITS.some(s2 => subsOf(s2).some(u => u.key === k))).flatMap(k => at[k]);
    if (rest.length) html += `<section class="cgsec">` + box('rest', '그 밖의 개념', rest.length, `<div class="cgsub cgrest">${grid(rest)}</div>`) + '</section>'; }
  if (!html.includes('cgc')) html += '<p class="exnote">이 과목은 아직 개념 카드가 없어요.</p>';
  html += '<p class="exnote" id="findNone" style="display:none">찾는 개념이 없어요.</p>';
  return html;
}
function wireFind(){
  const root = document.getElementById('view'), f = document.getElementById('find');
  let finding = false; root.classList.remove('cgfind');
  root.querySelectorAll('details.ut[data-empty]').forEach(d => d.querySelector('summary').addEventListener('click', ev => ev.preventDefault()));
  root.querySelectorAll('details.ut, details.us').forEach(d => d.addEventListener('toggle', ev => { ev.stopPropagation(); if (finding) return; const o = {}; root.querySelectorAll('details.ut, details.us').forEach(x => { if (x.dataset.tk) o[x.dataset.tk] = x.open ? 1 : 0; }); try { sessionStorage.setItem('sc.cgTree', JSON.stringify(o)); } catch(e){} }));
  // 찾기: 맞는 개념만 남기고 그 단원을 펼침 · 지우면 전에 펼쳐 둔 대로(원장 12/06 ⑦)
  if (f) f.oninput = () => {
    const w = f.value.trim().toLowerCase(), hide = (el, off) => el.style.display = off ? 'none' : '';
    finding = !!w; root.classList.toggle('cgfind', finding);
    root.querySelectorAll('.cgc').forEach(c => hide(c, w && !c.dataset.k.includes(w)));
    const has = el => !w || [...el.querySelectorAll('.cgc')].some(c => c.style.display !== 'none');
    root.querySelectorAll('.cgsub, details.ut:not([data-empty]), .cgsec').forEach(el => hide(el, !has(el)));
    root.querySelectorAll('details.ut[data-empty]').forEach(el => hide(el, !!w));
    let open = {}; try { open = JSON.parse(sessionStorage.getItem('sc.cgTree') || '{}'); } catch(e){}
    root.querySelectorAll('details.ut:not([data-empty]), details.us').forEach(d => d.open = w ? true : !!open[d.dataset.tk]);
    const none = document.getElementById('findNone'); if (none) hide(none, !w || root.querySelector('.cgc:not([style*="none"])'));
  };
}
// #/목록/개념 = 개념 카드 목록. 그 밖의 옛 주소(#/목록)는 홈으로
function home(tab){
  if (tab !== '개념') return homeV();
  document.body.classList.remove('done'); crumbSet(SUBJ.IS1.name);
  view.innerHTML = `<h1>개념 카드</h1><div class="sub">${Object.keys(C).length}장 · 파란 낱말을 누르면 그 개념으로 갑니다</div>` + conceptListHTML();
  wireFind();
}

// 소단원 이름 — 단원키(과목코드:소단원)로 찾는다. 같은 이름의 소단원이 두 과목에 있어도 과목이 섞이지 않게(검토 L9)
function UNAME(u){ const byKey = String(u).includes(':'); for (const s of (window.SC_UNITS || [])) for (const m of s.majors) for (const d of m.mids) for (const x of d.subs) if (byKey ? x.key === u || (x.also || []).includes(u) : x.unit === u) return x.name; return byKey ? String(u).split(':').pop() : u; }
// 화면 맨 위 한 줄 안내(없는 주소로 왔을 때 등 — 검토 L12)
function notice(msg){ const p = document.createElement('p'); p.className = 'exnote notice'; p.textContent = msg; view.prepend(p); }

// 해설 묶음(문제 화면 · 시험 답안지 함께): 바로 가기 단추 → 해설 → 보기 해설 → 더 알아보기(접어 둠) → 관련 개념 (원장 11/03 3차 검토)
function solHTML(s){
  const jump = [['sx-ex', '해설'], s.bogi && ['sx-bogi', '보기 해설 ㄱㄴㄷ'], s.more && ['sx-more', '더 알아보기'], s.rel && ['sx-rel', '관련 개념']].filter(Boolean);
  return `<div class="jump">${jump.map(j => `<a href="javascript:void 0" data-jump="${j[0]}">${j[1]}</a>`).join('')}</div>
    <h2 class="sech" id="sx-ex">해설</h2>${s.explain ? `<div class="x">${s.explain}</div>` : '<p class="sub">이 문항은 아직 해설이 없습니다.</p>'}
    ${s.bogi ? `<h2 class="sech bg" id="sx-bogi">보기 해설</h2><div class="x">${s.bogi}</div>` : ''}
    ${s.more ? `<details class="morebox" id="sx-more"><summary><h2 class="sech mo">더 알아보기<span class="tog"></span></h2></summary><div class="x">${s.more}</div></details>` : ''}
    ${s.rel ? `<h2 class="sech mo" id="sx-rel">관련 개념</h2><div class="rel">${s.rel}</div>` : ''}`;
}
function wireJump(root){
  root.querySelectorAll('[data-jump]').forEach(a => a.onclick = () => {
    const t = document.getElementById(a.dataset.jump); if (!t) return;
    if (t.tagName === 'DETAILS') t.open = true;
    t.scrollIntoView({behavior: 'smooth', block: 'start'});
  });
}
function relHTML(id){ const q = byId[id]; return q ? q['관련'].map(r => `<a class="lk" href="#/개념/${esc(r['카드'])}">${esc(r['말'])}</a>`).join(' · ') : ''; }

// 문항 한 장 화면의 부품 — 문제 화면 · 시험 해설(exam.js)이 똑같이 쓴다. 한 곳만 고치면 두 화면이 함께 바뀐다
// (원장 11/03 「약속했는데 평가 1회로 풀면 왜 또 다 달라지나」 — 결정 D-488)
function toolsHTML(id){
  return `<span class="tools">
    <button class="ic ${loadSet('sc.bm').has(id) ? 'on' : ''}" id="bmBtn" title="북마크(나중에 다시 볼 문제)">${ICON.bm}</button>
    <button class="ic ${loadSet('sc.unsure').has(id) ? 'on' : ''}" id="unsureBtn" title="잘 모르는 문제로 표시">${ICON.q}</button>
    <button class="ic" id="memoBtn" title="암기 메모 · 오답 정리">${ICON.memo}</button>
    <button class="ic" id="sheetBtn" title="답안지">${ICON.check}</button>
    <button class="ic" id="commBtn" title="커뮤니티(게시글)">${ICON.comm}</button>
    <button class="ic" id="aiBtn" title="AI에게 물어보기">${ICON.ai}</button></span>`;
}
// 문항 머리 줄(원장 12/07 시안 ⑲ · ⑳ 「나」): 「실험 · 그림 · 대화」 꼬리표 없음 · 출처(+배점)는 한 줄 다 쓰고 · 아이콘 여섯 개는 늘 바로 아랫줄 오른쪽 끝(오른손 · 문항마다 같은 자리)
// 출처 한 줄(원장 12/24): 「1번 (2013.09 고3 CHE1-18)」 — 시행 연도.월 학년 과목-번호. 푸는 중 · 정답 확인 뒤 · 다시 보기 · 오답 노트 · 학원 시험 모두 이 부품 하나
const SRC_EN = {'물리학': 'PHY', '화학': 'CHE', '생명과학': 'BIO', '지구과학': 'EAR', '통합과학': 'SCI'};
function srcCode(s){
  const m = String(s || '').match(/^(\d{4})년 (\d{1,2})월 (고\d) (물리학|화학|생명과학|지구과학|통합과학)(Ⅰ|Ⅱ)? .*?(\d+)번$/);
  return m ? `(${m[1]}.${m[2].padStart(2, '0')} ${m[3]} ${SRC_EN[m[4]]}${m[5] === 'Ⅰ' ? 1 : m[5] === 'Ⅱ' ? 2 : ''}-${m[6].padStart(2, '0')})` : String(s || '');
}
function qheadHTML(id, no, src, pts){
  return `<div class="bar2 qh"><div class="qsrc">${no ? esc(no) + '번 ' : ''}${src ? `<span class="qs">${esc(srcCode(src))}</span>` : ''}${pts ? ` <span class="pt">${esc(pts)}점</span>` : ''}</div><div class="qtl">${toolsHTML(id)}</div></div>`;
}
// 다시 보기 위 줄(원장 12/24 「모든 테스트는 같은 꼴」): 푸는 화면(exam.js run)과 같은 이전 · n / N(누르면 답안지) · 다음 · 오른쪽 파란 단추
// o = {title, left, nn: 'n / N', prev, next, go: [글, 주소]}
function frameHTML(o){
  const b = (href, t) => href ? `<a class="btn btn-s" href="${href}">${t}</a>` : `<button class="btn btn-s" disabled>${t}</button>`, W = t => `<span class="w">${t}</span>`;
  return `<h1>${esc(o.title)}</h1>${o.left ? `<div class="exnote">${esc(o.left)}</div>` : ''}<div class="exhead">
      <span class="exnav">${b(o.prev, '‹' + W('&nbsp;이전'))}<button class="btn btn-s exnn" onclick="document.getElementById('sheetBtn').click()" title="답안지에서 번호 고르기">${o.nn}</button>${b(o.next, W('다음&nbsp;') + '›')}${o.go ? `<a class="btn btn-p" href="${o.go[1]}">${o.go[0]}</a>` : ''}</span></div>`;
}
function resultHTML(ok, extra){ return `<div class="result ${ok ? 'ok' : 'bad'}" id="result">${ok ? '정답입니다.' : '오답입니다.'}${extra || ''}</div>`; }
// 통계 상자: 정답률 · 누적 풀이 · 평균 / 나의 풀이 시간 · 내가 푼 횟수 (서버 question_stats)
function statInner(id, secs, times){
  return `<div>정답률 <b id="stR">—</b></div><div>누적 풀이 <b id="stN">—</b></div><div>평균 풀이 시간 <b id="stS">—</b> / 나의 풀이 시간 <b>${secs != null ? secs + '초' : '—'}</b></div>`
    + `<div class="sub" style="flex-basis:100%">내가 이 문제를 푼 횟수 ${times}번</div>`;
}
function fillStats(id){
  setTimeout(() => window.scSync.stats(id).then(s => { if (!s || !document.getElementById('stR')) return;
    document.getElementById('stR').textContent = s.rate == null ? '—' : s.rate + '%'; document.getElementById('stN').textContent = s.count + '번'; document.getElementById('stS').textContent = s.seconds == null ? '—' : s.seconds + '초'; }), 300);
}
// 정답입니다/오답입니다 옆: 찍어서 맞힘 · 다시 볼 때 쉬움/보통/어려움 — 문항 화면과 시험지 화면이 같이 쓴다
function chipsHTML(id, ok){
  if (!ok) return '';   // 「왜 틀렸나요?」 없앰 — 오답 노트 까닭 칸과 함께(원장 12/08 「너무 복잡해」) · 「찍어서 맞힘」은 빠지는 규칙(D-489)에 쓰여 남김
  const la = lastAttempt(id) || {}, chip = (attr, val, on) => `<button class="chip ${on ? 'on' : ''}" data-${attr}="${val}">${val === '1' ? '찍어서 맞힘' : val}</button>`;
  return `<div class="why">${chip('guess', '1', la['찍음'])}<span class="sub">다시 볼 때</span>${['쉬움', '보통', '어려움'].map(w => chip('ease', w, la['쉬움'] === w)).join('')}</div>`;
}
function wireChips(root, id, redraw){
  const la = lastAttempt(id) || {};
  root.querySelectorAll('[data-ease]').forEach(b => b.onclick = () => { markLast(id, {쉬움: la['쉬움'] === b.dataset.ease ? '' : b.dataset.ease}); redraw(); });
  root.querySelectorAll('[data-guess]').forEach(b => b.onclick = () => { const on = !la['찍음']; markLast(id, {찍음: on});
    const u = loadSet('sc.unsure'); on ? u.add(id) : u.delete(id); saveSet('sc.unsure', u); const ub = document.getElementById('unsureBtn'); if (ub) ub.classList.toggle('on', on); redraw(); });
}
function tailHTML(id){
  const q = byId[id], refs = q && q['참고'] || [];
  return `${refs.length ? `<h2>참고 자료</h2><ul class="refs">${refs.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    <div class="qa-head"><div><h2 style="margin:0">커뮤니티 Q&A</h2><div class="sub">위 문제와 관련된 게시글이에요.</div></div>
      <button class="btn btn-p" id="askComm">게시글 작성하기</button></div>
    <div class="ask" id="qaBox"></div>`;
}
function wireItem(id, sheet){
  const tog = (k, btn) => { const s = loadSet(k); s.has(id) ? s.delete(id) : s.add(id); saveSet(k, s); btn.classList.toggle('on', s.has(id)); };
  document.getElementById('bmBtn').onclick = e => tog('sc.bm', e.currentTarget);
  document.getElementById('unsureBtn').onclick = e => tog('sc.unsure', e.currentTarget);
  document.getElementById('memoBtn').onclick = () => (INK_ON && localStorage.getItem('sc.noteTab') === '필기' ? openInk(id) : openMemo(id));
  document.getElementById('sheetBtn').onclick = sheet;
  document.getElementById('aiBtn').onclick = () => openAI(id);
  document.getElementById('commBtn').onclick = () => openComm(id);
  const ac = document.getElementById('askComm'), qb = document.getElementById('qaBox');   // 시험 푸는 화면은 아래 Q&A가 없다
  if (ac) ac.onclick = () => openComm(id);
  const posts = loadPosts(id);
  if (qb) qb.innerHTML = posts.length
    ? posts.map(p => `<div class="post"><div class="sub">${esc(p['날짜'].slice(0, 10))}</div>${esc(p['글'])}</div>`).join('')
    : `<div style="text-align:center;width:100%">이해가 안 되거나 궁금한 점이 있다면<br><a class="qlk" href="javascript:void 0" id="askComm2">커뮤니티에 질문</a>해 보세요! · <a class="qlk" href="javascript:void 0" id="askAI2">AI에게 질문</a></div>`;
  const c2 = document.getElementById('askComm2'), a2 = document.getElementById('askAI2');
  if (c2) c2.onclick = () => openComm(id);
  if (a2) a2.onclick = () => openAI(id);
  wireJump(view);
}

let nearQ = [];   // 미리 받을 이웃 문항(다음 · 다다음 · 이전)
const picHTML = q => q ? q['문제'] + q['선지'].join('') : '', solPicHTML = q => q ? [q['해설'], q['보기해설'], q['더']].join('') : '';
// 문항을 넘기는 차례 = 온 곳의 목록(원장 12/25): 찾기에서 눌렀으면 찾은 목록 차례 · 아니면 같은 소단원. 문항 화면과 답안지 판이 같이 쓴다
function findL(id){ try { const f = JSON.parse(sessionStorage.getItem('sc.findL') || 'null'); return f && f.ids.includes(id) ? f : null; } catch(e){ return null; } }
function listQ(id){ const f = findL(id), q = byId[id]; return f ? f.ids.map(x => byId[x]).filter(Boolean) : Q.filter(x => keyOf(x) === keyOf(q)); }
function problem(id){
  const q = byId[id]; if (!q){ homeV(); return notice('찾는 문항이 없어 홈으로 왔습니다.'); }
  // 풀기 묶음(단원별 · 오답노트 · 오늘의 문항) 안의 문항이면 그 차례로 넘긴다. 묶음 밖이면 같은 소단원 안에서만(검토 L7)
  const S = sess(), inS = !!(S && S.ids.includes(id)), L = inS ? S.ids.map(x => byId[x]).filter(Boolean) : listQ(id), FL = inS ? null : findL(id);
  if (inS && !S.review && !S.one){ location.replace('#/시험지/' + S.ids.indexOf(id)); return; }
  if (inS && S.one && !lockedIds().has(id)) return runOne(id);   // 오답 노트 한 문제도 시험지 화면 하나로(원장 12/24)
  const i = L.indexOf(q), prev = L[i - 1], next = L[i + 1]; nearQ = [next, L[i + 2], prev];
  const subj = keyOf(q).split(':')[0];   // 「단원 목록」은 그 문항의 과목으로(검토 L8)
  // 받은 시험(아직 안 낸 것)에 든 문항은 시험을 낸 뒤에 연습으로 연다 — 정답이 미리 보이지 않게(검토 L1)
  if (lockedIds().has(id)){
    if (pendingTab){ pendingTab = ''; closePanel(); }
    document.body.classList.remove('done'); crumbSet(...qMenu(q, S, inS));
    view.innerHTML = `${inS ? sessBar(S, id) : `<h1>${esc(UNAME(keyOf(q)))}</h1>`}
      <div class="card" style="margin-top:16px"><b>학원 모의평가에 들어 있는 문항입니다</b><div class="sub">시험을 낸 뒤에 여기서 풀 수 있어요. <a href="#/시험">학원 모의평가</a></div></div>
      <div class="check" style="justify-content:space-between;margin-top:24px">${prev ? `<a class="btn btn-s" href="#/문항/${prev.id}">‹ 이전 문제</a>` : '<span></span>'}${next ? `<a class="btn btn-s" href="#/문항/${next.id}">다음 문제 ›</a>` : inS ? `<a class="btn btn-p" href="#/풀기/끝">끝내기 ›</a>` : '<span></span>'}</div>`;
    if (inS) wireSess(S);
    return;
  }
  try { localStorage.setItem('sc.last', id); } catch(e){}
  // 다시 보기는 그 시험지에 적힌 답으로(원장 12/24) — 전에는 기기에 남은 답만 봐서, 다시 풀거나 다른 기기에서 연 시험지는 고른 답 · 해설이 안 보였다. 안 고른 문항도 정답 · 해설이 보인다
  const saved = inS && S.review ? (a => { const r = loadRes()[id]; return {sel: a.sel || 0, ok: !!a.ok, out: {}, bogi: r && r.sel === a.sel ? r.bogi || {} : {}}; })(((loadTests().find(x => x.id === S.tid) || {}).ans || {})[id] || {}) : loadRes()[id];
  let sel = saved ? saved.sel : 0;
  let t0 = Date.now();   // 나의 풀이 시간: 문제를 연 때부터 「정답 확인」까지 — [다시 풀기]를 누르면 다시 잰다(검토 L5)
  document.body.classList.toggle('done', !!saved);
  const rel = q['관련'].map(r => `<a class="lk" href="#/개념/${esc(r['카드'])}">${esc(r['말'])}</a>`).join(' · ');
  view.innerHTML = `
    ${inS ? sessBar(S, id) : frameHTML({title: FL ? '찾기: ' + FL.v : UNAME(keyOf(q)), nn: `${i + 1} / ${L.length}`, prev: prev && '#/문항/' + prev.id, next: next && '#/문항/' + next.id})}
    ${qheadHTML(id, inS ? i + 1 : '', q['출처'], q['배점'])}
    <div class="stem x">${q['문제']}</div>
    <div class="choices">${chHeadHTML(chHead(q['문제']), false, true)}${q['선지'].map((c, k) => `<div class="ch" role="button" data-k="${k + 1}"><span class="num">${k + 1}</span><span class="txt">${chRow(c, chHead(q['문제']))}</span><button class="chx" title="선지 지우기 (오른쪽 클릭도 됨)" aria-label="${k + 1}번 선지 지우기">✕</button></div>`).join('')}</div>
    <div class="qfoot">${prev ? `<a class="btn btn-s" href="#/문항/${prev.id}">‹ 이전 문항</a>` : '<span></span>'}<span class="sp"></span><span class="qchk" id="check"></span>
      ${next ? `<a class="btn btn-p" href="#/문항/${next.id}">다음 문항 ›</a>` : inS ? `<a class="btn btn-p" href="#/풀기/끝">결과 보기</a>` : ''}</div>
    <div class="after">
      <div class="result" id="result"></div>
      <div class="stat" id="stat"></div>
      ${solHTML({explain: q['해설'], bogi: q['보기해설'], more: q['더'], rel})}
      ${tailHTML(id)}
      <div class="check" style="justify-content:space-between;margin-top:32px">
        ${prev ? `<a class="btn btn-s" href="#/문항/${prev.id}">‹ 이전 문항</a>` : '<span></span>'}
        ${next ? `<a class="btn btn-s" href="#/문항/${next.id}">다음 문항 ›</a>` : inS ? `<a class="btn btn-p" href="#/풀기/끝">결과 보기</a>` : '<span></span>'}</div>
    </div>`;
  wireJump(view);
  const chs = [...view.querySelectorAll('.ch')], check = document.getElementById('check');
  const out = {};   // ①~⑤만 있는 문제: 선지별 ○ / ✕ 표시 {3: 'x'}
  const src = saved || loadPick()[id] || {};
  if (src.out && !Array.isArray(src.out)) Object.assign(out, src.out);
  let outCorrect = saved ? !!saved.outCorrect : false;  // 정답을 한 번이라도 지웠는가(알렌 「오답→정답」)
  // 고르기와 지우기는 하나만(원장 12/24): 고른 번호를 지우면 고르기가 풀리고, 지운 번호를 고르면 지우기가 풀린다
  const strike1 = k => { if (out[k] === 'x') delete out[k]; else { out[k] = 'x'; if (k === q['정답']) outCorrect = true; if (sel === k) sel = 0; } };
  // 합답형(원장 10/28 확정): <보기>의 ㄱ·ㄴ·ㄷ 앞에 작은 [○][✕] 단추 — 맞으면 ○, 틀리면 ✕ 를 한 번만 누른다(같은 단추를 다시 누르면 지움).
  // 글자는 지우거나 흐리게 하지 않는다(문장을 여러 번 다시 읽어야 하므로) — 단추 색만 바뀐다.
  // 아래 선지는 저절로 고르거나 지우지 않는다 — 학생이 직접 골라야 실수(ㄴ,ㄷ 인데 ③을 고르는 것)를 줄이는 연습이 된다.
  // 합답형이면 선지 ①~⑤ 의 [오답] 단추는 없앤다.
  const bogi = {};   // {ㄱ: 'o' | 'x'}
  Object.entries(saved ? saved.bogi || {} : {}).forEach(([b, v]) => { if (v === 'o' || v === 'x') bogi[b] = v; });
  const bls = [];
  view.querySelectorAll('.bogi > div:not(.bt)').forEach(d => {
    const m = d.textContent.match(/^([ㄱㄴㄷㄹ])\./); if (!m) return;
    d.classList.add('bl'); d.dataset.b = m[1];
    d.innerHTML = `<button class="oxb"></button><span class="bt2">${d.innerHTML}</span>`;
    d.onclick = () => {   // 칸뿐 아니라 그 줄 아무 데나 눌러도 된다(원장 10/28 — 읽다가 동사 위에서 바로 탁). 두 가지만: 처음 ○, 그다음 ○ ↔ ✕ (맞는 문장이 더 많아 ○ 먼저)
      if (document.body.classList.contains('done')) return;
      bogi[m[1]] = bogi[m[1]] === 'o' ? 'x' : 'o';
      savePick(id, {sel, bogi}); paint();
    };
    bls.push(d);
  });
  view.classList.toggle('hapdap', bls.length > 0);
  if (!saved){ const p = loadPick()[id]; if (p){ sel = p.sel || 0; Object.entries(p.bogi || {}).forEach(([b, v]) => { if (v === 'o' || v === 'x') bogi[b] = v; }); } }
  if (!saved && sel && out[sel] === 'x') delete out[sel];
  function paint(){
    const done = document.body.classList.contains('done');
    bls.forEach(d => { const v = bogi[d.dataset.b] || '', b = d.querySelector('.oxb'); b.className = 'oxb ' + v; b.textContent = v === 'x' ? '✕' : v === 'o' ? '○' : ''; });
    chs.forEach(b => {
      const k = +b.dataset.k;
      const v = out[k] || '';   // 선지 앞 ○✕ 칸은 뺌(원장 12/24) — 번호 = 고르기 · 오른쪽 ✕ = 지우기
      b.classList.toggle('sel', k === sel); b.classList.toggle('struck', v === 'x');
      b.classList.toggle('correct', done && k === q['정답']);
      b.classList.toggle('mywrong', done && k === sel && sel !== q['정답']);
    });
    if (done){
      const ok = sel === q['정답'];
      document.getElementById('result').className = 'result ' + (ok ? 'ok' : 'bad');
      document.getElementById('result').innerHTML = (ok ? '정답입니다.' : '오답입니다.') +
        (ok && outCorrect ? '<span class="tag" title="처음에 오답이라고 지웠던 선지가 정답이었습니다">지웠던 선지 → 정답</span>' : '') + chipsHTML(id, ok);
      wireChips(document.getElementById('result'), id, paint);
      const mine = loadAttempts().filter(a => a['문항'] === id), last = loadRes()[id] || {};
      document.getElementById('stat').innerHTML = statInner(id, last.secs, mine.length);
      fillStats(id);
      check.innerHTML = `<button class="btn btn-s" id="again">다시 풀기</button>`;
      document.getElementById('again').onclick = () => { document.body.classList.remove('done'); sel = 0; t0 = Date.now(); Object.keys(out).forEach(k => delete out[k]); Object.keys(bogi).forEach(b => delete bogi[b]); outCorrect = false; clearRes(id); paint(); };
    } else {
      check.innerHTML = `<button class="btn btn-s" id="go" ${sel ? '' : 'disabled'}>정답 확인</button>`;
      document.getElementById('go').onclick = () => { if (!sel) return; const secs = Math.round((Date.now() - t0) / 1000);
        document.body.classList.add('done'); saveRes(id, {sel, ok: sel === q['정답'], out, bogi, outCorrect, secs});
        logAttempt({문항: id, 고른답: sel, 정답: q['정답'], 맞음: sel === q['정답'], 초: secs, 보기표시: bogi, 선지표시: out, 지운정답: outCorrect}); if (!inS) dayAdd([id]); paint(); };
    }
  }
  chs.forEach(b => b.addEventListener('contextmenu', ev => { ev.preventDefault(); if (ev.pointerType === 'touch' || b.dataset.lp || document.body.classList.contains('done')) return;   // PC 오른쪽 클릭 = 지우기(D-962)
    const k = +b.dataset.k; strike1(k); savePick(id, {sel, bogi, out}); paint(); }));
  chs.forEach(b => longPress(b, () => {   // 길게 누르면 선지에 줄(왼쪽 ✕ 칸과 같은 표시) — 다시 길게 누르면 풀림
    if (document.body.classList.contains('done')) return;
    const k = +b.dataset.k; strike1(k);
    savePick(id, {sel, bogi, out}); paint();
  }));
  chs.forEach(b => b.onclick = e => {
    if (lpEat(b)) return;
    if (document.body.classList.contains('done')) return;
    const k = +b.dataset.k;
    if (e.target.closest('.chx')) strike1(k);   // 오른쪽 끝 ✕ = 바로 지우기 · 다시 누르면 풀림(D-962)
    else { sel = sel === k ? 0 : k; if (sel === k) delete out[k]; }   // 고른 번호를 한 번 더 누르면 고르기를 푼다(원장 10/30)
    savePick(id, {sel, bogi, out});   // 고른 답은 바로 답안지에 보인다(정답 확인 전에도)
    paint();
    if (panelTab === '답안지' && document.body.classList.contains('panel-open')) openSheet();   // 열어 둔 답안지도 바로 고쳐 보임
  });
  wireItem(id, () => openSheet());
  if (inS){ wireSess(S); if (S.pAt){ view.querySelector('.stem').style.visibility = 'hidden'; view.querySelector('.choices').style.visibility = 'hidden'; } }
  crumbSet(...qMenu(q, S, inS));
  paint();
  if (pendingTab === '필기' && !INK_ON) pendingTab = '메모';
  if (pendingMemo){ const pm = INK_ON && pendingMemo === '필기' ? '필기' : '메모'; pendingMemo = false; if (!pendingTab) pendingTab = pm; }
  if (pendingTab){ const t = pendingTab; pendingTab = ''; ({'메모': () => openMemo(id), '필기': () => openInk(id), '답안지': () => openSheet(), '커뮤니티': () => openComm(id), 'AI': () => openAI(id)})[t](); }
}

function concept(name){
  const c = C[name]; if (!c) return home('개념');
  document.body.classList.remove('done');
  view.innerHTML = conceptHTML(c);
}

// 오른쪽 패널: 문제를 보면서 파란 낱말을 누르면 개념 카드를 옆에 연다(패널 안에서도 계속 이동)
// 패널 탭: 「개념 카드」 · 「메모」 (알렌의 시험메모 · 답안지처럼)
let stack = [];
// 시험 답안지의 한 문항 화면(#/시험/MP-…/답안지/3)도 문제 화면처럼 오른쪽 패널(개념 카드 · 메모 · 커뮤니티 · AI)을 쓴다
function onExamItem(){ return /^#\/시험\/[^/]+\/답안지\/\d+$/.test(decodeURIComponent(location.hash)); }
// 받은 시험을 푸는 화면(#/시험/MP-… · …/다시)도 문항 화면과 같은 아이콘 6개 · 오른쪽 창을 쓴다(원장 11/30 · 기주쌤 피드백)
function onExamTake(){ return /^#\/(시험\/[^/]+(\/다시)?|시험지(\/.*)?)$/.test(decodeURIComponent(location.hash)); }
function curQ(){ const h = decodeURIComponent(location.hash); return h.startsWith('#/문항/') ? h.slice('#/문항/'.length) : onExamItem() || onExamTake() ? window.scExamQ || null : null; }
function srcOf(id){ return byId[id] ? byId[id]['출처'] : (window.scExamSrc || ''); }
let panelTab = '', pendingTab = '';
// 오른쪽 창이 열려 있는 동안 그 아이콘(연필 · ✓ · 커뮤니티 · AI)을 파랗게 (원장 11/03 4차 검토)
function markIcons(){
  const on = document.body.classList.contains('panel-open') ? ({'메모': 'memoBtn', '필기': 'memoBtn', '답안지': 'sheetBtn', '커뮤니티': 'commBtn', 'AI': 'aiBtn'})[panelTab] : '';
  ['memoBtn', 'sheetBtn', 'commBtn', 'aiBtn'].forEach(k => { const b = document.getElementById(k); if (b) b.classList.toggle('act', k === on); });
}
function panelHead(tab){
  panelTab = tab;
  const tabs = [['개념', '개념 카드', stack.length > 0], ['메모', '암기 메모', !!curQ()], ['필기', '필기 노트', INK_ON && !!curQ()], ['답안지', onExamItem() ? '내 답안지' : '답안지', true], ['커뮤니티', '커뮤니티', !!curQ()], ['AI', 'AI 질문', !!curQ()]];
  return `<div class="phandle" id="phandle"></div><div class="ph"><div class="ptabs">${tabs.filter(t => t[2]).map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
    <span class="sp"></span><button class="ic" id="px" aria-label="닫기">✕</button></div>`;
}
// 엣지 하나로(원장 12/25 「OMR 카드도 엣지로 만들었으면 얘도」): 메모 · 답안지 · 개념 카드 · 커뮤니티 · AI 판과 기출 모의고사 답안지가 같은 규칙.
// 밀어 넣으면 이름표만 남고(쓰던 것 그대로) · 이름표를 누르거나 끌면 나오고 · ✕는 이름표까지 닫음. 휴대폰은 아래(옆으로 밀면 「뒤로」와 겹침) · 900px부터는 오른쪽
const EDGE_R = () => innerWidth >= 900;
// 이름표. pull = 꺼내기 · move(끈 길이)가 있으면 손가락을 따라 나옴 · end(끈 길이) = 손을 뗌
function edgeTab(label, pull, move, end){
  const b = document.createElement('button'); b.type = 'button'; b.className = 'etab'; b.setAttribute('aria-label', label + ' 꺼내기'); b.innerHTML = '<i></i><span></span><small></small>'; b.children[1].textContent = label;
  let drag = false;
  b.onpointerdown = e => { if (e.button) return; const r = EDGE_R(), p0 = r ? e.clientX : e.clientY; let d = 0, on = false; drag = false;
    const mv = m => { d = Math.max(0, p0 - (r ? m.clientX : m.clientY)); if (!on && d < 6) return; on = drag = true; if (move) move(d); };
    const up = u => { ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => window.removeEventListener(t, i ? up : mv)); if (!on) return; if (end) end(d, u.type === 'pointercancel'); else if (d > 24) pull(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); };
  b.onclick = () => { if (drag){ drag = false; return; } pull(); };
  return b; }
// 아래 판 높이: 막대를 끌면 바뀜 · 아주 내리면 들어감 · 끝까지 올리면 크게. 정한 높이는 앱을 닫을 때까지 그대로(원장 12/24)
function sheetH(v){ if (v) document.documentElement.style.setProperty('--sh', v); }
function sheetEnd(p){ const keep = p < 25 ? '' : p > 80 ? 'calc(100vh - 64px)' : p.toFixed(1) + 'vh'; if (keep){ sheetH(keep); try { sessionStorage.setItem('sc.sheetH', keep); } catch(x){} } return !!keep; }
function sheetBack(){ let v = ''; try { v = sessionStorage.getItem('sc.sheetH'); } catch(e){} sheetH(v || '50vh'); }
sheetBack();
// 판 막대: 휴대폰은 위아래로 끌어 높이 · PC는 오른쪽으로 끌어 넣기. 한 번 누르면 들어감
function edgeBar(h, box, tuck){ if (!h) return;
  h.onpointerdown = e => { if (e.button) return; e.preventDefault(); h.setPointerCapture(e.pointerId); const r = EDGE_R(), x0 = e.clientX, y0 = e.clientY, h0 = box.offsetHeight, vh = innerHeight; let p = 0, dx = 0, on = false;
    h.onpointermove = m => { const d = r ? m.clientX - x0 : y0 - m.clientY; if (!on && Math.abs(d) < 6) return; on = true;
      if (r){ dx = Math.max(0, d); box.style.transform = `translateX(${dx}px)`; } else { p = Math.min(92, Math.max(8, (h0 + d) / vh * 100)); sheetH(p.toFixed(1) + 'vh'); } };
    h.onpointerup = h.onpointercancel = u => { h.onpointermove = h.onpointerup = h.onpointercancel = null; box.style.transform = '';
      if (!on){ if (u.type === 'pointerup') tuck(); return; }
      if (r ? dx > box.offsetWidth / 4 : !sheetEnd(p)){ sheetBack(); tuck(); } }; }; }
let ptab = null, ptabQ = '';   // 넣어 둔 판의 이름표 · 그때 문항
function ptabOff(){ if (ptab){ ptab.remove(); ptab = null; } document.body.classList.remove('panel-tuck'); }
function panelShow(){ const same = ptabQ === (curQ() || '') && panelTab !== '답안지'; ptabOff(); if (same){ document.body.classList.add('panel-open'); markIcons(); } else panelGo(panelTab); }
function panelTuck(){ if (!document.body.classList.contains('panel-open')) return; const a = document.activeElement; if (a && panel.contains(a)) a.blur();
  ptabOff(); ptabQ = curQ() || ''; document.body.classList.remove('panel-open'); document.body.classList.add('panel-tuck'); markIcons();
  const name = {'개념': '개념 카드', '메모': '암기 메모', '필기': '필기 노트', 'AI': 'AI 질문'}[panelTab] || panelTab; let out = false;
  const pull = t => { ptab = null; panelShow(); if (t) t.remove(); };
  const t = ptab = edgeTab(name, () => pull(t), d => { if (EDGE_R()) return; if (!out){ out = true; t.style.opacity = 0; ptab = null; panelShow(); } sheetH(Math.min(innerHeight * .92, d + 44) + 'px'); },
    (d, bad) => { if (!out){ if (!bad && d > 24) pull(t); return; } t.remove(); const p = (d + 44) / innerHeight * 100; if (bad || p < 12){ sheetBack(); panelTuck(); } else if (p < 25) sheetBack(); else sheetEnd(p); });
  document.body.appendChild(t); }
// 글자판: 안드로이드는 화면이 줄고(viewport 설정), 아이폰은 줄지 않아 판을 글자판 위로 올림
if (window.visualViewport){ const kb = () => { const v = visualViewport, el = document.activeElement, on = innerWidth < 900 && v.scale < 1.05 && document.body.classList.contains('panel-open') && !!el && panel.contains(el) && (el.isContentEditable || /^(INPUT|TEXTAREA)$/.test(el.tagName)) && v.height < 560;
    const gap = on ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0, r = document.documentElement.style;
    document.body.classList.toggle('kb', on); r.setProperty('--kb', gap + 'px'); if (gap > 80) panel.style.height = Math.round(v.height / 2) + 'px'; else panel.style.height = ''; };
  visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); document.addEventListener('focusin', kb); document.addEventListener('focusout', () => setTimeout(kb, 50)); }
// 휴대폰에서 판을 처음 열거나 판을 연 채 다른 문항으로 갈 때: 문제가 아직 아래에 있으면 문제 머리를 위로 올려 보임(읽던 자리는 그대로)
function panelUp(){ const c = document.body.classList; if (innerWidth >= 900 || !c.contains('panel-open')) return;
  const q = document.querySelector('.bar2.qh'), t = q ? q.getBoundingClientRect().top : 0; if (t > 64) window.scrollBy(0, t - 64); }
function panelGo(t){ const go = {'메모': () => openMemo(curQ()), '필기': () => openInk(curQ()), '답안지': () => (onExamItem() || onExamTake()) && window.scExamSheet ? window.scExamSheet() : openSheet(), '커뮤니티': () => openComm(curQ()), 'AI': () => openAI(curQ()), '개념': () => showConcept()}; if (go[t]) go[t](); }
function wirePanel(){
  panel.classList.toggle('pmemo', panelTab === '메모'); edgeBar(document.getElementById('phandle'), panel, panelTuck); ptabOff();
  document.getElementById('px').onclick = closePanel;
  panel.querySelectorAll('.ptabs button').forEach(b => b.onclick = () => panelGo(b.dataset.t));
  panel.scrollTop = 0;
  const tb = panel.querySelector('.ptabs'), tn = tb && tb.querySelector('.on'); if (tn) tb.scrollLeft = Math.max(0, tn.offsetLeft - tb.offsetLeft - 24);
  const was = document.body.classList.contains('panel-open');
  document.body.classList.add('panel-open');
  if (!was) panelUp();
  markIcons();
}
function showConcept(){
  const name = stack[stack.length - 1], c = C[name]; if (!c) return;
  panel.innerHTML = panelHead('개념') + `<div class="ph">${stack.length > 1 ? `<button class="ibtn" id="pb" title="뒤로" aria-label="뒤로">${ICON.back}</button>` : ''}<span class="sp"></span>
    <a class="btn btn-s" href="#/개념/${esc(name)}">크게 보기</a></div>` + conceptHTML(c, true);
  wirePanel();
  const pb = document.getElementById('pb');
  if (pb) pb.onclick = () => { stack.pop(); showConcept(); };
}
function openPanel(name){ if (!C[name]) return; stack.push(name); showConcept(); }

// 암기 노트(D-813, 원장 11/30): 노트 하나가 여러 문항에 연결된다(Anki · Zotero 「Related」 꼴). 모든 풀이 화면이 같은 규칙.
// ① 노트가 없는 문항에서 연필 → 방금 쓰던 노트를 이어서 연다 — 쓰기 시작하면 그 문항이 연결된다. 메모 글 안에 「▸ 문제」 줄은 넣지 않는다(원장 12/06 「문제마다 그 줄이 필요해? 내가 필요해서 메모하는 거지」 — D-814 고침).
//    어느 문제에 연결됐는지는 위 「연결된 문제 N개 ▾」를 누르면 목록 · 누르면 그 문제로. 옛 노트에 이미 든 ▸ 줄은 그대로 두고 눌러서 가는 것도 그대로
// ② 노트가 연결된 문항 → 그 노트 전체 · 그 문항 줄로 내려감(둘 이상이면 노트 탭) ③ [＋ 새 메모]일 때만 새 노트 ④ 이름은 첫 줄(없으면 단원 · 날짜)
function memoKey(id){ return 'sc.memo.' + id; }
const HILITE = [['없음', 'transparent'], ['노랑', '#FFF3A3'], ['초록', '#CFF5DF'], ['분홍', '#FFD6E0'], ['하늘', '#D6E6FF']];
const FCOLOR = [['검정', '#111111'], ['빨강', '#E5484D'], ['파랑', '#2F6BFF'], ['초록', '#22A06B'], ['회색', '#888888']];
function loadNotes(){ try { return JSON.parse(localStorage.getItem('sc.notes') || '{}'); } catch(e){ return {}; } }
function putNotes(ns){ try { localStorage.setItem('sc.notes', JSON.stringify(ns)); } catch(e){} }
function saveNote(nid, n){ const ns = loadNotes(); ns[nid] = n; putNotes(ns); if (window.scSync.note) window.scSync.note(nid); }
const newNid = () => 'N' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function qUnit(qid){ const q = byId[qid]; return q ? UNAME(keyOf(q)) : (window.scExamSrc || '문제'); }
// 「▸ 단원 · 「문제 첫머리…」」 — 같은 단원 문제가 여럿이어도 어느 문제 줄인지 알아보게(원장 11/30 사진: 줄이 모두 같아 보임)
function nlkLabel(qid){ const q = byId[qid]; if (!q) return `▸ ${qUnit(qid)} · 문제 보기`; const st = stemFirst(q); return `▸ ${qUnit(qid)} · 「${st.length > 22 ? st.slice(0, 22) + '…' : st}」`; }
function noteText(html){
  const d = document.createElement('div');
  d.innerHTML = (html || '').replace(/<div class="nlk[^"]*"[^>]*>.*?<\/div>/g, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|h[1-6]|blockquote)>/gi, '\n');
  return (d.textContent || '').replace(/ /g, ' ').replace(/​/g, '').replace(/\n{2,}/g, '\n').trim();
}
function noteTitle(n){
  if (!n) return '메모';
  if (n.title) return n.title;
  const t = noteText(n.html).split('\n').find(x => x.trim()); if (t) return t.trim().slice(0, 40);
  const q = (n.qids || [])[0]; return (q ? qUnit(q) : '메모') + ' · ' + new Date(n.t || Date.now()).toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric'});
}
// 옛 문제별 메모(sc.memo.문항 · 서버 user_notes)는 지우지 않고 「문항 하나에 연결된 노트」로 옮긴다(한 번만)
function migrateMemos(){
  let done = {}; try { done = JSON.parse(localStorage.getItem('sc.memoMig') || '{}'); } catch(e){}
  const ns = loadNotes(), at = memoAt(); let ch = false;
  try { Object.keys(localStorage).filter(k => k.startsWith('sc.memo.')).forEach(k => {
    const qid = k.slice(8); if (!qid || done[qid]) return; const h = localStorage.getItem(k) || '';
    done[qid] = 1; ch = true; if (!h.replace(/<[^>]+>/g, '').trim()) return;
    const nid = 'M' + qid;
    if (!ns[nid]){ ns[nid] = {html: h, qids: [qid], t: at[qid] || new Date().toISOString()}; if (window.scSync.note) setTimeout(() => window.scSync.note(nid), 0); }
  }); } catch(e){}
  if (ch){ putNotes(ns); try { localStorage.setItem('sc.memoMig', JSON.stringify(done)); } catch(e){} }
}
// 「방금 쓰던 노트」는 시험(테스트)마다 따로 — 시험이 바뀌면 새 메모로 시작(원장 11/30 「시험 바뀌면 새 메모」)
// 시험 = 받은 시험(시험 id) · 풀기 묶음(테스트 id: 단원별 · 오늘의 10문항 · 내가 만든 · 오답노트 · 그 답안지 복습) · 묶음 밖에서 문항을 볼 때는 그 소단원
function noteCtx(id){
  const h = decodeURIComponent(location.hash), m = h.match(/^#\/시험\/([^/]+)/); if (m) return 'E:' + m[1];
  const S = typeof sess === 'function' ? sess() : null; if (S && (S.ids || []).includes(id)) return 'T:' + (S.tid || S.title);
  const q = byId[id]; return q ? 'U:' + keyOf(q) : 'X';
}
function lastNote(id){ try { return (JSON.parse(localStorage.getItem('sc.noteLastBy') || '{}'))[noteCtx(id)] || ''; } catch(e){ return ''; } }
function setLastNote(id, nid){ try { const o = JSON.parse(localStorage.getItem('sc.noteLastBy') || '{}'); o[noteCtx(id)] = nid; localStorage.setItem('sc.noteLastBy', JSON.stringify(o)); } catch(e){} }
function notesFor(qid){ const ns = loadNotes(); return Object.keys(ns).filter(k => !ns[k].del && (ns[k].qids || []).includes(qid)).sort((a, b) => String(ns[b].t).localeCompare(String(ns[a].t))); }
function openMemo(id, force){
  if (!id) return;
  try { localStorage.setItem('sc.noteTab', '메모'); } catch(e){}
  migrateMemos();
  const ns = loadNotes(), linked = notesFor(id);
  const last = lastNote(id);
  let nid = force || (linked.includes(last) ? last : linked[0]) || (ns[last] && !ns[last].del ? last : '') || '';
  const isNew = !nid || !ns[nid]; if (isNew) nid = force || newNid();
  const note = ns[nid] || {html: '', qids: [], t: ''};
  const pending = !(note.qids || []).includes(id);   // 이 문항이 아직 이 노트에 안 붙음 — 쓰기 시작하면 붙는다
  const tabs = [...new Set(linked.concat(isNew ? [] : [nid]))].slice(0, 4);
  const pal = (kind, list) => `<div class="pal" id="pal-${kind}">${list.map(c => `<button data-${kind}="${c[1]}" title="${c[0]}"><span style="${kind === 'hi' ? 'background' : 'color'}:${c[1] === 'transparent' ? '#fff' : c[1]}">${kind === 'hi' ? (c[1] === 'transparent' ? '✕' : '&nbsp;') : 'A'}</span></button>`).join('')}</div>`;
  panel.innerHTML = panelHead('메모') + `<div class="nhead"><b class="ntitle" id="ntitle" title="눌러서 이름 바꾸기">${esc(isNew ? '새 메모' : noteTitle(note))}</b><span class="sp"></span><button class="btn btn-s nnew" id="nnew">＋ 새 메모</button></div>
    ${tabs.length > 1 ? `<div class="ntabs">${tabs.map(k => `<button data-nid="${k}" class="${k === nid ? 'on' : ''}">${esc(noteTitle(ns[k]))}</button>`).join('')}</div>` : ''}
    <div class="nlinks">${(note.qids || []).length ? `<button class="nlq" id="nlq" aria-expanded="false">연결된 문제 ${note.qids.length}개 ▾</button>` : ''}${pending ? ((note.qids || []).length ? ' · ' : '') + '이 문제에서 쓰면 이 메모에 이어서 붙어요' : ''}</div>
    ${(note.qids || []).length ? `<div class="nlqlist" id="nlqlist" hidden>${note.qids.map(q => `<a href="javascript:void 0" data-lq="${esc(q)}" class="${q === id ? 'cur' : ''}">${esc(nlkLabel(q).replace(/^▸ /, ''))}${q === id ? ' <span class="sub">· 지금 문제</span>' : ''}</a>`).join('')}</div>` : ''}
    <div class="tbar">
      <select id="fmt" title="글자 모양"><option value="p">본문</option><option value="h3">제목</option><option value="h4">소제목</option></select>
      <span class="sep"></span>
      <button data-c="bold" title="굵게 (Ctrl+B)"><b>B</b></button><button data-c="italic" title="기울임 (Ctrl+I)"><i>I</i></button>
      <button data-c="underline" title="밑줄 (Ctrl+U)"><u>U</u></button><button data-c="strikeThrough" title="취소선"><s>S</s></button>
      <span class="sep"></span>
      <button data-c="insertUnorderedList" title="점 목록">${ICON.ul}</button><button data-c="insertOrderedList" title="번호 목록">${ICON.ol}</button>
      <span class="sep"></span>
      <span class="dd"><button id="hiBtn" title="형광펜 (한 번 더 누르면 지워짐)">${ICON.hi}<span class="bar" id="hiBar" style="background:#FFF3A3"></span></button><button class="caret" data-open="hi" title="형광펜 색">▾</button>${pal('hi', HILITE)}</span>
      <span class="dd"><button id="fcBtn" title="글자 색">${ICON.color}<span class="bar" id="fcBar" style="background:#E5484D"></span></button><button class="caret" data-open="fc" title="글자 색 고르기">▾</button>${pal('fc', FCOLOR)}</span>
    </div>
    <div class="memo" id="memo" contenteditable="true">${note.html || ''}</div>
    <div class="mhelp">첫 줄이 이 메모의 이름이 돼요 · <code># </code>제목 · <code>- </code>목록 · <code>**굵게**</code> · <code>==형광==</code> · <code>[[개념]]</code> 개념 카드 링크 · 위 「연결된 문제」를 누르면 그 문제로</div>
    <div class="mfoot"><span id="msave">적는 대로 자동 저장</span><span id="mcount"></span></div>`;
  wirePanel();
  const m = document.getElementById('memo'), cnt = document.getElementById('mcount'), saveTxt = document.getElementById('msave');
  let hi = '#FFF3A3', fc = '#E5484D', timer;
  const count = () => cnt.textContent = String(m.innerText.trim().length).padStart(4, '0') + ' / 10000자';
  // 저장: 글이 바뀔 때만 — 이 문항 줄만 붙여 두고 안 쓰고 넘어가면 노트는 그대로
  const save = () => { count(); clearTimeout(timer); timer = setTimeout(() => {
    const cur = loadNotes()[nid] || {qids: []};
    saveNote(nid, Object.assign({}, cur, {html: m.innerHTML.replace(/class="nlk cur"/g, 'class="nlk"'), qids: [...new Set((cur.qids || []).concat([id]))], t: new Date().toISOString(), del: false}));
    setLastNote(id, nid);
    const tt = document.getElementById('ntitle'), n2 = loadNotes()[nid]; if (tt && n2 && !n2.title) tt.textContent = noteTitle(n2);
    saveTxt.textContent = '저장됨 ✓'; }, 400); };
  m.oninput = e => { mdShortcut(m); save(); };
  m.addEventListener('click', e => { const l = e.target.closest('.nlk'); if (!l) return; const q = l.dataset.q;
    if (q === id || !byId[q]) return; pendingMemo = '메모'; setLastNote(id, nid); location.hash = '#/문항/' + q; });
  const nlq = document.getElementById('nlq'), nll = document.getElementById('nlqlist');
  if (nlq && nll) nlq.onclick = () => { nll.hidden = !nll.hidden; nlq.setAttribute('aria-expanded', String(!nll.hidden)); nlq.textContent = nlq.textContent.replace(/[▾▴]$/, nll.hidden ? '▾' : '▴'); };
  panel.querySelectorAll('[data-lq]').forEach(a => a.onclick = () => { const q = a.dataset.lq; if (q === id || !byId[q]) return; pendingMemo = '메모'; setLastNote(id, nid); location.hash = '#/문항/' + q; });
  document.getElementById('nnew').onclick = () => { const k = newNid(); saveNote(k, {html: '<div><br></div>', qids: [id], t: new Date().toISOString()}); setLastNote(id, k); openMemo(id, k); };
  document.getElementById('ntitle').onclick = () => { const cur = loadNotes()[nid]; if (!cur) return; const v = prompt('메모 이름(비우면 첫 줄이 이름)', cur.title || ''); if (v === null) return;
    saveNote(nid, Object.assign({}, cur, {title: v.trim(), t: new Date().toISOString()})); openMemo(id, nid); };
  panel.querySelectorAll('.ntabs [data-nid]').forEach(b => b.onclick = () => { setLastNote(id, b.dataset.nid); openMemo(id, b.dataset.nid); });
  const run = (cmd, val) => { m.focus(); document.execCommand('styleWithCSS', false, true); document.execCommand(cmd, false, val); save(); };
  // 형광펜: 이미 같은 색이 칠해진 곳을 다시 누르면 지운다(한 번 더 누르면 해제)
  const selBg = () => { const n = getSelection().anchorNode; const el = n && (n.nodeType === 3 ? n.parentElement : n); return el ? getComputedStyle(el).backgroundColor : ''; };
  const rgb = h => { const d = document.createElement('i'); d.style.color = h; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; };
  panel.querySelectorAll('.tbar [data-c]').forEach(b => b.onmousedown = e => { e.preventDefault(); run(b.dataset.c); });
  document.getElementById('fmt').onchange = e => { run('formatBlock', e.target.value); e.target.value = 'p'; };
  document.getElementById('hiBtn').onmousedown = e => { e.preventDefault(); run('hiliteColor', selBg() === rgb(hi) ? 'transparent' : hi); };
  document.getElementById('fcBtn').onmousedown = e => { e.preventDefault(); run('foreColor', fc); };
  panel.querySelectorAll('.caret').forEach(b => b.onmousedown = e => {
    e.preventDefault(); const p = document.getElementById('pal-' + b.dataset.open); const open = p.classList.contains('on');
    panel.style.setProperty('--palY', Math.round(p.parentElement.getBoundingClientRect().bottom + 4) + 'px');
    panel.querySelectorAll('.pal').forEach(x => x.classList.remove('on')); p.classList.toggle('on', !open); });
  panel.querySelectorAll('[data-hi]').forEach(b => b.onmousedown = e => {
    e.preventDefault(); const v = b.dataset.hi; if (v !== 'transparent'){ hi = v; document.getElementById('hiBar').style.background = v; }
    run('hiliteColor', v); b.closest('.pal').classList.remove('on'); });
  panel.querySelectorAll('[data-fc]').forEach(b => b.onmousedown = e => {
    e.preventDefault(); fc = b.dataset.fc; document.getElementById('fcBar').style.background = fc; run('foreColor', fc); b.closest('.pal').classList.remove('on'); });
  count();
  m.querySelectorAll('.nlk[data-q]').forEach(l => { l.textContent = nlkLabel(l.dataset.q); });   // 옛 줄 글자도 지금 꼴로(내용은 그대로)
  const lines = m.querySelectorAll(`.nlk[data-q="${CSS.escape(id)}"]`), here = lines[lines.length - 1];
  if (here) here.classList.add('cur');
  // 이 문항 줄 아래 첫 칸에 커서를 두고 그 줄이 보이게 내린다(휴대폰 키보드가 바로 뜨지 않게 포커스는 PC · 태블릿에서만)
  const tgt = here && here.nextElementSibling;
  const tgt2 = tgt || (!here && m.lastElementChild) || (!here && m.innerHTML === '' ? m : null);
  if (tgt2 && !matchMedia('(max-width:899px)').matches){ const r = document.createRange(); r.selectNodeContents(tgt2); r.collapse(false); const se = getSelection(); se.removeAllRanges(); se.addRange(r); m.focus(); }
  if (here) setTimeout(() => { const top = here.offsetTop - m.offsetTop - 8; panel.scrollTop = Math.max(0, here.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 60); }, 0);
}



// 옵시디언식 입력: 줄 앞 「# · ## · - · 1. · > 」+띄어쓰기 → 제목 · 목록 · 인용, 「**굵게** · ==형광== · [[개념]]」 → 바로 바뀜
function mdShortcut(m){
  const sel = getSelection(); if (!sel.rangeCount) return;
  const node = sel.anchorNode; if (!node || node.nodeType !== 3 || !m.contains(node)) return;
  const off = sel.anchorOffset, text = node.textContent, before = text.slice(0, off).replace(/\u00a0/g, ' ');
  const caretTo = (n, o) => { const r = document.createRange(); r.setStart(n, o); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); };
  const blocks = [[/^## $/, 'h4'], [/^# $/, 'h3'], [/^> $/, 'blockquote'], [/^[-*] $/, 'ul'], [/^1[.)] $/, 'ol']];
  const atStart = !node.previousSibling;
  for (const [re, t] of blocks){
    if (atStart && re.test(before)){
      node.textContent = text.slice(off) || '\u200b'; caretTo(node, 0);
      setTimeout(() => {   // 입력 중에는 서식 명령이 무시되므로 바로 다음에 실행
        if (t === 'ul') document.execCommand('insertUnorderedList');
        else if (t === 'ol') document.execCommand('insertOrderedList');
        else document.execCommand('formatBlock', false, '<' + t + '>');
        m.dispatchEvent(new Event('input'));
      }, 0);
      return;
    }
  }
  const inl = [[/\*\*([^*]+)\*\*$/, 'b'], [/==([^=]+)==$/, 'mark'], [/\[\[([^\]]+)\]\]$/, 'a']];
  for (const [re, tag] of inl){
    const mm = before.match(re); if (!mm) continue;
    const r = document.createRange(); r.setStart(node, off - mm[0].length); r.setEnd(node, off); r.deleteContents();
    const el = document.createElement(tag); el.textContent = mm[1];
    if (tag === 'a'){ const name = C[mm[1]] ? mm[1] : (Object.values(C).find(c => (' · ' + c['다른이름'] + ' · ').includes(' · ' + mm[1] + ' · ')) || {})['이름'];
      if (name){ el.className = 'lk'; el.href = '#/개념/' + name; el.contentEditable = 'false'; } else { el.className = 'nolk'; el.title = '아직 개념 카드가 없는 낱말'; } }
    r.insertNode(el);
    const after = document.createTextNode('\u200b'); el.after(after); caretTo(after, 1);
    return;
  }
}


// 커뮤니티: 문제마다 게시글. 지금은 이 기기에만 남고, 서버가 생기면 학생 모두가 함께 본다(선배 글을 후배가 보는 Q&A — 원장 10/28).
function loadPosts(id){ try { return JSON.parse(localStorage.getItem('sc.comm.' + id) || '[]'); } catch(e){ return []; } }
function openComm(id){
  if (!id) return;
  const posts = loadPosts(id);
  panel.innerHTML = panelHead('커뮤니티') + `<div class="sub">${esc(srcOf(id))}</div>
    <textarea id="cq" class="search" style="height:120px;border-radius:6px;padding:12px;margin-top:8px" placeholder="이 문제에서 헷갈린 점이나 다른 학생에게 도움이 될 풀이를 적어 주세요."></textarea>
    <button class="btn btn-p" id="cqGo" style="width:100%;justify-content:center">게시글 작성하기</button>
    <div class="sub" style="margin:8px 0 16px">지금은 이 기기에만 저장됩니다. 학원 서버가 생기면 모든 학생이 함께 봅니다.</div>
    ${posts.map(p => `<div class="post"><div class="sub">${esc(p['날짜'].slice(0, 10))}</div>${esc(p['글'])}</div>`).join('') || '<div class="sub">아직 게시글이 없습니다.</div>'}`;
  wirePanel();
  document.getElementById('cqGo').onclick = () => {
    const t = document.getElementById('cq').value.trim(); if (!t) return;
    const l = loadPosts(id); l.unshift({글: t, 날짜: new Date().toISOString()});
    try { localStorage.setItem('sc.comm.' + id, JSON.stringify(l)); } catch(e){}
    openComm(id);
    const box = document.getElementById('qaBox');
    if (box) box.innerHTML = l.map(p => `<div class="post"><div class="sub">${esc(p['날짜'].slice(0, 10))}</div>${esc(p['글'])}</div>`).join('');
  };
}

// 답안지 한 줄(4판 · 원장 11/29 · D-807): 선생님 빨간 펜 채점. 고른 답 = 검정(mine), 채점되면 번호에 ○(맞음) · 빗금(틀림 · 안 고름) + 정답에 빨간 동그라미(pen)
function penRow(n, sel, ans, graded, ok){
  const dots = [1, 2, 3, 4, 5].map(k => `<span class="dot${k === sel ? ' mine' : ''}${graded && !ok && k === ans ? ' pen' : ''}">${k}</span>`).join('');
  return `<span class="sn${graded ? (ok ? ' g-o' : ' g-x') : ''}">${n}</span>${dots}`;
}
// 답안지: 17문항 번호마다 내가 고른 답 · 정답 · 잘 모르는 문제(?)를 한눈에, 누르면 그 문제로
// 범위: 풀기 묶음 안이면 그 묶음, 밖이면 지금 문항의 소단원(검토 L6)
function openSheet(){
  const res = loadRes(), pick = loadPick(), un = loadSet('sc.unsure'), cur = curQ();
  const S = sess(), cq = byId[cur], inS = !!(S && S.ids.includes(cur));
  const L = inS ? S.ids.map(x => byId[x]).filter(Boolean) : cq ? listQ(cur) : Q;
  const nPick = L.filter(q => res[q.id] || (pick[q.id] || {}).sel).length, nOk = L.filter(q => res[q.id] && res[q.id].ok).length, nDone = L.filter(q => res[q.id]).length;
  // 4판(원장 11/29 · D-807): 채점하기는 늘 맨 위 — 단원을 넘겨 보다가 고른 답도 채점됨(「제출하기가 어디 있어」)
  const head = inS && S.review ? '' : `<div class="sheetgo st"><span class="sub">고름 ${nPick} / ${L.length}</span>${nDone ? `<span class="penscore">${nOk} / ${nDone}</span>` : '<span class="sp" style="flex:1"></span>'}<a class="btn btn-p" href="javascript:void 0" id="sheetGrade">채점하기</a></div>`;
  panel.innerHTML = panelHead('답안지') + head + `<div class="sheet pen4">` + L.map((q, i) => {
    const r = res[q.id], my = r ? r.sel : (pick[q.id] || {}).sel;
    return `<a class="srow ${q.id === cur ? 'cur' : ''}" href="#/문항/${q.id}">${penRow(i + 1, my, q['정답'], !!r, !!(r && r.ok))}<span class="sq">${un.has(q.id) ? '?' : ''}</span></a>`;
  }).join('') + `</div>`;
  const g = document.getElementById('sheetGrade');
  if (g) g.onclick = () => {
    if (inS){ location.hash = '#/풀기/끝'; return; }
    // 묶음 밖(단원 · 찾기 넘기기)에서는 답을 고른 문항만 채점해 「하나씩 푼 문제」에 모은다 — 목록 전체를 시험지로 만들지 않음(원장 12/25)
    const p = loadPick(), r = loadRes(), ids = L.map(q => q.id).filter(x => !r[x] && (p[x] || {}).sel);
    if (!ids.length) return snack('채점할 답이 없어요');
    gradeIds(ids); dayAdd(ids); problem(cur); openSheet(); snack(`${ids.length}문항을 채점했어요`);
  };
  wirePanel();
}

// 필기 노트(원장 11/29 시안 ⑧ · 「아이패드 · 갤럭시 펜으로 옆에 계산하고 풀이」): 펜(애플펜슬 · S펜) · 마우스로만 그어지고 손가락 · 손바닥은 안 그어짐
// (「손가락으로도 쓰기」를 켜면 손가락도). 도구 = 펜 · 형광펜 · 지우개(닿은 획을 지움) · 색 3 · 굵기 2 · 되돌리기 · 다시 하기 · 모두 지우기.
// 문항마다 이 기기에 저장(sc.ink.문항, 점은 화면 폭 기준 — 폭이 바뀌면 같은 비율로 늘이고 줄임). 기기 사이 동기화는 다음 단계
// 원장 11/29 「필기 노트는 빼 · 필기 앱(노타빌리티 등)을 쓰면 됨 · 메모장만」(D-806): 스위치로 끔 — 코드는 남겨 두고 탭 · 필기장 · 동기화에서 빠짐
const INK_ON = false;
const INK_COLORS = [['검정', '#111111'], ['파랑', '#2F6BFF'], ['빨강', '#E5484D']];
function inkKey(id){ return 'sc.ink.' + id; }
function loadInk(id){ try { const v = JSON.parse(localStorage.getItem(inkKey(id)) || 'null'); return v && Array.isArray(v.s) ? v : {w: 0, s: []}; } catch(e){ return {w: 0, s: []}; } }
function inkIds(){ if (!INK_ON) return []; return Q.filter(q => { try { const v = localStorage.getItem(inkKey(q.id)); return !!v && JSON.parse(v).s.length > 0; } catch(e){ return false; } }).map(q => q.id); }
function drawStrokes(ctx, strokes, k){
  strokes.forEach(st => { const p = st.p; if (!p || !p.length) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = st.c; ctx.fillStyle = st.c; ctx.globalAlpha = st.t === 'hl' ? 0.32 : 1;
    if (p.length === 1){ ctx.beginPath(); ctx.arc(p[0][0] * k, p[0][1] * k, Math.max(1, st.w * k / 2), 0, 7); ctx.fill(); ctx.restore(); return; }
    if (st.t === 'hl'){   // 형광펜은 한 줄로(겹친 곳이 진해지지 않게)
      ctx.lineWidth = st.w * k; ctx.beginPath(); ctx.moveTo(p[0][0] * k, p[0][1] * k); p.slice(1).forEach(q => ctx.lineTo(q[0] * k, q[1] * k)); ctx.stroke(); ctx.restore(); return; }
    for (let i = 1; i < p.length; i++){   // 펜: 점 사이를 부드러운 곡선으로, 누르는 힘만큼 굵게
      const a = p[i - 1], b = p[i], m0 = i > 1 ? [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.lineWidth = st.w * k * (0.55 + 0.9 * (b[2] == null ? 0.5 : b[2]));
      ctx.beginPath(); ctx.moveTo(m0[0] * k, m0[1] * k); ctx.quadraticCurveTo(a[0] * k, a[1] * k, m1[0] * k, m1[1] * k); ctx.stroke(); }
    const a = p[p.length - 2], b = p[p.length - 1]; ctx.beginPath(); ctx.moveTo((a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k); ctx.lineTo(b[0] * k, b[1] * k); ctx.stroke();
    ctx.restore(); });
}
function openInk(id){
  if (!id) return;
  try { localStorage.setItem('sc.noteTab', '필기'); } catch(e){}
  let tool = {}; try { tool = JSON.parse(localStorage.getItem('sc.inkTool') || '{}'); } catch(e){}
  tool = Object.assign({t: 'pen', c: '#111111', w: 2.4, finger: false}, tool);
  const data = loadInk(id); let undo = [], redo = [];
  panel.innerHTML = panelHead('필기') + `<div class="sub">${esc(srcOf(id))}</div>
    <div class="itbar">
      <button data-t="pen" title="펜">✎</button><button data-t="hl" title="형광펜">▬</button><button data-t="er" title="지우개 — 닿은 획을 지움">⌫</button><span class="sep"></span>
      ${INK_COLORS.map(([n, c]) => `<button class="ic2" data-c="${c}" title="${n}"><span style="background:${c}"></span></button>`).join('')}<span class="sep"></span>
      <button data-w="1.6" title="가늘게"><span class="wd" style="width:4px;height:4px"></span></button><button data-w="2.4" title="보통"><span class="wd" style="width:7px;height:7px"></span></button><button data-w="3.6" title="굵게"><span class="wd" style="width:10px;height:10px"></span></button><span class="sep"></span>
      <button id="iUndo" title="되돌리기">↶</button><button id="iRedo" title="다시 하기">↷</button>
      <span class="sp"></span><button class="btn btn-s" id="iClear">모두 지우기</button></div>
    <div class="ipad" id="ipad"><canvas id="icv"></canvas></div>
    <div class="mfoot"><label class="opt" style="margin:0"><input type="checkbox" id="iFinger" ${tool.finger ? 'checked' : ''}> 손가락으로도 쓰기</label><span id="isave">${data.s.length ? '이 문항 필기 · 저장됨 ✓' : '펜으로 쓰면 이 문항에 저장돼요'}</span></div>`;
  wirePanel();
  const pad = document.getElementById('ipad'), cv = document.getElementById('icv'), ctx = cv.getContext('2d'), sv = document.getElementById('isave');
  let W = 0, H = 0, k = 1, cur = null, timer;
  const redraw = () => { ctx.clearRect(0, 0, W, H); drawStrokes(ctx, data.s, k); };
  const size = () => { if (!pad.isConnected) return; const w2 = pad.clientWidth; if (!w2) return;
    W = w2; H = Math.max(420, Math.round(window.innerHeight - pad.getBoundingClientRect().top - 64)); const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!data.w) data.w = W; k = W / data.w; redraw(); };
  const save = () => { clearTimeout(timer); timer = setTimeout(() => {
    data.t = Date.now();   // 고친 때 — 기기 사이 동기화에서 나중 것이 이김(D-804). 다 지워도 빈 노트로 남겨 다른 기기에 알린다
    try { localStorage.setItem(inkKey(id), JSON.stringify(data)); sv.textContent = data.s.length ? '이 문항 필기 · 저장됨 ✓' : '비어 있어요'; }
    catch(e){ sv.textContent = '저장 공간이 모자라 저장하지 못했어요'; }
    if (window.scSync.ink) window.scSync.ink(id); }, 300); };
  const mark = () => {
    panel.querySelectorAll('.itbar [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool.t));
    panel.querySelectorAll('.itbar [data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === tool.c));
    panel.querySelectorAll('.itbar [data-w]').forEach(b => b.classList.toggle('on', +b.dataset.w === tool.w));
    cv.style.cursor = tool.t === 'er' ? 'cell' : 'crosshair';
    try { localStorage.setItem('sc.inkTool', JSON.stringify(tool)); } catch(e){} };
  panel.querySelectorAll('.itbar [data-t]').forEach(b => b.onclick = () => { tool.t = b.dataset.t; mark(); });
  panel.querySelectorAll('.itbar [data-c]').forEach(b => b.onclick = () => { tool.c = b.dataset.c; if (tool.t === 'er') tool.t = 'pen'; mark(); });
  panel.querySelectorAll('.itbar [data-w]').forEach(b => b.onclick = () => { tool.w = +b.dataset.w; if (tool.t === 'er') tool.t = 'pen'; mark(); });
  document.getElementById('iFinger').onchange = e => { tool.finger = e.target.checked; mark(); };
  const doAct = (a, back) => {   // 되돌리기 · 다시 하기: 그은 획 · 지운 획 · 모두 지우기
    if (a.add) back ? data.s.splice(data.s.indexOf(a.add), 1) : data.s.push(a.add);
    else if (a.del) back ? a.del.forEach(x => data.s.push(x)) : a.del.forEach(x => { const i = data.s.indexOf(x); if (i >= 0) data.s.splice(i, 1); });
    else if (a.clear) { data.s.length = 0; if (back) a.clear.forEach(x => data.s.push(x)); }
    redraw(); save(); };
  document.getElementById('iUndo').onclick = () => { const a = undo.pop(); if (a){ doAct(a, true); redo.push(a); } };
  document.getElementById('iRedo').onclick = () => { const a = redo.pop(); if (a){ doAct(a, false); undo.push(a); } };
  document.getElementById('iClear').onclick = () => { if (!data.s.length || !confirm('이 문항 필기를 모두 지울까요? (되돌리기로 살릴 수 있어요)')) return;
    undo.push({clear: data.s.slice()}); redo = []; data.s.length = 0; redraw(); save(); };
  const toPt = e => { const r = cv.getBoundingClientRect(); return [+((e.clientX - r.left) / k).toFixed(1), +((e.clientY - r.top) / k).toFixed(1), e.pointerType === 'pen' ? +((e.pressure || 0.5)).toFixed(2) : 0.5]; };
  const erase = pt => { for (let i = data.s.length - 1; i >= 0; i--){ const st = data.s[i], r = st.w / 2 + 8 / k;
    if (st.p.some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < r)){ cur.del.push(st); data.s.splice(i, 1); } } };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !tool.finger) return;   // 손가락 · 손바닥은 안 그어짐
    if (e.button > 0) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch(_){}
    const pt = toPt(e);
    if (tool.t === 'er'){ cur = {er: true, del: []}; erase(pt); redraw(); return; }
    cur = {t: tool.t, c: tool.t === 'hl' && tool.c === '#111111' ? '#FFD400' : tool.c, w: tool.t === 'hl' ? 14 : tool.w, p: [pt]}; data.s.push(cur); redraw(); });   // 형광펜은 검정 대신 노랑
  cv.addEventListener('pointermove', e => { if (!cur) return; e.preventDefault();
    let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!evs || !evs.length) evs = [e];   // 묶음 신호가 비어 오는 기기도 있음
    evs.forEach(ev => { const pt = toPt(ev);
      if (cur.er) erase(pt); else { const l = cur.p[cur.p.length - 1]; if (Math.hypot(pt[0] - l[0], pt[1] - l[1]) > 0.8 / k) cur.p.push(pt); } });
    redraw(); });
  const up = () => { if (!cur) return;
    const changed = !cur.er || cur.del.length > 0;   // 빈 곳을 지우개로 문지른 것은 저장 · 서버 전송 안 함
    if (cur.er){ if (cur.del.length){ undo.push({del: cur.del}); redo = []; } } else { undo.push({add: cur}); redo = []; }
    cur = null; redraw(); if (changed) save(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('touchstart', e => { if (!tool.finger) return; e.preventDefault(); }, {passive: false});   // 손가락으로 쓸 때 화면이 같이 밀리지 않게
  mark(); size();
  if (window.ResizeObserver) new ResizeObserver(() => { if (pad.isConnected && pad.clientWidth !== W) size(); }).observe(pad);
}

// AI 질문: 자리만 먼저(서버에 올릴 때 연결 — 지금은 적어 둔 질문이 이 기기에 남는다)
function openAI(id){
  if (!id) return;
  let t = ''; try { t = localStorage.getItem('sc.ai.' + id) || ''; } catch(e){}
  panel.innerHTML = panelHead('AI') + `<div class="sub">${esc(srcOf(id))}</div>
    <p>이 문제에서 궁금한 점을 적어 두세요. <b>AI 답변은 앱을 서버에 올릴 때 연결합니다.</b></p>
    <textarea id="aiq" class="search" style="height:140px;border-radius:6px;padding:12px" placeholder="예: ㄷ에서 비율은 왜 Ⅱ가 더 높아요?">${esc(t)}</textarea>`;
  wirePanel();
  document.getElementById('aiq').oninput = e => { try { localStorage.setItem('sc.ai.' + id, e.target.value); } catch(_){} };
}
function closePanel(){ stack = []; ptabOff(); document.body.classList.remove('panel-open'); markIcons(); }

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/개념/"]');
  if (!a) return;
  const onProblem = decodeURIComponent(location.hash).startsWith('#/문항/') || onExamItem() || onExamTake() || !!a.closest('.panel');
  if (onProblem && !a.classList.contains('btn')){
    e.preventDefault();
    openPanel(decodeURIComponent(a.getAttribute('href').slice('#/개념/'.length)));
  }
});

// ───── 태블릿 틀 · 풀기 엔진 · 오답노트 · 오늘의 10문항 (원장 11/03 — 결정 D-483 · D-484 · D-489) ─────
// 과목 · 단원 사다리는 units.js(단원체계.csv 에서 뽑음). 문항의 열쇠 = 과목코드:소단원
const UNITS = window.SC_UNITS || [], SUBJ = Object.fromEntries(UNITS.map(s => [s.code, s]));
// 이용권 없는 과목은 「준비 중」 대신 「수강생 전용」(원장 12/21 · 서버 009) — 통합과학은 모두에게 열림
const NOTYET = c => Array.isArray(window.scMySubj) && c !== 'IS1' && !window.scMySubj.includes(c) ? '수강생 전용' : '준비 중';
const subsOf = s => s.majors.flatMap(m => m.mids.flatMap(d => d.subs));
// 완자에서 한 소단원인 열쇠들은 units.js also 로 한 줄에 합친다(원장 12/25 · D-1006)
const ALSO = Object.fromEntries(UNITS.flatMap(subsOf).flatMap(u => (u.also || []).map(k => [k, u.key])));
const keyOf = q => { const k = q['단원키'] || ('IS1:' + q['소단원']); return ALSO[k] || k; };
const qsOfKeys = keys => { const k = new Set(keys); return Q.filter(q => k.has(keyOf(q))); };
const SCIENCE_APP = 'https://miyeongssam.github.io/choigwahak-science/science-app/';   // 링크모음 L-115
const today = () => new Date().toLocaleDateString('sv-SE');
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';

// 풀이 이력(연습 + 시험)을 문항마다 시간 순으로 — 시험 풀이는 sync.js 가 sc.examAtt 에 내려 둔다
function loadExamAtt(){ try { return JSON.parse(localStorage.getItem('sc.examAtt') || '[]'); } catch(e){ return []; } }
function solveLog(){
  const h = {};
  loadAttempts().forEach(a => (h[a['문항']] = h[a['문항']] || []).push({ok: !!a['맞음'], at: a['날짜'], why: a['까닭'] || '', guess: !!a['찍음'], ease: a['쉬움'] || ''}));
  loadExamAtt().forEach(a => (h[a.q] = h[a.q] || []).push({ok: !!a.ok, at: a.at, why: a.why || (!a.ok && a.c && a.p == null ? '시간 부족' : ''), guess: !!a.guess, exam: true}));   // 시험에서 답을 안 쓴 문항 = 시간 부족(원장 12/06 ②)
  Object.values(h).forEach(l => l.sort((x, y) => String(x.at).localeCompare(String(y.at))));
  return h;
}
// 오답노트: 한 번이라도 틀렸고, 마지막 두 번을 연달아 맞히지 않은 문항(두 번 연달아 맞히면 저절로 빠짐 — D-489)
// 찍어서 맞힘도 틀린 문항에 넣는다(원장 12/06 ③) — 두 번 연달아 「찍지 않고」 맞히면 빠짐
const isBad = x => !x.ok || x.guess;
const isWrongL = l => l.some(isBad) && !(l.length >= 2 && l.slice(-2).every(x => !isBad(x)));
function wrongIds(h){ return Object.keys(h).filter(id => byId[id] && isWrongL(h[id])); }
// 익힌 문항(원장 12/08 「오답 맞힌 것을 모아 놓은 박스」): 틀린 적이 있고 두 번 연달아 맞혀 오답 노트에서 빠진 문항
// 다시 볼 날 = 익힌 날(연달아 두 번째 맞힘) + 7일 → 다시 볼 날이 된 뒤에 맞히면 그날 + 14일 → 그다음 + 30일 · 틀리면 틀린 문항으로 돌아감
// 다시 볼 날 전에 또 맞힌 것은 간격을 늘리지 않는다(원장 12/15 — 하루에 세 번 맞혀 7일을 건너뛰고 30일로 뛰던 버그)
const isMasteredL = l => l.some(isBad) && !isWrongL(l);
function masteredIds(h){ return Object.keys(h).filter(id => byId[id] && isMasteredL(h[id])); }
const MASTER_GAPS = [7, 14, 30];
const dayOf = at => new Date(at).toLocaleDateString('sv-SE');
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() + n); return t.toLocaleDateString('sv-SE'); };
function masterDue(l){
  let b = -1; l.forEach((x, i) => { if (isBad(x)) b = i; });
  const ok = l.slice(b + 1);   // 마지막으로 틀린 뒤의 맞힘들(익힌 문항이면 둘 이상)
  let s = 0, due = addDays(dayOf(ok[1].at), MASTER_GAPS[0]);
  for (let i = 2; i < ok.length; i++) { const d = dayOf(ok[i].at); if (d >= due) { s = Math.min(s + 1, MASTER_GAPS.length - 1); due = addDays(d, MASTER_GAPS[s]); } }
  return due;
}
// 까닭(오답노트 틀린 문항 탭): 가장 최근에 틀린(찍은) 풀이 기준
const WHY_TABS = ['개념 몰랐음', '실수', '시간 부족', '찍어서 맞힘', '까닭 안 고름'];
function whyOf(l){ const x = [...(l || [])].reverse().find(isBad); return !x ? '' : x.ok ? '찍어서 맞힘' : (x.why || '까닭 안 고름'); }
// 다시 볼 날(U9 · 원장 11/10): 틀림 · 찍어서 맞힘 = 다음 날, 맞힘 + 「다시 볼 때」 쉬움 7일 · 보통 3일 · 어려움 1일. 그 날이 되면 오늘의 문항에 먼저 나온다
const EASE_DAYS = {'쉬움': 7, '보통': 3, '어려움': 1};
function dueDay(l){ const x = l && l[l.length - 1]; if (!x) return null; if (!isBad(x) && isMasteredL(l)) return masterDue(l);
  const d = !x.ok || x.guess ? 1 : EASE_DAYS[x.ease]; if (!d) return null;
  const t = new Date(x.at); t.setDate(t.getDate() + d); return t.toLocaleDateString('sv-SE'); }
function isDue(h, id){ const d = dueDay(h[id]); return !!d && d <= today(); }
function memoIds(){ return Q.filter(q => { try { return (localStorage.getItem('sc.memo.' + q.id) || '').replace(/<[^>]+>/g, '').trim(); } catch(e){ return false; } }).map(q => q.id); }

// 풀기 엔진 하나 — 범위(소단원 열쇠) × 어떤 문항 × 몇 문항 × 섞기. 단원별 풀기 · 오답노트 · 오늘의 10문항이 모두 이것을 쓴다
function pickIds({keys, ids, kind, n, shuffle}){
  const h = solveLog(), wrong = new Set(wrongIds(h)), un = loadSet('sc.unsure'), bm = loadSet('sc.bm');
  const F = {'전체': () => true, '안 푼 것': q => !h[q.id], '틀린 것': q => wrong.has(q.id), '헷갈림 · 북마크': q => un.has(q.id) || bm.has(q.id), '다시 볼 날': q => isDue(h, q.id)};
  const lock = lockedIds();   // 받은 시험(아직 안 낸 것)의 문항은 연습 묶음에서 뺀다(검토 L1)
  let list = (ids ? ids.map(i => byId[i]).filter(Boolean) : keys ? qsOfKeys(keys) : Q).filter(q => !lock.has(q.id)).filter(F[kind] || F['전체']);
  if (shuffle) list = list.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return list.slice(0, n === '전부' || !n ? list.length : +n).map(q => q.id);
}

// 풀기 묶음(세션): 문제 화면을 차례로 넘긴다. 타이머는 25문항당 40분 비율, 멈춤 됨(D-492)
const SKEY2 = 'sc.sess';
// 내가 푼 테스트(원장 11/29 시안 3판 ③): 단원별 · 오늘의 문항 · 오답노트 묶음 하나 = 한 줄 — 이어 풀기 · 답안지 보기 · 새로 풀기
function loadTests(){ try { return JSON.parse(localStorage.getItem('sc.tests') || '[]'); } catch(e){ return []; } }
function putTest(t){ const l = loadTests(), i = l.findIndex(x => x.id === t.id);
  const now = new Date().toISOString();
  if (i < 0) l.push(Object.assign({at: now}, t, {upd: now})); else Object.assign(l[i], t, {upd: now});
  try { localStorage.setItem('sc.tests', JSON.stringify(l.slice(-300))); } catch(e){}
  if (window.scSync.test) window.scSync.test(t.id); }
// 하나씩 푼 문제(원장 12/25): 묶음 밖에서 「정답 확인」한 문항을 하루 한 줄로 내 시험지에 모은다 — 같은 문항은 한 번 · 마지막 결과. 지운 날에 다시 풀면 그때부터 새로
function dayAdd(ids){ const at = new Date().toISOString(), id = 'D' + today(), t = loadTests().find(x => x.id === id), live = t && t.status !== '지움', r = loadRes(), ans = live ? Object.assign({}, t.ans) : {};
  const l = live ? t.ids.slice() : []; ids.forEach(q => { if (!r[q]) return; if (!l.includes(q)) l.push(q); ans[q] = {sel: r[q].sel, ok: !!r[q].ok, at}; });
  if (l.length) putTest({id, title: '하나씩 푼 문제', kind: '하나씩', day: 1, ids: l, ans, status: '끝', from: live ? t.from || '' : t ? at : '', arc: live ? t.arc || 0 : 0, end: at, last: ''}); }
const testKind = title => title.startsWith('오늘의') ? '오늘의 문항' : title.startsWith('오답노트') ? '오답노트' : '내가 만든';
const newTid = () => 'T' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function sess(){ try { return JSON.parse(localStorage.getItem(SKEY2)); } catch(e){ return null; } }
function saveSess(s){ try { s ? localStorage.setItem(SKEY2, JSON.stringify(s)) : localStorage.removeItem(SKEY2); if (s) sessionStorage.removeItem('sc.doneSess'); } catch(e){} }
function startSess(title, ids, timer, keep, tid, root, tutor){   // root = 처음 푼 테스트 id — 다시 풀면 이력에서 그 줄 아래에 붙는다(원장 11/30)
  if (!ids.length) return alert('고른 조건에 맞는 문항이 없습니다.');
  // tutor = 풀이 방식(D-962 → D-965): 고르는 칸에서 온 값은 기기에 남겨 모든 묶음이 같이 쓴다. 풀이는 어디서나 시험지 화면 하나 — 위 줄 스위치로도 바꿈
  if (tutor != null) try { localStorage.setItem('sc.mode', tutor ? '한문제' : '시험지'); } catch(e){}
  const S0 = sess(); tid = tid || (keep && S0 && S0.title === title && S0.tid) || newTid();
  putTest(Object.assign({id: tid, title, ids, kind: testKind(title), status: '진행'}, root && root !== tid ? {root} : {}));
  if (!keep){ ids.forEach(id => { if (loadRes()[id]) clearRes(id); }); const p = loadPick(); ids.forEach(id => delete p[id]); try { localStorage.setItem('sc.pick', JSON.stringify(p)); } catch(e){} }   // K3: 옛 「고른 답」도 지움
  const sw = keep ? ((S0 && S0.tid === tid && S0.sw) || (loadTests().find(x => x.id === tid) || {}).sw || null) : (timer ? {sec: 0, on: true} : null);
  saveSess(Object.assign({title, ids, tid, t0: Date.now(), mins: 0, paused: 0, pAt: null, day: today(), sw}));
  location.hash = '#/시험지';
}
// 오답 노트 「문제 하나」(시안 ⑯): 묶음(sess)은 쓰되 one 표시 — 시험지(putTest)를 만들지 않고 고른 답을 비운 채 시작
function oneStart(id, next){
  if (loadRes()[id]) clearRes(id);
  const p = loadPick(); delete p[id]; try { localStorage.setItem('sc.pick', JSON.stringify(p)); } catch(e){}
  saveSess({one: true, title: '오답 노트 · 한 문제', ids: [id], next: next || [], t0: Date.now(), mins: 0, paused: 0, pAt: null, day: today()});
  location.hash = '#/문항/' + id;
}
let sesClock = null;
// ── 시험에서 나가는 길 하나(원장 12/08 「시험지를 클릭했던 페이지로 · 페이지마다 다르게 하지 말고」) ──
// 시험 화면(시험지 · 학원 시험 · 채점 · 답안지 · 묶음 안 문항)에 처음 들어갈 때 바로 앞 주소를 route()가 한 곳에서 적는다.
// 멈춤 [나가기] · 맨 위 길 이름 · 왼쪽 메뉴 불 · 답안지 길 이름 · 한 문제 풀기 끝이 모두 이 주소 하나를 쓴다(기출 모의고사 past.js는 그대로)
const isExamH = h => { const p = decodeURIComponent((h || '').slice(1)).split('/'), k = p[1];
  return k === '시험지' || k === '풀기' || k === '테스트' || (k === '시험' && !!p[2]) || (k === '문항' && !!sess() && sess().ids.includes(p[2])); };
function fromName(h){ const d = decodeURIComponent(h), m = d.match(/^#\/과목\/([^/]+)(\/평가)?/);
  if (m && SUBJ[m[1]]) return SUBJ[m[1]].name + (m[2] ? ' · 학원 모의평가' : '');
  if (d === '#/' || d === '#' || d === '') return '홈';
  const k = Object.keys(CRUMB_GO).filter(t => CRUMB_GO[t] !== '#/' && d.startsWith(CRUMB_GO[t])).sort((a, b) => CRUMB_GO[b].length - CRUMB_GO[a].length)[0];
  return k || '내 시험지'; }
window.scFrom = fb => { let f = null; try { f = sessionStorage.getItem('sc.from'); } catch(e){}
  if (f == null) return Array.isArray(fb) ? {h: fb[0], t: fb[1]} : {h: fb || '#/내시험지', t: fromName(fb || '#/내시험지')};
  return {h: f || '#/', t: fromName(f)}; };
window.scLeave = fb => { location.hash = window.scFrom(fb).h; setTimeout(() => snack('멈췄어요 · 내 시험지에서 이어 풀 수 있어요'), 60); };
function sesBack(){ saveSess(null); window.scLeave('#/내시험지'); }
function sesLeft(S){ const now = Date.now(); return Math.round(S.mins * 60 - (now - S.t0 - S.paused - (S.pAt ? now - S.pAt : 0)) / 1000); }
function sessBar(S, id){   // 채점 뒤 다시 보기 — 맞음 · 틀림은 답안지 판에서
  const ids = S.ids.filter(x => byId[x]), i = ids.indexOf(id), to = x => x && '#/문항/' + x, t = loadTests().find(x => x.id === S.tid) || {}, an = t.ans || {};
  const ok = ids.filter(x => an[x] && an[x].ok).length, un = ids.filter(x => !(an[x] && an[x].sel)).length;
  return frameHTML({title: S.title, left: S.review ? `맞힘 ${ok} · 틀림 ${ids.length - ok - un}${un ? ` · 안 고름 ${un}` : ''}` : '', prev: to(ids[i - 1]), next: to(ids[i + 1]), go: ['결과 보기', '#/풀기/끝'],
    nn: `${i + 1} / ${ids.length}`});
}
function sesPause(){   // 멈춤 창: 「시험을 멈출까요?」 [나가기] [계속 풀기] — 시계는 창이 떠 있는 동안 멈춤 · 나가기 = 고른 답 그대로 내 시험지로(그 줄은 이어 풀기)
  const s2 = sess(); if (!s2) return; const cur = decodeURIComponent(location.hash).slice('#/문항/'.length);
  if (s2.mins && !s2.pAt){ s2.pAt = Date.now(); saveSess(s2); problem(cur); }
  const resume = () => { const s3 = sess(); if (s3 && s3.pAt){ s3.paused += Date.now() - s3.pAt; s3.pAt = null; saveSess(s3); problem(cur); } };
  const out = () => { clearInterval(sesClock); sesBack(); };
  askBox('시험을 멈출까요?', '', [['나가기', out], ['계속 풀기', resume, true]], 1);
}
function wireSess(S){
  clearInterval(sesClock);
  const P = document.getElementById('sesP'); if (P) P.onclick = sesPause;
  if (S.pAt && S.mins) setTimeout(() => { if (!document.getElementById('scAsk')) sesPause(); }, 0);   // 멈춘 채 다시 들어오면 창부터
  const T = document.getElementById('sesT'); if (!T) return;
  const tick = () => { const s = sesLeft(S); T.textContent = s > 0 ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : '시간 끝'; T.classList.toggle('low', s <= 60);
    if (s <= 0 && !S.pAt){ clearInterval(sesClock); location.hash = '#/풀기/끝/시간'; } };   // 시간이 다 되면 결과로(검토 L4)
  tick(); sesClock = setInterval(tick, 1000); wake(true);
}
// 고른 답 적기 — 묶음 · 한 문제가 같이 쓴다
function saveAnsOf(ids, a){ const r = loadRes(), p = loadPick();
    ids.forEach(id => { const was = (r[id] || p[id] || {}).sel || 0, now = a[id] || 0; if (was === now) return;
      if (r[id]) clearRes(id);
      if (now) savePick(id, {sel: now, out: {}, bogi: {}}); else { const q = loadPick(); delete q[id]; try { localStorage.setItem('sc.pick', JSON.stringify(q)); } catch(e){} } }); }
// 정답 확인 묶음: 정답입니다/오답입니다 → 통계 → 해설 → Q&A — 문항 화면과 같은 부품 · 같은 차례(D-488)
function tutorOf(on, note, foot){
  return {on, res: id => loadRes()[id] || null, right: id => byId[id]['정답'],
    check: (id, sel, secs, bogi) => { const q = byId[id], ok = sel === q['정답'];
      saveRes(id, {sel, ok, out: {}, bogi, outCorrect: false, secs});
      logAttempt({문항: id, 고른답: sel, 정답: q['정답'], 맞음: ok, 초: secs, 보기표시: bogi, 선지표시: {}, 지운정답: false}); },
    chips: (id, ok) => (note ? note(id, ok) : '') + chipsHTML(id, ok),
    sol: id => { const q = byId[id]; return `<div class="stat" id="stat">${statInner(id, (loadRes()[id] || {}).secs, loadAttempts().filter(a => a['문항'] === id).length)}</div>`
      + solHTML({explain: q['해설'], bogi: q['보기해설'], more: q['더'], rel: relHTML(id)}) + tailHTML(id) + (foot ? foot(id) : ''); },
    after: (el, id, redraw) => { wireJump(el); wireChips(el, id, redraw); fillStats(id); }};
}
// 오답 노트 한 문제(시안 ⑯) — 화면은 시험지와 같고 기록은 남기지 않음 · 끝 단추 = 오답 노트로
function runOne(id){
  const S = sess(), q = byId[id], F = window.scFrom('#/오답노트'), rest = (S.next || []).filter(x => byId[x]);
  document.body.classList.remove('done'); crumbSet(F.t, F.h);
  const v = (loadRes()[id] || loadPick()[id] || {}).sel;
  window.scRun({name: UNAME(keyOf(q)), items: [{id, no: 1, stem: q['문제'], choices: q['선지'], points: q['배점'], source: q['출처'], solPic: solPicHTML(q)}],
    ans: v ? {[id]: v} : {}, secs: {}, akey: 'sc.run.one', startAt: 0, saveAns: a => saveAnsOf([id], a), sw: {sec: 0, on: false}, pause: null,
    goWord: '오답 노트로', submit: async () => { saveSess(null); location.hash = F.h; return true; },
    tutor: Object.assign(tutorOf(true,
      (x, ok) => wrongIds(solveLog()).includes(x) ? (ok ? '<span class="sub" style="margin-left:8px">한 번 더 맞히면 오답 노트에서 빠져요</span>' : '') : '<span class="sub" style="margin-left:8px">오답 노트에서 빠졌어요</span>',
      () => rest.length ? '<div class="check" style="justify-content:flex-start;margin-top:32px"><button class="btn btn-p" id="oneNext">다음 틀린 문제 ›</button></div>' : ''),
      {next: () => oneStart(rest[0], rest.slice(1))})});
}
// 시험지 하나(원장 12/08): 내가 만든 · 보관함 · 오답 노트 묶음 · 오늘의 10문항도 학원 시험과 같은 화면 · 같은 코드(exam.js scRun)
function runSess(at){
  const S = sess(); if (!S || S.review || S.one){ location.replace(window.scFrom('#/내시험지').h); return; }
  document.body.classList.remove('done'); { const F = window.scFrom('#/내시험지'); crumbSet(F.t, F.h); }
  const ids = S.ids.filter(id => byId[id]), res = loadRes(), pk = loadPick(), ans = {};
  ids.forEach(id => { const v = (res[id] || pk[id] || {}).sel; if (v) ans[id] = v; });
  const saveAns = a => saveAnsOf(ids, a);
  const keepSw = () => { const s2 = sess(); if (s2 && s2.tid && s2.sw) putTest({id: s2.tid, sw: s2.sw}); };
  if (at == null || isNaN(at)){ const f = ids.findIndex(id => !ans[id]); at = f < 0 ? 0 : f; }
  window.scRun({ name: S.title, items: ids.map((id, i) => ({id, no: i + 1, stem: byId[id]['문제'], choices: byId[id]['선지'], points: byId[id]['배점'], source: byId[id]['출처'], solPic: solPicHTML(byId[id])})),
    ans, secs: {}, akey: 'sc.run.' + S.tid, startAt: at, saveAns,
    sw: {sec: (S.sw || {}).sec || 0, on: !!(S.sw || {}).on, save: (sec, on) => { const s2 = sess(); if (s2 && s2.tid === S.tid){ s2.sw = {sec, on}; saveSess(s2); } }},
    pause: {stop: async () => true,
      exit: () => { keepSw(); sesBack(); },
      resume: i => runSess(i)},
    submit: async () => { keepSw(); sessEnd('', true); return true; },
    // 한 문제씩 정답 확인(D-965) — 문항 화면 「정답 확인」과 같은 기록(saveRes · logAttempt) · 같은 해설 묶음(solHTML)
    tutor: tutorOf((localStorage.getItem('sc.mode') || '한문제') === '한문제')});
}
// 확인 창(두 줄 + 단추 둘) — 바깥을 누르거나 주소가 바뀌면 첫 단추(돌아가기)
function askBox(line, q, btns, safe){
  document.querySelectorAll('#scAsk').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'exmask'; m.id = 'scAsk';
  m.innerHTML = `<div class="exbox" role="dialog" aria-modal="true"><p class="askl"><b>${esc(line)}</b></p>${q ? `<p class="askl">${esc(q)}</p>` : ''}<div class="btns">${btns.map((b, i) => `<button class="btn ${b[2] ? 'btn-p' : 'btn-s'}" data-b="${i}">${b[0]}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  let done = false; const go = i => { if (done) return; done = true; m.remove(); window.removeEventListener('hashchange', off); btns[i][1](); };
  const off = () => { if (!done){ done = true; m.remove(); } };
  window.addEventListener('hashchange', off, {once: true});
  m.onclick = ev => { if (ev.target === m) go(safe || 0); };
  m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => go(+b.dataset.b));
  const pb = m.querySelector('.btn-p'); if (pb) pb.focus();
}
// 고르기만 하고 「정답 확인」을 안 누른 문항을 한꺼번에 채점(원장 11/29 「다 풀고 한 번에 채점」) → 답안 {문항: {sel, ok}} · 안 푼 것은 빠짐(= 틀림)
function gradeIds(ids){
  const res = loadRes(), pick = loadPick();
  ids.forEach(id => { const p = pick[id], q = byId[id]; if (res[id] || !p || !p.sel || !q) return;
    const ok = p.sel === q['정답'];
    saveRes(id, {sel: p.sel, ok, out: p.out || {}, bogi: p.bogi || {}, outCorrect: false, secs: null});
    logAttempt({문항: id, 고른답: p.sel, 정답: q['정답'], 맞음: ok, 초: null, 보기표시: p.bogi || {}, 선지표시: p.out || {}, 지운정답: false}); });
  const r2 = loadRes(), ans = {};
  ids.forEach(id => { if (r2[id]) ans[id] = {sel: r2[id].sel, ok: !!r2[id].ok}; });
  return ans;
}
function sessEnd(why, sure){
  const S = sess(); if (!S) return homeV();
  if (S.review){ saveSess(null); location.replace('#/테스트/' + S.tid); return; }   // 답안지에서 문항을 보러 온 묶음 → 답안지로 돌아감
  if (S.one){ saveSess(null); location.replace(window.scFrom('#/오답노트').h); return; }   // 한 문제 풀기는 시험지를 남기지 않음(시안 ⑯)
  const res = loadRes(), pick = loadPick();
  // 고른 답 = 푼 것(원장 11/29 F1). 안 고른 문항이 있을 때만 한 번 묻는다. 시간이 다 돼서 온 때는 묻지 않음
  const unpicked = S.ids.filter(id => !res[id] && !(pick[id] || {}).sel);
  // 원장 12/08 시안 ㉕: 브라우저 창 대신 앱 창 두 줄 「7번을 아직 안 풀었어요. 채점할까요?」 + [계속 풀기] [채점하기]
  if (why !== '시간' && unpicked.length && !sure){
    const line = unpicked.length === S.ids.length ? '아직 푼 문항이 없어요.' : `${unpicked.map(id => S.ids.indexOf(id) + 1).join(' · ')}번을 아직 안 풀었어요.`;
    askBox(line, '채점할까요?', [['계속 풀기', () => history.back()], ['채점하기', () => sessEnd(why, true), true]]);
    return;
  }
  const tid = S.tid || newTid();
  putTest({id: tid, title: S.title, ids: S.ids, kind: testKind(S.title), status: '끝', ans: gradeIds(S.ids), end: new Date().toISOString(), last: ''});
  saveSess(null);   // 끝낸 묶음은 지운다 — 그 문항을 다시 열어도 묶음 바 · 타이머가 다시 뜨지 않게(검토 L3)
  try { sessionStorage.setItem('sc.doneSess', JSON.stringify(S.ids)); } catch(e){}   // 채점 뒤 ← = 내 시험지(시안 ㉕ ③)
  location.replace('#/테스트/' + tid);
}
// 테스트 결과 = 세로 답안지(모의평가 「내 답안지」와 같은 꼴 · 원장 11/29 시안 3판 ②). 한 줄 = 번호 · ○✕ · ①~⑤
function testV(tid){
  const F = window.scFrom('#/내시험지');
  document.body.classList.remove('done'); crumbSet(F.t, F.h);
  const t = loadTests().find(x => x.id === tid);
  if (!t){ noteV(); return notice('그 테스트 기록을 찾지 못했어요.'); }
  const ids = t.ids.filter(id => byId[id]), ans = t.ans || {};
  const ok = ids.filter(id => ans[id] && ans[id].ok), bad = ids.filter(id => ans[id] && !ans[id].ok), un = ids.filter(id => !ans[id]);
  const day = new Date(t.end || t.at).toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric', weekday: 'short'});
  const sheet = ids.map((id, i) => { const q = byId[id], a = ans[id];   // 4판: 끝난 테스트 — 안 고른 문항도 빗금 + 정답 동그라미
    return `<a class="srow" href="javascript:void 0" data-q="${id}">${penRow(i + 1, a ? a.sel : 0, q['정답'], true, !!(a && a.ok))}</a>`; }).join('');
  view.innerHTML = t.status !== '끝'
    ? `<div class="omrpage"><div class="excrumb"><a href="${F.h}">${esc(F.t)}</a> › <b>${esc(testNice(t.title).t)}</b></div><p>아직 채점하지 않은 테스트예요.</p><button class="btn btn-p" id="tGo">이어 풀기</button></div>`
    : `<div class="omrpage"><div class="excrumb"><a href="${F.h}">${esc(F.t)}</a> › <b>${esc(testNice(t.title).t)}${testNice(t.title).re ? ' · 다시' : ''}</b></div>
      <div class="exres"><div class="excard"><div class="sub">${day}</div><div class="exscore penscore">${ok.length} / ${ids.length}</div>
          <div class="sub">맞힘 ${ok.length} · 틀림 <b style="color:var(--danger)">${bad.length}</b> · 안 고름 ${un.length}</div>
          ${bad.length + un.length ? '<button class="btn btn-p" id="tBad">틀린 것 다시 풀기</button>' : ''}<button class="btn btn-s" id="tNew">새로 풀기</button></div>
        <div><div class="sub" style="margin-bottom:6px">내 답안지 — 줄을 누르면 그 문항과 해설</div><div class="sheet pen4">${sheet}</div></div></div></div>`;
  const go = document.getElementById('tGo'); if (go) go.onclick = () => startSess(t.title, t.ids, false, true, t.id);
  const b = document.getElementById('tBad'); if (b) b.onclick = () => startSess(t.title.replace(/ · 다시$/, '') + ' · 다시', bad.concat(un), false, false, null, t.root || t.id);
  const n = document.getElementById('tNew'); if (n) n.onclick = () => startSess(t.day ? t.title + ' · 다시' : t.title, ids, false, false, null, t.root || t.id);
  view.querySelectorAll('[data-q]').forEach(a => a.onclick = () => {
    saveSess({title: t.title, ids, tid, review: true, t0: Date.now(), mins: 0, paused: 0, pAt: null, day: today()});
    location.hash = '#/문항/' + a.dataset.q; });
}
// 문항 한 줄(번호 · 출처 · 소단원 · 첫 문장 · ○✕)
function qRows(ids, extra){
  const res = loadRes();
  return `<div class="rows">${ids.map((id, i) => { const q = byId[id]; if (!q) return ''; const r = res[id];
    const first = (q['문제'].match(/<p[^>]*>(.*?)<\/p>/) || ['', ''])[1].replace(/<[^>]+>/g, '');
    return `<a class="row" href="#/문항/${id}"><span class="no">${i + 1}</span><span class="t">${esc(srcCode(q['출처']))} <span class="sub">· ${esc(UNAME(keyOf(q)))}</span><span class="pv">${first}</span></span>
      ${extra ? `<span class="sub">${extra(id)}</span>` : ''}<span class="mark ${r ? (r.ok ? 'ok' : 'bad') : ''}">${r ? (r.ok ? '○' : '✕') : ''}</span></a>`; }).join('')}</div>`;
}

// 오늘의 10문항: 하루 한 묶음 — 틀린 것 → 헷갈림 · 북마크 → 안 푼 것 차례로 채움(D-489). 설정은 마이에서
function todaySet(){ try { return Object.assign({on: true, n: 10}, JSON.parse(localStorage.getItem('sc.todaySet') || '{}')); } catch(e){ return {on: true, n: 10}; } }
function todayPack(){
  let t = null; try { t = JSON.parse(localStorage.getItem('sc.today') || 'null'); } catch(e){}
  const set = todaySet();
  if (!t || t.day !== today() || t.n !== set.n){
    const seen = new Set(), ids = [];
    const add = (kind, cap) => pickIds({kind, shuffle: true}).forEach(id => { if (ids.length < cap && !seen.has(id)){ seen.add(id); ids.push(id); } });
    add('다시 볼 날', Math.round(set.n * 0.4));   // 다시 볼 날이 된 문항 먼저(10문항이면 4 — 원장 11/06)
    add('안 푼 것', set.n);                          // 나머지는 안 푼 것(6)
    ['다시 볼 날', '틀린 것', '헷갈림 · 북마크', '전체'].forEach(k => add(k, set.n));   // 모자라면 채움
    t = {day: today(), n: set.n, ids, started: false};
    try { localStorage.setItem('sc.today', JSON.stringify(t)); } catch(e){}
  }
  const lock = lockedIds();   // 받은 시험이 새로 오면 그 문항은 오늘 묶음에서도 뺀다(검토 L1)
  return Object.assign({}, t, {ids: t.ids.filter(id => !lock.has(id))});
}

// 왼쪽 메뉴(태블릿 · PC) — 좁은 화면에서는 위쪽 가로 줄
// 원장 11/29 목업(D-808): 과목 먼저 → 내 공부 → 그 밖. 홈은 머리 줄 오른쪽 집 단추 · 사이큐브 글자
// 원장 12/06 시안: 「받은 시험」 메뉴를 없애고 학원 모의평가는 과목 안 탭 한 곳 · 새 시험 숫자는 과목 이름 옆 · 내 메모장 → 암기 메모
const SIDE_MINE = [['오답 노트', '#/오답노트'], ['내 시험지', '#/내시험지'], ['암기 메모', '#/마이/필기장']], SIDE_ETC = [['도구', '#/도구'], ['마이', '#/마이']];
function sideNav(){
  let nav = document.getElementById('side');
  if (!nav){ nav = document.createElement('nav'); nav.id = 'side'; nav.className = 'side'; document.querySelector('.layout').prepend(nav); }
  let h = decodeURIComponent(location.hash || '#/');
  if (h.startsWith('#/문항/') && !isExamH(location.hash) && findL(h.slice(5))) h = '#/찾기';
  else if (isExamH(location.hash)) h = decodeURIComponent(window.scFrom(h.startsWith('#/문항/') && (sess() || {}).one ? '#/오답노트' : '#/내시험지').h);   // 시험 화면 = 시작한 곳의 불(원장 12/08)
  else if (h.startsWith('#/문항/')){ const id = h.slice(5), S = sess(), q = byId[id];
    if (S && (S.ids || []).includes(id)) h = S.one ? '#/오답노트' : '#/내시험지'; else if (q) h = '#/과목/' + keyOf(q).split(':')[0]; }
  const on = href => href === '#/' ? (h === '#/' || h === '#' || h === '') : h.startsWith(href);
  // 원장 · 선생님 12/06 시안 ⑮: 3 × 3(⑭)을 되돌림 — 물리 · 화학 · 생명 세 줄이 「훨씬 더 좋대」(D-836 ⑧)
  const subj = [['수능 통합과학', 'IS1'], ['물리', 'PH2'], ['화학', 'CH2'], ['생명', 'BI2']];
  const curS = (h.match(/^#\/과목\/([^/]+)/) || [])[1];
  const grp = curS && SUBJ[curS] ? SUBJ[curS].group : '';
  const gi = h.startsWith('#/기출');
  const item = ([t, href]) => `<a class="si ${on(href) && !(href === '#/마이' && h.startsWith('#/마이/필기장')) ? 'on' : ''}" href="${href}">${t}</a>`;
  const home = `<a class="si ${on('#/') ? 'on' : ''}" href="#/"><span class="hic"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg>홈</span></a>`;   // 원장 12/06 시안 ⑤ C
  nav.innerHTML = home + `<div class="sh">과목</div>` + subj.map(([t, c]) => `<a class="si ${!gi && curS && (curS === c || (grp && grp === (SUBJ[c] || {}).group && c !== 'IS1')) ? 'on' : ''}" href="#/과목/${c}">${t}<b class="sbadge" data-sb="${c}"></b></a>`).join('')
    + `<a class="si ${gi ? 'on' : ''}" href="#/기출">기출 모의고사</a>`
    + `<div class="sh">내 공부</div>` + SIDE_MINE.map(item).join('') + `<div class="sh">그 밖</div>` + SIDE_ETC.map(item).join('');
}
// 시험 목록은 1분 동안 기억해 화면을 옮길 때마다 서버를 부르지 않는다(검토 L11). 시험을 시작 · 멈춤 · 제출하면 exam.js 가 지운다
let examCache = null, examCacheAt = 0;
async function examList(force){
  if (!force && examCache && Date.now() - examCacheAt < 60000) return examCache;
  const { data } = await sb.rpc('exam_list');
  examCache = data || []; examCacheAt = Date.now();
  // 받은 시험 가운데 아직 한 번도 안 낸 것의 문항 = 연습에서 잠글 문항(검토 L1). 원장님(관리자)은 잠그지 않음
  const lock = window.scIsAdmin ? [] : examCache.filter(s => s.open && !(s.tries || []).length).flatMap(s => s.qids || []);
  try { localStorage.setItem('sc.lock', JSON.stringify(lock)); } catch(e){}
  return examCache;
}
window.scExamListReset = () => { examCache = null; };
function lockedIds(){ try { return new Set(JSON.parse(localStorage.getItem('sc.lock') || '[]')); } catch(e){ return new Set(); } }
async function examCount(){
  try { return (await examList()).filter(s => s.open && !(s.tries || []).length); } catch(e){ return []; }   // K5: 받은 시험 = 아직 한 번도 안 낸 것만
}
// 머리 줄 = 지금 있는 메뉴 이름 하나 · 늘 파랑 링크 · 누르면 그 메뉴 첫 화면(원장 12/08 시안 ㉙ ① — 화면마다 회색 · 파랑이 섞였던 것을 하나로)
const CRUMB_GO = {'홈': '#/', '내 시험지': '#/내시험지', '오답 노트': '#/오답노트', '암기 메모': '#/마이/필기장', '도구': '#/도구', '마이': '#/마이', '기출 모의고사': '#/기출', '문제 찾기': '#/찾기'};
function crumbSet(t, href){ const c = document.querySelector('.top .crumb'); if (!c) return;
  const sj = Object.values(SUBJ).find(x => x.name === t);
  href = href || CRUMB_GO[t] || (sj ? '#/과목/' + sj.code : '#/');
  c.innerHTML = `<a href="${href}">${esc(t)}</a>`; }
// 문항 화면의 메뉴 = 묶음 안이면 내 시험지(오답 노트 한 문제면 오답 노트) · 묶음 밖이면 그 문항의 과목
const qMenu = (q, S, inS) => inS ? (F => [F.t, F.h])(window.scFrom(S.one ? '#/오답노트' : '#/내시험지')) : findL(q.id) ? ['문제 찾기', '#/찾기/' + encodeURIComponent(findL(q.id).v)] : (s2 => [(SUBJ[s2] || SUBJ.IS1).name, '#/과목/' + (SUBJ[s2] || SUBJ.IS1).code])(keyOf(q).split(':')[0]);

// 홈: 위 세 칸(오늘의 10문항 · 받은 시험 · 다시 볼 것) → 수능 통합과학 대단원 6 → 과목별(물리 · 화학 · 생명) — 확정 D-484
function homeV(){
  document.body.classList.remove('done'); crumbSet('홈');
  const h = solveLog(), wrong = wrongIds(h), un = loadSet('sc.unsure'), bm = loadSet('sc.bm');
  const t = todayPack(), set = todaySet(), res = loadRes(), pk0 = loadPick(), solved = t.ids.filter(id => res[id] || (pk0[id] || {}).sel).length;   // 고른 답 = 푼 것(F1)
  const IS = SUBJ.IS1;
  const majorStat = m => { const qs = qsOfKeys(m.mids.flatMap(d => d.subs.map(s => s.key))); let a = 0, c = 0; qs.forEach(q => (h[q.id] || []).forEach(x => { a++; if (x.ok) c++; })); return {n: qs.length, rate: pct(c, a)}; };
  const groups = [['물리', ['PH2', 'ME2', 'EQ3']], ['화학', ['CH2', 'MT2', 'CR3']], ['생명', ['BI2', 'CM2', 'BG3']]];
  view.innerHTML = `<h1>오늘도 해 볼까요</h1>
    <div class="cards3">
      ${set.on ? `<a class="card hl" href="javascript:void 0" id="hmToday"><b>오늘의 ${set.n}문항</b><div class="sub">${solved >= t.ids.length && t.ids.length ? '오늘 끝 ✓' : `${solved} / ${t.ids.length} 풂 · 시작 ›`}</div></a>` : ''}
      <a class="card" href="#/과목/IS1/평가"><b>학원 모의평가 <span id="hmExamN"></span></b><div class="sub" id="hmExam">불러오는 중…</div></a>
      <a class="card" href="#/오답노트/틀림"><b>다시 볼 것</b><div class="sub">틀림 ${wrong.length} · 헷갈림 ${un.size} · 북마크 ${bm.size}</div></a></div>
    <h2 class="exh2">수능 통합과학</h2>
    <div class="g6">${IS.majors.map((m, i) => { const st = majorStat(m); return `<a class="ucard ${st.n ? '' : 'off'}" href="#/과목/IS1/단원/${i}"><b>${esc(m.name.split(' ')[0])}</b><span>${esc(m.name.split(' ').slice(1).join(' '))}</span><small>${st.n ? `${st.n}문항 · 정답률 ${st.rate}` : '준비 중'}</small></a>`; }).join('')}</div>
    <h2 class="exh2">과목별</h2>
    <div class="cards3">${groups.map(([g, codes]) => `<div class="card"><b>${g}</b><div class="sub">${codes.map(c => { const n = qsOfKeys(subsOf(SUBJ[c]).map(s => s.key)).length; return `<a href="#/과목/${c}">${esc(SUBJ[c].name)}</a>${n ? '' : ' <span class="muted">' + NOTYET(c) + '</span>'}`; }).join(' · ')}</div></div>`).join('')}</div>`;
  let instHide = false; try { instHide = localStorage.getItem('sc.instHide') === '1'; } catch(e){}
  if (!instHide && window.InstallGuide && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone)){
    view.insertAdjacentHTML('beforeend', '<div class="instline">📲 사이큐브를 앱으로 깔면 더 빨라요 · <a href="javascript:void 0" id="hmInst">설치 방법</a><button class="ic" id="hmInstX" aria-label="닫기">✕</button></div>');
    document.getElementById('hmInst').onclick = () => window.InstallGuide.help();
    document.getElementById('hmInstX').onclick = () => { try { localStorage.setItem('sc.instHide', '1'); } catch(e){} document.querySelector('.instline').remove(); };
  }
  const hb = document.getElementById('hmToday');
  if (hb) hb.onclick = () => { const S = sess(), tp = todayPack(); const keep = !!(S && S.day === today() && S.title.startsWith('오늘의')); startSess(`오늘의 ${tp.n}문항`, tp.ids, false, keep, keep ? S.tid : ''); };
  examCount().then(list => { const e1 = document.getElementById('hmExam'); if (!e1) return;
    document.getElementById('hmExamN').textContent = list.length || '';
    if (list[0]) e1.closest('a').href = '#/과목/' + ((list[0].subjects || [])[0] || 'IS1') + '/평가';
    e1.innerHTML = list.length ? list.slice(0, 2).map(s => esc(s.name) + (s.closes_at ? ` · ${new Date(s.closes_at).toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric'})}까지` : '')).join('<br>') : '지금 풀 시험이 없습니다'; });
}

// 과목 화면: 위 메뉴(단원별로 풀기 · 기출 모의고사 · 학원 모의평가 · 개념 카드 · 개념 영상 · 학교 기출은 관리자만)
function subjectV(code, tab, arg){
  const S0 = SUBJ[code] || SUBJ.IS1; code = S0.code; tab = tab || '단원';
  document.body.classList.remove('done'); crumbSet(S0.name);
  const sibs = S0.group === '통합' ? [] : UNITS.filter(s => s.group === S0.group);
  // 기출 모의고사(D-809 목록 · 원장 12/06 ⑤): 수능 통합과학 탭 맨 끝 · 누르면 화면이 바뀌지 않고 이 탭 안에 통합과학 회차 목록. 새 과목(물리 · 화학 · 생명)은 모의고사가 없어 탭을 뺌
  if (tab === '기출' && code !== 'IS1'){ location.replace('#/과목/' + code); return; }
  const tabs = [['단원', '단원별로 풀기'], ['평가', '학원 모의평가'], ['개념', '개념 카드'], ['영상', '개념 영상']].concat(window.scIsAdmin ? [['학교', '학교 기출 · 관리자만']] : []).concat(code === 'IS1' ? [['기출', '기출 모의고사']] : []);
  const head = `${sibs.length ? `<div class="chips" style="margin-bottom:8px">${sibs.map(s => `<a class="chip ${s.code === code ? 'on' : ''}" href="#/과목/${s.code}">${esc(s.name)}</a>`).join('')}</div>` : ''}
    <h1>${esc(S0.name)}</h1><div class="menu">${tabs.map(([k, t]) => `<a class="${k === tab ? 'on' : ''}" href="#/과목/${code}/${k}">${t}</a>`).join('')}</div>`;
  if (tab === '단원') return unitPick(S0, head, arg);
  if (tab === '개념'){ view.innerHTML = head + conceptListHTML(code); wireFind(); return; }
  // 학원 모의평가: 그 과목 시험만(원장 11/04 ⑥ · 검토 S8). 단추를 누르면 시험 목록을 거치지 않고 바로(검토 B4)
  // 원장 12/06 시안 ②: 받은 시험 메뉴 대신 여기 한 곳 · 같은 범위끼리 묶어 「1회 · 2회 · 1회」가 섞이지 않게 · 이름의 「사이큐브 모의평가」 반복은 뺌 · 회마다 푼 기록(1번째 · 2번째)
  if (tab === '평가'){ view.innerHTML = head + '<p class="exnote">불러오는 중…</p>';
    try { sessionStorage.setItem('sc.evalSubj', code); } catch(e){}
    examList().then(async data => {
      if (window.scExamExpire && await window.scExamExpire(data)) data = await examList(true);   // 시간 다 된 시험은 저절로 냄(시안 ㉓ ③)
      const mine = data.filter(s => (s.subjects || []).includes(code));
      // 원장 12/06 「넘버링이 없어 알 길이 없어」: 그 과목 대단원(Ⅰ~Ⅵ)을 다 적고 누르면 펼침 · 안에 소단원 번호(1~32)와 이름 · 그 아래 회
      const U = []; let no = 0; S0.majors.forEach((m, mi) => m.mids.forEach(d => d.subs.forEach(u => U.push({mi, no: ++no, name: u.name, flat: u.name.replace(/\s/g, '')}))));
      const parse = s => { const m = String(s.name).match(/(\d+)\s*회\s*[—–-]\s*(.+)$/); const r = m ? m[2].trim().replace(/\s/g, '') : '';
        return {nth: m ? +m[1] : 0, all: r === '전체', u: U.find(x => x.flat === r) || null, label: m ? m[1] + '회' : s.name.replace(/^사이큐브\s*모의평가\s*/, '')}; };
      const L = mine.map(s => Object.assign({}, s, parse(s))).sort((a, b) => a.nth - b.nth);
      const mmss2 = t => t ? Math.round(t / 60) + '분' : '';
      const dd = at => new Date(at).toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric'});
      // 원장 12/06 시안 ⑫ 「1회 · 1회 · 2회만 보여 · 뭘 풀다 멈췄는지가 안 나와」: 대단원 Ⅰ~Ⅵ = 접기 칸(12/08 시안 ㉗) · 시험 이름 = 소단원 + 회
      // · 여러 단원 섞은 시험 = 「전체 범위 N회」 맨 위 · 맨 맨 위 「풀다가 멈춘 시험」 · 한 줄 = 이름 · 상태(점수 또는 남은 시간) · 단추(점수 누르면 답안지)
      // 멈춤 규칙 글은 줄에 안 적음 — 처음 「시작하기」 창에서만(시안 ⑨ A · exam.js scExamGo · 서버 exam_pause_allowed 그대로)
      const fullName = s => s.u ? s.u.name + ' ' + s.label : s.all ? '전체 범위 ' + s.label : s.label;
      const draftOf = s => s.status && s.status !== 'published';
      const btn = s => { const n = (s.tries || []).length; return !s.open ? null : s.started ? ['이어 풀기', `#/시험/${s.id}`, 1] : n ? ['다시 풀기', ''] : [window.scIsAdmin && draftOf(s) ? '미리 풀기' : '시작하기', '', 1]; };
      const stat = s => { const tr = s.tries || [], last = tr[tr.length - 1];
        if (s.open && s.started) return `<span class="pri">${mmss2(s.left) || '1분'} 남음</span>`;   // 「푸는 중」 뺌 — 단추가 「이어 풀기」(원장 12/08 시안 ㉓ ①)
        const sc = last ? `<a class="evsc" href="#/시험/${esc(s.id)}/답안지" data-vt="${esc(s.id)}" data-try="${last.try}">${last.score}점</a>` : '';   // 「3/13」 · 「아직 안 풂」 뺌(시안 ㉗ · MS-183 낸 시험은 점수만)
        return !s.open ? (sc ? sc + ' · ' : '') + '닫힘' : sc; };
      const btnHTML = s => { const b = btn(s); return b ? `<a class="btn ${b[2] ? 'btn-p' : 'btn-s'}" href="${b[1] || 'javascript:void 0'}" ${b[1] ? '' : `data-go="${esc(s.id)}"`}>${b[0]}</a>` : ''; };
      const row = s => `<div class="evr ${draftOf(s) ? 'draft' : ''}"><span class="evn">${esc(fullName(s))}${draftOf(s) ? '<span class="evtag">원장님만 보임</span>' : ''}${s.count ? ` <span class="sub">${s.count}문항</span>` : ''}${s.closes_at && s.open ? ` <span class="sub">· ${dd(s.closes_at)}까지</span>` : ''}</span><span class="evst">${stat(s)}</span>${btnHTML(s)}</div>`;
      // 맨 위 「풀다가 멈춘 시험」 상자 뺌 — 이어 풀기는 제 줄에서 한 번만(원장 12/08 시안 ㉓ ⓪)
      let html = '';
      const allL = L.filter(s => s.all), other = L.filter(s => !s.all && !s.u);
      // 원장 12/08 시안 ㉗: 대단원도 오답 노트처럼 접기 · 빈 단원 = 연한 회색(「아직 없음」 글 없음) · 처음엔 할 것(이어 풀기 · 시작하기 · 미리 풀기)이 있는 칸만 열림 · 열고 닫은 것은 기억
      const SKE = 'sc.evTree.' + code; let eo = null; try { eo = JSON.parse(sessionStorage.getItem(SKE)); } catch(e){}
      const todo = s => s.open && (s.started || !(s.tries || []).length);
      const sec = (k, title, list) => !list.length ? `<details class="ut" data-empty><summary><span class="utar" aria-hidden="true">›</span><b>${title}</b></summary></details>`
        : `<details class="ut" data-tk="${k}" ${(eo && k in eo ? eo[k] : list.some(todo)) ? 'open' : ''}><summary><span class="utar" aria-hidden="true">›</span><b>${title}</b><span class="utn">${list.length}회</span></summary><div class="utl">${list.map(row).join('')}</div></details>`;
      if (allL.length) html += sec('all', '전체 범위', allL);   // 「여러 단원을 섞은 시험」 뺌(시안 ㉓ ②)
      S0.majors.forEach((m, mi) => { const inM = L.filter(s => s.u && s.u.mi === mi).sort((a, b) => a.u.no - b.u.no || a.nth - b.nth); html += sec('m' + mi, esc(m.name), inM); });
      if (other.length) html += sec('etc', '그 밖', other);
      view.innerHTML = head + (L.length ? `<div class="evfold">${html}</div>` : '<p class="exnote">이 과목의 학원 모의평가는 아직 없습니다.</p>');
      wireTree(view, SKE);
      view.querySelectorAll('[data-go]').forEach(a => a.onclick = () => window.scExamGo(data.find(s => s.id === a.dataset.go)));
      view.querySelectorAll('[data-vt]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.setItem('sc.exam.view.' + a.dataset.vt, a.dataset.try); } catch(e){} }));
    }).catch(() => {}); return; }
  if (tab === '기출'){
    view.innerHTML = head + '<div id="pastBox"></div>';
    if (window.scPastList) window.scPastList(document.getElementById('pastBox'), '통합과학');
    return;
  }
  view.innerHTML = head + `<p class="exnote">${tab === '영상' ? '개념 설명 영상을 준비하고 있습니다.' : '학교 기출은 원장님 화면에만 보입니다. 준비 중입니다.'}</p>`;
}
// 단원별로 풀기 — 한 화면 세 칸: 대단원 | 소단원(번호 · 체크 · 문항 수 · 정답률) | 어떻게 풀까요 (확정 D-484)
function unitPick(S0, head, arg){
  const PK = 'sc.unitpick.' + S0.code;
  let st; try { st = JSON.parse(sessionStorage.getItem(PK)) || {}; } catch(e){ st = {}; }
  st = Object.assign({m: 0, keys: [], kind: '전체', n: '10', shuffle: true, timer: false}, st);
  let mode = '한문제'; try { mode = localStorage.getItem('sc.mode') || '한문제'; } catch(e){}   // 풀이 방식(원장 12/21 · D-962) — 마지막에 고른 방식을 기억
  if (arg != null && arg !== '') st.m = +arg;
  const M = S0.majors[st.m] || S0.majors[0];
  const h = solveLog(), save = () => { try { sessionStorage.setItem(PK, JSON.stringify(st)); } catch(e){} };
  const wset = new Set(wrongIds(h));
  const stat = keys => { const qs = qsOfKeys(keys); return {n: qs.length, done: qs.filter(q => h[q.id]).length, bad: qs.filter(q => wset.has(q.id)).length}; };
  const mySubs = M.mids.flatMap(d => d.subs).map(s => s.key);
  const keys = st.keys.filter(k => mySubs.includes(k));
  const counts = ['전체', '안 푼 것', '틀린 것', '헷갈림 · 북마크'].map(k => [k, pickIds({keys, kind: k, n: '전부'}).length]);
  const got = pickIds({keys, kind: st.kind, n: st.n});
  let no = 0;
  view.innerHTML = head + `<div class="col3">
    <div class="c1">${S0.majors.map((m, i) => { const sm = stat(m.mids.flatMap(d => d.subs.map(s => s.key))); return `<a href="javascript:void 0" data-m="${i}" class="mrow ${i === st.m ? 'on' : ''} ${sm.n ? '' : 'muted'}">${esc(m.name)}<small>${sm.n ? `총 ${sm.n} · 푼 ${sm.done}` : NOTYET(S0.code)}</small></a>`; }).join('')}</div>
    <div class="c2"><div class="sub" style="display:flex;justify-content:space-between"><span>소단원</span><a href="javascript:void 0" id="upAll">전체 선택</a></div>
      ${M.mids.map(d => `<div class="mid">${esc(d.name)}</div>` + d.subs.map(s => { no++; const sm = stat([s.key]); return `<label class="srow2 ${sm.n ? '' : 'muted'}"><input type="checkbox" data-k="${esc(s.key)}" ${keys.includes(s.key) ? 'checked' : ''} ${sm.n ? '' : 'disabled'}><span class="sn2">${no}</span><span class="st2">${esc(s.name)}</span><small>${sm.n ? `총 ${sm.n} · 푼 ${sm.done} · 오답 ${sm.bad}` : NOTYET(S0.code)}</small></label>`; }).join('')).join('')}</div>
    <div class="c3"><div class="sub">어떤 문항</div>
      ${counts.map(([k, c]) => `<label class="opt"><input type="radio" name="kind" value="${k}" ${k === st.kind ? 'checked' : ''}> ${k} <small>${keys.length ? c : ''}</small></label>`).join('')}
      <div class="sub" style="margin-top:12px">풀이 방식</div>
      ${[['한문제', '한 문제씩 정답 확인'], ['시험지', '다 풀고 한 번에 채점']].map(([v, t]) => `<label class="opt"><input type="radio" name="pmode" value="${v}" ${v === mode ? 'checked' : ''}> ${t}</label>`).join('')}
      <div class="sub" style="margin-top:12px">문항 수</div><span class="exseg">${['10', '20', '25', '30', '전부'].map(x => `<a href="javascript:void 0" data-n="${x}" class="${x === st.n ? 'on' : ''}">${x}</a>`).join('')}</span>
      <label class="opt" style="margin-top:12px"><input type="checkbox" id="upSh" ${st.shuffle ? 'checked' : ''}> 섞어서</label>
      <button class="btn btn-p" id="upGo" style="width:100%;justify-content:center;margin-top:12px" ${keys.length && got.length ? '' : 'disabled'}>${keys.length ? (got.length ? got.length + '문항 시작' : '고른 조건에 맞는 문항이 없습니다') : '소단원을 고르세요'}</button>
      ${keys.length && got.length && st.n !== '전부' && got.length < +st.n ? `<div class="sub" style="margin-top:6px">조건에 맞는 문항이 ${got.length}개뿐이에요</div>` : ''}</div></div>`;
  view.querySelectorAll('[data-m]').forEach(a => a.onclick = () => { st.m = +a.dataset.m; save(); history.replaceState(null, '', `#/과목/${S0.code}/단원/${st.m}`); unitPick(S0, head); });
  view.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { const s = new Set(st.keys); c.checked ? s.add(c.dataset.k) : s.delete(c.dataset.k); st.keys = [...s]; save(); unitPick(S0, head); });
  document.getElementById('upAll').onclick = () => { const live = mySubs.filter(k => qsOfKeys([k]).length); const all = live.every(k => st.keys.includes(k)); st.keys = all ? st.keys.filter(k => !live.includes(k)) : [...new Set(st.keys.concat(live))]; save(); unitPick(S0, head); };
  view.querySelectorAll('input[name=kind]').forEach(r => r.onchange = () => { st.kind = r.value; save(); unitPick(S0, head); });
  view.querySelectorAll('[data-n]').forEach(a => a.onclick = () => { st.n = a.dataset.n; save(); unitPick(S0, head); });
  view.querySelectorAll('input[name=pmode]').forEach(r => r.onchange = () => { mode = r.value; try { localStorage.setItem('sc.mode', mode); } catch(e){} });
  document.getElementById('upSh').onchange = e => { st.shuffle = e.target.checked; save(); };
  document.getElementById('upGo').onclick = () => {
    const ids = pickIds({keys, kind: st.kind, n: st.n, shuffle: st.shuffle});
    const names = M.mids.flatMap(d => d.subs).filter(s => keys.includes(s.key)).map(s => s.name);
    startSess(`${names.length > 1 ? names[0] + ' 외 ' + (names.length - 1) : names[0]} · ${st.kind}`, ids, false, false, null, null, mode === '한문제');   // 타이머 체크박스 없앰 — 시험지 안 시계(▶)로 잼(원장 12/08)
  };
}

// 오답노트(원장 12/06 시안 ③): 탭 = 틀린 문항 · 헷갈림 · 북마크 · 푼 기록(맨 끝)
// 문항은 단원(소단원)으로 묶어 많이 틀린 단원이 위 — 어느 단원을 많이 틀리는지 한눈에. 누르면 펼침 · 단원마다 다시 풀기
const UPATH = (() => { const m = {}; UNITS.forEach(s2 => s2.majors.forEach(mj => mj.mids.forEach(d => d.subs.forEach(u => { m[u.key] = {subj: s2.name, code: s2.code, major: mj.name, sub: u.name}; })))); return m; })();
function unitOf(id){ const q = byId[id]; const k = q ? keyOf(q) : ''; return UPATH[k] || {subj: '', code: '', major: '그 밖', sub: q ? UNAME(k) : '그 밖'}; }
// 단원 나무(원장 12/06 「로마자 Ⅰ~Ⅵ 단원을 다 적고 토글」): 오답노트 · 암기 메모가 같이 씀
// 대단원 = 접기 칸(수능 통합과학은 Ⅰ~Ⅵ 모두 · 없는 단원은 연한 회색) → 안에 소단원 번호(단원별로 풀기와 같은 1~32) · 이름 → 한 줄씩
// items = [{key: 단원키, html: 한 줄}] · sk = 펼친 칸을 기억할 이름 · tail(mkey, list) = 대단원 머리 오른쪽에 붙일 것
function unitTree(items, sk, tail, unit, fold){   // fold = 소단원도 접기(오답 노트 · 선생님 12/06 시안 ⑯ — 처음엔 접힘)
  unit = unit || '문항';
  let open = {}; try { open = JSON.parse(sessionStorage.getItem(sk) || '{}'); } catch(e){}
  const byKey = {}; items.forEach(x => (byKey[x.key] = byKey[x.key] || []).push(x));
  let html = '', none = items.filter(x => !UPATH[x.key]);
  UNITS.forEach(S => {
    const all = S.majors.map((m, mi) => { const subs = m.mids.flatMap(d => d.subs); return {m, mi, subs, list: subs.flatMap(u => byKey[u.key] || [])}; });
    if (S.code !== 'IS1' && !all.some(a => a.list.length)) return;
    if (S.code !== 'IS1') html += `<div class="utsubj">${esc(S.name)}</div>`;
    all.forEach(a => { if (S.code !== 'IS1' && !a.list.length) return; const k = S.code + ':' + a.mi, n = a.list.length;
      html += `<details class="ut" data-tk="${esc(k)}" ${n && open[k] ? 'open' : ''} ${n ? '' : 'data-empty'}><summary><span class="utar" aria-hidden="true">›</span><b>${esc(a.m.name)}</b>${n ? `<span class="utn">${n}${unit}</span>` : ''}${n && tail ? tail(k, a.list) : ''}</summary>`
        + (n ? `<div class="utl">${a.subs.filter(u => byKey[u.key]).map(u => fold
          ? `<details class="us" data-tk="${esc(k + '/' + u.key)}" ${open[k + '/' + u.key] ? 'open' : ''}><summary class="utsub"><span class="utar" aria-hidden="true">›</span>${esc(u.name)}<span class="sub">${byKey[u.key].length}${unit}</span></summary><div class="usl">${byKey[u.key].map(x => x.html).join('')}</div></details>`
          : `<div class="utsub">${esc(u.name)}<span class="sub">${byKey[u.key].length}${unit}</span></div>` + byKey[u.key].map(x => x.html).join('')).join('')}</div>` : '') + '</details>'; });
  });
  if (none.length) html += `<details class="ut" data-tk="none" ${open.none ? 'open' : ''}><summary><span class="utar" aria-hidden="true">›</span><b>단원 없음</b><span class="utn">${none.length}${unit}</span></summary><div class="utl">${none.map(x => x.html).join('')}</div></details>`;
  return html;
}
function wireTree(root, sk){
  root.querySelectorAll('details.ut[data-empty]').forEach(d => d.querySelector('summary').addEventListener('click', ev => ev.preventDefault()));
  root.querySelectorAll('details.ut, details.us').forEach(d => d.addEventListener('toggle', ev => { ev.stopPropagation(); const o = {}; root.querySelectorAll('details.ut, details.us').forEach(x => { if (x.dataset.tk) o[x.dataset.tk] = x.open ? 1 : 0; }); try { sessionStorage.setItem(sk, JSON.stringify(o)); } catch(e){} }));
}
function noteV(tab){
  document.body.classList.remove('done'); crumbSet('오답 노트');
  if (tab === '메모'){ location.replace('#/마이/필기장'); return; }
  tab = tab || '틀림';
  const h = solveLog(), lists = {'틀림': wrongIds(h), '헷갈림': [...loadSet('sc.unsure')].filter(id => byId[id]), '북마크': [...loadSet('sc.bm')].filter(id => byId[id]), '익힘': masteredIds(h)};
  const menu = `<h1>오답 노트 <span class="h1s">다시 풀 문제</span></h1><div class="menu">${Object.keys(lists).map(k => `<a class="${k === tab ? 'on' : ''}" href="#/오답노트/${k}">${k === '틀림' ? '틀린 문항' : k === '익힘' ? '익힌 문항' : k} ${lists[k].length}</a>`).join('')}</div>`;
  if (tab === '이력'){ location.replace('#/내시험지'); return; }   // 옛 주소 → 내 시험지(시안 ⑬)
  // 까닭 칸(전체 · 시간 부족 · 까닭 안 고름 …)과 줄 꼬리표는 없앰(원장 12/08 「너무 항목이 많아 · 복잡해」) — 탭 세 개 · 단원 목록만
  const ids = lists[tab] || [], label = tab === '익힘' ? '익힌 문항' : tab;
  // 익힌 문항 줄: 「N일 전 익힘」 · 다시 볼 날이 되면 「다시 볼 때」(파랑)
  const ago = id => { const l = h[id], x = l[l.length - 1], n = Math.max(0, Math.floor((new Date(today()) - new Date(new Date(x.at).toLocaleDateString('sv-SE'))) / 864e5)); return n === 0 ? '오늘 익힘' : n + '일 전 익힘'; };
  const items = ids.map(id => { const q = byId[id], m = tab === '익힘' ? (isDue(h, id) ? '<span class="mst due">다시 볼 때</span>' : `<span class="mst">${ago(id)}</span>`) : '';
    return {id, key: keyOf(q), html: `<a class="utr" href="javascript:void 0" data-one="${id}"><span class="t">${esc(srcCode(q['출처']) || id)}</span>${m}<span class="go1">풀기 ›</span></a>`}; });
  const SK = 'sc.noteTree.' + tab;
  view.innerHTML = menu + `
    <div class="check" style="justify-content:flex-start;gap:8px;flex-wrap:wrap;margin:8px 0">
      <button class="btn btn-p" id="nGo" ${ids.length ? '' : 'disabled'}>${label} ${ids.length}문항 섞어 풀기</button></div>
    ${items.length ? unitTree(items, SK, (k, list) => `<button class="btn btn-s ugo" data-tk2="${esc(k)}">다시 풀기</button>`, '문항', true) : '<p class="exnote">아직 없습니다.</p>'}
    ${tab === '틀림' ? '<p class="exnote">틀린 문항 · 찍어서 맞힌 문항은 두 번 연달아 (찍지 않고) 맞히면 「익힌 문항」으로 옮겨 갑니다.</p>' : tab === '익힘' ? '<p class="exnote">7일 · 14일 · 30일 뒤에 오늘의 10문항에 다시 나와요. 다시 틀리면 틀린 문항으로 돌아가요.</p>' : ''}`;
  wireTree(view, SK);
  // 문제 하나 = 그 문제 한 장만 · 늘 새로 · 내 시험지에 안 남음(선생님 12/06 시안 ⑯) · 「다음 틀린 문제」 = 같은 소단원 다음 문항
  view.querySelectorAll('[data-one]').forEach(a => a.onclick = ev => { ev.preventDefault(); const id = a.dataset.one, k = keyOf(byId[id]);
    const same = items.filter(x => x.key === k).map(x => x.id); oneStart(id, same.slice(same.indexOf(id) + 1)); });
  view.querySelectorAll('[data-tk2]').forEach(b => b.onclick = ev => { ev.preventDefault(); ev.stopPropagation();
    const [code, mi] = b.dataset.tk2.split(':'), M = SUBJ[code].majors[+mi], keys = new Set(M.mids.flatMap(d => d.subs.map(u => u.key)));
    const g = items.filter(x => keys.has(x.key)).map(x => x.id);
    startSess(`오답노트 · ${M.name}`, pickIds({ids: g, n: '전부', shuffle: true}), false); });
  document.getElementById('nGo').onclick = () => startSess(`오답노트 · ${label}`, pickIds({ids, n: '전부', shuffle: true}), false);
}
// 내 시험지(원장 12/06 시안 ⑬ · 「푼 기록」은 뜻이 안 보여 이름을 바꿈): 왼쪽 메뉴 「내 공부」 한 줄 · 날짜로 묶고 한 줄 = 이름 · 문항 수 · 맞힘 · 답안지
// 풀다가 만 것은 맨 위 「풀다가 멈춘 시험지」에 모두 남김(앱이 저절로 가리지 않음 — 원장 12/06 「나중에 다시 풀 수도 있잖아」) · 학생이 × 로 스스로 지움(기록은 status '지움'으로 남김)
const testNice = title => { const re = / · 다시$/.test(title); return {t: title.replace(/ · 다시$/, '').replace(/ · 전체$/, ''), re}; };
const examNice = name => { const m = String(name).match(/(\d+)\s*회\s*[—–-]\s*(.+)$/); if (!m) return String(name).replace(/^사이큐브\s*/, '');
  const r = m[2].trim(), flat = r.replace(/\s/g, ''), u = r === '전체' ? null : UNITS.flatMap(subsOf).find(x => x.name.replace(/\s/g, '') === flat);
  return `학원 모의평가 · ${r === '전체' ? '전체 범위' : u ? u.name : r} ${m[1]}회`; };
window.scExamShort = n => examNice(n).replace(/^학원 모의평가 · /, '');
// ⋮ 더 보기 메뉴 · 「되돌리기」 띠(원장 12/08 시안 ㉔ — 지우기는 늘 보이지 않게 · 묻는 창 대신 되돌리기)
function moreMenu(btn, items){
  // 같은 ⋮를 다시 누르면 닫기만(원장 12/08) — 손가락은 pointerdown에서 이미 닫혔으니 뒤따르는 click을 넘김 · 키보드는 열린 메뉴를 보고 닫음
  if (btn._shut && Date.now() - btn._shut < 800){ btn._shut = 0; return; }
  const open = [...document.querySelectorAll('.mmenu')].find(x => x._btn === btn);
  document.querySelectorAll('.mmenu').forEach(x => x._close ? x._close() : x.remove());   // 닫을 때 바깥 누름 듣기도 같이 뗌
  if (open){ btn.setAttribute('aria-expanded', 'false'); return; }
  const m = document.createElement('div'); m.className = 'mmenu'; m.setAttribute('role', 'menu'); m._btn = btn; btn.setAttribute('aria-expanded', 'true');
  m.innerHTML = items.map((it, i) => `${it.sep ? '<div class="msep"></div>' : ''}<button type="button" role="menuitem" class="${it.danger ? 'dg' : ''}" data-i="${i}">${it.icon || ''}${it.label}</button>`).join('');   // sep = 위에 줄(삭제를 떼어 놓음 · 시안 ㉖)
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth;
  m.style.top = (window.scrollY + r.bottom + 4) + 'px'; m.style.left = Math.max(8, window.scrollX + r.right - w) + 'px';
  const close = () => { m.remove(); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', out, true); };
  const out = ev => { if (m.contains(ev.target)) return; if (btn.contains(ev.target)) btn._shut = Date.now(); close(); };
  m._close = close; setTimeout(() => m.isConnected && document.addEventListener('pointerdown', out, true), 0);
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { close(); items[+b.dataset.i].run(); });
}
function snack(msg, undo){
  document.querySelectorAll('.snack').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'snack'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>${msg}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`;
  document.body.appendChild(d);
  const t = setTimeout(() => d.remove(), 5000);
  if (undo) d.querySelector('button').onclick = () => { clearTimeout(t); d.remove(); undo(); };
}
const ICHK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const IBOX = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/></svg>';
const IOUT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 19V7M7 11l5-5 5 5"/></svg>';
const TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
// 내 시험지(원장 12/08 시안 ㉔ 3판): 탭 둘 「내가 만든 시험지」 · 「학원 모의평가 N」 — 섞지 않음 · 화면 = 달력 + 누른 날 목록만
// 줄 = 이름 · N제 · [이어 풀기] 아니면 「완료 [답안지]」 · 달력 점: 파랑 = 다 끝낸 날 · 주황 = 남은 것이 있는 날 · 「목록 보기」 = 날짜별 전부
// 지우기는 내가 만든 시험지의 ⋮ 메뉴 안에만 → 「되돌리기」 띠(학원 시험은 지우지 않음)
function histV(){
  document.body.classList.remove('done'); crumbSet('내 시험지');
  const dd = at => new Date(at).toLocaleDateString('ko-KR', {month: 'long', day: 'numeric'});
  const ymd = at => new Date(at).toLocaleDateString('sv-SE');
  const wk = s2 => '일월화수목금토'[new Date(s2 + 'T00:00').getDay()];
  // ⋮ = 이어 풀기 줄: 여기까지 채점하기 · 보관하기 · 삭제 / 완료 줄: 보관하기 · 삭제 / 보관함 줄: 꺼내기 · 삭제(원장 12/08 시안 ㉖)
  // 보관 = arc:1 표시만(상태 · 답은 그대로) · 줄 날짜는 last(⋮로 손댄 때 굳힘)가 있으면 그것 — 보관 · 꺼내기로 날짜가 오늘로 옮겨 가지 않게
  const MO = id => `<button class="hmo" type="button" data-mo="${id}" aria-label="더 보기" title="더 보기">⋮</button>`;
  const mineRows = arc => {
    const out = [];
    loadTests().filter(t => t.past && t.status === '끝' && !t.arc === !arc).forEach(t => out.push({id: t.id, at: t.end || t.at, name: t.title, n: t.n || 0, left: false, done: true,
      a: `<span class="hdone">완료</span><a class="btn btn-s" href="#/기출/풀기/${t.past}" data-show="${t.id}">답안지</a>${MO(t.id)}`}));
    loadTests().filter(t => !t.past && t.status !== '지움' && !t.arc === !arc && (t.ids || []).some(id => byId[id])).forEach(t => {
      const n = t.ids.filter(id => byId[id]).length, x = testNice(t.title), done = t.status === '끝';
      out.push({id: t.id, at: done ? t.end || t.at : t.last || t.upd || t.at, name: x.t, re: x.re, n, left: !done, done,
        a: done ? `<span class="hdone">완료</span><a class="btn btn-s" href="#/테스트/${t.id}">답안지</a>${MO(t.id)}`
          : `<a class="btn btn-p" href="javascript:void 0" data-go="${t.id}">이어 풀기</a>${MO(t.id)}`});
    });
    if (arc) out.forEach(r => { r.left = false; });   // 보관함 줄도 목록과 같은 단추(답안지 · 이어 풀기) — 꺼내기는 ⋮ 안에만(원장 12/08 시안 ㉘)
    return out; };
  let arcView = false; try { arcView = sessionStorage.getItem('sc.histArcBack') === '1'; sessionStorage.removeItem('sc.histArcBack'); } catch(e){}   // 보관함에서 답안지 → ← 면 보관함으로
  // 학원 모의평가 줄: 날짜 = 원장님이 낸 날(opens_at) · 과목 이름 · 남은 시간 · 점수만
  const acadRows = data => data.filter(s => s.open || (s.tries || []).length).map(s => {
    const tr = s.tries || [], last = tr[tr.length - 1], subj = (SUBJ[(s.subjects || [])[0]] || {}).name || '';
    const at = s.opens_at || (tr[0] && tr[0].at) || new Date().toISOString();
    const draft = s.status && s.status !== 'published';
    const a = s.open && s.started ? `<span class="hleft">${Math.max(1, Math.round((s.left || 0) / 60))}분 남음</span><a class="btn btn-p" href="#/시험/${esc(s.id)}">이어 풀기</a>`
      : last ? `<span class="hdone">${last.score}점</span><a class="btn btn-s" href="#/시험/${esc(s.id)}/답안지" data-vt="${esc(s.id)}" data-try="${last.try}">답안지</a>`
      : `<a class="btn btn-p" href="javascript:void 0" data-start="${esc(s.id)}">${window.scIsAdmin && draft ? '미리 풀기' : '시작하기'}</a>`;
    return {at, name: window.scExamShort(s.name), subj, n: s.count, left: !!(s.open && !last) || !!(s.open && s.started), a: a + '<span class="hgap"></span>'}; });
  let tab = 'mine'; try { tab = sessionStorage.getItem('sc.histTab') === 'acad' ? 'acad' : 'mine'; } catch(e){}
  let listMode = false; try { listMode = localStorage.getItem('sc.calFold') === '1'; } catch(e){}
  let calSel = null, calY = null, calM = null, calUser = false;   // calUser = 학생이 날짜 · 달을 직접 고름
  let acad = null, acadData = [];   // null = 아직 안 불러옴
  const calHTML = (days, lefts) => {
    const first = new Date(calY, calM, 1), lead = (first.getDay() + 6) % 7, nd = new Date(calY, calM + 1, 0).getDate(), td = today();
    const cells = []; for (let k = 0; k < lead; k++){ const d = new Date(calY, calM, k - lead + 1); cells.push(`<span class="d mu">${d.getDate()}<i></i></span>`); }
    for (let k = 1; k <= nd; k++){ const s2 = new Date(calY, calM, k).toLocaleDateString('sv-SE');
      cells.push(`<button type="button" class="d${days.has(s2) ? '' : ' no'}${lefts.has(s2) ? ' lf' : ''}${s2 === calSel ? ' sel' : ''}${s2 === td ? ' to' : ''}" data-day="${s2}">${k}<i></i></button>`); }
    for (let k = 1; cells.length % 7; k++) cells.push(`<span class="d mu">${k}<i></i></span>`);
    return `<div class="hcal"><div class="hch"><button type="button" class="ar" data-mv="-1" aria-label="지난달">‹</button><b>${calY}년 ${calM + 1}월</b><button type="button" class="ar" data-mv="1" aria-label="다음 달">›</button></div>
      <div class="g">${['월', '화', '수', '목', '금', '토', '일'].map((w, i) => `<span class="w${i === 5 ? ' sa' : i === 6 ? ' su' : ''}">${w}</span>`).join('')}${cells.join('')}</div></div>`; };
  const line = r => `<div class="hrow"><span class="grow">${r.subj ? `<span class="hsubj">${esc(r.subj)}</span>` : ''}${esc(r.name)}${r.re ? '<span class="hre">다시</span>' : ''}${r.n ? ` <span class="sub">${r.n}문항</span>` : ''}</span>${r.a}</div>`;
  const keepDay = t => ({last: t.last || (t.status === '끝' ? '' : t.upd || t.at || '')});
  const arcIt = t => { putTest(Object.assign({id: t.id, arc: 1}, keepDay(t))); draw(); snack('보관했어요', () => { putTest({id: t.id, arc: 0}); draw(); }); };
  const unarc = t => { putTest({id: t.id, arc: 0}); draw(); snack('꺼냈어요'); };
  const gradeHere = t => {   // 여기까지 채점하기(시안 ㉖ ①) — ㉕ 창과 같은 꼴 · 다 풀었으면 창 없이 바로 · 안 푼 문항은 틀린 것으로
    const ids = t.ids.filter(id => byId[id]), res = loadRes(), pick = loadPick();
    const un = ids.filter(id => !res[id] && !(pick[id] || {}).sel);
    const go = () => { const S = sess(); if (S && S.tid === t.id) saveSess(null);
      putTest({id: t.id, status: '끝', ans: gradeIds(ids), end: new Date().toISOString(), last: ''}); draw(); snack('채점했어요'); };
    if (!un.length) return go();
    askBox(un.length === ids.length ? '아직 푼 문항이 없어요.' : `${un.map(id => t.ids.indexOf(id) + 1).join(' · ')}번을 아직 안 풀었어요.`, '여기까지 채점할까요?', [['취소', () => {}], ['채점하기', go, true]]); };
  const wireRow = () => {   // 이어 풀기 · 답안지 단추(목록 · 보관함 같이) — 보관함에서 이어 풀면 저절로 꺼냄(지메일 답장 꼴 · 시안 ㉘)
    view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const t = loadTests().find(x => x.id === b.dataset.go); if (!t) return;
      if (t.last || t.arc) putTest({id: t.id, last: '', arc: 0}); startSess(t.title, t.ids, false, true, t.id); });
    view.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => { try { sessionStorage.setItem('sc.pastShow', b.dataset.show); } catch(e){} }));
    if (arcView) view.querySelectorAll('.hrow a.btn-s').forEach(b => b.addEventListener('click', () => { try { sessionStorage.setItem('sc.histArcBack', '1'); } catch(e){} }));
  };
  const wireMo = () => {
    view.querySelectorAll('[data-mo]').forEach(b => b.onclick = () => { const t = loadTests().find(x => x.id === b.dataset.mo); if (!t) return;
      const del = {label: '삭제', icon: TRASH, danger: true, sep: true, run: () => { const was = t.status;
        putTest(Object.assign({id: t.id, status: '지움'}, keepDay(t))); draw();
        snack('시험지를 지웠어요', () => { putTest({id: t.id, status: was}); draw(); }); }};
      const arc = {label: '보관하기', icon: IBOX, run: () => arcIt(t)};
      moreMenu(b, t.arc ? [{label: '꺼내기', icon: IOUT, run: () => unarc(t)}, del]
        : t.status !== '끝' ? [{label: '여기까지 채점하기', icon: ICHK, run: () => gradeHere(t)}, arc, del] : [arc, del]); });
  };
  const tally = l => { const dn = l.filter(r => !r.left).length, lf = l.length - dn; return [dn ? `완료 ${dn}` : '', lf ? `${tab === 'acad' ? '남은 것' : '이어 풀기'} ${lf}` : ''].filter(Boolean).join(' · '); };
  const draw = () => {
    document.querySelectorAll('.mmenu').forEach(m => m.remove());
    if (arcView){   // 보관함(시안 ㉖ ⑤) — 꺼내면 원래 날짜 · 원래 상태로
      const ar = mineRows(true).sort((a, b) => String(b.at).localeCompare(String(a.at)));
      if (!ar.length){ arcView = false; return draw(); }
      view.innerHTML = `<h1 class="hh1"><button type="button" class="hback" id="hArcX" aria-label="내 시험지로">←</button>보관함 <span class="hcnt">${ar.length}장</span></h1>` + ar.map(line).join('');
      document.getElementById('hArcX').onclick = () => { arcView = false; draw(); };
      wireRow(); wireMo(); return;
    }
    const rows = (tab === 'acad' ? (acad || []) : mineRows()).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const days = new Set(rows.map(r => ymd(r.at))), lefts = new Set(rows.filter(r => r.left).map(r => ymd(r.at)));
    if (!calUser){ calSel = days.has(today()) ? today() : rows.length ? ymd(rows[0].at) : today(); const c0 = new Date(calSel + 'T00:00'); calY = c0.getFullYear(); calM = c0.getMonth(); }
    const toDo = acadData.filter(s => s.open && !(s.tries || []).length).length;
    const showAcad = acadData.length > 0;   // 받은 학원 시험이 없으면 탭을 숨김(학원 안 다니는 학생)
    const tabs = showAcad ? `<div class="htabs" role="tablist"><button type="button" role="tab" class="${tab === 'mine' ? 'on' : ''}" data-tab="mine" aria-selected="${tab === 'mine'}">내가 만든 시험지</button><button type="button" role="tab" class="${tab === 'acad' ? 'on' : ''}" data-tab="acad" aria-selected="${tab === 'acad'}">학원 모의평가${toDo ? ` <em>${toDo}</em>` : ''}</button></div>` : '';
    const D = []; rows.forEach(r => { const d = ymd(r.at); if (!D.length || D[D.length - 1].d !== d) D.push({d, l: []}); D[D.length - 1].l.push(r); });
    const shown = rows.filter(r => ymd(r.at) === calSel);
    const empty = tab === 'acad' ? (acad === null ? '<p class="exnote">불러오는 중…</p>' : '<p class="exnote">아직 받은 학원 모의평가가 없어요.</p>')
      : '<p class="exnote">아직 시험지가 없어요. 단원별로 풀기 · 오늘의 문항 · 오답 노트로 풀면 여기에 한 줄씩 남아요.</p>';
    // 목록 보기 = 달 › 날짜 두 겹 접기(원장 12/08 시안 ㉗ — 오답 노트와 같은 접기) · 처음엔 맨 위 달 · 맨 위 날짜만 열림 · 열고 닫은 것은 기억
    const SKH = 'sc.histTree.' + tab; let ho = null; try { ho = JSON.parse(sessionStorage.getItem(SKH)); } catch(e){}
    const isOpen = (k, def) => ho && k in ho ? !!ho[k] : def;
    const M = []; D.forEach(x => { const m = x.d.slice(0, 7); if (!M.length || M[M.length - 1].m !== m) M.push({m, l: []}); M[M.length - 1].l.push(x); });
    const listHTML = () => M.map((mm, mi) => `<details class="ut" data-tk="${mm.m}" ${isOpen(mm.m, mi === 0) ? 'open' : ''}><summary><span class="utar" aria-hidden="true">›</span><b>${mm.m.slice(0, 4)}년 ${+mm.m.slice(5)}월</b><span class="utn">${mm.l.reduce((t, x) => t + x.l.length, 0)}장</span></summary><div class="utl">`
      + mm.l.map((x, di) => `<details class="us" data-tk="${x.d}" ${isOpen(x.d, mi === 0 && di === 0) ? 'open' : ''}><summary class="utsub"><span class="utar" aria-hidden="true">›</span>${dd(x.d + 'T00:00')} (${wk(x.d)})<span class="sub">${x.l.length}장</span></summary>${x.l.map(line).join('')}</details>`).join('') + '</div></details>').join('');
    const nArc = tab === 'mine' ? mineRows(true).length : 0;
    view.innerHTML = `<h1 class="hh1">내 시험지 ${tabs}${nArc ? `<button type="button" class="fold harc" id="hArc">보관함 ${nArc}</button>` : ''}${rows.length ? `<button type="button" class="fold" id="hFold">${listMode ? '달력 보기' : '목록 보기'}</button>` : ''}</h1>`
      + (!rows.length ? empty
        : listMode ? `<div class="hfold">${listHTML()}</div>`
        : `<div class="hsplit">${calHTML(days, lefts)}<div class="hlist"><div class="hday">${dd(calSel + 'T00:00')} (${wk(calSel)}) · ${shown.length}장${shown.length ? `<span class="hsum">${tally(shown)}</span>` : ''}</div>${shown.length ? shown.map(line).join('') : '<p class="exnote">이날 시험지가 없어요.</p>'}</div></div>`);
    view.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; calUser = false; try { sessionStorage.setItem('sc.histTab', tab); } catch(e){} draw(); });
    if (listMode) wireTree(view, SKH);
    const ab = document.getElementById('hArc'); if (ab) ab.onclick = () => { arcView = true; draw(); };
    const fb = document.getElementById('hFold'); if (fb) fb.onclick = () => { listMode = !listMode; try { localStorage.setItem('sc.calFold', listMode ? '1' : ''); } catch(e){} draw(); };
    view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { calSel = b.dataset.day; calUser = true; draw(); });
    view.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const d = new Date(calY, calM + (+b.dataset.mv), 1); calY = d.getFullYear(); calM = d.getMonth(); calUser = true; draw(); });
    view.querySelectorAll('[data-start]').forEach(b => b.onclick = () => window.scExamGo(acadData.find(s => s.id === b.dataset.start)));
    wireRow(); wireMo();
    view.querySelectorAll('[data-vt]').forEach(b => b.addEventListener('click', () => { try { sessionStorage.setItem('sc.exam.view.' + b.dataset.vt, b.dataset.try); } catch(e){} }));
  };
  draw();
  examList().then(async data => {
    if (window.scExamExpire && await window.scExamExpire(data)) data = await examList(true);   // 시간 다 된 시험은 저절로 냄(시안 ㉓ ③)
    acadData = data || []; acad = acadRows(acadData);
    if (!acadData.length && tab === 'acad') tab = 'mine';
    if (decodeURIComponent(location.hash) === '#/내시험지') draw();
  }).catch(() => { acad = []; });
}

// 도구: 과목과 상관없는 것 — 개념 카드 · 타이머 · 메모장 · 플래시카드 · 실험 앱(과학 앱 L-115 것을 그대로)
function toolV(){
  document.body.classList.remove('done'); crumbSet('도구');
  // 칸마다 과학 앱의 그 화면으로 바로(원장 11/05 「타이머만 누르면 타이머로 딱 가야지」). 개념 수는 세어서
  const T = [['개념 카드', '#/목록/개념', `개념 ${Object.keys(C).length}장`], ['타이머', SCIENCE_APP + 'timer/', '최과학 과학 앱'], ['플래시카드', SCIENCE_APP + 'quiz/', '9,000장이 넘는 카드'], ['실험 앱', SCIENCE_APP, '중화 반응 · 단진동 등']];
  view.innerHTML = `<h1>공부 도구</h1><div class="g6">${T.map(([t, href, s]) => `<a class="ucard" href="${href}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><b>${t}</b><small>${s}</small></a>`).join('')}</div>
    <p class="exnote">문제 옆 「암기 메모」에 쓴 글은 왼쪽 메뉴 「암기 메모」에 모입니다.</p>`;
}

// 마이: 나에 관한 것만 — 내 공부 기록 · 내 필기장 · 다시 볼 것 · 설정 · 계정(원장 11/29 시안 3판 ④). 앱 설치는 홈 맨 아래 한 줄로
function myV(sub){
  if (sub === '필기장') return notebookV();
  document.body.classList.remove('done'); crumbSet('마이');
  const set = todaySet(), h = solveLog(), un = loadSet('sc.unsure'), bm = loadSet('sc.bm');
  let a = 0, c = 0; Object.keys(h).forEach(id => { if (byId[id]) h[id].forEach(x => { a++; if (x.ok) c++; }); });
  const solvedQ = Object.keys(h).filter(id => byId[id]).length, tests = loadTests().filter(t => t.status === '끝').length;
  const rows = UNITS.flatMap(s2 => subsOf(s2).map(u => { const qs = qsOfKeys([u.key]); let a2 = 0, c2 = 0; qs.forEach(q => (h[q.id] || []).forEach(x => { a2++; if (x.ok) c2++; })); return a2 ? `<tr><td>${esc(s2.name)}</td><td>${esc(u.name)}</td><td>${a2}번</td><td><b>${pct(c2, a2)}</b></td></tr>` : ''; })).join('');
  const fs = localStorage.getItem('sc.fs') || '보통', swipe = localStorage.getItem('sc.swipe') !== 'off';
  view.innerHTML = `<div class="myhead"><h1>마이</h1><span class="sub" id="myWho"></span></div>
    <h2 class="exh2">내 공부 기록</h2>
    <div class="cards3 mytiles"><div class="card"><div class="sub">푼 문항</div><div class="exscore">${solvedQ}</div></div><div class="card"><div class="sub">정답률</div><div class="exscore">${pct(c, a)}</div></div><div class="card"><div class="sub">채점한 테스트</div><div class="exscore">${tests}</div></div></div>
    ${rows ? `<table class="extab"><thead><tr><th>과목</th><th>소단원</th><th>푼 횟수</th><th>정답률</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
    <a class="myrow" href="#/내시험지">내 시험지<span>시험지마다 맞힘 · 틀림</span><b>›</b></a>
    <h2 class="exh2">암기 메모</h2>
    <a class="myrow" href="#/마이/필기장">암기 메모<span>${(migrateMemos(), Object.values(loadNotes()).filter(n => !n.del && noteText(n.html)).length)}개</span><b>›</b></a>
    <h2 class="exh2">다시 볼 것</h2>
    <a class="myrow" href="#/오답노트/틀림">틀림 ${wrongIds(h).length} · 헷갈림 ${un.size} · 북마크 ${bm.size}<span>오답 노트로</span><b>›</b></a>
    <h2 class="exh2">설정</h2>
    <div class="myset"><div><b>오늘의 문항</b><label class="opt" style="margin:6px 0"><input type="checkbox" id="myOn" ${set.on ? 'checked' : ''}> 홈에 보이기</label>
        <div class="sub">하루 문항 수</div><span class="exseg">${[5, 10, 20].map(n => `<a href="javascript:void 0" data-tn="${n}" class="${n === set.n ? 'on' : ''}">${n}</a>`).join('')}</span>
        <p class="exnote">다시 볼 날이 된 문항(틀림 · 찍어서 맞힘은 다음 날, 맞힌 문항은 「다시 볼 때」 쉬움 7일 · 보통 3일 · 어려움 1일 뒤)을 먼저, 나머지는 안 푼 문항으로 골라 줍니다.</p></div>
      <div><b>글자 크기</b><div><span class="exseg">${['작게', '보통', '크게'].map(x => `<a href="javascript:void 0" data-fs="${x}" class="${x === fs ? 'on' : ''}">${x}</a>`).join('')}</span></div></div>
      <div><b>손가락으로 문항 넘기기</b><label class="opt" style="margin:6px 0"><input type="checkbox" id="mySw" ${swipe ? 'checked' : ''}> 화면을 좌우로 밀어 이전 · 다음 문항</label></div></div>
    <h2 class="exh2">계정</h2>
    <div><button class="btn btn-s" id="myOut">로그아웃</button></div>`;
  const save = s2 => { try { localStorage.setItem('sc.todaySet', JSON.stringify(s2)); } catch(e){} myV(); };
  document.getElementById('myOn').onchange = e => save(Object.assign(set, {on: e.target.checked}));
  view.querySelectorAll('[data-tn]').forEach(x => x.onclick = () => save(Object.assign(set, {n: +x.dataset.tn})));
  view.querySelectorAll('[data-fs]').forEach(x => x.onclick = () => { try { localStorage.setItem('sc.fs', x.dataset.fs); } catch(e){} applyFs(); myV(); });
  document.getElementById('mySw').onchange = e => { try { localStorage.setItem('sc.swipe', e.target.checked ? 'on' : 'off'); } catch(_){} };
  document.getElementById('myOut').onclick = async () => { if (!confirm('로그아웃할까요? 푼 기록 · 메모는 계정에 남아요.')) return; if (window.scExamGuard && !window.scExamGuard('#/')) return; try { await sb.auth.signOut(); } catch(e){} location.reload(); };
  try { sb.auth.getUser().then(({data}) => { const u = data && data.user, w = document.getElementById('myWho'); if (u && w) w.textContent = `${(u.user_metadata || {}).full_name || ''} · ${u.email || ''}`; }); } catch(e){}
}
// 글자 크기(마이 › 설정): 본문 기준 크기만 바꾼다
function applyFs(){ const v = {'작게': '16px', '보통': '18px', '크게': '20px'}[localStorage.getItem('sc.fs') || '보통'] || '18px'; document.documentElement.style.setProperty('--fs', v); }
try { applyFs(); } catch(e){}
// 내 필기장(F16): 문제 옆 암기 메모(이 문항에 붙어 저장)를 단원별로 모아 본다. 누르면 그 문항이 메모와 함께 열림. 펜 필기는 필기 노트를 넣으면 여기에 함께
// 내 메모장(원장 11/29 목업 · D-808): 찾기 칸(메모 글 + 문제 글) · #태그 칩 · 줄 = 메모 첫 줄(제목) · 날짜 · 미리 보기 · 문제 첫 문장 · 출처 · 단원, 새것이 위
function memoText(id){   // 메모 HTML → 줄바꿈 살린 글
  let h = ''; try { h = localStorage.getItem('sc.memo.' + id) || ''; } catch(e){}
  const d = document.createElement('div'); d.innerHTML = h.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|h[1-6]|blockquote)>/gi, '\n');
  return (d.textContent || '').replace(/ /g, ' ').replace(/\n{2,}/g, '\n').trim();
}
function memoAt(){ try { return JSON.parse(localStorage.getItem('sc.memoAt') || '{}'); } catch(e){ return {}; } }
function stemFirst(q){ const d = document.createElement('div'); d.innerHTML = (q['문제'] || '').replace(/<div class="chead">.*?<\/div>/, ''); const t = (d.textContent || '').replace(/\s+/g, ' ').trim(); const m = t.match(/^.*?[.?](\s|$)/); return (m ? m[0] : t).trim().slice(0, 70); }
// 암기 메모(원장 12/06 시안 ④ · D-813): 단원 폴더는 학생이 만들지 않아도 저절로 — 메모가 연결된 문제의 단원(대단원 › 소단원)에 들어감
// (애플 메모 스마트 폴더 · 옵시디언 폴더 자리). 여러 단원에 걸친 메모는 각 단원에 다 보임 · 단원과 상관없는 것은 #태그 · 찾기는 전체에서
function notebookV(){
  document.body.classList.remove('done'); crumbSet('암기 메모');
  migrateMemos();
  const ns = loadNotes();
  const items = Object.keys(ns).filter(k => !ns[k].del && noteText(ns[k].html)).map(k => { const n = ns[k], t = noteText(n.html);
    const us = []; (n.qids || []).forEach(q => { const u = unitOf(q); if (byId[q] && !us.some(x => x.sub === u.sub && x.code === u.code)) us.push(u); });
    return {k, n, t, title: noteTitle(n), us, units: us.map(u => u.sub), at: n.t || '', tags: [...new Set((t.match(/#[가-힣A-Za-z0-9_]+/g) || []))]}; })
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const tags = [...new Set(items.flatMap(x => x.tags))].sort();
  let qtxt = sessionStorage.getItem('sc.nbq') || '', tag = sessionStorage.getItem('sc.nbt') || '';
  view.innerHTML = `<h1>암기 메모 <span class="h1s">내가 쓴 글</span></h1>
    <input type="search" id="nbQ" class="nbq" placeholder="찾기 — 메모 글 · 단원 · #태그" value="${esc(qtxt)}">
    ${tags.length ? `<div class="nbbar"><span class="sub">태그</span>${tags.map(t => `<button class="nbtag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    <div id="nbList"></div>
    <p class="exnote">메모 하나에 여러 문제를 이어서 쓸 수 있어요. 첫 줄이 이름이 되고, 글 안에 <b>#낱말</b>을 쓰면 태그가 돼요. 단원은 연결된 문제를 따라 저절로 묶여요.</p>`;
  const hl = (s, w) => { const e = esc(s); if (!w) return e; const i = s.toLowerCase().indexOf(w.toLowerCase()); return i < 0 ? e : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + w.length)) + '</mark>' + esc(s.slice(i + w.length)); };
  const ord = Object.values(UPATH).map(u => u.code + ':' + u.sub);
  let shut = {}; try { shut = JSON.parse(sessionStorage.getItem('sc.nbShut') || '{}'); } catch(e){}
  const draw = () => {
    const w = qtxt.trim(), wl = w.toLowerCase();
    const list = items.filter(x => (!tag || x.tags.includes(tag)) && (!wl || (x.t + ' ' + x.units.join(' ') + ' ' + (x.n.qids || []).map(q => byId[q] ? (byId[q]['문제'] || '').replace(/<[^>]+>/g, ' ') : '').join(' ')).toLowerCase().includes(wl)));
    view.querySelectorAll('.nbtag').forEach(b => b.classList.toggle('on', b.dataset.tag === tag));
    // 대단원 접기 → 소단원 번호 · 이름 → 메모 한 줄(제목 · 날짜) — 원장 12/06 「카드로 만들지 말고 한 줄」. 여러 단원에 걸친 메모는 각 단원에
    const rows = [];
    list.forEach(x => { const first = (x.n.qids || []).find(q => byId[q]);
      const line = `<div class="utr"><a class="t" href="${first ? '#/문항/' + first : 'javascript:void 0'}" data-nb="${x.k}">${hl(x.title, w)}</a><span class="d">${x.at ? new Date(x.at).toLocaleDateString('ko-KR', {month: 'numeric', day: 'numeric'}).replace(/\.\s?/g, '/').replace(/\/$/, '') : ''}</span><button class="hmo" type="button" data-mo="${x.k}" title="더 보기" aria-label="더 보기">⋮</button></div>`;
      const keys = [...new Set((x.n.qids || []).filter(q => byId[q]).map(q => keyOf(byId[q])))];
      (keys.length ? keys : ['']).forEach(k => rows.push({key: k, html: line})); });
    document.getElementById('nbList').innerHTML = !items.length ? '<p class="exnote">아직 메모가 없어요. 문제 화면 연필 단추로 쓰면 여기에 모여요.</p>'
      : !list.length ? '<p class="exnote">찾는 메모가 없어요.</p>' : unitTree(rows, w || tag ? 'sc.nbTreeQ' : 'sc.nbTree', null, '개', true);   // 소단원도 접기(시안 ㉗)
    if (w || tag) document.querySelectorAll('#nbList details.ut:not([data-empty]), #nbList details.us').forEach(d => d.open = true);   // 찾을 때는 다 펼침
    wireTree(document.getElementById('nbList'), w || tag ? 'sc.nbTreeQ' : 'sc.nbTree');
    view.querySelectorAll('[data-nb]').forEach(a => a.addEventListener('click', () => { pendingMemo = '메모'; }));
    // ✕ 대신 ⋮ → 🗑 삭제 → 「되돌리기」(원장 12/08 시안 ㉔ 「같이 바꿔」 · 펜 · 손가락이 스쳐 지워지지 않게)
    view.querySelectorAll('#nbList [data-mo]').forEach(b => b.onclick = () => moreMenu(b, [{label: '삭제', icon: TRASH, danger: true, run: () => {
      const k = b.dataset.mo, n = loadNotes()[k]; if (!n) return;
      saveNote(k, Object.assign({}, n, {del: true, t: new Date().toISOString()})); const i = items.findIndex(x => x.k === k), it = items[i]; if (i >= 0) items.splice(i, 1); draw();
      snack('메모를 지웠어요', () => { saveNote(k, Object.assign({}, n, {del: false, t: new Date().toISOString()})); if (it) items.splice(Math.max(0, i), 0, it); draw(); }); }}]));
  };
  document.getElementById('nbQ').oninput = e => { qtxt = e.target.value; sessionStorage.setItem('sc.nbq', qtxt); draw(); };
  view.querySelectorAll('.nbtag').forEach(b => b.onclick = () => { tag = tag === b.dataset.tag ? '' : b.dataset.tag; sessionStorage.setItem('sc.nbt', tag); draw(); });
  draw();
}
let pendingMemo = false;

// 키보드(아이패드 · 갤럭시 키보드 · PC): ← → 이전 · 다음 문항, 1~5 선지 고르기, Enter 정답 확인 → 한 번 더 Enter 다음 문항 (원장 11/10 U1 · U3)
function navLink(next){ const a = [...view.querySelectorAll('.bar1 .nav a.ic')].find(x => x.textContent.trim() === (next ? '›' : '‹')); return a && a.getAttribute('href') ? a : null; }
document.addEventListener('keydown', ev => {
  if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const t = ev.target || {}; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || t.isContentEditable || document.getElementById('exM')) return;
  if (ev.key === 'Enter' && /^(BUTTON|A)$/.test(t.tagName || '')) return;   // 단추에 커서가 있으면 그 단추가 눌림
  if (document.getElementById('exTN')){   // 시험 푸는 중: ← → 는 exam.js, 1~5 · Enter 는 여기서
    if (/^[1-5]$/.test(ev.key)){ const c = document.querySelector(`#exP .ch[data-k="${ev.key}"]`); if (c){ c.click(); ev.preventDefault(); } }
    else if (ev.key === 'Enter'){ const c = document.getElementById('exChkB'); if (c && !c.disabled){ c.click(); ev.preventDefault(); return; } const n = document.getElementById('exNext'); if (n){ n.click(); ev.preventDefault(); } }
    return;
  }
  const done = document.body.classList.contains('done');
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight'){ const a = navLink(ev.key === 'ArrowRight'); if (a){ goQ(a.getAttribute('href')); ev.preventDefault(); } return; }
  if (/^[1-5]$/.test(ev.key) && !done){ const c = view.querySelector(`.choices .ch[data-k="${ev.key}"]`); if (c){ c.click(); ev.preventDefault(); } return; }
  if (ev.key === 'Enter'){ const go = document.getElementById('go'); if (go && !go.disabled){ go.click(); ev.preventDefault(); return; }
    if (done){ const a = navLink(true); if (a){ goQ(a.getAttribute('href')); ev.preventDefault(); } } }
});
// 화면을 좌우로 밀면 이전 · 다음 문항(키보드 없는 태블릿 · U4). 메모 · 패널 · 표 · 그림 위에서는 움직이지 않는다
let swX = 0, swY = 0, swT = 0, swOk = false;
document.addEventListener('touchstart', e => { const p = e.touches[0]; swOk = localStorage.getItem('sc.swipe') !== 'off' && e.touches.length === 1 && p.clientX > 24 && p.clientX < innerWidth - 24 && !e.target.closest('.panel, .etab, [contenteditable="true"], textarea, input, table, .pal');
  swX = p.clientX; swY = p.clientY; swT = Date.now(); }, {passive: true});
document.addEventListener('touchend', e => { if (!swOk) return; const p = e.changedTouches[0], dx = p.clientX - swX, dy = p.clientY - swY;
  if (Date.now() - swT < 800 && Math.abs(dx) > 60 && Math.abs(dy) < Math.max(60, Math.abs(dx) * 0.5) && !String(getSelection())) document.dispatchEvent(new KeyboardEvent('keydown', {key: dx < 0 ? 'ArrowRight' : 'ArrowLeft', bubbles: true})); }, {passive: true});
// 문항 넘기기는 방문 기록을 쌓지 않고 바꿔 끼운다 — 「뒤로」 한 번이면 목록으로(2026-11-20, 학원앱_UI원칙 10장)
// 화면 가장자리(24px)에서 시작한 밀기는 사파리 「뒤로」 몫이라 앱이 받지 않는다. 그림 위에서 밀어도 넘어간다.
function goQ(href){ if (decodeURIComponent(location.hash).startsWith('#/문항/') && href.startsWith('#/문항/')) location.replace(href); else location.hash = href; }
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#/문항/"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey) return;
  if (decodeURIComponent(location.hash).startsWith('#/문항/')){ e.preventDefault(); location.replace(a.getAttribute('href')); }
});
// 문항 = 한 장: 그림과 글을 함께 그리고 이웃 문항 · 해설 그림을 미리 받는다(9장) — 하는 일은 boot.js scImg.turn 하나(시험지 · 답안지 다시 보기와 같음)
function showProblem(id){
  const q = byId[id], h = location.hash, I = window.scImg;
  if (!q || !I) return problem(id);
  nearQ = [];
  I.turn({ now: picHTML(q), box: () => view, alive: () => location.hash === h, near: () => location.hash !== h ? [] : nearQ.map(picHTML).concat(solPicHTML(q)), draw: () => {
    try { problem(id); } catch (err) { view.innerHTML = `<h1>화면을 그리지 못했습니다</h1><pre style="white-space:pre-wrap;font-size:13px">${esc(String(err && (err.stack || err.message) || err))}</pre>`; }
  } });
}
let firstRoute = true;
let lastHash = location.hash, lastKind = '', lastExam = false;
// 찾기 칸에 치는 글을 주소에 담아 둠 — 문제를 보고 ← 로 돌아오면 찾던 목록 그대로
window.scFindHash = u => { history.replaceState(null, '', u); lastHash = location.hash; };
function route(){
  // 앱을 처음 열면 마지막에 풀던 문항부터(U8) — 홈 주소로 열었을 때만. 시험은 시험 목록의 [이어 풀기]
  if (firstRoute){ firstRoute = false; const h0 = decodeURIComponent(location.hash.slice(1) || '/'); let last = null; try { last = localStorage.getItem('sc.last'); } catch(e){}
    if ((h0 === '/' || h0 === '') && last && byId[last]){ location.replace('#/문항/' + last); return; } }
  // 시험을 보는 중에 다른 곳으로 가면: 멈출 수 있는 시험은 저절로 멈춰 두고, 멈출 수 없는 시험은 한 번 묻는다(검토 L2)
  if (window.scExamGuard && !window.scExamGuard(location.hash)){ history.replaceState(null, '', lastHash); return; }
  { const ex = isExamH(location.hash); if (ex && !lastExam && lastHash !== location.hash) try { sessionStorage.setItem('sc.from', lastHash || '#/'); } catch(e){}
    if (!ex && !isExamH(lastHash)) try { sessionStorage.removeItem('sc.from'); } catch(e){}   // 시험 밖을 돌아다니면 지움 → 새 시험은 새로 적음
    lastExam = ex; }
  lastHash = location.hash;
  const h = decodeURIComponent(location.hash.slice(1) || '/');
  const p = h.split('/'), kind = p[1], arg = p[2];
  // 채점 뒤 ← (원장 12/08 시안 ㉕ ③): 답안지 · 내 시험지에서 뒤로 가 방금 채점한 묶음의 문항으로 가면 그 문항 대신 내 시험지
  if (kind === '문항' && !sess() && (lastKind === '테스트' || lastKind === '내시험지')){ let dn = null; try { dn = JSON.parse(sessionStorage.getItem('sc.doneSess') || 'null'); } catch(e){}
    if (dn && dn.includes(arg)){ location.replace('#/내시험지'); return; } }
  if (kind !== '문항' && kind !== '찾기') try { sessionStorage.removeItem('sc.findL'); } catch(e){}   // 찾기 밖으로 나가면 찾은 차례는 끝
  document.body.classList.toggle('athome', !kind);
  // 목록 화면은 가운데 좁은 기둥(600px · 한 줄 40자 안 — WCAG 1.4.8 · 원장 12/06 「가로로 너무 길어」)
  view.classList.toggle('wide', kind === '과목' && (!p[3] || p[3] === '단원'));
  { const pf = kind === '기출' && arg === '풀기'; view.classList.toggle('full', pf); document.body.classList.toggle('pfull', pf); }   // 기출 시험지 풀기는 PC 넓은 화면을 다 씀(원장 12/08)
  view.classList.toggle('nar', kind === '오답노트' || kind === '내시험지' || (kind === '마이' && arg === '필기장') || (kind === '과목' && (p[3] === '평가' || p[3] === '개념')) || kind === '목록' || (kind === '시험' && !arg));
  // 화면이 바뀌면 패널은 닫는다. 단 문항 → 문항으로 넘길 때 열어 둔 메모 · 답안지 · 커뮤니티 · AI 창은 그대로 둔다(원장 11/29 F6)
  // 받은 시험 복습(#/시험/…/답안지/번호)에서 문항을 넘길 때도 창 유지(원장 11/29 · D-810)
  const rv = /^\/시험\/[^/]+\/답안지\/\d+$/.test(h), kindK = rv ? '복습' : kind;
  const keepTab = (kindK === '문항' || kindK === '복습') && lastKind === kindK && document.body.classList.contains('panel-open') && ['메모', '필기', '답안지', '커뮤니티', 'AI'].includes(panelTab) ? panelTab : '';
  if (keepTab) pendingTab = keepTab;
  else if (document.body.classList.contains('panel-tuck') && (kindK === '문항' || kindK === '복습') && lastKind === kindK && panelTab !== '개념') pendingTab = '';   // 넣어 둔 판의 이름표는 문항을 넘겨도 그대로
  else { pendingTab = ''; closePanel(); }
  lastKind = kindK;
  { const S9 = sess(); if (S9 && ((S9.review && kind !== '문항' && kind !== '풀기') || (S9.one && !(kind === '문항' && S9.ids.includes(arg))))) saveSess(null); }   // 답안지에서 문항 보러 간 묶음 · 오답 노트 한 문제는 그 문항 밖으로 나가면 끝   // 답안지에서 문항 보러 간 묶음은 문항 밖으로 나가면 끝
  window.scExamStop(); clearInterval(sesClock); wake(false);
  // 화면을 그리다 오류가 나면 빈 화면 대신 오류 글을 보인다(원장 11/04 갤럭시에서 빈 화면 — 원인 찾기용)
  try {
    sideNav();
    if (kind === '시험'){ document.body.classList.remove('done'); { const F = window.scFrom('#/내시험지'); crumbSet(F.t, F.h); } window.scExam(arg, p[3], p[4]); }
    else if (kind === '문항') showProblem(arg);
    else if (kind === '개념') concept(arg);
    else if (kind === '목록') home(arg);
    else if (kind === '과목'){ subjectV(arg, p[3], p[4]); if (arg && !SUBJ[arg]) notice('없는 과목이라 수능 통합과학을 보여 드립니다.'); }
    else if (kind === '풀기') sessEnd(p[3]);
    else if (kind === '시험지') runSess(arg === undefined || arg === '' ? null : +arg);
    else if (kind === '오답노트') noteV(arg);
    else if (kind === '내시험지') histV();
    else if (kind === '물화생') location.replace('#/과목/PH2');   // ⑭ 3 × 3 주소로 들어오면 물리로(⑮ 되돌림)
    else if (kind === '찾기' && window.scFindV){ crumbSet('문제 찾기', '#/찾기/'); window.scFindV(h.slice('/찾기/'.length)); }
    else if (kind === '도구') toolV();
    else if (kind === '마이') myV(arg);
    else if (kind === '테스트') testV(arg);
    else if (kind === '기출' && window.scPast) window.scPast(p);
    else homeV();
  } catch (err) {
    view.innerHTML = `<h1>화면을 그리지 못했습니다</h1><p class="sub">이 화면을 찍어 원장님께 보내 주세요.</p><pre style="white-space:pre-wrap;font-size:13px;background:var(--soft);padding:12px;border-radius:8px">${esc(h)}\n${esc(err && (err.stack || err.message) || err)}\n${esc(navigator.userAgent)}</pre>`;
  }
  window.scrollTo(0, 0); panelUp();
  // 새 시험 숫자 = 과목 이름 옆(물리 칸은 같은 갈래 과목 시험을 모두 셈)
  examCount().then(l => document.querySelectorAll('.side [data-sb]').forEach(b => { const c = b.dataset.sb, g = (SUBJ[c] || {}).group;
    const n = l.filter(s => (s.subjects || []).some(x => x === c || (c !== 'IS1' && g && (SUBJ[x] || {}).group === g && x !== 'IS1'))).length; b.textContent = n || ''; }));
}
// 복습 화면이 다 그려진 뒤 열어 둘 창(메모 · 답안지 · 커뮤니티 · AI)을 다시 연다
function reopenPending(id, sheet){ if (!pendingTab) return; const t = pendingTab; pendingTab = ''; ({'메모': () => openMemo(id), '답안지': () => sheet ? sheet() : openSheet(), '커뮤니티': () => openComm(id), 'AI': () => openAI(id)})[t]?.(); }
// 시험 푸는 화면에서 문항을 넘길 때(주소는 그대로): 열어 둔 창을 새 문항으로 다시 그린다
function refreshPanel(id, sheet){ if (!document.body.classList.contains('panel-open')) return;
  ({'메모': () => openMemo(id), '필기': () => openInk(id), '답안지': () => sheet ? sheet() : openSheet(), '커뮤니티': () => openComm(id), 'AI': () => openAI(id)})[panelTab]?.(); }
window.scEdge = { tab: edgeTab, bar: edgeBar, back: sheetBack, end: sheetEnd, set: sheetH };
window.scUI = { panelUp, reopenPending, refreshPanel, penRow, closePanel, ICON, longPress, lpEat, loadSet, saveSet, openMemo, openComm, openAI, solHTML, wireJump, relHTML,
  toolsHTML, qheadHTML, frameHTML, resultHTML, statInner, fillStats, tailHTML, wireItem, loadAttempts, esc, UNAME,
  panelOpen: (tab, html) => { panel.innerHTML = panelHead(tab) + html; wirePanel(); } };
// 아이패드 듀얼 모드(Split View)에서 창 폭을 바꾸면 홈 화면 앱이 옛 폭을 기억한 채 확대돼 오른쪽이 잘린다(원장 11/30 · 기주쌤 사진).
// 창 크기가 바뀌면 화면 배율을 1로 되돌려 새 폭에 맞춰 다시 그리게 한다
(() => { let t = null, w0 = 0;
  const fit = () => { clearTimeout(t); t = setTimeout(() => {
    const w = Math.round(window.outerWidth || innerWidth); if (Math.abs(w - w0) < 2) return; w0 = w;   // 창 폭이 바뀐 때만 — 손가락으로 확대한 것은 그대로 둔다
    const m = document.querySelector('meta[name=viewport]'); if (!m) return; const c0 = m.getAttribute('content');
    m.setAttribute('content', c0 + ', maximum-scale=1'); setTimeout(() => m.setAttribute('content', c0), 300);
    if (window.scImg) window.scImg.size(view);
  }, 200); };
  w0 = Math.round(window.outerWidth || innerWidth);
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
})();
window.addEventListener('hashchange', route);
route();
// 모든 문항 그림을 미리 받던 줄은 뺌(그림 90장 때 것 — 2026-12-24 8,800장) — 이웃 문항 그림만 미리 받는다(scImg.turn)
