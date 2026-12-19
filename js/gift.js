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
      return card(g, g.gone ? '<span class="muted">코스가 지워졌어요</span><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">치우기</button>'
        : '<button type="button" class="btn sm" data-act="gfTake" data-v="' + esc(g.id) + '">' + (g.took ? '다시 담기' : '담기') + '</button><button type="button" class="btn g sm" data-act="gfView" data-v="' + esc(g.id) + '">미리 보기</button><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '" aria-label="치우기">치우기</button>' + (g.took ? '<span class="tk9">담음</span>' : ''));
    }).join('') : '<div class="empty">아직 받은 수첩이 없어요.<br><span class="muted">클럽 회원님이 수첩을 보내면 여기에 와요.</span></div>');
    if (d.asks.length) out += '<div class="hdr9">요청 온 코스 ' + d.asks.length + '</div>' + d.asks.map(function (g) {
      return card(g, (g.have ? '<button type="button" class="btn sm" data-act="gfAnswer" data-v="' + esc(g.id) + '">내 수첩 보내기</button>' : '<span class="muted">' + (g.cid ? '내 수첩에 기록이 없어요' : '그 코스를 열고 [수첩 보내기]') + '</span>') + '<button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">치우기</button>');
    }).join('');
    if (d.sent.length) out += '<div class="hdr9">내가 보낸 것 ' + d.sent.length + '</div>' + d.sent.map(function (g) {
      return '<div class="gf9 st"><div class="gb"><b>' + esc(g.name || '코스') + '</b><small>' + (g.kind === 'a' ? '코스 요청' : '수첩 보냄') + ' · ' + (g.club ? esc(g.club) + ' 전체' : '회원 1명') + ' · ' + ago(g.at) + '</small></div><button type="button" class="sm2" data-act="gfDrop" data-v="' + esc(g.id) + '">거두기</button></div>';
    }).join('');
    root.innerHTML = LZ.hdr('받은 수첩', { back: true }) + '<div class="wrap v8 gfs9">' + out + '<p class="hint">담은 수첩은 내 것이에요 · 고치거나 지워도 보낸 분 수첩은 그대로예요 · 90일 지난 것은 목록에서 사라져요</p></div>';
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
  /** 담기: 내 기록이 이미 있으면 먼저 물어봐요 */
  LZ.act.gfTake = async function (el, id, mode) {
    try {
      LZ.busy(true, '내 수첩에 담는 중…'); var r = await LZ.api('giftTake', mode ? { id: id, mode: mode } : { id: id }, { retry: 0 }); LZ.busy(false);
      if (r.need) {
        var v = await LZ.dialog({ title: '이미 있는 코스예요', html: '<p>“' + esc(r.name) + '”에 내가 적은 홀이 ' + r.have + '개 있어요.</p>', buttons: [{ label: '빈 칸만 채우기', kind: 'y', value: 'fill' }, { label: '받은 것으로 덮어쓰기', kind: 'g', value: 'over' }, { label: '그만두기', kind: 'g', value: '' }] });
        if (v === 'fill' || v === 'over') return LZ.act.gfTake(el, id, v); return;
      }
      LZ.closeSheet(); if (S.me && S.me.gift > 0) S.me.gift--;
      var go = await LZ.dialog({ title: '내 수첩에 담았어요', html: '<p>“' + esc(r.name) + '” · ' + (r.n ? r.n + '홀을 옮겼어요.' : '새로 옮길 홀은 없었어요.') + '</p><p class="muted">이제 내 수첩이에요. 줄을 눌러 내게 맞게 고쳐요.' + (r.fresh ? ' 처음에는 비공개로 담겨요.' : '') + '</p>', buttons: [{ label: '수첩 열기', kind: 'y', value: 'go' }, { label: '닫기', kind: 'g', value: '' }] });
      GL = null; fresh(); if (go === 'go') LZ.go('holes', { id: r.cid }); else after();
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

  /* ───── 수첩 보내기: 받을 곳 고르기 ───── */
  var GS = null;
  function gsPaint(root) {
    root = root || $('#app'); var d = GS.d, n = Object.keys(GS.on).length;
    var row = function (k, av, t, s) { var on = !!GS.on[k]; return '<button type="button" class="li imp gsr9' + (on ? ' on' : '') + '" data-act="gsTgl" data-v="' + esc(k) + '" aria-pressed="' + on + '"><span class="ck" aria-hidden="true"></span>' + av + '<span class="t"><b>' + esc(t) + '</b><span>' + esc(s) + '</span></span></button>'; };
    root.innerHTML = LZ.hdr('수첩 보내기', { back: true }) + '<div class="wrap v8 gss9"><h1 class="ctn9">' + esc(GS.name || '') + '</h1><p class="muted">받을 곳을 골라 주세요. 받은 분은 미리 보고 내 수첩에 담아요.</p>' +
      (d.clubs.length ? '<div class="hdr9">클럽 전체</div><div class="list">' + d.clubs.map(function (c) { return row('m:' + c.id, '<span class="gci9">' + LZ.ic('club') + '</span>', c.name + ' 전체', '회원 ' + c.n + '명 · 클럽 채팅에 카드로 올라가요'); }).join('') + '</div>' +
        (d.mem.length ? '<div class="hdr9">회원 ' + d.mem.length + '</div><div class="list">' + d.mem.map(function (m) { return row(m.uid, LZ.avatar(m), m.nick, m.club); }).join('') + '</div>' : '')
        : '<div class="empty">아직 함께하는 클럽이 없어요.<br><span class="muted">같은 클럽 회원님께 보낼 수 있어요.</span></div><div class="mk9"><button type="button" data-go="find">' + LZ.ic('search') + '클럽 찾기</button><button type="button" data-go="make">' + LZ.ic('plus') + '클럽 만들기</button></div>') +
      '</div><div class="v9foot"><button type="button" class="btn" data-act="gsGo"' + (n ? '' : ' disabled') + '>' + (n ? n + '곳에 보내기' : '받을 곳을 골라 주세요') + '</button></div>';
  }
  LZ.screens.giftSend = {
    tab: 'courses',
    show: async function (p, root, alive) {
      GS = { id: p.id, name: p.name || '', on: {}, d: null }; root.innerHTML = LZ.hdr('수첩 보내기', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('giftPeers', {}); if (!alive()) return; GS.d = d; gsPaint(root);
    }
  };
  LZ.act.gsTgl = function (el, k) { if (GS.on[k]) delete GS.on[k]; else GS.on[k] = 1; var y = LZ.sy(); gsPaint(); LZ.sto(y); };
  LZ.act.gsGo = async function () {
    var ks = Object.keys(GS.on); if (!ks.length) return;
    try {
      LZ.busy(true, '보내는 중…'); var r = await LZ.api('giftSend', { id: GS.id, mids: ks.filter(function (k) { return k.indexOf('m:') === 0; }).map(function (k) { return k.slice(2); }), uids: ks.filter(function (k) { return k.indexOf('m:') !== 0; }) }, { retry: 0 }); LZ.busy(false);
      GL = null; LZ.toast('수첩을 ' + r.n + '곳에 보냈어요', 3000); history.back();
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
  var CB = null;
  function cbPaint(root) {
    root = root || $('#app'); var d = CB.d, q = CB.q.replace(/\s+/g, '').toLowerCase(), list = d.list.filter(function (c) { return !q || c.name.replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; });
    root.innerHTML = LZ.hdr('클럽 수첩', { back: true }) + '<div class="wrap v8 cbk9"><h1 class="ctn9">' + esc(d.name) + '</h1><p class="muted">회원님이 적어 둔 코스예요. [부탁]을 누르면 클럽 채팅에 요청이 올라가요.</p>' +
      '<div class="csrch"><input type="search" id="cbQ" value="' + esc(CB.q) + '" placeholder="코스 이름" aria-label="코스 이름으로 찾기"></div>' +
      (list.length ? '<div class="list">' + list.map(function (c) { return '<div class="li cbr9"><span class="t"><b>' + esc(c.name) + '</b><span>가진 회원 ' + c.n + '명 · ' + esc(c.who.join(' · ')) + (c.n > c.who.length ? ' …' : '') + '</span></span>' + (c.have ? '<span class="tk9">내 수첩에 있음</span>' : '<button type="button" class="btn sm" data-act="cbAsk" data-v="' + esc(c.id) + '">부탁</button>') + '</div>'; }).join('') + '</div>'
        : '<div class="empty">' + (d.list.length ? '찾는 코스가 없어요.' : '아직 회원님이 공개한 코스가 없어요.') + '<br><span class="muted">이름만 적어서 요청할 수도 있어요.</span></div>') +
      '<button type="button" class="btn g" data-go="giftAsk" data-p=\'' + P({ mid: CB.mid }) + '\'>이름을 적어 요청하기</button></div>';
    var i = $('#cbQ', root); if (i) i.addEventListener('input', function () { CB.q = i.value; clearTimeout(CB.tm); CB.tm = setTimeout(function () { var p = i.selectionStart; cbPaint(); var j = $('#cbQ'); if (j) { j.focus(); try { j.setSelectionRange(p, p); } catch (e) { /* 그만 */ } } }, 350); });
  }
  LZ.screens.clubBook = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (!CB || CB.mid !== p.mid) CB = { mid: p.mid, q: '', d: null };
      if (CB.d) cbPaint(root); else root.innerHTML = LZ.hdr('클럽 수첩', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('giftClub', { mid: p.mid }); if (!alive()) return; CB.d = d; cbPaint(root);
    }
  };
  LZ.act.cbAsk = async function (el, id) {
    var c = CB.d.list.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var y = await LZ.confirm('이 코스를 부탁할까요?', '“' + c.name + '” · 클럽 채팅에 요청이 올라가고, 가진 회원님이 수첩을 보내 줘요.', '부탁하기'); if (!y) return;
    try { await LZ.api('giftAsk', { mid: CB.mid, id: id }, { retry: 0 }); LZ.toast('클럽에 요청했어요', 3000); LZ.go('chat', { mid: CB.mid }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /** 클럽 채팅에 올라온 카드(수첩 · 요청) */
  LZ.giftBubble = function (c) {
    var k = String(c.kind || ''), ask = k.indexOf('ask:') === 0, id = k.slice(ask ? 4 : 5), nm = String(c.text || '').replace(/^[^·]*·\s*/, '');
    return '<div class="cgf9' + (ask ? ' ask' : '') + '"><small>' + (ask ? '코스 요청' : '공략수첩') + '</small><b>' + esc(nm) + '</b>' +
      (ask ? (c.mine ? '<span class="cgs9">요청 중 · 가진 분이 보내 줘요</span>' : '<button type="button" class="btn sm" data-act="gfAnswer" data-v="' + esc(id) + '">내 수첩 보내기</button>')
        : '<div class="cgx9">' + (c.mine ? '' : '<button type="button" class="btn sm" data-act="gfTake" data-v="' + esc(id) + '">담기</button>') + '<button type="button" class="btn g sm" data-act="gfView" data-v="' + esc(id) + '">미리 보기</button></div>') + '</div>';
  };

  /** 내 수첩에서 지우기(내 기록까지) */
  LZ.act.cDrop = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet();
    var y = await LZ.confirm('내 수첩에서 지울까요?', '“' + o.name + '”에 적은 내 기록이 모두 지워져요. 되돌릴 수 없어요. 코스와 다른 분의 기록은 그대로예요.', '지우기', 'r'); if (!y) return;
    try { await LZ.api('courseDrop', { id: o.id }, { retry: 0 }); fresh(); LZ.toast('내 수첩에서 지웠어요', 3000); LZ.go('courses', {}, { reset: true }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
})();
