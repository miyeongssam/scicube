// 기출 모의고사(원장 11/29 · D-805 · D-809): 과목과 상관없는 한 페이지 — 칩 다섯 줄(과목 · 학년 · 시행연도 · 시행 월 · 시험)을 누르면 바로 걸러짐,
// 한 줄 = 회차 + [풀기] · 문제지 · 해설. 풀기 = 시험지 PDF(pdf.js로 쪽 그림) + 오른쪽 OMR(답안지 4판 빨간 펜) → 채점 → 문제풀이 이력
(function () {
  const BUCKET = 'past-exams';
  const SUBJ_CHIPS = ['통합과학', '물리Ⅰ', '물리Ⅱ', '화학Ⅰ', '화학Ⅱ', '생명Ⅰ', '생명Ⅱ', '지구Ⅰ', '지구Ⅱ'];
  const EXAM_NAME = { 학평: '학력평가', 모평: '모의평가', 수능: '수능', 예비시행: '예비시행' };
  let rowsCache = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const view = () => document.getElementById('view');
  const st = () => { try { return Object.assign({ s: '전체', g: '전체', y: '전체', m: '전체', e: '전체' }, JSON.parse(sessionStorage.getItem('sc.past') || '{}')); } catch (e) { return { s: '전체', g: '전체', y: '전체', m: '전체', e: '전체' }; } };
  const save = s => { try { sessionStorage.setItem('sc.past', JSON.stringify(s)); } catch (e) {} };
  const picksKey = id => 'sc.pastPick.' + id;
  const loadPicks = id => { try { return JSON.parse(localStorage.getItem(picksKey(id)) || '{}'); } catch (e) { return {}; } };
  const savePicks = (id, p) => { try { localStorage.setItem(picksKey(id), JSON.stringify(p)); } catch (e) {} };
  // 물리 · 화학 · 생명 시험지는 그 과목 이용권이 있어야 열림(원장 12/21 · 서버 009) — 통합 · 지구는 모두
  const GRP = { phy: ['PH2', 'ME2', 'EQ3'], che: ['CH2', 'MT2', 'CR3'], bio: ['BI2', 'CM2', 'BG3'] };
  const locked = r => { const m = /-(phy|che|bio)\d/.exec(r.q_file || ''), my = window.scMySubj; return !!(m && Array.isArray(my) && !GRP[m[1]].some(c => my.includes(c))); };
  const pastTests = id => (window.loadTests ? loadTests() : []).filter(t => t.past === id && t.status === '끝');

  async function rows() {
    if (rowsCache) return rowsCache;
    const { data, error } = await sb.from('past_exams').select('id,year,month,grade,exam,subject,chip,title,q_file,a_file,n,answers,points,note').order('year', { ascending: false }).order('month', { ascending: false });
    if (error) throw error;
    rowsCache = data || []; return rowsCache;
  }
  async function signed(path) {
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
    if (error || !data) throw error || new Error('파일 주소를 만들지 못했어요');
    return data.signedUrl;
  }
  window.scPastOpen = async (path) => {   // 문제지 · 해설: 새 창(창을 먼저 열어 두어야 막히지 않음)
    const w = window.open('', '_blank');
    try { const u = await signed(path); if (w) w.location = u; else location.href = u; }
    catch (e) { if (w) w.close(); alert('아직 파일이 올라가지 않았어요.'); }
  };
  window.scPastDownload = async (path, name) => {   // 내려받기 — 서버가 「저장」으로 내주는 주소(download)
    try { const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(path, 60 * 10, { download: name });
      if (error || !data) throw error; const a = document.createElement('a'); a.href = data.signedUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    catch (e) { alert('아직 파일이 올라가지 않았어요.'); }
  };
  const score = (r, ans) => {
    const hasPts = r.points && r.points.some(p => p > 0);
    let ok = 0, pts = 0;
    for (let i = 0; i < r.n; i++) { const a = ans[i + 1]; if (a && a.ok) { ok++; pts += +(r.points[i] || 0); } }
    return { ok, pts, hasPts, txt: hasPts ? `${pts % 1 ? pts.toFixed(1) : pts}점` : `${ok} / ${r.n}` };
  };

  // ───── 목록 ─────
  // host = 과목 화면 탭 안의 칸(원장 12/06 ⑤ — 수능 통합과학 「기출 모의고사」 탭에서 화면이 통째로 바뀌지 않게). 그때는 제목 · 과목 칩 줄 없이 그 과목만
  async function listV(chipArg, host) {
    const V = host || view(); if (!host && window.crumbSet) crumbSet('기출 모의고사');
    const H1 = host ? '' : '<h1>기출 모의고사</h1>';
    document.body.classList.remove('done');
    V.innerHTML = H1 + '<p class="exnote">불러오는 중…</p>';
    let all;
    try { all = await rows(); } catch (e) { V.innerHTML = H1 + '<p class="exnote">목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; return; }
    if (host && !host.isConnected) return;
    const s = st();
    if (chipArg && SUBJ_CHIPS.includes(chipArg) && (host ? s.s !== chipArg : true)) { s.s = chipArg; s.m = '전체'; save(s); if (!host) history.replaceState(null, '', '#/기출'); }
    const has = new Set(all.map(r => r.chip));
    const draw = () => {
      const base = all.filter(r => (s.s === '전체' || r.chip === s.s) && (s.g === '전체' || r.grade === s.g));
      const months = [...new Set(base.map(r => r.month))].sort((a, b) => a - b);
      if (s.m !== '전체' && !months.includes(+s.m)) s.m = '전체';
      const years = [...new Set(all.map(r => r.year))].sort((a, b) => b - a);
      const list = base.filter(r => (s.y === '전체' || r.year === +s.y) && (s.m === '전체' || r.month === +s.m) && (s.e === '전체' || r.exam === s.e));
      const chips = (key, vals, fmt, muted) => vals.map(v => `<button class="pchip ${String(s[key]) === String(v) ? 'on' : ''} ${muted && muted(v) ? 'muted' : ''}" data-k="${key}" data-v="${esc(v)}">${esc(fmt ? fmt(v) : v)}</button>`).join('');
      // 시행연도로 접기(원장 12/08 시안 ㉗ — 오답 노트와 같은 접기) · 처음엔 맨 위(새) 연도만 열림 · 열고 닫은 것은 기억 · 거르는 칩은 그대로
      const prow = r => {
          const t = pastTests(r.id).slice(-1)[0], sc = t ? score(r, t.ans || {}) : null;
          return `<div class="prw"><div class="pt"><b>${esc(r.title)}</b>${sc ? `<div class="sub">내 점수 <b class="penscore" style="font-size:16px">${sc.txt}</b> · ${new Date(t.end).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</div>` : ''}</div>
            ${locked(r) ? '<span class="btn btn-s muted" title="이 과목 수강생만 열 수 있어요">수강생 전용</span>' : `<a class="btn btn-p" href="#/기출/풀기/${r.id}">풀기</a>
            <button class="btn btn-s" data-open="${esc(r.q_file || '')}">문제지</button>
            ${r.a_file ? `<button class="btn btn-s" data-open="${esc(r.a_file)}">해설</button>` : '<span class="btn btn-s muted" title="해설지가 없어요">해설 없음</span>'}`}</div>`; };
      let po = null; try { po = JSON.parse(sessionStorage.getItem('sc.pastTree')); } catch (e) {}
      const groups = [...new Set(list.map(r => r.year))].map((y, i) => { const l = list.filter(r => r.year === y), k = 'y' + y;
        return `<details class="ut" data-tk="${k}" ${(po && k in po ? po[k] : i === 0) ? 'open' : ''}><summary><span class="utar" aria-hidden="true">›</span><b>${y}년</b><span class="utn">${l.length}회</span></summary><div class="utl">${l.map(prow).join('')}</div></details>`; }).join('');
      V.innerHTML = `${H1}
        <div class="pfilter">
          ${host ? '' : `<div class="prow"><span class="plab">과목</span><div class="pchips">${chips('s', ['전체'].concat(SUBJ_CHIPS), null, v => v !== '전체' && !has.has(v))}</div></div>`}
          <div class="prow"><span class="plab">학년</span><div class="pchips">${chips('g', ['전체', '고1', '고2', '고3'])}</div></div>
          <div class="prow"><span class="plab">시행연도</span><div class="pchips">${chips('y', ['전체'].concat(years))}</div></div>
          <div class="prow"><span class="plab">시행 월</span><div class="pchips">${chips('m', ['전체'].concat(months), v => v === '전체' ? v : v + '월')}</div></div>
          <div class="prow"><span class="plab">시험</span><div class="pchips">${chips('e', ['전체', '학평', '모평', '수능'], v => v === '전체' ? v : EXAM_NAME[v])}</div></div>
        </div>
        <div class="phead"><b>${list.length}회차</b><span class="sub">새것이 위</span></div>
        <div class="plist">${list.length ? groups
          : `<p class="exnote">${s.s !== '전체' && !has.has(s.s) ? '이 과목은 아직 올리지 않았어요. 정리가 끝나는 대로 올라와요.' : '이 조건에 맞는 회차가 없어요.'}</p>`}</div>
        <p class="exnote">정답률은 우리 학생 풀이가 쌓이면 생겨요.</p>`;
      V.querySelectorAll('.pchip').forEach(b => b.onclick = () => { s[b.dataset.k] = b.dataset.v; save(s); draw(); });
      if (window.wireTree) wireTree(V, 'sc.pastTree');
      V.querySelectorAll('[data-open]').forEach(b => b.onclick = () => b.dataset.open && window.scPastOpen(b.dataset.open));
    };
    draw();
  }

  // ───── 풀기: 시험지 PDF + OMR ─────
  let pdfjsP = null;
  function pdfjs() {
    if (!pdfjsP) pdfjsP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = rej; document.head.appendChild(s);
    });
    return pdfjsP;
  }
  // 한글 시험지는 글꼴 지도(cMap) · 기본 글꼴을 함께 줘야 글자가 바르게 그려진다(원장 11/29 「이거 어떻게 읽어」) · 확대해도 또렷하게 화면의 3배로 그림
  const PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/';
  async function renderPdf(url, box) {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ url, cMapUrl: PDFJS_BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS_BASE + 'standard_fonts/' }).promise;
    box.innerHTML = '';
    const W = box.clientWidth || 700, dpr = window.devicePixelRatio || 1, q = Math.min(3, Math.max(2, dpr * 1.5));
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), vp0 = pg.getViewport({ scale: 1 }), sc = W / vp0.width, vp = pg.getViewport({ scale: sc * q });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.className = 'ppage';
      box.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
  }
  async function solveV(id) {
    const V = view(); if (window.crumbSet) crumbSet('기출 모의고사');
    document.body.classList.add('done');
    let r;
    try { r = (await rows()).find(x => x.id === id); } catch (e) {}
    if (!r) { V.innerHTML = '<h1>기출 모의고사</h1><p class="exnote">그 회차를 찾지 못했어요.</p>'; return; }
    const last = pastTests(id).slice(-1)[0];
    let graded = !!(last && sessionStorage.getItem('sc.pastShow') === last.id);
    let picks = graded ? Object.fromEntries(Object.entries(last.ans || {}).map(([k, v]) => [k, v.sel])) : loadPicks(id);
    const zoom = () => +(localStorage.getItem('sc.pastZoom') || 100);
    // 원장 11/29: 내려받기는 위에 크게 · 휴대폰은 답안지가 시험지 아래라 「답안 입력 ↓」로 바로 · 「문제지 새 창」은 뺌
    V.innerHTML = `<div class="excrumb big"><a href="#/기출">기출 모의고사</a> › <b>${esc(r.title)}</b></div>
      <div class="ptools"><button class="btn btn-p" id="pDl">⬇ 시험지 내려받기</button><button class="btn btn-s pjump" id="pJump">답안 입력 ↓</button>
        <span class="pzoom"><button class="btn btn-s" data-z="-">－</button><span id="pZv">${zoom()}%</span><button class="btn btn-s" data-z="+">＋</button></span></div>
      <div class="psolve edge" id="pSolve"><div class="ppdf" id="pPdf" style="--pz:${zoom()}%"><p class="exnote">시험지를 불러오는 중…</p></div>
        <aside class="pomr" id="pOmr"></aside><button class="pedge" id="pEdge" type="button" aria-label="답안지 꺼내기"><b>◂</b><span>답안지</span><small id="pEdgeN"></small></button></div>`;
        // 원장 12/08 (갤럭시 엣지 패널처럼): ① 답안지는 오른쪽 끝 손잡이를 끌거나 눌러 꺼냄 · 화면 아무 데나 한 번 누르면 닫힘 · 답안지를 오른쪽으로 밀어 넣어도 닫힘
    //   — 꺼내도 시험지는 비켜나지 않고 그 위에 뜸(시험지는 늘 화면 폭을 다 씀) · 좁은 화면(900px 이하)은 지금처럼 시험지 아래
    // ② 마우스로 시험지를 끌어 옆 · 아래로 밀어 봄 ③ 크기 단추 줄은 내려도 위에 남음(CSS sticky)
    { const SV = document.getElementById('pSolve'), O = document.getElementById('pOmr'), E = document.getElementById('pEdge'), wide = () => !matchMedia('(max-width:900px)').matches;
      const setOpen = on => { SV.classList.toggle('open', on); O.style.transform = ''; O.style.transition = ''; };
      // 손잡이: 누르면 꺼냄 · 왼쪽으로 끌면 손가락을 따라 나오다가 1/4 넘게 끌었으면 꺼냄
      E.onpointerdown = ev => { if (!wide()) return; ev.preventDefault(); const x0 = ev.clientX, W = O.offsetWidth + 16; let dx = 0; O.style.transition = 'none';
        const mv = e => { dx = Math.max(0, x0 - e.clientX); O.style.transform = `translateX(${Math.max(0, W - dx)}px)`; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); setOpen(dx < 6 || dx > W / 4); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); };
      // 닫기: 답안지 · 손잡이 밖을 한 번 누름
      const outside = ev => { if (!SV.isConnected){ document.removeEventListener('pointerdown', outside, true); return; }
        if (SV.classList.contains('open') && !O.contains(ev.target) && !E.contains(ev.target)) setOpen(false); };
      document.addEventListener('pointerdown', outside, true);
      // 닫기: 답안지를 오른쪽으로 밀기(손가락을 따라 들어감 · 1/4 넘게 밀면 닫힘)
      O.addEventListener('pointerdown', ev => { if (!wide() || !SV.classList.contains('open')) return; const x0 = ev.clientX, y0 = ev.clientY, W = O.offsetWidth; let dx = 0, on = false;
        const mv = e => { dx = e.clientX - x0; if (!on && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.5) { on = true; O.style.transition = 'none'; }
          if (on) O.style.transform = `translateX(${Math.max(0, dx)}px)`; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (on) setOpen(dx < W / 4); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }); }
    {      const P = document.getElementById('pPdf');
      P.onpointerover = ev => { if (ev.pointerType === 'mouse') P.style.cursor = P.scrollWidth > P.clientWidth + 2 ? 'grab' : ''; };   // 확대해서 넘치면 손 모양 — 끌어 옮길 수 있다고 알려 줌
      P.onpointerdown = ev => { if (ev.pointerType !== 'mouse' || ev.button !== 0 || P.scrollWidth <= P.clientWidth + 2) return;
        ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY, l0 = P.scrollLeft, t0 = window.scrollY; P.classList.add('drag');
        const mv = e => { P.scrollLeft = l0 - (e.clientX - x0); window.scrollTo(window.scrollX, t0 - (e.clientY - y0)); };
        const up = () => { P.classList.remove('drag'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); }; }
    const omr = () => {
      const box = document.getElementById('pOmr'); if (!box) return;
      const ans = graded ? last.ans || {} : {}, sc = graded ? score(r, ans) : null;
      const nPick = Object.values(picks).filter(Boolean).length, en = document.getElementById('pEdgeN'); if (en) en.textContent = graded ? '' : `${nPick} / ${r.n}`;
      box.innerHTML = `<div class="sheetgo st"><span class="sub">${graded ? '' : `고름 ${nPick} / ${r.n}`}</span>${graded ? `<span class="penscore">${sc.txt}</span>` : '<span style="flex:1"></span>'}
          ${graded ? '<button class="btn btn-s" id="pNew">새로 풀기</button>' : '<button class="btn btn-p" id="pGrade">채점하기</button>'}</div>
        <div class="sheet pen4">${Array.from({ length: r.n }, (_, i) => { const no = i + 1, a = ans[no];
          return `<div class="srow" data-no="${no}">${window.penRow(no, picks[no] || 0, r.answers[i], graded, !!(a && a.ok))}</div>`; }).join('')}</div>
        <div class="pbtns">${!r.a_file ? '<span class="sub">이 회차는 해설지가 없어요</span>' : graded ? '<button class="btn btn-p" id="pA">해설지 보기</button>' : '<span class="sub">채점하면 해설지가 열려요</span>'}<button class="btn btn-s pjump" id="pUp">시험지로 ↑</button></div>`;
      if (!graded) box.querySelectorAll('.srow').forEach(row => row.querySelectorAll('.dot').forEach((d, k) => d.onclick = () => {
        const no = +row.dataset.no; picks[no] = picks[no] === k + 1 ? 0 : k + 1; savePicks(id, picks); omr(); }));
      const g = document.getElementById('pGrade');
      if (g) g.onclick = () => {
        const un = Array.from({ length: r.n }, (_, i) => i + 1).filter(no => !picks[no]);
        if (un.length && !confirm(un.length === r.n ? '아직 고른 답이 없어요. 그래도 채점할까요?' : `${un.join(' · ')}번을 안 골랐어요. 채점할까요?`)) return;
        const a = {}; for (let i = 0; i < r.n; i++) { const no = i + 1; if (!r.answers[i]) a[no] = { sel: picks[no] || 0, ok: true }; else if (picks[no]) a[no] = { sel: picks[no], ok: picks[no] === r.answers[i] }; }   // 정답 0 = 모두 정답 처리된 문항(교육청 정정)
        const tid = 'P' + Date.now().toString(36), s2 = score(r, a);
        window.putTest({ id: tid, title: r.title, ids: [], kind: '기출 모의고사', past: id, n: r.n, status: '끝', ans: a, score: s2.txt, end: new Date().toISOString() });
        savePicks(id, {}); sessionStorage.setItem('sc.pastShow', tid);
        solveV(id);
      };
      const nb = document.getElementById('pNew'); if (nb) nb.onclick = () => { sessionStorage.removeItem('sc.pastShow'); graded = false; picks = {}; omr(); };
      const pa = document.getElementById('pA'); if (pa) pa.onclick = () => window.scPastOpen(r.a_file);
      document.getElementById('pUp').onclick = () => document.getElementById('pPdf').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    omr();
    document.getElementById('pJump').onclick = () => document.getElementById('pOmr').scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('pDl').onclick = () => window.scPastDownload(r.q_file, r.title + ' - 문제지.pdf');
    V.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {   // 시험지 크게 · 작게(100~250%, 25%씩) — 넘치면 시험지 칸 안에서 옆으로 밀어 봄
      const z = Math.min(250, Math.max(100, zoom() + (b.dataset.z === '+' ? 25 : -25)));
      localStorage.setItem('sc.pastZoom', z); document.getElementById('pPdf').style.setProperty('--pz', z + '%'); document.getElementById('pZv').textContent = z + '%'; });
    try { await renderPdf(await signed(r.q_file), document.getElementById('pPdf')); }
    catch (e) { const b = document.getElementById('pPdf'); if (b) b.innerHTML = '<p class="exnote">시험지 파일이 아직 올라가지 않았어요. 올라가면 여기에 보여요.</p>'; }
  }

  window.scPast = (p) => { if (p[2] === '풀기' && p[3]) return solveV(p[3]); return listV(p[2]); };
  window.scPastReset = () => { rowsCache = null; };
  window.scPastList = (host, chip) => listV(chip, host);
})();
