/* 홈 · 클럽(가입 신청·캡틴 관리·챌린지·QR) · 클럽 찾기/만들기 · 알림함 · 사용 안내 · 공지 · 문의 · 의견 */
(function () {
  'use strict';
  var LZ = window.LZ, S = LZ.S, $ = LZ.$, $$ = LZ.$$, esc = LZ.esc, store = LZ.store;
  /* 날 수: 2026-10-27 → 오늘까지 함께한 날(첫날 = 1일) */
  LZ.daysSince = function (ts) { if (!ts) return 0; var a = new Date(Number(ts) || ts), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.max(1, Math.round((b - a) / 86400000) + 1); };
  /* 등급·기간 두 줄(v7.1.0 회원권으로 정해지는 등급): "블루회원 · 가입 2026-10-26" / 레드·골드는 "2026-10-27 ~ 2027-10-26 (남은 362일)" */
  var TCOL = { blue: 1, red: 1, gold: 1, black: 1, admin: 1 };   // v7.1.1 등급 글자색은 css .tcol.t-* (어두운 화면은 밝은 색)
  LZ.tierLines = function (u) {
    var t = u.tier || 'blue', name = t === 'admin' ? '관리자' : ({ blue: '블루회원', red: '레드회원', gold: '골드회원', black: '블랙' }[t] || u.tierName || t);
    var l1 = '<div class="su"><b class="' + (TCOL[t] ? 'tcol t-' + t : '') + '">' + esc(name) + '</b>' + (u.created ? ' · 가입 ' + LZ.fmtDate(u.created) : '') + '</div>', l2 = '';
    if ((t === 'red' || t === 'gold') && u.end) l2 = '<div class="su"><span class="nw">' + LZ.fmtYmd(u.start || LZ.fmtDate(u.created)) + ' ~</span> <span class="nw">' + LZ.fmtYmd(u.end) + '</span>' + (u.left !== null && u.left !== undefined ? ' <span class="nw">(남은 ' + u.left + '일)</span>' : '') + '</div>';
    return l1 + l2;
  };
  /* v7.1.0: 클럽 색 — 캡틴이 고른 색(없으면 기본 에메랄드)을 홈 클럽 줄 왼쪽 띠·클럽 화면 위 띠로 보여 줌 */
  LZ.clubCol = function (m) { var c = m && /^#[0-9A-Fa-f]{6}$/.test(String(m.color || '')) ? m.color : ''; return c ? ' style="--clc:' + c + '"' : ''; };
  function clubRow(m) {
    var sub = [], extra = '';
    sub.push((m.captainNick ? '캡틴 ' + LZ.nim(m.captainNick) + ' · ' : '') + '회원 ' + Number(m.n !== undefined ? m.n : Math.max(0, (m.members || 0) - 1)).toLocaleString('ko-KR') + '명'); if (m.created) sub.push('함께한 지 ' + LZ.daysSince(m.created) + '일');
    if (m.reqs) sub.push('가입 신청 ' + m.reqs + '건');
    var cn = S.me && S.me.chat && S.me.chat[m.id]; if (cn) sub.push('새 채팅 ' + cn);
    if (m.live) extra = '지금 기록 중 ' + m.live + '명'; 
    return '<button type="button" class="li clr" data-oid="' + esc(m.id) + '"' + LZ.clubCol(m) + ' data-go="club" data-p=\'' + esc(JSON.stringify({ id: m.id })) + '\'><div class="t"><b>' + esc(m.name) + (m.role === 'cap' ? ' <span class="chip cap">캡틴</span>' : m.role === 'mgr' ? ' <span class="chip mgr">매니저</span>' : '') + (m.locked ? ' <span class="chip gray">' + LZ.ic('lock') + ' 잠김</span>' : m.meLock ? ' <span class="chip gray">' + LZ.ic('lock') + ' 보기만</span>' : '') + '</b><span class="su">' + esc(sub.join(' · ')) + '</span>' + (extra ? '<span class="su">' + esc(extra) + '</span>' : '') + '</div>' + LZ.ic('chev') + '</button>';
  }
  /** v8 홈 알림 한 줄: 가장 급한 것 하나(회원권 끝남 → 잠긴 클럽 → 캡틴 넘겨받기 → 이용 정지), 나머지는 ⓘ 안 */
  function homeAlerts(me, m) {
    var moims = m.moims || [], left = me.left, L = [];
    var lockedClubs = moims.filter(function (x) { return x.locked && (x.role === 'cap' || x.role === 'mgr'); }), handClubs = moims.filter(function (x) { return x.hand && x.hand.mine; });
    if (0 && me.tier === 'red' && left !== null && left <= 30) L.push({ t: '자리 추가이 ' + (left === 0 ? '오늘' : left + '일 뒤에') + ' 끝나요', d: '연장하면 끝나는 날부터 이어져요', a: 'data-go="meTier"' });
    else if (0 && me.tier === 'gold' && left !== null && left <= 30) L.push({ t: '골드회원권이 ' + (left === 0 ? '오늘' : left + '일 뒤') + ' 끝나요', d: '산 골드는 연장하고, 관리자가 드린 골드는 관리자가 정해요', a: 'data-go="meTier"' });
    else if (0 && me.wasRed && me.tier === 'blue') L.push({ t: '레드·골드회원권 기간이 끝났어요', d: '블루회원으로 쓰고 있어요 · 회원권을 다시 사면 바로 바뀌어요', a: 'data-go="meTier"' });
    if (lockedClubs.length) L.push({ t: '잠긴 클럽 ' + lockedClubs.length + '개', d: lockedClubs[0].lockWhy || '', a: 'data-go="club" data-p=\'' + esc(JSON.stringify({ id: lockedClubs[0].id })) + '\'' });
    if (handClubs.length) L.push({ t: handClubs[0].name + ' 캡틴 넘겨받기', d: '무료 만들기을 확보하거나 자리 추가을 사서 인수해요', a: 'data-go="club" data-p=\'' + esc(JSON.stringify({ id: handClubs[0].id })) + '\'' });
    if (me.tier === 'black') L.push({ t: '이용 정지 상태예요', d: '관리자에게 문의해 주세요', a: '' });
    if (m.reqs) L.push({ t: '가입 신청 ' + m.reqs + '건이 기다려요', d: '클럽 관리에서 승인 / 보류', a: 'data-act="homeReqs"' });
    if (!L.length) return '';
    var f = L[0], rest = L.slice(1);
    return '<div class="alrt"><button type="button" class="alrt-b cont" ' + (f.a || 'disabled') + '><b>' + esc(f.t) + '</b>' + (f.a ? LZ.ic('chev') : '') + '</button>' +
      LZ.kw('', '<b>' + esc(f.t) + '</b>' + (f.d ? ' · ' + esc(f.d) : '') + (rest.length ? '<br>' + rest.map(function (x) { return '<button type="button" class="lnk2" ' + (x.a || 'disabled') + '>' + esc(x.t) + '</button>'; }).join('<br>') : '')) + '</div>';
  }
  LZ.homeAlerts = homeAlerts;
  LZ.screens.home = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (!S.me) { root.innerHTML = LZ.hdr('클럽') + LZ.skeleton(5); await LZ.refreshMe(); if (!alive()) return; }
      var me = S.user, m = S.me, moims = m.moims || [], adm = me.kind === 'admin';
      var ck = LZ.cacheGet('courses:' + S.br), book = '내 기록만 모아 보기';
      if (ck && ck.courses) { var mine = ck.courses.filter(function (c) { return c.mine > 0; }), done = mine.filter(function (c) { return c.mine >= (c.stage === 'done' ? 18 : 9); }); book = '코스 ' + mine.length + ' · 완료 ' + done.length; }
      var capN = moims.filter(function (x) { return x.role === 'cap'; }).length;
      var li = function (icon, t, s, attrs) { return '<button type="button" class="li cont" ' + attrs + '>' + LZ.ic(icon, 'gi') + '<div class="t"><b>' + t + '</b>' + (s ? '<span class="su">' + s + '</span>' : '') + '</div>' + LZ.ic('chev') + '</button>'; };
      root.innerHTML = LZ.hdr('클럽') + '<div id="syncbar" class="sync wait" hidden></div><div class="wrap v8">' +
        '<div class="hme"><button type="button" class="hav" data-go="me" aria-label="내 정보 · 프로필 사진">' + LZ.avatar(me, 'lg') + '</button><div class="t"><h1 class="vt hi hname">' + (adm ? '관리자님, 안녕하세요' : esc(LZ.nim(me.nick)) + ', 안녕하세요') + '</h1><span class="su">' + (adm ? '관리자' : '') + (me.created ? (adm ? ' · ' : '') + '함께한 지 ' + LZ.daysSince(me.created) + '일' : '') + '</span></div></div>' +
        (!adm && m.own ? (function (o) { var n = (o.pay || 0) + (o.refund || 0) + (o.qna || 0) + (o.pw || 0) + (o.gold || 0); return n ? '<div class="admtd9"><button type="button" class="admtodo9" data-act="admEnter">' + LZ.ic('shield') + '<span><b>관리 · 처리할 일 ' + n + '건</b></span>' + LZ.ic('chev') + '</button><div class="admch9">' + [['결제', o.pay, 'pay'], ['환불', o.refund, 'refund'], ['문의', o.qna, 'qna'], ['비밀번호', o.pw, 'pwreq']].filter(function (x) { return x[1]; }).map(function (x) { return '<button type="button" data-act="admTo" data-v="' + x[2] + '">' + x[0] + ' <b>' + x[1] + '</b> ›</button>'; }).join('') + '</div></div>' : ''; })(m.own) : '') +
        homeAlerts(me, m) + (adm ? '' : banner(me, m, book)) +
        (adm ? LZ.admNote() + '<button type="button" class="btn o" data-go="dash">' + LZ.ic('gear') + '관리 현황판</button>'
          : '') +
        (m.round ? '<div class="sec">진행 중</div><div class="list">' + li('flag', '라운드 ' + esc(m.round.code), esc(m.round.fname), 'data-go="round" data-p=\'' + esc(JSON.stringify({ id: m.round.id })) + '\'') + '</div>' : '') +
        (adm ? '' :   // v7.1.1 §13 관리자 계정 홈에는 '내 클럽'·클럽 수를 보이지 않음
        '<div class="mk9 mk9t mk3"><button type="button" data-go="find">' + LZ.ic('search') + '클럽 찾기</button><button type="button" data-go="make">' + LZ.ic('plus') + '클럽 만들기</button><button type="button" data-go="memFind">' + LZ.ic('user') + '회원 찾기</button></div>' +
        '<button type="button" class="kinv9" data-act="homeInvite">' + LZ.ic('kakao') + '<b>카카오로 친구 초대하기</b></button>' + waitRows(m) +
        '<div class="hdrr9"><span>내 클럽' + (moims.length ? ' ' + moims.length : '') + '</span>' + (moims.length ? '<button type="button" data-go="myclubs">모두 보기' + LZ.ic('chev') + '</button>' : '') + '</div>' +
        (moims.length ? '<div class="list clubs clubs9">' + moims.slice(0, 2).map(clubRow).join('') + '</div>' + (moims.length > 2 ? '<button type="button" class="lnk more9" data-go="myclubs">' + (moims.length - 2) + '개 더 보기</button>' : '')
          : '<div class="list clubs clubs9"><p class="muted" style="margin:0;padding:16px">아직 함께하는 클럽이 없어요. 위에서 클럽을 찾거나 만들어 보세요.</p></div>')) + '' + '</div>';
      LZ.paintSync(); LZ.fillImgs && LZ.fillImgs(root); bannerRun();
      setTimeout(function () { if (!LZ.cacheGet('courses:' + S.br)) LZ.api('courses', {}).then(function (r) { LZ.cacheSet('courses:' + S.br, r); }).catch(function () {}); }, 600);
      if ((adm || m.own) && !LZ.warmedA && LZ.need) { LZ.warmedA = 1; setTimeout(function () { LZ.need('admin').catch(function () {}); }, 1800); }
      if (!adm && !LZ.warmed) { LZ.warmed = 1; setTimeout(function () { if (LZ.cur().name !== 'home') return; moims.slice(0, 3).forEach(function (m, i) { setTimeout(function () { LZ.warm('moimGet', { id: m.id }); }, i * 400); });  }, 1200); }   // v9.3.1 내 클럽 · 필드 탭 · 단체 화면을 미리   // 코스 목록 미리 받아 두기
      if (LZ.firstGuide) { LZ.firstGuide = false; LZ.coach('home', [{ sel: '.hbn', text: '<b>내 수첩</b> — 내 기록만 모아 봐요. 어느 클럽에서 적어도 기록은 하나예요.' }, { sel: moims.length ? '.clubs .li' : '[data-go="find"]', text: moims.length ? '<b>클럽</b> — 채팅 · 사진첩 · 모임 투표 · 소식을 함께 봐요.' : '<b>클럽 찾기</b> — 공개 클럽에 가입 신청하거나, 캡틴이 준 코드 6자리로 들어가요.' }, { sel: '[data-tab="courses"]', text: '<b>스크린</b> — 내 수첩이에요. 코스를 열면 수첩 표가 나오고, 줄을 눌러 좌우 · 볼스피드를 적어요.', pos: 'above' }, { sel: '[data-tab="field"]', text: '<b>필드</b> — 점수판과 시상식. 2~5명이 쳐도 시상식이 열려요.', pos: 'above' }]); }
    }
  };
  /* ───── v9 색이 흐르는 배너: 첫 장 사용법 · 5초마다 넘어가고 밀어서 넘겨요 ───── */
  function banner(me, m, book) {
    /* v9.33 길잡이 배너: 열 때마다 다른 6장(아직 안 본 것부터) · 누르면 그 길잡이 한 장 */
    var sl = (LZ.gdPick ? LZ.gdPick(6) : []).map(function (g, i) { return { c: 'b' + (i % 5 + 1), k: g.k + ' · 길잡이 ' + g.no + ' / ' + g.of, t: g.t, s: esc(g.s), a: 'data-go="gd" data-p=\'' + esc(JSON.stringify({ id: g.id })) + '\'' }; });
    return '<div class="hbn" role="region" aria-roledescription="배너" aria-label="안내 배너"><div class="hbn-t">' + sl.map(function (x, i) { return '<button type="button" class="hbn-s ' + x.c + '" ' + x.a + ' aria-label="' + esc(x.k + ' · ' + x.t) + '"><span class="k">' + esc(x.k) + '</span><b class="v9one">' + esc(x.t) + '</b><span class="s v9one">' + x.s + '</span></button>'; }).join('') + '</div>' +
      '<div class="hbn-d" aria-hidden="true">' + sl.map(function (x, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div><button type="button" class="lnk gdall9" data-go="gdList">길잡이 모두 보기</button></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-tabgo]'); if (b) LZ.go(b.dataset.tabgo, {}, { reset: true }); });
  /** 이어서 플레이: 코스 이름 · 진행 막대 · “7홀 ›” */
  /* v9.30 첫 화면(내 수첩) 맨 위: 이어서 치기 큰 단추 — 마지막에 적던 코스 · 그 홀로 바로 */
  LZ.resumeBtn = function () {
    var l = S.me && S.me.last; if (!l || !S.user || S.user.kind === 'admin') return '';
    var n = l.n || 18, f = l.filled || 0, hn = l.hole > 8 ? '후반 ' + (l.hole - 8) + '홀' : (l.hole + 1) + '홀';
    return '<button type="button" class="rsb9" data-act="resume" aria-label="이어서 치기 · ' + esc(l.name) + ' ' + hn + '부터"><span class="pl">' + LZ.ic('play') + '</span><span class="t"><small>이어서 치기</small><b>' + esc(l.name) + '</b><span class="bar"><i style="width:' + Math.round(f / n * 100) + '%"></i></span></span><em>' + hn + '<small>부터</small></em></button>';
  };
  /* ───── v9.33 회원 찾기 · 회원 묶음: 여러 명 체크 → 새 클럽 만들기 / 내 클럽에 넣기(그 클럽 회원이면 누구나 · 한 번에 10명 · 자리만큼) ───── */
  var MF = { mid: '', q: '', f: 'new', sel: {}, d: null, tm: 0 };
  function mfMax() { var d = MF.d || {}, mx = d.max || 10; return d.club && d.club.room < 999 ? Math.min(mx, Math.max(0, d.club.room)) : mx; }
  function mfPaint(root) {
    root = root || $('#app'); var d = MF.d, n = Object.keys(MF.sel).length, mx = mfMax(), ch = function (k, t, c) { return '<button type="button" class="' + (MF.f === k && !MF.q ? 'on' : '') + '" data-act="mfF" data-v="' + k + '" aria-pressed="' + (MF.f === k && !MF.q) + '">' + t + ' <b>' + c + '</b></button>'; };
    root.innerHTML = LZ.hdr('회원 찾기', { back: true }) + '<div class="wrap v8 mf9">' + (d.club ? '<p class="mfk9"><b>' + esc(d.club.name) + '</b>에 넣기 · ' + (d.club.room < 0 ? '지금은 새 회원을 받을 수 없어요' : d.club.room >= 999 ? '자리 넉넉함' : '남은 자리 ' + d.club.room + '개') + '</p>' : '') +
      '<label class="srch9 big9s">' + LZ.ic('search') + '<input type="search" id="mfQ" value="' + esc(MF.q) + '" placeholder="닉네임 찾기 · 초성도 돼요" aria-label="닉네임으로 회원 찾기" autocomplete="off"></label>' +
      '<div class="mfl9" role="group" aria-label="회원 고르기">' + ch('new', '새 회원', d.cnt.neu) + ch('none', '클럽 없는 회원', d.cnt.none) + ch('all', '모두', d.cnt.all) + '</div>' +
      (d.list.length ? '<div class="list mfr9">' + d.list.map(function (x) { var on = !!MF.sel[x.uid]; return '<button type="button" class="li mrow' + (on ? ' on' : '') + (x.no ? ' no' : '') + '" data-act="mfTg" data-v="' + esc(x.uid) + '" aria-pressed="' + on + '"' + (x.no ? ' aria-disabled="true"' : '') + '><i class="ckb9' + (on ? ' on' : '') + '" aria-hidden="true"></i>' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + '</b><span class="su">' + (x.no ? esc(x.no) : '가입 ' + x.days + '일 · ' + (x.clubs ? '클럽 ' + x.clubs + '개' : '클럽 없음')) + '</span></div></button>'; }).join('') + '</div>' : '<div class="empty">찾는 회원이 없어요.</div>') +
      '</div><div class="mfb9"><b>' + n + '명 고름<small>' + (d.club && d.club.room < 999 ? '자리 ' + Math.max(0, d.club.room) + '개' : '한 번에 ' + (d.max || 10) + '명까지') + '</small></b>' + (d.club ? '<button type="button" class="btn" data-act="mfAdd"' + (n && mx > 0 ? '' : ' disabled') + '>이 클럽에 넣기</button>' : '<button type="button" class="btn o" data-act="mfMine"' + (n ? '' : ' disabled') + '>내 클럽에 넣기</button><button type="button" class="btn" data-act="mfNew"' + (n ? '' : ' disabled') + '>새 클럽 만들기</button>') + '</div>';
    LZ.fillImgs && LZ.fillImgs(root);
    var i = $('#mfQ', root); if (i) i.addEventListener('input', function () { MF.q = i.value; clearTimeout(MF.tm); MF.tm = setTimeout(async function () { try { MF.d = await LZ.api('memFind', { q: MF.q, f: MF.f, mid: MF.mid }); } catch (e) { return; } if (LZ.cur().name !== 'memFind') return; var p = i.selectionStart; mfPaint(); var j = $('#mfQ'); if (j) { j.focus(); try { j.setSelectionRange(p, p); } catch (e2) { /* 그만 */ } } }, 400); });
  }
  LZ.screens.memFind = {
    tab: 'home',
    show: async function (p, root, alive) {
      var mid = p.mid || ''; if (MF.mid !== mid || !p.keep) { MF = { mid: mid, q: '', f: 'new', sel: {}, d: null, tm: 0 }; p.keep = 1; }
      root.innerHTML = LZ.hdr('회원 찾기', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('memFind', { q: MF.q, f: MF.f, mid: mid }); if (!alive()) return; if (d.cnt.neu === 0 && MF.f === 'new' && !MF.q) { MF.f = 'all'; d = await LZ.api('memFind', { f: 'all', mid: mid }); if (!alive()) return; } MF.d = d; mfPaint(root);
    }
  };
  LZ.act.mfF = async function (el, v) { MF.f = v; MF.q = ''; try { MF.d = await LZ.api('memFind', { f: v, mid: MF.mid }); mfPaint(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.mfTg = function (el, uid) {
    var x = (MF.d.list || []).filter(function (y) { return y.uid === uid; })[0]; if (!x) return; if (x.no) { LZ.toast(x.no + ' · 넣을 수 없어요', 2500); return; }
    if (MF.sel[uid]) delete MF.sel[uid]; else { var mx = mfMax(); if (Object.keys(MF.sel).length >= mx) { LZ.toast(MF.d.club && MF.d.club.room < (MF.d.max || 10) ? '자리가 ' + Math.max(0, MF.d.club.room) + '개 남았어요. ' + Math.max(0, MF.d.club.room) + '명만 골라 주세요' : '한 번에 ' + (MF.d.max || 10) + '명까지 넣을 수 있어요', 3500); return; } MF.sel[uid] = x.nick; }
    var y = LZ.sy(); mfPaint(); LZ.sto(y);
  };
  function mfIds() { return Object.keys(MF.sel); }
  async function mfDo(mid, name) {
    var ids = mfIds(), nm = ids.map(function (k) { return MF.sel[k]; });
    if (!(await LZ.confirm(nm.length + '명을 “' + name + '”에 넣을까요?', nm.join(' · ') + ' · 바로 회원이 되고 알림이 가요. 원하지 않는 분은 탈퇴하기로 나갈 수 있어요.', '넣기'))) return;
    try { LZ.busy(true, '넣는 중…'); var r = await LZ.api('memAdd', { mid: mid, uids: ids }, { retry: 0 }); LZ.busy(false); await LZ.refreshMe().catch(function () {}); LZ.toast(r.added.length + '명을 넣었어요' + (r.skip.length ? ' · ' + r.skip.length + '명은 건너뜀(' + r.skip[0].why + ')' : ''), 4500); MF.sel = {}; LZ.go('club', { id: mid }, { replace: true }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); if (e.code === 'seat') { try { MF.d = await LZ.api('memFind', { q: MF.q, f: MF.f, mid: mid }); if (MF.mid === mid) mfPaint(); } catch (e2) { /* 그대로 */ } } }
  }
  LZ.act.mfAdd = function () { if (MF.d && MF.d.club && mfIds().length) mfDo(MF.d.club.id, MF.d.club.name); };
  LZ.act.mfNew = function () { LZ.mfSel = mfIds().map(function (k) { return { uid: k, nick: MF.sel[k] }; }); LZ.go('make'); };
  LZ.act.mfMine = function () {
    var ms = (S.me && S.me.moims) || []; if (!ms.length) { LZ.toast('아직 함께하는 클럽이 없어요 · 새 클럽을 만들어 주세요', 3500); return; }
    if (ms.length === 1) { mfDo(ms[0].id, ms[0].name); return; }
    LZ.sheet('<h2>어느 클럽에 넣을까요?</h2>' + ms.map(function (x, i) { return '<button type="button" class="opt" data-act="mfPick" data-v="' + i + '"><b>' + esc(x.name) + '</b><span>회원 ' + Number(x.n !== undefined ? x.n : Math.max(0, (x.members || 0) - 1)) + '명</span></button>'; }).join(''));
  };
  LZ.act.mfPick = function (el, v) { LZ.closeSheet(); var m = ((S.me && S.me.moims) || [])[+v]; if (m) mfDo(m.id, m.name); };
  /* v9.31 목록 끌어서 차례 바꾸기(회원마다 기억) — 줄이 둘 넘을 때만 손잡이 */
  function ordOn(box, k, local) {
    if (!box || !LZ.dragSort) return; var rows = box.querySelectorAll('[data-oid]'); if (rows.length < 2) return;
    [].forEach.call(rows, function (r) { if (!r.querySelector('.dh9')) { var b = r.querySelector('b'); r.insertAdjacentHTML('afterbegin', LZ.dh9(b ? b.textContent : '')); } });
    LZ.dragSort(box, '[data-oid]', function (ids) { try { if (local) local(ids); } catch (e) { /* 화면만 */ } LZ.api('ordSet', { k: k, ids: ids }, { retry: 0, quiet: 1 }).then(function () { LZ.toast('차례를 기억했어요', 1800); }).catch(function (e) { LZ.toast(LZ.errText(e), 4000); }); });
  }
  /* v9.30 캡틴 승인을 기다리는 클럽 */
  function waitRows(m) { var w = (m && m.waits) || []; return w.length ? '<div class="list clubs clubs9 wt9">' + w.map(function (x) { return '<div class="li"><div class="t"><b>' + esc(x.name) + '</b><span class="su">캡틴이 받아 주면 여기에 생겨요</span></div><span class="pill wtp9">캡틴 승인 대기 중</span></div>'; }).join('') + '</div>' : ''; }
  LZ.waitRows = waitRows;
  /* v9.30 클럽 탭: 카카오로 친구 초대하기 — 클럽이 하나면 바로, 여럿이면 고르고, 없으면 앱만 소개 */
  function homeInvGo(m) { if (m && m.code) LZ.kakaoShare(clubInvText(m), inviteUrl(m)); else LZ.kakaoShare('⛳ 파크골프 공략수첩\n홀마다 방향 · 볼스피드를 적는 수첩 · 무료', LZ.APP_URL + '?ref=' + S.user.uid + '&inv=0'); }
  LZ.act.admTo = function (el, v) { LZ.goTo('adm:' + v); };   /* v9.30 처리할 일 단추 → 그 화면으로 바로 */
  LZ.act.homeInvite = function () {
    var ms = ((S.me && S.me.moims) || []).filter(function (x) { return x.code; });
    if (ms.length < 2) { homeInvGo(ms[0]); return; }
    LZ.sheet('<h2>어느 클럽으로 초대할까요?</h2>' + ms.map(function (x, i) { return '<button type="button" class="opt" data-act="homeInvPick" data-v="' + i + '"><b>' + esc(x.name) + '</b><span>링크를 누르면 가입 신청까지</span></button>'; }).join(''));
  };
  LZ.act.homeInvPick = function (el, v) { LZ.closeSheet(); var ms = ((S.me && S.me.moims) || []).filter(function (x) { return x.code; }); homeInvGo(ms[+v]); };
  function resumeCard(m) {
    var l = m.last; if (!l) return '';
    var n = l.n || 18, f = l.filled || 0, hn = l.hole > 8 ? (l.hole - 8) + '홀 (' + (l.hole + 1) + ')' : (l.hole + 1) + '홀';
    return '<div class="rsm9"><span class="k">이어서 플레이</span><b class="v9one">' + esc(l.name) + '</b><div class="rw"><span class="bar"><i style="width:' + Math.round(f / n * 100) + '%"></i></span><span class="n">' + f + ' / ' + n + '홀</span><button type="button" class="go" data-act="resume" aria-label="' + esc(l.name) + ' ' + hn + '부터 이어서 플레이">' + hn + ' ›</button></div></div>';
  }
  /** 홈 화면에 추가 줄(× 로 닫으면 다시 안 보여요) */
  function a2hsRow() {
    var P = LZ.pwa; if (!P || P.standalone() || store.get('lz.installed') === '1' || store.get('lz.a2hsOff') === '1') return '';
    return '<div class="a2h9"><span class="pl">' + LZ.ic('plus') + '</span><div class="t"><b>홈 화면에 추가</b><small>설치 없이 앱처럼 열려요</small></div><button type="button" class="how" data-act="a2hs">방법</button><button type="button" class="x" data-act="a2hsOff" aria-label="닫기">' + LZ.ic('x') + '</button></div>';
  }
  LZ.act.a2hsOff = function (el) { store.set('lz.a2hsOff', '1'); var r = el.closest('.a2h9'); if (r) r.remove(); };
  var bnT = 0;
  function bannerRun() {
    clearInterval(bnT); var t = $('.hbn-t'); if (!t) return;
    var n = t.children.length, dots = $$('.hbn-d i'), cur = 0;
    var go = function (k) { cur = (k + n) % n; t.scrollTo({ left: cur * t.clientWidth, behavior: 'smooth' }); };
    t.addEventListener('scroll', function () { var k = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); cur = k; dots.forEach(function (d, i) { d.classList.toggle('on', i === k); }); }, { passive: true });
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && n > 1) bnT = setInterval(function () { if (!document.body.contains(t)) { clearInterval(bnT); return; } if (!document.hidden) go(cur + 1); }, 5000);
    t.addEventListener('pointerdown', function () { clearInterval(bnT); }, { passive: true });
  }
  LZ.act.a2hs = function () { if (LZ.pwa) LZ.pwa.guide(); };
  LZ.act.openMyBook = function () { LZ.go('courses', {}, { reset: true }); };
  LZ.act.openClubCourses = async function (el, id) { if (id && id !== '_me') store.set('lz.cmpBr', id); if (id !== S.br) { try { await LZ.api('useBranch', { br: id }); } catch (e) { LZ.toast(LZ.errText(e)); return; } } LZ.go('courses', {}, { reset: true }); };
  LZ.act.resume = async function () { var l = S.me.last; if (l.br !== S.br) { try { await LZ.api('useBranch', { br: l.br }); } catch (e) { /* 무시 */ } } LZ.go('play', { id: l.cid, hole: l.hole || 0, auto: 1 }); };   // v8 이어서 플레이: 그 홀로 바로
  LZ.act.homeReqs = function () { var m = (S.me.moims || []).filter(function (x) { return (x.role === 'cap' || x.role === 'mgr') && x.reqs; })[0] || (S.me.moims || []).filter(function (x) { return x.role === 'cap' || x.role === 'mgr'; })[0]; if (m) LZ.go('club', { id: m.id, reqs: 1 }); else LZ.go('home'); };

  /* ───── v9 내 클럽(따로 목록): 내 클럽 전부 · 8px 색 띠 · 클럽 찾기 · 만들기 ───── */
  LZ.screens.myclubs = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (!S.me) { root.innerHTML = LZ.hdr('내 클럽', { back: true }) + LZ.skeleton(4); await LZ.refreshMe(); if (!alive()) return; }
      var me = S.user, moims = S.me.moims || [], capN = moims.filter(function (x) { return x.role === 'cap'; }).length, sc = S.me.seat || {};
      root.innerHTML = LZ.hdr('내 클럽', { back: true }) + '<div class="wrap">' +
        '<h1 class="ct9">내 클럽 ' + moims.length + '개</h1><p class="cap9">운영 ' + capN + '개' + (me.pass && !me.pass.blue.unl ? ' · 무료 만들기 ' + me.pass.blue.left + '번 남음' : '') + '</p>' +
        waitRows(S.me) + (moims.length ? '<div class="list clubs clubs9">' + moims.map(clubRow).join('') + '</div>' : '<div class="list"><p class="muted" style="margin:0;padding:16px">아직 함께하는 클럽이 없어요. 아래에서 찾거나 만들어 보세요.</p></div>') +
        '<div class="mk9"><button type="button" data-go="find">' + LZ.ic('search') + '클럽 찾기</button><button type="button" data-go="make">' + LZ.ic('plus') + '클럽 만들기</button></div></div>';
      ordOn(root.querySelector('.clubs9:not(.wt9)'), 'clubs', function (ids) { S.me.moims = ids.map(function (id) { return moims.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean); });
    }
  };

  /* ───── 클럽 ───── */
  var CL = { d: null };
  /* v8 클럽: 위 막대 "클럽" · ⋯(캡틴·매니저 메뉴) / 본문 제목 = 클럽 이름 · "회원 16명 / 20자리 (회원권 2장) · 지역" · 캡틴 대시보드 · 가입 신청 · 회원(레벨 점수 순) · 자리 */
  LZ.screens.club = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('클럽', { back: true }) + LZ.skeleton(6);
      var d = await LZ.api('moimGet', { id: p.id }); if (!alive()) return; CL.d = d;
      /* v9.22 안 쓰는 화면(모임 · 소식)을 미리 받던 것은 뺐어요 */
      var m = d.moim, cap = d.cap, staff = d.staff || cap, me = S.user, s = d.seat || {}, nReq = (d.reqs || []).length;
      var li = function (icon, t, su, attr, end) { return '<button type="button" class="li" ' + attr + '>' + (icon ? LZ.ic(icon, 'gi') : '') + '<div class="t"><b>' + t + '</b>' + (su ? '<span class="su">' + su + '</span>' : '') + '</div>' + (end || '') + LZ.ic('chev') + '</button>'; };
      var info = [];
      if (m.meet) info.push(LZ.ic('pin') + ' ' + esc(m.meet)); if (m.chal) info.push(LZ.ic('star') + ' ' + esc(m.chal.name) + ' ' + m.chal.goal + '홀 · ' + m.chal.done + '/' + m.chal.members + '명 달성 · 나 ' + m.chal.mine); if ((d.news || []).length) info.push(LZ.ic('note') + ' ' + esc(d.news[0].title));
      var hand = m.hand ? (m.hand.mine ? '<div class="card handc">' + LZ.ic('star') + '<div><b>캡틴을 넘겨받으시려면</b><p class="muted">이 클럽은 무료 만들기으로 열린 클럽이라 받는 분의 무료 만들기이 필요해요. 둘 중 하나를 해 주시면 바로 넘어와요.</p>' +
          '<div class="col">' + (me.pass && me.pass.blue.left > 0 ? '<button type="button" class="btn sm" data-act="handTake">' + LZ.ic('check') + '무료 만들기으로 받기</button>' : '<button type="button" class="btn o sm" data-act="handBlue">블루 확보하기(내 클럽 닫기 안내)</button>') +
          '<button type="button" class="btn sm" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red', take: m.id })) + '\'>자리 추가 사서 인수하기</button></div></div></div>'
        : cap ? '<div class="card handc">' + LZ.ic('clock') + '<div><b>' + LZ.nimE(m.hand.toNick) + '께 캡틴 넘기기를 기다려요</b><p class="muted">이 클럽은 무료 만들기으로 열린 클럽이에요. 받는 분이 내 클럽 하나를 닫아 무료 만들기을 확보하거나 자리 추가 1장을 사서 인수하면 넘어가요. 넘어가면 내 무료 만들기 1장이 돌아와요.</p><div class="row"><button type="button" class="btn o sm" data-act="handRemind" style="margin:0">안내 다시 보내기</button><button type="button" class="btn g sm" data-act="handCancel" style="margin:0">넘기기 멈추기</button></div></div></div>' : '') : '';
      var mem = (d.members || []).slice().sort(function (a, b) { return (b.cap - a.cap) || (b.mgr - a.mgr) || ((b.pts || 0) - (a.pts || 0)) || (a.joined - b.joined); });   // 캡틴·매니저 다음은 레벨 점수 순
      var seatLine = m.staffClub || s.staffClub ? '회원 ' + (m.members || mem.length) + '명 · 자리 제한 없음' : '회원 ' + (s.n !== undefined ? s.n : m.members) + '명 / ' + (s.live !== undefined ? s.live : m.seats) + '자리';
      root.innerHTML = LZ.hdr('클럽', { back: true, btns: staff ? '<button type="button" class="tb" data-act="capToggle" aria-label="클럽 관리 메뉴">' + LZ.ic('more') + '</button>' : '' }) + '<div class="wrap v8 clubv8"' + LZ.clubCol(m) + '>' +
        '<div class="ccov9"><h1 class="cname">' + esc(m.name) + '</h1><div class="csub">' + seatLine + (m.area ? ' · ' + esc(m.area) : '') + '</div>' +
        '<div class="cchips">' + (m.live ? '<span class="pill">지금 기록 중 ' + m.live + '명</span>' : '') + (m.locked ? '<span class="pill">' + LZ.ic('lock') + ' 잠김</span>' : '') + '<span class="small">캡틴 ' + LZ.nimE(m.captainNick) + (m.created ? ' · 함께한 지 ' + LZ.daysSince(m.created) + '일' : '') + '</span></div></div>' +
        (m.created ? LZ.celebrate(m) : '') +
        (m.locked ? '<div class="box err" style="margin-top:8px">' + LZ.ic('lock') + ' ' + esc(m.lockWhy || '이 클럽은 잠겨 있어요') + (staff && m.none ? '<div class="row" style="margin-top:8px"><button type="button" class="sm2" data-act="clubGrow">자리 늘리기</button>' + (cap ? '<button type="button" class="sm2 g" data-act="clubClose">클럽 닫기</button>' : '') + '</div>' : '') + '</div>' : '') +
        (m.meLock ? '<div class="box warn" style="margin-top:8px">' + LZ.ic('lock') + ' 자리가 모자라 지금은 <b>보기만</b> 할 수 있어요. 캡틴이 회원권을 넣으면 바로 풀려요. 내 수첩에는 그대로 적을 수 있어요.</div>' : '') +
        hand +
        (!d.me ? '<div class="card"><p style="margin:0 0 6px">이 클럽의 회원님이 아니에요.</p><button type="button" class="btn" data-act="applyClub" data-v="' + esc(m.id) + '">가입 신청</button></div>' : '') +
        (d.me ? (function () {
          var pm = esc(JSON.stringify({ mid: m.id })), cl = d.chatLast, cim = cl && cl.kind && cl.kind.indexOf('img:') === 0, ab = d.album || { n: 0, imgs: [] }, nn = newsNew(m.id, d.news), n0 = (d.news || [])[0];
          return '<button type="button" class="cc9 chat" data-go="chat" data-p=\'' + pm + '\'><span class="ci">' + LZ.ic('chat') + '</span><span class="cb"><b>채팅' + (d.chatNew ? '<em class="cnt">새 글 ' + (d.chatNew > 99 ? '99+' : d.chatNew) + '</em>' : '') + '</b><small>' + (cl ? (cl.nick ? esc(cl.nick) + ' · ' : '') + esc(cim ? '사진' + (cl.text ? ' · ' + cl.text : '') : cl.text || '(지운 글)') : '첫 인사를 남겨 보세요') + '</small></span>' + (cl ? '<span class="ct">' + LZ.ago(cl.at) + '</span>' : '') + LZ.ic('chev') + '</button>' +
 '<button type="button" class="cc9 cbk" data-go="clubBook" data-p=\'' + pm + '\'><span class="ci">' + LZ.ic('book') + '</span><span class="cb"><b>코스 가진 회원</b><small>찾아서 요청</small></span>' + LZ.ic('chev') + '</button>' +
            '<button type="button" class="cc9 alb" data-go="album" data-p=\'' + pm + '\'><span class="cb"><b>사진첩' + (ab.n ? '<em class="n">사진 ' + ab.n + '</em>' : '') + '</b>' + (ab.imgs.length ? '<span class="th">' + ab.imgs.map(function (id) { return '<img data-img="' + esc(id) + '" alt="">'; }).join('') + '</span>' : '<small>모임 · 라운드 사진을 올려 함께 봐요</small>') + '</span>' + LZ.ic('chev') + '</button>' +
            '';
        })() : '') +
        (staff ? '<div class="list cstaff">' +
          li('user', '가입 신청', nReq ? (m.staffClub ? '승인 / 보류' : (s.n || 0) >= (s.eff || 0) ? '자리가 다 찼어요 · 회원권을 넣어 ' + (s.size || 10) + '자리를 늘려 주세요' : '승인 / 보류 · 빈자리 ' + ((s.eff || 0) - (s.n || 0)) + '자리') : '새 신청이 없어요', 'data-act="clubReqs"', nReq ? '<span class="cnt" aria-label="가입 신청 ' + nReq + '건">' + nReq + '</span>' : '') +
          (cap && (s.need || s.locked) ? li('lock', '남길 회원 고르기', '자리가 모자라면 고른 분이 먼저 남아요(매니저는 늘 남음)', 'data-go="clubKeep" data-p=\'' + esc(JSON.stringify({ id: m.id })) + '\'') : '') + '</div>' : '') +
        (d.me ? '<div class="sec">' + LZ.kw('회원 ' + mem.length, '코스 = 수첩에 있는 코스 수 · 완료 = 다 적음 · 파거리 = 파 · 거리가 덜 된 코스 · 볼속도 = 볼스피드가 덜 된 코스') + '</div><div class="list cmem">' + mem.map(function (x) {
          var nx = LZ.lvNext(x.pts);
          var me9 = x.uid === S.user.uid, cs = x.cs || { a: 0, d: 0, p: 0, s: 0, z: 0 };
          return '<' + (me9 ? 'div' : 'button type="button" data-act="memTap" data-v=\'' + esc(JSON.stringify({ uid: x.uid, nick: x.nick })) + '\'') + ' class="li mrow">' + LZ.avatar(x) + '<div class="t"><b>' + LZ.nm(x.nick) + (x.cap ? ' <span class="pill cap">캡틴</span>' : x.mgr ? ' <span class="pill mgr">매니저</span>' : '') + (x.live ? ' <span class="pill">기록 중</span>' : '') + (x.on ? ' <span class="pill on9">접속 중</span>' : '') + (x.lock ? ' <span class="pill">보기만</span>' : x.keep && staff ? ' <span class="pill">남길 회원</span>' : '') + (x.test && S.user.kind === 'admin' ? ' <span class="pill">' + LZ.ic('flask') + '테스트</span>' : '') + '</b><span class="su mcs9">코스 <b>' + cs.a + '</b> · 완료 ' + cs.d + ' · 파거리 ' + (cs.p || 0) + ' · 볼속도 ' + (cs.s || 0) + '</span></div>' + (me9 ? '</div>' : LZ.ic('chev') + '</button>');
        }).join('') + '</div>' : '') +
        (d.me && d.seat ? LZ.seatCard(m, d, staff) : '') +
        (d.me ? '<div class="cinv9"><span class="lb9">클럽 코드</span><button type="button" class="code9" data-act="copy" data-v="' + esc(m.code) + '" aria-label="클럽 코드 ' + esc(m.code) + ' 복사">' + esc(m.code.slice(0, 3) + ' ' + m.code.slice(3)) + '</button><small class="cp9">눌러서 복사</small>' +
          '<button type="button" class="btn kakao" data-act="clubInvSheet">' + LZ.ic('kakao') + '회원 초대하기</button><button type="button" class="btn o" data-go="memFind" data-p=\'' + esc(JSON.stringify({ mid: m.id })) + '\'>' + LZ.ic('user') + '회원 찾아 넣기</button></div>' : '') +
        (d.me ? '<button type="button" class="btn g cexit9" data-act="clubExit">클럽 나가기</button>' : '') +
        (d.me && d.me !== 'cap' ? '<button type="button" class="lnk cquit9" data-act="clubLeave">클럽 탈퇴하기</button>' : '') + '</div>';
      if (LZ.fillImgs) LZ.fillImgs(root);
      if (p.reqs && staff) LZ.act.clubReqs();
      else if (p.manage && staff) { p.manage = 0; LZ.act.capToggle(); }   // 한 번만(다시 그릴 때 메뉴가 다른 창을 덮지 않게)
    }
  };
  /** v8 클럽 ⋯ 메뉴(캡틴·매니저): (v8.1 가입 신청은 본문 줄에만) 매니저 · 캡틴 넘기기 · 내보내기 · 자리 늘리기 · 회원권 옮기기 · 남길 회원 · 공지 · 모임 · 챌린지 · 정보 · QR · 알림 · 공개 · 바로 가입 · 클럽 닫기 */
  LZ.act.capToggle = function () {
    var d = CL.d; if (!d) return; var m = d.moim, cap = d.cap, isMgr = d.me === 'mgr', s = d.seat || {}, mgrN = (d.members || []).filter(function (x) { return x.mgr; }).length;
    var mineMv = (s.packs || []).filter(function (p) { return p.owner === S.user.uid && (p.kind === 'red' || p.kind === 'gold'); });
    var o = function (t, su, attr) { return '<button type="button" class="opt" ' + attr + '><b>' + t + '</b>' + (su ? '<span>' + su + '</span>' : '') + '</button>'; };
    LZ.sheet('<h2 id="clubMenu">' + esc(m.name) + '</h2>' + (isMgr ? '<p class="muted" style="margin:0 0 8px">매니저로 캡틴 일을 함께 해요 · 내보내기·캡틴 넘기기·클럽 닫기는 캡틴만</p>' : '') +
      (cap ? o('매니저 정하기', '캡틴을 돕는 분 · ' + mgrN + '/' + (s.mgrMax || 10) + '명', 'data-act="clubMgr"') + o('캡틴 넘기기', '전 캡틴은 매니저로', 'data-act="clubHand"') + o('내보내기', '회원님 고르기', 'data-act="clubKickList"') : '') +
      (m.staffClub ? '' : o('자리 늘리기', LZ.seatTxt(m) + ' · 10자리 추가', 'data-act="clubGrow"')) +
      (mineMv.length ? o('회원권 옮기기', '내가 넣은 회원권 ' + mineMv.length + '장', 'data-act="clubPackMove"') : '') +
      (cap && (s.need || s.locked) ? o('남길 회원 고르기', '자리가 모자라면 고른 분이 먼저 남아요', 'data-go="clubKeep" data-p=\'' + esc(JSON.stringify({ id: m.id })) + '\'') : '') +
      o('공지 쓰기', '클럽 회원님께 알림', 'data-go="noticeEdit" data-p=\'' + esc(JSON.stringify({ br: m.id })) + '\'') +
      o('이달의 챌린지', m.chal ? esc(m.chal.name) + ' ' + m.chal.goal + '홀' : '예: 양주1구장CD 18홀 채우기', 'data-act="clubChal"') +
      o('이름·지역·색', '클럽 정보 바꾸기', 'data-act="clubSet"') +
      '<div class="tgl"><span>클럽 찾기에 보이기<span class="muted">끄면 비공개 · 클럽 코드·초대 링크로만 가입</span></span>' + LZ.sw(m.pub, 'clubPub') + '</div><div class="tgl"><span>초대 링크로는 바로 가입<span class="muted">캡틴 승인 없이 들어와요</span></span>' + LZ.sw(m.auto, 'clubAuto') + '</div>' +
      (cap ? o('클럽 닫기', '혼자일 때만', 'data-act="clubClose"') : '') +
      (isMgr ? o('매니저 그만두기', '회원으로 남아요', 'data-act="mgrQuit"') : ''));
  };
  LZ.act.clubKickList = function () {
    var d = CL.d, list = (d.members || []).filter(function (x) { return !x.cap && x.uid !== S.user.uid; });
    LZ.sheet('<h2>내보내기</h2><p class="muted">내보낸 분의 이 클럽 기록은 그분의 내 수첩으로 옮겨져요. 다시 가입 신청할 수 있어요.</p>' + (list.length ? list.map(function (x) { return '<div class="tgl"><span>' + LZ.nm(x.nick) + '<span class="muted">' + LZ.lvPts(x.pts) + ' · 기록 ' + x.holes + '홀</span></span><button type="button" class="sm2 r" data-act="clubKick" data-v="' + esc(JSON.stringify({ uid: x.uid, nick: x.nick })) + '">내보내기</button></div>'; }).join('') : '<div class="empty">내보낼 회원님이 없어요.</div>'));
  };
  /* 클럽 자리 카드(v7.1.0): "회원 24명 / 30자리 (회원권 3장)" 막대(캡틴은 자리 밖) · 회원권마다 기간·주인 · 캡틴·매니저는 자리 늘리기·옮기기 */
  LZ.seatCard = function (m, d, staff) {
    var s = d.seat;
    if (s.staffClub) return '<div class="card seatc"><div class="seath"><h3>' + LZ.ic('seat') + ' 자리</h3><span><b>' + m.members + '</b>명 · 자리 제한 없음</span></div><p class="muted" style="margin:4px 0 0">관리자가 운영하는 클럽이에요.</p></div>';
    var pct = Math.min(100, Math.round(s.n / Math.max(1, s.live) * 100));
    return '<div class="card seatc"><div class="seath"><h3>' + LZ.ic('seat') + ' 자리</h3><span><b>' + s.n + '</b>명 / ' + s.live + '자리</span></div><div class="bar seatbar' + (s.n > s.live ? ' over' : '') + '"><i style="width:' + pct + '%"></i></div>' +
      '<p class="hint" style="margin:4px 0 0">기본 ' + s.size + '자리 무료 · 캡틴은 자리에 안 들어가요</p>' +
      (s.locked ? '<p class="box err" style="margin:8px 0 0">' + LZ.ic('lock') + ' 자리가 모자라 ' + s.locked + '명이 보기만 하고 있어요. 자리를 늘리면 바로 풀려요.</p>' : '') +
      '</div>';   /* v8.1 자리 늘리기·회원권 옮기기는 ⋯ 한 곳에만(자리 카드는 자리 줄만) */
  };
  /* 자리 늘리기(v7.1.0): 레드·골드회원권 사서 넣기 또는 내 보관 회원권 넣기 */
  LZ.act.clubInvSheet = function () {
    LZ.sheet('<h2>회원 초대하기</h2><button type="button" class="opt" data-act="clubKakao"><b>카카오톡으로 보내기</b><span>링크를 누르면 가입 신청까지</span></button><button type="button" class="opt" data-act="clubQr"><b>QR 보여 주기</b><span>옆에 있는 분께</span></button><button type="button" class="opt" data-act="clubInvite"><b>문자로 보내기</b><span>초대 글 복사</span></button>');
  };
  LZ.act.clubGrow = function () {
    var d = CL.d, m = d.moim, s = d.seat || {}, sc = (S.me && S.me.seat) || {}, mine = s.mine || [], sz = s.size || 10;
    LZ.sheet('<h2>' + LZ.ic('seat') + ' 자리 늘리기</h2><p class="muted">지금 회원 ' + (s.n || 0) + '명 / ' + (s.live || sz) + '자리</p>' +
      (mine.length ? mine.map(function (p) { return '<button type="button" class="opt" data-act="packMoveTo" data-v=\'' + esc(JSON.stringify({ id: p.id, mid: m.id, name: m.name })) + '\'><b>사 둔 ' + (p.seats || sz) + '자리 넣기</b><span>이미 산 것 · 돈이 더 들지 않아요</span></button>'; }).join('') : '') +
      '<button type="button" class="opt" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red', mid: m.id })) + '\'><b>' + sz + '자리 추가 · ' + LZ.won(sc.seat_price || 2000) + '</b><span>여러 번 살 수 있어요</span></button>' +
      '<ul class="rule9"><li>이 클럽에만 써요</li><li>기간 없이 계속 써요</li><li>환불되지 않아요</li></ul>');
  };
  LZ.act.clubPackMove = function () {
    var d = CL.d, mine = (d.seat.packs || []).filter(function (p) { return p.owner === S.user.uid && (p.kind === 'red' || p.kind === 'gold'); });
    if (mine.length === 1) { LZ.act.packMove(null, JSON.stringify({ id: mine[0].id, from: d.moim.id })); return; }
    LZ.sheet('<h2>어느 회원권을 옮길까요?</h2>' + mine.map(function (p) { return '<button type="button" class="opt" data-act="packMove" data-v=\'' + esc(JSON.stringify({ id: p.id, from: d.moim.id })) + '\'><b>' + (LZ.PKN[p.kind] || '회원권') + ' · ' + p.seats + '자리</b><span>' + LZ.fmtYmd(p.start) + ' ~ ' + LZ.fmtYmd(p.end) + '</span></button>'; }).join(''));
  };
  /* 캡틴 넘겨받기(v7.1.0 §6) */
  LZ.act.handTake = async function () { try { CL.d = await LZ.api('moimTake', { id: CL.d.moim.id }); await LZ.refreshMe(); LZ.redraw(); LZ.toast('캡틴이 되셨어요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 5000); } };
  LZ.act.handBlue = function () {
    var own = (S.me && S.me.moims || []).filter(function (x) { return x.role === 'cap' && !x.staffClub; });
    LZ.sheet('<h2>무료 만들기 확보하기</h2><p class="muted">무료 만들기은 ' + ((S.me && S.me.seat && S.me.seat.free_clubs) || 2) + '장이에요. 내가 만든 클럽 하나를 닫으면 그 클럽의 무료 만들기이 돌아오고, 기다리던 캡틴 넘기기가 바로 마무리돼요. 클럽은 혼자일 때만 닫을 수 있어요(다른 회원님이 계시면 먼저 캡틴을 넘겨 주세요).</p>' +
      (own.length ? own.map(function (x) { return '<button type="button" class="opt" data-go="club" data-p=\'' + esc(JSON.stringify({ id: x.id, manage: 1 })) + '\'><b>' + esc(x.name) + '</b><span>' + esc(LZ.seatTxt(x)) + ' · 열어서 관리 → 클럽 닫기</span></button>'; }).join('') : '<div class="empty">내가 만든 클럽이 없어요.</div>') +
      '<button type="button" class="btn o" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red', take: CL.d.moim.id })) + '\'>대신 자리 추가 사서 인수하기</button>');
  };
  LZ.act.handRemind = async function () { try { CL.d = await LZ.api('moimHand', { id: CL.d.moim.id, remind: 1 }); LZ.redraw(); LZ.toast('받는 분께 안내를 다시 보냈어요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };
  LZ.act.leaveAsk = async function () { try { await LZ.api('moimLeave', { id: CL.d.moim.id, ask: 1 }); LZ.closeSheet(); LZ.toast('캡틴께 부탁을 보냈어요. 자리가 채워지면 탈퇴하실 수 있어요', 4500); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };
  LZ.act.handCancel = async function () { if (!(await LZ.confirm('캡틴 넘기기를 멈출까요?', '받는 분께 알림이 가요. 나중에 다시 넘길 수 있어요.', '멈추기', 'r'))) return; try { CL.d = await LZ.api('moimHand', { id: CL.d.moim.id, cancel: 1 }); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };
  /* 함께한 날 축하(100·200·365·1000일, 그날부터 7일 동안) */
  var CELEB = [100, 200, 365, 1000];
  LZ.celebrate = function (m) {
    var n = LZ.daysSince(m.created), hit = CELEB.filter(function (x) { return n >= x && n < x + 7; })[0];
    return hit ? '<div class="celeb">' + LZ.ic('trophy') + '<div><b>함께한 지 ' + (hit === 365 ? '1년' : hit + '일') + '</b><span>그동안 함께해 주셔서 고마워요. 회원님들께 축하 소식을 남겨 보세요.</span></div></div>' : '';
  };
  /* 남길 회원 고르기(캡틴): 자리가 모자라면 고른 분 → 먼저 들어온 분 순서로 남아요(캡틴은 자리 밖, 매니저는 늘 남음) */
  LZ.screens.clubKeep = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('남길 회원', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('moimGet', { id: p.id }); if (!alive()) return; CL.d = d;
      var s = d.seat, list = (d.members || []).filter(function (x) { return !x.cap && !x.mgr; }).sort(function (a, b) { return (b.keep - a.keep) || (a.joined - b.joined); }), any = list.some(function (x) { return x.keep; });
      var on = {}; list.forEach(function (x, i) { if (any ? x.keep : i < s.room) on[x.uid] = 1; });
      root.innerHTML = LZ.hdr('남길 회원', { back: true }) + '<div class="wrap"><div class="card"><p style="margin:0 0 6px">자리 <b>' + s.live + '자리</b>(회원권 ' + (s.passes || 0) + '장) · 회원 <b>' + s.n + '명</b>(캡틴 빼고)</p><p class="muted" style="margin:0">캡틴은 자리에 들어가지 않고, 매니저는 늘 남아요. 그 밖에 <b>' + s.room + '명</b>까지 고를 수 있고, 고르지 않은 분은 먼저 들어온 순서로 남아요. 남지 못한 분은 이 클럽을 <b>보기만</b> 해요. 회원권을 넣으면 바로 풀려요.</p></div>' +
        '<div class="card tight"><div class="seath"><h3>' + LZ.ic('user') + ' 회원님</h3><span id="keepN">' + Object.keys(on).length + ' / ' + s.room + '명</span></div>' + list.map(function (x) { return '<label class="li keepl"><input type="checkbox" class="kk" value="' + esc(x.uid) + '"' + (on[x.uid] ? ' checked' : '') + '><div class="t"><b>' + LZ.nm(x.nick) + (x.lock ? ' <span class="chip gray">보기만</span>' : '') + '</b><span class="su">들어온 날 ' + LZ.fmtDate(x.joined) + ' · 기록 ' + x.holes + '홀</span></div></label>'; }).join('') + '</div>' +
        '<button type="button" class="btn" data-act="keepSave">' + LZ.ic('check') + '이대로 정하기</button></div>';
      $$('.kk').forEach(function (c) { c.addEventListener('change', function () { var n = $$('.kk:checked').length; $('#keepN').textContent = n + ' / ' + s.room + '명'; $('#keepN').classList.toggle('over', n > s.room); }); });
    }
  };
  LZ.act.keepSave = async function () { var uids = $$('.kk:checked').map(function (c) { return c.value; }); try { CL.d = await LZ.api('moimKeep', { id: CL.d.moim.id, uids: uids }); LZ.toast('남길 회원을 정했어요', 3000); LZ.back(); } catch (e) { LZ.toast(LZ.errText(e), 5000); } };
  function inviteUrl(m) { return LZ.APP_URL + '?inv=' + m.code; }
  LZ.act.joinGuide = function () {
    var url = LZ.APP_URL + '?join=1', text = '⛳ 파크골프 공략수첩\n홀마다 방향 · 볼스피드를 적어 두는 내 수첩\n무료 · 1분이면 가입';
    LZ.inviteSheet('공략수첩 가입 초대', text, url);
  };
  function clubInvText(m) { return '⛳ “' + m.name + '” 클럽에 초대해요\n파크골프 공략수첩 · 홀마다 방향 · 볼스피드를 적는 수첩\n무료 · 링크를 누르면 가입 신청까지'; }
  LZ.act.clubKakao = function () { LZ.closeSheet(); var m = CL.d.moim; LZ.kakaoShare(clubInvText(m), inviteUrl(m)); };
  LZ.act.clubQr = function () { LZ.act.inviteQrShow(null, inviteUrl(CL.d.moim)); };
  /** 클럽 나가기 = 이 화면만 닫기(탈퇴 아님) */
  LZ.act.clubExit = function () { if (LZ.stack.length > 1) LZ.back(); else LZ.go('home', {}, { reset: true }); };
  LZ.act.clubInvite = function () { var m = CL.d.moim; LZ.inviteSheet('“' + m.name + '” 클럽 초대', clubInvText(m) + '\n클럽 코드 ' + m.code, inviteUrl(m)); };
  /* ───── 안내장 이미지(1080×1350): 가입 안내 · 클럽 초대 · (단체 초대는 event.js 편성표 그림) ───── */
  /** QR을 캔버스에 그림(vendor/qrcode.js = kazuhikoarase qrcode-generator) */
  function qrCanvas(text, size) {
    size = size || 260; try { var q = qrcode(0, 'M'); q.addData(text); q.make(); } catch (e) { return null; }
    var n = q.getModuleCount(), cv = document.createElement('canvas'), cell = Math.floor(size / (n + 2)), W = cell * (n + 2); cv.width = W; cv.height = W; var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, W); g.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 1) * cell, (r + 1) * cell, cell, cell);
    return cv;
  }
  function wrapText(g, text, x, y, maxW, lh) { var words = text.split(' '), line = ''; words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }); if (line) { g.fillText(line, x, y); y += lh; } return y; }
  LZ.poster = async function (kind, o) {
    o = o || {}; var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'), F = '"Noto Sans KR", sans-serif';
    try { await document.fonts.load('700 60px "Noto Sans KR"'); } catch (e) { /* 기본 글꼴 */ }
    try { await LZ.need('qr'); } catch (e) { /* QR 없이 */ }
    var grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#0B5D4B'); grad.addColorStop(1, '#063D31'); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(W - 120, 140, 260, 0, 7); g.fill();
    g.fillStyle = '#FBBF24'; g.font = '700 44px ' + F; g.fillText('⛳ 파크골프 공략수첩', 70, 120);
    g.fillStyle = '#fff'; g.font = '700 76px ' + F; var y = wrapText(g, o.title, 70, 230, W - 140, 92);
    g.font = '500 40px ' + F; g.fillStyle = 'rgba(255,255,255,.9)'; y += 10; y = wrapText(g, o.sub || '', 70, y, W - 140, 56);
    var bullets = o.bullets || []; g.font = '700 42px ' + F; y += 20;
    bullets.forEach(function (b) { g.fillStyle = '#FBBF24'; g.fillText('✓', 70, y); g.fillStyle = '#fff'; y = wrapText(g, b, 130, y, W - 200, 56) + 14; });
    var card = { x: 70, y: H - 460, w: W - 140, h: 380 }; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(card.x, card.y, card.w, card.h, 32) : g.rect(card.x, card.y, card.w, card.h); g.fill();
    var q = qrCanvas(o.url, 260); if (q) g.drawImage(q, card.x + 40, card.y + 60, 260, 260);
    g.fillStyle = '#0B5D4B'; g.font = '700 46px ' + F; wrapText(g, o.cta || '카메라로 QR을 찍으면 바로 열려요', card.x + 340, card.y + 110, card.w - 380, 58);
    g.fillStyle = '#374151'; g.font = '500 32px ' + F; wrapText(g, o.note || '', card.x + 340, card.y + 230, card.w - 380, 44);
    if (o.code) { g.fillStyle = '#DC2626'; g.font = '700 64px ' + F; g.fillText(o.code, card.x + 340, card.y + 330); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '500 28px ' + F; g.fillText(o.url, 70, H - 36);
    return new Promise(function (r) { cv.toBlob(r, 'image/png'); });
  };
  LZ.posterShare = async function (kind, o, text) {
    LZ.busy(true, '안내장 만드는 중…');
    try { var blob = await LZ.poster(kind, o); } finally { LZ.busy(false); }
    if (!blob) { LZ.toast('그림을 만들지 못했어요'); return; }
    var file = new File([blob], 'parkgolf-' + kind + '.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: o.title, text: text || '' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    LZ.toast('안내장 그림을 내려받았어요. 사진첩에서 카카오톡으로 보내세요', 4500);
  };
  LZ.act.posterJoin = function () { LZ.posterShare('join', { title: '홀마다 내 공략을 적는 파크골프 수첩', sub: '스크린 파크골프, 어디로 얼마나 칠지 더는 헷갈리지 마세요.', bullets: ['홀마다 방향 · 볼스피드 기록', '종이 수첩은 사진 한 장으로 옮기기', '무료 · 닉네임과 비밀번호 4자리면 끝'], url: LZ.APP_URL + '?join=1', cta: 'QR을 찍으면 가입 화면이 바로 열려요', note: '휴대폰 카메라로 찍어 주세요. 앱 설치 없이 바로 써요.' }, '⛳ 파크골프 공략수첩 가입 안내\n' + LZ.APP_URL + '?join=1'); };
  LZ.qr = function (box, text) { if (!LZ.loaded('qr')) { box.innerHTML = '<p class="muted center">QR 만드는 중…</p>'; LZ.need('qr').then(function () { LZ.qr(box, text); }).catch(function () { box.innerHTML = '<p class="muted">' + esc(text) + '</p>'; }); return; } var cv = qrCanvas(text, 220); if (cv) { box.innerHTML = ''; cv.style.width = '220px'; cv.style.height = '220px'; box.appendChild(cv); return; } box.innerHTML = '<p class="muted">' + esc(text) + '</p>'; };
  LZ.act.clubQrPoster = function () {
    var m = CL.d.moim, cs = CL.d.courses || [];
    LZ.sheet('<h2>매장 QR 포스터</h2><p class="muted">코스를 고르면 그 코스의 홀 표가 바로 열리는 QR이 나와요. 화면을 캡처하거나 인쇄해서 기계 옆에 붙여 두세요.</p>' + cs.slice(0, 40).map(function (c) { return '<button type="button" class="opt" data-act="courseQr" data-v=\'' + esc(JSON.stringify({ id: c.id, name: c.name })) + '\'><b>' + esc(c.name) + '</b></button>'; }).join(''));
  };
  LZ.act.courseQr = function (el, v) { var c = JSON.parse(v), url = LZ.APP_URL + '#course:' + c.id; LZ.sheet('<h2>' + esc(c.name) + '</h2><div class="qr" id="qrbox"></div><p class="center"><b>' + esc(c.name) + '</b><br><span class="muted">파크골프 공략수첩 · 찍으면 이 코스의 홀 표가 열려요</span></p>'); LZ.qr($('#qrbox'), url); };
  LZ.act.applyClub = async function (el, id) {
    var msg = await LZ.dialog({ title: '가입 신청', html: '<p class="muted">캡틴께 남길 한마디(안 써도 돼요)</p><input type="text" id="amsg" class="in" maxlength="60" placeholder="예: 수요일마다 치는 다람쥐예요"><label class="lb">아는 분(있으면)</label><input type="text" id="aknow" class="in" maxlength="40" placeholder="예: 청설모님, 솔바람님">', cancel: null, buttons: [{ label: '가입 신청하기', kind: 'y', value: 'ok' }, { label: '취소', kind: 'g', value: null }] }).then(function (v) { return v === 'ok' ? { msg: ($('#amsg') || {}).value, know: ($('#aknow') || {}).value } : null; });
    if (!msg) return;
    try { var r = await LZ.api('moimApply', { id: id, msg: msg.msg, know: msg.know }); await LZ.refreshMe(); LZ.toast(r.res.joined ? '클럽에 들어왔어요' : r.res.full ? '가입 신청했어요. 지금은 자리가 다 차서(' + r.res.full + '자리) 캡틴이 자리를 늘리면 승인돼요' : '가입 신청했어요. 캡틴이 승인하면 홈에 생겨요', 5000); LZ.go('home', {}, { reset: true }); } catch (e) { LZ.toast(e.message, 5000); }
  };
  LZ.act.clubReqs = function () {
    var d = CL.d, rq = d.reqs || [];
    LZ.sheet('<h2>가입 신청 ' + rq.length + '건</h2>' + (rq.length ? rq.map(function (r) { return '<div class="card tight"><div style="display:flex;align-items:center;gap:10px"><div class="av">' + esc(r.nick.charAt(0)) + '</div><div><b style="font-size:var(--t3)">' + LZ.nm(r.nick) + '</b><div class="muted">' + esc(r.kindName) + ' · ' + LZ.lvPts(r.pts) + (r.kid ? ' · 카카오 확인 ✓' : '') + ' · 클럽 ' + r.moims + '개 함께하는 중</div></div></div>' + (r.msg ? '<p class="muted" style="margin:8px 0 0">"' + esc(r.msg) + '"</p>' : '') + (r.know ? '<p class="muted" style="margin:4px 0 0">' + LZ.ic('user') + ' 아는 분: ' + esc(r.know) + '</p>' : '') + '<label class="lb" for="bd_' + esc(r.id) + '">짝꿍 <span class="muted">· 첫 모임 때 기록하는 법을 알려 줄 분(선택)</span></label><select id="bd_' + esc(r.id) + '" class="in"><option value="">짝꿍 없이</option>' + (d.members || []).filter(function (x) { return !x.test; }).map(function (x) { return '<option value="' + esc(x.uid) + '"' + (r.know && x.nick === String(r.know).replace(/님$/, '') ? ' selected' : '') + '>' + esc(x.nick) + '</option>'; }).join('') + '</select>' +
      '<div class="row"><button type="button" class="btn" data-act="reqDo" data-v=\'' + esc(JSON.stringify({ rid: r.id, ok: 1 })) + '\'>승인 + 환영 글</button><button type="button" class="btn g" data-act="reqDo" data-v=\'' + esc(JSON.stringify({ rid: r.id, ok: 0 })) + '\'>보류</button></div></div>'; }).join('') : '<div class="empty">새 가입 신청이 없어요.</div>') + '');
  };
  LZ.act.reqDo = async function (el, v) { var o = JSON.parse(v), bs = $('#bd_' + o.rid); try { var r = await LZ.api('moimDecide', { rid: o.rid, ok: o.ok, buddy: o.ok && bs ? bs.value : '' }); CL.d = r; LZ.toast(o.ok ? '승인했어요' : '"보류"를 보냈어요'); LZ.refreshMe().catch(function () {}); LZ.redraw(); if (r.reqs && r.reqs.length) LZ.act.clubReqs(); else LZ.closeSheet(); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.clubPub = async function (el) { try { CL.d = await LZ.api('moimSet', { id: CL.d.moim.id, pub: el.classList.contains('on') ? 0 : 1 }); if ($('#clubMenu')) LZ.act.capToggle(); else LZ.redraw(); } catch (e) { LZ.toast(e.message); } };
  LZ.act.clubAuto = async function (el) { try { CL.d = await LZ.api('moimSet', { id: CL.d.moim.id, auto: el.classList.contains('on') ? 0 : 1 }); if ($('#clubMenu')) LZ.act.capToggle(); else LZ.redraw(); } catch (e) { LZ.toast(e.message); } };
  LZ.act.clubMeet = async function () {
    var v = await LZ.dialog({ title: '이번 주 모임', html: '<input type="text" id="meet" class="in" maxlength="30" value="' + esc(CL.d.moim.meet || '') + '" placeholder="예: 목 19:00 제이드 양주점">', cancel: null, buttons: [{ label: '저장', kind: 'y', value: 'ok' }, { label: '비우기', kind: 'g', value: 'clear' }, { label: '취소', kind: 'g', value: null }] }).then(function (x) { return x === 'ok' ? ($('#meet') || {}).value : x === 'clear' ? '' : null; });
    if (v === null) return;
    try { CL.d = await LZ.api('moimSet', { id: CL.d.moim.id, meet: v }); LZ.redraw(); } catch (e) { LZ.toast(e.message); }
  };
  LZ.act.clubSet = async function () {
    var m = CL.d.moim, colors = ['', '#0B5D4B', '#1E3A8A', '#7C2D12', '#6B21A8', '#0E7490', '#374151'];
    LZ.sheet('<h2>클럽 설정</h2><label class="lb" style="margin-top:0">클럽 이름</label><input type="text" id="cname" class="in" maxlength="15" value="' + esc(m.name) + '"' + (m.official && S.user.kind !== 'admin' ? ' disabled' : '') + '><label class="lb">지역</label><input type="text" id="carea" class="in" maxlength="15" value="' + esc(m.area || '') + '"><label class="lb">클럽 색</label><div class="seg">' + colors.map(function (c) { return '<button type="button" class="' + ((m.color || '') === c ? 'on' : '') + '" data-act="pickColor" data-v="' + c + '" style="' + (c ? 'background:' + c + ';border-color:' + c : '') + ';height:40px;flex:' + (c ? '1' : '0 0 56px') + '">' + (c ? '' : '기본') + '</button>'; }).join('') + '</div><input type="hidden" id="ccolor" value="' + esc(m.color || '') + '">' +
      '<button type="button" class="btn" data-act="clubSetOk">저장</button><button type="button" class="btn g sm" data-act="clubNewCode">클럽 코드 새로 만들기</button>');
  };
  LZ.act.pickColor = function (el, v) { $('#ccolor').value = v; $$('.sheet .seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  LZ.act.clubSetOk = async function () { try { CL.d = await LZ.api('moimSet', { id: CL.d.moim.id, name: $('#cname').value, area: $('#carea').value, color: $('#ccolor').value }); LZ.closeSheet(); LZ.refreshMe().catch(function () {}); LZ.redraw(); LZ.toast('저장했어요'); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.clubNewCode = async function () { if (!(await LZ.confirm('클럽 코드를 새로 만들까요?', '예전 코드와 초대 링크는 더 쓸 수 없어요.', '새로 만들기'))) return; try { CL.d = await LZ.api('moimSet', { id: CL.d.moim.id, newCode: 1 }); LZ.closeSheet(); LZ.redraw(); } catch (e) { LZ.toast(e.message); } };
  LZ.act.clubChal = function () {
    var d = CL.d, cs = d.courses || [], m = d.moim;
    LZ.sheet('<h2>이달의 챌린지</h2><p class="muted">코스 하나와 목표 홀 수를 정하면 홈 카드에 진행률이 보여요. 이번 달 말까지예요.</p><label class="lb">코스</label><select id="chcid" class="in"><option value="">(챌린지 끄기)</option>' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (m.chal && m.chal.cid === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select><label class="lb">목표 홀 수</label>' + LZ.seg([['9', '9홀'], ['18', '18홀']], String(m.chal ? m.chal.goal : 18), 'chGoal') + '<input type="hidden" id="chgoal" value="' + (m.chal ? m.chal.goal : 18) + '"><button type="button" class="btn" data-act="chalOk">저장</button>');
  };
  LZ.act.chGoal = function (el, v) { $('#chgoal').value = v; $$('.sheet .seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  LZ.act.chalOk = async function () { try { CL.d = await LZ.api('chalSet', { id: CL.d.moim.id, cid: $('#chcid').value, goal: $('#chgoal').value }); LZ.closeSheet(); LZ.refreshMe().catch(function () {}); LZ.redraw(); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.clubKick = async function (el, v) { var o = JSON.parse(v); if (!(await LZ.confirm(LZ.nim(o.nick) + '을 내보낼까요?', '그분의 이 클럽 기록은 그분의 내 수첩으로 옮겨져요. 다시 가입 신청할 수 있어요.', '탈퇴 처리', 'r'))) return; try { CL.d = await LZ.api('moimKick', { id: CL.d.moim.id, uid: o.uid }); LZ.closeSheet(); LZ.redraw(); LZ.toast('탈퇴 처리했어요'); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.clubHand = function () {
    var d = CL.d, list = (d.members || []).filter(function (x) { return !x.cap && !x.off; });
    LZ.sheet('<h2>캡틴 바꾸기</h2><p class="muted">' + (((d.seat || {}).packs || []).some(function (p) { return p.kind === 'blue'; }) ? '이 클럽은 무료 만들기으로 열린 클럽이라 받는 분의 무료 만들기으로 바꿔 넣고, 넘기는 분은 무료 만들기을 돌려받아요. 받는 분께 남은 블루가 없으면 받는 분이 블루를 확보하거나 자리 추가을 사서 인수할 때 넘어가요.' : '받는 분 누구에게나 넘길 수 있어요.') + ' 넣어 둔 레드·골드회원권은 그대로 남고, 넘긴 뒤에는 매니저로 남아요.</p>' + (list.length ? list.map(function (x) { return '<button type="button" class="opt" data-act="handTo" data-v=\'' + esc(JSON.stringify({ uid: x.uid, nick: x.nick })) + '\'><b>' + LZ.nm(x.nick) + '</b><span>' + ({ red: '레드회원', gold: '골드회원', blue: '블루회원' }[x.tier] || '') + ' · ' + LZ.lvPts(x.pts) + ' · 기록 ' + x.holes + '홀</span></button>'; }).join('') : '<div class="empty">넘길 수 있는 회원님이 없어요.</div>'));
  };
  LZ.act.handTo = async function (el, v) { var o = JSON.parse(v); if (!(await LZ.confirm(LZ.nim(o.nick) + '께 캡틴을 넘길까요?', '넘기면 되돌릴 수 없어요(새 캡틴이 다시 넘겨 줘야 해요). 전 캡틴은 매니저로 남아요.', '넘기기'))) return; try { var r = await LZ.api('moimHand', { id: CL.d.moim.id, uid: o.uid }); CL.d = r; LZ.closeSheet(); LZ.refreshMe().catch(function () {}); LZ.redraw(); if (r.wait) LZ.dialog({ title: '넘기기를 기다려요', body: LZ.nim(o.nick) + '께 남은 무료 만들기이 없어요. ' + LZ.nim(o.nick) + '이 내 클럽 하나를 닫아 무료 만들기을 확보하거나 자리 추가 1장을 사서 인수하면 그때 캡틴이 넘어가요. 알림을 보냈어요.', cancel: false, buttons: [{ label: '확인', kind: 'y', value: 1 }] }); else LZ.toast('캡틴을 넘겼어요'); } catch (e) { LZ.toast(e.message, 4500); } };
  /* 매니저 정하기(캡틴): 회원 목록에 스위치 */
  LZ.act.clubMgr = function () {
    var d = CL.d, list = (d.members || []).filter(function (x) { return !x.cap; }), n = list.filter(function (x) { return x.mgr; }).length;
    var mx = (d.seat && d.seat.mgrMax) || 10;
    LZ.sheet('<h2>매니저 정하기</h2><p class="muted">매니저는 가입 승인·소식·모임·챌린지·회원권 넣기 등 캡틴 일을 함께 해요. 회원 내보내기·매니저 정하기·캡틴 바꾸기·클럽 닫기는 캡틴만 해요. 매니저는 <b>' + mx + '명까지</b>(회원권 1장의 자리 수)이고, 자리가 모자라도 잠기지 않아요.</p><p class="lb" style="margin-top:0">매니저 ' + n + '/' + mx + '명</p>' + (n >= mx ? '<p class="hint" style="margin:0 0 8px">' + mx + '명이 다 찼어요. 한 분을 해제하면 새로 정할 수 있어요.</p>' : n > 5 ? '' : '') +
      (list.length ? list.map(function (x) { return '<div class="tgl"><span>' + LZ.nm(x.nick) + (x.off ? '<span class="muted">지금은 쓸 수 없는 계정</span>' : '<span class="muted">' + LZ.lvPts(x.pts) + ' · 기록 ' + x.holes + '홀</span>') + '</span>' + LZ.sw(x.mgr, 'mgrTgl', x.uid, !!x.off) + '</div>'; }).join('') : '<div class="empty">아직 다른 회원님이 없어요.</div>'));
  };
  LZ.act.mgrTgl = async function (el, uid) { var on = el.classList.contains('on') ? 0 : 1; try { CL.d = await LZ.api('moimMgr', { id: CL.d.moim.id, uid: uid, on: on }); LZ.redraw(); LZ.act.clubMgr(); LZ.toast(on ? '매니저로 정했어요' : '매니저를 해제했어요'); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.mgrQuit = async function () { if (!(await LZ.confirm('매니저를 그만둘까요?', '회원으로 남고, 캡틴이 다시 정하면 매니저가 돼요.', '그만두기', 'r'))) return; try { await LZ.api('moimMgrQuit', { id: CL.d.moim.id }); await LZ.refreshMe(); LZ.go('club', { id: CL.d.moim.id }, { replace: true }); LZ.toast('매니저를 그만뒀어요'); } catch (e) { LZ.toast(e.message, 4500); } };
  LZ.act.clubClose = async function () { if (!(await LZ.confirm('클럽을 닫을까요?', '다른 회원님이 없을 때만 닫을 수 있어요. 무료 만들기은 돌아오고, 넣었던 레드·골드회원권은 각 주인의 보관함으로 가요. 내 기록은 내 수첩으로 옮겨져요.', '클럽 닫기', 'r'))) return; try { var r = await LZ.api('moimClose', { id: CL.d.moim.id }); await LZ.refreshMe(); LZ.go('home', {}, { reset: true }); LZ.toast('클럽을 닫았어요' + (r.back ? ' · 회원권 ' + r.back + '장을 돌려받았어요' : ''), 4000); } catch (e) { LZ.toast(e.message, 4500); } };
  /* 탈퇴하기(v7.1.0 §7 · v9.1 이름을 '탈퇴'로): 이 클럽에 넣은 내 회원권이 있으면 먼저 보여 주고 고르게 */
  /** 탈퇴 확인: 무엇이 바뀌는지 · 회원권 */
  function quitAsk(pass) {
    var m = CL.d.moim;
    return LZ.dialog({ title: m.name + (/클럽$/.test(m.name) ? '' : ' 클럽') + '을 탈퇴할까요?', html: '<ul class="quit9"><li>클럽 회원 목록 · 클럽 평균 · 소식 · 모임에서 빠져요</li><li>내 기록은 그대로 <b>내 수첩</b>으로 옮겨져요</li>' + (pass ? '<li>' + esc(pass) + '</li>' : '') + '<li>다시 들어오려면 가입 신청을 새로 해야 해요</li></ul><p class="muted small">화면만 닫으려면 [취소] 후 <b>클럽 나가기</b>를 누르세요.</p>', cancel: false, buttons: [{ label: '탈퇴하기', kind: 'r', value: true }, { label: '취소', kind: 'g', value: false }] });
  }
  LZ.act.clubLeave = async function () {
    var mid = CL.d.moim.id, li;
    try { li = (await LZ.api('moimLeave', { id: mid, dry: 1 })).leave; } catch (e) { LZ.toast(LZ.errText(e), 4500); return; }
    if (!li.mine.length) { if (!(await quitAsk(''))) return; return leaveGo(mid, null); }
    var opt = function (v, b, sub, cls) { return '<button type="button" class="opt' + (cls ? ' ' + cls : '') + '" data-act="leaveGo" data-v=\'' + esc(JSON.stringify(v)) + '\'><b>' + b + '</b><span>' + sub + '</span></button>'; };
    var h = '<h2>' + LZ.ic('seat') + ' 탈퇴 전에 · 내 회원권을 어떻게 할까요?</h2><p class="muted">이 클럽에 넣은 내 회원권 ' + li.mine.length + '장 · 회원 ' + li.n + '명(캡틴 빼고) / ' + li.seats + '자리</p>' + li.mine.map(function (p) { return LZ.packLine(p, {}); }).join('');
    if (li.shortAll === 0) {
      h += opt({ give: '' }, '회원권 가지고 탈퇴하기', '내 보관함으로 옮겨져요(기간 그대로)');
      if (li.reds) h += opt({ give: 'reds' }, '자리 추가은 캡틴에게 양도하고 탈퇴하기', LZ.nim(li.captainNick) + '의 회원권이 되어 클럽에 남아요' + (li.golds ? ' · 골드회원권은 가지고 탈퇴해요' : ''), 'g');
    } else {
      h += '<div class="box warn">가지고 탈퇴하면 자리가 <b>' + li.shortAll + '자리</b> 모자라요. 그냥은 가지고 탈퇴할 수 없어요.</div>';
      if (li.reds && li.shortGive === 0) h += opt({ give: 'reds' }, '캡틴에게 양도하고 탈퇴하기', '자리 추가 ' + li.reds + '장이 ' + LZ.nim(li.captainNick) + '의 회원권이 돼요' + (li.golds ? ' · 골드회원권은 가지고 탈퇴해요' : ''));
      if (li.golds) h += '<button type="button" class="opt" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red', give: mid, leave: 1, n: li.needAll })) + '\'><b>레드 사서 양도하고 골드 가지고 탈퇴하기</b><span>자리 추가 ' + li.needAll + '장을 사서 캡틴에게 양도하면, 확인될 때 골드회원권을 가지고 탈퇴할 수 있어요</span></button><button type="button" class="opt" data-act="leaveAsk"><b>캡틴이 레드를 사서 채우기</b><span>' + LZ.nim(li.captainNick) + '께 부탁을 보내요. 자리가 채워지면 골드회원권을 가지고 탈퇴할 수 있어요</span></button>';
      else if (!li.reds || li.shortGive > 0) h += '';
    }
    LZ.sheet(h);
  };
  LZ.act.leaveGo = async function (el, v) { var o = JSON.parse(v); if (!(await quitAsk(o.give ? '자리 추가은 캡틴에게 양도돼요.' : '회원권은 내 보관함으로 옮겨져요(기간 그대로).'))) return; LZ.closeSheet(); leaveGo(CL.d.moim.id, o.give || null); };
  async function leaveGo(mid, give) { try { var r = await LZ.api('moimLeave', give ? { id: mid, give: give } : { id: mid }); await LZ.refreshMe(); var nm = (CL.d && CL.d.moim && CL.d.moim.name) || '클럽'; LZ.go('home', {}, { reset: true }); LZ.toast(nm + (/클럽$/.test(nm) ? '' : ' 클럽') + '을 탈퇴했어요' + (r.took ? ' · 회원권 ' + r.took + '장을 가지고' : '') + (r.gave ? ' · 레드 ' + r.gave + '장을 캡틴에게' : '') + (r.moved ? ' · 기록 ' + r.moved + '개를 내 수첩으로 옮겼어요' : ''), 4500); } catch (e) { LZ.toast(LZ.errText(e), 5000); } }

  /* ───── 클럽 찾기 · 만들기 ───── */
  LZ.screens.find = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('클럽 찾기', { back: true }) + LZ.skeleton(4);
      var q = p.q || '', r = await LZ.api('moimFind', { q: q }); if (!alive()) return;
      root.innerHTML = LZ.hdr('클럽 찾기', { back: true }) + '<div class="wrap"><input type="search" id="fq" value="' + esc(q) + '" placeholder="클럽 이름이나 지역 (예: 양주)"><p class="muted">함께하는 클럽 ' + r.count + '개 · 가입은 몇 개든 돼요</p>' +
        (r.list.length ? r.list.map(function (m) { return '<div class="card"><b style="font-size:var(--t3)">' + esc(m.name) + '</b>' + (m.official ? ' <span class="chip off">공식</span>' : '') + '<p class="muted" style="margin:4px 0 0">' + esc(m.area || '') + ' · 회원 ' + m.members + '명 · 캡틴 ' + LZ.nimE(m.captainNick) + (m.meet ? ' · 모임 ' + esc(m.meet) : '') + '</p>' + (m.role ? '<p class="muted" style="margin:6px 0 0;color:var(--green)">함께하는 중</p>' : m.asked ? '<button type="button" class="btn g sm" data-act="cancelApply" data-v="' + esc(m.id) + '">신청 취소</button>' : '<button type="button" class="btn o sm" data-act="applyClub" data-v="' + esc(m.id) + '">가입 신청</button>') + '</div>'; }).join('') : '<div class="empty">찾는 클럽이 없어요.</div>') +
        '<div class="card"><b>클럽 코드가 있으세요?</b><input type="tel" id="fcode" inputmode="numeric" maxlength="7" placeholder="6자리 숫자" style="margin-top:10px" value="' + esc(p.inv || '') + '"><button type="button" class="btn" data-act="findCode">코드로 찾기</button></div></div>';
      var fq = $('#fq'), tm = null; fq.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { LZ.go('find', { q: fq.value }, { replace: true }); }, 500); });
      if (p.inv) LZ.act.findCode(null, null, true);
    }
  };
  LZ.act.cancelApply = async function (el, id) { try { await LZ.api('moimCancel', { id: id }); LZ.redraw(); LZ.toast('신청을 취소했어요'); } catch (e) { LZ.toast(e.message); } };
  LZ.act.findCode = async function (el, v, inv) {
    var code = $('#fcode').value.replace(/\D/g, ''); if (code.length !== 6) { LZ.toast('클럽 코드 6자리를 넣어 주세요'); return; }
    try {
      var r = await LZ.api('moimCode', { code: code }), m = r.moim;
      LZ.sheet('<h2>' + esc(m.name) + '</h2><p class="muted">' + esc(m.area || '') + ' · 회원 ' + m.members + '명 · 캡틴 ' + LZ.nimE(m.captainNick) + '</p>' + (m.role ? '<div class="box">이미 함께하는 클럽이에요.</div>' : m.asked ? '<div class="box">가입 신청을 했어요. 캡틴의 답을 기다려 주세요.</div>' : '<p class="muted">캡틴께 남길 한마디(안 써도 돼요)</p><input type="text" id="amsg" class="in" maxlength="60" placeholder="예: 수요일마다 치는 다람쥐예요"><button type="button" class="btn" data-act="applyCode" data-v=\'' + esc(JSON.stringify({ code: code, inv: inv ? 1 : 0 })) + '\'>' + (m.auto && inv ? '바로 가입하기' : '가입 신청하기') + '</button>'));
    } catch (e) { LZ.toast(e.message, 4500); }
  };
  LZ.act.applyCode = async function (el, v) { var o = JSON.parse(v); try { var r = await LZ.api('moimApply', { code: o.code, inv: o.inv, msg: ($('#amsg') || {}).value || '' }); await LZ.refreshMe(); LZ.closeSheet(); LZ.toast(r.res.joined ? '클럽에 들어왔어요' : r.res.full ? '가입 신청했어요. 지금은 자리가 다 차서(' + r.res.full + '자리) 캡틴이 자리를 늘리면 승인돼요' : '가입 신청했어요. 캡틴이 승인하면 홈에 생겨요', 5000); LZ.go('home', {}, { reset: true }); } catch (e) { LZ.toast(e.message, 5000); } };
  /* 클럽 만들기(v7.1.0 §3): 넣을 회원권 고르기 — 남은 블루(1장까지) · 보관 중인 레드·골드 · 자리 추가 사기(첫 장 클럽 금액) · 골드회원권 사기 */
  var MK = { mine: [] };
  LZ.screens.make = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('클럽 만들기', { back: true }) + LZ.skeleton(4);
      var d = null; try { d = await LZ.api('payInfo', {}); } catch (e) { d = null; } if (!alive()) return;
      var u = (d && d.user) || S.user, sc = (d && d.seat) || (S.me && S.me.seat) || { free_clubs: 2, seat_size: 10, club_price: 10000, seat_price: 2000, gold_price: 5000, gold_years: 3, seat_days: 365 };
      var ps = u.pass || { blue: { left: 0, total: 2 } }, adm = u.kind === 'admin', mine = MK.mine = ((d && d.mine) || []).filter(function (x) { return (x.kind === 'red' || x.kind === 'gold') && x.live && !x.mid; });
      var colors = ['', '#0B5D4B', '#1E3A8A', '#7C2D12', '#6B21A8', '#0E7490', '#374151'], blueOk = adm || ps.blue.left > 0;
      root.innerHTML = LZ.hdr('클럽 만들기', { back: true }) + '<div class="wrap"><div class="card"><label class="lb" style="margin-top:0">클럽 이름</label><input type="text" id="mname" maxlength="15" placeholder="예: 우리 수요클럽"><label class="lb">지역</label><input type="text" id="marea" maxlength="15" placeholder="예: 경기 양주"><label class="lb">클럽 색</label><div class="seg">' + colors.map(function (c, i) { return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-act="pickColor" data-v="' + c + '" style="' + (c ? 'background:' + c + ';border-color:' + c : '') + ';height:40px;flex:' + (c ? '1' : '0 0 56px') + '">' + (c ? '' : '기본') + '</button>'; }).join('') + '</div><input type="hidden" id="ccolor" value=""><div class="tgl"><span>클럽 찾기에 보이기</span>' + LZ.sw(true, 'tglPub') + '</div><input type="hidden" id="mpub" value="1"></div>' +
        (function () {
          var left = adm ? 99 : (ps.blue.left || 0), free = sc.free_clubs || 2, stored = mine[0];
          MK.mode = left > 0 ? 'free' : stored ? 'stored' : 'buy';
          return '<div class="card mkc9">' + (MK.mode === 'free' ? '<p class="mkfree9"><b>무료</b> · 회원 ' + sc.seat_size + '자리' + (adm ? '' : ' · 무료 만들기 ' + left + '번 남음') + '</p>'
            : MK.mode === 'stored' ? '<p class="mkfree9"><b>무료</b> · 회원 ' + sc.seat_size + '자리 · 받아 둔 만들기 1번을 써요</p>'
            : '<p class="mkfree9"><b>' + LZ.won(sc.club_price) + '</b> · 회원 ' + sc.seat_size + '자리</p><ul class="rule9"><li>무료 ' + free + '개는 다 만들었어요</li><li>' + (free + 1) + '번째부터 ' + LZ.won(sc.club_price) + '</li><li>환불되지 않아요</li></ul>') +
            (LZ.mfSel && LZ.mfSel.length ? '<div class="mfc9"><b>함께 넣을 회원 ' + LZ.mfSel.length + '명</b><span>' + LZ.mfSel.map(function (x) { return esc(x.nick); }).join(' · ') + '</span>' + (MK.mode === 'buy' ? '<small>결제가 확인된 뒤 클럽에서 [회원 찾아 넣기]로 넣어 주세요</small>' : '') + '</div>' : '') +
            '<button type="button" class="btn" data-act="makeOk" id="mkGo">' + LZ.ic('plus') + (MK.mode === 'buy' ? LZ.won(sc.club_price) + ' 내고 만들기' : '클럽 만들기') + '</button></div></div>';
        })();
    }
  };
  LZ.act.tglPub = function (el) { el.classList.toggle('on'); $('#mpub').value = el.classList.contains('on') ? '1' : '0'; };
  LZ.act.makeOk = async function () {
    var nm0 = String($('#mname').value || '').trim(); if (nm0.length < 2) { LZ.toast('클럽 이름을 적어 주세요', 3000); return; }
    if (MK.mode === 'buy') { LZ.go('pay', { plan: 'red', newClub: 1, n: 1, name: nm0, area: $('#marea').value, meet: '', color: $('#ccolor').value, pub: $('#mpub').value === '1' ? 1 : 0 }); return; }
    var blue = MK.mode === 'free' ? 1 : 0, packs = MK.mode === 'stored' && MK.mine[0] ? [MK.mine[0].id] : [];
    LZ.busy(true, '만드는 중…');
    try { var r = await LZ.api('moimCreate', { name: $('#mname').value, area: $('#marea').value, meet: '', color: $('#ccolor').value, pub: $('#mpub').value === '1' ? 1 : 0, blue: blue, packs: packs, invite: (LZ.mfSel || []).map(function (x) { return x.uid; }) }); LZ.busy(false); LZ.mfSel = null; await LZ.refreshMe(); LZ.go('club', { id: r.id }, { replace: true }); LZ.toast(r.add ? (r.add.added.length ? '클럽을 만들고 ' + r.add.added.length + '명을 넣었어요' : '클럽을 만들었어요 · ' + (r.add.err || '회원은 넣지 못했어요')) + (r.add.skip && r.add.skip.length ? ' · ' + r.add.skip.length + '명은 건너뜀' : '') : '클럽을 만들었어요. 회원님을 초대해 보세요', 4500); }
    catch (e) { LZ.busy(false); if (e.code === 'needpass' || e.code === 'noblue') { await LZ.refreshMe(); LZ.redraw(); } LZ.toast(e.message, 5000); }
  };
  /* 회원권을 사서 새 클럽 열기: 적은 클럽 정보로 결제 화면(레드·골드) */
  LZ.act.makeBuy = function (el, v) {
    var nm = $('#mname').value.trim();
    if (nm.length < 2) { LZ.go('pay', { plan: v === 'gold' ? 'gold' : 'red' }); LZ.toast('회원권을 먼저 사 두면(보관) 클럽 만들기에서 골라 넣을 수 있어요', 5000); return; }   // 9.14 이름을 안 적었으면 바로 회원권 사기로
    LZ.go('pay', { plan: v === 'gold' ? 'gold' : 'red', newClub: 1, n: 1, name: nm, area: $('#marea').value, meet: '', color: $('#ccolor').value, pub: $('#mpub').value === '1' ? 1 : 0 });
  };
  /* ───── 알림함 ───── */
  var NICON = { pay: 'check', refund: 'back', qna: 'chat', pw: 'lock', mreq: 'user', club: 'club', course: 'pin', round: 'flag', join: 'star', fb: 'note', payok: 'check', digest: 'book', seat: 'seat', gold: 'star' };
  LZ.screens.noti = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('알림', { back: true, noBell: 1 }) + LZ.skeleton(5);
      var r = await LZ.api('notiList', { read: 1 }); if (!alive()) return; if (S.me) S.me.noti = 0;
      var a = r.admin;
      root.innerHTML = LZ.hdr('알림', { back: true, noBell: 1 }) + '<div class="wrap">' +
        (a ? '<div class="card tight"><div class="kv" style="grid-template-columns:repeat(4,1fr)">' + [['pay', '결제 승인', a.pay, 'payList'], ['refund', '환불', a.refund, 'refunds'], ['qna', '문의', a.qna, 'qnaList'], ['pw', '비밀번호', a.pw, 'pwreqs']].map(function (x) { return '<button type="button" style="all:unset;cursor:pointer;background:var(--soft);border-radius:14px;padding:10px 4px;text-align:center" data-go="' + x[3] + '"><b style="display:block;font-size:var(--t5);color:' + (x[2] ? 'var(--org)' : 'var(--g)') + '">' + x[2] + '</b><span style="font-size:var(--t0);color:var(--sub)">' + x[1] + '</span></button>'; }).join('') + '</div></div>' : '') +
        '<div class="card">' + (r.list.length ? r.list.map(function (n) { return '<button type="button" class="noti ' + (n.read ? '' : 'unread') + (n.act ? ' hasact' : '') + '" data-act="notiOpen" data-v="' + esc(n.to) + '"><div class="nic">' + LZ.ic(NICON[n.kind] || 'bell') + '</div><div class="ntx"><b>' + esc(n.title) + '</b><small class="nd">' + LZ.fmtDate(n.at, true) + '</small>' + (n.body ? '<span class="nb">' + esc(n.body) + '</span>' : '') + '</div></button>' + notiActs(n);   /* v8.1 날짜는 제목 아래 작은 줄 · 내용은 2줄까지 */ }).join('') + (r.list.length > (p.n || 30) ? '<button type="button" class="btn g sm" data-go="noti" data-p=\'' + JSON.stringify({ n: (p.n || 30) + 30 }) + '\'>더 보기</button>' : '') : '<div class="empty">알림이 없어요.</div>') + '</div>' +
        '<button type="button" class="btn g" data-go="notiCfg">' + LZ.ic('bell') + ' 알림 받기 설정</button></div>';
      LZ.paintBell();
    }
  };
  LZ.act.notiOpen = function (el, to) { if (to) LZ.goTo(to); };
  /* v7.1.0 알림 안 단추: 관리자 지급 골드 만기 → [거절 · 그날로 끝] [승인] / 캡틴 만기 알림 → [남길 회원 고르기] [자리 늘리기] */
  function notiActs(n) {
    var a = n.act; if (!a) return '';
    if (a.gold) { var who = (/· (.+)님$/.exec(n.title) || [])[1] || ''; return '<div class="nact"><button type="button" class="btn g sm" data-act="goldOk" data-v=\'' + esc(JSON.stringify({ id: a.gold, nick: who, ok: 0, end: a.end })) + '\'>거절 · 그날로 끝</button><button type="button" class="btn sm" data-act="goldOk" data-v=\'' + esc(JSON.stringify({ id: a.gold, nick: who, ok: 1, end: a.end })) + '\'>승인 · ~' + esc(LZ.fmtYmd(a.next)) + '</button></div>'; }
    /* v8.1 만기 알림은 줄을 누르면 바로 "남길 회원"으로 가요(단추 줄 없앰 · 자리 늘리기는 클럽 ⋯) */
    return '';
  }

  /* ───── 사용 안내 ───── */
  /* ───── 캡틴 대시보드 ───── */
  LZ.screens.capDash = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('캡틴 대시보드', { back: true }) + LZ.skeleton(5);
      var d; try { d = await LZ.api('capDash', { id: p.id, ym: p.ym }); } catch (e) { LZ.toast(LZ.errText(e), 4000); LZ.back(); return; } if (!alive()) return; CD = d; CD.mid = p.id;
      var ym = d.ym, y = +ym.slice(0, 4), mo = +ym.slice(5, 7), prev = mo === 1 ? (y - 1) + '-12' : y + '-' + (mo - 1 < 10 ? '0' : '') + (mo - 1), next = mo === 12 ? (y + 1) + '-01' : y + '-' + (mo + 1 < 10 ? '0' : '') + (mo + 1), isNow = ym === new Date().toISOString().slice(0, 7);
      root.innerHTML = LZ.hdr('캡틴 대시보드', { back: true }) + '<div class="wrap"><p class="lb" style="margin:0 0 8px">' + esc(d.name) + '</p>' +
        '<div class="card tight"><div style="display:flex;align-items:center;gap:8px"><button type="button" class="sm2 g" data-go="capDash" data-p=\'' + esc(JSON.stringify({ id: p.id, ym: prev })) + '\'>‹</button><b style="flex:1;text-align:center;font-size:var(--t3)">' + d.ym + '</b><button type="button" class="sm2 g" data-go="capDash" data-p=\'' + esc(JSON.stringify({ id: p.id, ym: next })) + '\'' + (isNow ? ' disabled' : '') + '>›</button></div></div>' +
        '<div class="card"><div class="kv"><div><b>' + (d.n !== undefined ? d.n : d.members.length) + (d.cap < 1000 ? '/' + d.cap : '') + '</b><span>회원/자리<br>(캡틴 빼고)</span></div><div><b>' + d.totalRounds + '</b><span>라운드</span></div><div><b>' + d.totalHoles + '</b><span>공략 기록(홀)</span></div></div>' + (d.reqs ? '<button type="button" class="btn o sm" data-go="club" data-p=\'' + esc(JSON.stringify({ id: p.id, reqs: 1 })) + '\'>가입 신청 ' + d.reqs + '건 보기</button>' : '') + (d.locked ? '<div class="box err" style="margin-top:8px">' + LZ.ic('lock') + ' ' + esc(d.lockWhy) + '</div>' : ((d.n !== undefined ? d.n : d.members.length) >= d.cap && d.cap < 1000 ? '<div class="box" style="margin-top:8px">' + ((d.n !== undefined ? d.n : d.members.length) > d.cap ? '자리가 모자라요(' + ((d.n !== undefined ? d.n : d.members.length) - d.cap) + '명 넘음)' : '자리가 다 찼어요') + ' · <button type="button" class="sm2" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red', mid: p.id })) + '\'>자리 추가 사기</button></div>' : '')) + '</div>' +
        zeroCard(d) + quietCard(d) + '<div class="card"><div style="display:flex;align-items:center"><h3 style="flex:1;margin:0">' + LZ.ic('trophy') + ' ' + d.ym + ' 시상식</h3>' + (d.awards.length ? '<button type="button" class="sm2" data-act="cdShare">결과 그림</button>' : '') + '</div>' + (d.awards.length ? '<div class="list" style="margin-top:8px">' + d.awards.map(function (a) { return '<div class="it"><span class="awic">' + LZ.ic(a.ic || 'trophy') + '</span><div class="t"><b>' + esc(a.n) + '</b><span class="muted">' + LZ.nm(a.who) + ' · ' + esc(a.v) + '</span></div></div>'; }).join('') + '</div>' : '<p class="muted" style="margin:8px 0 0">이달에 끝낸 라운드나 기록이 아직 없어요.</p>') + '</div>' +
        '<div class="card"><h3>회원 활동 <span class="muted" style="font-weight:400">· 30일 넘게 안 오신 분 ' + d.idle + '명</span></h3><div class="list">' + d.members.map(function (x) { var idle = Date.now() - x.seen > 30 * 86400000; return '<div class="it">' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + '</b><span class="muted">라운드 ' + x.rounds + ' · 기록 ' + x.holes + '홀 · ' + (x.best ? '최고 ' + (x.best.d > 0 ? '+' : '') + x.best.d + ' · ' : '') + (x.seen ? '마지막 <span class="nw">' + LZ.fmtDate(x.seen) + '</span>' : '아직 안 옴') + '</span></div>' + (idle ? '<span class="chip gray">잠잠</span>' : '') + '</div>'; }).join('') + '</div></div></div>';
    }
  };
  /* v9.1.3 기록이 어려운 분 돕기 · 안 오신 분께 안부 */
  function zeroCard(d) {
    var z = d.zero || []; if (!z.length) return '';
    var left = z.filter(function (x) { return !x.sent || Date.now() - x.sent > 7 * 86400000; });
    return '<div class="card zero9"><h3>' + LZ.ic('help') + ' 아직 기록 0홀인 회원 ' + z.length + '명</h3><div class="list">' + z.map(function (x) {
      return '<div class="it">' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + '</b><span class="muted">' + (x.joined ? '가입 ' + LZ.daysSince(x.joined) + '일' : '') + (x.hard.length ? ' · 어려워요: ' + esc(x.hard.join(', ')) : '') + (x.sent ? ' · 사용법 보냄 ' + LZ.fmtDate(x.sent) : '') + '</span></div></div>';
    }).join('') + '</div>' + (left.length ? '<button type="button" class="btn" data-act="cdGuide">' + left.length + '명에게 사용법 보내기</button>' : '') +
      '<button type="button" class="btn g" data-go="howto" data-p=\'{"print":1}\'>A4 사용법 인쇄용 (QR 포함)</button></div>';
  }
  function quietCard(d) {
    var q = d.quiet || []; if (!q.length) return '';
    var ok = function (x) { return !x.sent || Date.now() - x.sent > 14 * 86400000; }, left = q.filter(ok);
    return '<div class="card quiet9"><h3>' + LZ.ic('heart') + ' 요즘 안 오신 분 ' + q.length + '명 <span class="muted" style="font-weight:400">· 3주 넘게</span></h3><div class="list">' + q.map(function (x) {
      return '<div class="it">' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + '</b><span class="muted">' + (x.seen ? '마지막 ' + LZ.fmtDate(x.seen) + ' · ' + LZ.daysSince(x.seen) + '일 전' : '아직 안 옴') + '</span></div>' +
        (ok(x) ? '<button type="button" class="sm2" data-act="cdHello" data-v="' + esc(x.uid) + '">안부</button>' : '<span class="chip gray">보냄 ✓</span>') + '</div>';
    }).join('') + '</div>' + (left.length > 1 ? '<button type="button" class="btn g" data-act="cdHello" data-v="*">남은 ' + left.length + '명에게 한 번에 보내기</button>' : '') + '</div>';
  }
  LZ.act.cdGuide = async function () {
    var z = (CD.zero || []).filter(function (x) { return !x.sent || Date.now() - x.sent > 7 * 86400000; }).map(function (x) { return x.uid; });
    if (!z.length || !(await LZ.confirm(z.length + '명에게 사용법을 보낼까요?', '“기록은 좌우 · 볼스피드만 누르면 끝! 1분 사용법을 보내 드려요.” 알림이 가고, 누르면 사용법 화면이 열려요.', '보내기'))) return;
    try { var r = await LZ.api('moimNudge', { id: CD.mid, kind: 'guide', uids: z }); LZ.toast(r.sent + '명에게 보냈어요', 3000); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  var HELLO = ['요즘 안 보이셔서 궁금했어요. 이번 주에 같이 쳐요!', '날이 추워졌어요. 건강 챙기시고 시간 되면 들러 주세요.'];
  LZ.act.cdHello = function (el, v) {
    var who = v === '*' ? (CD.quiet || []).filter(function (x) { return !x.sent || Date.now() - x.sent > 14 * 86400000; }) : (CD.quiet || []).filter(function (x) { return x.uid === v; });
    if (!who.length) return; CD.helloTo = who.map(function (x) { return x.uid; });
    LZ.sheet('<h2>' + (who.length > 1 ? who.length + '명에게' : LZ.nimE(who[0].nick) + '께') + ' 안부</h2><p class="muted">보낼 말을 골라요</p>' + HELLO.map(function (t, i) { return '<button type="button" class="opt" data-act="cdHelloGo" data-v="' + i + '"><b>“' + esc(t) + '”</b></button>'; }).join('') +
      '<label class="lb" for="hlTx">직접 적기</label><textarea id="hlTx" rows="2" maxlength="80" placeholder="80자까지"></textarea><button type="button" class="btn" data-act="cdHelloGo" data-v="own">이 말로 보내기</button>');
  };
  LZ.act.cdHelloGo = async function (el, v) {
    var t = v === 'own' ? ($('#hlTx').value || '').trim() : HELLO[+v]; if (!t) { LZ.toast('보낼 말을 적어 주세요'); return; }
    LZ.closeSheet();
    try { var r = await LZ.api('moimNudge', { id: CD.mid, kind: 'hello', uids: CD.helloTo, text: t }); LZ.toast(r.sent ? r.sent + '명에게 안부를 보냈어요' : '이미 보냈어요(2주에 한 번)', 3000); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  var CD = null, AW_EMO = { trophy: '🏆', medal: '🥈', target: '🔥', note: '📝', clover: '🍀' };   // 카카오톡으로 보내는 글·그림에만 이모지
  LZ.act.cdShare = async function () {
    var d = CD, cv = document.createElement('canvas'), W = 1080, rh = 110, H = 300 + d.awards.length * rh + 60; cv.width = W; cv.height = H; var g = cv.getContext('2d'), F = '"Noto Sans KR", sans-serif';
    g.fillStyle = '#F3F6F4'; g.fillRect(0, 0, W, H); g.fillStyle = '#0B5D4B'; g.fillRect(0, 0, W, 200); g.fillStyle = '#FBBF24'; g.font = '700 40px ' + F; g.fillText('⛳ ' + d.name, 50, 80); g.fillStyle = '#fff'; g.font = '700 60px ' + F; g.fillText('🏆 ' + d.ym + ' 시상식', 50, 160);
    d.awards.forEach(function (a, i) { var y = 260 + i * rh; g.fillStyle = i % 2 ? '#fff' : '#E7F3EF'; g.fillRect(40, y - 50, W - 80, rh); g.font = '700 46px ' + F; g.fillStyle = '#172026'; g.fillText((AW_EMO[a.ic] || '') + ' ' + a.n, 60, y + 10); g.font = '700 38px ' + F; g.fillStyle = '#0B5D4B'; g.fillText(LZ.nim(a.who), 60, y + 50); g.font = '400 30px ' + F; g.fillStyle = '#6B7280'; g.fillText(a.v, 60 + g.measureText(LZ.nim(a.who)).width + 30, y + 50); });
    g.fillStyle = '#9CA3AF'; g.font = '400 26px ' + F; g.fillText('파크골프 공략수첩 · ' + LZ.APP_URL, 50, H - 20);
    var blob = await new Promise(function (r) { cv.toBlob(r, 'image/png'); }), file = new File([blob], 'club-awards-' + d.ym + '.png', { type: 'image/png' });
    var text = '🏆 ' + d.name + ' ' + d.ym + ' 시상식\n' + d.awards.map(function (a) { return (AW_EMO[a.ic] || '') + ' ' + a.n + ': ' + LZ.nim(a.who) + ' (' + a.v + ')'; }).join('\n');
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: d.name, text: LZ.shareJoin(text, LZ.APP_URL) }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    LZ.kakaoShare(text, LZ.APP_URL);
  };
  LZ.screens.guide = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('사용 안내', { back: true, noBell: 1 }) + LZ.skeleton(5);
      var cfg = null; try { cfg = await LZ.api('cfg', {}, { noAuth: true }); } catch (e) { cfg = {}; } if (!alive()) return;
      var R = cfg.rules || { editHours: 2, teamsMax: 50, moimMax: 5, capMax: 3, reqDays: 7, roundMax: 5, roundHours: 12, tmpHours: 24, noteMax: 20, renewDays: 14, refundFullDays: 7, quietFrom: 22, quietTo: 7 };
      var won = function (n) { return Number(n).toLocaleString() + '원'; }, pw = cfg.pw || LZ.pw();
      if (cfg.pw) S.pw = cfg.pw;
      var hlRow = function (g) { return '<tr><td><b>' + LZ.MODE[g] + (g === 'p' ? '(기본)' : '') + '</b></td><td>' + LZ.fmtP(pw[g].base) + '</td><td>' + pw[g].step + 'm</td><td>' + LZ.r1(LZ.sugOf(80, g, 'h')).toFixed(1) + '</td><td>' + LZ.r1(LZ.sugOf(80, g, 'm')).toFixed(1) + '</td><td>' + LZ.r1(LZ.sugOf(80, g, 'l')).toFixed(1) + '</td></tr>'; };
      var DG = {
        '기록 규칙': ['홀마다 세 가지만 적어요', [['첫화면', '어디서 봤는지'], ['◀▶', '좌우 몇 칸'], ['24', '볼스피드']]],
        '볼스피드 기준': ['8부터 40까지 · 0.5씩', null],
        '클럽': ['초대받고 → 승인 → 함께', [['chat', '초대 링크 · 코드'], ['check', '캡틴 승인'], ['club', '함께 기록 · 채팅']]],
        '적립 포인트 · 레벨': ['기록하면 쌓이고 레벨이 올라요', [['edit', '기록'], ['coin', '포인트 +'], ['medal', '레벨 ↑']]],
        '비밀번호 · 카카오 확인': ['가입은 세 걸음', [['kakao', '카카오 확인'], ['user', '닉네임'], ['lock', '비밀번호 4자리']]],
        '알림·화면': ['알림을 받으려면', [['home', '홈 화면에 추가'], ['bell', '알림 켜기'], ['가', '글씨 크게']]],
        '회원권 · 등급 · 요금': ['', null]
      };
      var D = function (t, html, open) { var g = DG[t] || ['', null], pic = t === '볼스피드 기준' ? '<div class="bs9"><span>Min</span><i><b style="left:0">8</b><b style="left:50%">24</b><b style="left:100%">40</b></i><span>Max</span></div>' : g[1] ? LZ.dgRow(g[1]) : '';
        return '<section class="card gd9"><h3>' + t + '</h3>' + (g[0] ? '<p class="gl">' + g[0] + '</p>' : '') + pic + '<details class="gdm"><summary>자세히 보기</summary><div class="accb">' + html + '</div></details></section>'; };
      root.innerHTML = LZ.hdr('사용 안내', { back: true, noBell: 1 }) + '<div class="wrap gdw9"><button type="button" class="start9" data-go="howto"><span class="k">처음이세요?</span><b>그림 3장으로 바로 시작</b><span class="s">코스 등록 · 담기 · 홀 적기</span><i>' + LZ.ic('chev') + '</i></button><div class="card tight groups"><button type="button" class="li" data-go="firstSteps">' + LZ.ic('ball', 'gi') + '<span class="t"><b>파크골프 첫걸음</b><span class="su">처음이시면 여기부터 · 규칙 · 점수 세는 법 · 매너</span></span>' + LZ.ic('chev') + '</button></div>' +
        D('비밀번호 · 카카오 확인', '<p style="margin:0">가입할 때 <b>카카오로 본인 확인</b>을 한 번 해요(카카오 계정 하나에 회원 한 분, 카카오에서는 회원번호만 받아요). 로그인은 닉네임과 비밀번호 4자리로 해요. 잊으면 ① 로그인 화면 "비밀번호를 잊었어요" → <b>카카오로 확인</b>하고 새 4자리 정하기 ② 관리자가 만들어 준 계정은 관리자에게 찾기 신청(임시 번호 ' + R.tmpHours + '시간). 캡틴은 비밀번호를 볼 수도 바꿀 수도 없어요.</p>') +
        D('볼스피드 기준', '<p style="margin:0 0 6px"><b>볼스피드</b>는 공이 출발하는 속도예요. <b>8~40</b>, 0.5씩 적어요. 8보다 약하면 <b>Min</b>, 40보다 세면 <b>Max</b>로 적어요. <b>센서 탄도</b>는 그 매장 센서 설정(더높게·높게·보통·낮게·더낮게)이고, 스크린은 굴러가는 마찰이 거의 없어 탄도가 높을수록 멀리 가요(캐리 = 날아간 거리, 런 = 떨어진 뒤 굴러간 거리).</p><p style="margin:0 0 6px">총 비거리 = (기준 거리 <b>' + LZ.fmtM(pw.d0) + 'm</b> + (볼스피드 − 모드 기준) × 1당 비거리) × (1 + 탄도 %) · 탄도 간격 <b>' + pw.gap + '%</b>(높게 +' + pw.gap + '% · 더높게 +' + LZ.r1(pw.gap * 2) + '%).</p><div class="tblwrap"><table class="tbl" style="font-size:var(--t0)"><tr><th>모드</th><th>모드<br>기준</th><th>1당<br>비거리</th><th>80m<br>높게</th><th>80m<br>보통</th><th>80m<br>낮게</th></tr>' + ['b', 'p', 'm'].map(hlRow).join('') + '</table></div><p class="muted" style="margin:6px 0 0">표시: <b>~17</b> = 17까지, <b>16~</b> = 16 넘게 17 전까지. 플레이 화면의 <b>기준</b>은 그 홀 거리로 계산한 볼스피드예요(거리가 없는 홀은 안 나와요). 다른 모드·매장에서 칠 때는 <b>같은 거리</b>가 나오는 볼스피드로 바꿔 보여요. 그렇게 보면서 플레이 화면에서 고쳐 저장하면 그 코스의 <b>기록 기준</b>이 그 기준으로 바뀌고 다른 홀도 함께 바뀌어요. 관리자가 설정에서 바꾸면 여기도 같이 바뀌어요.</p>') +
        D('기록 규칙', '<ul style="margin:0;padding-left:18px"><li>위치 기준: <b>첫화면</b>(기본) · 홀컵 · 직접</li><li>좌우: <b>그대로</b> 또는 <span style="color:var(--red);font-weight:700">좌 1~10</span>·<span style="color:var(--blue);font-weight:700">우 1~10</span>칸, 볼스피드는 0.5씩. 단추를 꾹 누르면 빨리 움직여요</li><li><b>홀 특이사항</b>은 두 줄까지(말머리를 고르고 뒤에 글) · <b>코스 전체 특이사항</b>은 한 줄, 나만 봐요</li><li>거리를 몰라도 <b>파만</b> 넣고 기록할 수 있어요. 파 합계가 기준(9홀 33 · 18홀 66)과 다르면 붉은 알림이 떠요</li><li><b>같은 9홀</b>(예: AB의 B와 BC의 B)은 파 · 거리와 내 기록을 같이 써요. 한쪽에서 고치면 함께 바뀌어요</li><li>기록은 회원·코스마다 <b>하나</b>. 어느 클럽에서 적어도 같은 기록이고, 클럽을 나가도 그대로예요</li><li>내 수첩은 나만 봐요. 수첩 표 아래 <b>[보내기]</b>로 보낼 때만 다른 분께 전해져요(카카오톡 그림 · 클럽 · 회원)</li><li>코스 정보는 누구나 고치고 이력이 남아요</li></ul>') +
        D('클럽', '<ul style="margin:0;padding-left:18px"><li>가입: 초대 링크 · 클럽 코드 6자리 · 클럽 찾기 → 캡틴이 <b>승인</b>(또는 보류). ' + R.reqDays + '일 지나면 신청 정리</li><li>클럽을 만들 때 <b>회원권</b>을 넣어요(블루 1장까지 · 보관 중인 레드·골드 · 사서 넣기). 자리 = 회원권 장수 × 10, <b>캡틴은 자리에 안 들어가요</b></li><li>자리가 다 차면 승인이 안 돼요 → 캡틴·매니저가 <b>자리 늘리기</b>(레드·골드회원권 사기 또는 보관 회원권 넣기)</li><li>캡틴 바꾸기: 블루로 연 클럽은 받는 분의 무료 만들기으로 바꿔 넣어요. 받는 분께 블루가 없으면 블루를 확보하거나 자리 추가을 사서 인수할 때 넘어가요. 전 캡틴은 매니저로 남아요</li><li>회원권을 넣은 분이 나갈 때 자리가 모자라면 레드는 캡틴에게 양도하고, 골드는 캡틴이 채우거나 레드를 사서 양도한 뒤 가지고 나가요</li><li>클럽을 닫으면 무료 만들기은 캡틴에게, 레드·골드회원권은 각 주인의 보관함으로 돌아가요</li><li>회원 <b>내보내기</b>는 캡틴만. 내보내도 그분 기록은 그분 것</li><li>캡틴은 <b>매니저</b>를 회원권 1장의 자리 수만큼(' + (((cfg.seat && cfg.seat.seat_size) || 10)) + '명) 정할 수 있어요. 매니저는 가입 승인·소식·모임·챌린지·회원권 넣기 등 캡틴 일을 함께 하고 자리가 모자라도 잠기지 않아요. 회원 내보내기·매니저 정하기·캡틴 바꾸기·클럽 닫기는 캡틴만 해요</li><li>앱이 없는 분께는 <b>가입 안내 보내기</b>(카카오톡·문자)로 알려요</li></ul>') +
        D('클럽 채팅 · 사진첩', '<ul style="margin:0;padding-left:18px"><li><b>사진기</b>: 사진 보내기</li><li><b>＋</b>: 수첩 보내기 · 코스 요청 · 회원 부르기</li><li><b>수첩 카드</b>: [미리 보기] → [담기]</li><li>글 누르기: 공감(♥) · 답장 · 복사 · 신고</li><li><b>사진첩</b>: 한 번에 9장, 사진마다 한 줄, 날짜별</li><li>대화 · 사진은 90일 보관</li></ul>') +
        D('알림·화면', '<p style="margin:0">휴대폰 알림은 앱을 <b>홈 화면에 추가</b>한 뒤에 돼요(아이폰은 꼭 추가해야 해요). 밤 ' + R.quietFrom + '시~아침 ' + R.quietTo + '시 알림은 아침에 모아서 보내요. 기록·라운드 화면에서는 화면이 꺼지지 않아요.</p>') + '</div>';
    }
  };

  /* ───── 안내 카드 화면(v7.4 #11 파크골프 첫걸음 · v7.0.3 시상식 안내): 카드 6장 + 위쪽 칸을 누르면 그 카드로. 로그인 없이 열려요.
     글은 관리자 설정(관리자 → 공지·홍보 → 파크골프 첫걸음 / 시상식 안내)에서 고쳐요 ───── */
  var GUIDE = {
    first: { title: '파크골프 첫걸음', api: ['firstSteps', {}], lead: '파크골프를 처음 시작하시나요?', sub: '여섯 가지만 알면 바로 함께 칠 수 있어요. 아래 칸을 누르면 그 설명으로 가요.' },
    awards: { title: '시상식 안내', api: ['guideCards', { g: 'awards' }], lead: '라운드 끝, 시상식은 이렇게 해요', sub: '여섯 가지만 보면 돼요. 아래 칸을 누르면 그 설명으로 가요. 맨 아래에서 샘플 조로 미리 해 볼 수 있어요.',
      foot: '<div class="card awdemo"><b>직접 눌러 보세요</b><span>샘플 조 4명(18홀)으로 꾸민 시상식이에요. 상을 켜고 끄거나 차례를 바꿔도 내 기록에는 남지 않아요.</span><button type="button" class="btn gold" data-act="awDemo">' + LZ.ic('trophy') + '시상식 미리보기 시작</button></div>' }
  };
  /** 안내 카드 제목에 맞는 그림(관리자가 제목을 바꾸면 그림 없이 글만) */
  function chips9(list) { return '<div class="sc9">' + list.map(function (x) { return '<span class="' + (x[2] || '') + '"><b>' + x[0] + '</b>' + (x[1] ? '<small>' + x[1] + '</small>' : '') + '</span>'; }).join('') + '</div>'; }
  function cardPic(t) {
    t = String(t || '');
    if (/파크골프란/.test(t)) return LZ.dgRow([['ball', '공 하나 · 클럽 하나'], ['flag', '홀컵에 넣기'], ['33', '9홀 기준 33타']]);
    if (/기본 규칙/.test(t)) return LZ.dgRow([['1', '티에서 첫 타'], ['2', '홀컵에서 먼 공부터'], ['flag', '홀컵에 넣으면 끝']]) + chips9([['OB', '+2타', 'r'], ['공 잃어버림', '+2타', 'r'], ['헛스윙', '안 셈', '']]);
    if (/점수 용어/.test(t)) return chips9([['홀인원', '1타', 'g'], ['이글', '−2', 'g'], ['버디', '−1', 'g'], ['파', '0', ''], ['보기', '+1', 'r'], ['더블보기', '+2', 'r']]);
    if (/스크린 용어/.test(t)) return LZ.dgRow([['첫화면', '어디서 봤는지'], ['◀▶', '좌우 몇 칸'], ['24', '볼스피드']]);
    if (/매너|안전/.test(t)) return LZ.dgRow([['search', '앞 · 옆 살피기'], ['mute', '칠 때는 조용히'], ['sound', '“포어!” 알리기']]);
    if (/앱 용어/.test(t)) return LZ.dgRow([['book', '내 수첩'], ['club', '클럽']]);
    if (/시상식이란/.test(t)) return LZ.dgRow([['flag', '라운드 끝'], ['trophy', '상 하나씩 발표'], ['note', '결과 그림']]);
    if (/개별 라운드/.test(t)) return chips9([['행운상', ''], ['파 지킴이', ''], ['버디 사냥꾼', ''], ['이글', ''], ['홀인원', ''], ['장려', '3위'], ['준우승', '2위'], ['우승', '1위', 'g']]);
    if (/1부|조별/.test(t)) return LZ.dgRow([['club', '조 순위'], ['medal', '조 시상'], ['trophy', '우승 조']]);
    if (/2부|개인/.test(t)) return LZ.dgRow([['user', '개인 순위'], ['medal', '개인 시상'], ['trophy', '우승']]);
    if (/상 고르기|순서/.test(t)) return LZ.dgRow([['check', '상 켜고 끄기'], ['sort', '차례 바꾸기'], ['star', '겹쳐 받기 정하기']]);
    if (/결과 그림/.test(t)) return LZ.dgRow([['note', '결과 그림'], ['kakao', '카카오톡으로'], ['down', '사진으로 저장']]);
    return '';
  }
  function guideShow(g) {
    var G = GUIDE[g];
    return async function (p, root, alive) {
      var H = LZ.hdr(G.title, { back: true, noBell: 1 });
      root.innerHTML = H + LZ.skeleton(5);
      var r = null; try { r = await LZ.api(G.api[0], G.api[1], { noAuth: true }); } catch (e) { r = null; } if (!alive()) return;
      if (!r || !r.cards) { root.innerHTML = H + '<div class="wrap"><div class="empty">안내를 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</div>' + (G.foot || '') + '</div>'; return; }
      var pic = g === 'first' ? '<div class="card par9"><b>한 코스 = 9홀 · 기준 33타</b><div class="pr"><span class="p3"><em>파 3</em><i style="width:38%"></i><small>40~60m · 4홀</small></span><span class="p4"><em>파 4</em><i style="width:62%"></i><small>60~100m · 4홀</small></span><span class="p5"><em>파 5</em><i style="width:100%"></i><small>100~150m · 1홀</small></span></div><p>타수가 <b>적을수록</b> 이겨요 · 18홀은 9홀 두 번(기준 66타)</p></div>'
        : '<div class="card par9"><b>시상식은 네 걸음</b>' + LZ.dgRow([['flag', '라운드 끝'], ['star', '상 고르기'], ['trophy', '발표'], ['note', '결과 그림']]) + '</div>';
      root.innerHTML = H + '<div class="wrap fsw"><div class="fsin"><b>' + G.lead + '</b><span>' + G.sub + '</span></div>' + pic +
        '<div class="fsx">' + r.cards.map(function (c, i) { return '<button type="button" class="fst" data-act="fsJump" data-v="' + (i + 1) + '">' + LZ.ic(c.ic) + '<b>' + esc(c.t) + '</b></button>'; }).join('') + '</div>' +
        r.cards.map(function (c, i) {
          var li = LZ.cleanHtml(c.b).split(/<br\s*\/?>/i).filter(function (x) { return x.trim(); }), pic = cardPic(c.t);
          return '<section class="card fsc" id="fs' + (i + 1) + '"><div class="fsh"><span class="fsi">' + LZ.ic(c.ic) + '</span><span class="fsn">' + (i + 1) + '</span><h3>' + esc(c.t) + '</h3></div>' + pic +
            '<ul class="fsb ntbody">' + (li[0] ? '<li>' + li[0] + '</li>' : '') + '</ul>' + (li.length > 1 ? '<details class="gdm"><summary>자세히 보기</summary><ul class="fsb ntbody">' + li.slice(1).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></details>' : '') + '</section>'; }).join('') +
        (G.foot || '') + '<p class="hint">' + esc(r.note || '') + '</p>' + (S.user && S.user.kind === 'admin' ? '<button type="button" class="btn g sm" data-go="firstAdmin"' + (g === 'first' ? '' : ' data-p=\'{"g":"' + g + '"}\'') + '>' + LZ.ic('edit') + '안내 글 고치기(관리자)</button>' : '') + '</div>';
    };
  }

  /* ═════════ v9.2 클럽 채팅 · 모임 참석 투표 ═════════ */
  function newsNew(mid, list) { var seen = +store.get('lz.newsSeen.' + mid) || 0; return (list || []).filter(function (n) { return Math.max(+n.upd || 0, +n.created || 0) > seen; }).length; }
  LZ.newsSeen = function (mid, list) { var mx = 0; (list || []).forEach(function (n) { mx = Math.max(mx, +n.upd || 0, +n.created || 0); }); if (mx > (+store.get('lz.newsSeen.' + mid) || 0)) store.set('lz.newsSeen.' + mid, String(mx)); };
  LZ.ago = function (t) { var s = (Date.now() - t) / 1000; return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : LZ.fmtDate(t); };
  function hm(t) { var d = new Date(t), h = d.getHours(), m = d.getMinutes(); return (h < 12 ? '오전 ' : '오후 ') + ((h + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m; }
  function dayLbl(t) { var d = new Date(t); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + '일월화수목금토'.charAt(d.getDay()) + '요일'; }
  function whenTxt(w) { if (!w) return ''; var d = new Date(+w.slice(0, 4), +w.slice(5, 7) - 1, +w.slice(8, 10)); return w.slice(0, 4) + '년 ' + (+w.slice(5, 7)) + '월 ' + (+w.slice(8, 10)) + '일(' + '일월화수목금토'.charAt(d.getDay()) + ') ' + (+w.slice(11, 13) < 12 ? '오전 ' : '오후 ') + ((+w.slice(11, 13) + 11) % 12 + 1) + '시' + (w.slice(14, 16) !== '00' ? ' ' + (+w.slice(14, 16)) + '분' : ''); }
  LZ.whenTxt = whenTxt;
  /** 클럽 화면 맨 위 "이번 모임" 카드 */
  LZ.meetCard = function (x, mid, staff) {
    if (!x) return staff ? '<button type="button" class="meet9 add" data-act="meetEdit" data-v="' + esc(mid) + '">' + LZ.ic('plus') + '<span><b>모임 만들기</b><small>날짜 · 장소를 정하면 참석 투표가 시작돼요</small></span></button>' : '';
    var vb = function (v, t) { return '<button type="button" class="' + (x.mine === v ? 'on' : '') + '" data-act="meetVote" data-v=\'' + esc(JSON.stringify({ mid: mid, id: x.id, v: x.mine === v ? '' : v })) + '\'' + (x.closed ? ' disabled' : '') + ' aria-pressed="' + (x.mine === v) + '">' + t + (x.mine === v ? ' ✓' : '') + '</button>'; };
    return '<div class="meet9"><button type="button" class="mh" data-go="meet" data-p=\'' + esc(JSON.stringify({ mid: mid })) + '\'><span class="k">이번 모임' + (x.closed ? ' · 마감' : x.close ? ' · 마감 ' + whenTxt(x.close).replace(/^\d+년 /, '') : '') + '</span><b>' + esc(whenTxt(x.when).replace(/^\d+년 /, '')) + (x.place ? ' · ' + esc(x.place) : '') + '</b><span class="c">참석 ' + x.y + ' · 불참 ' + x.n + ' · 미정 ' + x.m + ' · 아직 ' + x.none + '</span></button>' +
      '<div class="vb">' + vb('y', '참석') + vb('n', '불참') + vb('m', '미정') + '</div></div>';
  };
  LZ.act.meetVote = async function (el, v) {
    var o = JSON.parse(v);
    try { var r = await LZ.api('meetVote', o); LZ.toast(o.v === 'y' ? '참석으로 표시했어요 · 전날 저녁에 알려 드려요' : o.v === 'n' ? '불참으로 표시했어요' : o.v === 'm' ? '미정으로 표시했어요' : '투표를 지웠어요', 2500); if (CL && CL.d) CL.d.meetNow = r.meet; if (MT.d) MT.d.meet = r.meet; LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  var MT = { d: null };
  LZ.screens.meet = {
    tab: 'home',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('이번 모임', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('meetGet', { mid: p.mid }); if (!alive()) return; MT.d = d; MT.mid = p.mid;
      var x = d.meet;
      root.innerHTML = LZ.hdr('이번 모임', { back: true }) + '<div class="wrap meetp9">' + (x ? LZ.meetCard(x, p.mid, d.staff) +
        (x.note ? '<p class="mnote9">' + esc(x.note) + '</p>' : '') +
        '<div class="card mbar9"><div class="bar"><i class="y" style="width:' + (x.total ? x.y / x.total * 100 : 0) + '%"></i><i class="n" style="width:' + (x.total ? x.n / x.total * 100 : 0) + '%"></i><i class="m" style="width:' + (x.total ? x.m / x.total * 100 : 0) + '%"></i></div>' +
          '<div class="g4"><div><b class="y">' + x.y + '</b><span>참석</span></div><div><b class="n">' + x.n + '</b><span>불참</span></div><div><b class="m">' + x.m + '</b><span>미정</span></div><div><b>' + x.none + '</b><span>아직</span></div></div></div>' +
        (x.yes.length ? '<div class="hdr9">참석 ' + x.y + '명 · 누른 차례' + (x.y >= 4 ? ' · ' + Math.ceil(x.y / 4) + '개 조로 나누면 ' + Math.ceil(x.y / Math.ceil(x.y / 4)) + '명씩' : '') + '</div><div class="card names9 line9">' + x.yes.map(function (n, i) { return '<span><i>' + (i + 1) + '</i>' + esc(n) + '</span>'; }).join('') + '</div>' : '') +
        (d.staff && x.noneNick && x.noneNick.length ? '<div class="hdr9">아직 투표 안 한 분 ' + x.noneNick.length + '명</div><div class="card names9 gray">' + x.noneNick.map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('') + '</div>' : '') +
        (d.staff ? '<div class="row2"><button type="button" class="btn g" data-act="meetRemind">아직 ' + x.none + '명에게 알림</button><button type="button" class="btn g" data-act="meetEdit" data-v="' + esc(p.mid) + '">모임 고치기</button></div><button type="button" class="btn o" data-go="evMake">참석자와 단체 라운드 만들기</button>' : '') +
        ''
        : '<div class="empty">아직 정한 모임이 없어요.' + (d.staff ? '' : ' 캡틴 · 매니저가 모임을 만들면 여기서 투표해요.') + '</div>' + (d.staff ? '<button type="button" class="btn" data-act="meetEdit" data-v="' + esc(p.mid) + '">' + LZ.ic('plus') + '모임 만들기</button>' : '')) +
        (d.past && d.past.length ? '<div class="hdr9">지난 모임</div><div class="card tight">' + d.past.map(function (y) { return '<div class="it"><div class="t"><b>' + esc(whenTxt(y.when)) + '</b><span class="muted">' + (y.place ? esc(y.place) + ' · ' : '') + '참석 ' + y.y + '명</span></div></div>'; }).join('') + '</div>' : '') + '</div>';
    }
  };
  LZ.act.meetRemind = async function () { try { var r = await LZ.api('meetRemind', { mid: MT.mid }); LZ.toast(r.n + '명에게 알렸어요', 2500); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.meetEdit = function (el, mid) {
    var x = (MT.d && MT.mid === mid && MT.d.meet) || (CL && CL.d && CL.d.moim && CL.d.moim.id === mid && CL.d.meetNow) || null;
    var nx = new Date(); nx.setDate(nx.getDate() + ((6 - nx.getDay() + 7) % 7 || 7)); var dflt = nx.getFullYear() + '-' + ('0' + (nx.getMonth() + 1)).slice(-2) + '-' + ('0' + nx.getDate()).slice(-2);
    LZ.sheet('<h2>' + (x ? '모임 고치기' : '모임 만들기') + '</h2><label class="lb" for="mtD">날짜</label><input type="date" id="mtD" class="in" value="' + esc(x ? x.when.slice(0, 10) : dflt) + '">' +
      '<label class="lb" for="mtT">시간</label><input type="time" id="mtT" class="in" value="' + esc(x ? x.when.slice(11) : '09:00') + '">' +
      '<label class="lb" for="mtP">장소</label><input type="text" id="mtP" class="in" maxlength="30" placeholder="예: 레저로 양주점" value="' + esc(x ? x.place : '') + '">' +
      '<label class="lb" for="mtN">한 줄 메모(선택)</label><input type="text" id="mtN" class="in" maxlength="60" placeholder="예: 끝나고 점심 · 회비 없음" value="' + esc(x ? x.note : '') + '">' +
      '<label class="lb" for="mtC">투표 마감(선택)</label><input type="datetime-local" id="mtC" class="in" value="' + esc(x && x.close ? x.close : '') + '">' +
      '<button type="button" class="btn" data-act="meetSave" data-v=\'' + esc(JSON.stringify({ mid: mid, id: x ? x.id : '' })) + '\'>' + (x ? '고친 내용 저장' : '만들고 투표 알림 보내기') + '</button>');
  };
  LZ.act.meetSave = async function (el, v) {
    var o = JSON.parse(v), dd = $('#mtD').value, tt = $('#mtT').value; if (!dd || !tt) { LZ.toast('날짜와 시간을 골라 주세요'); return; }
    o.when = dd + 'T' + tt.slice(0, 5); o.place = $('#mtP').value; o.note = $('#mtN').value; o.close = ($('#mtC').value || '').slice(0, 16);
    try { var r = await LZ.api('meetSet', o); LZ.closeSheet(); LZ.toast('모임을 ' + (o.id ? '고쳤어요' : '만들고 회원님께 알렸어요'), 3000); if (CL && CL.d) CL.d.meetNow = r.meet; LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /* 채팅방 */
  var CH = { mid: '', d: null, reply: null, poll: 0, busy: false };
  function chatBody(d) {
    var out = '', lastDay = '', lastUid = '', lastAt = 0;
    d.list.forEach(function (c) {
      var day = dayLbl(c.at); if (day !== lastDay) { out += '<div class="cday9">' + day + '</div>'; lastDay = day; lastUid = ''; }
      if (c.kind && c.kind.indexOf('sys:') === 0) { out += '<div class="csys9 ' + esc(c.kind.slice(4)) + '"><small>' + ({ meet: '모임 투표', welcome: '새 회원 환영', round: '라운드 결과', award: '이달의 상', badge: '배지', photo: '사진첩', vs: '클럽 대항전' }[c.kind.slice(4)] || '알림') + '</small><span>' + esc(c.text) + '</span>' + (c.kind === 'sys:photo' ? '<button type="button" data-go="album" data-p=\'' + esc(JSON.stringify({ mid: CH.mid })) + '\'>사진 보기</button>' : '') + '</div>'; lastUid = ''; return; }
      var rp = c.reply ? d.list.filter(function (y) { return y.id === c.reply; })[0] : null, cont = lastUid === c.uid && c.at - lastAt < 180000;
      var im = !c.hide && c.kind && c.kind.indexOf('img:') === 0 ? c.kind.slice(4) : '';
      var bub = '<button type="button" class="cb9' + (c.hide ? ' hid' : '') + (im ? ' ph' : '') + '" data-act="chatMsg" data-v="' + esc(c.id) + '"' + (im ? ' aria-label="사진' + (c.text ? ' · ' + esc(c.text) : '') + '"' : '') + '>' + (rp ? '<span class="rp">↳ ' + esc(rp.nick || '') + ': ' + esc((rp.text || (rp.kind && rp.kind.indexOf('img:') === 0 ? '사진' : '(지운 글)')).slice(0, 24)) + '</span>' : '') +
        (c.hide ? '지운 글입니다' : (im ? (c.tmpSrc ? '<img class="cph9" src="' + esc(c.tmpSrc) + '" alt="">' : '<img class="cph9" data-img="' + esc(im) + '" alt="">') : '') + (c.text ? (im ? '<span class="cpt9">' : '') + atHi(c.text) + (im ? '</span>' : '') : '')) + '</button>' +
        (c.lk ? '<button type="button" class="clk9' + (c.liked ? ' on' : '') + '" data-act="chatLike" data-v="' + esc(c.id) + '" aria-label="공감 ' + c.lk + '명' + (c.liked ? ' · 내가 누름' : '') + '">♥ ' + c.lk + '</button>' : '');
      if (!c.hide && /^(gifts?|ask):/.test(c.kind || '') && LZ.giftBubble) bub = LZ.giftBubble(c);
      out += c.mine ? '<div class="cm9 me' + (cont ? ' cm9c' : '') + '">' + '<span class="tm">' + hm(c.at) + '</span>' + bub + (cont ? '<span class="avs"></span>' : LZ.avatar({ nick: S.user.nick, img: d.myImg || S.user.img || '' })) + '</div>'
        : '<div class="cm9' + (cont ? ' cm9c' : '') + '">' + (cont ? '<span class="avs"></span>' : LZ.avatar(c)) + '<div class="cw">' + (cont ? '' : '<span class="nk">' + esc(c.nick) + '</span>') + '<div class="cr">' + bub + '<span class="tm">' + hm(c.at) + '</span></div></div></div>';
      lastUid = c.uid; lastAt = c.at;
    });
    return out || '<div class="empty">첫 인사를 남겨 보세요.</div>';
  }
  /** "@닉네임"을 굵게(우리 클럽 회원 이름일 때만) */
  function atHi(t) {
    var h = esc(t), mem = (CH.d && CH.d.mem ? CH.d.mem.slice() : []).concat(S.user ? [S.user.nick] : []).sort(function (a, b) { return b.length - a.length; });
    if (t.indexOf('@') < 0) return h;
    mem.forEach(function (n) { var k = '@' + esc(n); if (h.indexOf(k) >= 0) h = h.split(k).join('<b class="cat9' + (S.user && n === S.user.nick ? ' me' : '') + '">' + k + '</b>'); });
    return h;
  }
  function chatHead() {
    var d = CH.d;
    return (CH.reply ? '<div class="crp9"><span>↳ ' + esc(CH.reply.nick || '') + ': ' + esc((CH.reply.text || '').slice(0, 30)) + '</span><button type="button" data-act="chatReplyOff" aria-label="답장 취소">✕</button></div>' : '');
  }
  function chatList(d) { return (d.more ? '<button type="button" class="lnk" data-act="chatOlder">이전 글 더 보기</button>' : '') + chatBody(d); }
  /** 채팅 칸 높이: 위 막대 아래부터 글자판 바로 위까지(아이폰은 글자판이 화면을 덮으므로 보이는 높이로 맞춰요) */
  function chatFit() {
    var box = $('.chat9'); if (!box) return; var top = $('#app > .top'), vv = window.visualViewport;
    var t = top ? Math.round(top.getBoundingClientRect().height) : 56, off = vv ? Math.max(0, vv.offsetTop || 0) : 0, vh = vv ? vv.height : window.innerHeight;
    var full = LZ.vh();                                                        // 9.10: 틀(body) 높이 — 어떤 휴대폰이든 틀의 끝이 화면 끝
    var kbUp = vv && LZ.vh() - vv.height > 120;                     // 아이폰 홈 화면 앱은 보이는 높이가 실제보다 작게 나올 때가 있어, 글자판이 없을 때는 계산하지 않고 화면 끝에 붙여요
    box.style.top = (t + off) + 'px';
    if (kbUp) { box.style.bottom = 'auto'; box.style.height = Math.max(160, Math.round(vh - t)) + 'px'; } else { box.style.bottom = 'auto'; box.style.height = Math.max(160, Math.round(full - t - off)) + 'px'; }
    if (off && window.scrollY) window.scrollTo(0, 0);
  }
  if (window.visualViewport) ['resize', 'scroll'].forEach(function (ev) { window.visualViewport.addEventListener(ev, function () { if (LZ.cur().name !== 'chat') return; var l = $('#chList'), end = l && l.scrollHeight - l.scrollTop - l.clientHeight < 80; chatFit(); if (l && end) l.scrollTop = l.scrollHeight; }); });
  window.addEventListener('resize', function () { if (LZ.cur().name === 'chat') chatFit(); });
  /** how: 'list' = 글 목록만 바꿔요(적던 글 · 글자판 · 읽던 자리 그대로) · 그 밖에는 화면 전체 */
  function chatPaint(root, keepInput, how) {
    var d = CH.d, inp = $('#chIn'), l0 = $('#chList');
    if (how === 'list' && inp && l0) {
      var end = l0.scrollHeight - l0.scrollTop - l0.clientHeight < 80, h0 = l0.scrollHeight, y0 = l0.scrollTop;
      l0.innerHTML = chatList(d); if (LZ.fillImgs) LZ.fillImgs(l0);
      var rp = $('.cin9 .crp9'); if (rp) rp.remove(); var hd = chatHead(); if (hd) $('.cin9').insertAdjacentHTML('afterbegin', hd);
      if (end || how === 'end') l0.scrollTop = l0.scrollHeight; else { l0.scrollTop = y0; var nb = $('#chNew'); if (!nb && l0.scrollHeight > h0) $('.cin9').insertAdjacentHTML('beforebegin', '<button type="button" id="chNew" class="cnew9" data-act="chatEnd">새 글 보기 ↓</button>'); }
      return;
    }
    var val = keepInput && inp ? inp.value : '', foc = keepInput && inp && document.activeElement === inp;
    root.innerHTML = LZ.hdr(d.name, { back: true, nosub: 1, noRf: 1, btns: '<button type="button" class="tb" data-act="chatMenu" aria-label="채팅 메뉴">' + LZ.ic('more') + '</button>' }) +
      '<div class="chat9"' + (d.color ? ' style="--clc:' + esc(d.color) + '"' : '') + '>' + (d.asks ? '<button type="button" class="cpin9 cask9" data-go="gifts"><span>요청</span>요청 온 코스 ' + d.asks + '개 · 가진 분은 보내 주세요</button>' : '') + (false && d.pin ? '<button type="button" class="cpin9" data-go="notices" data-p=\'' + esc(JSON.stringify({ mid: CH.mid })) + '\'><span>공지</span>' + esc(d.pin.title) + '</button>' : '') +
      '<div class="clist9" id="chList">' + chatList(d) + '</div>' +
      '<div class="cin9">' + chatHead() +
      '<div class="cinr9"><label class="cadd9" aria-label="사진 보내기">' + LZ.ic('cam') + '<input type="file" id="chPh" accept="image/*" hidden></label><button type="button" class="cadd9 pl9" data-act="chatPlus" aria-label="수첩 보내기 · 코스 요청">＋</button><label class="sr" for="chIn">메시지</label><textarea id="chIn" rows="1" maxlength="500" placeholder="메시지 보내기"></textarea><button type="button" class="csend9" data-act="chatSend" aria-label="보내기">' + LZ.ic('play') + '</button></div></div></div>';
    var t = $('#chIn'); if (t) { t.value = val; t.addEventListener('input', function () { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }); t.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !('ontouchstart' in window)) { e.preventDefault(); LZ.act.chatSend(); } }); t.addEventListener('focus', function () { setTimeout(function () { chatFit(); var l2 = $('#chList'); if (l2) l2.scrollTop = l2.scrollHeight; }, 250); }); if (foc) t.focus(); }
    var ph = $('#chPh'); if (ph) ph.addEventListener('change', function () { var f = ph.files && ph.files[0]; ph.value = ''; if (f) chatPhoto(f); });
    if (LZ.fillImgs) LZ.fillImgs($('#chList'));
    chatFit(); var l = $('#chList'); if (l) { l.scrollTop = l.scrollHeight; l.addEventListener('scroll', function () { if (l.scrollHeight - l.scrollTop - l.clientHeight < 80) { var nb = $('#chNew'); if (nb) nb.remove(); } }, { passive: true }); }
  }
  LZ.act.chatEnd = function () { var l = $('#chList'), nb = $('#chNew'); if (nb) nb.remove(); if (l) l.scrollTop = l.scrollHeight; };
  async function chatLoad(fresh) {
    if (CH.busy) return; CH.busy = true;
    try { var d = await LZ.api('chatList', { mid: CH.mid }); if (LZ.cur().name !== 'chat') return; var n0 = CH.d ? CH.d.list.length : -1; CH.d = d; var sig = d.list.length + ':' + (d.list.length ? d.list[d.list.length - 1].id : '') + ':' + d.list.filter(function (x) { return x.hide; }).length + ':' + d.list.reduce(function (a, x) { return a + (x.lk || 0); }, 0); if (fresh === 'full' || !$('#chIn')) chatPaint($('#app'), true); else if (fresh || sig !== CH.sig) chatPaint($('#app'), true, 'list'); CH.sig = sig; if (S.me && S.me.chat) delete S.me.chat[CH.mid]; }
    catch (e) { if (fresh) LZ.toast(LZ.errText(e), 4000); } finally { CH.busy = false; }
  }
  LZ.chatPing = function (mid) { if (LZ.cur().name === 'chat' && CH.mid === mid) chatLoad(false); };
  LZ.screens.chat = {
    nobar: true,                                                                // v9.3.1 아래 탭은 숨겨요(입력 칸이 탭에 가려졌어요)
    show: async function (p, root, alive) {
      if (CH.mid !== p.mid) { CH.d = null; CH.reply = null; } CH.mid = p.mid;
      if (CH.d) chatPaint(root); else root.innerHTML = LZ.hdr((CL.d && CL.d.moim && CL.d.moim.id === p.mid && CL.d.moim.name) || '채팅', { back: true, nosub: 1 }) + '<div class="chat9"><div class="clist9" id="chList"><div class="empty">불러오는 중…</div></div></div>';   // v9.22 빈 뼈대 대신 채팅 틀 먼저
      await chatLoad('full'); if (!alive()) return;
      clearInterval(CH.poll); CH.poll = setInterval(function () { if (LZ.cur().name !== 'chat') { clearInterval(CH.poll); return; } if (document.visibilityState === 'visible') chatLoad(false); }, 20000);   // 실시간이 끊겨도 20초마다
    }
  };
  LZ.act.chatQuick = function (el, v) { var t = $('#chIn'); if (!t || CH.busy) return; t.value = v; return LZ.act.chatSend(); };   // v9.25 빠른 답: 누르면 바로 보내요
  LZ.act.chatSend = async function () {
    var t = $('#chIn'), v = t ? t.value.replace(/^\s+|\s+$/g, '') : ''; if (!v) return;
    var body = { mid: CH.mid, text: v }; if (CH.reply) body.reply = CH.reply.id;
    t.value = ''; t.style.height = 'auto'; var rp = CH.reply; CH.reply = null;
    var tmp = { id: 'tmp', uid: S.user.uid, nick: S.user.nick, text: v, at: Date.now(), reply: rp ? rp.id : '', kind: '', hide: 0, mine: 1 }; CH.d.list.push(tmp); chatPaint($('#app'), true, 'list'); var l9 = $('#chList'); if (l9) l9.scrollTop = l9.scrollHeight; var ti = $('#chIn'); if (ti) ti.focus();
    try { await LZ.api('chatSend', body, { retry: 0 }); await chatLoad(true); var l8 = $('#chList'); if (l8) l8.scrollTop = l8.scrollHeight; }
    catch (e) { CH.d.list = CH.d.list.filter(function (x) { return x !== tmp; }); chatPaint($('#app'), true, 'list'); var t3 = $('#chIn'); if (t3) t3.value = v; LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.chatMsg = function (el, id) {
    var c = CH.d.list.filter(function (x) { return x.id === id; })[0]; if (!c || id === 'tmp') return;
    var im = !c.hide && c.kind && c.kind.indexOf('img:') === 0 ? c.kind.slice(4) : '';
    var sh = LZ.sheet('<h2>' + esc(c.nick || '') + ' <small class="muted" style="font-weight:400">' + esc(LZ.fmtDate(c.at)) + ' ' + hm(c.at) + '</small></h2>' + (im ? '<img class="cbig9" data-img="' + esc(im) + '" alt="">' : '') + (c.hide || !c.text ? (c.hide ? '<p class="muted">지운 글입니다</p>' : '') : '<p class="muted" style="white-space:pre-wrap">' + esc(c.text) + '</p>') +
      (c.hide ? '' : '<button type="button" class="opt" data-act="chatLike" data-v="' + esc(id) + '"><b>' + (c.liked ? '♥ 공감 취소' : '♡ 공감') + '</b>' + (c.lk ? '<span>' + c.lk + '명이 눌렀어요</span>' : '') + '</button><button type="button" class="opt" data-act="chatReply" data-v="' + esc(id) + '"><b>답장</b></button>' + (c.text ? '<button type="button" class="opt" data-act="copy" data-v="' + esc(c.text) + '"><b>복사</b></button>' : '')) +
      (!c.hide && (c.mine || CH.d.staff) ? '<button type="button" class="opt red" data-act="chatHideGo" data-v="' + esc(id) + '"><b>지우기</b><span>' + (c.mine ? '모두의 화면에서 지워져요' : '캡틴 · 매니저 · 모두의 화면에서 지워져요') + '</span></button>' : '') +
      (!c.mine && !c.hide ? '<button type="button" class="opt dng" data-act="chatReportGo" data-v="' + esc(id) + '"><b>신고</b><span>' + (CH.d.dm ? '관리자에게 알려요' : '캡틴 · 매니저에게 알려요') + '</span></button>' : ''));
    if (LZ.fillImgs) LZ.fillImgs(sh);
  };
  /** 공감(♥): 누른 그 자리에서 바로 바뀌고, 서버에 보내요 */
  LZ.act.chatLike = async function (el, id) {
    var c = CH.d.list.filter(function (x) { return x.id === id; })[0]; if (!c) return; LZ.closeSheet();
    var was = c.liked, n0 = c.lk || 0; c.liked = was ? 0 : 1; c.lk = Math.max(0, n0 + (was ? -1 : 1)); chatPaint($('#app'), true, 'list');
    try { var r = await LZ.api('chatLike', { mid: CH.mid, id: id }, { retry: 0 }); c.lk = r.lk; c.liked = r.liked; CH.sig = ''; chatPaint($('#app'), true, 'list'); }
    catch (e) { c.liked = was; c.lk = n0; chatPaint($('#app'), true, 'list'); LZ.toast(LZ.errText(e), 4000); }
  };
  /** 사진 보내기: 줄여서 올리고(그림 번호) 채팅 글로 */
  async function chatPhoto(file) {
    var t = $('#chIn'), cap = t ? t.value.replace(/^\s+|\s+$/g, '').slice(0, 500) : '', url = '';
    try { url = URL.createObjectURL(file); } catch (e) { url = ''; }
    var tmp = { id: 'tmp', uid: S.user.uid, nick: S.user.nick, text: cap, at: Date.now(), reply: '', kind: 'img:tmp', tmpSrc: url, hide: 0, mine: 1 }; CH.d.list.push(tmp); if (t) { t.value = ''; t.style.height = 'auto'; } chatPaint($('#app'), true, 'list'); var l9 = $('#chList'); if (l9) l9.scrollTop = l9.scrollHeight;
    LZ.busy(true, '사진 보내는 중…');
    try { var data = await shrinkFit(file), r = await LZ.api('photoPut', { data: data }, { retry: 0 }); await LZ.api('chatSend', { mid: CH.mid, img: r.id, text: cap }, { retry: 0 }); LZ.busy(false); await chatLoad(true); var l8 = $('#chList'); if (l8) l8.scrollTop = l8.scrollHeight; }
    catch (e) { LZ.busy(false); CH.d.list = CH.d.list.filter(function (x) { return x !== tmp; }); chatPaint($('#app'), true, 'list'); if (t && cap) t.value = cap; LZ.toast(LZ.errText(e) || '사진을 보내지 못했어요', 5000); }
    finally { if (url) setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e2) { /* 무시 */ } }, 4000); }
  }
  /** 회원 부르기(@): 이름을 누르면 글 칸에 "@이름 "이 들어가요 */
  LZ.act.chatAt = function () {
    var mem = (CH.d && CH.d.mem) || []; if (!mem.length) { LZ.toast('부를 회원이 아직 없어요', 2500); return; }
    LZ.sheet('<h2>누구를 부를까요?</h2><p class="muted" style="margin-top:0">이름을 누르면 글에 들어가고, 보내면 그분께 따로 알림이 가요.</p><div class="chips9 cat9s">' + mem.map(function (n) { return '<button type="button" data-act="chatAtPick" data-v="' + esc(n) + '">@' + esc(n) + '</button>'; }).join('') + '</div>');
  };
  LZ.act.chatAtPick = function (el, n) { LZ.closeSheet(); var t = $('#chIn'); if (!t) return; var v = t.value; t.value = (v && !/\s$/.test(v) ? v + ' ' : v) + '@' + n + ' '; t.focus(); t.dispatchEvent(new Event('input')); };
  /* 글 찾기 · 서랍 */
  LZ.act.chatFindOpen = function () {
    var sh = LZ.sheet('<h2>채팅 글 찾기</h2><div class="cfi9"><input type="search" id="cfQ" class="in" maxlength="30" placeholder="찾을 말 · 이름 (두 글자 넘게)" enterkeyhint="search"><button type="button" class="btn" data-act="chatFindGo">찾기</button></div><div id="cfR" class="cfr9"><p class="muted">최근 90일 동안의 글에서 찾아요.</p></div>');
    var q = $('#cfQ', sh); if (q) { q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); LZ.act.chatFindGo(); } }); setTimeout(function () { q.focus(); }, 200); }
  };
  LZ.act.chatFindGo = async function () {
    var q = $('#cfQ'), box = $('#cfR'), w = q ? q.value.replace(/^\s+|\s+$/g, '') : ''; if (!box) return; if (w.length < 2) { LZ.toast('두 글자 넘게 적어 주세요', 2500); return; }
    box.innerHTML = '<p class="muted">찾는 중…</p>';
    try { var r = await LZ.api('chatFind', { mid: CH.mid, q: w }, { retry: 0 }); CH.found = r.list;
      box.innerHTML = r.list.length ? '<p class="muted">' + r.n + '개' + (r.n > r.list.length ? ' 가운데 최근 ' + r.list.length + '개' : '') + '</p>' + r.list.map(function (c) { return '<button type="button" class="cfx9" data-act="chatJump" data-v="' + esc(c.id) + '"><small>' + esc(c.nick) + ' · ' + esc(LZ.fmtDate(c.at)) + ' ' + hm(c.at) + '</small><span>' + (c.img ? '[사진] ' : '') + esc(c.text || '') + '</span></button>'; }).join('') : '<p class="empty">“' + esc(w) + '”가 든 글이 없어요.</p>'; }
    catch (e) { box.innerHTML = '<p class="err">' + esc(LZ.errText(e)) + '</p>'; }
  };
  LZ.act.chatJump = function (el, id) {
    LZ.closeSheet(); var b = $('.cb9[data-v="' + id + '"]');
    if (!b) { var c = (CH.found || []).filter(function (x) { return x.id === id; })[0]; LZ.toast(c ? LZ.fmtDate(c.at) + ' 글이에요 · 위의 [이전 글 더 보기]를 눌러 올라가 보세요' : '화면에 없는 글이에요', 4500); return; }
    b.scrollIntoView({ block: 'center' }); b.classList.add('cfl9'); setTimeout(function () { b.classList.remove('cfl9'); }, 2400);
  };
  var CBX = { mid: '', d: null };
  LZ.screens.chatBox = {
    show: async function (p, root, alive) {
      CBX.mid = p.mid; root.innerHTML = LZ.hdr('채팅방 서랍', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('chatMedia', { mid: p.mid }); if (!alive()) return; CBX.d = d;
      root.innerHTML = LZ.hdr('채팅방 서랍', { back: true }) + '<div class="wrap cbx9"><p class="muted" style="margin:2px 2px 10px">' + esc(d.name) + ' · 최근 90일</p>' +
        '<div class="row2 cbxl9"><button type="button" class="btn g" data-go="album" data-p=\'' + esc(JSON.stringify({ mid: p.mid })) + '\'>사진첩 보기</button></div>' +
        '<div class="hdr9">채팅에 올라온 사진 ' + d.list.length + '장</div>' +
        (d.list.length ? '<div class="cbg9">' + d.list.map(function (c, i) { return '<button type="button" data-act="cbxView" data-v="' + i + '" aria-label="' + esc(c.nick) + ' · ' + esc(LZ.fmtDate(c.at)) + '"><img data-img="' + esc(c.img) + '" alt=""></button>'; }).join('') + '</div>' : '<div class="empty">아직 채팅에 올라온 사진이 없어요.<br><span class="muted">채팅 글 칸 왼쪽의 사진기 단추로 보내요.</span></div>') + '</div>';
      if (LZ.fillImgs) LZ.fillImgs(root);
    }
  };
  LZ.act.cbxView = function (el, i) {
    var l = (CBX.d && CBX.d.list) || [], c = l[+i]; if (!c) return;
    var sh = LZ.sheet('<div class="alv9"><img data-img="' + esc(c.img) + '" alt=""><p class="mcap9">' + (c.text ? esc(c.text) : '') + '</p><p class="muted" style="margin:0 0 8px;text-align:center">' + esc(c.nick) + ' · ' + esc(LZ.fmtDate(c.at)) + ' ' + hm(c.at) + '</p><div class="r"><button type="button" class="sm2 g" data-act="cbxView" data-v="' + (+i - 1) + '"' + (+i ? '' : ' disabled') + '>‹ 앞</button><span>' + (+i + 1) + ' / ' + l.length + '</span><button type="button" class="sm2 g" data-act="cbxView" data-v="' + (+i + 1) + '"' + (+i < l.length - 1 ? '' : ' disabled') + '>뒤 ›</button></div></div>');
    if (LZ.fillImgs) LZ.fillImgs(sh);
  };
  LZ.act.chatReply = function (el, id) { LZ.closeSheet(); CH.reply = CH.d.list.filter(function (x) { return x.id === id; })[0] || null; chatPaint($('#app'), true, 'list'); var t = $('#chIn'); if (t) t.focus(); };
  LZ.act.chatReplyOff = function () { CH.reply = null; chatPaint($('#app'), true, 'list'); };
  LZ.act.chatHideGo = async function (el, id) {
    LZ.closeSheet(); if (!(await LZ.confirm('이 글을 지울까요?', '모두의 화면에서 지워지고 되살릴 수 없어요.', '지우기', 'r'))) return;
    try { await LZ.api('chatHide', { mid: CH.mid, id: id }, { retry: 0 }); var c = CH.d.list.filter(function (x) { return x.id === id; })[0]; if (c) { c.hide = 1; c.text = ''; c.kind = ''; c.lk = 0; } chatPaint($('#app'), true, 'list'); LZ.toast('지웠어요', 2000); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.dmLeave = async function () {
    LZ.closeSheet(); if (!(await LZ.confirm('대화방에서 나갈까요?', '내 화면에서 대화 내용이 모두 지워져요. 상대 화면은 그대로예요.', '나가기', 'r'))) return;
    try { await LZ.api('dmLeave', { mid: CH.mid }, { retry: 0 }); LZ.toast('나갔어요', 2000); history.back(); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.chatClear = async function () {
    LZ.closeSheet(); if (!(await LZ.confirm('채팅을 모두 비울까요?', '이 클럽 채팅의 글과 사진이 모두 지워져요. 사진첩은 그대로예요.', '비우기', 'r'))) return;
    if (!(await LZ.confirm('정말 비울까요?', '되살릴 수 없어요.', '모두 비우기', 'r'))) return;
    try { await LZ.api('chatClear', { mid: CH.mid }, { retry: 0 }); CH.d.list = []; CH.d.more = 0; chatPaint($('#app'), true, 'list'); LZ.toast('채팅을 비웠어요', 2500); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.chatReportGo = async function (el, id) { LZ.closeSheet(); if (!(await LZ.confirm('이 글을 신고할까요?', (CH.d.dm ? '관리자' : '캡틴 · 매니저') + '에게 알림이 가요. 누가 신고했는지는 알리지 않아요.', '신고'))) return; try { await LZ.api('chatReport', { mid: CH.mid, id: id }); LZ.toast('알렸어요', 2500); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.chatOlder = async function () { try { var d = await LZ.api('chatList', { mid: CH.mid, before: CH.d.list[0] ? CH.d.list[0].at : Date.now() }); var lo = $('#chList'), ho = lo ? lo.scrollHeight : 0; CH.d.list = d.list.concat(CH.d.list); CH.d.more = d.more; chatPaint($('#app'), true, 'list'); if (lo) lo.scrollTop = lo.scrollHeight - ho; } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.chatInfo = function () { return CH.d ? { mid: CH.mid, dm: CH.d.dm, other: CH.d.other, name: CH.d.name } : null; };
  LZ.dmMid = function (uid) { return 'dm_' + [String(S.user.uid), String(uid)].sort().join('_'); };
  LZ.act.dmBlock = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet();
    if (o.on && !(await LZ.confirm('이 회원을 막을까요?', '서로 1:1 글을 보낼 수 없어요. 채팅 메뉴에서 다시 풀 수 있어요.', '막기', 'r'))) return;
    try { await LZ.api('dmBlock', { uid: o.uid, on: o.on ? 1 : 0 }, { retry: 0 }); LZ.toast(o.on ? '막았어요' : '풀었어요', 2500); if (CH.d && CH.d.other) CH.d.other.blk = o.on ? 1 : 0; } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.memTap = function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.go('memberBook', { uid: o.uid, nick: o.nick }); };   // v9.24 회원을 누르면 그분 수첩 화면(1:1 대화 · 수첩 보내기도 거기)
  /* v9.27 채팅 탭: 위에 내 클럽 채팅(가입한 순) · 아래에 1:1 대화 · + 를 누르면 대화할 회원 목록 */
  var CHM = null;
  function chmRow(x, club) { return '<button type="button" class="li mrow' + (club ? '' : ' dmr9') + '" data-oid="' + esc(x.mid) + '" data-go="chat" data-p=\'' + esc(JSON.stringify({ mid: x.mid })) + '\'>' + (club ? '<div class="av chc9"' + LZ.clubCol(x) + '>' + LZ.ic('club') + '</div>' : LZ.avatar(x)) + '<div class="t"><b>' + esc(club ? x.name : x.nick) + (x.blk ? ' <span class="pill">막음</span>' : '') + '</b><span class="su chs9">' + esc(x.text || (club ? '아직 글이 없어요' : '')) + '</span></div>' + (x.n ? '<em class="cnt">' + (x.n > 99 ? '99+' : x.n) + '</em>' : x.at ? '<span class="cha9">' + LZ.ago(x.at) + '</span>' : '') + '</button>'; }
  function chmPaint(root) {
    var d = CHM;
    root.innerHTML = LZ.hdr('채팅', {}) + '<div class="wrap v8 chm9"><div class="hdr9">클럽 채팅</div>' +
      (d.clubs.length ? '<div class="list chl9" id="chmC">' + d.clubs.map(function (x) { return chmRow(x, 1); }).join('') + '</div>' : '<div class="list"><p class="muted" style="margin:0;padding:16px">아직 함께하는 클럽이 없어요.</p></div>') +
      '<div class="hdr9 chh9"><span>1:1 대화</span><button type="button" data-act="chNew" aria-label="새 대화">' + LZ.ic('plus') + '</button></div>' +
      (d.dms.length ? '<div class="list chl9" id="chmD">' + d.dms.map(function (x) { return chmRow(x, 0); }).join('') + '</div>' : '<div class="list"><p class="muted" style="margin:0;padding:16px">아직 1:1 대화가 없어요.</p></div>') + '</div>';
    LZ.fillImgs && LZ.fillImgs(root);
    var re = function (k) { return function (ids) { var by = {}; d[k].forEach(function (x) { by[x.mid] = x; }); d[k] = ids.map(function (id) { return by[id]; }).filter(Boolean); }; };
    ordOn($('#chmC'), 'chats', re('clubs')); ordOn($('#chmD'), 'dms', re('dms'));
    if (LZ.swipeDel) LZ.swipeDel($('#chmD'), '.dmr9', async function (r) {   /* v9.31 1:1 대화 줄을 왼쪽으로 밀어 나가기(물어보고) */
      var mid = r.getAttribute('data-oid'), nm = (r.querySelector('b') || {}).textContent || '';
      if (!(await LZ.confirm('“' + nm.trim() + '” 대화방에서 나갈까요?', '내 화면에서 대화 내용이 모두 지워져요. 상대 화면은 그대로예요.', '나가기', 'r'))) return;
      try { await LZ.api('dmLeave', { mid: mid }, { retry: 0 }); CHM.dms = CHM.dms.filter(function (x) { return x.mid !== mid; }); chmPaint($('#app')); LZ.toast('나갔어요', 2000); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
    });
  }
  LZ.screens.chats = {
    tab: 'chats',
    show: async function (p, root, alive) {
      if (CHM && CHM.uid === S.user.uid) chmPaint(root); else root.innerHTML = LZ.hdr('채팅', {}) + LZ.skeleton(5);
      var d = await LZ.api('chatHome', {}); if (!alive()) return; d.uid = S.user.uid; CHM = d; chmPaint(root);
      if (S.me) { var c = {}; d.clubs.concat(d.dms).forEach(function (x) { if (x.n) c[x.mid] = x.n; }); S.me.chat = c; LZ.tabs('chats'); }
    }
  };
  var CHP = null;
  function chpList() { var w = String(($('#chpQ') || {}).value || '').replace(/\s+/g, '').toLowerCase(), l = (CHP || []).filter(function (x) { return !w || x.nick.toLowerCase().indexOf(w) >= 0 || (LZ.cho9 && LZ.cho9(x.nick).indexOf(w) >= 0); }), box = $('#chpL'); if (!box) return;
    box.innerHTML = l.length ? l.map(function (x) { return '<button type="button" class="li mrow" data-act="chpGo" data-v="' + esc(x.uid) + '">' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + '</b><span class="su">' + esc(x.club || '') + '</span></div></button>'; }).join('') : '<p class="muted" style="margin:0;padding:16px">찾는 회원이 없어요.</p>'; LZ.fillImgs && LZ.fillImgs(box); }
  LZ.act.chNew = async function () {
    try { var d = await LZ.api('giftPeers', {}); CHP = d.mem || []; } catch (e) { LZ.toast(LZ.errText(e), 4000); return; }
    if (!CHP.length) { LZ.toast('같은 클럽 회원이 아직 없어요', 3000); return; }
    LZ.sheet('<div id="chpsheet"><h2>새 대화</h2><button type="button" class="opt" data-go="memFind"><b>여러 명 골라 클럽에 넣기</b><span>새 클럽 만들기 · 내 클럽에 넣기</span></button><input type="search" id="chpQ" placeholder="회원 찾기" autocomplete="off"><div class="list v8 chpl9" id="chpL"></div></div>');
    chpList(); var q = $('#chpQ'); if (q) q.oninput = chpList;
  };
  LZ.act.chpGo = function (el, uid) { LZ.closeSheet(); LZ.go('chat', { mid: LZ.dmMid(uid) }); };
  LZ.screens.dmList = {
    tab: 'chats',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('1:1 대화', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('dmRooms', {}); if (!alive()) return;
      root.innerHTML = LZ.hdr('1:1 대화', { back: true }) + '<div class="wrap v8">' + (d.list.length ? '<div class="list">' + d.list.map(function (x) { return '<button type="button" class="li mrow" data-go="chat" data-p=\'' + esc(JSON.stringify({ mid: x.mid })) + '\'>' + LZ.avatar(x) + '<div class="t"><b>' + esc(x.nick) + (x.n ? ' <em class="cnt">새 글 ' + x.n + '</em>' : '') + (x.blk ? ' <span class="pill">막음</span>' : '') + '</b><span class="su">' + esc(x.text || '') + (x.at ? ' · ' + LZ.ago(x.at) : '') + '</span></div>' + LZ.ic('chev') + '</button>'; }).join('') + '</div>'
        : '<div class="empty">아직 1:1 대화가 없어요.<br><span class="muted">클럽 화면에서 회원을 누르면 시작해요.</span></div>') + '</div>';
      LZ.fillImgs && LZ.fillImgs(root);
    }
  };
  LZ.act.chatMenu = function () {
    if (CH.d && CH.d.dm) { var ot = CH.d.other || {}; LZ.sheet('<h2>' + esc(CH.d.name) + '</h2><button type="button" class="opt" data-act="chatFindOpen"><b>글 찾기</b><span>낱말로 예전 글 찾기</span></button><button type="button" class="opt" data-go="chatBox" data-p=\'' + esc(JSON.stringify({ mid: CH.mid })) + '\'><b>서랍</b><span>주고받은 사진</span></button><button type="button" class="opt red" data-act="dmBlock" data-v=\'' + esc(JSON.stringify({ uid: ot.uid, on: ot.blk ? 0 : 1 })) + '\'><b>' + (ot.blk ? '막기 풀기' : '이 회원 막기') + '</b><span>' + (ot.blk ? '다시 글을 주고받아요' : '서로 글을 보낼 수 없어요') + '</span></button><button type="button" class="opt red" data-act="dmLeave"><b>대화방 나가기</b><span>내 화면에서 대화 내용이 지워져요</span></button>'); return; }
    LZ.sheet('<h2>' + esc(CH.d.name) + ' 채팅</h2><button type="button" class="opt" data-act="chatFindOpen"><b>글 찾기</b><span>낱말이나 이름으로 예전 글 찾기</span></button><button type="button" class="opt" data-go="chatBox" data-p=\'' + esc(JSON.stringify({ mid: CH.mid })) + '\'><b>서랍</b><span>이 방에 올라온 사진 · 공지 모아 보기</span></button><button type="button" class="opt" data-go="club" data-p=\'' + esc(JSON.stringify({ id: CH.mid })) + '\'><b>클럽 화면</b></button><button type="button" class="opt" data-go="notiCfg"><b>알림 설정</b><span>클럽 채팅 알림 켜고 끄기 · 같은 클럽은 10분에 한 번만 울려요</span></button>' + (CH.d.cap ? '<button type="button" class="opt red" data-act="chatClear"><b>채팅 모두 비우기</b><span>캡틴만 · 글과 사진을 모두 지워요</span></button>' : '') + ''); };
  LZ.screens.firstSteps = { show: guideShow('first') };
  /* v9.1.3 1분 사용법: 기록은 세 가지만 · 인쇄(A4 · QR) */
  function dgStep(ic, label, hi) { return '<div class="dg9s' + (hi ? ' hi' : '') + '"><span class="ph"><i></i><em>' + (ic.length <= 3 ? '<b>' + ic + '</b>' : LZ.ic(ic)) + '</em><u></u><u class="s"></u></span><small>' + label + '</small></div>'; }
  function dgFlow(n, title, sub, steps, btn) { return '<section class="dg9"><div class="dh"><span class="n">' + n + '</span><div><b>' + title + '</b><span>' + sub + '</span></div></div><div class="dr">' + steps.map(function (s, i) { return (i ? '<span class="ar" aria-hidden="true">›</span>' : '') + dgStep(s[0], s[1], i === steps.length - 1); }).join('') + '</div>' + btn + '</section>'; }
  LZ.dgRow = function (steps) { return '<div class="dr dr9">' + steps.map(function (s, i) { return (i ? '<span class="ar" aria-hidden="true">›</span>' : '') + dgStep(s[0], s[1], i === steps.length - 1); }).join('') + '</div>'; };
  LZ.screens.howto = {
    tab: 'me',
    show: function (p, root) {
      root.innerHTML = LZ.hdr('처음 시작하기', { back: true, noRf: 1 }) + '<div class="wrap howto9">' +
        '<h1 class="hw9t">세 가지만 하면 돼요</h1><p class="hw9d">그림을 따라 눌러 보세요</p>' +
        dgFlow(1, '코스 등록', '종이 수첩을 찍거나, 구장 이름만 넣으면 18홀이 생겨요', [['book', '내 수첩'], ['cam', '사진으로 등록'], ['edit', '직접 등록']], '<div class="row2 noprint hw2b9"><button type="button" class="btn" data-go="scan">사진으로 등록</button><button type="button" class="btn g" data-go="reg">직접 등록</button></div>') +
        dgFlow(2, '수첩 받기', '클럽 채팅에 올라온 수첩 카드에서 [담기] · 담으면 내 것', [['chat', '클럽 채팅'], ['book', '수첩 카드'], ['check', '담기']], '') +
        dgFlow(3, '홀마다 적기', '수첩 표에서 줄을 누르거나 [플레이 시작] · 스크린에서 친 그대로 맞추고 저장', [['◀▶', '좌 · 우'], ['▼▲', '낮게 · 높게'], ['다음', '저장']], '<button type="button" class="btn g noprint" data-act="howCoach">플레이 화면에서 따라 하기</button>') +
        '<details class="card acc noprint hwq9"><summary><h3>클럽 분들께 나눠 주기 · QR · 인쇄</h3></summary><div class="accb"><div class="hw9q"><div id="hwQr" class="qr"></div><div><b>휴대폰 카메라로 찍으면 바로 열려요</b><span>' + esc(LZ.APP_URL) + '</span><span>처음이면 [가입하기] → 닉네임 · 비밀번호 4자리</span></div></div><button type="button" class="btn g" data-act="howPrint">' + LZ.ic('note') + 'A4로 인쇄하기</button></div></details></div>';
      LZ.qr($('#hwQr'), LZ.APP_URL);
    }
  };
  LZ.act.howPrint = function () { setTimeout(function () { window.print(); }, 300); };
  LZ.act.howCoach = function () { store.del('lz.coach.play9'); LZ.toast('코스를 열고 플레이를 누르면 따라 하기가 나와요', 3500); LZ.go('courses', {}, { reset: true }); };
  LZ.screens.awGuide = { show: guideShow('awards') };
  /* 시상식 미리보기: 단체·시상식 모듈(event.js)을 먼저 받고 샘플 조 시상식으로 */
  LZ.act.awDemo = async function () { try { await LZ.need('event'); } catch (e) { LZ.toast(LZ.errText(e), 4000); return; } LZ.go('awards', { demo: 1 }); };
  LZ.act.fsJump = function (el, v) { var t = $('#fs' + v); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  /* ───── 공지(관리자: 모든 회원님 / 캡틴: 클럽 소식) ───── */
  LZ.noticeBody = function (n) { return (n.img ? '<img data-img="' + esc(n.img) + '" alt="">' : '') + '<div class="ntbody">' + LZ.cleanHtml(n.html) + '</div>'; };
  LZ.cleanHtml = function (h) { return String(h || '').replace(/<(?!(\/?(b|br)\s*\/?|span class="(big|c-r|c-b|c-g)"|\/span)>)[^>]*>/gi, ''); };   // </span> 도 남겨야 색이 글 끝까지 번지지 않아요
  /* 사진은 화면에 보일 때만 받아요(한 번 받은 것은 기억) */
  var imgMem = {};
  var io = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadImg(e.target); } }); }, { rootMargin: '200px' }) : null;
  async function loadImg(el) {
    var id = el.dataset.img; el.removeAttribute('data-img'); if (!id) return;
    if (/^assets\//.test(id)) { el.src = id; return; }
    if (imgMem[id]) { el.src = imgMem[id]; return; }
    try { var r = await LZ.api('imgGet', { id: id }); imgMem[id] = r.data; el.src = r.data; } catch (e) { el.remove(); }
  }
  LZ.fillImgs = function (root) { $$('img[data-img]', root).forEach(function (el) { el.loading = 'lazy'; if (io) io.observe(el); else loadImg(el); }); };
  LZ.screens.notices = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('공지·소식', { back: true }) + LZ.skeleton(4);
      var r = await LZ.api('noticeList', p.manage ? { manage: 1 } : (p.mid ? { mid: p.mid } : {})); if (!alive()) return;
      if (p.mid) LZ.newsSeen(p.mid, r.list); else (r.list || []).forEach(function (n) { if (n.br) LZ.newsSeen(n.br, [n]); });
      LZ.noticeMarkSeen(r.list);
      root.innerHTML = LZ.hdr(p.manage ? '공지 관리' : '공지·소식', { back: true }) + '<div class="wrap">' +
        (r.canWrite ? '<button type="button" class="btn o mk1" data-go="noticeEdit" data-p=\'' + esc(JSON.stringify({ br: p.mid || (S.user.kind === 'admin' ? '' : (r.moims[0] || {}).id) })) + '\'>' + LZ.ic('edit') + (S.user.kind === 'admin' && !p.mid ? '공지 쓰기' : '소식 쓰기') + '</button>' : '') +
        (r.list.length ? r.list.map(function (n) { return '<div class="card"><div style="display:flex;align-items:center;gap:6px"><b style="flex:1;font-size:var(--t3)">' + (n.pin ? LZ.ic('pin') + ' ' : '') + esc(n.title) + '</b>' + (n.canEdit ? '<button type="button" class="sm2 g" data-go="noticeEdit" data-p=\'' + esc(JSON.stringify({ id: n.id })) + '\'>고치기</button>' : '') + '</div><p class="muted" style="margin:2px 0 8px">' + [n.store, n.by ? ({ cap: '캡틴 ', mgr: '매니저 ', admin: '관리자 ' }[n.byRole] || '') + LZ.nim(n.by) : '', LZ.fmtDate(n.upd)].filter(Boolean).map(esc).join(' · ') + (n.end ? ' · ' + LZ.fmtYmd(n.end) + '까지' : '') + '</p>' + LZ.noticeBody(n) + (n.btns || []).map(function (b) { return '<button type="button" class="btn o sm" data-act="noticeBtn" data-v="' + esc(b.to) + '">' + esc(b.label) + '</button>'; }).join('') + '</div>'; }).join('') : '<div class="empty">공지가 없어요.</div>') + '</div>';
      LZ.fillImgs(root);
    }
  };
  LZ.act.noticeBtn = function (el, to) { if (/^https:/.test(to)) { window.open(to, '_blank', 'noopener'); return; } if (to === 'joinGuide') { LZ.closeSheet(); LZ.act.joinGuide(); return; } LZ.goTo({ join: 'join', invite: 'me', pay: 'pay', qna: 'qnaList', notices: 'notices', courses: 'courses' }[to] || to); };
  LZ.noticeMarkSeen = function (list) { var seen = store.json('lz.ntSeen') || {}; (list || []).forEach(function (n) { seen[n.id] = n.upd; }); store.setJSON('lz.ntSeen', seen); };
  var popBusy = false;
  LZ.noticePopup = async function () {
    if (popBusy || !S.me || !S.me.notices) return;
    var shown = store.json('lz.ntPop') || {}, want = S.me.notices.filter(function (n) { return n.popup && shown[n.id] !== n.upd; });
    if (!want.length) return; popBusy = true;
    try {
      var r = await LZ.api('noticeList', {}), map = {}; r.list.forEach(function (n) { map[n.id] = n; });
      for (var i = 0; i < want.length && i < 2; i++) {
        var n = map[want[i].id]; shown[want[i].id] = want[i].upd; store.setJSON('lz.ntPop', shown); if (!n) continue;
        var v = LZ.dialog({ title: n.title, html: '<div class="ntpop">' + LZ.noticeBody(n) + '</div><p class="hint">' + esc(n.store) + ' · ' + LZ.fmtDate(n.upd) + '</p>', cancel: 'ok', buttons: (n.btns || []).map(function (b, k) { return { label: b.label, kind: k ? 'g' : 'y', value: 'to:' + b.to }; }).concat([{ label: '확인', kind: (n.btns || []).length ? 'g' : 'y', value: 'ok' }]) });
        LZ.fillImgs($('#layer')); var x = await v;
        if (x && String(x).indexOf('to:') === 0) { LZ.act.noticeBtn(null, String(x).slice(3)); break; }
      }
    } catch (e) { /* 다음에 */ } finally { popBusy = false; }
  };
  LZ.screens.noticeEdit = {
    show: async function (p, root, alive) {
      var n = null, moims = [];
      root.innerHTML = LZ.hdr('공지 쓰기', { back: true }) + LZ.skeleton(4);
      var r = await LZ.api('noticeList', { manage: 1 }); if (!alive()) return; moims = r.moims || [];
      if (p.id) n = r.list.filter(function (x) { return x.id === p.id; })[0];
      var br = n ? n.br : (p.br || '');
      root.innerHTML = LZ.hdr(n ? '공지 고치기' : '공지 쓰기', { back: true }) + '<div class="wrap"><div class="card"><label class="lb" style="margin-top:0">누구에게</label><select id="nbr" class="in">' + (r.all ? '<option value="">모든 회원님</option>' : '') + moims.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === br ? ' selected' : '') + '>' + esc(m.name) + ' 소식</option>'; }).join('') + '</select>' +
        '<label class="lb">제목</label><input type="text" id="ntitle" maxlength="40" value="' + esc(n ? n.title : '') + '"><label class="lb">내용</label>' + LZ.richEditor('nhtml', n ? LZ.cleanHtml(n.html) : '', '내용을 적어 주세요. 글을 긁어서 굵게·크게·색을 줄 수 있어요') +
        '<div class="tgl"><span>맨 위 고정</span>' + LZ.sw(n && n.pin, 'tglPin') + '</div><div class="tgl"><span>앱을 열 때 한 번 팝업</span>' + LZ.sw(n && n.popup, 'tglPop') + '</div><input type="hidden" id="npin" value="' + (n && n.pin ? 1 : 0) + '"><input type="hidden" id="npop" value="' + (n && n.popup ? 1 : 0) + '">' +
        '<label class="lb">보이는 기간(선택)</label><div class="row"><input type="date" id="nstart" class="in" value="' + esc(n ? n.start : '') + '"><input type="date" id="nend" class="in" value="' + esc(n ? n.end : '') + '"></div>' +
        '<button type="button" class="btn" data-act="noticeSave" data-v="' + esc(n ? n.id : '') + '">' + (n ? '고친 내용 저장' : '올리기') + '</button>' + (n ? '<button type="button" class="btn g" data-act="noticeDel" data-v="' + esc(n.id) + '">지우기</button>' : '') + '</div></div>';
    }
  };
  LZ.act.tglPin = function (el) { el.classList.toggle('on'); $('#npin').value = el.classList.contains('on') ? 1 : 0; };
  LZ.act.tglPop = function (el) { el.classList.toggle('on'); $('#npop').value = el.classList.contains('on') ? 1 : 0; };
  LZ.act.noticeSave = async function (el, id) {
    var html = LZ.richRead('nhtml');
    try { await LZ.api('noticeSave', { id: id || undefined, br: $('#nbr').value, title: $('#ntitle').value, html: html, pin: +$('#npin').value, popup: +$('#npop').value, start: $('#nstart').value, end: $('#nend').value }); LZ.refreshMe().catch(function () {}); LZ.toast('올렸어요'); LZ.back(); } catch (e) { LZ.toast(e.message, 5000); }
  };
  LZ.act.noticeDel = async function (el, id) { if (!(await LZ.confirm('이 공지를 지울까요?', '', '지우기', 'r'))) return; try { await LZ.api('noticeDel', { id: id }); LZ.back(); } catch (e) { LZ.toast(e.message); } };

  /* ───── 문의(FAQ + 1:1) ───── */
  LZ.screens.qnaList = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('문의하기', { back: true }) + LZ.skeleton(4);
      var f = await LZ.api('faqList', {}), r = null; try { r = await LZ.api('qnaList', {}); } catch (e) { r = { err: e }; } if (!alive()) return;
      root.innerHTML = LZ.hdr('문의하기', { back: true }) + '<div class="wrap">' +
        (r && !r.err && !r.staff ? '<div class="card par9"><b>문의는 이렇게 돼요</b>' + LZ.dgRow([['edit', '문의 쓰기'], ['chat', '관리자 답변'], ['bell', '알림으로 확인']]) + '</div>' : '') +
        (r && !r.err && !r.staff ? '<button type="button" class="btn o mk1" data-go="qnaNew">' + LZ.ic('edit') + '새 문의 쓰기</button>' : '') +
        '<div class="card"><h3>자주 묻는 질문</h3>' + f.faq.map(function (x, i) { return '<details style="padding:8px 0;border-bottom:1px solid var(--line)"><summary style="font-weight:700;cursor:pointer">' + esc(x.q) + '</summary><div class="ntbody muted" style="padding:8px 0 0">' + LZ.cleanHtml(x.a) + '</div></details>'; }).join('') + '</div>' +
        (r && !r.err ? '<div class="card"><div style="display:flex;align-items:center"><h3 style="flex:1;margin:0">1:1 문의</h3></div>' + (r.list.length ? '<div class="list">' + r.list.map(function (q) { return '<button type="button" class="it" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;color:var(--ink)" data-go="qnaGet" data-p=\'' + esc(JSON.stringify({ id: q.id })) + '\'><div class="t"><b>' + (q.unread ? '<i class="udot" aria-label="새 답변"></i>' : '') + esc(q.title) + '</b><span class="muted">' + esc(q.catName) + ' · ' + (r.staff ? esc(q.nick) + ' · ' : '') + { open: '답변 기다림', answered: '답변 옴', closed: '끝남' }[q.status] + ' · ' + LZ.fmtDate(q.updated) + '</span></div><span>›</span></button>'; }).join('') + '</div>' : '<p class="muted" style="margin:8px 0 0">남긴 문의가 없어요.</p>') + '</div>' : '<div class="card"><p class="muted" style="margin:0">' + esc(r && r.err ? r.err.message : '') + '</p></div>') + '</div>';
    }
  };
  LZ.screens.qnaNew = {
    show: async function (p, root) {
      var cats = { pay: '자리', course: '코스 정보', app: '앱 사용·오류', acct: '계정·비밀번호', branch: '클럽 관련', nick: '닉네임 확인 요청', etc: '기타' };
      root.innerHTML = LZ.hdr('새 문의', { back: true }) + '<div class="wrap"><div class="card"><label class="lb" style="margin-top:0">분류</label><select id="qcat" class="in">' + Object.keys(cats).map(function (k) { return '<option value="' + k + '"' + (p.cat === k ? ' selected' : '') + '>' + cats[k] + '</option>'; }).join('') + '</select><label class="lb">제목</label><input type="text" id="qtitle" maxlength="30" value="' + esc(p.title || '') + '"><label class="lb">내용</label>' + LZ.richEditor('qhtml', '', '자세히 적어 주시면 빨리 도와드릴 수 있어요') + '<button type="button" class="btn" data-act="qnaAsk" data-v="' + esc(p.cid || '') + '">보내기</button></div></div>';
    }
  };
  LZ.act.qnaAsk = async function (el, cid) { try { var r = await LZ.api('qnaAsk', { cat: $('#qcat').value, title: $('#qtitle').value, html: LZ.richRead('qhtml'), cid: cid || undefined }); LZ.go('qnaGet', { id: r.qna.id }, { replace: true }); LZ.toast('문의를 남겼어요'); } catch (e) { LZ.toast(e.message, 5000); } };
  LZ.screens.qnaGet = {
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('문의', { back: true }) + LZ.skeleton(4);
      var r = await LZ.api('qnaGet', { id: p.id }); if (!alive()) return; var q = r.qna;
      root.innerHTML = LZ.hdr(q.title, { back: true }) + '<div class="wrap"><p class="muted">' + esc(q.catName) + ' · ' + LZ.nimE(q.nick) + ' · ' + LZ.fmtDate(q.created, true) + (q.course ? ' · ' + esc(q.course.name) : '') + '</p>' +
        q.msgs.map(function (m) { return '<div class="card tight" style="' + (m.role === 'staff' ? 'background:var(--gl)' : '') + '"><div class="muted small">' + (m.role === 'staff' ? '관리자' : esc(m.by)) + ' · ' + LZ.fmtDate(m.at, true) + '</div><div class="ntbody">' + LZ.cleanHtml(m.html) + '</div></div>'; }).join('') +
        (q.status !== 'closed' ? '<div class="card">' + LZ.richEditor('qreply', '', q.canAnswer ? '답변을 적어 주세요' : '덧붙일 내용') + '<button type="button" class="btn" data-act="qnaReply" data-v="' + esc(q.id) + '">보내기</button><button type="button" class="btn g" data-act="qnaClose" data-v="' + esc(q.id) + '">문의 끝내기</button></div>' : '<div class="box">끝난 문의예요.</div>') + '</div>';
    }
  };
  LZ.act.qnaReply = async function (el, id) { try { await LZ.api('qnaReply', { id: id, html: LZ.richRead('qreply') }); LZ.redraw(); } catch (e) { LZ.toast(e.message, 5000); } };
  LZ.act.qnaClose = async function (el, id) { if (!(await LZ.confirm('문의를 끝낼까요?', '', '끝내기'))) return; try { await LZ.api('qnaClose', { id: id }); LZ.redraw(); } catch (e) { LZ.toast(e.message); } };

  /* ───────────── v9.3 이달의 클럽 순위 ───────────── */
  var RK = {};
  function ymTxt(ym) { return ym.slice(0, 4) + '년 ' + (+ym.slice(5)) + '월'; }
  function ymAdd(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + ('0' + m).slice(-2); }
  function rkVal(by, v) { return by === 'score' ? (v === 0 ? '이븐' : (v > 0 ? '+' : '') + v) : by === 'att' ? v + '번' : Number(v).toLocaleString('ko-KR') + '홀'; }
  LZ.screens.rank = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (p.mid !== RK.mid) { RK.by = 'score'; RK.ym = ''; } RK.mid = p.mid;
      root.innerHTML = LZ.hdr('이달의 클럽 순위', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('clubRank', { mid: p.mid, by: RK.by, ym: RK.ym || '' }); if (!alive()) return; RK.d = d;
      var now = new Date(), cur = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2), L = d.list, top = L.slice(0, 3);
      var pod = top.length ? '<div class="pod9">' + [1, 0, 2].map(function (k) { var x = top[k]; if (!x) return '<div class="pc"></div>'; return '<div class="pc r' + x.rank + (x.uid === d.me ? ' me' : '') + '">' + LZ.avatar({ nick: x.nick, img: x.img }) + '<em>' + x.rank + '위</em><b>' + esc(x.nick) + '</b><span>' + (d.by === 'score' ? '평균 ' : '') + esc(rkVal(d.by, x.v)) + '</span><i></i></div>'; }).join('') + '</div>' : '';
      var rest = L.slice(3).map(function (x) { return '<div class="rk9' + (x.uid === d.me ? ' me' : '') + '"><em>' + x.rank + '</em>' + LZ.avatar({ nick: x.nick, img: x.img }) + '<b>' + (x.uid === d.me ? '나 · ' : '') + esc(x.nick) + '</b><span>' + esc(rkVal(d.by, x.v)) + '</span></div>'; }).join('');
      var hint = { score: '필드 라운드(9홀 이상 끝까지 친 것) 2번 이상 친 분만 들어가요 · 18홀로 맞춘 파 대비 평균, 적을수록 위', att: '모임 투표에서 “참석”을 누르고 그날이 지난 횟수', holes: '이달 스크린에서 기록을 남긴 홀 수' }[d.by];
      root.innerHTML = LZ.hdr(d.name, { back: true }) + '<div class="wrap rank9">' +
        '<div class="rkm9"><button type="button" data-act="rkMonth" data-v="-1" aria-label="지난달">' + LZ.ic('back') + '</button><b>' + ymTxt(d.ym) + ' 순위</b><button type="button" data-act="rkMonth" data-v="1" aria-label="다음 달"' + (d.ym >= cur ? ' disabled' : '') + '>' + LZ.ic('chev') + '</button></div>' +
        LZ.seg([['score', '타수'], ['att', '출석'], ['holes', '기록한 홀']], d.by, 'rkBy', 's') +
        (L.length ? pod + (rest ? '<div class="card tight rkl9">' + rest + '</div>' : '') : '<div class="empty">아직 순위가 없어요.<br><span class="muted">' + esc(hint) + '</span></div>') +
        (d.awards.length ? '<div class="aw9">' + LZ.ic('trophy') + '<div><small>' + (d.ym >= cur ? '이달의 상(지금까지)' : '이달의 상') + '</small><b>' + d.awards.map(function (a) { return esc(a.n) + ' <u>' + esc(a.who) + '</u> <span>' + esc(a.v) + '</span>'; }).join('<br>') + '</b></div></div>' : '') +
        (L.length ? '<p class="hint">' + esc(hint) + '</p>' : '') +
        '' +
        '<div class="list"><div class="tgl"><span>순위에 내 이름 숨기기<span class="muted">숨겨도 나에게는 보여요</span></span>' + LZ.sw(d.off, 'rkOff') + '</div></div></div>';
    }
  };
  LZ.act.rkBy = function (el, v) { RK.by = v; LZ.redraw(); };
  LZ.act.rkMonth = function (el, v) { var n = new Date(), cur = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2); RK.ym = ymAdd(RK.ym || RK.d.ym, +v); if (RK.ym >= cur) RK.ym = ''; LZ.redraw(); };
  LZ.act.rkOff = async function () { try { await LZ.api('uopt', { k: 'rankOff', v: RK.d && RK.d.off ? 0 : 1 }); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };

  /* ───────────── v9.3 홀별 클럽 팁(플레이 화면 위에 시트) ───────────── */
  var TP = {};
  function tipHtml(d) {
    var many = d.clubs.length > 1;
    return '<h2>' + (TP.h + 1) + '홀 클럽 팁</h2><p class="muted" style="margin-top:0">' + esc(TP.name || '') + (TP.par ? ' · 파 ' + TP.par : '') + ' · 우리 클럽 회원만 봐요</p>' +
      (d.list.length ? '<div class="tips9">' + d.list.map(function (t, i) {
        return '<div class="tp9' + (i === 0 && t.likes ? ' best' : '') + '">' + (i === 0 && t.likes >= 2 ? '<small class="bk">가장 도움 됨</small>' : '') + '<div class="w"><b>' + esc(t.nick) + '</b> · ' + esc(LZ.fmtDate(t.at)) + (many ? ' · ' + esc(t.club) : '') + '</div><p>' + esc(t.text) + '</p>' +
          '<div class="r">' + (t.mine ? '<span class="muted">도움 됐어요 ' + t.likes + '</span><button type="button" class="sm2 g" data-act="tipDel" data-v="' + esc(t.id) + '">지우기</button>' : '<button type="button" class="lk' + (t.liked ? ' on' : '') + '" data-act="tipLike" data-v="' + esc(t.id) + '" aria-pressed="' + (t.liked ? 'true' : 'false') + '">' + LZ.ic('heart') + ' 도움 됐어요 ' + t.likes + '</button>') + '</div></div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:18px 0">아직 이 홀 팁이 없어요. 첫 팁을 남겨 주세요.</div>') +
      '<label class="lb" for="tpIn">이 홀 팁 남기기 <span class="muted">(<span id="tpN">0</span>/60자)</span></label>' +
      (many ? '<select id="tpC" class="in">' + d.clubs.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('') + '</select>' : '') +
      '<textarea id="tpIn" class="in" maxlength="60" rows="2" placeholder="예: 오르막이라 볼스피드 +2 세게, 오른쪽 OB 조심"></textarea>' +
      '<button type="button" class="btn" data-act="tipAdd">남기기</button>';
  }
  function tipPaint(d) {
    TP.d = d; var sh = $('.sheet .tipsh9'); if (sh) { sh.innerHTML = tipHtml(d); } else LZ.sheet('<div class="tipsh9">' + tipHtml(d) + '</div>');
    var t = $('#tpIn'); if (t) t.addEventListener('input', function () { var n = $('#tpN'); if (n) n.textContent = t.value.length; });
    if (LZ.tipCount) LZ.tipCount(TP.cid, TP.h, d.list.length);
  }
  LZ.tipSheet = async function (cid, h, name, par) {
    TP = { cid: cid, h: h, name: name, par: par };
    try { tipPaint(await LZ.api('tipList', { cid: cid, h: h })); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.tipAdd = async function () {
    var t = $('#tpIn'), c = $('#tpC'); if (!t || !t.value.trim()) { LZ.toast('팁을 적어 주세요'); return; }
    try { tipPaint(await LZ.api('tipAdd', { cid: TP.cid, h: TP.h, mid: c ? c.value : '', text: t.value })); LZ.toast('팁을 남겼어요'); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.tipLike = async function (el, id) { try { tipPaint(await LZ.api('tipLike', { id: id })); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.tipDel = async function (el, id) { if (!(await LZ.confirm('이 팁을 지울까요?', '', '지우기', 'r'))) return; try { tipPaint(await LZ.api('tipDel', { id: id })); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };

  /* ───────────── v9.3 출석 도장 · 배지 ───────────── */
  var SP = {};
  var BIC = { w3: '3', w8: '8', h18: '18', m3: '3', m10: '10', r10: '10', t5: '팁', s30: '30' };
  LZ.screens.stamps = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('출석 도장', { back: true }) + LZ.skeleton(6);
      if (!SP.nav) SP.ym = ''; SP.nav = 0;
      var d = await LZ.api('stamps', { ym: SP.ym || '' }); if (!alive()) return; SP.d = d;
      var y = +d.ym.slice(0, 4), m = +d.ym.slice(5), first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate(), cells = '';
      for (var i = 0; i < first; i++) cells += '<span></span>';
      for (var dd = 1; dd <= last; dd++) { var k = d.ym + '-' + ('0' + dd).slice(-2), v = d.month[k] || '', cls = v.indexOf('m') >= 0 ? 'm' : v ? 'r' : ''; cells += '<span class="' + cls + (k === d.today ? ' td' : '') + '">' + (cls ? '<i>' + (cls === 'm' ? LZ.ic('club') : LZ.ic(v.indexOf('f') >= 0 ? 'flag' : 'screen')) + '</i>' : '') + '<em>' + dd + '</em></span>'; }
      var got = d.badges.filter(function (b) { return b.on; }).length, now = new Date(), cur = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2);
      root.innerHTML = LZ.hdr('출석 도장', { back: true }) + '<div class="wrap stp9">' +
        '<div class="rkm9"><button type="button" data-act="spMonth" data-v="-1" aria-label="지난달">' + LZ.ic('back') + '</button><b>' + ymTxt(d.ym) + '</b><button type="button" data-act="spMonth" data-v="1" aria-label="다음 달"' + (d.ym >= cur ? ' disabled' : '') + '>' + LZ.ic('chev') + '</button></div>' +
        '<div class="sum9"><div><b>' + d.n + '</b><span>이달 도장</span></div><div><b>' + d.run + '주</b><span>이어서</span></div><div><b>' + d.total + '</b><span>모은 도장</span></div></div>' +
        '<div class="card cal9"><div class="wk">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="dd">' + cells + '</div>' +
          '<div class="lg"><span><i class="m"></i>클럽 모임</span><span><i class="r"></i>스크린 기록 · 필드 라운드</span></div></div>' +
        '<div class="hdr9">내 배지 ' + got + ' / ' + d.badges.length + '</div><div class="bdg9">' + d.badges.map(function (b) { return '<div class="' + (b.on ? 'on' : '') + '"><i>' + (b.on ? esc(BIC[b.k] || '★') : '?') + '</i><b>' + esc(b.n) + '</b><small>' + esc(b.d) + '</small></div>'; }).join('') + '</div>' +
        '</div>';
    }
  };
  LZ.act.spMonth = function (el, v) { var n = new Date(), cur = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2); SP.ym = ymAdd(SP.ym || SP.d.ym, +v); if (SP.ym >= cur) SP.ym = ''; SP.nav = 1; LZ.redraw(); };

  /* ───────────── v9.3 클럽 사진첩 ───────────── */
  var AL = {};
  LZ.shrink = function (file, max, q) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var cx = cv.getContext('2d'), png = /png/.test(file.type) && q >= 0.9; if (!png) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); } cx.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        resolve(cv.toDataURL(png ? 'image/png' : 'image/jpeg', q));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('사진을 읽지 못했어요')); }; img.src = url;
    });
  };
  async function shrinkFit(file) { var sz = [1280, 1080, 900, 720], qs = [0.72, 0.66, 0.6, 0.55]; for (var i = 0; i < sz.length; i++) { var d = await LZ.shrink(file, sz[i], qs[i]); if (d.length < 135000) return d; } return LZ.shrink(file, 600, 0.5); }
  /* ───────────── v9.15 사진첩(모멘트식): 날짜별 · 글 하나에 사진 여러 장 · 사진마다 한 줄 · 좋아요 · 댓글 ───────────── */
  function alFind(id) { return ((AL.d && AL.d.list) || []).filter(function (a) { return a.id === id; })[0]; }
  function alDay(t, today) {
    var d = new Date(t), ymd = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return { k: ymd, h: '<div class="mday9"><b>' + d.getDate() + '</b>' + (d.getMonth() + 1) + '월 · ' + (ymd === today ? '오늘' : '일월화수목금토'.charAt(d.getDay()) + '요일') + (d.getFullYear() !== new Date().getFullYear() ? ' · ' + d.getFullYear() + '년' : '') + '</div>' };
  }
  function alPost(a, d) {
    var n = a.imgs.length, can = a.mine || d.staff;
    return '<article class="mpost9" id="mp_' + esc(a.id) + '">' + LZ.avatar(a) + '<div class="mb">' +
      '<div class="mh"><b class="nk">' + esc(a.nick || '탈퇴 회원') + '</b>' + (can ? '<button type="button" class="mm" data-act="alMore" data-v="' + esc(a.id) + '" aria-label="더보기">' + LZ.ic('more') + '</button>' : '') + '</div>' +
      (a.title ? '<p class="mt">' + esc(a.title) + '</p>' : '') +
      '<div class="mg9 g' + (n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3) + '">' + a.imgs.map(function (x, i) { return '<button type="button" data-act="alView" data-v=\'' + esc(JSON.stringify({ a: a.id, i: i })) + '\' aria-label="사진 ' + (i + 1) + (x.c ? ' · ' + esc(x.c) : '') + '"><img data-img="' + esc(x.i) + '" alt="">' + (x.c ? '<span>' + esc(x.c) + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="mf"><span class="tm">' + hm(a.at) + ' · 사진 ' + n + '장</span><button type="button" class="mlk' + (a.liked ? ' on' : '') + '" data-act="alLike" data-v="' + esc(a.id) + '" aria-pressed="' + !!a.liked + '">' + (a.liked ? '♥' : '♡') + ' 좋아요' + (a.lk ? ' ' + a.lk : '') + '</button><button type="button" class="mlk" data-act="alCm" data-v="' + esc(a.id) + '">댓글' + (a.cms.length ? ' ' + a.cms.length : '') + '</button></div>' +
      (a.lk || a.cms.length ? '<div class="mc9">' + (a.lk ? '<div class="ml">♥ ' + (a.mine && a.lkNick.length ? esc(a.lkNick.join(', ')) + (a.lk > a.lkNick.length ? ' 외 ' + (a.lk - a.lkNick.length) + '명' : '') : a.lk) + '</div>' : '') +
        a.cms.map(function (c) { var del = c.mine || a.mine || d.staff; return '<' + (del ? 'button type="button" data-act="alCmDel" data-v=\'' + esc(JSON.stringify({ a: a.id, c: c.id })) + '\'' : 'div') + ' class="mcm"><b>' + esc(c.nick) + '</b> ' + esc(c.t) + '</' + (del ? 'button' : 'div') + '>'; }).join('') + '</div>' : '') +
      '</div></article>';
  }
  function alPaint(root, keep) {
    root = root || $('#app'); var d = AL.d, y = keep ? LZ.sy() : 0, out = '', last = '';
    d.list.forEach(function (a) { var dy = alDay(a.at, d.today); if (dy.k !== last) { out += dy.h; last = dy.k; } out += alPost(a, d); });
    root.innerHTML = LZ.hdr('사진첩', { back: true, btns: '<button type="button" class="tb" data-go="albumNew" data-p=\'' + esc(JSON.stringify({ mid: AL.mid })) + '\' aria-label="사진 올리기">' + LZ.ic('plus') + '</button>' }) +
      '<div class="wrap alb9 mom9"><div class="mcov9"' + (d.color ? ' style="--clc:' + esc(d.color) + '"' : '') + '><b>' + esc(d.name) + '</b><small>우리 클럽 회원만 봐요</small></div>' +
      '<button type="button" class="btn madd9" data-go="albumNew" data-p=\'' + esc(JSON.stringify({ mid: AL.mid })) + '\'>' + LZ.ic('cam') + '사진 올리기</button>' +
      (out || '<div class="empty">아직 사진이 없어요.<br><span class="muted">모임 · 라운드 사진을 올려 함께 봐요.</span></div>') +
      '</div>';
    if (LZ.fillImgs) LZ.fillImgs(root); if (keep) LZ.sto(y);
  }
  function alPut(post) { if (!AL.d || !post) return; AL.d.list = AL.d.list.map(function (a) { return a.id === post.id ? post : a; }); if (LZ.cur().name === 'album') alPaint(null, true); }
  LZ.screens.album = {
    tab: 'home',
    show: async function (p, root, alive) {
      if (AL.mid !== p.mid) AL.d = null; AL.mid = p.mid;
      if (AL.d) alPaint(root, false); else root.innerHTML = LZ.hdr('사진첩', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('albumList', { mid: p.mid }); if (!alive()) return; var had = !!AL.d; AL.d = d; alPaint(root, had);
    }
  };
  LZ.act.alLike = async function (el, id) {
    var a = alFind(id); if (!a) return; var was = a.liked; a.liked = was ? 0 : 1; a.lk = Math.max(0, a.lk + (was ? -1 : 1)); alPaint(null, true);
    try { var r = await LZ.api('albumLike', { id: id }, { retry: 0 }); alPut(r.post); } catch (e) { a.liked = was; a.lk = Math.max(0, a.lk + (was ? 1 : -1)); alPaint(null, true); LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.alCm = function (el, id) {
    var a = alFind(id); if (!a) return;
    var sh = LZ.sheet('<h2>댓글 남기기</h2><p class="muted" style="margin-top:0">' + esc(a.nick) + '님의 사진' + (a.title ? ' · ' + esc(a.title.slice(0, 30)) : '') + '</p><input type="text" id="alC" class="in" maxlength="100" placeholder="한마디 남겨 보세요" enterkeyhint="send"><button type="button" class="btn" data-act="alCmGo" data-v="' + esc(id) + '">남기기</button>');
    var t = $('#alC', sh); if (t) { t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); LZ.act.alCmGo(null, id); } }); setTimeout(function () { t.focus(); }, 200); }
  };
  LZ.act.alCmGo = async function (el, id) {
    var t = $('#alC'), v = t ? t.value.replace(/^\s+|\s+$/g, '') : ''; if (!v) { LZ.toast('댓글을 적어 주세요', 2500); return; }
    try { var r = await LZ.api('albumCm', { id: id, txt: v }, { retry: 0 }); LZ.closeSheet(); alPut(r.post); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.alCmDel = async function (el, v) {
    var o = JSON.parse(v); if (!(await LZ.confirm('이 댓글을 지울까요?', '', '지우기', 'r'))) return;
    try { var r = await LZ.api('albumCm', { id: o.a, del: o.c }, { retry: 0 }); alPut(r.post); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.alView = function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v, a = alFind(o.a); if (!a) return; var i = Math.max(0, Math.min(a.imgs.length - 1, +o.i || 0)), x = a.imgs[i]; AL.view = { a: a.id, i: i };
    var can = a.mine || (AL.d && AL.d.staff);
    var sh = LZ.sheet('<div class="alv9"><img data-img="' + esc(x.i) + '" alt=""><p class="mcap9">' + (x.c ? esc(x.c) : '') + '</p><p class="muted" style="margin:0 0 4px;text-align:center">' + esc(a.nick) + ' · ' + esc(dayLbl(a.at)) + ' ' + hm(a.at) + '</p>' +
      '<div class="r"><button type="button" class="sm2 g" data-act="alStep" data-v="-1"' + (i ? '' : ' disabled') + '>‹ 앞</button><span>' + (i + 1) + ' / ' + a.imgs.length + '</span><button type="button" class="sm2 g" data-act="alStep" data-v="1"' + (i < a.imgs.length - 1 ? '' : ' disabled') + '>뒤 ›</button></div>' +
      (a.mine ? '<button type="button" class="btn g" data-act="alCapEdit">이 사진의 글 ' + (x.c ? '고치기' : '적기') + '</button>' : '') + (can ? '<button type="button" class="btn g" data-act="alDelOne">이 사진 지우기</button>' : '') + '</div>');
    if (LZ.fillImgs) LZ.fillImgs(sh);
  };
  LZ.act.alStep = function (el, v) { var w = AL.view; if (!w) return; LZ.closeSheet(); LZ.act.alView(null, { a: w.a, i: w.i + (+v) }); };
  LZ.act.alCapEdit = async function () {
    var w = AL.view, a = w && alFind(w.a); if (!a) return; var x = a.imgs[w.i];
    var v = await LZ.dialog({ title: '이 사진에 한 줄', html: '<input type="text" id="alCap" class="in" maxlength="40" value="' + esc(x.c || '') + '" placeholder="예: 6홀 러프 끝">', cancel: null, buttons: [{ label: '저장', kind: 'y', value: 'ok' }, { label: '취소', kind: 'g', value: null }] }).then(function (r) { return r === 'ok' ? ($('#alCap') ? $('#alCap').value : '') : null; });
    if (v === null || v === undefined) return;
    try { var r = await LZ.api('albumCap', { id: a.id, img: x.i, c: v }, { retry: 0 }); alPut(r.post); LZ.closeSheet(); LZ.act.alView(null, { a: a.id, i: w.i }); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.alDelOne = async function () { var w = AL.view, a = w && alFind(w.a); if (!a || !(await LZ.confirm('이 사진을 지울까요?', '되돌릴 수 없어요', '지우기', 'r'))) return; try { var r = await LZ.api('albumDel', { id: a.id, img: a.imgs[w.i].i }); LZ.closeSheet(); AL.d = Object.assign({}, AL.d, r); alPaint(null, true); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.alMore = function (el, id) { var a = alFind(id); if (!a) return; LZ.sheet('<h2>올린 사진</h2>' + (a.mine ? '<button type="button" class="opt" data-act="alTextEdit" data-v="' + esc(id) + '"><b>한마디 고치기</b></button>' : '') + '<button type="button" class="opt dng" data-act="alDelAll" data-v="' + esc(id) + '"><b>통째로 지우기</b><span>사진 ' + a.imgs.length + '장 · 좋아요 · 댓글이 함께 지워져요</span></button>'); };
  LZ.act.alTextEdit = async function (el, id) {
    var a = alFind(id); if (!a) return; LZ.closeSheet();
    var v = await LZ.dialog({ title: '한마디 고치기', html: '<textarea id="alTx" class="in" rows="3" maxlength="200">' + esc(a.title || '') + '</textarea>', cancel: null, buttons: [{ label: '저장', kind: 'y', value: 'ok' }, { label: '취소', kind: 'g', value: null }] }).then(function (r) { return r === 'ok' ? ($('#alTx') ? $('#alTx').value : '') : null; });
    if (v === null || v === undefined) return;
    try { var r = await LZ.api('albumCap', { id: id, text: v }, { retry: 0 }); alPut(r.post); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.alDelAll = async function (el, id) { if (!(await LZ.confirm('올린 사진을 모두 지울까요?', '되돌릴 수 없어요', '모두 지우기', 'r'))) return; try { var r = await LZ.api('albumDel', { id: id }); LZ.closeSheet(); AL.d = Object.assign({}, AL.d, r); alPaint(null, true); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  /* 사진 올리기: 한마디 + 사진 9장까지 + 사진마다 한 줄 */
  var AN = null;
  function anRead() { if (!AN) return; var t = $('#anT'); if (t) AN.text = t.value; $$('[data-anc]').forEach(function (e) { var it = AN.items[+e.dataset.anc]; if (it) it.c = e.value; }); }
  function anPaint(root) {
    root = root || $('#app'); var n = AN.items.length;
    root.innerHTML = LZ.hdr('사진 올리기', { back: true }) + '<div class="wrap an9"><textarea id="anT" class="in" rows="2" maxlength="200" placeholder="오늘 한마디 (안 적어도 돼요)">' + esc(AN.text) + '</textarea>' +
      '<p class="muted" style="margin:10px 2px 4px">사진마다 한 줄씩 적을 수 있어요 · ' + n + ' / 9장</p>' +
      AN.items.map(function (it, i) { return '<div class="anr9"><img src="' + esc(it.url) + '" alt=""><input type="text" class="in" data-anc="' + i + '" maxlength="40" value="' + esc(it.c) + '" placeholder="이 사진에 한 줄 (선택)" aria-label="사진 ' + (i + 1) + '에 한 줄"><button type="button" data-act="anDel" data-v="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기">✕</button></div>'; }).join('') +
      (n < 9 ? '<div class="row2 anp9"><label class="btn g">' + LZ.ic('cam') + '찍기<input type="file" id="anCam" accept="image/*" capture="environment" hidden></label><label class="btn o">' + LZ.ic('plus') + '사진 고르기<input type="file" id="anLib" accept="image/*" multiple hidden></label></div>' : '') +
      '<button type="button" class="btn" data-act="anGo"' + (n ? '' : ' disabled') + ' id="anGoB">올리기' + (n ? ' · ' + n + '장' : '') + '</button></div>';
    ['anCam', 'anLib'].forEach(function (id) { var e = $('#' + id); if (e) e.addEventListener('change', function () { var fs = Array.prototype.slice.call(e.files || []); e.value = ''; if (!fs.length) return; anRead(); var room = 9 - AN.items.length; if (fs.length > room) LZ.toast('9장까지만 올려요'); fs.slice(0, room).forEach(function (f) { AN.items.push({ file: f, url: URL.createObjectURL(f), c: '' }); }); anPaint(); }); });
  }
  LZ.screens.albumNew = {
    tab: 'home',
    show: async function (p, root) {
      if (!AN || AN.done || AN.mid !== p.mid) AN = { mid: p.mid, text: '', items: [], done: false };
      anPaint(root);
      LZ.guard = { dirty: function () { return !!AN && !AN.done && (anRead(), AN.items.length > 0); }, ask: async function () { var y = await LZ.confirm('올리지 않고 나갈까요?', '고른 사진이 없어져요.', '나가기', 'r'); if (y) AN = null; return y; } };
    }
  };
  LZ.act.anDel = function (el, i) { anRead(); var it = AN.items.splice(+i, 1)[0]; if (it) { try { URL.revokeObjectURL(it.url); } catch (e) { /* 무시 */ } } anPaint(); };
  LZ.act.anGo = async function () {
    anRead(); var its = AN.items, ids = [], mid = AN.mid; if (!its.length) return;
    var post = async function () { var r = await LZ.api('albumAdd', { mid: mid, text: AN.text, imgs: ids }, { retry: 0 }); AL.d = AL.mid === mid && AL.d ? Object.assign({}, AL.d, r) : null; AL.mid = mid; };
    try {
      for (var i = 0; i < its.length; i++) { LZ.busy(true, '사진 올리는 중 ' + (i + 1) + ' / ' + its.length); var data = await shrinkFit(its[i].file); var r = await LZ.api('photoPut', { data: data }, { retry: 0 }); ids.push({ i: r.id, c: its[i].c || '' }); }
      LZ.busy(true, '사진첩에 넣는 중…'); await post(); LZ.busy(false);
      AN.done = true; LZ.guard = null; LZ.toast('사진 ' + ids.length + '장을 올렸어요', 3000); LZ.go('album', { mid: mid }, { replace: true, skipGuard: true });
    } catch (e) {
      LZ.busy(false); LZ.toast(LZ.errText(e) || '사진을 올리지 못했어요', 5000);
      if (ids.length) { try { await post(); AN.done = true; LZ.guard = null; LZ.toast('올라간 ' + ids.length + '장만 넣었어요', 4000); LZ.go('album', { mid: mid }, { replace: true, skipGuard: true }); } catch (e2) { /* 그대로 */ } }
    }
  };

  /* ───────────── v9.3 클럽 대항전 ───────────── */
  var VS = {};
  LZ.screens.versus = {
    tab: 'me', rt: true,
    show: async function (p, root, alive) {
      VS.code = p.code; root.innerHTML = LZ.hdr('클럽 대항전', { back: true }) + LZ.skeleton(5);
      var d = await LZ.api('vsGet', { code: p.code }); if (!alive()) return; VS.d = d;
      var v = d.vs, e = d.event, body = '';
      if (!v || v.st === 'no') {
        body = (v && v.st === 'no' ? '<div class="box warn">' + esc(v.b.name) + '이 지난 도전을 사양했어요. 다른 클럽에 도전해 보세요.</div>' : '') +
          (e.owner && d.mine.length ? '<div class="card"><h3>다른 클럽에 도전장</h3><p class="muted">지금 단체 라운드에 “클럽 대 클럽” 합계만 더해요. 상대 캡틴이 수락하면 열려요.</p>' +
            '<label class="lb" for="vsA">우리 클럽</label><select id="vsA" class="in">' + d.mine.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('') + '</select>' +
            '<label class="lb" for="vsQ">상대 클럽 찾기</label><input type="search" id="vsQ" class="in" placeholder="클럽 이름 · 지역"><select id="vsB" class="in" size="5">' + vsOpts(d.clubs, '', d.mine) + '</select>' +
            '<label class="lb" for="vsN">클럽마다 잘 친 몇 명 합계</label><select id="vsN" class="in">' + [3, 4, 5, 6, 8, 10].map(function (n) { return '<option' + (n === 6 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn" data-act="vsAsk">도전장 보내기</button></div>'
          : '<div class="empty">' + (e.owner ? '캡틴 · 매니저인 클럽이 있어야 도전할 수 있어요.' : '단체 라운드를 만든 분이 대항전으로 바꿀 수 있어요.') + '</div>');
      } else {
        var a = v.a, b = v.b, cmp = a.n && b.n ? (a.n === b.n ? a.tot - b.tot : a.d / a.n - b.d / b.n) : 0, lead = cmp < 0 ? 'a' : cmp > 0 ? 'b' : '';
        body = '<p class="vsd9">' + esc([v.date, v.fname, v.holes ? v.holes + '홀' : ''].filter(Boolean).join(' · ')) + '</p>' +
          '<div class="vs9"><div class="sd' + (lead === 'a' ? ' win' : '') + '"><b>' + esc(a.name) + '</b><em>' + (a.n ? a.tot : '−') + '</em><small>' + a.n + '명 · ' + LZ.pp(a.d || 0) + '</small></div><i>VS</i><div class="sd' + (lead === 'b' ? ' win' : '') + '"><b>' + esc(b.name) + '</b><em>' + (b.n ? b.tot : '−') + '</em><small>' + b.n + '명 · ' + LZ.pp(b.d || 0) + '</small></div></div>' +
          '<p class="hint" style="text-align:center">클럽마다 잘 친 ' + v.n + '명 합계 · 적을수록 이겨요' + (a.n && b.n && a.n !== b.n ? ' · 지금은 인원이 달라 한 사람 평균(파 대비)으로 견줘요' : '') + (v.status === 'open' ? ' · 진행 중' : ' · 끝났어요') + '</p>' +
          (v.st === 'ask' ? '<div class="box warn">' + esc(b.name) + '의 수락을 기다려요.</div>' + (v.canOk ? '<div class="row2"><button type="button" class="btn" data-act="vsOk">도전 받기</button><button type="button" class="btn g" data-act="vsNo">사양하기</button></div>' : '') : '') +
          '<div class="vsl9">' + [a, b].map(function (s) { return '<div class="card tight"><h3>' + esc(s.name) + '</h3>' + (s.list.length ? s.list.map(function (x, i) { return '<div class="it"><em>' + (i + 1) + '</em><b>' + esc(x.nick) + '</b><span>' + x.t + '타 <small>' + x.n + '홀 · ' + LZ.pp(x.d) + '</small></span></div>'; }).join('') : '<p class="muted">아직 점수가 없어요</p>') + '</div>'; }).join('') + '</div>' +
          '<button type="button" class="btn o" data-go="event" data-p=\'' + esc(JSON.stringify({ code: v.code })) + '\'>상황판 보기</button>' +
          (d.year.w + d.year.l ? '<p class="hint" style="text-align:center">올해 전적 · ' + esc(a.name) + ' ' + d.year.w + '승 ' + d.year.l + '패</p>' : '');
      }
      root.innerHTML = LZ.hdr('클럽 대항전', { back: true }) + '<div class="wrap vsw9"><p class="muted" style="margin:4px 2px 10px">' + esc(e.name) + ' · 번호 ' + esc(e.code) + '</p>' + body + '</div>';
      var q = $('#vsQ'); if (q) q.addEventListener('input', function () { $('#vsB').innerHTML = vsOpts(d.clubs, q.value, d.mine); });
      clearInterval(VS.t); if (v && v.st === 'ok' && v.status === 'open') VS.t = setInterval(function () { if (LZ.cur().name !== 'versus') { clearInterval(VS.t); return; } LZ.reload({ soft: true }); }, 30000);
    }
  };
  function vsOpts(list, q, mine) { var my = {}; mine.forEach(function (c) { my[c.id] = 1; }); q = String(q || '').trim(); return list.filter(function (c) { return !my[c.id] && (!q || (c.name + ' ' + c.area).indexOf(q) >= 0); }).slice(0, 80).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.area ? ' · ' + esc(c.area) : '') + '</option>'; }).join(''); }
  LZ.act.vsAsk = async function () {
    var b = $('#vsB'); if (!b || !b.value) { LZ.toast('상대 클럽을 골라 주세요'); return; }
    try { await LZ.api('vsAsk', { code: VS.code, mid: $('#vsA').value, vs: b.value, n: +$('#vsN').value }); LZ.toast('도전장을 보냈어요'); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  LZ.act.vsOk = async function () { try { await LZ.api('vsOk', { code: VS.code }); LZ.toast('대항전이 열렸어요'); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.act.vsNo = async function () { if (!(await LZ.confirm('이번 도전을 사양할까요?', '', '사양하기'))) return; try { await LZ.api('vsOk', { code: VS.code, no: 1 }); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };

})();
