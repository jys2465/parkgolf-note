/* v9.17 수첩 나누기: 수첩 보내기(회원 · 클럽 전체) · 받은 수첩(미리 보기 · 담기) · 코스 요청 · 내 수첩에서 지우기 */
(function () {
  'use strict';
  var LZ = window.LZ, S = LZ.S, $ = LZ.$, $$ = LZ.$$, esc = LZ.esc;
  var P = function (o) { return esc(JSON.stringify(o)); };
  function fresh() { LZ.cacheSet('courses2', null); try { LZ.cacheSet('courses:' + S.br, null); } catch (e) { /* 없으면 그만 */ } }
  function ago(t) { return LZ.ago ? LZ.ago(t) : ''; }
  function card(g, btns) {
    return '<div class="gf9">' + LZ.avatar(g) + '<div class="gb"><b>' + esc(g.name || '코스') + '</b><small>' + esc(g.nick) + (g.club ? ' · ' + esc(g.club) : '') + ' · ' + ago(g.at) + (g.n ? ' · ' + g.n + '홀' : '') + '</small>' + (btns ? '<div class="gx">' + btns + '</div>' : '') + '</div></div>';
  }
  var GL = null;
  function paint(root) {
    var d = GL, out = '';
    out += '<div class="hdr9">받은 수첩' + (d.inbox.length ? ' ' + d.inbox.length : '') + '</div>' + (d.inbox.length ? d.inbox.map(function (g) {
      return card(g, g.gone ? '<span class="muted">코스가 지워졌어요</span><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">지우기</button>'
        : g.took && g.cid ? '<button type="button" class="btn g sm" data-act="gfOpen" data-v=\'' + P({ id: g.cid }) + '\'>열기</button><button type="button" class="btn sm" data-act="gfOpen" data-v=\'' + P({ id: g.cid, play: 1 }) + '\'>플레이</button><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '" aria-label="지우기">지우기</button>'
        : '<button type="button" class="btn sm" data-act="gfTake" data-v="' + esc(g.id) + '">담기</button><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '" aria-label="지우기">지우기</button>');
    }).join('') : '<div class="empty">아직 받은 수첩이 없어요.<br><span class="muted">클럽 회원님이 수첩을 보내면 여기에 와요.</span></div>');
    if (d.asks.length) out += '<div class="hdr9">요청 온 코스 ' + d.asks.length + '</div>' + d.asks.map(function (g) {
      if (g.direct) return card(g, '<button type="button" class="btn sm" data-act="gfYes" data-v="' + esc(g.id) + '">수락 · 보내기</button><button type="button" class="btn g sm" data-act="gfNo" data-v="' + esc(g.id) + '">거절</button>');
      return card(g, (g.have ? '<button type="button" class="btn sm" data-act="gfAnswer" data-v="' + esc(g.id) + '">내 수첩 보내기</button>' : '<span class="muted">' + (g.cid ? '내 수첩에 기록이 없어요' : '그 코스를 열고 [수첩 보내기]') + '</span>') + '<button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">지우기</button>');
    }).join('');
    if (d.sent.length) out += '<div class="hdr9">내가 보낸 것 ' + d.sent.length + '</div>' + d.sent.map(function (g) {
      return '<div class="gf9 st"><div class="gb"><b>' + esc(g.name || '코스') + '</b><small>' + (g.kind === 'a' ? '코스 요청' : '수첩 보냄') + ' · ' + (g.club ? esc(g.club) + ' 전체' : '회원 1명') + ' · ' + ago(g.at) + '</small></div><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">지우기</button></div>';
    }).join('');
    root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + '<div class="wrap v8 gfs9">' + out + '</div>';
  }
  LZ.screens.gifts = {
    tab: 'courses',
    show: async function (p, root, alive) {
      if (GL) paint(root); else root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('giftList', {}); if (!alive()) return; GL = d; paint(root);
      if (S.me) S.me.gift = d.inbox.filter(function (g) { return !g.took && !g.gone; }).length;
    }
  };
  function after() { GL = null; fresh(); var n = LZ.cur().name; if (n === 'gifts' || n === 'chat' || n === 'courses') LZ.redraw(); }
  /** v9.34 묶음 한 번에 담기: 빈 칸만 채움(내가 적은 홀은 그대로) · 감사 인사는 한 번 */
  LZ.act.gfTakeAll = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v, mid = (LZ.cur().p || {}).mid || '';
    if (!(await LZ.confirm('수첩 ' + o.n + '개를 모두 담을까요?', '“' + o.name + '”' + (o.n > 1 ? ' 외 ' + (o.n - 1) + '개' : '') + ' · 내가 적은 홀은 그대로 두고 빈 칸만 채워요.', '모두 담기'))) return;
    try { var did = 0, left = o.n, g = 0; while (left > 0 && g++ < 20) { LZ.busy(true, '내 수첩에 담는 중 ' + did + ' / ' + o.n); var r = await LZ.api('giftTakeAll', { bid: o.bid, mid: mid, lim: 15 }, { retry: 0 }); did += r.did; left = r.left; if (!r.did) break; }
      LZ.busy(false); LZ.toast(did ? '수첩 ' + did + '개를 담았어요' : '담을 수첩이 없어요', 3500); after(); if (LZ.dropCourse) LZ.dropCourse(); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); after(); }
  };
  /** 담기: 내 기록이 이미 있으면 먼저 물어봐요 */
  LZ.act.gfTake = async function (el, id, mode, nine) {
    mode = mode === 'fill' || mode === 'over' ? mode : ''; nine = nine === 'mine' || nine === 'theirs' ? nine : '';   // 단추로 눌렀을 때 셋째 값은 누름 정보라서 버려요
    try {
      LZ.busy(true, '내 수첩에 담는 중…'); var r = await LZ.api('giftTake', mode ? { id: id, mode: mode } : nine ? { id: id, nine: nine } : { id: id }, { retry: 0 }); LZ.busy(false);
      if (r.need9) {   /* v9.35 같은 9홀을 이미 가진 새 코스(AB · CD 가 있는데 AD 를 받음) */
        LZ.sheet('<h2>같은 9홀을 이미 가지고 있어요</h2><p class="muted" style="margin-top:0">“' + esc(r.name) + '” · 내 수첩의 ' + r.sibs.map(function (x) { return '“' + esc(x) + '”'; }).join(' · ') + '와 같은 9홀</p><div class="snd9">' +
          '<button type="button" class="rec" data-act="gfNine" data-v=\'' + P({ id: id, k: 'mine' }) + '\'><b>내 정보로 만들기</b><span>내가 적은 9홀은 그대로 · 없는 홀만 받아요</span></button>' +
          '<button type="button" data-act="gfNine" data-v=\'' + P({ id: id, k: 'theirs' }) + '\'><b>받은 정보로 모두 바꾸기</b><span>' + esc(r.sibs.join(' · ')) + '의 같은 9홀도 함께 바뀌어요</span></button></div>');
        return;
      }
      if (r.need) {   /* v9.35 이미 있는 코스: 홀마다 비교가 먼저 · 빈 칸만 · 모두 바꾸기 */
        LZ.sheet('<h2>이미 내 수첩에 있어요</h2><p class="muted" style="margin-top:0">“' + esc(r.name) + '” · 내 기록 ' + r.have + '홀</p><div class="snd9">' +
          '<button type="button" class="rec" data-act="gfPick" data-v="' + esc(id) + '"><b>홀마다 비교해서 고르기</b><span>다른 곳만 보여 줘요 · 담을 것만 체크</span></button>' +
          '<button type="button" data-act="gfFill" data-v="' + esc(id) + '"><b>빈 칸만 채우기</b><span>내가 적은 홀은 그대로 둬요</span></button>' +
          '<button type="button" data-act="gfOver" data-v="' + esc(id) + '"><b>모두 바꾸기</b><span>받은 수첩으로 덮어써요</span></button></div>');
        return;
      }
      LZ.closeSheet(); if (S.me && S.me.gift > 0) S.me.gift--;
      if (mode || nine === 'theirs') {   /* 내 기록이 있던 코스: 바로 열고 8초 동안 되돌리기 */
        GL = null; fresh(); if (LZ.dropCourse) LZ.dropCourse(); var cid = r.cid; LZ.go('holes', { id: cid, fresh: 1 });
        LZ.undo('“' + r.name + '”에 ' + r.n + '홀을 담았어요', async function () { try { await LZ.api('giftUndo', { cid: cid }, { retry: 0 }); fresh(); if (LZ.dropCourse) LZ.dropCourse(); LZ.toast('담기 전으로 되돌렸어요', 3000); if (LZ.cur().name === 'holes') LZ.go('holes', { id: cid, fresh: 1 }, { replace: true }); } catch (e) { LZ.toast(LZ.errText(e), 4000); } }, 8000);
        return;
      }
      var go = await LZ.dialog({ title: '내 수첩에 담았어요', html: '<p>“' + esc(r.name) + '” · ' + (r.n ? r.n + '홀을 옮겼어요.' : '새로 옮길 홀은 없었어요.') + '</p><p class="muted">이제 내 수첩이에요. 줄을 눌러 내게 맞게 고쳐요.' + '</p>', buttons: [{ label: '수첩 열기', kind: 'y', value: 'go' }, { label: '닫기', kind: 'g', value: '' }] });
      GL = null; fresh(); if (go === 'go') LZ.go('holes', { id: r.cid }); else after();
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  /* v9.24 나에게 온 코스 요청: 수락하면 그분 수첩에 바로 담겨요 */
  LZ.act.gfYes = async function (el, id) { try { LZ.busy(true, '보내는 중…'); await LZ.api('giftAnswer', { id: id, ok: 1 }, { retry: 0 }); LZ.busy(false); LZ.toast('수첩을 보냈어요', 3000); after(); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); after(); } };
  LZ.act.gfNo = async function (el, id) { if (!(await LZ.confirm('요청을 거절할까요?', '', '거절'))) return; try { await LZ.api('giftAnswer', { id: id, ok: 0 }, { retry: 0 }); after(); } catch (e) { LZ.toast(LZ.errText(e), 4500); after(); } };
  LZ.act.gfOpen = function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; if (o.play) LZ.go('play', { id: o.id, hole: 0, auto: 1 }); else LZ.go('holes', { id: o.id }); };
  /* ───── v9.24 클럽 회원 수첩: (캡틴 · 매니저만) 접속 정보 · 가진 코스 · 내게 없는 코스 요청 · 파 거리 맞추기 ───── */
  var MB = null;
  function mbPaint(root) {
    var d = MB.d, f = MB.f, i = d.info, list = d.list.filter(function (x) { return f === 'lack' ? !x.mine : !!x.mine; });
    var cell = function (a, b) { return '<div><small>' + a + '</small><b>' + b + '</b></div>'; };
    root.innerHTML = LZ.hdr(d.nick, { back: true }) + '<div class="wrap v8 mb9">' +
      '<div class="card mbh9"><div class="mbp9">' + LZ.avatar(d, 'lg') + '<b>' + esc(d.nick) + '</b></div>' +
      (i ? '<div class="mbi9">' + cell('처음 가입', LZ.fmtDate(i.created)) + cell('마지막 접속', i.last ? LZ.fmtDate(i.last).slice(5) + ' ' + hm9(i.last) : '-') + cell('머문 시간', i.stay ? (i.stay >= 60 ? Math.floor(i.stay / 60) + '시간 ' + (i.stay % 60) + '분' : i.stay + '분') : '-') + '</div>' : '') +
      '<div class="mbb9"><button type="button" class="btn g" data-go="chat" data-p=\'' + P({ mid: LZ.dmMid(d.uid) }) + '\'>1:1 대화</button><button type="button" class="btn g" data-act="chatBook" data-v="' + esc(LZ.dmMid(d.uid)) + '">수첩 보내기</button></div>' + (d.std ? '<button type="button" class="btn" data-go="stdPull" data-p=\'' + P({ uid: d.uid, nick: d.nick }) + '\'>내 수첩과 한 번에 비교 (관리자)</button>' : '') + '</div>' +
      '<div class="hdr9">가진 코스 ' + d.n + '</div><div class="flt9" role="tablist"><button type="button" role="tab" class="' + (f === 'lack' ? 'on' : '') + '" aria-selected="' + (f === 'lack') + '" data-act="mbFlt" data-v="lack">내게 없음 <b>' + d.lack + '</b></button><button type="button" role="tab" class="' + (f === 'both' ? 'on' : '') + '" aria-selected="' + (f === 'both') + '" data-act="mbFlt" data-v="both">같이 가짐 <b>' + (d.n - d.lack) + '</b></button></div>' +
      (list.length ? '<div class="list">' + list.map(function (x) {
        var btn = !x.mine ? '<button type="button" class="btn sm' + (x.asked ? ' g' : '') + '" data-act="mbAsk" data-v="' + esc(x.id) + '"' + (x.asked ? ' disabled' : '') + '>' + (x.asked ? '요청함' : '요청') + '</button>' : '';
        return '<div class="li mbr9"><div class="t"><b>' + esc(x.name) + '</b><span class="su">' + x.n + '홀 적음</span></div>' + btn + '</div>';
      }).join('') + '</div>' : '<div class="empty">' + (f === 'lack' ? '내게 없는 코스가 없어요.' : '같이 가진 코스가 없어요.') + '</div>') + '</div>';
    LZ.fillImgs && LZ.fillImgs(root);
  }
  function hm9(t) { var x = new Date(Number(t)); return ('0' + x.getHours()).slice(-2) + ':' + ('0' + x.getMinutes()).slice(-2); }
  var MBS = {};
  LZ.screens.memberBook = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (!MB || MB.uid !== p.uid) { MB = { uid: p.uid, f: 'lack', d: null }; root.innerHTML = LZ.hdr(p.nick || '회원', { back: true }) + LZ.skeleton(5); } else if (MB.d) mbPaint(root);
      var d = await LZ.api('memberBook', { uid: p.uid }); if (!alive()) return; MB.d = d; if (!d.lack && MB.f === 'lack' && d.n) MB.f = 'both'; mbPaint(root);
    }
  };
  LZ.act.mbFlt = function (el, v) { if (MB) { MB.f = v; mbPaint($('#app')); } };
  LZ.act.mbAsk = async function (el, cid) { try { await LZ.api('giftAskTo', { uid: MB.uid, cid: cid }, { retry: 0 }); var x = MB.d.list.filter(function (y) { return y.id === cid; })[0]; if (x) x.asked = 1; fresh(); mbPaint($('#app')); LZ.toast('요청했어요 · 수락하면 내 수첩에 담겨요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };
  /* ───── v9.26 관리자: 코스 정리함(알려 온 곳 · 표준에 없는 코스 · 고친 기록) · 회원 수첩 한 번에 비교 ───── */
  var SH = null;
  function shPaint(root) {
    var d = SH, hole = function (i) { return (i > 8 ? '후반 ' : '') + (i % 9 + 1) + '홀'; };
    root.innerHTML = LZ.hdr('코스 정리함', { back: true }) + '<div class="wrap v8 sh9">' + (d.on ? '' : '<div class="card"><b>아직 표준이 켜지지 않았어요</b><span class="su">관리자 설정에서 “관리자로 쓸 내 회원 계정”을 정하면 그 수첩이 표준이 돼요.</span></div>') +
      '<div class="shk9"><div><b>' + d.std + '</b><small>표준 코스</small></div><div><b class="' + (d.reps.length ? 'r' : '') + '">' + d.reps.length + '</b><small>알려 온 곳</small></div><div><b class="' + (d.news.length ? 'r' : '') + '">' + d.news.length + '</b><small>표준에 없는 코스</small></div></div>' +
      (d.on ? '<button type="button" class="btn o shw9" data-go="clubBook">' + LZ.ic('search') + '모든 회원 수첩에서 코스 찾아 비교</button>' : '') +
      (d.reps.length ? '<div class="hdr9">알려 온 곳</div>' + d.reps.map(function (r) { return '<div class="card shc9"><b>' + esc(r.cname) + '</b><span class="su">' + esc(r.nick) + ' · ' + LZ.ago(r.at) + '</span>' + (r.name ? '<span class="shv9">이름 → <b>' + esc(r.name) + '</b></span>' : '') + (r.i >= 0 ? '<span class="shv9">' + hole(r.i) + ' 파' + (+(r.cur || [])[0] || '–') + ' · ' + (+(r.cur || [])[1] ? LZ.fmtM(r.cur[1]) + 'm' : '–') + ' → <b>파' + (r.par || +(r.cur || [])[0] || '–') + ' · ' + (r.m ? LZ.fmtM(r.m) : (+(r.cur || [])[1] ? LZ.fmtM(r.cur[1]) : '–')) + 'm</b></span>' : '') + '<div class="shb9"><button type="button" class="btn sm" data-act="shRep" data-v=\'' + P({ id: r.id, ok: 1 }) + '\'>이대로 고치기</button><button type="button" class="btn g sm" data-act="shRep" data-v=\'' + P({ id: r.id, ok: 0 }) + '\'>지우기</button></div></div>'; }).join('') : '') +
      (d.news.length ? '<div class="hdr9">표준에 없는 코스</div>' + d.news.map(function (c) { return '<div class="card shc9"><b>' + esc(c.name) + '</b><span class="su">' + esc(c.nick || '') + ' 등록 · 파 · 거리 ' + c.info + '홀 · 쓰는 회원 ' + c.n + '명</span>' + (c.left >= 0 ? '<span class="pill ' + (c.left <= 7 ? 'off9' : 'wtp9') + ' dl9">' + (c.left ? c.left + '일 뒤 자동 삭제' : '곧 자동 삭제') + ' · 18홀 파 · 거리를 채우면 남아요</span>' : '') + '<div class="shb9"><button type="button" class="btn sm" data-go="stdCheck" data-p=\'' + P({ cid: c.id }) + '\'>표준 검사</button></div></div>'; }).join('') : '') +
      ((d.pairs || []).length ? '<div class="hdr9">같은 코스로 보이는 표준 <span>' + d.pairs.length + '</span></div>' + d.pairs.map(function (x) { return '<div class="card shc9"><b>' + esc(x.an) + '</b><span class="shv9">↔ <b>' + esc(x.bn) + '</b></span><span class="su">파 · 거리 ' + x.both + '홀 중 ' + x.same + '홀 같음</span><div class="shb9"><button type="button" class="btn sm" data-go="stdCheck" data-p=\'' + P({ cid: x.a, b: x.b }) + '\'>표준 검사</button></div></div>'; }).join('') : '') +
      ((d.undo || []).length ? '<div class="hdr9">되돌릴 수 있는 일 <span>7일 안</span></div>' + d.undo.map(function (x) { return '<div class="card shc9 und9"><b>' + esc(x.label) + '</b><span class="su">' + (x.kind === 'del' ? '강제 삭제' : '합치기') + ' · ' + LZ.ago(x.at) + ' · ' + x.left + '일 남음</span><div class="shb9"><button type="button" class="btn g sm" data-act="shUndo" data-v=\'' + P({ id: x.id, label: x.label, kind: x.kind }) + '\'>되돌리기</button></div></div>'; }).join('') : '') +
      (d.logs.length ? '<div class="hdr9">고친 기록</div><div class="list">' + d.logs.map(function (l) { return '<div class="li"><div class="t"><b style="font-weight:500;word-break:break-all">' + esc(l.info) + '</b><span class="su">' + esc(l.act) + ' · ' + esc(LZ.fmtDate(l.ts)) + '</span></div></div>'; }).join('') + '</div>' : '') +
      (!d.reps.length && !d.news.length && !d.logs.length ? '<div class="empty">확인할 것이 없어요.</div>' : '') + '</div>';
  }
  LZ.screens.stdHub = { tab: 'me', show: async function (p, root, alive) {
    if (SH) shPaint(root); else root.innerHTML = LZ.hdr('코스 정리함', { back: true }) + LZ.skeleton(5);
    var d = await LZ.api('stdHub', {}, { retry: 0 }); if (!alive()) return;
    if (!d.on && d.own) {   /* v9.26.2 표준 켜기는 여기서 한 번(평소 요청에서는 하지 않음) */
      try { LZ.busy(true, '표준 맞추는 중…'); await LZ.api('stdDo', { k: 'on' }, { retry: 0, timeout: 90000 }); d = await LZ.api('stdHub', {}, { retry: 0 }); } catch (e) { LZ.toast(LZ.errText(e), 6000); }
      LZ.busy(false); if (!alive()) return;
    }
    if (d.on && d.auto && d.auto.length) {   /* "파크골프장"만 빠진 같은 이름: 하나씩 합침 */
      var n = 0;
      try { for (var i = 0; i < d.auto.length; i++) { LZ.busy(true, '같은 이름 합치는 중 ' + (i + 1) + ' / ' + d.auto.length); await LZ.api('stdDo', { k: 'merge', from: d.auto[i].from, to: d.auto[i].to }, { retry: 0, timeout: 90000 }); n++; if (!alive()) break; } } catch (e) { LZ.toast(LZ.errText(e), 6000); }
      LZ.busy(false); if (n) { fresh(); if (LZ.dropCourse) LZ.dropCourse(); try { d = await LZ.api('stdHub', {}, { retry: 0 }); } catch (e2) { /* 아래 그대로 */ } } if (!alive()) return;
    }
    SH = d; shPaint(root);
  } };
  function shAfter() { SH = null; fresh(); if (LZ.dropCourse) LZ.dropCourse(); if (LZ.cur().name === 'stdHub') LZ.redraw(); }
  LZ.act.shRep = async function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; try { await LZ.api('stdDo', { k: 'rep', id: o.id, ok: o.ok }, { retry: 0 }); LZ.toast(o.ok ? '고쳤어요 · 모든 회원에게 바뀌어요' : '지웠어요', 3000); shAfter(); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };
  /* v9.26.2 표준으로 올리기: 표준 이름 + 비슷한 기존 이름을 모두 보여 주고, 체크한 코스를 그 이름 하나로 */
  LZ.act.shUndo = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v;
    if (!(await LZ.confirm('되돌릴까요?', '“' + o.label + '” · ' + (o.kind === 'del' ? '지운 코스와 회원 기록이 다시 생겨요.' : '합치기 전의 두 코스로 돌아가요. 그 뒤 남은 코스의 이름 · 파 · 거리를 고친 것은 합치기 전 값이 돼요.'), '되돌리기'))) return;
    try { LZ.busy(true, '되돌리는 중…'); var r = await LZ.api('stdUndo', { id: o.id }, { retry: 0, timeout: 60000 }); LZ.busy(false); LZ.toast('“' + r.name + '”을 되돌렸어요', 3500); shAfter(); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); shAfter(); }
  };
  /* ───── v9.36 표준 검사: 비슷한 코스와 홀마다 파 · 거리를 견줌 → 합치기(고른 값) · 새 이름으로 표준 등록 · 강제 삭제 ───── */
  var SC = null;
  function scH(h) { return h ? '파' + (h[0] || '–') + ' · ' + (h[1] ? LZ.fmtM(h[1]) + 'm' : '–') : '없음'; }
  function scHole(i) { return (i > 8 ? '후' : '') + (i % 9 + 1) + '홀'; }
  function scBar(same, both) { return '<div class="scb9"><i><em style="width:' + (both ? Math.round(same / 18 * 100) : 0) + '%"></em></i><b>' + (both ? both + '홀 중 ' + same + '홀 같음' : '견줄 파 · 거리가 없어요') + '</b></div>'; }
  function scHalf(hs, an, bn) { return (hs || []).filter(function (h) { return h.same >= 7; }).map(function (h) { return '<span class="pill wtp9 sch9">' + (h.a ? '후반' : '전반') + ' = ' + esc(bn || '상대') + ' ' + (h.b ? '후반' : '전반') + ' · 9홀 중 ' + h.same + '홀 같음</span>'; }).join(''); }
  function scCard(x, tag) { return '<div class="card scc9"><small>' + tag + (x.std ? ' · <em>표준</em>' : '') + '</small><b>' + esc(x.name) + '</b><span class="su">' + (x.nick ? esc(x.nick) + ' 등록 · ' : '') + '파 · 거리 ' + x.info + '/18 · 쓰는 회원 ' + x.users + '명</span></div>'; }
  function scPaint(root) {
    root = root || $('#app'); var d = SC.d, a = d.a, out = '';
    if (d.b) {   /* 두 코스 견주기 */
      var keep = SC.keep, from = SC.from, nPick = Object.keys(SC.pick).length;
      out += scCard(keep, '남는 코스') + scCard(from, '합쳐지는 코스') + '<div class="card scs9">' + scBar(d.same, d.both) + (d.both && d.same >= d.both - 2 ? '' : scHalf(SC.half, '', '상대')) + '</div>';
      if (d.both && d.same < d.both - 6 && !(SC.half || []).some(function (h) { return h.same >= 8 && h.a === h.b; })) out += '<p class="scw9">다른 홀이 많아요. 같은 코스가 맞는지 한 번 더 봐 주세요.</p>';
      if (!d.both) out += '<p class="scw9">파 · 거리가 비어 있어 내용으로는 견줄 수 없어요.</p>';
      out += '<div class="sdh9">남길 이름</div><div class="seg scn9" role="group" aria-label="남길 이름"><button type="button" class="' + (SC.name === 'keep' ? 'on' : '') + '" data-act="scName" data-v="keep" aria-pressed="' + (SC.name === 'keep') + '">' + esc(keep.name) + '</button><button type="button" class="' + (SC.name === 'from' ? 'on' : '') + '" data-act="scName" data-v="from" aria-pressed="' + (SC.name === 'from') + '">' + esc(from.name) + '</button></div>';
      if (SC.diff.length) out += '<div class="sdh9">다른 홀 ' + SC.diff.length + '곳 <span>남길 값을 눌러 주세요</span></div><div class="card spc9"><div class="idh9"><span></span><span>남는 코스</span><span>합쳐지는 코스</span></div>' + SC.diff.map(function (x) { var on = !!SC.pick[x.i]; return '<div class="idr9"><b>' + scHole(x.i) + '<small>파 · 거리</small></b><button type="button" class="' + (on ? '' : 'on') + '" aria-pressed="' + !on + '" data-act="scPick" data-v="' + x.i + '|0"' + (x.k ? '' : ' disabled') + '>' + scH(x.k) + '</button><button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-act="scPick" data-v="' + x.i + '|1"' + (x.f ? '' : ' disabled') + '>' + scH(x.f) + '</button></div>'; }).join('') + '</div>';
      else out += '<div class="empty">파 · 거리가 다른 홀이 없어요.</div>';
      out += '<p class="muted scm9">회원마다 적은 방향 · 볼스피드 · 특이사항은 그대로 옮겨져요. 두 코스를 모두 적은 회원은 다른 홀을 직접 골라요. 7일 안에 되돌릴 수 있어요.</p>';
      root.innerHTML = LZ.hdr('표준 검사', { back: true }) + '<div class="wrap v8 sck9">' + out + '</div><div class="v9foot"><button type="button" class="btn" data-act="scMerge">' + (nPick ? '고른 값으로 합치기' : '합치기') + '</button></div>';
      return;
    }
    out += scCard(a, '검사할 코스');
    out += '<div class="sdh9">같은 코스일 수 있는 코스 <span>' + d.cand.length + '</span></div>' + (d.cand.length ? d.cand.map(function (x) { return '<button type="button" class="card scr9" data-go="stdCheck" data-p=\'' + P({ cid: a.id, b: x.id }) + '\'><span class="t"><b>' + esc(x.name) + (x.std ? '<em class="pill on9">표준</em>' : '') + '</b>' + scBar(x.same, x.both) + (x.both && x.same >= x.both - 2 ? '' : scHalf(x.half, a.name, '이 코스')) + '</span>' + LZ.ic('chev') + '</button>'; }).join('') : '<div class="empty">비슷한 이름이나 같은 파 · 거리의 코스가 없어요.</div>');
    out += '<div class="sdh9">이 코스를</div><div class="sca9">' + (a.std ? '' : '<button type="button" class="btn" data-act="scNew">' + (d.cand.length ? '다른 코스예요 · 새 표준으로 등록' : '새 표준으로 등록') + '</button>') + '<button type="button" class="btn g dng9" data-act="scDel">강제 삭제</button></div>';
    root.innerHTML = LZ.hdr('표준 검사', { back: true }) + '<div class="wrap v8 sck9">' + out + '</div>';
  }
  LZ.screens.stdCheck = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('표준 검사', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('stdCheck', p.b ? { cid: p.cid, b: p.b } : { cid: p.cid }, { retry: 0 }); if (!alive()) return;
      SC = { d: d, pick: {}, name: 'keep' };
      if (d.b) {   /* 남는 쪽: 표준인 코스(둘 다 표준이거나 둘 다 아니면 견줄 상대) */
        var swap = d.a.std && !d.b.std; SC.keep = swap ? d.a : d.b; SC.from = swap ? d.b : d.a;
        SC.diff = d.diff.map(function (x) { return { i: x.i, k: swap ? x.a : x.b, f: swap ? x.b : x.a }; }); SC.half = (d.half || []).map(function (h) { return swap ? h : { a: h.b, b: h.a, same: h.same, both: h.both }; });
      }
      scPaint(root);
    }
  };
  LZ.act.scPick = function (el, v) { var a = String(v).split('|'); if (a[1] === '1') SC.pick[a[0]] = 1; else delete SC.pick[a[0]]; var y = LZ.sy(); scPaint(); LZ.sto(y); };
  LZ.act.scName = function (el, v) { SC.name = v === 'from' ? 'from' : 'keep'; var y = LZ.sy(); scPaint(); LZ.sto(y); };
  LZ.act.scMerge = async function () {
    if (!SC || !SC.d.b) return; var nm = SC.name === 'from' ? SC.from.name : SC.keep.name, picks = Object.keys(SC.pick).map(Number), us = SC.from.users;
    if (!(await LZ.confirm('“' + nm + '” 하나로 합칠까요?', '“' + SC.from.name + '”은 없어지고 쓰던 회원 ' + us + '명의 기록이 옮겨져요.' + (picks.length ? ' 고른 ' + picks.length + '홀은 합쳐지는 코스의 파 · 거리로 바뀌어요.' : '') + ' 7일 안에 되돌릴 수 있어요.', '합치기'))) return;
    try { LZ.busy(true, '합치는 중…'); var r = await LZ.api('stdCheckDo', { k: 'merge', from: SC.from.id, to: SC.keep.id, pick: picks, keep: SC.name === 'from' ? 'from' : '' }, { retry: 0, timeout: 90000 }); LZ.busy(false); SH = null; fresh(); if (LZ.dropCourse) LZ.dropCourse();
      LZ.toast('“' + r.name + '”로 합쳤어요' + (r.conf ? ' · 회원 ' + r.conf + '명은 다른 홀을 직접 골라요' : '') + ' · 7일 안에 되돌릴 수 있어요', 5000); LZ.go('stdHub', {}, { replace: true }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.scNew = function () {
    if (!SC) return; var a = SC.d.a;
    LZ.sheet('<h2>새 표준으로 등록</h2><p class="muted" style="margin-top:0">이름을 확인해 주세요 · 모든 회원에게 이 이름으로 보여요</p><label class="srch9 big9s"><input type="text" id="scNm" value="' + esc(a.name) + '" maxlength="30" aria-label="표준 코스 이름" autocomplete="off"></label><button type="button" class="btn" data-act="scNewGo">표준으로 등록</button>');
  };
  LZ.act.scNewGo = async function () {
    var a = SC.d.a, nm = ($('#scNm') || {}).value || a.name;
    try { LZ.busy(true, '등록 중…'); var r = await LZ.api('stdDo', { k: 'up', cid: a.id, name: nm }, { retry: 0, timeout: 60000 }); LZ.busy(false); LZ.closeSheet(); SH = null; fresh(); if (LZ.dropCourse) LZ.dropCourse(); LZ.toast('“' + r.name + '”이 표준이 됐어요' + (r.merged ? ' · 같은 이름의 코스에 합침' : '') + (r.fill ? ' · ' + r.from + ' 기록 ' + r.fill + '홀 가져옴' : ''), 4500); LZ.go('stdHub', {}, { replace: true }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.scDel = async function () {
    if (!SC) return; var a = SC.d.a;
    if (!(await LZ.confirm('“' + a.name + '”을 지울까요?', '쓰는 회원 ' + a.users + '명의 수첩에서 이 코스와 기록이 사라지고 알림이 가요. 7일 안에 되돌릴 수 있어요.', '강제 삭제'))) return;
    try { LZ.busy(true, '지우는 중…'); await LZ.api('stdCheckDo', { k: 'del', cid: a.id }, { retry: 0, timeout: 60000 }); LZ.busy(false); SH = null; fresh(); if (LZ.dropCourse) LZ.dropCourse(); LZ.toast('지웠어요 · 7일 안에 정리함에서 되돌릴 수 있어요', 4500); LZ.go('stdHub', {}, { replace: true }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  var UP = null;
  LZ.act.shUp = function (el, v) {
    var c = ((SH && SH.news) || []).filter(function (x) { return x.id === String(v); })[0]; if (!c) return;
    UP = { c: c, on: {} }; c.sim.forEach(function (x) { if (x.same) UP.on[x.id] = 1; });
    LZ.sheet('<div id="upsheet"><h2>표준으로 올리기</h2><label class="lb" for="upNm">표준 이름</label><input type="text" id="upNm" class="nosp9" maxlength="30" value="' + esc(c.name) + '">' +
      (c.sim.length ? '<div class="hdr9">같은 코스에 체크</div><div class="upl9">' + c.sim.map(function (x) { return '<div class="upr9"><label><input type="checkbox" data-up="' + esc(x.id) + '"' + (UP.on[x.id] ? ' checked' : '') + '><b>' + esc(x.name) + '</b>' + (x.std ? '<span class="pill">표준</span>' : '') + '</label><button type="button" class="btn g sm" data-act="upUse" data-v="' + esc(x.id) + '">이 이름</button></div>'; }).join('') + '</div>' : '') +
      '<button type="button" class="btn" data-act="upGo">올리기</button></div>');
  };
  LZ.act.upUse = function (el, v) { if (!UP) return; var x = UP.c.sim.filter(function (y) { return y.id === String(v); })[0], inp = $('#upNm'), cb = document.querySelector('#upsheet input[data-up="' + String(v) + '"]'); if (x && inp) inp.value = x.name; if (cb) cb.checked = true; };
  LZ.act.upGo = async function () {
    if (!UP) return; var c = UP.c, nm = String(($('#upNm') || {}).value || c.name).replace(/\s+/g, '') || c.name, ids = [].map.call(document.querySelectorAll('#upsheet input[data-up]:checked'), function (x) { return x.getAttribute('data-up'); });
    if (ids.length && !(await LZ.confirm('“' + nm + '” 하나로 합칠까요?', '체크한 ' + ids.length + '개 코스가 이 이름으로 바뀌고 되돌릴 수 없어요. 회원의 볼스피드 · 특이사항은 그대로 옮겨져요.', '올리기'))) return;
    var done = 0;
    try {
      LZ.busy(true, '올리는 중…'); var r = await LZ.api('stdDo', { k: 'up', cid: c.id, name: nm }, { retry: 0, timeout: 90000 });
      ids = ids.filter(function (id) { return id !== r.id; });
      for (var i = 0; i < ids.length; i++) { LZ.busy(true, '합치는 중 ' + (i + 1) + ' / ' + ids.length); await LZ.api('stdDo', { k: 'merge', from: ids[i], to: r.id }, { retry: 0, timeout: 90000 }); done++; }
      LZ.busy(false); LZ.closeSheet(); UP = null; LZ.toast('“' + r.name + '”이 표준이 됐어요' + (done ? ' · ' + done + '개 합침' : '') + (r.fill ? ' · ' + r.from + ' 기록 ' + r.fill + '홀 가져옴' : ''), 4500); shAfter();
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 6000); if (done) { LZ.closeSheet(); UP = null; shAfter(); } }
  };
  LZ.act.shMerge = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v; if (!(await LZ.confirm('같은 코스로 합칠까요?', '“' + o.a + '” → “' + o.b + '”. 회원의 볼스피드 · 특이사항은 그대로 옮겨지고 되돌릴 수 없어요.', '합치기'))) return;
    try { LZ.busy(true, '합치는 중…'); await LZ.api('stdDo', { k: 'merge', from: o.from, to: o.to }, { retry: 0 }); LZ.busy(false); LZ.toast('합쳤어요', 3000); shAfter(); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  var SP = null;
  function spPaint(root) {
    var d = SP.d, n = Object.keys(SP.on).length, lab = function (x) { return x.k === 'c' ? '전체' : (x.i > 8 ? '후' : '') + (x.i % 9 + 1) + '홀'; }, kind = { i: '파 · 거리', r: '방향 · 볼스피드', o: '특이사항', c: '특이사항' };
    var adds = d.list.filter(function (x) { return x.add; }), diffs = d.list.filter(function (x) { return x.diff; });
    root.innerHTML = LZ.hdr('한 번에 비교', { back: true }) + '<div class="wrap v8 sp9"><h1 class="ctn9">' + esc(d.nick) + '</h1><p class="cbn9">내 수첩에 없는 코스 ' + adds.length + '개 · 다른 칸 ' + d.diffs + '칸</p>' +
      (adds.length ? '<div class="hdr9">내 수첩에 없는 코스</div><div class="list">' + adds.map(function (x) { return '<div class="li mbr9"><div class="t"><b>' + esc(x.name) + '</b><span class="su">' + x.n + '홀 적음</span></div><button type="button" class="btn sm" data-act="spAdd" data-v="' + esc(x.cid) + '">가져오기</button></div>'; }).join('') + '</div>' : '') +
      diffs.map(function (c) { return '<div class="hdr9">' + esc(c.name) + '</div><div class="card spc9"><div class="idh9"><span></span><span>내 수첩</span><span>' + esc(d.nick) + '</span></div>' + c.diff.map(function (x) { var key = c.cid + '|' + (x.k === 'c' ? 'c' : x.k + ':' + x.i), on = !!SP.on[key]; return '<div class="idr9"><b>' + lab(x) + '<small>' + kind[x.k] + '</small></b><button type="button" class="' + (on ? '' : 'on') + '" aria-pressed="' + !on + '" data-act="spPick" data-v="' + esc(key) + '|0">' + esc(x.me) + '</button><button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-act="spPick" data-v="' + esc(key) + '|1">' + esc(x.ot) + '</button></div>'; }).join('') + '</div>'; }).join('') +
      (!d.list.length ? '<div class="empty">다른 곳이 없어요.</div>' : '') + '</div>' + (diffs.length ? '<div class="v9foot"><button type="button" class="btn" data-act="spGo"' + (n ? '' : ' disabled') + '>' + (n ? '고른 ' + n + '칸 저장' : '바꿀 칸을 눌러 주세요') + '</button></div>' : '');
  }
  LZ.screens.stdPull = { tab: 'home', show: async function (p, root, alive) { root.innerHTML = LZ.hdr('한 번에 비교', { back: true }) + LZ.skeleton(5); var d = await LZ.api('stdPull', p.cid ? { uid: p.uid, cid: p.cid } : { uid: p.uid }, { retry: 0 }); if (!alive()) return; SP = { uid: p.uid, d: d, on: {} }; spPaint(root); } };
  LZ.act.spPick = function (el, v) { var a = String(v).split('|'), key = a[0] + '|' + a[1]; if (a[2] === '1') SP.on[key] = 1; else delete SP.on[key]; var y = LZ.sy(); spPaint($('#app')); LZ.sto(y); };
  LZ.act.spAdd = async function (el, cid) { try { LZ.busy(true, '가져오는 중…'); await LZ.api('stdTake', { uid: SP.uid, cid: cid, add: 1 }, { retry: 0 }); LZ.busy(false); LZ.toast('내 수첩에 가져왔어요 · 표준 코스가 됐어요', 3500); fresh(); MB = null; LZ.redraw(); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); } };
  LZ.act.spGo = async function () {
    var by = {}; Object.keys(SP.on).forEach(function (k) { var a = k.split('|'); (by[a[0]] = by[a[0]] || []).push(a[1]); }); var n = 0;
    try { LZ.busy(true, '저장 중…'); for (var cid in by) { var r = await LZ.api('stdTake', { uid: SP.uid, cid: cid, take: by[cid] }, { retry: 0 }); n += r.n; } LZ.busy(false); LZ.toast(n + '칸을 바꿨어요', 3000); fresh(); if (LZ.dropCourse) LZ.dropCourse(); LZ.redraw(); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.gfNine = async function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet(); if (o.k === 'theirs' && !(await LZ.confirm('받은 정보로 모두 바꿀까요?', '같은 9홀을 쓰는 내 다른 코스도 함께 바뀌어요.', '모두 바꾸기'))) return; return LZ.act.gfTake(el, o.id, '', o.k); };
  LZ.act.gfFill = function (el, id) { LZ.closeSheet(); return LZ.act.gfTake(el, id, 'fill'); };
  LZ.act.gfOver = async function (el, id) { LZ.closeSheet(); if (!(await LZ.confirm('모두 바꿀까요?', '받은 수첩에 적힌 홀은 내 기록을 덮어써요. 담은 뒤 8초 동안 되돌릴 수 있어요.', '모두 바꾸기'))) return; return LZ.act.gfTake(el, id, 'over'); };
  LZ.act.gfPick = function (el, id) { LZ.closeSheet(); LZ.go('giftCmp', { id: id }); };
  /* ───── v9.20 비교해서 담기: 다른 곳만 보여 주고(모두 체크), 고른 것만 담아요 ───── */
  var GC = null;
  function nl(t) { return String(t || '').split('\n').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function recTxt(x) { return x && x.r ? LZ.refTxt(x) + ' ' + LZ.lrPlain(x) + ' · ' + x.p : '안 적음'; }
  function hTxt(h) { return h && (+h[0] || +h[1]) ? '파 ' + (+h[0] || '–') + (+h[1] ? ' · ' + LZ.fmtM(+h[1]) + 'm' : '') : '없음'; }
  function gcBuild(d) {
    var rows = [], n = d.holes.length, df = [];
    for (var i = 0; i < n; i++) {
      var th = d.holes[i] || [0, 0], mh = d.my.holes[i] || [0, 0], tr = d.recs[i] || {}, mr = d.my.recs[i] || {}, it = [];
      if (!d.std && (+th[0] || +th[1]) && (+th[0] !== +mh[0] || +th[1] !== +mh[1])) it.push({ k: 'i' + i, t: '파 · 거리', a: hTxt(mh), b: hTxt(th) });
      if (tr.r && (!mr.r || tr.r !== mr.r || (tr.r === 'u' && tr.t !== mr.t) || (tr.n | 0) !== (mr.n | 0) || ((tr.n | 0) && tr.d !== mr.d) || +tr.p !== +mr.p)) { var dv = mr.r ? Math.round((+tr.p - +mr.p) * 10) / 10 : 0; it.push({ k: 'r' + i, t: '방향 · 볼스피드', a: recTxt(mr), b: recTxt(tr), x: dv ? '볼스피드 ' + (dv > 0 ? '+' : '') + dv : '' }); }
      if (tr.r && mr.r) df.push(+tr.p - +mr.p);
      var ml = nl(mr.o), add = nl(tr.o).filter(function (l) { return ml.indexOf(l) < 0; });
      if (add.length) { var room = 3 - ml.length; it.push({ k: 'o' + i, t: '특이사항', a: ml.length ? ml.join(' / ') : '없음', b: '+ ' + add.slice(0, Math.max(room, 0) || add.length).join(' / '), full: room <= 0, x: room > 0 && add.length > room ? room + '줄만 들어가요' : '' }); }
      if (it.length) rows.push({ i: i, it: it });
    }
    df.sort(function (a, b) { return a - b; }); var med = df.length >= 3 ? df[Math.floor(df.length / 2)] : 0; med = Math.round(med * 2) / 2;
    return { rows: rows, cn: d.cn && d.cn.theirs && d.cn.theirs !== d.cn.mine ? { a: d.cn.mine || '없음', b: d.cn.theirs } : null, nameDiff: !d.std && !d.gift.sys && d.gift.name && d.gift.name !== d.my.name, med: med, both: df.length };
  }
  function gcCount() { return Object.keys(GC.on).length; }
  function gcPaint(root) {
    root = root || $('#app'); var d = GC.d, b = GC.b, n = gcCount(), tot = b.rows.reduce(function (t, r) { return t + r.it.filter(function (x) { return !x.full; }).length; }, 0) + (b.nameDiff ? 1 : 0) + (b.cn ? 1 : 0);
    var ck = function (k, dis) { var on = !!GC.on[k]; return '<button type="button" class="gck9' + (on ? ' on' : '') + '" data-act="gcTgl" data-v="' + k + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') + ' aria-label="고르기"></button>'; };
    var line = function (x) { return '<div class="gcl9' + (x.full ? ' full' : '') + '">' + ck(x.k, x.full) + '<div class="gcb9"><small>' + x.t + (x.x ? ' <em>' + esc(x.x) + '</em>' : '') + (x.full ? ' <em class="r">내 특이사항이 세 줄이라 못 담아요</em>' : '') + '</small><div class="gcv9"><span class="a">' + esc(x.a) + '</span><i>→</i><span class="b">' + esc(x.b) + '</span></div></div></div>'; };
    var body = '';
    if (b.nameDiff) body += '<div class="gch9"><b>이름</b></div>' + line({ k: 'n', t: '코스 이름', a: d.my.name, b: d.gift.name });
    if (b.cn) body += '<div class="gch9"><b>코스 전체</b></div>' + line({ k: 'c', t: '코스 전체 특이사항', a: b.cn.a, b: b.cn.b });
    b.rows.forEach(function (r) { body += '<div class="gch9"><b>' + (d.holes.length === 18 ? (r.i < 9 ? '전반 ' : '후반 ') : '') + (r.i % 9 + 1) + '홀</b></div>' + r.it.map(line).join(''); });
    var offBox = b.med ? '<button type="button" class="gco9' + (GC.off ? ' on' : '') + '" data-act="gcOff" aria-pressed="' + !!GC.off + '"><span class="gck9' + (GC.off ? ' on' : '') + '"></span><span><b>볼스피드 기준 맞추기</b><small>보낸 분이 나보다 보통 ' + (b.med > 0 ? '+' : '') + b.med + ' · 켜면 ' + (b.med > 0 ? '−' : '+') + Math.abs(b.med) + ' 해서 담아요</small></span></button>' : '';
    root.innerHTML = LZ.hdr('비교해서 담기', { back: true }) + '<div class="wrap v8 gcs9"><h1 class="ctn9">' + esc(d.my.name) + '</h1><p class="muted">' + (d.gift.sys ? '합치기 전 “' + esc(d.gift.name) + '”의 내 기록과' : esc(d.gift.nick) + '님 수첩과') + ' <b>다른 곳 ' + tot + '개</b> · 담을 것만 체크해 두세요</p>' +
      (tot ? '<div class="gcq9"><button type="button" data-act="gfFill" data-v="' + esc(GC.id) + '"><b>빈 칸만 채우기</b><span>내 것은 그대로</span></button><button type="button" data-act="gfOver" data-v="' + esc(GC.id) + '"><b>모두 바꾸기</b><span>받은 것으로</span></button></div><div class="sdh9">홀마다 골라 담기</div>' : '') +
      (tot ? '<div class="gct9"><span>' + (d.gift.sys ? '지금 것 → 합치기 전 것' : '내 것 → 받은 것') + '</span><button type="button" class="sm2" data-act="gcAll">' + (n >= tot ? '모두 풀기' : '모두 고르기') + '</button></div>' + offBox + body : '<div class="empty">다른 곳이 없어요.<br><span class="muted">내 수첩과 같아요.</span></div>') +
      '</div><div class="v9foot"><button type="button" class="btn" data-act="gcGo"' + (n ? '' : ' disabled') + '>' + (n ? '고른 ' + n + '개 담기' : (tot ? '담을 것을 골라 주세요' : '담을 것이 없어요')) + '</button></div>';
  }
  LZ.screens.giftCmp = {
    tab: 'courses',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('비교해서 담기', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('giftGet', { id: p.id }); if (!alive()) return;
      GC = { id: p.id, d: d, b: gcBuild(d), on: {}, off: 0 };
      if (GC.b.nameDiff) GC.on.n = 1; if (GC.b.cn) GC.on.c = 1; GC.b.rows.forEach(function (r) { r.it.forEach(function (x) { if (!x.full) GC.on[x.k] = 1; }); });
      gcPaint(root);
    }
  };
  LZ.act.gcTgl = function (el, k) { if (GC.on[k]) delete GC.on[k]; else GC.on[k] = 1; var y = LZ.sy(); gcPaint(); LZ.sto(y); };
  LZ.act.gcOff = function () { GC.off = GC.off ? 0 : -GC.b.med; var y = LZ.sy(); gcPaint(); LZ.sto(y); };
  LZ.act.gcAll = function () { var all = {}; if (GC.b.nameDiff) all.n = 1; if (GC.b.cn) all.c = 1; GC.b.rows.forEach(function (r) { r.it.forEach(function (x) { if (!x.full) all[x.k] = 1; }); }); GC.on = gcCount() >= Object.keys(all).length ? {} : all; var y = LZ.sy(); gcPaint(); LZ.sto(y); };
  LZ.act.gcGo = async function () {
    var ks = Object.keys(GC.on), pick = function (c) { return ks.filter(function (k) { return k.charAt(0) === c; }).map(function (k) { return +k.slice(1); }); }; if (!ks.length) return;
    try {
      LZ.busy(true, '내 수첩에 담는 중…'); var r = await LZ.api('giftMerge', { id: GC.id, name: GC.on.n ? 1 : 0, cnote: GC.on.c ? 1 : 0, info: pick('i'), rec: pick('r'), note: pick('o'), off: GC.off }, { retry: 0 }); LZ.busy(false);
      GL = null; fresh(); if (LZ.dropCourse) LZ.dropCourse(); var cid = r.cid; LZ.go('holes', { id: cid, fresh: 1 }, { replace: true });
      LZ.undo('“' + r.name + '”에 ' + r.n + '개를 담았어요', async function () { try { await LZ.api('giftUndo', { cid: cid }, { retry: 0 }); fresh(); if (LZ.dropCourse) LZ.dropCourse(); LZ.toast('담기 전으로 되돌렸어요', 3000); if (LZ.cur().name === 'holes') LZ.go('holes', { id: cid, fresh: 1 }, { replace: true }); } catch (e) { LZ.toast(LZ.errText(e), 4000); } }, 8000);
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  /** 미리 보기: 홀 · 파 · 한 줄 · 볼스피드 */
  LZ.act.gfView = async function (el, id) {
    try {
      var r = await LZ.api('giftGet', { id: id }), g = r.gift, rows = '';
      r.holes.forEach(function (h, i) { var x = r.recs[i] || {}, has = x.r || x.o; if (i === 9) rows += '<tr class="nh9"><td colspan="4">후반</td></tr>'; rows += '<tr' + (has ? '' : ' class="e"') + '><td>' + (i % 9 + 1) + '</td><td>' + (+h[0] || '–') + '</td><td class="l">' + esc(String(x.o || '').replace(/\n/g, ' · ')) + '</td><td>' + (x.r ? esc(String(x.p)) : '') + '</td></tr>'; });
      LZ.sheet('<h2>' + esc(g.name) + '</h2><p class="muted" style="margin-top:0">' + esc(g.nick) + '님의 수첩 · ' + g.n + '홀 적음' + (r.have ? ' · 내 수첩에 ' + r.have + '홀 있음' : '') + '</p><table class="nt9 gft9"><thead><tr><th>홀</th><th>파</th><th class="l">특이사항</th><th>볼스피드</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (g.mine ? '' : '<button type="button" class="btn" data-act="gfTake" data-v="' + esc(g.id) + '">내 수첩에 담기</button>'));
    } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.gfDrop = async function (el, id) { try { await LZ.api('giftDrop', { id: id }, { retry: 0 }); after(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  /** 요청에 답하기: 내 수첩의 그 코스를 그 클럽에 보내요 */
  LZ.act.gfAnswer = async function (el, id) {
    try {
      var d = await LZ.api('giftList', {}), g = d.asks.filter(function (x) { return x.id === id; })[0] || d.sent.filter(function (x) { return x.id === id; })[0];
      if (!g) { LZ.toast('요청을 찾을 수 없어요 · 거두었을 수 있어요', 3500); return; }
      if (g.mine) { LZ.toast('내가 올린 요청이에요', 2500); return; }
      if (!g.cid) { LZ.toast('내 수첩에서 “' + g.name + '”을 열고 [수첩 보내기]를 눌러 주세요', 5000); return; }
      if (!g.have) { LZ.toast('내 수첩에 이 코스 기록이 없어요', 3500); return; }
      var y = await LZ.confirm('내 수첩을 보낼까요?', '“' + g.name + '”을 ' + g.club + ' 전체에 보내요.', '보내기'); if (!y) return;
      await LZ.api('giftSend', { id: g.cid, mids: [g.mid] }, { retry: 0 }); LZ.toast('수첩을 보냈어요', 3000); after();
    } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /* ───── v9.20 링크(카카오톡 · 문자)로 수첩 보내기 → 받은 분은 링크를 눌러 담기 ───── */
  LZ.giftLink = async function (ids) {
    var links = [], skip = 0;
    try {
      for (var i = 0; i < ids.length; i++) { LZ.busy(true, ids.length > 1 ? '링크 만드는 중 ' + (i + 1) + ' / ' + ids.length : '링크 만드는 중…'); try { var r = await LZ.api('giftSend', { id: ids[i], link: 1 }, { retry: 0 }); links.push({ name: r.name, url: LZ.APP_URL + '?g=' + r.ids[0] }); } catch (e1) { if (e1 && e1.code === 'empty') skip++; else throw e1; } }
      LZ.busy(false);
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); return; }
    if (!links.length) { LZ.toast('적은 홀이 없는 코스라 보내지 못했어요', 3500); return; }
    var one = links.length === 1, text = one ? '[공략수첩] ' + S.user.nick + '님이 “' + links[0].name + '” 수첩을 보냈어요. 눌러서 내 수첩에 담아요.' : '[공략수첩] ' + S.user.nick + '님이 수첩 ' + links.length + '개를 보냈어요.\n' + links.map(function (l) { return l.name + '\n' + l.url; }).join('\n');
    var data = one ? { title: '파크골프 공략수첩', text: text, url: links[0].url } : { title: '파크골프 공략수첩', text: text };
    try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    var all = one ? text + '\n' + links[0].url : text;
    try { await navigator.clipboard.writeText(all); LZ.toast('링크를 복사했어요 · 카카오톡에 붙여 넣어 주세요', 4500); } catch (e) { LZ.dialog({ title: '이 링크를 보내 주세요', html: '<textarea readonly rows="5" style="width:100%">' + esc(all) + '</textarea>' }); }
    if (skip) LZ.toast('안 적은 코스 ' + skip + '개는 뺐어요', 3000);
  };
  LZ.act.gsLink = function () { if (GS && GS.ids) LZ.giftLink(GS.ids); };
  LZ.screens.giftOpen = {
    tab: 'courses',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + LZ.skeleton(5);
      var r; try { r = await LZ.api('giftGet', { id: p.id }); } catch (e) { if (!alive()) return; root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + '<div class="wrap v8"><div class="empty">' + esc(LZ.errText(e)) + '</div><button type="button" class="btn" data-go="courses">내 수첩으로</button></div>'; return; }
      if (!alive()) return; var g = r.gift, rows = '';
      r.holes.forEach(function (h, i) { var x = r.recs[i] || {}, has = x.r || x.o; if (i === 9) rows += '<tr class="nh9"><td colspan="4">후반</td></tr>'; rows += '<tr' + (has ? '' : ' class="e"') + '><td>' + (i % 9 + 1) + '</td><td>' + (+h[0] || '–') + '</td><td class="l">' + esc(String(x.o || '').replace(/\n/g, ' · ')) + '</td><td>' + (x.r ? esc(String(x.p)) : '') + '</td></tr>'; });
      root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + '<div class="wrap v8 gop9"><div class="goh9">' + LZ.avatar(g, 'lg') + '<div><small>' + (g.sys ? '코스가 합쳐지기 전 내 기록' : esc(g.nick) + '님이 보낸 수첩') + '</small><h1>' + esc(g.name) + '</h1><span>' + g.n + '홀 적음' + (r.have ? ' · 내 수첩에 ' + r.have + '홀 있음' : '') + '</span></div></div>' +
        (g.mine ? '' : g.sys ? '<button type="button" class="btn big9" data-go="giftCmp" data-p=\'' + P({ id: g.id }) + '\'>홀마다 비교해서 고르기</button>' : '<button type="button" class="btn big9" data-act="gfTake" data-v="' + esc(g.id) + '">' + '내 수첩에 담기' + '</button>') +
        '<table class="nt9 gft9"><thead><tr><th>홀</th><th>파</th><th class="l">특이사항</th><th>볼스피드</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      LZ.fillImgs && LZ.fillImgs(root);
    }
  };
  /* ───── 수첩 보내기: 받을 곳 고르기 ───── */
  var GS = null;
  function gsPaint(root) {
    root = root || $('#app'); var d = GS.d, n = Object.keys(GS.on).length;
    var row = function (k, av, t, s) { var on = !!GS.on[k]; return '<button type="button" class="li imp gsr9' + (on ? ' on' : '') + '" data-act="gsTgl" data-v="' + esc(k) + '" aria-pressed="' + on + '"><span class="ck" aria-hidden="true"></span>' + av + '<span class="t"><b>' + esc(t) + '</b><span>' + esc(s) + '</span></span></button>'; };
    var rc = gsRecent().map(function (k) { if (k.indexOf('m:') === 0) { var c = d.clubs.filter(function (x) { return 'm:' + x.id === k; })[0]; return c ? { k: k, av: '<span class="gci9">' + LZ.ic('club') + '</span>', t: c.name + ' 전체' } : null; } var m = d.mem.filter(function (x) { return x.uid === k; })[0]; return m ? { k: k, av: LZ.avatar(m), t: m.nick } : null; }).filter(Boolean);
    root.innerHTML = LZ.hdr('회원에게 보내기', { back: true }) + '<div class="wrap v8 gss9"><h1 class="ctn9">' + esc(GS.name || '') + '</h1>' +
      (rc.length ? '<div class="hdr9">최근 보낸 곳 <span>· 누르면 바로 보내요</span></div><div class="gsq9">' + rc.map(function (x) { return '<button type="button" data-act="gsQuick" data-v="' + esc(x.k) + '">' + x.av + '<b>' + esc(x.t) + '</b></button>'; }).join('') + '</div>' : '') +
      (d.clubs.length ? '<div class="hdr9">클럽 전체</div><div class="list">' + d.clubs.map(function (c) { return row('m:' + c.id, '<span class="gci9">' + LZ.ic('club') + '</span>', c.name + ' 전체', '회원 ' + c.n + '명 · 클럽 채팅에 카드로 올라가요'); }).join('') + '</div>' +
        (d.mem.length ? '<div class="hdr9">회원 ' + d.mem.length + '</div><div class="list">' + d.mem.map(function (m) { return row(m.uid, LZ.avatar(m), m.nick, m.club); }).join('') + '</div>' : '')
        : '<div class="empty">아직 함께하는 클럽이 없어요.<br><span class="muted">같은 클럽 회원님께 보낼 수 있어요.</span></div><div class="mk9"><button type="button" data-go="find">' + LZ.ic('search') + '클럽 찾기</button><button type="button" data-go="make">' + LZ.ic('plus') + '클럽 만들기</button></div>') +
      '</div><div class="v9foot"><button type="button" class="btn" data-act="gsGo"' + (n ? '' : ' disabled') + '>' + (n ? n + '곳에 보내기' : '받을 곳을 골라 주세요') + '</button></div>';
  }
  function gsKey() { return 'lz.gsr.' + (S.user ? S.user.uid : ''); }
  function gsRecent() { try { var a = JSON.parse(LZ.store.get(gsKey()) || '[]'); return Array.isArray(a) ? a.slice(0, 4) : []; } catch (e) { return []; } }
  function gsKeep(ks) { var a = ks.concat(gsRecent().filter(function (k) { return ks.indexOf(k) < 0; })).slice(0, 4); LZ.store.set(gsKey(), JSON.stringify(a)); }
  LZ.act.gsQuick = function (el, k) { GS.on = {}; GS.on[k] = 1; return LZ.act.gsGo(); };
  LZ.screens.giftSend = {
    tab: 'courses',
    show: async function (p, root, alive) {
      GS = { ids: p.ids && p.ids.length ? p.ids : [p.id], name: p.name || '', on: {}, d: null }; root.innerHTML = LZ.hdr('회원에게 보내기', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('giftPeers', {}); if (!alive()) return; GS.d = d; gsPaint(root);
    }
  };
  LZ.act.gsTgl = function (el, k) { if (GS.on[k]) delete GS.on[k]; else GS.on[k] = 1; var y = LZ.sy(); gsPaint(); LZ.sto(y); };
  LZ.act.gsGo = async function () {
    var ks = Object.keys(GS.on); if (!ks.length) return;
    try {
      var mids = ks.filter(function (k) { return k.indexOf('m:') === 0; }).map(function (k) { return k.slice(2); }), uids = ks.filter(function (k) { return k.indexOf('m:') !== 0; }), okN = 0, skip = 0, n = 0;
      if (GS.ids.length > 1) {   /* v9.34 여러 코스는 묶음 하나로: 채팅 카드 하나("○○ 외 9개") · 알림 하나 */
        var bid = '', tot = GS.ids.length;
        for (var k = 0; k < GS.ids.length; k += 20) {
          LZ.busy(true, '보내는 중 ' + Math.min(k + 20, tot) + ' / ' + tot);
          var o = { ids: GS.ids.slice(k, k + 20), mids: mids, uids: uids, tot: tot - skip }; if (bid) o.bid = bid;
          var rb = await LZ.api('giftSend', o, { retry: 0 }); okN += rb.sent; skip += rb.skip; n = rb.n; if (rb.bid) bid = rb.bid;
        }
      } else for (var i = 0; i < GS.ids.length; i++) {
        LZ.busy(true, '보내는 중…');
        try { var r = await LZ.api('giftSend', { id: GS.ids[i], mids: mids, uids: uids }, { retry: 0 }); okN++; n = r.n; } catch (e1) { if (e1 && e1.code === 'empty') skip++; else throw e1; }
      }
      LZ.busy(false); GL = null; if (okN) gsKeep(ks);
      LZ.toast(okN ? (GS.ids.length > 1 ? '코스 ' + okN + '개를 ' : '수첩을 ') + n + '곳에 보냈어요' + (skip ? ' · 안 적은 코스 ' + skip + '개는 뺐어요' : '') : '적은 홀이 없는 코스라 보내지 못했어요', 4000); history.back();
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };

  /* ───── 코스 요청: 클럽에 "이 코스 가진 분?" ───── */
  var GA = null;
  function gaPaint(root) {
    root = root || $('#app'); var q = GA.q.replace(/\s+/g, '').toLowerCase(), hit = q ? GA.cs.filter(function (c) { return c.name.replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; }).slice(0, 6) : [];
    root.innerHTML = LZ.hdr('코스 요청', { back: true }) + '<div class="wrap v8 gas9"><p class="muted">구하는 코스 이름을 적어 주세요. 클럽 채팅에 요청이 올라가고, 가진 회원님이 수첩을 보내 줘요.</p>' +
      '<input type="text" id="gaQ" class="in" maxlength="30" value="' + esc(GA.q) + '" placeholder="예: 양산 황산 CD" enterkeyhint="done">' +
      (GA.pick ? '<div class="gap9"><b>' + esc(GA.pick.name) + '</b><small>' + (GA.who === null ? '가진 회원을 찾는 중…' : GA.who.length ? '가진 회원 ' + GA.who.length + '명 · ' + esc(GA.who.slice(0, 5).join(' · ')) : '아직 이 클럽에 가진 회원이 없어요 · 그래도 요청할 수 있어요') + '</small></div>'
        : hit.length ? '<div class="list">' + hit.map(function (c) { return '<button type="button" class="li" data-act="gaPick" data-v="' + esc(c.id) + '"><span class="t"><b>' + esc(c.name) + '</b></span>' + LZ.ic('chev') + '</button>'; }).join('') + '</div>' : '') +
      '</div><div class="v9foot"><button type="button" class="btn" data-act="gaGo">클럽에 요청하기</button></div>';
    var i = $('#gaQ', root); if (i) i.addEventListener('input', function () { GA.q = i.value; GA.pick = null; GA.who = null; clearTimeout(GA.tm); GA.tm = setTimeout(function () { var p = i.selectionStart; gaPaint(); var j = $('#gaQ'); if (j) { j.focus(); try { j.setSelectionRange(p, p); } catch (e) { /* 그만 */ } } }, 350); });
  }
  LZ.screens.giftAsk = {
    tab: 'home',
    show: async function (p, root, alive) {
      GA = { mid: p.mid, q: '', cs: [], pick: null, who: null }; gaPaint(root);
      try { var ck = LZ.cacheGet('courses:' + S.br), r = ck && ck.courses ? ck : await LZ.api('courses', {}); if (!alive()) return; GA.cs = r.courses || []; } catch (e) { /* 이름만 적어도 돼요 */ }
    }
  };
  LZ.act.gaPick = async function (el, id) {
    var c = GA.cs.filter(function (x) { return x.id === id; })[0]; if (!c) return; GA.pick = c; GA.q = c.name; GA.who = null; gaPaint();
    try { var r = await LZ.api('giftWho', { mid: GA.mid, id: id }); if (GA.pick === c) { GA.who = r.who || []; gaPaint(); } } catch (e) { GA.who = []; gaPaint(); }
  };
  LZ.act.gaGo = async function () {
    var i = $('#gaQ'); if (i) GA.q = i.value; var nm = GA.q.replace(/^\s+|\s+$/g, ''); if (!nm) { LZ.toast('코스 이름을 적어 주세요', 2500); return; }
    try { await LZ.api('giftAsk', GA.pick ? { mid: GA.mid, id: GA.pick.id } : { mid: GA.mid, name: nm }, { retry: 0 }); LZ.toast('클럽에 요청했어요', 3000); LZ.go('chat', { mid: GA.mid }, { replace: true }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /* ───── 클럽 수첩: 회원님이 가진 코스 → 부탁하기 ───── */
  /* ───── v9.33 코스 가진 회원(클럽 수첩 대신): 코스를 찾으면 그 코스를 적은 회원이 많이 적은 순으로 · 회원마다 [요청] ───── */
  var CB = null;
  function cwBar(label, n, cls) { return '<div class="cwm9"><span>' + label + '</span><i><em class="' + cls + '" style="width:' + Math.round(n / 18 * 100) + '%"></em></i><b>' + n + '<small>/18</small></b></div>'; }
  function cwRow(x, std, rank, me, adm, cid) {
    return '<div class="cwr9' + (me ? ' me' : '') + '"><div class="cwh9"><b class="rk">' + (me ? '' : rank) + '</b>' + LZ.avatar(x) + '<span class="t"><b>' + esc(x.nick) + (me ? ' (나)' : '') + '</b><small>모두 ' + x.sum + '칸</small></span>' +
      (me ? '<span class="tk9">내 수첩</span>' : adm ? '<button type="button" class="btn sm" data-go="stdPull" data-p=\'' + P({ uid: x.uid, cid: cid }) + '\'>비교 · 가져오기</button>' : x.asked ? '<span class="pill wtp9">요청함</span>' : '<button type="button" class="btn sm" data-act="cwAsk" data-v="' + esc(x.uid) + '">요청</button>') + '</div>' +
      cwBar('볼스피드', x.bs, 'b') + cwBar('특이사항', x.note, 'n') + (std ? '' : cwBar('파', x.par, 'p') + cwBar('거리', x.dist, 'd')) + '</div>';
  }
  function cbPaint(root) {
    root = root || $('#app'); var d = CB.d, w = CB.w;
    root.innerHTML = LZ.hdr('코스 가진 회원', { back: true }) + '<div class="wrap v8 cbk9 cw9">' +
      '<label class="srch9 big9s">' + LZ.ic('search') + '<input type="search" id="cbQ" value="' + esc(CB.q) + '" placeholder="코스 찾기 · 초성도 돼요" aria-label="코스 이름으로 찾기" autocomplete="off"></label>' +
      (w ? '<button type="button" class="lnk cwb9" data-act="cwBack">‹ 코스 목록</button><div class="card cwc9"><div class="cwt9"><b>' + esc(w.course.name) + '</b><small>적은 회원 ' + w.who.length + '명 · 많이 적은 순</small></div>' +
          (w.who.length ? w.who.map(function (x, i) { return cwRow(x, w.course.std, i + 1, 0, w.adm, w.course.id); }).join('') : '<p class="muted" style="margin:10px 0">이 코스를 적은 ' + (w.adm ? '' : '클럽 ') + '회원이 아직 없어요.</p>') + (w.me ? cwRow(w.me, w.course.std, '', 1) : '') + '</div>'
        : (d.list.length ? '<div class="list">' + d.list.map(function (c) { return '<button type="button" class="li cbr9" data-act="cwOpen" data-v="' + esc(c.id) + '"><span class="t"><b>' + esc(c.name) + '</b><span>적은 회원 ' + c.n + '명</span></span>' + (c.have ? '<span class="tk9">내 수첩</span>' : '') + LZ.ic('chev') + '</button>'; }).join('') + '</div>'
          : '<div class="empty">' + (CB.q ? '찾는 코스를 적은 회원이 없어요.' : d.peers ? '아직 회원님이 적은 코스가 없어요.' : '같은 클럽 회원이 아직 없어요.') + '</div>')) + '</div>';
    LZ.fillImgs && LZ.fillImgs(root);
    var i = $('#cbQ', root); if (i) i.addEventListener('input', function () { CB.q = i.value; CB.w = null; clearTimeout(CB.tm); CB.tm = setTimeout(async function () { try { CB.d = await LZ.api('courseWho', { q: CB.q }); } catch (e) { return; } if (LZ.cur().name !== 'clubBook') return; var p = i.selectionStart; cbPaint(); var j = $('#cbQ'); if (j) { j.focus(); try { j.setSelectionRange(p, p); } catch (e2) { /* 그만 */ } } }, 400); });
  }
  LZ.screens.clubBook = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (!CB || !p.keep) { CB = { q: '', d: null, w: null, tm: 0 }; p.keep = 1; }
      if (CB.d) cbPaint(root); else root.innerHTML = LZ.hdr('코스 가진 회원', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('courseWho', { q: CB.q }); if (!alive()) return; CB.d = d;
      if (p.cid && !CB.w) { try { CB.w = await LZ.api('courseWho', { cid: p.cid }); } catch (e) { /* 목록만 */ } if (!alive()) return; }
      cbPaint(root);
    }
  };
  LZ.act.cwOpen = async function (el, id) { try { CB.w = await LZ.api('courseWho', { cid: id }); cbPaint(); LZ.sto(0); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.cwBack = function () { CB.w = null; cbPaint(); };
  LZ.act.cwAsk = async function (el, uid) {
    if (!CB || !CB.w) return; var x = CB.w.who.filter(function (y) { return y.uid === uid; })[0]; if (!x) return;
    try { await LZ.api('giftAskTo', { uid: uid, cid: CB.w.course.id }, { retry: 0 }); x.asked = 1; cbPaint(); LZ.toast(LZ.nim(x.nick) + '께 요청했어요 · 받아 주면 알림이 와요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.cbAsk = async function (el, id) {
    var c = CB.d.list.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var y = await LZ.confirm('이 코스를 부탁할까요?', '“' + c.name + '” · 클럽 채팅에 요청이 올라가고, 가진 회원님이 수첩을 보내 줘요.', '부탁하기'); if (!y) return;
    try { await LZ.api('giftAsk', { mid: CB.mid, id: id }, { retry: 0 }); LZ.toast('클럽에 요청했어요', 3000); LZ.go('chat', { mid: CB.mid }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /** 클럽 채팅에 올라온 카드(수첩 · 요청) */
  LZ.giftBubble = function (c) {
    if (/^gifts:/.test(String(c.kind || ''))) {   /* v9.34 묶음 카드: 하나만 · 모두 담기 */
      var bn = c.bn || 0, bt = c.bt || 0, b1 = c.b1 || String(c.text || '').replace(/^[^·]*·\s*/, '').replace(/ 외 \d+개$/, '');
      return '<div class="cgf9 bun"><small>공략수첩 ' + bn + '개</small><b>' + esc(b1) + (bn > 1 ? ' 외 ' + (bn - 1) + '개' : '') + '</b><div class="cgx9">' +
        (c.mine ? '<span class="cgs9">보냈어요</span>' : bn && bt >= bn ? '<span class="cgs9">모두 담았어요</span><button type="button" class="btn g sm" data-go="courses">내 수첩</button>'
          : '<button type="button" class="btn sm" data-act="gfTakeAll" data-v=\'' + P({ bid: String(c.kind).slice(6), n: bn - bt, name: b1 }) + '\'>' + (bt ? '남은 ' + (bn - bt) + '개 담기' : '모두 담기') + '</button><button type="button" class="btn g sm" data-go="gifts">하나씩 보기</button>') + '</div></div>';
    }
    var k = String(c.kind || ''), ask = k.indexOf('ask:') === 0, id = k.slice(ask ? 4 : 5), nm = String(c.text || '').replace(/^[^·]*·\s*/, '');
    return '<div class="cgf9' + (ask ? ' ask' : '') + '"><small>' + (ask ? '코스 요청' : '공략수첩') + '</small><b>' + esc(nm) + '</b>' +
      (ask ? (c.mine ? '<span class="cgs9">요청 중 · 가진 분이 보내 줘요</span>' : '<button type="button" class="btn sm" data-act="gfAnswer" data-v="' + esc(id) + '">내 수첩 보내기</button>')
        : c.cid && (c.took || c.mine) ? '<div class="cgx9"><button type="button" class="btn g sm" data-act="gfOpen" data-v=\'' + P({ id: c.cid }) + '\'>열기</button><button type="button" class="btn sm" data-act="gfOpen" data-v=\'' + P({ id: c.cid, play: 1 }) + '\'>플레이</button></div>'
        : c.have && c.cid && !c.mine ? '<div class="cgx9"><button type="button" class="btn sm" data-act="gfTake" data-v="' + esc(id) + '">담기</button><button type="button" class="btn g sm" data-act="gfOpen" data-v=\'' + P({ id: c.cid }) + '\'>열기</button></div>'
        : '<div class="cgx9">' + (c.mine ? '<span class="cgs9">보냈어요</span>' : '<button type="button" class="btn sm" data-act="gfTake" data-v="' + esc(id) + '">담기</button>') + '</div>') + '</div>';
  };

  /** 내 수첩에서 지우기(내 기록까지) */
  LZ.act.cDrop = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet();
    var y = await LZ.confirm('코스를 지울까요?', '“' + o.name + '”에 적은 내 기록까지 지워요. 지운 뒤 5초 동안 되돌릴 수 있어요.', '지우기', 'r'); if (!y) return;
    var gone = false, last0 = S.me && S.me.last; if (last0 && last0.cid === o.id) S.me.last = null;   /* v9.31 지운 코스는 이어서 치기에서도 바로 빠짐 */
    LZ.delPend = o.id; fresh(); LZ.go('courses', {}, { reset: true });
    var run = async function () { if (gone) return; gone = true; clearTimeout(t); LZ.delFlush = null; try { await LZ.api('courseDrop', { id: o.id }, { retry: 0 }); } catch (e) { LZ.toast(LZ.errText(e), 4500); } LZ.delPend = ''; fresh(); try { await LZ.refreshMe(true); } catch (e3) { /* 다음에 */ } if (LZ.cur().name === 'courses') LZ.redraw(); };
    var t = setTimeout(run, 5500); LZ.delFlush = run;   /* 앱을 닫거나 다른 앱으로 가면 바로 지워요 */
    LZ.undo('“' + o.name + '”을 지웠어요', function () { if (gone) return; gone = true; clearTimeout(t); LZ.delFlush = null; LZ.delPend = ''; if (last0 && S.me && !S.me.last) S.me.last = last0; fresh(); LZ.toast('되돌렸어요'); if (LZ.cur().name === 'courses') LZ.redraw(); }, 5000);
  };
  /* 채팅 [＋]: 수첩 보내기 · 코스 요청 · 회원 부르기 */
  LZ.act.chatPlus = function () {
    var mid = (LZ.cur().p || {}).mid; if (!mid) return;
    if (String(mid).indexOf('dm_') === 0) return LZ.act.chatBook(null, mid);      /* 1:1 대화: 수첩 보내기만 */
    LZ.sheet('<h2>채팅에 올리기</h2>' +
      '<button type="button" class="opt" data-act="chatBook" data-v="' + esc(mid) + '"><b>수첩 보내기</b><span>내 코스를 이 채팅방에</span></button>' +
      '<button type="button" class="opt" data-act="chatAsk" data-v="' + esc(mid) + '"><b>코스 요청</b><span>구하는 코스를 부탁해요</span></button>' +
      '<button type="button" class="opt" data-act="chatAt2"><b>회원 부르기</b><span>@이름으로 알려요</span></button>');
  };
  LZ.act.chatAt2 = function (el) { LZ.closeSheet(); setTimeout(function () { if (LZ.act.chatAt) LZ.act.chatAt(el); }, 250); };
  LZ.act.chatAsk = function (el, mid) { LZ.closeSheet(); LZ.go('giftAsk', { mid: mid }); };
  LZ.act.chatBook = async function (el, mid) {
    LZ.closeSheet();
    try {
      LZ.busy(true); var r = await LZ.api('courses', {}); LZ.busy(false);
      var cs = (r.courses || []).filter(function (c) { return (c.mf || 0) + (c.mb || 0) > 0; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ko'); });
      if (!cs.length) { LZ.toast('아직 적은 코스가 없어요', 3500); return; }
      LZ.sheet('<h2>보낼 코스</h2><label class="srch9 big9s">' + LZ.ic('search') + '<input type="search" id="cbQ2" placeholder="코스 찾기 · 초성도 돼요" aria-label="보낼 코스 찾기"></label><div class="cbk9" id="cbL2">' + cs.map(function (c) { return '<button type="button" class="opt" data-nm="' + esc(String(c.name).toLowerCase()) + '" data-cho="' + esc(LZ.cho9(c.name)) + '" data-act="chatBookGo" data-v=\'' + esc(JSON.stringify({ mid: mid, id: c.id, name: c.name })) + '\'><b>' + esc(c.name) + '</b><span>전반 ' + (c.mf || 0) + '/9 · 후반 ' + (c.mb || 0) + '/9</span></button>'; }).join('') + '</div>'); LZ.pickFilter('#cbQ2', '#cbL2');
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.chatBookGo = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet();
    try { LZ.busy(true, '보내는 중…'); var dm = String(o.mid).indexOf('dm_') === 0, ot = dm ? String(o.mid).split('_').slice(1).filter(function (x) { return x !== String(S.user.uid); })[0] : ''; await LZ.api('giftSend', dm ? { id: o.id, mids: [], uids: [ot] } : { id: o.id, mids: [o.mid], uids: [] }, { retry: 0 }); LZ.busy(false); LZ.toast('“' + o.name + '” 수첩을 보냈어요', 3000); if (LZ.cur().name === 'chat') LZ.redraw(); else if (dm) LZ.go('chat', { mid: o.mid }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); }
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && LZ.delFlush) LZ.delFlush(); });
  window.addEventListener('pagehide', function () { if (LZ.delFlush) LZ.delFlush(); });
  /* 플레이: 좌우로 밀어서 다음 · 이전 홀 */
  (function () {
    var x0 = 0, y0 = 0, ok = false;
    document.addEventListener('touchstart', function (e) { ok = LZ.cur().name === 'play' && e.touches.length === 1 && !document.querySelector('.sheet,.dlg,.coach,.coach9') && !(e.target.closest && e.target.closest('.pfix,input,textarea,.seg,button')); if (ok) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
    document.addEventListener('touchend', function (e) { if (!ok) return; ok = false; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) < 80 || Math.abs(dy) > 50) return; var b = dx < 0 ? $('[data-act="plNext"]') : $('[data-act="plNav"]'); if (b && !b.disabled) b.click(); }, { passive: true });
  })();
})();
