// 풀이 기록 · 메모 · 표시를 계정마다 서버에 저장한다(2026-11-03, 결정 D-457). 기기에 먼저 남기고 서버로 보낸다 — 끊겨도 다음에 다시 보낸다
window.scSync = (function () {
  let uid = null, marks = { 'sc.bm': new Set(), 'sc.unsure': new Set() };
  const KIND = { 'sc.bm': 'bookmark', 'sc.unsure': 'unsure' };
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // 같은 기기에서 다른 사람이 로그인하면 앞사람 기록을 지운다
  function forOwner(id) {
    let prev = null; try { prev = localStorage.getItem('sc.user'); } catch (e) {}
    if (prev === id) return;
    try {
      Object.keys(localStorage).filter(k => k.startsWith('sc.')).forEach(k => localStorage.removeItem(k));
      localStorage.setItem('sc.user', id);
    } catch (e) {}
  }

  const row = a => ({
    user_id: uid, question_id: a['문항'], picked: a['고른답'], correct: !!a['맞음'], seconds: a['초'],
    marks: { bogi: a['보기표시'] || {}, out: a['선지표시'] || {}, outCorrect: !!a['지운정답'], why: a['까닭'] || '', guess: !!a['찍음'], ease: a['쉬움'] || '' },
    client_id: a.id, solved_at: a['날짜'] });

  async function sendAttempts() {
    const list = get('sc.attempts', []), todo = list.filter(a => !a.sent && a.id);
    // 이미 보낸 줄에 틀린 까닭 · 찍어서 맞힘 · 다시 볼 때를 나중에 단 것 → 그 줄의 marks 만 고친다(원장 11/10)
    for (const a of list.filter(a => a.sent && a.upd && a.id)) {
      const { error: ue } = await sb.from('attempts').update({ marks: row(a).marks }).eq('user_id', uid).eq('client_id', a.id);
      if (!ue) { const f = get('sc.attempts', []), x = f.find(y => y.id === a.id); if (x) { delete x.upd; put('sc.attempts', f); } }
    }
    if (!todo.length) return;
    const { error } = await sb.from('attempts').upsert(todo.map(row), { onConflict: 'user_id,client_id', ignoreDuplicates: true });
    if (error) return;
    const fresh = get('sc.attempts', []);
    todo.forEach(t => { const f = fresh.find(a => a.id === t.id); if (f) { f.sent = true; delete f.upd; } });
    put('sc.attempts', fresh);
  }

  async function all(table, cols, order) {
    let out = [], from = 0;
    for (;;) {
      let q = sb.from(table).select(cols).eq('user_id', uid);
      if (order) q = q.order(order);
      const { data, error } = await q.range(from, from + 999);
      if (error) throw error;
      out = out.concat(data);
      if (data.length < 1000) return out;
      from += 1000;
    }
  }

  // 시험 풀이: c = 줄 열쇠(client_id) · p = 고른 답(없으면 안 씀) · why · guess = 답안지에서 고른 「왜 틀렸나」 · 찍어서 맞힘(원장 12/06 ②)
  const putExam = rows => put('sc.examAtt', rows.filter(r => r.set_id).map(r => ({ q: r.question_id, ok: !!r.correct, at: r.solved_at, c: r.client_id, p: r.picked == null ? null : r.picked, why: (r.marks || {}).why || '', guess: !!(r.marks || {}).guess })));

  async function pull() {
    const [rows, ms, notes] = await Promise.all([
      all('attempts', 'question_id,picked,correct,seconds,marks,client_id,solved_at,set_id', 'solved_at'),
      all('user_marks', 'question_id,kind'), all('user_notes', 'question_id,html,updated_at')]);
    // 시험 풀이는 시험 화면에서만 본다. 연습 풀이만 문제 화면에 되살린다. 시험 풀이는 오답노트 · 정답률용으로 따로 둔다
    putExam(rows);
    const practice = rows.filter(r => !r.set_id);
    const local = get('sc.attempts', []), seen = new Set(practice.map(r => r.client_id));
    const merged = practice.map(r => ({ id: r.client_id, sent: true, 날짜: r.solved_at, 문항: r.question_id, 고른답: r.picked, 맞음: r.correct, 초: r.seconds,
      보기표시: (r.marks || {}).bogi || {}, 선지표시: (r.marks || {}).out || {}, 지운정답: !!(r.marks || {}).outCorrect,
      까닭: (r.marks || {}).why || '', 찍음: !!(r.marks || {}).guess, 쉬움: (r.marks || {}).ease || '' }))
      .concat(local.filter(a => !seen.has(a.id)));
    merged.sort((a, b) => String(a['날짜']).localeCompare(String(b['날짜'])));
    put('sc.attempts', merged);
    const cleared = get('sc.cleared', {}), res = {};
    merged.forEach(a => {
      if (cleared[a['문항']] && cleared[a['문항']] >= a['날짜']) return;
      res[a['문항']] = { sel: a['고른답'], ok: a['맞음'], out: a['선지표시'], bogi: a['보기표시'], outCorrect: a['지운정답'], secs: a['초'] };
    });
    put('sc.res', res);
    Object.keys(KIND).forEach(k => {
      marks[k] = new Set(ms.filter(m => m.kind === KIND[k]).map(m => m.question_id));
      put(k, [...marks[k]]);
    });
    const mAt = get('sc.memoAt', {});
    notes.forEach(n => { try { localStorage.setItem('sc.memo.' + n.question_id, n.html); if (n.updated_at && !(mAt[n.question_id] > n.updated_at)) mAt[n.question_id] = n.updated_at; } catch (e) {} });
    put('sc.memoAt', mAt);   // 내 메모장 날짜 · 새것이 위(D-808)
  }

  // 내가 푼 테스트(sc.tests) · 필기 노트(sc.ink.문항)도 계정마다(원장 11/29 「기기 동기화도 해」 · D-804)
  // 줄마다 고친 때(upd · t)를 달아, 기기와 서버 중 나중 것이 이긴다. 풀던 테스트는 고른 답(pick)도 함께 실어 다른 기기에서 이어 푼다
  const tStamp = t => t.upd || t.end || t.at || '';
  const timers = {};
  const later = (key, fn, ms) => { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); };
  function testRow(t) {
    const d = Object.assign({}, t);
    if (d.status !== '끝') { const p = get('sc.pick', {}), pk = {}; (d.ids || []).forEach(i => { if (p[i]) pk[i] = p[i]; }); d.pick = pk; }
    return { user_id: uid, tid: t.id, data: d, updated_at: new Date().toISOString() };
  }
  async function pushTests(ids) {
    const l = get('sc.tests', []), rows = l.filter(t => t.id && (!ids || ids.includes(t.id))).map(testRow);
    for (let i = 0; i < rows.length; i += 200) await sb.from('user_tests').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,tid' });
  }
  async function pullTests() {
    const rows = await all('user_tests', 'tid,data');
    const local = get('sc.tests', []), byTid = {}, up = [];
    local.forEach(t => { byTid[t.id] = t; });
    const pick = get('sc.pick', {}); let pickCh = false;
    rows.forEach(r => {
      const s = r.data || {}, l = byTid[r.tid];
      // 하나씩 푼 문제(D날짜)는 두 기기에서 푼 것을 합친다(원장 12/25) — 한쪽이 지운 날이면 나중에 고친 쪽 그대로
      if (l && l.day && s.day && l.status === '끝' && s.status === '끝') {
        const from = [l.from || '', s.from || ''].sort()[1], ans = {}, at = q => String((ans[q] || {}).at || '');
        [s, l].forEach(t => (t.ids || []).forEach(q => { const a = (t.ans || {})[q]; if (a && String(a.at || '') >= from && (!ans[q] || String(a.at || '') > at(q))) ans[q] = a; }));
        const ids = Object.keys(ans).sort((a, b) => at(a).localeCompare(at(b))), m = Object.assign({}, tStamp(s) > tStamp(l) ? s : l, { ids, ans, from, end: [l.end || '', s.end || ''].sort()[1] });
        if (ids.some(q => ((s.ans || {})[q] || {}).at !== ans[q].at)) m.upd = new Date().toISOString();   // 서버에 없는 풀이가 있으면 합친 것을 올린다
        delete m.pick; byTid[r.tid] = m; if (tStamp(m) > tStamp(s)) up.push(r.tid); return;
      }
      if (!l || tStamp(s) > tStamp(l)) {
        if (s.pick) { Object.keys(s.pick).forEach(i => { if (!pick[i]) { pick[i] = s.pick[i]; pickCh = true; } }); }
        const c = Object.assign({}, s); delete c.pick; byTid[r.tid] = c;
      }
    });
    const seen = new Set(rows.map(r => r.tid));
    local.forEach(t => { const r = rows.find(x => x.tid === t.id); if (!seen.has(t.id) || (r && tStamp(t) > tStamp(r.data || {}))) up.push(t.id); });
    const merged = Object.values(byTid).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-300);
    put('sc.tests', merged);
    if (pickCh) put('sc.pick', pick);
    if (up.length) await pushTests(up);
  }
  async function pullInk() {
    const rows = await all('user_ink', 'question_id,data'), seen = new Set();
    rows.forEach(r => {
      seen.add(r.question_id);
      const k = 'sc.ink.' + r.question_id, l = get(k, null), s = r.data || {};
      if (!l || (s.t || 0) > (l.t || 0)) put(k, s);
      else if ((l.t || 0) > (s.t || 0)) sendInk(r.question_id);
    });
    try { Object.keys(localStorage).filter(k => k.startsWith('sc.ink.') && !seen.has(k.slice(7))).forEach(k => sendInk(k.slice(7))); } catch (e) {}
  }
  async function sendInk(qid) {
    // 다 지운 필기도 빈 줄(s: [])로 올린다 — 그래야 다른 기기의 옛 필기가 되살아나지 않는다
    const d = get('sc.ink.' + qid, null);
    if (d && Array.isArray(d.s)) await sb.from('user_ink').upsert({ user_id: uid, question_id: qid, data: d, updated_at: new Date().toISOString() }, { onConflict: 'user_id,question_id' });
  }
  // 암기 노트(D-813): 노트 하나가 여러 문항에 연결 — sc.notes = {nid: {html, qids, t, title, del}} · 나중에 고친 쪽(t)이 이긴다
  async function pullNotes() {
    const rows = await all('user_notebooks', 'nid,data'), seen = new Set(), notes = get('sc.notes', {}); let ch = false;
    rows.forEach(r => {
      seen.add(r.nid);
      const l = notes[r.nid], s = r.data || {};
      if (!l || String(s.t || '') > String(l.t || '')) { notes[r.nid] = s; ch = true; }
      else if (String(l.t || '') > String(s.t || '')) sendNote(r.nid);
    });
    if (ch) put('sc.notes', notes);
    Object.keys(notes).filter(n => !seen.has(n)).forEach(n => sendNote(n));
  }
  async function sendNote(nid) {
    const d = get('sc.notes', {})[nid];
    if (d) await sb.from('user_notebooks').upsert({ user_id: uid, nid, data: d, updated_at: new Date().toISOString() }, { onConflict: 'user_id,nid' });
  }
  // 다른 기기에서 쓴 것을 앱으로 돌아올 때 다시 받는다(30초에 한 번까지)
  let lastPull = 0;
  async function refresh() {
    if (!uid || Date.now() - lastPull < 30000) return;
    lastPull = Date.now();
    try { await Promise.all([pullTests(), pullInk(), pullNotes()]); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });

  return {
    async init(id) { uid = id; forOwner(id); await sendAttempts(); await pull(); lastPull = Date.now(); try { await Promise.all([pullTests(), pullInk(), pullNotes()]); } catch (e) {} },
    note(nid) { if (uid) later('n' + nid, () => sendNote(nid).catch(() => {}), 800); },
    test(tid) { if (uid) later('t' + tid, () => pushTests([tid]).catch(() => {}), 800); },
    ink(qid) { if (uid) later('i' + qid, () => sendInk(qid).catch(() => {}), 1500); },
    refresh,
    attempt() { sendAttempts(); },
    cleared(qid) { const c = get('sc.cleared', {}); c[qid] = new Date().toISOString(); put('sc.cleared', c); },
    async set(k, s) {
      if (!KIND[k]) return;
      const now = new Set(s), old = marks[k];
      const add = [...now].filter(x => !old.has(x)), del = [...old].filter(x => !now.has(x));
      marks[k] = now;
      if (add.length) await sb.from('user_marks').upsert(add.map(q => ({ user_id: uid, question_id: q, kind: KIND[k] })), { onConflict: 'user_id,question_id,kind', ignoreDuplicates: true });
      if (del.length) await sb.from('user_marks').delete().eq('user_id', uid).eq('kind', KIND[k]).in('question_id', del);
    },
    async memo(qid, html) {
      if (html && html.replace(/<[^>]+>/g, '').trim()) await sb.from('user_notes').upsert({ user_id: uid, question_id: qid, html, updated_at: new Date().toISOString() });
      else await sb.from('user_notes').delete().eq('user_id', uid).eq('question_id', qid);
    },
    // 시험을 낸 뒤 오답노트 · 정답률을 바로 맞춘다
    async exams() { if (!uid) return; try { putExam(await all('attempts', 'question_id,picked,correct,marks,client_id,solved_at,set_id', 'solved_at')); } catch (e) {} },
    async stats(qid) { const { data } = await sb.rpc('question_stats', { p_id: qid }); return data; }
  };
})();
