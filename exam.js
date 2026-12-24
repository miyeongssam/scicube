// 시험 화면 — 목록 → 풀기(한 문항 한 쪽 · 타이머) → 제출 → 점수 · 답안지 → 복습 (2026-11-03, 결정 D-457 · D-486 · D-488)
// 원장 11/03 밤: 본 시험은 [복습하기] [다시 풀기] — 풀 때마다 몇 번째 · 날짜 · 점수 · 걸린 시간이 쌓인다. 문제는 한 쪽에 하나씩
// 문제 · 정답은 서버 함수로만 받는다. 정답 · 해설은 제출한 뒤에만 온다
(function () {
  const st = document.createElement('style');
  st.textContent = `
.exhead{position:sticky;top:57px;z-index:10;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 0;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.extime{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.extime.low{color:var(--danger)}
.exsw{border:1px solid var(--line);border-radius:8px;background:#fff;padding:2px 10px;cursor:pointer;font-family:inherit;color:var(--ink)}.exsw.off{color:var(--sub)}
.exomr{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 320px;min-width:0}
.exbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;width:100%}
.exnav{display:flex;align-items:center;gap:8px;margin-left:auto;flex-wrap:wrap;justify-content:flex-end;max-width:100%}
@media(max-width:480px){.exnav{gap:6px;margin-left:0;width:100%}.exnav .btn{padding:0 10px}.exnav #exTN{display:none}}   /* 휴대폰: 위 줄 단추가 화면 밖으로 밀리지 않게(원장 11/30 사진) · n/N은 아래 줄에도 있음 */
.exnav .exnote{min-width:54px;text-align:center}
.exomr a{min-width:32px;height:32px;padding:0 4px;border:1px solid var(--line-strong);border-radius:6px;display:grid;place-items:center;font-size:13px}
.exomr a.on{background:var(--primary);border-color:var(--primary);color:#fff}
.exomr a.cur{outline:2px solid var(--primary);outline-offset:1px}
.exomr a.ok{background:rgba(47,107,255,.12);border-color:var(--primary);color:var(--primary);font-weight:700}
.exomr a.no{background:rgba(229,72,77,.1);border-color:var(--danger);color:var(--danger);font-weight:700}
.exmode{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;background:#fff;padding:4px 12px 4px 5px;font:inherit;font-size:14px;font-weight:700;color:var(--sub);cursor:pointer}
.exmode i{width:34px;height:20px;border-radius:999px;background:var(--line-strong);position:relative;flex:none}
.exmode i:after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
.exmode.on{border-color:var(--primary);color:var(--primary);background:rgba(47,107,255,.06)}.exmode.on i{background:var(--primary)}.exmode.on i:after{left:16px}
.exq .ch.correct{border-color:var(--primary);color:var(--primary)}.exq .ch.correct .num{background:var(--primary);border-color:var(--primary);color:#fff}
.exq .ch.mywrong{border-color:var(--danger);color:var(--danger);background:rgba(229,72,77,.06)}.exq .ch.mywrong .num{background:var(--danger);border-color:var(--danger);color:#fff}
.excheck{display:flex;justify-content:center;margin:16px 0 0}.excheck:empty{display:none}
.exq{padding:20px 0 8px}
.exno{font-size:22px;font-weight:700;margin-bottom:8px}
.exq .ch{cursor:pointer}
.exq .ch.sel{background:rgba(47,107,255,.08)}
.expg{display:flex;justify-content:space-between;align-items:center;margin:20px 0 32px}
.exrow{padding:14px 16px;border:1px solid var(--line);border-radius:10px;margin-bottom:10px}
.exrow .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.exrow .grow{flex:1;min-width:200px}
.exhist{margin-top:10px;border-top:1px solid var(--line);padding-top:8px;display:grid;grid-template-columns:auto auto auto auto 1fr;gap:4px 16px;font-size:14px;color:var(--sub)}
.exhist b{color:var(--text)}
.exhist a{color:var(--primary)}
.exscore{font-size:30px;font-weight:700;margin:6px 0}
.exnote{color:var(--sub);font-size:14px}
.exqn{font-size:24px;font-weight:700;margin-right:4px}
.exmask{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:50;display:grid;place-items:center;padding:16px}
.exbox{background:var(--bg);border-radius:12px;padding:24px;width:100%;max-width:380px;box-shadow:0 10px 30px rgba(0,0,0,.2)}
.exbox h3{margin:0 0 12px;font-size:19px}
.exbox p{margin:6px 0}
.exbox .left a{display:inline-block;margin:4px 4px 0 0;min-width:32px;padding:2px 6px;border:1px solid var(--danger);color:var(--danger);border-radius:6px;text-align:center}
.exbox .btns{display:flex;gap:8px;margin-top:20px}.exbox .btns .btn{flex:1;justify-content:center}
.exres{display:grid;grid-template-columns:260px minmax(0,1fr);gap:24px;align-items:start;margin-top:12px}
@media(max-width:760px){.exres{grid-template-columns:minmax(0,1fr)}}
.excard{border:1px solid var(--line);border-radius:12px;padding:16px}
.excard .btn{margin-top:12px}   /* 글자 길이만큼(원장 11/10 · 12/06 시안 ⑩ ③) */
.omrpage .exres .sheet{columns:auto;margin:0}
.exseg{display:inline-flex;border:1px solid var(--line-strong);border-radius:8px;overflow:hidden}
.exseg a{padding:6px 12px;font-size:14px;color:var(--text)}
.exseg a+a{border-left:1px solid var(--line)}
.exseg a.on{background:var(--primary);color:#fff}
.exh2{font-size:18px;margin:24px 0 10px}
.extab{width:100%;border-collapse:collapse;font-size:15px}
.extab th{text-align:left;font-weight:600;color:var(--sub);font-size:14px;padding:8px;border-bottom:2px solid var(--line);cursor:pointer;user-select:none;white-space:nowrap}
.extab th:last-child{cursor:default}
.extab td{padding:10px 8px;border-bottom:1px solid var(--line)}
.extab .exact{white-space:nowrap;text-align:right}
@media(max-width:760px){.extab{font-size:13px}.extab th,.extab td{padding:6px 4px}}`;
  document.head.appendChild(st);
  const NUM = ['', '①', '②', '③', '④', '⑤'];
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const v = () => document.getElementById('view');
  let clock = null, track = null, keys = null;
  let live = null;   // 지금 풀고 있는 시험 {id, pause_ok, ans, secs} — 다른 곳으로 갈 때 멈춰 두거나 묻는다(검토 L2)
  let runSave = null;   // 시험지에서 나갈 때 걸린 시간을 남김
  const stopClock = () => { if (runSave) { const f = runSave; runSave = null; f(); } if (window.scWake) window.scWake(false); if (clock) clearInterval(clock); if (track) clearInterval(track); if (keys) document.removeEventListener('keydown', keys); clock = track = keys = null; live = null; const m = document.getElementById('exM'); if (m) m.remove(); };
  const STATUS = { published: '게시됨', draft: '준비 중', closed: '닫힘', retired: '내림' };   // 관리자에게 보이는 상태(원장 11/04 ③)
  const resetList = () => { if (window.scExamListReset) window.scExamListReset(); };
  const mmss = s => s == null ? '—' : `${Math.floor(s / 60)}분 ${s % 60}초`;
  const day = t => t ? new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short' }) : '';
  const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  const key = (id, t) => 'sc.exam.' + id + '.t' + (t || 1);
  const getJ = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (x) { return {}; } };
  // 맨 위 길 이름 = 마지막에 본 과목의 「학원 모의평가」 탭 · 시험 이름은 목록과 같은 꼴(원장 12/08 시안 ㉓ ⑦)
  const fromCrumb = () => { const F = window.scFrom ? window.scFrom(evalCrumb()) : {h: evalCrumb()[0], t: evalCrumb()[1]}; return [F.h, F.t]; };   // 답안지 길 이름 = 시험을 연 곳
  const evalCrumb = () => { let c = ''; try { c = sessionStorage.getItem('sc.evalSubj') || ''; } catch (y) {}
    const S = (window.SC_UNITS || []).find(u => u.code === c) || (window.SC_UNITS || []).find(u => u.code === 'IS1');
    return S ? [`#/과목/${S.code}/평가`, `${S.name} · 학원 모의평가`] : ['#/시험', '학원 모의평가']; };
  const short = n => window.scExamShort ? window.scExamShort(n) : n;
  // 시간이 다 된 시험은 목록을 열 때 저절로 낸다 — 「시간 다 됨 · 제출하기」를 보이지 않음(시안 ㉓ ③). 낸 개수를 돌려줌
  window.scExamExpire = async list => {
    let n = 0;
    for (const s of (list || []).filter(s => s.open && s.started && s.left === 0)) {
      try {
        const { data: x } = await sb.rpc('exam_start', { p_set: s.id, p_retry: false });
        if (!x || x.result !== 'ok' || x.submitted) continue;
        const ak = key(s.id, x.try), d = x.draft || {};
        const { data: r } = await sb.rpc('exam_submit', { p_set: s.id, p_answers: Object.assign({}, d.answers || {}, getJ(ak)), p_seconds: Object.assign({}, d.seconds || {}, getJ(ak + '.s')) });
        if (r && r.result !== 'closed' && r.result !== 'not_started') { n++; try { ['', '.s', '.x', '.b'].forEach(t => localStorage.removeItem(ak + t)); } catch (y) {} }
      } catch (y) {}
    }
    if (n) { resetList(); if (window.scSync && window.scSync.exams) window.scSync.exams(); }
    return n;
  };
  const putJ = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (x) {} };
  // 복습할 풀이 번호(몇 번째) — 없으면 마지막 풀이
  const TKEY = id => 'sc.exam.view.' + id;
  const viewTry = id => { try { return +sessionStorage.getItem(TKEY(id)) || null; } catch (x) { return null; } };
  const setViewTry = (id, t) => { try { t ? sessionStorage.setItem(TKEY(id), t) : sessionStorage.removeItem(TKEY(id)); } catch (x) {} };

  // 그림은 비공개 저장소 → 잠깐 쓰는 주소
  async function signed(htmls) {
    const keys = [...new Set(htmls.filter(Boolean).flatMap(h => [...h.matchAll(/src="img\/([^"]+)"/g)].map(m => m[1])))];
    const urls = {};
    if (keys.length) {
      const { data } = await sb.storage.from('question-images').createSignedUrls(keys, 60 * 60 * 3);
      (data || []).forEach(d => { if (d.signedUrl) urls[d.path] = d.signedUrl; });
    }
    return h => (h || '').replace(/src="img\/([^"]+)"/g, (m, k) => `src="${urls[k] || ''}"`);
  }

  // 시험 목록(원장 11/03 밤): 위 = 아직 안 푼 시험 [시작하기] · 푸는 중 [이어 풀기]
  // 아래 = 문제풀이 이력 표 — 줄 하나가 한 번 푼 것. 번호 · 시험명 · 점수 · 걸린 시간 · 맞힘 · 풀이 횟수 · 푼 날짜 · [복습] [다시 풀기]
  // 머리 칸을 누르면 그 칸으로 정렬(파일 탐색기처럼), 한 번 더 누르면 거꾸로
  const SKEY = 'sc.exam.sort';
  let sortBy = (() => { try { return JSON.parse(sessionStorage.getItem(SKEY)) || { k: 'at', d: -1 }; } catch (x) { return { k: 'at', d: -1 }; } })();
  async function list() {
    stopClock();
    // 원장 12/06 시안 ②: 시험 목록 화면은 없앰 — 멈춤 · 그만두기 · 옛 주소(#/시험)는 마지막에 본 과목의 「학원 모의평가」 탭으로
    let sj = 'IS1'; try { sj = sessionStorage.getItem('sc.evalSubj') || 'IS1'; } catch (x) {}
    location.replace('#/과목/' + sj + '/평가'); return;
    v().innerHTML = '<p class="exnote">시험 목록을 불러오는 중입니다…</p>';
    const { data, error } = await sb.rpc('exam_list');
    if (error) { v().innerHTML = '<p>시험 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; return; }
    const admin = !!window.scIsAdmin;
    const todo = data.filter(s => s.open && (s.started || !(s.tries || []).length)).map(s => `<div class="exrow"><div class="top"><div class="grow"><b>${e(s.name)}</b>
        <div class="exnote">${s.count}문항${s.minutes ? ' · ' + s.minutes + '분' : ''}${s.closes_at ? ' · ' + when(s.closes_at) + '까지' : ''}${admin ? ' · ' + e(STATUS[s.status] || s.status) : ''}</div>
        ${s.paused ? `<div class="exnote" style="color:var(--primary)">멈춤 · 남은 시간 ${mmss(s.left)}</div>` : ''}</div>
        <a class="btn btn-p" href="#/시험/${e(s.id)}" ${!s.started && !s.pause_ok ? `data-warn="${e(s.id)}" data-min="${s.minutes || ''}" data-cnt="${s.count}"` : ''}>${s.started ? '이어 풀기' : admin && s.status !== 'published' ? '미리 풀기' : '시작하기'}</a></div></div>`).join('');
    const hist = data.flatMap(s => (s.tries || []).map(t => ({ id: s.id, name: s.name, open: s.open, next: (s.tries || []).length + 1, ...t })))
      .sort((a, b) => String(a.at).localeCompare(String(b.at))).map((r, i) => ({ ...r, no: i + 1, rate: r.count ? r.correct / r.count : 0 }));
    const COLS = [['no', '번호'], ['name', '시험명'], ['score', '점수'], ['secs', '걸린 시간'], ['rate', '맞힘'], ['try', '풀이 횟수'], ['at', '푼 날짜']];
    const draw = () => {
      const k = sortBy.k, d = sortBy.d;
      const rows = [...hist].sort((a, b) => { const x = a[k] ?? -1, y = b[k] ?? -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * d || (a.no - b.no) * -1; });
      document.getElementById('exHist').innerHTML = `<table class="extab"><thead><tr>${COLS.map(([c, t]) => `<th data-k="${c}">${t}${c === k ? (d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th></th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.no}</td><td>${e(r.name)}</td><td><b>${r.score}점</b></td><td>${mmss(r.secs)}${r.pauses ? `<div class="exnote">멈춤 ${r.pauses}번</div>` : ''}</td><td>${r.correct}/${r.count}</td><td>${r.try}회</td><td>${day(r.at)}</td>
          <td class="exact"><a class="btn btn-s" href="#/시험/${e(r.id)}/답안지" data-rv="${e(r.id)}" data-t="${r.try}">답안지 보기</a>${r.open ? ` <a class="btn btn-s" href="javascript:void 0" data-retry="${e(r.id)}" data-n="${r.next}">다시 풀기</a>` : ''}</td></tr>`).join('')}</tbody></table>`;
      document.querySelectorAll('#exHist th[data-k]').forEach(h => h.onclick = () => {
        sortBy = sortBy.k === h.dataset.k ? { k: h.dataset.k, d: -sortBy.d } : { k: h.dataset.k, d: h.dataset.k === 'name' ? 1 : -1 };
        try { sessionStorage.setItem(SKEY, JSON.stringify(sortBy)); } catch (x) {}
        draw();
      });
      wire();
    };
    v().innerHTML = `<h1>시험 목록</h1>
      <h2 class="exh2">아직 안 푼 시험</h2>${todo || '<p class="exnote">지금 새로 풀 시험이 없습니다.</p>'}
      <h2 class="exh2">문제풀이 이력</h2><div id="exHist">${hist.length ? '' : '<p class="exnote">아직 푼 시험이 없습니다.</p>'}</div>`;
    if (hist.length) draw(); else wire();
  }
  // 가운데 확인 창 하나(멈춤 · 다시 풀기 · 시작 주의) — 단추 [[글, 할 일, 파랑?], …]
  function modal(title, body, btns) {
    const old = document.getElementById('exM'); if (old) old.remove();
    const m = document.createElement('div');
    m.className = 'exmask'; m.id = 'exM';
    m.innerHTML = `<div class="exbox" role="dialog" aria-modal="true"><h3>${title}</h3>${body}<div class="btns" style="flex-wrap:wrap">${btns.map((b, i) => `<button class="btn ${b[2] ? 'btn-p' : 'btn-s'}" data-b="${i}">${b[0]}</button>`).join('')}</div></div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { m.remove(); btns[+el.dataset.b][1](); });
    return m;
  }
  function wire() {
    v().querySelectorAll('[data-warn]').forEach(a => a.onclick = ev => {
      ev.preventDefault();
      modal('시험을 시작할까요?', `<p>${a.dataset.cnt}문항${a.dataset.min ? ' · ' + a.dataset.min + '분' : ''}</p>
        <p><b>이 시험은 한 번 시작하면 멈출 수 없습니다.</b> 시간이 계속 흐르니, 끝까지 풀 수 있을 때 시작하세요.</p>`,
        [['나중에', () => {}], ['시작하기', () => { location.hash = `#/시험/${a.dataset.warn}`; }, true]]);
    });
    v().querySelectorAll('[data-rv]').forEach(a => a.onclick = () => { setViewTry(a.dataset.rv, +a.dataset.t); cache = null; });
    v().querySelectorAll('[data-retry]').forEach(a => a.onclick = () => {
      const m = document.createElement('div');
      m.className = 'exmask'; m.id = 'exM';
      m.innerHTML = `<div class="exbox" role="dialog" aria-modal="true"><h3>처음부터 다시 풀까요?</h3>
        <p>${a.dataset.n}번째 풀이로 새로 시작합니다.</p><p class="exnote">앞에서 푼 기록과 점수는 그대로 남습니다.</p>
        <div class="btns"><button class="btn btn-s" id="exMB">취소</button><button class="btn btn-p" id="exMS">다시 풀기</button></div></div>`;
      document.body.appendChild(m);
      m.onclick = ev => { if (ev.target === m) m.remove(); };
      document.getElementById('exMB').onclick = () => m.remove();
      document.getElementById('exMS').onclick = () => { m.remove(); location.hash = `#/시험/${a.dataset.retry}/다시`; };
    });
  }

  // 풀기: 한 쪽에 한 문항(원장 11/03 — 25문항을 아래로 끌지 않게). 위 번호표 · ‹ 이전 · 다음 › 으로 넘김
  async function take(id, retry, startAt) {
    stopClock();
    v().innerHTML = '<p class="exnote">시험을 여는 중입니다…</p>';
    const { data: x, error } = await sb.rpc('exam_start', { p_set: id, p_retry: !!retry });
    resetList();
    if (error) { v().innerHTML = '<p>시험을 열지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; return; }
    if (x.result !== 'ok') { v().innerHTML = '<p>이 시험은 지금 열려 있지 않습니다.</p>'; return; }
    if (x.submitted) { location.replace(`#/시험/${id}/답안지`); return; }
    if (retry) history.replaceState(null, '', `#/시험/${id}`);
    const fix = await signed(x.items.flatMap(q => [q.stem, ...(q.choices || [])]));
    // 시험 그림을 처음에 모두 받아 두고, 첫 문항 그림은 오기를 잠깐(최대 1.5초) 기다린다(2026-11-20)
    if (window.scImg) { x.items.forEach(q => window.scImg.warm(fix(q.stem))); await window.scImg.ready(fix((x.items[startAt || 0] || x.items[0]).stem)); }
    const akey = key(id, x.try), skey = akey + '.s';
    const d = x.draft || {}, ans = Object.assign({}, d.answers || {}, getJ(akey)), secs = Object.assign({}, d.seconds || {}, getJ(skey));
    const xkey = akey + '.x', strike = getJ(xkey);
    const bkey = akey + '.b', bmark = getJ(bkey);   // 보기 ㄱ·ㄴ·ㄷ ○✕ {문항: {ㄱ: 'o'|'x'}} — 단원별 풀기와 같은 단추(원장 12/06 ①)   // 줄 그은 선지 {문항: [번호…]} — 이 기기에만(원장 11/10 U6)
    const wkey = akey + '.w', w0 = getJ(wkey);
    // 거꾸로 가는 시계는 학원 시험 첫 풀이(멈출 수 없는 시험)만 — 나머지는 눌러서 재는 시계(원장 12/08)
    const ends = [x.minutes ? new Date(x.started_at).getTime() + (x.minutes * 60 + (x.paused_secs || 0)) * 1000 : null, x.closes_at ? new Date(x.closes_at).getTime() : null].filter(Boolean);
    const end = !x.pause_ok && ends.length ? Math.min(...ends) : null;
    run({ name: x.name, sub: x.try > 1 ? `${x.try}번째 풀이` : '', items: x.items, fix, ans, secs, akey, startAt, end,
      saveAns: a => putJ(akey, a),
      sw: end ? null : { sec: w0.sec || 0, on: !!w0.on, save: (sec, on) => putJ(wkey, { sec, on }) },
      pause: x.pause_ok ? {
        stop: async (a, sc) => { const { data: r } = await sb.rpc('exam_pause', { p_set: id, p_answers: a, p_seconds: sc }); resetList(); return !!(r && r.result === 'ok'); },
        exit: () => window.scLeave(evalCrumb()),   // 시작한 곳으로 — 내가 만든 시험지와 같은 길(app.js scLeave · 원장 12/08)
        resume: at => take(id, false, at) } : null,
      submit: async (a, sc) => {
        const { data: r, error: er } = await sb.rpc('exam_submit', { p_set: id, p_answers: a, p_seconds: sc });
        if (er || r.result === 'not_started') return false;
        resetList();
        try { [akey, skey, akey + '.x', akey + '.b', wkey].forEach(k => localStorage.removeItem(k)); } catch (y) {}
        setViewTry(id, x.try); cache = null;
        if (window.scSync.exams) window.scSync.exams();
        location.replace(`#/시험/${id}/답안지`);   // 풀던 주소를 갈아 끼움 → ← 한 번이면 목록(원장 12/08 시안 ㉓ ⑥)
        return true;
      },
      live: { id, pause_ok: x.pause_ok, ans, secs } });
  }

  // 시험지 하나(원장 12/08 「모든 시험지를 다 똑같이 — 코드 하나로」): 학원 시험 · 학원 숙제 · 내가 만든 시험지 · 보관함 · 오답 노트 묶음 · 오늘의 10문항이 모두 이 화면
  // 위 줄 = 시계 · 답한 문항 · 번호 칸 · ‹ 이전 n/N 다음 › · ⏸ 멈춤 · 제출하기. 다른 것은 c(설정)만
  // c = {name, sub, items:[{id,no,stem,choices,points}], fix, ans, secs, akey, startAt, saveAns(ans),
  //      end(거꾸로 시계 끝 ms) | sw:{sec,on,save(sec,on)}(눌러서 재는 시계), pause:{stop,exit,resume}|null, submit(ans,secs)→true/false, live}
  function run(c) {
    stopClock();
    const cfg = c;   // 선지 반복의 c 와 겹치지 않게
    const x = { items: c.items, name: c.name }, ans = c.ans, secs = c.secs || {}, fix = c.fix || (t => t);
    const akey = c.akey, skey = akey + '.s', xkey = akey + '.x', strike = getJ(xkey), bkey = akey + '.b', bmark = getJ(bkey);
    const startAt = c.startAt;
    let cur = 0;
    // 한 문제씩 정답 확인(원장 12/21 「어디서 풀든 같게」 · D-965): 내 묶음(오늘의 10문항 · 단원별 · 오답 노트 · 내 시험지)만 c.tutor가 온다
    // c.tutor = {on, set(on), res(id)→{sel,ok}|null, right(id), check(id, sel, secs, bogi), sol(id)→html, after(el)} · 학원 시험 · 숙제에는 없음(정답이 제출 뒤에만 옴 D-457)
    const TU = c.tutor; const tOn = !!(TU && TU.on); let tShow = Date.now();   // 방식은 시작할 때 고른 대로 — 시험지 위 줄 스위치는 뺌(원장 12/24 「이 단추는 필요가 없지」)
    const goWord = () => cfg.goWord || (TU && tOn ? '결과 보기' : '제출하기');
    v().innerHTML = `<h1>${e(x.name)}${c.sub ? ` <span class="exnote">${c.sub}</span>` : ''}</h1>
      <div class="exhead">${c.end ? '<span class="extime" id="exT"></span>' : '<button class="extime exsw" id="exT" title="눌러서 시간 재기 · 다시 누르면 멈춤"></button>'}<span class="exnote" id="exC"></span>
        <div class="exbar"><div class="exomr" id="exO">${x.items.map((q, i) => `<a href="javascript:void 0" data-i="${i}">${q.no}</a>`).join('')}</div>
          <span class="exnav"><button class="btn btn-s" id="exTP">‹ 이전</button><span class="exnote" id="exTN"></span><button class="btn btn-s" id="exTX">다음 ›</button>
            ${c.pause ? '<button class="btn btn-s" id="exPause">⏸ 멈춤</button>' : ''}<button class="btn btn-p" id="exGo">${goWord()}</button></span></div></div>
      <div id="exP"></div>`;
    const P = document.getElementById('exP');
    const paintBar = () => {
      let n = 0;
      x.items.forEach((q, i) => { const o = document.querySelector(`#exO [data-i="${i}"]`); if (ans[q.id]) n++; const r = TU && TU.res(q.id); o.className = (r ? (r.ok ? 'ok' : 'no') : ans[q.id] ? 'on' : '') + (i === cur ? ' cur' : ''); });
      document.getElementById('exC').textContent = `답한 문항 ${n} / ${x.items.length}`;
      return n;
    };
    // 문항 넘기기: 번호 · 위 줄은 누른 즉시, 문제는 그림과 함께(boot.js scImg.turn — 이웃 그림은 미리 받아 둠 · 원장 12/25)
    const pic = i => { const q = x.items[i]; return q ? fix(q.stem) + (q.choices || []).map(t => fix(t)).join('') : ''; };
    let onNo = -1, turnNo = 0;   // onNo = 지금 그려져 있는 문항
    const show = i => {
      cur = Math.max(0, Math.min(x.items.length - 1, i));
      const my = ++turnNo;
      if (cur === onNo || !window.scImg) return draw();   // 같은 문항 다시 그리기(정답 확인)는 그 자리에서
      onNo = -1; navNow(); paintBar();
      window.scImg.turn({ now: pic(cur), box: () => P, alive: () => my === turnNo && P.isConnected, draw,
        near: () => [pic(cur + 1), pic(cur + 2), pic(cur - 1), x.items[cur].solPic || ''] });
    };
    // 위쪽 줄 ‹ 이전 · n / N · 다음 › (원장 11/03 — 스크롤하지 않고 넘기기)
    const navNow = () => {
      document.getElementById('exTN').textContent = `${cur + 1} / ${x.items.length}`;
      document.getElementById('exTP').disabled = !cur;
      document.getElementById('exTX').disabled = cur === x.items.length - 1;
    };
    const draw = () => {
      onNo = cur;
      const q = x.items[cur], last = cur === x.items.length - 1;
      const U = window.scUI, R = TU && TU.res(q.id), right = R ? TU.right(q.id) : 0;
      tShow = Date.now();
      window.scExamQ = q.id; window.scExamSrc = `${x.name} ${q.no}번`;
      P.innerHTML = `<div class="exq">${U && U.qheadHTML ? U.qheadHTML(q.id, q.no, q.source, q.points) : `<div class="bar2"><span class="exqn">${q.no}번</span></div>`}
          <div class="stem x">${fix(q.stem)}</div>
          <div class="choices">${window.chHeadHTML ? window.chHeadHTML(window.chHead(q.stem), false, true) : ''}${(q.choices || []).map((c, k) => `<div class="ch ${ans[q.id] === k + 1 ? 'sel' : ''} ${(strike[q.id] || []).includes(k + 1) ? 'struck' : ''} ${R && k + 1 === right ? 'correct' : ''} ${R && !R.ok && k + 1 === R.sel ? 'mywrong' : ''}" role="button" data-k="${k + 1}"><span class="num">${k + 1}</span><span class="txt">${window.chRow ? window.chRow(fix(c), window.chHead(q.stem)) : (window.chHTML || e)(fix(c))}</span><button class="chx" title="선지 지우기 (오른쪽 클릭도 됨)" aria-label="${k + 1}번 선지 지우기">✕</button></div>`).join('')}</div>${TU ? '<div class="excheck" id="exChk"></div><div id="exSol"></div>' : ''}</div>
        <div class="expg">${cur ? '<button class="btn btn-s" id="exPrev">‹ 이전 문항</button>' : '<span></span>'}
          <span class="exnote">${cur + 1} / ${x.items.length}</span>
          ${last ? `<button class="btn btn-p" id="exGo2">${goWord()}</button>` : '<button class="btn btn-p" id="exNext">다음 문항 ›</button>'}</div>`;
      const strikeT = c => { if (TU && TU.res(q.id)) return; const k = +c.dataset.k, l = new Set(strike[q.id] || []); l.has(k) ? l.delete(k) : l.add(k); strike[q.id] = [...l]; putJ(xkey, strike);
        if (l.has(k) && ans[q.id] === k){ delete ans[q.id]; cfg.saveAns(ans); c.classList.remove('sel'); paintBar(); sheetSync(); paintT(); }   // 고른 번호를 지우면 고르기가 풀림(원장 12/24)
        c.classList.toggle('struck', l.has(k)); };
      // 선지 지우기(원장 12/21 시안 가 · D-962): 오른쪽 끝 ✕ 한 번 누르면 줄 · 다시 누르면 풀림, PC 오른쪽 클릭 · 길게 누르기도 같음
      P.querySelectorAll('.ch').forEach(c => { window.scUI && window.scUI.longPress(c, () => strikeT(c)); c.addEventListener('contextmenu', ev => { ev.preventDefault(); if (ev.pointerType !== 'touch' && !c.dataset.lp) strikeT(c); }); });
      P.querySelectorAll('.ch').forEach(c => c.onclick = ev => {
        if (ev.target.closest('.chx')){ strikeT(c); return; }
        if (window.scUI && window.scUI.lpEat(c)) return;
        if (TU && TU.res(q.id)) return;   // 정답을 확인한 문항은 답을 바꾸지 않음
        const k = +c.dataset.k;
        if (ans[q.id] === k) delete ans[q.id]; else { ans[q.id] = k; if (c.classList.contains('struck')) strikeT(c); }
        cfg.saveAns(ans);
        P.querySelectorAll('.ch').forEach(d => d.classList.toggle('sel', ans[q.id] === +d.dataset.k));
        paintBar(); sheetSync(); paintT();
      });
      // 정답 확인 칸: 확인한 문항 = 정답입니다/오답입니다 + 해설 · 켜져 있고 안 확인한 문항 = [정답 확인] · 꺼져 있으면 비움
      function paintT() {
        if (!TU) return;
        const chk = document.getElementById('exChk'), sol = document.getElementById('exSol'), r = TU.res(q.id);
        if (r) {
          chk.innerHTML = '';
          sol.innerHTML = `<div class="result ${r.ok ? 'ok' : 'bad'}">${r.ok ? '정답입니다.' : '오답입니다.'}${TU.chips(q.id, r.ok)}</div>${TU.sol(q.id)}`;
          TU.after(sol, q.id, () => { const y = window.scrollY; show(cur); window.scrollTo(0, y); });
          const on1 = document.getElementById('oneNext'); if (on1) on1.onclick = TU.next; if (window.scImg) window.scImg.size(sol);
        } else if (tOn) {
          sol.innerHTML = '';
          chk.innerHTML = `<button class="btn btn-p" id="exChkB" ${ans[q.id] ? '' : 'disabled'}>정답 확인</button>`;
          document.getElementById('exChkB').onclick = () => { if (!ans[q.id]) return;
            TU.check(q.id, ans[q.id], Math.round((Date.now() - tShow) / 1000), bmark[q.id] || {}); show(cur); };
        } else { chk.innerHTML = ''; sol.innerHTML = ''; }
      }
      paintT();
      // 보기 ㄱ·ㄴ·ㄷ 앞 ○✕ 단추 — 줄 아무 데나 누르면 처음 ○, 그다음 ○ ↔ ✕ (app.js 단원별 풀기와 같음)
      const bm = bmark[q.id] = bmark[q.id] || {};
      P.querySelectorAll('.bogi > div:not(.bt)').forEach(d => {
        const m = d.textContent.match(/^([ㄱㄴㄷㄹ])\./); if (!m) return;
        d.classList.add('bl');
        d.innerHTML = `<button class="oxb"></button><span class="bt2">${d.innerHTML}</span>`;
        const b = d.querySelector('.oxb');
        const paintB = () => { const w = bm[m[1]] || ''; b.className = 'oxb ' + w; b.textContent = w === 'x' ? '✕' : w === 'o' ? '○' : ''; };
        d.onclick = () => { bm[m[1]] = bm[m[1]] === 'o' ? 'x' : 'o'; putJ(bkey, bmark); paintB(); };
        paintB();
      });
      // 아이콘 6개(북마크 · ? · 메모 · 답안지 · 커뮤니티 · AI) — 단원별 풀기와 같은 부품 · 같은 동작(원장 11/30)
      if (U){ window.scExamSheet = sheetOpen; U.wireItem(q.id, sheetOpen); U.refreshPanel(q.id, sheetOpen); }
      const pv = document.getElementById('exPrev'), nx = document.getElementById('exNext'), g2 = document.getElementById('exGo2');
      if (pv) pv.onclick = () => show(cur - 1);
      if (nx) nx.onclick = () => show(cur + 1);
      if (g2) g2.onclick = ask;
      document.getElementById('exGo').textContent = goWord();
      navNow();
      paintBar();
      if (window.scImg) window.scImg.size(P);
      window.scrollTo(0, 0); if (U && U.panelUp) U.panelUp();
    };
    // 답안지 창(✓): 번호마다 ①~⑤ — 칠하면 그 문항 답이 바로 바뀐다 · 번호를 누르면 그 문항으로 · 맨 위 [제출하기]
    // 받은 시험은 정답이 제출한 뒤에만 오므로 여기서는 고른 답만 보인다(D-457)
    function sheetOpen() {
      const U = window.scUI; if (!U) return;
      const n = x.items.filter(q => ans[q.id]).length;
      U.panelOpen('답안지', `<div class="sheetgo st"><span class="sub">답한 문항 ${n} / ${x.items.length}</span><span style="flex:1"></span><button class="btn btn-p" id="exGo3">${goWord()}</button></div>
        <div class="sheet pen4">${x.items.map((q, i) => `<div class="srow ${i === cur ? 'cur' : ''}" data-i="${i}">${U.penRow(q.no, ans[q.id] || 0, 0, false, false)}</div>`).join('')}</div>`);
      const pn = document.getElementById('panel');
      pn.querySelectorAll('.srow').forEach(row => {
        const i = +row.dataset.i, q = x.items[i];
        row.querySelector('.sn').onclick = () => show(i);
        row.querySelectorAll('.dot').forEach((d, k) => d.onclick = () => {
          if (TU && TU.res(q.id)) return;
          if (ans[q.id] === k + 1) delete ans[q.id]; else { ans[q.id] = k + 1; if ((strike[q.id] || []).includes(k + 1)){ strike[q.id] = strike[q.id].filter(v => v !== k + 1); putJ(xkey, strike); if (i === cur) P.querySelectorAll('.ch').forEach(c => +c.dataset.k === k + 1 && c.classList.remove('struck')); } }
          cfg.saveAns(ans); paintBar(); sheetOpen();
          if (i === cur) P.querySelectorAll('.ch').forEach(c => c.classList.toggle('sel', ans[q.id] === +c.dataset.k));
        });
      });
      document.getElementById('exGo3').onclick = ask;
    }
    const sheetSync = () => { if (document.body.classList.contains('panel-open') && document.querySelector('#panel .ptabs .on[data-t="답안지"]')) sheetOpen(); };
    v().querySelectorAll('#exO a').forEach(a => a.onclick = () => show(+a.dataset.i));
    let sending = false;
    const closeAsk = () => { const m = document.getElementById('exM'); if (m) m.remove(); };
    const send = async () => {
      if (sending) return; sending = true; stopClock();
      const ok = await c.submit(ans, secs);
      if (!ok) {
        sending = false;
        const w = document.getElementById('exMW');
        if (w) w.textContent = '제출하지 못했습니다. 다시 눌러 주세요.'; else alert('제출하지 못했습니다. 다시 눌러 주세요.');
        return;
      }
      closeAsk();
    };
    // 제출 확인 창: 답한 수 · 안 푼 번호(누르면 그 문항) · 주의 문구
    function ask() {
      if (cfg.goWord) return send();   // 한 문제 풀기: 물을 것 없이 오답 노트로
      closeAsk();
      const n = paintBar(), miss = x.items.map((q, i) => ({ q, i })).filter(o => !ans[o.q.id]);
      const m = document.createElement('div');
      m.className = 'exmask'; m.id = 'exM';
      m.innerHTML = `<div class="exbox" role="dialog" aria-modal="true"><h3>${TU && tOn ? '결과를 볼까요?' : '제출할까요?'}</h3>
        <p>답한 문항 <b>${n} / ${x.items.length}</b></p>
        ${miss.length ? `<p class="left">안 푼 번호 ${miss.map(o => `<a href="javascript:void 0" data-i="${o.i}">${o.q.no}</a>`).join('')}</p>` : '<p>모든 문항에 답했습니다.</p>'}
        <p class="exnote">${TU && tOn ? '정답을 확인하지 않은 문항은 지금 한꺼번에 채점합니다.' : '제출하면 답을 고칠 수 없습니다. 한 번 더 확인해 보세요.'}</p><p class="exnote" id="exMW" style="color:var(--danger)"></p>
        <div class="btns"><button class="btn btn-s" id="exMB">계속 풀기</button><button class="btn btn-p" id="exMS">${goWord()}</button></div></div>`;
      document.body.appendChild(m);
      m.onclick = ev => { if (ev.target === m) closeAsk(); };
      document.getElementById('exMB').onclick = closeAsk;
      document.getElementById('exMS').onclick = send;
      m.querySelectorAll('.left a').forEach(a => a.onclick = () => { closeAsk(); show(+a.dataset.i); });
    }
    document.getElementById('exGo').onclick = ask;
    const T = document.getElementById('exT'), mmss = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    const sw = c.sw ? { sec: c.sw.sec || 0, on: !!c.sw.on } : null;
    const swSave = () => { if (sw && c.sw.save) c.sw.save(sw.sec, sw.on); };
    // 멈춤: 문제를 가리고 [나가기] [계속 풀기]. 학원 시험 첫 풀이에는 단추가 없다(D-492)
    const pb = document.getElementById('exPause');
    if (pb) pb.onclick = async () => {
      P.style.visibility = 'hidden';
      const left = T.textContent.replace('▶ ', ''), n = paintBar(), at = cur;
      stopClock();
      if (!(await c.pause.stop(ans, secs))) { alert('멈추지 못했습니다. 다시 눌러 주세요.'); return c.pause.resume(at); }
      modal('시험을 멈출까요?', `<p>${c.end ? '남은 시간' : '걸린 시간'} <b>${left}</b> · 답한 문항 ${n} / ${x.items.length}</p>
        <p class="exnote">나가면 목록의 [이어 풀기]로 이어서 풀어요.</p>`,
        [['나가기', c.pause.exit], ['계속 풀기', () => c.pause.resume(at), true]]);
    };
    document.getElementById('exTP').onclick = () => show(cur - 1);
    document.getElementById('exTX').onclick = () => show(cur + 1);
    keys = ev => {
      if (!document.getElementById('exO') || document.getElementById('exM') || /INPUT|TEXTAREA/.test(ev.target.tagName) || ev.target.isContentEditable) return;
      if (ev.key === 'ArrowRight') show(cur + 1); else if (ev.key === 'ArrowLeft') show(cur - 1);
    };
    document.addEventListener('keydown', keys);
    show(startAt || 0);
    live = c.live || null;
    runSave = swSave;
    if (window.scWake) window.scWake(true);
    track = setInterval(() => {
      if (document.hidden || !document.getElementById('exO')) return;
      const q = x.items[cur]; secs[q.id] = (secs[q.id] || 0) + 1; putJ(skey, secs);
    }, 1000);
    if (c.end) {   // 거꾸로 가는 시계 — 끝나면 저절로 낸다
      const tick = () => {
        if (!document.getElementById('exT')) return stopClock();
        const t = Math.max(0, Math.round((c.end - Date.now()) / 1000));
        T.textContent = mmss(t); T.classList.toggle('low', t <= 300);
        if (t === 0) send();
      };
      tick(); clock = setInterval(tick, 1000);
    } else if (sw) {   // 눌러서 재는 시계: 누르면 1초씩 올라가고, 다시 누르면 섬(원장 12/08)
      const paint = () => { T.textContent = (sw.on ? '' : '▶ ') + mmss(sw.sec); T.classList.toggle('off', !sw.on); };
      T.onclick = () => { sw.on = !sw.on; paint(); swSave(); };
      paint();
      clock = setInterval(() => {
        if (!document.getElementById('exT')) return stopClock();
        if (sw.on && !document.hidden) { sw.sec++; paint(); if (sw.sec % 5 === 0) swSave(); }
      }, 1000);
    }
  }

  let cache = null;   // {id, t, r, fix} — 문항을 넘길 때마다 서버를 다시 부르지 않는다
  async function loadReview(id) {
    const t = viewTry(id);
    if (cache && cache.id === id && cache.t === t) return cache;
    const { data: r, error } = await sb.rpc('exam_review', { p_set: id, p_try: t });
    if (error || r.result === 'not_submitted') return { bad: true };
    const fix = r.result === 'closed' ? null : await signed(r.items.flatMap(q => [q.stem, q.explain, q.bogi, q.more, ...(q.choices || [])]));
    cache = { id, t, r, fix };
    return cache;
  }

  // 내 답안지: 번호 · ○✕ · ①~⑤ 를 한 줄로 아래로(토막 내지 않음). 파랑 채움 = 맞힌 답, 빨강 = 틀리게 고른 답, 파랑 테두리 = 정답. 줄을 누르면 그 문항 복습
  // 4판(원장 11/29 · D-807): 선생님 빨간 펜 채점 — 맞으면 번호에 ○, 틀리거나 안 쓰면 번호에 빗금 + 정답에 빨간 동그라미, 고른 답은 검정
  const omrHTML = (r, id, cur) => `<div class="sheet pen4">${r.items.map(x => {
      const n = (x.choices || []).length || 5;
      const dots = Array.from({ length: n }, (_, j) => j + 1).map(k => `<span class="dot ${k === x.picked ? 'mine' : ''} ${!x.ok && k === x.answer ? 'pen' : ''}">${k}</span>`).join('');
      return `<a class="srow ${String(x.no) === String(cur) ? 'cur' : ''}" href="#/시험/${e(id)}/답안지/${x.no}"><span class="sn ${x.ok ? 'g-o' : 'g-x'}">${x.no}</span>${dots}</a>`;
    }).join('')}</div>`;

  // 제출 직후 · 답안지 화면: 왼쪽 점수 · 맞힌 수 · 걸린 시간 · [복습하기] [시험 목록], 오른쪽 내 답안지
  async function review(id) {
    stopClock();
    v().innerHTML = '<p class="exnote">답안지를 불러오는 중입니다…</p>';
    const c = await loadReview(id);
    if (c.bad) { v().innerHTML = '<p>제출한 답안이 없습니다.</p>'; return; }
    const r = c.r;
    if (r.result === 'closed') {
      v().innerHTML = `<h1>시험 결과</h1><div class="exscore">${r.score}점</div><p>맞힌 문항 ${r.correct} / ${r.count}</p><p class="exnote">이 시험은 닫혀서 문제와 해설은 볼 수 없습니다.</p>`;
      return;
    }
    v().innerHTML = `<div class="omrpage"><div class="excrumb"><a href="${fromCrumb()[0]}">${e(fromCrumb()[1])}</a> › <b>${e(short(r.name))}</b> › ${r.try}번째 풀이</div>
      <div class="exres"><div class="excard"><div class="sub">${r.try}번째 풀이 · ${day(r.at)}</div><div class="exscore">${r.score}점</div>
          <div class="sub">${r.count}문항 중 ${r.correct}문항 맞힘<br>걸린 시간 ${mmss(r.elapsed)}</div>
          <a class="btn btn-p" href="#/시험/${e(id)}/답안지/${r.items[0].no}" id="exAll">시험지 보기</a></div>
        <div><div class="sub" style="margin-bottom:6px">내 답안지 — 줄을 누르면 그 문항 복습</div>${omrHTML(r, id)}</div></div></div>`;
  }

  // 복습: 문제 화면과 같은 부품(app.js — 결정 D-488). 위 줄 = 시험 › 이름 › 몇 번째 풀이 · ‹ › · [전체 문항] [틀린 문항만]
  async function reviewItem(id, no) {
    stopClock();
    const h0 = location.hash, c = await loadReview(id);
    if (location.hash !== h0) return;   // 불러오는 사이 다른 화면으로 갔으면 그리지 않음
    if (c.bad || c.r.result === 'closed') return review(id);
    const r = c.r, fix = c.fix, q = r.items.find(x => String(x.no) === String(no));
    if (!q) return review(id);
    const seq = r.items, i = seq.indexOf(q), prev = seq[i - 1], next = seq[i + 1];
    const href = x => `#/시험/${e(id)}/답안지/${x.no}`;
    const pic = o => o ? [o.stem, ...(o.choices || [])].map(t => fix(t)).join('') : '';
    const draw = () => {
    const U = window.scUI;
    window.scExamQ = q.id; window.scExamSrc = q.source;
    document.body.classList.add('done');
    window.scExamSheet = () => U.panelOpen('답안지', `<div class="sub">${e(r.name)} · ${r.try}번째 풀이 · ${r.score}점</div>` + omrHTML(r, id, q.no));
    const times = U.loadAttempts().filter(a => a['문항'] === q.id).length + r.try;
    // 위 줄 = 푸는 화면과 같은 꼴(원장 12/24). [전체 문항] [틀린 문항만]은 뺌 — 번호 칸 빨강이 틀린 문항
    v().innerHTML = `${U.frameHTML({title: short(r.name), left: `${r.try}번째 풀이 · ${r.score}점 · 맞힘 ${r.correct} · 틀림 ${r.items.filter(o => !o.ok && o.picked).length}${r.items.some(o => !o.picked) ? ` · 안 고름 ${r.items.filter(o => !o.picked).length}` : ''}`, prev: prev && href(prev), next: next && href(next), go: ['결과 보기', `#/시험/${e(id)}/답안지`],
        nums: seq.map(o => ({no: o.no, href: href(o), cls: (o.ok ? 'ok' : 'no') + (o === q ? ' cur' : '')}))})}
      ${U.qheadHTML(q.id, q.no, q.source, q.points)}
      <div class="stem x">${fix(q.stem)}</div>
      <div class="choices">${window.chHeadHTML ? window.chHeadHTML(window.chHead(q.stem), false) : ''}${(q.choices || []).map((t, k) => `<div class="ch ${k + 1 === q.answer ? 'correct' : ''} ${k + 1 === q.picked && !q.ok ? 'mywrong' : ''} ${k + 1 === q.picked ? 'sel' : ''}"><span class="num">${k + 1}</span><span class="txt">${window.chRow ? window.chRow(fix ? fix(t) : t, window.chHead(q.stem)) : (window.chHTML || e)(fix ? fix(t) : t)}</span></div>`).join('')}</div>
      <div class="after">
        ${U.resultHTML(q.ok, q.picked ? '' : ' <span class="sub">답을 쓰지 않았습니다</span>')}
        <div class="why" id="exWhy"></div>
        <div class="stat" id="stat">${U.statInner(q.id, q.seconds, times)}</div>
        ${U.solHTML({ explain: q.explain ? fix(q.explain) : '', bogi: q.bogi ? fix(q.bogi) : '', more: q.more ? fix(q.more) : '', rel: U.relHTML(q.id) })}
        ${U.tailHTML(q.id)}
        <div class="check" style="justify-content:space-between;margin-top:32px">
          ${prev ? `<a class="btn btn-s" href="${href(prev)}">‹ 이전 문항</a>` : '<span></span>'}
          <a class="btn btn-p" href="#/시험/${e(id)}/답안지">결과 보기</a>
          ${next ? `<a class="btn btn-s" href="${href(next)}">다음 문항 ›</a>` : '<span></span>'}</div></div>`;
    whyChips(id, r, q);
    U.wireItem(q.id, window.scExamSheet);
    U.fillStats(q.id);
    if (U.reopenPending) U.reopenPending(q.id, window.scExamSheet);   // 넘겨도 열어 둔 창 그대로(D-810)
    };
    if (!window.scImg) return draw();
    window.scImg.turn({ now: pic(q), box: v, alive: () => location.hash === h0, draw,
      near: () => [pic(next), pic(seq[i + 2]), pic(prev), [q.explain, q.bogi, q.more].map(t => fix(t)).join('')] });
  }

  // 답안지 「왜 틀렸나요?」(원장 12/06 ②): 틀림 = 개념 몰랐음 · 실수 · 시간 부족, 맞힘 = 찍어서 맞힘. 답을 안 쓴 문항(시간이 끝남)은 저절로 「시간 부족」
  // 서버 attempts 그 줄(client_id = exam-시험[-t회]-문항)의 marks 에 적는다 → 다른 기기 · 오답노트 까닭별 탭에도 같이(sync.js sc.examAtt)
  const examMark = (id, t, qid) => {
    const c = 'exam-' + id + (t > 1 ? '-t' + t : '') + '-' + qid;
    let all = []; try { all = JSON.parse(localStorage.getItem('sc.examAtt') || '[]'); } catch (x) {}
    return { c, all, row: all.find(a => a.c === c) };
  };
  function whyChips(id, r, q) {
    const box = document.getElementById('exWhy'); if (!box) return;
    const { c, all, row } = examMark(id, r.try, q.id);
    const m = row ? { why: row.why || '', guess: !!row.guess } : { why: '', guess: false };
    const why = m.why || (!q.ok && !q.picked ? '시간 부족' : '');
    const chip = (attr, val, on, txt) => `<button class="chip ${on ? 'on' : ''}" data-${attr}="${e(val)}">${e(txt || val)}</button>`;
    box.innerHTML = q.ok ? chip('guess', '1', m.guess, '찍어서 맞힘')
      : '';   // 「왜 틀렸나요?」 없앰(원장 12/08 「너무 복잡해」) · 찍어서 맞힘만 남김(빠지는 규칙 D-489)
    const save = patch => {
      const nm = Object.assign({ why, guess: m.guess }, patch);
      if (row) Object.assign(row, nm); else all.push(Object.assign({ q: q.id, ok: !!q.ok, at: r.at, c, p: q.picked || null }, nm));
      try { localStorage.setItem('sc.examAtt', JSON.stringify(all)); } catch (x) {}
      sb.from('attempts').update({ marks: { why: nm.why, guess: nm.guess } }).eq('client_id', c).then(() => {}, () => {});
      whyChips(id, r, q);
    };
    box.querySelectorAll('[data-why]').forEach(b => b.onclick = () => save({ why: why === b.dataset.why ? '' : b.dataset.why }));
    box.querySelectorAll('[data-guess]').forEach(b => b.onclick = () => save({ guess: !m.guess }));
  }

  // 시험을 보는 중에 다른 화면으로 갈 때(검토 L2) — app.js route 가 먼저 묻는다. true 면 가도 됨
  window.scExamGuard = hash => {
    if (!live) return true;
    const h = decodeURIComponent(hash || '');
    if (h === `#/시험/${live.id}` || h === `#/시험/${live.id}/다시`) return true;
    if (live.pause_ok) {   // 멈출 수 있는 시험: 고른 답 · 시간을 저장하고 멈춰 둔다 → 시험 목록에서 [이어 풀기]
      sb.rpc('exam_pause', { p_set: live.id, p_answers: live.ans, p_seconds: live.secs }).then(resetList);
      return true;
    }
    return confirm('지금 시험을 보는 중입니다. 이 시험은 멈출 수 없어서 나가도 시간이 계속 흐릅니다.\n그래도 나갈까요?');
  };
  window.addEventListener('beforeunload', ev => {
    if (!live) return;
    if (live.pause_ok) { sb.rpc('exam_pause', { p_set: live.id, p_answers: live.ans, p_seconds: live.secs }); return; }
    ev.preventDefault(); ev.returnValue = '';
  });
  // 과목 화면 「학원 모의평가」에서 바로 시작(검토 B4) — 시험 목록과 같은 확인 창을 쓴다
  window.scExamGo = s => {
    if (!s) return;
    const n = (s.tries || []).length;
    if (s.started) { location.hash = `#/시험/${s.id}`; return; }
    if (n) { location.hash = `#/시험/${s.id}/다시`; return; }   // 다시 풀기는 창 없이 바로 · 앞 기록은 그대로 남음(원장 12/06 시안 ⑨ A)
    if (!s.pause_ok) {
      modal('실전으로 시작할까요?', `<p>${s.count}문항${s.minutes ? ' · ' + s.minutes + '분' : ''}</p>
        <p><b>처음 한 번은 실전이라 중간에 멈출 수 없어요.</b><br>끝까지 풀 수 있을 때 시작하세요.</p>
        <p class="exnote">다시 풀 때는 멈췄다 이어 풀 수 있어요.</p>`,
        [['나중에', () => {}], ['시작하기', () => { location.hash = `#/시험/${s.id}`; }, true]]);
      return;
    }
    location.hash = `#/시험/${s.id}`;
  };
  window.scExamLive = () => !!live;

  window.scExam = (id, sub, no) => {
    if (!id) return list();
    if (sub === '답안지') return no ? reviewItem(id, no) : review(id);
    cache = null;
    return take(id, sub === '다시');
  };
  window.scExamStop = stopClock;
  window.scRun = run;
})();
