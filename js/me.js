/* 내 정보: 내 회원권·결제(포인트+송금)·환불 · 적립 포인트·레벨 점수(v7.1.0) · 비밀번호·카카오 본인 확인 · 보기 설정 · 친구 초대하기 · 프로필 사진 · 알림 설정(푸시·카카오) · 의견 */
(function () {
  'use strict';
  var LZ = window.LZ, S = LZ.S, $ = LZ.$, $$ = LZ.$$, esc = LZ.esc, store = LZ.store;
  /* 친구 초대: 내 클럽이 여럿이면 어느 클럽으로 부를지 고르고(안 부를 수도), 링크에 그 클럽 코드를 붙여요 */
  LZ.refLink = function (m) { return LZ.APP_URL + '?ref=' + S.user.uid + (m ? '&inv=' + m.code : '&inv=0'); };
  LZ.refText = function (m) { return (m ? '⛳ “' + m.name + '” 클럽에 초대해요\n파크골프 공략수첩 · ' : '⛳ 파크골프 공략수첩\n') + '홀마다 방향 · 볼스피드를 적어 두는 내 수첩\n무료 · 1분이면 가입'; };
  /* 친구 초대하기 카드(홈 아래·내 정보 아래) */
  LZ.inviteCard = function (big) { if (S.user.kind === 'admin') return ''; var n = (S.me && S.me.moims || []).length; return '<div class="card invite"><div style="display:flex;align-items:center;gap:10px"><span class="invic">' + LZ.ic('club') + '</span><div style="flex:1"><h3 style="margin:0">친구 초대하기</h3><div class="muted">' + (n > 1 ? '어느 클럽으로 부를지 고른 뒤 링크를 보내요. 클럽 없이 앱만 소개할 수도 있어요' : n === 1 ? '내 링크로 가입하면 내 클럽에 바로 연결돼요. 함께 치는 분이 많을수록 시상식이 즐거워요' : '내 링크로 가입하면 앱만 소개돼요(클럽에 들어오게 하려면 먼저 클럽을 만들거나 가입하세요)') + '</div></div></div><button type="button" class="btn kakao" data-act="inviteKakao">친구 초대하기</button>' + '</div>'; };
  LZ.act.inviteKakao = function () {
    var ms = (S.me && S.me.moims || []).filter(function (m) { return m.code; });
    if (ms.length <= 1) { var m = ms[0] || null; LZ.inviteSheet('공략수첩 가입 초대', LZ.refText(m), LZ.refLink(m)); return; }
    LZ.sheet('<h2>어느 클럽으로 부를까요?</h2><p class="muted">고른 클럽에 바로 연결돼요(캡틴 승인 설정에 따라 신청으로 들어갈 수도 있어요).</p>' +
      ms.map(function (m, i) { return '<button type="button" class="opt" data-act="inviteFor" data-v="' + i + '"><b>' + esc(m.name) + '</b><span>' + (m.role === 'cap' ? '캡틴' : m.role === 'mgr' ? '매니저' : '회원') + ' · ' + m.members + '명</span></button>'; }).join('') +
      '<button type="button" class="opt" data-act="inviteFor" data-v="-1"><b>클럽 없이 앱만 소개</b><span>어느 클럽에도 연결하지 않아요</span></button>');
  };
  LZ.act.inviteFor = function (el, v) { var ms = (S.me && S.me.moims || []).filter(function (m) { return m.code; }), m = +v >= 0 ? ms[+v] : null; LZ.closeSheet(); LZ.inviteSheet('공략수첩 가입 초대', LZ.refText(m), LZ.refLink(m)); };

  /* 내 정보(v7 #29): 다섯 그룹만 두고 들어가서 보기. 보기 설정(큰 글씨·어두운 화면·진동)은 상단 가+ · ◐ 로 옮김 */
  function grow(icon, title, sub, attrs) { return '<button type="button" class="li grow" ' + attrs + '>' + LZ.ic(icon, 'gi') + '<div class="t"><b>' + title + '</b><span class="su">' + sub + '</span></div>' + LZ.ic('chev') + '</button>'; }
  function tierShort(u) { var t = u.tier; return t === 'admin' ? '관리자' : t === 'gold' ? '골드회원 ~' + LZ.fmtYmd(u.end) : t === 'red' ? '레드회원 ~' + LZ.fmtYmd(u.end) : t === 'black' ? '블랙(이용 정지)' : '블루회원'; }
  /** 회원권 장수 한 줄: "블루 1 · 레드 2 · 골드 1" */
  function passShort(u) { var ps = u.pass; if (!ps || u.kind === 'admin') return ''; var a = []; if (ps.blue.total) a.push('블루 ' + ps.blue.total); if (ps.red.n) a.push('레드 ' + ps.red.n); if (ps.gold.n) a.push('골드 ' + ps.gold.n); return a.join(' · '); }
  /** v7.1.0 포인트 두 줄: 적립 포인트(P, 쓰는 돈) · 레벨 점수(점, 레벨) */
  LZ.ptTwo = function (pi, link) {
    pi = pi || {}; var nx = pi.next;
    return '<button type="button" class="ptwo" ' + (link === false ? 'disabled' : 'data-go="mePoints"') + '><span class="ptw1"><b>적립 포인트 ' + Number(pi.bal || 0).toLocaleString('ko-KR') + 'P</b><em>회원권 살 때 쓸 수 있어요</em></span>' +
      '<span class="ptw2"><b>레벨 점수 ' + Number(pi.lvp || 0).toLocaleString('ko-KR') + '점 · ' + esc(pi.lvName || '새싹') + '</b><em>' + (nx ? esc(nx.name) + '까지 ' + Number(nx.need).toLocaleString('ko-KR') + '점' : '가장 높은 레벨이에요') + '</em></span></button>';
  };
  /** v8 내 정보: 프로필 · 적립 포인트 P · 레벨 점수 점 · 내 회원권 · 포인트 내역 · 친구 초대 · 설정 */
  LZ.screens.me = {
    tab: 'me',
    show: async function (p, root, alive) {
      if (!S.me) { root.innerHTML = LZ.hdr('내 정보') + LZ.skeleton(5); await LZ.refreshMe(); if (!alive()) return; }
      var u = S.user, m = S.me, ad = m.admin || {}, pi = m.points || {}, adm = u.kind === 'admin', nx = pi.next, so = pi.soon;
      var nf = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
      root.innerHTML = LZ.hdr('내 정보') + '<div class="wrap v8">' +
        '<div class="me9"><div class="prof"><button type="button" class="avbtn" data-act="avatarMenu" aria-label="프로필 사진 바꾸기">' + LZ.avatar(u, 'big') + '</button><div class="pt"><div class="nm">' + esc(adm ? '관리자' : u.nick) + '</div>' + (u.created ? '<div class="su">가입 ' + LZ.fmtDate(u.created) + '</div>' : '') + '</div></div>' +
        (adm ? '</div><div class="list"><button type="button" class="li cont" data-go="dash">' + LZ.ic('gear', 'gi') + '<div class="t"><b>관리자</b><span class="su">결제 ' + (ad.pay || 0) + ' · 비밀번호 ' + (ad.pw || 0) + ' · 문의 ' + (ad.qna || 0) + '</span></div>' + LZ.ic('chev') + '</button></div>'
          : '</div>') +
        (!adm && m.own ? '<div class="list adm9l"><button type="button" class="li cont" data-act="admEnter">' + LZ.ic('shield', 'gi') + '<div class="t"><b>관리</b><span class="su">' + (function (o) { var n = (o.pay || 0) + (o.refund || 0) + (o.qna || 0) + (o.pw || 0) + (o.gold || 0); return n ? '처리할 일 ' + n + '건 · ' : ''; })(m.own) + '결제 ' + (m.own.pay || 0) + ' · 문의 ' + (m.own.qna || 0) + ' · 비밀번호 ' + (m.own.pw || 0) + '</span></div>' + LZ.ic('chev') + '</button></div>' : '') +
        '<div class="list">' +

        '</div><div class="list">' + grow('lock', '계정 · 안전', '프로필 사진 · 닉네임 · 비밀번호' + (adm ? '' : ' · 카카오 확인'), 'data-go="meAcct"') +
          grow('help', '도움말 · 문의', '파크골프 첫걸음 · 사용 안내 · 공지' + (m.qnaOn ? ' · 문의' : ''), 'data-go="helpHub"') +
          grow('gear', '설정', '화면 밝기 · 글씨 · 소리 · 알림', 'data-go="settings"') +
          (m.pending || (m.pass && m.pass.red && (m.pass.red.total || m.pass.red.n)) ? grow('seat', '구매 내역', m.pending ? '결제 ' + esc(m.pending.stName) : '자리 추가', 'data-go="meTier"') : '') + '</div>' +
        (adm ? '' : '<button type="button" class="btn g inv9" data-act="inviteKakao">친구 초대</button><p class="fn9" style="text-align:center">초대 링크로 클럽에 바로 들어와요</p>') + '<button type="button" class="btn g out9" data-act="logout">로그아웃</button></div>';
    }
  };
  /** v8.1 설정 › 알림(설계안): 앱 푸시 · 카카오톡(캡틴·매니저) · 알림 종류 ▸ · 조용한 시간. 켬·끔은 알림 종류 화면과 같은 설정(ncfg)이에요 */
  var NC_AT = 0;
  function setNotiRows(tg) {
    var d = NC, c = d ? d.cfg : null, isCap = S.user.kind === 'admin' || (S.me && S.me.moims || []).some(function (x) { return x.role === 'cap' || x.role === 'mgr'; });
    var perm = ('Notification' in window) ? Notification.permission : 'none', canPush = 'serviceWorker' in navigator && 'PushManager' in window && !!(d && d.vapid);
    var push = tg('앱 푸시', !d ? '불러오는 중…' : !canPush ? '이 휴대폰에서는 못 받아요' : perm === 'denied' ? '휴대폰 설정에서 알림이 꺼져 있어요' : d.pushN ? '이 휴대폰에서 받아요' : '', LZ.sw(!!(c && c.push && d.pushN), 'pushTgl', '', !d || !canPush || perm === 'denied'));
    var kakao = !isCap ? '' : d && d.kakaoLinked ? tg('카카오톡', '캡틴·매니저 · 같은 알림을 카카오톡으로', LZ.sw(!!c.kakao, 'kakaoTgl')) : grow('kakao', '카카오톡', '캡틴·매니저 · ' + (d && !d.kakaoKey ? '관리자가 준비하면 쓸 수 있어요' : '연결하기'), 'data-go="notiCfg"');
    return push + kakao + grow('bell', '알림 종류', '가입 신청 · 채팅 · 받은 수첩', 'data-go="notiCfg"') + tg('조용한 시간', '22:00–07:00 · 아침 7시에 모아서 보내요', LZ.sw(!!(c && c.quiet), 'quietTgl', '', !d));
  }
  /** v8 설정(한 곳): 화면 · 소리·진동 · 알림 · 계정 · 도움말 · 버전 */
  LZ.screens.settings = {
    tab: 'me',
    show: function (p, root, alive) {
      var u = S.user, m = S.me || {}, adm = u.kind === 'admin', v = LZ.myVoice ? LZ.myVoice() : null;
      var tg = function (t, sub, sw) { return '<div class="tgl"><span>' + t + (sub ? '<span class="muted">' + sub + '</span>' : '') + '</span>' + sw + '</div>'; };
      var sg = function (t) { return '<div class="sgh">' + t + '</div>'; };
      root.innerHTML = LZ.hdr('설정', { back: true }) + '<div class="wrap v8 sett">' +
        sg('화면') + '<div class="list"><div class="tgl seg9w">' + LZ.seg([['auto', '기기 따라'], ['light', '밝게'], ['dark', '어둡게']], LZ.v9 ? LZ.v9.themeMode() : 'auto', 'themeSet', 's') + '</div>' + tg('글씨 크게', '보통 · 크게 두 단계 · 위 막대 가 단추와 같아요', LZ.sw(LZ.big.get(), 'big')) + '</div>' +
        sg('소리·진동') + '<div class="list">' + tg('단추 진동', '누르면 짧게 떨려요(아이폰은 눌림 움직임으로)', LZ.sw(store.get('lz.buzz') !== '0', 'buzz')) +
          grow('sound', '홀 안내 목소리', esc(v ? v.name : '휴대폰 기본') + ' · 켬·끔은 플레이 화면에서', 'data-act="voicePick"') + '</div>' +
        sg('알림') + '<div class="list" id="setNoti">' + setNotiRows(tg) + '</div>' +

        '<button type="button" class="verline" data-act="verRefresh">파크골프 공략수첩 v' + esc(window.LZ_VER || '4.0') + ' · ' + (m.appVer && m.appVer !== window.LZ_VER ? '최신 v' + esc(m.appVer) + '로 새로 고침' : '새로 고침') + '</button><button type="button" class="verline scrl9" data-act="scrInfo">화면 정보</button></div>';
      if (!NC_AT || Date.now() - NC_AT > 60000) LZ.api('notiCfg', {}).then(function (d) { NC = d; NC_AT = Date.now(); var el = $('#setNoti'); if (el && LZ.cur().name === 'settings') el.innerHTML = setNotiRows(tg); }).catch(function () { /* 다음에 */ });
    }
  };
  LZ.act.coachAgain = function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('lz.coach.') === 0) localStorage.removeItem(k); }); } catch (e) { /* 무시 */ } LZ.firstGuide = true; LZ.go('home', {}, { reset: true }); };
  /* 내 회원권(v7.1.0): 등급(가진 회원권으로) · 결제 상태 · 블루·레드·골드 장수 · 한 장씩(연장·넣기·옮기기) · 사기 · 환불 · 안내(관리자 설정 글) */
  var won = function (n) { return Number(n || 0).toLocaleString() + '원'; }, pt = function (n) { return Number(n || 0).toLocaleString() + 'P'; };
  function dd(x) { return '<span class="nw">' + LZ.fmtYmd(x) + '</span>'; }
  LZ.dd = dd;
  LZ.won = won;
  var TDESC = { blue: '레드·골드회원권이 없어요 · 무료 만들기 {c}장으로 클럽을 무료로 열어요', red: '기간이 남은 자리 추가이 있어요 · 마지막 자리 추가이 끝나는 날까지', gold: '기간이 남은 골드회원권이 있어요 · 마지막 골드회원권이 끝나는 날까지', black: '이용 정지 상태예요', admin: '관리자' };
  LZ.tierDesc = function (u, sc) { sc = sc || (S.me && S.me.seat) || {}; return (TDESC[u.tier] || '').replace('{c}', sc.free_clubs || 2); };
  var PKN = { blue: '무료 만들기', red: '자리 추가', gold: '골드회원권', free: '무료 만들기', paid: '자리 추가', club: '자리 추가', admin: '자리 추가' };
  LZ.PKN = PKN;
  /** 회원권 한 장: "자리 추가 · 10자리" / "2026-10-20 ~ 2027-10-19 (남은 362일) · 목요클럽" */
  LZ.packLine = function (p, o) {
    o = o || {}; var blue = p.kind === 'blue' || p.kind === 'free', per = blue ? '기간 없음' : (p.start ? dd(p.start) + ' ~ ' : '') + dd(p.end) + (p.left !== null && p.left !== undefined ? '<span class="nw">' + (p.left >= 0 ? ' (남은 ' + p.left + '일)' : ' (끝남)') + '</span>' : '');
    var chip = !blue && !p.live ? ' <span class="chip gray">끝남</span>' : !blue && p.left !== null && p.left <= 30 ? ' <span class="chip">곧 끝나요</span>' : '';
    if (p.kind === 'gold' && p.admin && o.who) chip += ' <span class="chip gray">관리자 지급</span>';
    return '<div class="li pkrow"><span class="pdot ' + (blue ? 'blue' : p.kind) + '" aria-hidden="true"></span><div class="t"><b>' + (PKN[p.kind] || '회원권') + ' <span class="nw">· ' + (p.seats || 10) + '자리</span>' + chip + '</b><span class="su">' + per + (o.club && p.club ? ' · ' + esc(p.club) : !p.mid && !blue ? ' · 보관 중' : '') + (o.who && p.ownerNick ? ' · ' + esc(p.ownerNick) : '') + '</span>' + (o.btns || '') + '</div></div>';
  };
  /** 내 회원권 요약 세 줄: 블루 2장(목요클럽 1 · 남음 1) / 레드 3장(목요클럽 2 · 보관 1, 2027-10-29까지) / 골드 1장(목요클럽, 2027-10-30까지 · 남은 365일) */
  function passRows(u, mine) {
    var ps = u.pass || { blue: { total: 2, used: 0, left: 2 }, red: {}, gold: {} }, t = (S.me && S.me.today) || '';
    var grp = function (kind) {
      var l = mine.filter(function (x) { return x.kind === kind && x.live; }), by = {}, st = 0, end = '';
      l.forEach(function (x) { if (x.mid) by[x.club] = (by[x.club] || 0) + 1; else st++; if (x.end > end) end = x.end; });
      var parts = Object.keys(by).map(function (k) { return k + ' ' + by[k]; }); if (st) parts.push('보관 ' + st);
      return { n: l.length, txt: parts.join(' · '), end: end, left: l.length ? l.reduce(function (a, x) { return Math.max(a, x.left || 0); }, 0) : 0 };
    };
    var bu = mine.filter(function (x) { return x.kind === 'blue' && x.mid; }).map(function (x) { return x.club; }), r = grp('red'), g = grp('gold');
    var row = function (cls, name, n, sub) { return '<div class="psr"><span class="pdot ' + cls + '" aria-hidden="true"></span><b>' + name + ' ' + n + '장</b><span class="su">' + sub + '</span></div>'; };
    return row('blue', '블루', ps.blue.total, (bu.length ? esc(bu.join(' · ')) + ' · ' : '') + (ps.blue.unl ? '클럽 개설 제한 없음' : '남음 ' + ps.blue.left)) +
      row('red', '레드', r.n, r.n ? esc(r.txt) + ', ' + LZ.fmtYmd(r.end) + '까지' : '없어요') +
      row('gold', '골드', g.n, g.n ? esc(g.txt) + ', ' + LZ.fmtYmd(g.end) + '까지 · 남은 ' + g.left + '일' : '없어요');
  }
  LZ.screens.meTier = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('내 회원권', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('payInfo', {}); if (!alive()) return; var m = S.me || {};
      var u = d.user, sc = d.seat, pend = d.pending, rf = d.refund || {}, staffed = d.clubs || [], mine = d.mine || [];
      var list = mine.filter(function (x) { return x.kind !== 'blue'; }).sort(function (a, b) { return (b.live - a.live) || ((a.end || '') < (b.end || '') ? -1 : 1); });
      var blues = mine.filter(function (x) { return x.kind === 'blue'; }), bl = (u.pass && u.pass.blue) || { left: 0 };
      for (var bi = 0; bi < (bl.unl ? 0 : bl.left || 0); bi++) blues.push({ kind: 'blue', mid: '', id: '' });   // 아직 안 넣은 블루
      TIER = { list: list.concat(blues), staffed: staffed, sc: sc, mine: mine };
      var bought = list.filter(function (x) { return x.kind === 'red' || x.kind === 'gold'; }), free = sc.free_clubs || 2;
      root.innerHTML = LZ.hdr('구매 내역', { back: true }) + '<div class="wrap v8 tierv8">' +
        '<div class="card"><h3>' + LZ.ic('club') + ' 클럽 만들기</h3><p style="margin:0">' + (bl.unl ? '관리자 · 제한 없음' : '무료 ' + free + '개 가운데 <b>' + (bl.left || 0) + '개 남음</b>') + '</p><p class="muted" style="margin:4px 0 0">' + (free + 1) + '번째부터 ' + won(sc.club_price) + ' · 클럽마다 기본 ' + sc.seat_size + '자리</p></div>' +
        (pend ? '<div class="card pendc"><h3>' + LZ.ic('bell') + ' 결제 ' + esc(pend.stName) + '</h3><p style="margin:0"><b>' + esc(pend.planName) + '</b></p><p class="muted" style="margin:4px 0 0">보낼 금액 ' + won(pend.cash) + (pend.depLabel ? ' · 보낸 분 ' + esc(pend.depLabel) : '') + '<br>관리자가 입금을 확인하면 알림이 와요.</p><button type="button" class="btn g sm" data-act="payCancel">요청 취소</button></div>' : '') +
        '<div class="hdr9">산 자리 <span>' + sc.seat_size + '자리씩</span></div>' + (bought.length ? '<div class="grp9 pk9">' + bought.map(function (x) { return '<div class="li pk9r"><div class="t"><b>' + (x.mid ? esc(x.club || '클럽') : '아직 안 넣음') + '</b><span class="su">' + sc.seat_size + '자리' + (x.mid ? '' : ' · 클럽 ⋯ > 자리 늘리기에서 넣어요') + '</span></div></div>'; }).join('') + '</div>' : '<div class="empty">아직 산 자리가 없어요.</div>') +
        '<ul class="rule9"><li>자리 추가: 클럽 화면 ⋯ > 자리 늘리기</li><li>산 자리는 그 클럽에만 · 기간 없음</li><li>환불되지 않아요</li></ul></div>';
    }
  };
  /** "회원 24명 / 30자리 (회원권 3장)" — 캡틴은 자리 밖. 관리자 클럽은 제한 없음 */
  LZ.seatTxt = function (m) { var n = Number(m.n !== undefined ? m.n : (m.members || 0)).toLocaleString('ko-KR'); return m.staffClub ? '회원 ' + (m.members || 0) + '명' : '회원 ' + n + '명 / ' + Number(m.seats || m.cap || 0).toLocaleString('ko-KR') + '자리'; };
  /* v8 회원권마다 메뉴: 블루 — 넣은 클럽 보기만 / 레드 — 연장 · 회원권 옮기기 · 클럽에 넣기 · 환불(같이 산 n장 함께) / 골드 — 연장(관리자 지급은 관리자) · 회원권 옮기기(주인만) · 클럽에 넣기 · 양도 없음 */
  var TIER = null;
  /** 한 종류(블루 · 레드 · 골드) 회원권 목록 → 누르면 그 회원권 메뉴 */
  LZ.act.passKind = function (el, k) {
    var sc = TIER.sc;
    LZ.sheet('<h2><span class="pdot ' + k + '" aria-hidden="true"></span> ' + PKN[k] + '</h2><div class="list">' + TIER.list.map(function (x, ix) {
      if (x.kind !== k) return '';
      var blue = k === 'blue', chip = !blue && !x.live ? ' <span class="pill">끝남</span>' : !blue && x.left !== null && x.left <= 30 ? ' <span class="pill">곧 끝나요</span>' : '';
      var su = blue ? (x.mid ? esc(x.club) + '에 넣음' : '남음 · 아직 안 넣음') : (x.mid ? esc(x.club) + ' · ' : '보관 중 · ') + (x.seats || sc.seat_size) + '자리 · ~' + LZ.fmtYmd(x.end) + (x.inUse ? ' · 자리를 쓰는 중' : '');
      return '<button type="button" class="li pkrow" data-act="passSheet" data-v="' + ix + '"><div class="t"><b>' + PKN[k] + chip + '</b><span class="su">' + su + '</span></div>' + LZ.ic('chev') + '</button>';
    }).join('') + '</div>');
  };
  LZ.act.buySheet = function () {
    var sc = TIER.sc;
    LZ.sheet('<h2>회원권 사기</h2><p class="muted">1장 = ' + sc.seat_size + '자리 · 산 회원권은 보관했다가 클럽에 넣어요. 카카오페이 · 계좌로 보내고 신청하면 관리자가 입금을 확인해요.</p>' +
      '<button type="button" class="opt buyo9" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'red' })) + '\'><b><span class="pdot red" aria-hidden="true"></span> 자리 추가</b><span>' + won(sc.seat_price) + '/장 · ' + (sc.seat_days % 365 === 0 ? sc.seat_days / 365 + '년' : sc.seat_days + '일') + ' · 연장 · 옮기기 · 환불</span></button>' +
      '<button type="button" class="opt buyo9" data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'gold' })) + '\'><b><span class="pdot gold" aria-hidden="true"></span> 골드회원권</b><span>' + won(sc.gold_price) + '/장 · ' + sc.gold_years + '년 · 양도 없음</span></button>');
  };
  LZ.act.passSheet = function (el, v) {
    var x = TIER && TIER.list[+v]; if (!x) return;
    var o = function (t, su, attr, off) { return '<button type="button" class="opt' + (off ? ' off' : '') + '" ' + (off ? 'disabled ' : '') + attr + '><b>' + t + '</b>' + (su ? '<span>' + su + '</span>' : '') + '</button>'; }, h = '';
    var canMove = x.live && !x.inUse && (TIER.staffed.length > (x.mid ? 1 : 0) || x.mid), mv = esc(JSON.stringify({ id: x.id, from: x.mid }));
    if (x.kind === 'blue') h = x.mid ? o('넣은 클럽 보기', esc(x.club), 'data-go="club" data-p=\'' + esc(JSON.stringify({ id: x.mid })) + '\'') + '' : '' + o('클럽 만들기', '이 무료 만들기으로', 'data-go="make"');
    else {
      var gAdm = x.kind === 'gold' && x.admin, same = TIER.mine.filter(function (y) { return y.pid && y.pid === x.pid; }).length;
      h += gAdm ? o('연장', '관리자 지급 · 연장은 관리자가 정해요', '', 1) : o('연장', x.kind === 'gold' ? '끝나는 날부터 ' + TIER.sc.gold_years + '년 · 구매 규칙' : '끝나는 날부터 이어져요', 'data-go="pay" data-p=\'' + esc(JSON.stringify({ plan: 'renew', pack: x.id })) + '\'');
      if (x.mid) h += o('회원권 옮기기', x.kind === 'gold' ? '주인만 · 다른 클럽으로' : '다른 클럽으로 · 끝나는 날 그대로', 'data-act="packMove" data-v=\'' + mv + '\'', !canMove);
      else h += o('클럽에 넣기', '보관 중인 회원권을', 'data-act="packMove" data-v=\'' + mv + '\'', !canMove);
      if (x.inUse) h += '';
      if (x.kind === 'red' && x.pid && !gAdm) h += o('환불', (same > 1 ? '같이 산 ' + same + '장 함께 · ' : '') + TIER.sc.refund_days + '일 안 · 아무도 안 쓴 것만', 'data-go="refund" data-p=\'' + esc(JSON.stringify({ pid: x.pid })) + '\'');
      if (x.kind === 'gold') h += '';
    }
    LZ.sheet('<h2>' + (PKN[x.kind] || '회원권') + '</h2><p class="muted" style="margin:0 0 8px">' + (x.kind === 'blue' ? (x.mid ? esc(x.club) + '에 넣음' : '남음 · 아직 안 넣음') : (x.mid ? esc(x.club) : '보관 중인 회원권') + ' · ' + (x.seats || TIER.sc.seat_size) + '자리 (회원권 1장) · ' + (x.start ? LZ.fmtYmd(x.start) + ' ~ ' : '~') + LZ.fmtYmd(x.end)) + '</p>' + h);
  };
  /* 회원권 옮기기·넣기: 내가 캡틴·매니저인 다른 클럽 또는 보관함 */
  LZ.act.packMove = async function (el, v) {
    var o = JSON.parse(v), list = (S.me && S.me.moims || []).filter(function (m) { return (m.role === 'cap' || m.role === 'mgr') && m.id !== o.from && !m.staffClub; });
    if (!list.length && !o.from) { LZ.toast('넣을 수 있는 클럽이 없어요(내가 캡틴·매니저인 클럽). 클럽 만들기에서 이 회원권으로 새 클럽을 열 수 있어요', 5000); return; }
    LZ.sheet('<h2>' + LZ.ic('seat') + ' ' + (o.from ? '회원권 옮기기' : '클럽에 넣기') + '</h2><p class="muted">끝나는 날은 그대로예요. 지금 그 자리를 쓰지 않을 때만 옮겨져요.</p>' + list.map(function (m) { return '<button type="button" class="opt" data-act="packMoveTo" data-v=\'' + esc(JSON.stringify({ id: o.id, mid: m.id, name: m.name })) + '\'><b>' + esc(m.name) + '</b><span>' + esc(LZ.seatTxt(m)) + '</span></button>'; }).join('') +
      (o.from ? '<button type="button" class="opt" data-act="packMoveTo" data-v=\'' + esc(JSON.stringify({ id: o.id, mid: '', name: '보관함' })) + '\'><b>보관함으로 빼기</b><span>나중에 클럽을 만들거나 다른 클럽에 넣어요</span></button>' : ''));
  };
  LZ.act.packMoveTo = async function (el, v) { var o = JSON.parse(v); if (!(await LZ.confirm('"' + o.name + '"(으)로 옮길까요?', '끝나는 날은 그대로예요.', '옮기기'))) return; try { await LZ.api('packMove', { id: o.id, mid: o.mid }); LZ.closeSheet(); await LZ.refreshMe(); LZ.toast('옮겼어요'); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 5000); } };
  /* 적립 포인트(v7.3 #25): 쓸 수 있는 포인트·레벨 막대·곧 사라질 포인트 · 전체/받은 것/쓴 것/사라진 것 · 날짜별 사유 · 모으는 법(관리자 설정값) */
  var PTF = { f: 'all' };
  var PTCAT = [['all', '전체'], ['in', '받은 것'], ['out', '쓴 것'], ['gone', '사라진 것']];
  function ptRules(r, i) {
    if (!r) return '';
    var row = function (what, v, cond) { return '<div class="prw"><div class="t"><b>' + what + '</b><span class="su">' + cond + '</span></div><b class="pv">' + v + '</b></div>'; };
    var lv = r.names.map(function (n, k) { return '<div class="lvs' + (i && i.lv === k ? ' on' : '') + '"><span class="lvi">' + LZ.LVN[k][0] + '</span><b>' + esc(n) + '</b><span>' + Number(r.th[k]).toLocaleString('ko-KR') + '점~</span><em>×' + r.mul[k] + '</em></div>'; }).join('');
    return '<div class="card"><h3>' + LZ.ic('star') + ' 이렇게 모아요</h3>' +
      row('홀 기록 새로 적기', '+' + r.hole_new + 'P', '홀마다 · 코스·홀마다 처음 한 번') +
      row('홀 기록 다듬기', '+' + r.hole_fix + 'P', '값이 실제로 바뀔 때만 · 같은 홀은 하루 1번') +
      row('코스 등록', '+' + r.course_reg + 'P', '내가 등록한 코스의 18홀 거리가 모두 채워졌을 때(다른 코스의 9홀을 가져와 채운 코스는 빼고)') +
      row('코스 정보 고치기', '+' + r.course_fix + 'P', '같은 코스는 하루 1번 · ' + r.claw_days + '일 안에 되돌려지면 회수') +
      row('다른 분이 내 기록을 가져감', '+' + r.import + 'P × 레벨', '같은 분·같은 코스 1번 · 카카오 확인 받은 다른 회원님만') +
      row('회원권 구매', r.earn_pct + '%', '보낸 돈만큼 · 환불하면 회수 · 레벨 점수에는 안 들어가요') +
      '<p class="hint ptfoot">하루 최대 <b>' + r.day_cap + 'P</b>(결제 적립 빼고) · 1P = 1원 · 쓸 때는 <b>' + r.unit + 'P 단위</b> · 받은 날부터 ' + r.years + '년 · 사라지기 ' + r.remind.join('·') + '일 전에 알려 드려요</p>' +
      '<h3 class="lvh">레벨 <span class="muted small">레벨 점수 기준 · 써도 그대로</span></h3><div class="lvgrid">' + lv + '</div></div>';
  }
  LZ.screens.mePoints = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('적립 포인트', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('points', {}); if (!alive()) return; var i = d.info, f = PTF.f;
      var span = i.next ? Math.max(1, i.next.at - i.from) : 1, pc = i.next ? Math.max(0, Math.min(100, Math.round(((i.lvp || 0) - i.from) / span * 100))) : 100;
      var list = d.list.filter(function (x) { return f === 'all' || x.cat === f; }), day = '', rows = '';
      list.forEach(function (x) {
        if (x.day !== day) { day = x.day; rows += '<div class="ptday">' + esc(x.sum ? day + ' 모음' : LZ.fmtYmd(day)) + '</div>'; }   // v7.0.1 오래된 달은 한 줄로 모아요
        var sg = x.sign > 0 ? '+' : x.sign < 0 ? '−' : '', cls = x.sign > 0 ? 'pin' : x.cat === 'gone' ? 'pgone' : x.sign < 0 ? 'pout' : 'pzero';
        var lvs = x.lv ? '<span class="ptlv2">' + (x.lv > 0 ? '+' : '−') + Number(Math.abs(x.lv)).toLocaleString('ko-KR') + '점</span>' : '';   // v7.1.0 "+1P · +1점", 구매 적립은 "+277P"만
        rows += '<div class="li ptl"><div class="t"><b>' + esc(x.title) + '</b>' + (x.sub ? '<span class="su">' + esc(x.sub) + '</span>' : '') + '</div><b class="ptv ' + cls + '">' + sg + Number(x.amt).toLocaleString('ko-KR') + 'P' + (lvs ? '<span class="ptsep"> · </span>' + lvs : '') + '</b></div>';
      });
      root.innerHTML = LZ.hdr('적립 포인트', { back: true }) + '<div class="wrap">' +
        '<div class="ptcard"><div class="pth"><span>쓸 수 있는 포인트</span><em class="ptlv">' + LZ.LVN[i.lv][0] + ' ' + esc(i.lvName) + '</em></div><b>' + Number(i.bal).toLocaleString('ko-KR') + '<small>P</small></b>' +
          '<div class="ptbar" role="progressbar" aria-valuenow="' + pc + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pc + '%"></i></div>' +
          '<div class="ptf"><span>레벨 점수 ' + Number(i.lvp || 0).toLocaleString('ko-KR') + '점</span><span>' + (i.next ? esc(i.next.name) + '까지 ' + Number(i.next.need).toLocaleString('ko-KR') + '점' : '가장 높은 레벨이에요') + '</span></div></div>' +
        (i.soon ? '<div class="card ptsoon">' + LZ.ic('clock') + '<span><b>' + Number(i.soon.amt).toLocaleString('ko-KR') + 'P</b>가 ' + esc(LZ.fmtYmd(i.soon.date)) + '에 사라져요' + (i.soon.left <= 30 ? ' (남은 ' + i.soon.left + '일)' : '') + '</span></div>' : '') +
        (!d.kid && S.user.kind !== 'admin' ? '<div class="box">' + LZ.ic('shield') + ' 카카오 본인 확인을 받으면 다른 분의 기록을 가져갈 때 그분께 포인트가 쌓여요. <a href="#" data-go="meAcct">확인하러 가기</a></div>' : '') +
        '<div class="flt" role="tablist">' + PTCAT.map(function (c) { return '<button type="button" role="tab" class="' + (f === c[0] ? 'on' : '') + '" aria-selected="' + (f === c[0]) + '" data-act="ptFlt" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="card tight ptlist">' + (rows || '<p class="muted" style="margin:8px 0">' + (f === 'all' ? '아직 내역이 없어요. 홀 기록을 적으면 바로 쌓여요.' : '이 내역이 없어요.') + '</p>') + '</div>' +
        ptRules(d.rules, i) + '</div>';
    }
  };
  LZ.act.ptFlt = function (el, v) { PTF.f = v; LZ.redraw(); };
  /* 계정·안전 */
  LZ.screens.meAcct = {
    tab: 'me',
    show: async function (p, root, alive) {
      var u = S.user;
      root.innerHTML = LZ.hdr('계정·안전', { back: true }) + '<div class="wrap">' +
        '<div class="card tight groups">' +
        grow('user', '프로필 사진', u.img ? '사진 바꾸기·지우기' : '사진 넣기', 'data-act="avatarMenu"') +
        grow('edit', '닉네임 바꾸기', '지금 ' + esc(u.nick) + (u.nickNext ? ' · ' + LZ.fmtDate(u.nickNext, true) + '부터 바꿀 수 있어요' : ' · 7일에 한 번'), 'data-go="nickChange"') +
        grow('lock', '비밀번호 바꾸기', '숫자 ' + u.pinLen + '자리 · 바꾸면 다른 휴대폰은 로그아웃', 'data-go="pinChange"') +
        (u.kind === 'admin' ? '' : '<div id="bioRow"></div>') +
        (u.kind === 'admin' ? '' : grow('kakao', '카카오 본인 확인', u.kid ? '확인했어요 · 비밀번호를 잊으면 카카오로 찾아요' : '아직 안 했어요 · 눌러서 확인하기', u.kid ? 'data-act="kidInfo"' : 'data-go="kakaoAsk"')) +
        (u.kind === 'admin' || !u.kid ? '' : grow('unlock', '카카오 연결 풀기', u.kunNext ? LZ.fmtDate(u.kunNext) + '부터 할 수 있어요' : '다른 카카오로 잘못 연결했을 때 · ' + (u.kunDays || 30) + '일에 한 번', 'data-act="kunSelf"')) +   /* v7.1.0 §14 */
        '</div>' +
        '</div>';
      var br = $('#bioRow'); if (br && LZ.bio) LZ.bio.avail().then(function (ok) {
        if (!$('#bioRow')) return; var B = LZ.bio, sv = B.saved(), on = !!(sv && sv.uid === u.uid), lb = B.label();
        br.outerHTML = ok ? '<div class="li tgl bio9r"><span class="t"><b>' + lb + ' 로그인</b><span class="su">' + (on ? '이 휴대폰은 ' + lb + '로 들어와요' : '켜면 비밀번호 없이 ' + lb + '로 들어와요') + '</span></span>' + LZ.sw(on, on ? 'bioOff' : 'bioOn') + '</div>'
          : '<div class="li bio9r off"><span class="t"><b>Face ID · 지문 로그인</b><span class="su">이 휴대폰(브라우저)에서는 쓸 수 없어요 · 홈 화면에 추가한 앱이나 사파리 · 크롬에서 열어 주세요</span></span></div>';
        if (ok && !on) B.prep('reg');
      });
    }
  };
  LZ.act.easySet = function () { var on = store.get('lz.easy') !== '0'; store.set('lz.easy', on ? '0' : '1'); LZ.redraw(); };
  /* 도움 */
  LZ.screens.helpHub = {
    tab: 'me',
    show: function (p, root) {
      var m = S.me || {};
      var tile = function (ic, t, s, attrs) { return '<button type="button" class="ht9" ' + attrs + '><i>' + LZ.ic(ic) + '</i><b>' + t + '</b><small>' + s + '</small></button>'; };
      root.innerHTML = LZ.hdr('도움말', { back: true }) + '<div class="wrap help9">' +
        '<button type="button" class="start9" data-go="howto"><span class="k">처음이세요?</span><b>그림 3장으로 바로 시작</b><span class="s">코스 등록 · 수첩 받기 · 홀 적기</span><i>' + LZ.ic('chev') + '</i></button>' +
        '<div class="hdr9">배우기</div><div class="hg9">' +
          tile('ball', '파크골프 첫걸음', '규칙 · 점수 · 매너', 'data-go="firstSteps"') +
          tile('bulb', '길잡이', '짧게 한 장씩 · 스크린 잘 치기', 'data-go="gdList"') +
          tile('book', '사용 안내', '그림으로 보는 기준', 'data-go="guide"') +
          tile('help', '따라 하기 다시', '홈 · 플레이 말풍선', 'data-act="coachAgain"') + '</div>' +
        '<div class="hdr9">도움 받기</div><div class="hg9">' +
          (m.qnaOn ? tile('chat', '문의하기', '관리자에게 1:1' + (m.qna ? ' · 답변 ' + m.qna : ''), 'data-go="qnaList"') : '') +
          tile('note', '공지 · 소식', '공지와 클럽 소식', 'data-go="notices" data-p=\'{"manage":0}\'') +
          tile('home', '홈 화면에 추가', '앱처럼 열고 알림 받기', 'data-act="homeAdd"') + '</div></div>';
    }
  };
  /* 닉네임 바꾸기 3단계(#17): ① 새 이름 → 중복 검사 ② "홍길동 → 김영희" 확인 ③ "정말 바꿀까요?" */
  var NN = { nick: '' };
  LZ.act.nickChange = function () { LZ.go('nickChange', {}); };
  LZ.screens.nickChange = {
    tab: 'me',
    show: function (p, root) {
      var u = S.user, step = p.step || 1, steps = '<div class="steps"><span class="' + (step === 1 ? 'on' : '') + '">1 새 이름</span><span class="' + (step === 2 ? 'on' : '') + '">2 확인</span><span class="' + (step === 3 ? 'on' : '') + '">3 바꾸기</span></div>';
      if (step === 1) {
        root.innerHTML = LZ.hdr('닉네임 바꾸기', { back: true }) + '<div class="wrap">' + steps + '<div class="card"><p class="muted" style="margin:0 0 4px">지금 이름</p><b style="font-size:var(--t3)">' + esc(u.nick) + '</b>' +
          '<label class="lb" for="nn">새 이름</label><input type="text" id="nn" maxlength="8" value="' + esc(NN.nick && NN.nick !== u.nick ? NN.nick : '') + '" placeholder="한글·영문·숫자 2~8자" autocomplete="off">' +
          '<p class="hint" id="nnMsg">' + (u.nickNext ? '<span class="err">' + LZ.fmtDate(u.nickNext, true) + '부터 바꿀 수 있어요</span>' : '띄어쓰기 없이 2~8자. 확인을 누르면 쓸 수 있는 이름인지 봐요.') + '</p>' +
          '<button type="button" class="btn" data-act="nnCheck">확인</button></div></div>';
        var el = $('#nn'); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') LZ.act.nnCheck(); });
        return;
      }
      if (!NN.nick) { LZ.go('nickChange', {}, { replace: true }); return; }
      if (step === 2) {
        root.innerHTML = LZ.hdr('닉네임 바꾸기', { back: true }) + '<div class="wrap">' + steps + '<div class="card center"><div class="nnfrom">' + esc(u.nick) + ' <span>→</span> <b>' + esc(NN.nick) + '</b></div></div>' +
          '<div class="card"><h3>바꾸기 전에 확인해 주세요</h3><ul class="nnlist"><li>바꾸면 <b>' + (NN.days || 7) + '일 동안</b> 다시 못 바꿔요</li><li>예전 이름 <b>' + esc(u.nick) + '</b>은 ' + (NN.protect || 7) + '일 동안 다른 분이 못 써요</li><li>다음 로그인부터는 새 이름 <b>' + esc(NN.nick) + '</b>으로 들어와요</li><li>클럽 회원님께도 새 이름으로 보여요</li></ul></div>' +
          '<div class="row"><button type="button" class="btn g" data-act="nnBack">다시 쓰기</button><button type="button" class="btn" data-act="nnNext">다음</button></div></div>';
        return;
      }
      root.innerHTML = LZ.hdr('닉네임 바꾸기', { back: true }) + '<div class="wrap">' + steps + '<div class="card center"><h3 style="text-align:center">정말 바꿀까요?</h3><div class="nnfrom">' + esc(u.nick) + ' <span>→</span> <b>' + esc(NN.nick) + '</b></div><p class="muted">바꾼 뒤 ' + (NN.days || 7) + '일 동안은 되돌릴 수 없어요.</p>' +
        '<button type="button" class="btn red" data-act="nnDo">' + esc(NN.nick) + '(으)로 바꾸기</button><button type="button" class="btn g" data-act="nnCancel">그만두기</button></div></div>';
    }
  };
  LZ.act.nnCheck = async function () {
    var v = LZ.stripNick(($('#nn') || {}).value || ''), msg = $('#nnMsg');
    if (!v) { msg.innerHTML = '<span class="err">새 이름을 적어 주세요</span>'; return; }
    try {
      var r = await LZ.api('nickCheck', { nick: v }, { retry: 0 });
      if (r.res) { msg.innerHTML = '<span class="err">' + esc(r.res.code === 'dupnick' ? '이미 쓰는 이름이에요. 다른 이름으로 적어 주세요.' : r.res.msg) + '</span>'; if (r.res.code === 'dupnick') msg.innerHTML += '<br><span class="muted">' + esc(r.res.msg) + '</span>'; return; }
      NN = { nick: r.nick || v, days: r.days, protect: r.protect }; LZ.go('nickChange', { step: 2 }, { replace: true });
    } catch (e) { msg.innerHTML = '<span class="err">' + esc(LZ.errText(e)) + '</span>'; }
  };
  LZ.act.nnBack = function () { LZ.go('nickChange', { step: 1 }, { replace: true }); };
  LZ.act.nnNext = function () { LZ.go('nickChange', { step: 3 }, { replace: true }); };
  LZ.act.nnCancel = function () { NN = { nick: '' }; LZ.back(); };
  LZ.act.nnDo = async function () {
    LZ.busy(true, '바꾸는 중…');
    try { var r = await LZ.api('setNick', { nick: NN.nick }); S.user = r.user || S.user; await LZ.refreshMe().catch(function () {}); LZ.busy(false); LZ.toast('닉네임을 ' + NN.nick + '(으)로 바꿨어요'); NN = { nick: '' }; LZ.back(); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); LZ.go('nickChange', { step: 1 }, { replace: true }); }
  };
  LZ.act.unitTgl = async function (el) { var nu = S.unit === 'm' ? 'p' : 'm'; S.unit = nu; S.user.unit = nu; LZ.flip(el); try { await LZ.api('useBranch', { br: S.br, unit: nu }); } catch (e) { /* 다음에 */ } };
  LZ.act.avatarMenu = function () {
    LZ.sheet('<h2>프로필 사진</h2><p class="muted">정사각형으로 잘라 작게 저장돼요(256px). 클럽 회원님과 점수판에 보여요.</p><label class="btn" style="display:flex;align-items:center;justify-content:center;cursor:pointer"><input type="file" id="avFile" accept="image/*" hidden>사진 고르기</label><label class="btn o" style="display:flex;align-items:center;justify-content:center;cursor:pointer"><input type="file" id="avCam" accept="image/*" capture="user" hidden>지금 찍기</label>' + (S.user.img ? '<button type="button" class="btn g" data-act="avatarDel">사진 지우기</button>' : ''));
    ['#avFile', '#avCam'].forEach(function (id) { var f = $(id); if (f) f.addEventListener('change', function () { if (f.files[0]) avatarUpload(f.files[0]); }); });
  };
  async function avatarUpload(file) {
    LZ.busy(true, '사진을 줄이는 중…');
    try { var data = await LZ.shrinkSquare(file, 256, 0.8); var r = await LZ.api('avatarPut', { data: data }); S.user = r.user; LZ.busy(false); LZ.closeSheet(); LZ.toast('프로필 사진을 바꿨어요'); LZ.redraw(); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e) || '사진을 올리지 못했어요', 4500); }
  }
  LZ.act.avatarDel = async function () { try { var r = await LZ.api('avatarDel', {}); S.user = r.user; LZ.closeSheet(); LZ.toast('지웠어요'); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } };
  LZ.shrinkSquare = function (file, size, q) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { var w = img.width, h = img.height, m = Math.min(w, h), sx = (w - m) / 2, sy = (h - m) / 2, cv = document.createElement('canvas'); cv.width = size; cv.height = size; cv.getContext('2d').drawImage(img, sx, sy, m, m, 0, 0, size, size); URL.revokeObjectURL(url); var out = cv.toDataURL('image/webp', q); if (out.indexOf('data:image/webp') !== 0) out = cv.toDataURL('image/jpeg', q); resolve(out); };
      img.onerror = function () { reject(new Error('사진을 읽지 못했어요')); }; img.src = url;
    });
  };
  /* v7.1.0 §14 카카오 연결 풀기(본인): 안내 → 비밀번호 4자리 → 풀림 → 로그아웃하고 본인 휴대폰에서 다시 연결 */
  LZ.act.kunSelf = async function () {
    var u = S.user;
    if (u.kunNext) { LZ.dialog({ title: '아직 풀 수 없어요', body: '카카오 연결 풀기는 ' + (u.kunDays || 30) + '일에 한 번만 할 수 있어요. ' + LZ.fmtDate(u.kunNext) + '부터 다시 할 수 있어요. 급하면 관리자에게 문의해 주세요.' }); return; }
    var pin = await LZ.dialog({ title: '카카오 연결을 풀까요?', html: '<p>다른 사람의 카카오로 잘못 연결했을 때 풀어요.</p><ul class="kunl"><li>풀면 <b>본인 카카오로 다시 연결할 때까지</b> 기록·결제를 쓸 수 없어요.</li><li>비밀번호를 잊으면 <b>관리자 도움</b>으로만 찾을 수 있어요.</li><li>' + (u.kunDays || 30) + '일에 한 번만 풀 수 있어요.</li></ul>' +
      '<label class="lb" for="kunPin">확인을 위해 비밀번호 ' + (u.pinLen || 4) + '자리</label><input type="password" inputmode="numeric" maxlength="' + (u.pinLen || 4) + '" id="kunPin" class="in" autocomplete="off" placeholder="' + (u.pinLen || 4) + '자리">', cancel: null, focus: '#kunPin',
      buttons: [{ label: '연결 풀기', kind: 'r', value: 'ok' }, { label: '그만두기', kind: 'g', value: null }] }).then(function (x) { var e = $('#kunPin'); return x === 'ok' ? (e ? e.value : '') : null; });
    if (pin === null) return;
    LZ.busy(true, '푸는 중…');
    try { var r = await LZ.api('kakaoSelfUnlink', { pin: pin }); LZ.busy(false); S.user = r.user; }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); return; }
    var out = await LZ.dialog({ title: '카카오 연결을 풀었어요', html: '<p>로그아웃하고 <b>본인 휴대폰</b>에서 다시 로그인해 카카오로 연결해 주세요.</p><p class="muted">연결 전에는 기록·결제를 쓸 수 없어요.</p>', cancel: false,
      buttons: [{ label: '로그아웃하기', kind: 'y', value: true }, { label: '지금 이 휴대폰에서 연결하기', kind: 'g', value: false }] });
    if (out) { try { await LZ.api('logout', {}, { retry: 0 }); } catch (e) { /* 무시 */ } LZ.clearSession(); LZ.go('login', {}, { reset: true }); return; }
    LZ.go('kakaoAsk', {}, { reset: true });
  };
  LZ.act.kidInfo = function () { LZ.dialog({ title: '카카오 본인 확인을 마쳤어요', body: '카카오 계정 하나에 회원 한 분이에요. 비밀번호를 잊으면 로그인 화면의 "비밀번호를 잊었어요"에서 카카오로 확인하고 새로 정해요.' }); };
  LZ.act.verRefresh = async function () { if (!(await LZ.confirm('최신 버전으로 새로 고칠까요?', '저장해 둔 앱 껍데기를 지우고 다시 받아요. 로그인은 그대로예요.', '새로 고침'))) return; LZ.pwa.hardRefresh(); };
  LZ.act.homeAdd = function () { if (LZ.pwa && LZ.pwa.guide) LZ.pwa.guide(); else LZ.toast('브라우저 메뉴에서 "홈 화면에 추가"를 눌러 주세요', 5000); };

  /* 비밀번호 바꾸기 */
  LZ.screens.pinChange = {
    tab: 'me',
    show: function (p, root) {
      var len = S.user.pinLen || 4;
      root.innerHTML = LZ.hdr('비밀번호 바꾸기', { back: true }) + '<div class="wrap"><div class="card"><p class="muted" style="margin-top:0">숫자 ' + len + '자리. 같은 숫자 반복이나 1234 같은 연속 번호는 쓸 수 없어요. 바꾸면 다른 휴대폰은 로그아웃돼요.</p><label class="lb">새 비밀번호</label><input type="password" id="np1" inputmode="numeric" maxlength="' + len + '" autocomplete="new-password"><label class="lb">한 번 더</label><input type="password" id="np2" inputmode="numeric" maxlength="' + len + '" autocomplete="new-password"><button type="button" class="btn" data-act="pinChangeOk">바꾸기</button></div></div>';
      setTimeout(function () { var e = $('#np1'); if (e) e.focus(); }, 100);
    }
  };
  LZ.act.pinChangeOk = async function () { var a = $('#np1').value, b = $('#np2').value; if (a !== b) { LZ.toast('두 번 넣은 번호가 달라요'); return; } try { var r = await LZ.api('pin', { pin: a }); S.user = r.user; LZ.toast('비밀번호를 바꿨어요', 3000); LZ.back(); } catch (e) { LZ.toast(LZ.errText(e), 5000); } };

  /* 결제(v7.1.0): 자리 추가 사기 · 골드회원권 사기 · 회원권 연장 — 넣을 곳(클럽·보관·새 클럽·캡틴 인수·나가며 양도), 장수, 적립 포인트(10P 단위)와 송금을 섞어 내기, 송금은 관리자 확인 뒤 회원권이 생김 */
  var PAY = { d: null, p: null };
  var PKEYS = ['mid', 'pack', 'name', 'area', 'meet', 'color', 'pub', 'n', 'all', 'newClub', 'take', 'give', 'leave'];
  LZ.screens.pay = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('결제', { back: true }) + LZ.skeleton(4);
      p = p || {}; var plan = p.plan || 'red';
      if (plan === 'seat') plan = 'red';                                                   // 예전 링크(자리 추가) → 자리 추가
      if (plan === 'clubadd') { plan = 'red'; p.newClub = 1; }                             // 예전 링크(클럽 추가) → 새 클럽 자리 추가
      var body = { plan: plan }; PKEYS.forEach(function (k) { if (p[k] !== undefined && p[k] !== '') body[k] = p[k]; });
      var buy = plan === 'red' || plan === 'gold';
      if (buy && !body.take) body.n = Number(p.n) || 1;
      var d = await LZ.api('payInfo', body); if (!alive()) return; PAY.d = d; PAY.p = body;
      var sc = d.seat, q = d.quote, pend = d.pending, gold = plan === 'gold' || (q && q.kind === 'gold'), nm = gold ? '골드회원권' : '자리 추가';
      var title = plan === 'renew' ? '회원권 연장' : body.take ? '캡틴 인수' : body.give ? '양도하고 탈퇴하기' : body.newClub ? '클럽 만들기' : nm, html = '';
      if (pend) html = '<div class="card pendc"><h3>' + LZ.ic('bell') + ' 결제 ' + esc(pend.stName) + '</h3><p style="margin:0"><b>' + esc(pend.planName) + '</b> · 보낼 금액 ' + won(pend.cash) + (pend.pts ? ' · 포인트 ' + pt(pend.pts) : '') + '</p><p class="muted">' + (pend.method === 'bank' ? '계좌이체' : '카카오페이') + ' · 보낸 분 <b>' + esc(pend.depLabel || pend.depositor) + '</b><br>관리자가 확인하면 알림이 와요. 보통 하루 안에 확인해요.</p><button type="button" class="btn g sm" data-act="payCancel">요청 취소</button></div>';
      else {
        /* 넣을 곳 */
        if (buy && body.newClub) html += '<div class="card"><span class="su">새 클럽</span><div><b class="big1">' + esc(p.name || '') + '</b>' + (p.area ? ' <span class="su">' + esc(p.area) + '</span>' : '') + '</div><div class="su" style="margin-top:6px">관리자가 입금을 확인하면 클럽이 열려요 · 회원 ' + sc.seat_size + '자리'  + '</div></div>';
        else if (buy && body.take) html += '<div class="card"><span class="su">캡틴 인수</span><div><b class="big1">' + esc(q ? q.label : '') + '</b></div><div class="su" style="margin-top:6px">무료 만들기 자리를 자리 추가 1장이 대신하고, 확인되면 바로 캡틴이 돼요. 넘기는 캡틴은 무료 만들기을 돌려받아요.</div></div>';
        else if (buy && body.give) html += '<div class="card"><span class="su">나가며 캡틴에게 양도</span><div><b class="big1">' + esc(q ? q.label : '') + '</b></div><div class="su" style="margin-top:6px">자리 추가은 캡틴 것이 되어 클럽에 남아요.' + (body.leave ? ' 관리자가 확인하면 <b>골드회원권을 가지고 클럽에서 나가져요</b>.' : '') + '</div></div>';
        else if (buy) {
          var dest = d.clubs.filter(function (c) { return !c.locked || c.none; });
          var dc = dest.filter(function (c) { return c.id === body.mid; })[0];
          html += '<div class="card"><span class="su">자리를 늘릴 클럽</span><div><b class="big1">' + esc(dc ? dc.name : '고르지 않음') + '</b></div><input type="hidden" id="payClub" value="' + esc(body.mid || '') + '">' + (body.mid && q ? '<div class="su" style="margin-top:6px">회원 ' + q.n + '명 · 지금 ' + q.before + '자리 · 한 클럽 ' + sc.seat_max + '자리까지</div>' : '') + '</div>';
        } else if (plan === 'renew' && q) {
          html += '<div class="card"><span class="su">연장할 회원권</span><div><b class="big1">' + esc(q.label) + '</b></div><div class="su" style="margin-top:6px">지금 ' + LZ.fmtYmd(q.before) + '까지 → <b class="acc1">' + LZ.fmtYmd(q.end) + '까지</b> (끝나는 날부터)</div>' +
            (q.mates > 0 || body.all ? '<label class="ckl allr"><input type="checkbox" id="renewAll"' + (body.all ? ' checked' : '') + '><span>같은 날(' + LZ.fmtYmd(q.before) + ') 끝나는 회원권 ' + (body.all ? q.packs : q.mates + 1) + '장을 <b>한꺼번에</b> 연장해요</span></label>' : '') + '</div>';
        }
        if (d.quoteErr || !q) html += '<div class="box warn">' + esc(d.quoteErr || '살 것을 골라 주세요.') + '</div>' + (body.newClub ? '<button type="button" class="btn o" data-go="make">클럽 정보 다시 쓰기</button>' : '');
        else {
          /* ① 장수 → ② 적립 포인트 쓰기(체크) → 낼 돈 계산 → 1단계 먼저 보내기 → 2단계 보냈으면 신청 */
          PAY.qty = buy && !body.take; PAY.n = PAY.qty ? Math.max(1, Math.min(q.maxN || 1, Number(body.n) || 1)) : 1; PAY.maxN = PAY.qty ? Math.max(1, q.maxN || 1) : 1; PAY.unitPrice = q.unitPrice || q.amount; PAY.first = q.firstPrice || PAY.unitPrice; PAY.ptOn = false;
          if (PAY.qty) html += '<div class="card qtyc"><h3>' + LZ.ic('seat') + ' ' + (body.newClub ? '자리' : '추가할 자리') + '</h3>' +
            '<div class="qty"><button type="button" class="qb" data-act="qtyStep" data-v="-1" id="qMinus" aria-label="줄이기">−' + sc.seat_size + '</button><div class="qv" aria-live="polite"><b id="qSeats">' + sc.seat_size + '자리</b><span id="qSeat2" class="su"></span></div><button type="button" class="qb" data-act="qtyStep" data-v="1" id="qPlus" aria-label="늘리기">+' + sc.seat_size + '</button><button type="button" class="qb qmax" data-act="qtyStep" data-v="max" id="qMax" aria-label="최대로">최대</button></div>' +
            '<div class="qprice"><span id="qLine">' + sc.seat_size + '자리</span> = <b id="qAmt">' + won(PAY.first) + '</b></div>' +
            (body.mid ? '<div class="su qafter">지금 ' + q.before + '자리 → <b class="acc1" id="qAfter">' + q.after + '자리</b></div>' : '') +
            '<div class="su">' + sc.seat_size + '자리에 ' + won(PAY.unitPrice) + '</div>' +
            '<p class="hint qwhy" id="qWhy" aria-live="polite"></p></div>';
          else html += '<div class="card payg"><div class="pr"><span>' + esc(title) + ' · ' + esc(q.per || '') + '</span><b>' + won(q.amount) + '</b></div><div class="su">기간 ' + dd(q.start) + ' ~ ' + dd(q.end) + '</div></div>';
          var unit = d.points.unit, usable = d.points.usable || 0;
          if (usable >= unit) html += '<div class="card ptc" id="ptCard"><label class="ckl ptck"><input type="checkbox" id="usePt"><span><b>적립 포인트 쓰기</b><span class="su">가진 포인트 <b>' + pt(d.points.bal) + '</b>' + (usable < d.points.bal ? ' (지금 쓸 수 있는 ' + pt(usable) + ')' : '') + ' · ' + unit + 'P 단위로 빼 드려요</span></span></label>' + (d.points.soon ? '<p class="su" style="margin:6px 0 0">' + dd(d.points.soon.date) + '에 ' + pt(d.points.soon.amt) + ' 사라져요</p>' : '') + '</div>';
          else if (d.points.bal > 0) html += '<div class="box ptnone" id="ptNoneBox">' + LZ.ic('star') + '<span>가진 포인트 ' + pt(d.points.bal) + ' · 적립 포인트는 ' + unit + 'P부터 쓸 수 있어요</span></div>';
          html += '<div class="card payg calc"><h3>' + LZ.ic('coin') + ' 낼 돈 계산</h3>' +
            '<div class="pr"><span>' + (PAY.qty ? '금액' : esc(title)) + '</span><b id="cAmt">' + won(q.amount) + '</b></div>' +
            '<div class="pr" id="cPtRow" hidden><span>− 적립 포인트</span><b class="ptuse" id="cPt">0P</b></div>' +
            '<div class="pr tot"><span>= 보낼 돈</span><b class="big2" id="cashV">' + won(q.amount) + '</b></div>' +
            '<p class="earnl" id="earnV"></p></div>' +
            '<div class="su paynote">· 산 자리는 그 클럽에만 써요<br>· 기간 없이 계속 써요<br>· 환불되지 않아요</div>';
          var hasK = !!d.qr.red, hasB = !!d.bank.no;
          html += '<div id="cashBox">' +
              '<div class="card pstep"><h3><span class="stn">1단계</span>먼저 돈을 보내 주세요</h3>' +
                '<div class="sendamt"><div><span class="su">보낼 돈</span><b class="big2" id="cashV2">' + won(q.amount) + '</b></div><button type="button" class="sm2 g" data-act="copy" id="amtCopy" data-v="' + q.amount + '">금액 복사</button></div>' +
                (hasK ? '<a class="btn kakao kbtn" id="qrBtn" href="' + esc(d.qr.red) + '" target="_blank" rel="noopener">' + LZ.ic('kakao') + '카카오페이로 보내기</a>' : '') +
                (hasB ? '<p class="muted" style="margin:10px 0 6px">' + (hasK ? '또는 ' : '') + '계좌로 보내요</p><div class="box acct"><div class="t"><b>' + esc(d.bank.name) + '</b><b class="nw acno">' + esc(d.bank.no) + '</b><span class="su">받는 분 ' + esc(d.bank.holder) + '</span></div><button type="button" class="sm2 g" data-act="copy" data-v="' + esc(d.bank.no) + '">계좌 복사</button></div>' : '') +
                (!hasK && !hasB ? '<div class="box warn">보낼 곳이 아직 없어요. 관리자에게 문의해 주세요.</div>' : '') +
                '<p class="sendwarn">' + LZ.ic('bell') + '<span>돈을 <b>먼저 보내야</b> 해요. 보내지 않고 신청하면 반려돼요.</span></p></div>' +
              '<div class="card pstep"><h3><span class="stn">2단계</span>보냈으면 신청해 주세요</h3>' +
                (hasK && hasB ? '<label class="lb">어떻게 보내셨어요?</label>' + LZ.seg([['kakao', '카카오페이'], ['bank', '계좌']], 'kakao', 'payMethod') : '') + '<input type="hidden" id="pm" value="' + (hasK ? 'kakao' : 'bank') + '">' +
                '<label class="lb" for="dep">보낸 분 이름<span class="su lbsub">통장·카카오페이에 찍히는 이름</span></label><input type="text" id="dep" maxlength="10" placeholder="예: 김영희" autocomplete="off">' +
                '<label class="ckl sentl"><input type="checkbox" id="sentCk"><span>위 금액 <b id="cashV3">' + won(q.amount) + '</b>을 보냈어요</span></label></div>' +
            '</div>' +
            '<button type="button" class="btn paygo" data-act="payReq" id="payGo">' + payBtnTxt(q.amount) + '</button><p class="hint paywhy" id="payWhy" aria-live="polite"></p>';
        }
      }
      root.innerHTML = LZ.hdr(title, { back: true }) + '<div class="wrap">' + html + '</div>';
      var sel = $('#payClub'); if (sel) sel.addEventListener('change', function () { var np = { plan: plan, n: 1 }; if (sel.value) np.mid = sel.value; LZ.go('pay', np, { replace: true }); });
      var ra = $('#renewAll'); if (ra) ra.addEventListener('change', function () { var np = {}; for (var k in p) np[k] = p[k]; if (ra.checked) np.all = 1; else delete np.all; LZ.go('pay', np, { replace: true }); });
      var dep = $('#dep'), sck = $('#sentCk'), upk = $('#usePt'); if (dep) dep.addEventListener('input', payCalc); if (sck) sck.addEventListener('change', payCalc); if (upk) upk.addEventListener('change', function () { PAY.ptOn = upk.checked; payCalc(); });
      if (PAY.d && PAY.d.quote && $('#payGo')) payCalc();
    }
  };
  function u0() { return S.user || {}; }
  function payBtnTxt(cash) { return cash > 0 ? '보냈어요 · 신청하기' : '포인트로 바로 내기'; }
  /** 지금 고른 장수의 금액(새 클럽 레드는 첫 장 club_price + 둘째부터 seat_price, 나머지는 장수 × 금액, 연장은 견적 그대로) */
  function payAmt() { var d = PAY.d, q = d && d.quote; if (!q) return 0; return PAY.qty ? PAY.first + (PAY.n - 1) * PAY.unitPrice : q.amount; }
  /** 쓸 포인트: 체크하면 낼 돈 안에서 단위(10P)로 쓸 수 있는 만큼 모두 */
  function payPts() { var d = PAY.d; if (!d || !d.quote || !PAY.ptOn) return 0; var unit = d.points.unit, amt = payAmt(); return Math.max(0, Math.min(Math.floor((d.points.usable || 0) / unit) * unit, Math.floor(amt / unit) * unit)); }
  function payEarn(cash) { return Math.floor(cash * PAY.d.seat.earn_pct / 100); }
  function payCalc() {
    var d = PAY.d, sc = d.seat, q = d.quote, amt = payAmt(), use = payPts(), cash = amt - use, set = function (id, t) { var e = $('#' + id); if (e) e.textContent = t; };
    if (PAY.qty) {
      var seats = PAY.n * sc.seat_size;
      set('qSeats', seats + '자리'); set('qSeat2', ''); set('qLine', seats + '자리'); set('qAmt', won(amt)); set('qAfter', (q.before + seats) + '자리');
      var mi = $('#qMinus'), pl = $('#qPlus'), mx = $('#qMax'); if (mi) mi.disabled = PAY.n <= 1; if (pl) pl.disabled = PAY.n >= PAY.maxN; if (mx) mx.disabled = PAY.n >= PAY.maxN;
      set('qWhy', PAY.n >= PAY.maxN ? '최대예요. ' + (PAY.p.mid ? '한 클럽은 ' + sc.seat_max + '자리까지라 지금 ' + q.before + '자리에서 ' + PAY.maxN + '장(' + (PAY.maxN * sc.seat_size) + '자리)까지 넣을 수 있어요.' + (PAY.maxN <= 1 ? ' 더 필요하면 관리자에게 문의해 주세요.' : '') : '한 번에 ' + PAY.maxN + '장까지 살 수 있어요.') : '');
    }
    set('cAmt', won(amt)); set('cPt', pt(use)); set('cashV', won(cash)); set('cashV2', won(cash)); set('cashV3', won(cash));
    var cr = $('#cPtRow'); if (cr) cr.hidden = use <= 0;
    set('earnV', cash > 0 ? '보낸 돈의 ' + sc.earn_pct + '%인 ' + pt(payEarn(cash)) + '가 적립돼요 (관리자 확인 후)' : '포인트로 다 내요. 보내는 돈이 없어서 적립은 없어요.');
    var ac = $('#amtCopy'); if (ac) ac.dataset.v = String(cash);
    var cb = $('#cashBox'); if (cb) cb.hidden = cash <= 0;
    var go = $('#payGo'), pw = $('#payWhy'), dep = $('#dep'), sck = $('#sentCk'), miss = [];
    if (cash > 0) { if (!dep || !dep.value.trim()) miss.push('보낸 분 이름 적기'); if (!sck || !sck.checked) miss.push('"위 금액을 보냈어요"에 표시'); }
    if (go) { go.textContent = payBtnTxt(cash); go.disabled = miss.length > 0; }
    if (pw) { pw.textContent = miss.length ? '신청하려면: ' + miss.join(' · ') : ''; pw.hidden = !miss.length; }
  }
  LZ.act.qtyStep = function (el, v) { if (!PAY.d || !PAY.d.quote) return; PAY.n = v === 'max' ? PAY.maxN : Math.max(1, Math.min(PAY.maxN, PAY.n + (+v || 0))); payCalc(); };
  LZ.act.payMethod = function (el, v) { $('#pm').value = v; $$('[data-act="payMethod"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  LZ.act.payReq = async function () {
    var body = {}, b0 = PAY.p; for (var k in b0) body[k] = b0[k]; body.pts = payPts(); if (PAY.qty) body.n = PAY.n;
    var q = PAY.d.quote, amt = payAmt(), cash = amt - body.pts, what = PAY.qty ? (q.kind === 'gold' ? '골드회원권 ' + PAY.n + '장' : (PAY.p && PAY.p.newClub ? '클럽 만들기' : '자리 추가') + ' ' + (PAY.n * (PAY.d.seat.seat_size || 10)) + '자리') : q.label;
    if (cash > 0) {
      body.method = $('#pm').value; body.depositor = ($('#dep').value || '').trim(); body.sent = $('#sentCk').checked ? 1 : 0;
      if (!body.sent) { LZ.toast('먼저 ' + won(cash) + '을 보내고 "위 금액을 보냈어요"에 표시해 주세요', 4500); return; }
      if (!body.depositor) { LZ.toast('보낸 분 이름을 적어 주세요', 3500); $('#dep').focus(); return; }
    } else if (!(await LZ.confirm('포인트 ' + pt(body.pts) + '로 낼까요?', what + ' · 돈을 보내지 않아도 바로 생겨요', '포인트로 내기'))) return;
    var go = $('#payGo'); if (go) go.disabled = true;
    try { var r = await LZ.api('payReq', body); await LZ.refreshMe(); if (r.done) { LZ.toast(r.pay.planName + ' · 바로 생겼어요', 4000); LZ.go(r.pay.mid && !body.leave ? 'club' : 'meTier', r.pay.mid && !body.leave ? { id: r.pay.mid } : {}, { replace: true }); } else { LZ.toast('신청했어요. 관리자가 입금을 확인하면 알림이 와요', 4500); LZ.go('meTier', {}, { replace: true }); } }
    catch (e) { if (go) go.disabled = false; LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.payCancel = async function () { if (!(await LZ.confirm('결제 요청을 취소할까요?', '이미 돈을 보냈다면 취소하지 말고 기다려 주세요. 쓴 포인트는 되돌려 드려요.', '요청 취소', 'r'))) return; try { await LZ.api('payCancel', {}); await LZ.refreshMe(); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e)); } };
  /* 환불(v7.1.0): 확인된 지 14일 안 + 그 회원권의 자리를 아무도 안 쓰면 전액. 포인트만 썼으면 바로. 레드·골드로 연 클럽은 혼자일 때만, 환불하면 닫힘 */
  LZ.screens.refund = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('환불', { back: true }) + LZ.skeleton(3);
      var d = await LZ.api('refundInfo', {}); if (!alive()) return; var st = d.state || {}, list = d.list || [], sel = list.filter(function (x) { return x.id === p.pid && x.can; })[0];
      root.innerHTML = LZ.hdr('환불', { back: true }) + '<div class="wrap">' +
        (st.req ? '<div class="card pendc"><h3>' + LZ.ic('back') + ' 환불 ' + esc(st.req.stName) + '</h3><p style="margin:0">' + esc(st.req.planName) + ' · ' + won(st.req.amount) + '<br>' + esc(st.req.bank) + ' ' + esc(st.req.acct) + '</p><p class="muted">' + esc(st.req.why) + '<br>관리자가 보내면 "환불됨"으로 바뀌고 알림이 와요.</p><button type="button" class="btn g sm" data-act="refundCancel">신청 취소</button></div>' :
          st.recent ? '<div class="card"><h3>환불 ' + esc(st.recent.stName) + '</h3><p style="margin:0">' + esc(st.recent.planName) + ' · ' + won(st.recent.amount) + (st.recent.note ? '<br>' + esc(st.recent.note) : '') + '</p></div>' : '') +
        '<div class="card"><p class="muted" style="margin:0">확인된 지 <b>' + d.days + '일 안</b>이고 그 결제로 산 회원권의 자리를 <b>아무도 안 쓰고 있으면</b> 전액 환불돼요(일할 환불은 없어요). 쓴 포인트는 되돌리고, 그 결제로 받은 적립은 회수해요. 환불하면 그 회원권은 바로 없어지고, 레드·골드로 새로 연 클럽은 캡틴 혼자일 때만 환불되며 클럽도 닫혀요.</p></div>' +
        (st.req ? '' : list.length ? '<div class="card tight"><h3 class="ih">최근 결제</h3>' + list.map(function (x) { return '<div class="li"><div class="t"><b>' + esc(x.planName) + '</b><span class="su">' + won(x.cash) + (x.pts ? ' + 포인트 ' + pt(x.pts) : '') + ' · 확인 ' + LZ.fmtDate(x.decided) + (x.can ? ' · ' + LZ.fmtYmd(x.until) + '까지 환불 가능' : '') + '</span>' + (x.can ? '<div class="pkb"><button type="button" class="sm2 ' + (sel && sel.id === x.id ? '' : 'g') + '" data-act="refundPick" data-v="' + esc(x.id) + '">' + (sel && sel.id === x.id ? '고름' : '환불 신청') + '</button></div>' : '<span class="su warnt">' + esc(x.why) + '</span>') + '</div></div>'; }).join('') + '</div>' : '<div class="card"><p style="margin:0">환불할 수 있는 결제가 없어요.</p></div>') +
        (sel && !st.req ? '<div class="card"><h3>' + esc(sel.planName) + '</h3><div class="box"><b>환불 ' + won(sel.cash) + '</b>' + (sel.pts ? '<div class="muted">포인트 ' + pt(sel.pts) + '는 되돌려요</div>' : '') + '</div>' +
          (sel.cash > 0 ? '<label class="lb">은행</label><input type="text" id="rb" maxlength="20" placeholder="예: 카카오뱅크"><label class="lb">계좌번호</label><input type="tel" id="ra" maxlength="30"><label class="lb">예금주</label><input type="text" id="rh" maxlength="20"><label class="lb">사유(선택)</label><input type="text" id="rr" maxlength="100">' : '<p class="muted">포인트로만 냈으니 바로 환불돼요.</p>') +
          '<label class="tgl"><span>환불하면 그 회원권이 바로 없어지는 것을 확인했어요</span><input type="checkbox" id="rag"></label><button type="button" class="btn" data-act="refundReq" data-v="' + esc(sel.id) + '">' + (sel.cash > 0 ? '환불 신청' : '바로 환불') + '</button></div>' : '') + '</div>';
    }
  };
  LZ.act.refundPick = function (el, id) { LZ.go('refund', { pid: id }, { replace: true }); };
  LZ.act.refundReq = async function (el, pid) { var v = function (id) { var e = $('#' + id); return e ? e.value : ''; }; try { var r = await LZ.api('refundReq', { pid: pid, bank: v('rb'), acct: v('ra'), holder: v('rh'), reason: v('rr'), agree: $('#rag').checked ? 1 : 0 }); LZ.toast(r.done ? '환불됐어요' + (r.back ? ' · 포인트 ' + pt(r.back) + ' 되돌림' : '') : '환불을 신청했어요. 관리자가 보내면 알림이 와요', 4500); await LZ.refreshMe(); LZ.go('refund', {}, { replace: true }); } catch (e) { LZ.toast(LZ.errText(e), 5000); } };
  LZ.act.refundCancel = async function () { if (!(await LZ.confirm('환불 신청을 취소할까요?', '', '취소하기', 'r'))) return; try { await LZ.api('refundCancel', {}); await LZ.refreshMe(); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e)); } };


  /* 알림 설정 */
  var NK = { seat: '회원권 기간', gold: '골드회원권 연장', point: '적립 포인트', acct: '계정 안내', pay: '결제 신청', refund: '환불 신청', qna: '문의', pw: '비밀번호 찾기 신청', mreq: '클럽 가입 신청', club: '클럽 소식', course: '코스 정보 변경', round: '라운드', join: '새 회원', fb: '회원 의견', payok: '결제 승인', digest: '주간 점검·월간 요약' };
  LZ.screens.notiCfg = {
    tab: 'me',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('알림 종류', { back: true }) + LZ.skeleton(4);
      var d = await LZ.api('notiCfg', {}); if (!alive()) return; NC = d; NC_AT = Date.now(); var c = d.cfg, isCap = S.user.kind === 'admin' || (S.me.moims || []).some(function (x) { return x.role === 'cap' || x.role === 'mgr'; });
      var perm = ('Notification' in window) ? Notification.permission : 'none', canPush = 'serviceWorker' in navigator && 'PushManager' in window && !!d.vapid;
      root.innerHTML = LZ.hdr('알림 종류', { back: true }) + '<div class="wrap">' +
        '<div class="card"><h3>' + LZ.ic('bell') + ' 앱 푸시</h3><p class="muted" style="margin:0 0 6px">' + (canPush ? (perm === 'denied' ? '휴대폰 설정에서 이 앱의 알림이 꺼져 있어요. 설정 → 알림에서 켜 주세요.' : LZ.pwa && LZ.pwa.isIOS && !LZ.pwa.standalone() ? '아이폰은 "홈 화면에 추가"한 뒤에 알림을 받을 수 있어요.' : '앱을 닫아도 알림이 와요. 휴대폰 ' + d.pushN + '대에 켜져 있어요.') : '이 브라우저는 푸시를 지원하지 않거나 서버 준비가 안 됐어요.') + '</p><div class="tgl"><span>이 휴대폰에서 푸시 받기</span>' + LZ.sw(c.push && d.pushN, 'pushTgl', '', !canPush || perm === 'denied') + '</div></div>' +
        (isCap ? '<div class="card"><h3>' + LZ.ic('kakao') + ' 카카오톡으로 받기</h3><p class="muted" style="margin:0 0 6px">' + (d.kakaoKey ? '카카오 "나에게 보내기"로 같은 알림을 카카오톡으로도 받아요. 앱을 안 열어도 돼요.' : '관리자가 카카오 앱 키를 넣으면 쓸 수 있어요.') + '</p>' + (d.kakaoLinked ? '<div class="tgl"><span>카카오톡으로도 받기<span class="muted">' + LZ.fmtDate(d.kakaoAt) + ' 연결됨</span></span>' + LZ.sw(c.kakao, 'kakaoTgl') + '</div><button type="button" class="btn g sm" data-act="kakaoUnlink">연결 끊기</button>' : (d.kakaoKey ? '<button type="button" class="btn kakao" data-act="kakaoLinkGo">카카오 연결하기</button>' : '')) + '</div>' : '') +
        '<div class="card"><h3>받을 알림</h3>' + d.kinds.map(function (k) { return '<div class="tgl"><span>' + esc(NK[k] || k) + '</span>' + LZ.sw(c.kinds[k] !== 0, 'kindTgl', k) + '</div>'; }).join('') + '</div>' +
        '<div class="card"><div class="tgl"><span>조용한 시간<span class="muted">밤 10시~아침 7시 알림은 아침 7시에 모아서 보내요</span></span>' + LZ.sw(c.quiet, 'quietTgl') + '</div></div>' +
        '</div>';
    }
  };
  var NC = null;
  async function setCfg(set) { try { var r = await LZ.api('notiCfg', { set: set }); NC = r; NC_AT = Date.now(); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e), 4000); } }
  LZ.act.kindTgl = function (el, k) { var o = {}; o[k] = NC.cfg.kinds[k] === 0 ? 1 : 0; setCfg({ kinds: o }); };
  LZ.act.quietTgl = function () { setCfg({ quiet: NC.cfg.quiet ? 0 : 1 }); };
  LZ.act.kakaoTgl = function () { setCfg({ kakao: NC.cfg.kakao ? 0 : 1 }); };
  LZ.act.pushTgl = async function () {
    if (NC.cfg.push && NC.pushN) { try { var reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); await LZ.api('pushSub', { off: 1, sub: sub ? sub.toJSON() : null }); } catch (e) { /* 무시 */ } setCfg({ push: 0 }); return; }
    try {
      var perm = await Notification.requestPermission(); if (perm !== 'granted') { LZ.toast('알림을 허용하지 않았어요'); return; }
      var reg2 = await navigator.serviceWorker.ready, sub2 = await reg2.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(NC.vapid) });
      await LZ.api('pushSub', { sub: sub2.toJSON(), dev: LZ.devId().slice(0, 16) }); await setCfg({ push: 1 }); LZ.toast('이 휴대폰에서 푸시를 받아요', 3000);
    } catch (e) { LZ.toast('푸시를 켜지 못했어요. ' + (LZ.pwa && LZ.pwa.isIOS ? '홈 화면에 추가한 뒤 다시 해 주세요.' : LZ.errText(e)), 5000); }
  };
  function b64ToU8(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, '+').replace(/_/g, '/'), raw = atob(b), out = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; }
  /* 푸시 구독이 바뀌었는지(브라우저가 갱신) 확인: 로그인 뒤 한 번 */
  LZ.pushCheck = async function () { try { if (!('serviceWorker' in navigator) || !('PushManager' in window)) return; var reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub && store.get('lz.pushEp') !== sub.endpoint) { await LZ.api('pushSub', { sub: sub.toJSON(), dev: LZ.devId().slice(0, 16) }); store.set('lz.pushEp', sub.endpoint); } } catch (e) { /* 무시 */ } };
  /* 카카오 연결(OAuth): 카카오 로그인 페이지로 갔다가 ?code= 로 돌아오면 서버가 토큰으로 바꿔 저장 */
  LZ.act.kakaoLinkGo = function () { store.set('lz.kakaoBack', '1'); location.href = 'https://kauth.kakao.com/oauth/authorize?client_id=' + encodeURIComponent(NC.kakaoKey) + '&redirect_uri=' + encodeURIComponent(LZ.APP_URL) + '&response_type=code&scope=talk_message'; };
  LZ.kakaoReturn = async function (code) { try { LZ.busy(true, '카카오를 연결하는 중…'); await LZ.api('kakaoLink', { code: code, redirect: LZ.APP_URL }); await new Promise(function (r) { setTimeout(r, 2500); }); LZ.busy(false); LZ.toast('카카오톡 연결을 요청했어요. 잠시 뒤 알림 설정에서 확인해 주세요', 5000); LZ.go('notiCfg'); } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); } };
  LZ.act.kakaoUnlink = async function () { if (!(await LZ.confirm('카카오 연결을 끊을까요?', '', '끊기', 'r'))) return; try { await LZ.api('kakaoUnlink', {}); LZ.redraw(); } catch (e) { LZ.toast(LZ.errText(e)); } };
  /* ───── v9.33 길잡이: 짧은 한 장씩(두 화면 길이 안) · 클럽 탭 배너에 열 때마다 다른 차례로 · [해 보기]는 그 화면으로 ───── */
  var S9 = LZ.S, esc9 = LZ.esc;
  function pw9() { var p = (S9.pw && S9.pw.p) || {}, d0 = S9.pw && S9.pw.d0 !== undefined ? +S9.pw.d0 : 50; return { base: +p.base || 17, step: +p.step || 5, d0: d0 || 50 }; }   /* 레저로 스크린 "프로" 모드 기준(관리자 설정값) */
  function mOf(bs) { var p = pw9(); return Math.round((p.d0 + (bs - p.base) * p.step) * 10) / 10; }
  function gPlay() { if (S9.me && S9.me.last && LZ.act.resume) LZ.act.resume(); else LZ.go('courses', {}, { reset: true }); }
  function gHome() { LZ.go('home', {}, { reset: true }); }
  function gBook() { LZ.go('courses', {}, { reset: true }); }
  function gClub() { var m = ((S9.me && S9.me.moims) || [])[0]; if (m) LZ.go('club', { id: m.id }); else LZ.go('find'); }
  function gWho() { var m = ((S9.me && S9.me.moims) || [])[0]; if (m) LZ.go('clubBook', { mid: m.id }); else LZ.go('find'); }
  var CATS = { start: '처음 시작', course: '코스', play: '플레이', club: '클럽 · 채팅', skill: '스크린 잘 치기' };
  function ladder() { var p = pw9(), a = [p.base - 4, p.base - 2, p.base, p.base + 2, p.base + 4, p.base + 10], mx = mOf(p.base + 10) || 100; return a.map(function (b) { return [String(b), mOf(b) + 'm', Math.max(6, Math.round(mOf(b) / mx * 100)), b === p.base ? '기본 · 여기부터 연습' : '']; }); }
  LZ.GUIDES = function () {
    var p = pw9(), sc9 = (S9.me && S9.me.seat) || {}, B = p.base;
    return [
      { id: 'g1', c: 'start', t: '그림 3장으로 바로 시작', s: '코스 등록 · 수첩 받기 · 홀 적기', d: [['S', [['코스를 등록해요', '수첩 사진을 찍거나 이름만 적어요'], ['클럽에서 수첩을 받아요', '다른 회원이 적어 둔 값으로 시작'], ['치면서 홀마다 적어요', '좌우 · 볼스피드 · 다음']]]], go: ['그림으로 보기', 'howto'] },
      { id: 'g2', c: 'start', t: '홈 화면에 앱처럼 두기', s: '설치 없이 아이콘 하나', d: [['S', [['브라우저 메뉴를 열어요', '아이폰은 공유 단추 · 갤럭시는 점 세 개'], ['“홈 화면에 추가”를 눌러요', ''], ['다음부터 아이콘으로 열어요', '주소를 치지 않아도 돼요']]], ['T', ['알림도 아이콘에 숫자로 보여요(되는 휴대폰만)']]], go: ['방법 보기', function () { if (LZ.pwa && LZ.pwa.guide) LZ.pwa.guide(); else gBook(); }] },
      { id: 'g3', c: 'start', t: '글자 크게 보기', s: '위 막대의 [크게]', d: [['K', [['크게', '한 번 누르면 큰 글씨'], ['작게', '다시 누르면 보통']]], ['T', ['모든 화면에 함께 적용돼요', '플레이 화면은 화면 높이에 맞춰 더 크게 보여요']]], go: ['내 수첩으로', gBook] },
      { id: 'g4', c: 'start', t: '이어서 치기', s: '첫 화면 맨 위 큰 단추', d: [['S', [['마지막에 치던 코스가 떠요', '다음에 적을 홀 번호와 함께'], ['누르면 그 홀로 바로', ''], ['그 전에 치던 코스는 1홀부터', '적어 둔 값은 그대로 있어요']]]], go: ['내 수첩으로', gBook] },
      { id: 'g5', c: 'course', t: '사진으로 코스 등록', s: '종이 수첩을 찍으면 표로', d: [['S', [['[사진으로 등록]을 눌러요', ''], ['수첩 한 쪽을 반듯하게 찍어요', '빛이 번지지 않게'], ['읽은 표를 확인하고 담아요', '틀린 칸은 눌러서 고쳐요']]], ['T', ['읽는 데 몇 초 걸려요', '안 읽히면 [직접 등록]으로 이름부터 적어요']]], go: ['사진으로 등록', 'scan'] },
      { id: 'g6', c: 'course', t: '이름으로 직접 등록', s: '두 글자만 적어도 비슷한 이름이 나와요', d: [['S', [['코스 이름을 적어요', '예: 가평'], ['비슷한 이름이 있으면 그것을 골라요', '같은 코스를 두 번 만들지 않게'], ['없으면 새 코스로 등록', '끝의 ab는 AB로 바뀌어요']]]], go: ['직접 등록', 'reg'] },
      { id: 'g7', c: 'course', t: '표준 코스와 자물쇠', s: '이름 · 파 · 거리는 모두 같아요', d: [['K', [['표준', '이름 · 파 · 거리 = 모든 회원 같음'], ['내 것', '방향 · 볼스피드 · 특이사항']]], ['S', [['값이 틀렸으면 자물쇠를 눌러요', '관리자에게 알려요'], ['빈 칸은 내가 채워도 돼요', '채우면 모두에게 보여요']]]], go: ['내 수첩으로', gBook] },
      { id: 'g8', c: 'course', t: '빈 파 · 거리 채우기', s: '18홀을 다 채워야 코스가 남아요', d: [['S', [['코스 화면 [메뉴]를 눌러요', ''], ['[파 · 거리 한 번에 넣기]', '최대 3코스를 한 화면에서'], ['플레이 중에도 빈 홀은 바로 넣어요', '']]], ['T', ['표준이 아닌 코스는 18홀이 4주 동안 안 채워지면 지워져요', '7일 전에 알림이 와요']]], go: ['내 수첩으로', gBook] },
      { id: 'g9', c: 'course', t: '코스 찾기 · 초성으로', s: '“ㄱㅍ”만 쳐도 가평', d: [['K', [['가평', '이름 일부'], ['ㄱㅍ', '초성만']]], ['T', ['전체 · 완료 · 파거리 · 볼속도로 걸러요', '이름 · 거리 · 기록 · 최근 순으로 줄 세워요', '다시 로그인하면 전체 · 이름순으로 돌아와요']]], go: ['내 수첩으로', gBook] },
      { id: 'g10', c: 'play', t: '치고 나서 단추 세 번', s: '좌우 → 볼스피드 → 다음', d: [['S', [['◀ 좌 · 우 ▶', '공이 간 쪽으로 한 칸씩 · 똑바로면 그대로'], ['▼ 낮게 · 높게 ▲', '화면에 나온 볼스피드와 같게'], ['다음 ›', '누르면 저장되고 다음 홀로']]], ['T', ['다음에 같은 홀에 오면 적어 둔 값이 그대로 보여요']]], go: ['플레이로 가기', gPlay] },
      { id: 'g11', c: 'play', t: '방향 기준 세 가지', s: '첫화면 · 홀컵 · 직접', d: [['K', [['첫화면', '처음 보이는 화면 가운데에서'], ['홀컵', '홀컵을 가운데 두고'], ['직접', '내가 정한 곳(나무 · 깃발)']]], ['T', ['기준을 고른 뒤 좌 · 우로 몇 칸인지 적어요', '끊어 치는 홀은 샷마다 한 줄']]], go: ['플레이로 가기', gPlay] },
      { id: 'g12', c: 'play', t: '볼스피드 읽는 법', s: B + '~ 와 ~' + (B + 1), d: [['K', [[B + '~', B + ' 넘게 ' + (B + 1) + ' 전까지'], ['~' + (B + 1), (B + 1) + '까지']]], ['T', ['▼▲는 반 칸씩 · 길게 누르면 빨리', '8보다 작으면 Min · 40보다 크면 Max', '기준과 1 넘게 다르면 기준 줄에 차이가 보여요']]], go: ['플레이로 가기', gPlay] },
      { id: 'g13', c: 'play', t: '코스 전체 특이사항', s: '노란 줄에 한 번만', d: [['S', [['코스 화면의 노란 줄을 눌러요', ''], ['코스 전체에 해당하는 말을 적어요', '예: 5~10m 적게 치기'], ['플레이 화면 맨 위에 늘 보여요', '']]], ['T', ['내 수첩에만 보여요 · 회원마다 따로']]], go: ['내 수첩으로', gBook] },
      { id: 'g14', c: 'play', t: '홀 특이사항 두 줄', s: '그 홀에서만 기억할 것', d: [['S', [['[이 홀 특이사항 적기]를 눌러요', ''], ['두 줄까지 적어요', '예: 벽 조심 / 내리막']]], ['T', ['크고 굵게 보여요', '코스 화면 표에도 함께 나와요']]], go: ['플레이로 가기', gPlay] },
      { id: 'g15', c: 'play', t: '전반 · 후반 탭', s: 'A 코스와 B 코스', d: [['K', [['A 코스', '전반 1~9홀'], ['B 코스', '후반 1~9홀 = 10~18홀']]], ['T', ['코스를 열면 이어서 칠 쪽이 먼저 열려요', '후반 탭은 번호 아래에 전체 홀 번호가 작게 보여요']]], go: ['내 수첩으로', gBook] },
      { id: 'g16', c: 'play', t: '오늘 전체 볼스피드', s: '−3 부터 +3 까지', d: [['K', [['−3 · −2 · −1', '오늘 공이 잘 나갈 때'], ['그대로', '평소'], ['+1 · +2 · +3', '오늘 공이 덜 나갈 때']]], ['S', [['플레이 아래 [전체 그대로 ▾]를 눌러요', ''], ['오늘 스크린에 맞게 골라요', '모든 홀이 그만큼 더하거나 빼서 보여요']]], ['T', ['보이는 값만 바뀌어요 · 적어 둔 값은 프로 기준 그대로', '코스를 바꾸면 그대로로 돌아가요']]], go: ['플레이로 가기', gPlay] },
      { id: 'g17', c: 'club', t: '클럽 만들기', s: '무료 ' + (sc9.free_clubs || 2) + '개 · ' + (sc9.seat_size || 10) + '자리', d: [['S', [['클럽 탭 [클럽 만들기]', ''], ['이름과 지역을 적어요', ''], ['회원을 초대하거나 찾아 넣어요', '']]], ['T', ['만든 분이 캡틴이에요', '석 달 동안 아무도 안 오면 2주 전에 알리고 지워져요']]], go: ['클럽 만들기', 'make'] },
      { id: 'g18', c: 'club', t: '카카오로 친구 초대', s: '링크를 누르면 가입 신청까지', d: [['S', [['클럽 탭 노란 단추를 눌러요', ''], ['카카오톡 대화방을 골라 보내요', ''], ['친구가 링크로 가입해요', '닉네임과 숫자 4자리만']]]], go: ['클럽 탭으로', gHome] },
      { id: 'g19', c: 'club', t: '회원 찾아 클럽에 넣기', s: '여러 명 체크 · 한 번에 10명', d: [['S', [['클럽 탭 [회원 찾기]', '닉네임 · 새 회원 · 클럽 없는 회원'], ['넣을 회원을 체크해요', '클럽 자리만큼만'], ['[새 클럽 만들기] 또는 [내 클럽에 넣기]', '바로 회원이 되고 알림이 가요']]], ['T', ['원하지 않는 분은 탈퇴하기로 나갈 수 있어요']]], go: ['회원 찾기', 'memFind'] },
      { id: 'g20', c: 'club', t: '코스 가진 회원에게 요청', s: '많이 적은 순으로 보여요', d: [['S', [['클럽 화면 [코스 가진 회원]', ''], ['코스 이름을 찾아요', ''], ['막대를 보고 [요청]을 눌러요', '그분께만 알림이 가요']]], ['K', [['볼스피드', '적은 홀 수 / 18'], ['특이사항', '적은 홀 수 / 18']]], ['T', ['받으면 모두 담기 · 빈 홀만 · 골라서 담기 가운데 골라요']]], go: ['코스 가진 회원', gWho] },
      { id: 'g21', c: 'club', t: '채팅 · 1:1 대화', s: '아래 [채팅] 탭', d: [['K', [['위', '내 클럽 채팅'], ['아래', '1:1 대화'], ['+', '새 대화 · 회원 고르기']]], ['T', ['손잡이(⇅)를 잡고 끌면 차례가 바뀌어요', '1:1 줄을 왼쪽으로 밀면 나가기', '내가 쓴 글은 길게 눌러 지워요']]], go: ['채팅으로', function () { LZ.go('chats', {}, { reset: true }); }] },
      { id: 'g22', c: 'skill', t: '볼스피드 ' + B + ' = ' + mOf(B) + 'm', s: '1 올리면 ' + p.step + 'm 더 · 프로 모드 기준', d: [['B', ladder()], ['T', ['거리 ÷ ' + p.step + ' + ' + (B - mOf(B) / p.step) + ' = 볼스피드 (' + mOf(B + 2) + 'm → ' + (B + 2) + ')', '레저로 스크린 “프로” 모드 기준이에요']]], go: ['플레이에서 해 보기', gPlay] },
      { id: 'g23', c: 'skill', t: B + '부터 익히는 연습 차례', s: '기본 → 약하게 → 기본 → 세게', d: [['S', [[B + '을 몸에 익혀요', '평소대로 쳤을 때 ' + B + '이 나오게 · ' + mOf(B) + 'm'], ['조금 약하게 ' + (B - 2) + ' · ' + (B - 4), mOf(B - 2) + 'm · ' + mOf(B - 4) + 'm'], ['다시 ' + B + '로 돌아와요', '기본이 흔들리지 않게'], ['조금 세게 ' + (B + 2) + ' · ' + (B + 4), mOf(B + 2) + 'm · ' + mOf(B + 4) + 'm'], [(B + 10) + '까지 올려요', mOf(B + 10) + 'm']]]], go: ['플레이에서 해 보기', gPlay] },
      { id: 'g24', c: 'skill', t: '오르막 · 내리막', s: '볼스피드 1~3 더하거나 빼기', d: [['K', [['오르막', '+1 ~ +3 더 세게'], ['내리막', '−1 ~ −3 더 약하게']]], ['B', [['조금', '±1 · ' + p.step + 'm', 34, ''], ['보통', '±2 · ' + p.step * 2 + 'm', 67, ''], ['심함', '±3 · ' + p.step * 3 + 'm', 100, '']]], ['T', ['화면에 보이는 기울기가 심할수록 더 많이', '홀 특이사항에 “오르막 +2”처럼 적어 두면 다음에 편해요']]], go: ['플레이에서 해 보기', gPlay] },
      { id: 'g25', c: 'skill', t: '다른 기계에서 칠 때', s: '엘프로 · GTR 마스터즈는 +2쯤', d: [['K', [['레저로 프로', '수첩 값 그대로'], ['엘프로 · GTR 마스터즈', '볼스피드 +2쯤 더']]], ['S', [['플레이 아래 [전체 그대로 ▾]', ''], ['+2를 골라요', '모든 홀이 +2 해서 보여요']]], ['T', ['적어 둔 값은 프로 기준 그대로 남아요', '기계마다 조금씩 달라요 · 쳐 보고 맞춰요']]], go: ['플레이에서 해 보기', gPlay] },
      { id: 'g26', c: 'skill', t: '파크골프 첫걸음', s: '규칙 · 점수 · 매너 여섯 가지', d: [['T', ['처음 치는 분도 바로 함께할 수 있게 쉽게 줄였어요', '대회와 구장마다 조금씩 다를 수 있어요']]], go: ['첫걸음 보기', 'firstSteps'] }
    ];
  };
  function gdSeen() { try { return JSON.parse(LZ.store.get('lz.gdSeen') || '[]'); } catch (e) { return []; } }
  /** 배너에 보여 줄 길잡이 n개: 아직 안 본 것부터 · 열 때마다 섞어서 */
  LZ.gdPick = function (n) { var all = LZ.GUIDES(), seen = gdSeen(), mix = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }; var a = mix(all.filter(function (g) { return seen.indexOf(g.id) < 0; })).concat(mix(all.filter(function (g) { return seen.indexOf(g.id) >= 0; }))); return a.slice(0, n).map(function (g) { return { id: g.id, k: CATS[g.c], t: g.t, s: g.s, no: all.indexOf(g) + 1, of: all.length }; }); };
  function gdBlock(b) {
    var k = b[0], a = b[1];
    if (k === 'S') return '<div class="gds9">' + a.map(function (x, i) { return '<div><i>' + (i + 1) + '</i><span><b>' + esc9(x[0]) + '</b>' + (x[1] ? '<small>' + esc9(x[1]) + '</small>' : '') + '</span></div>'; }).join('') + '</div>';
    if (k === 'B') return '<div class="gdb9">' + a.map(function (x) { return '<div class="' + (x[3] ? 'hi' : '') + '"><b>' + esc9(x[0]) + '</b><i><em style="width:' + x[2] + '%"></em></i><span>' + esc9(x[1]) + '</span>' + (x[3] ? '<small>' + esc9(x[3]) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    if (k === 'K') return '<div class="gdk9 n' + a.length + '">' + a.map(function (x) { return '<div><b>' + esc9(x[0]) + '</b><span>' + esc9(x[1]) + '</span></div>'; }).join('') + '</div>';
    return '<ul class="gdt9">' + a.map(function (x) { return '<li>' + esc9(x) + '</li>'; }).join('') + '</ul>';
  }
  var GD = null;
  LZ.screens.gd = {
    tab: 'home',
    show: function (p, root) {
      var all = LZ.GUIDES(), ix = Math.max(0, all.map(function (g) { return g.id; }).indexOf(p.id)), g = all[ix]; GD = g;
      var seen = gdSeen(); if (seen.indexOf(g.id) < 0) { seen.push(g.id); if (seen.length >= all.length) seen = [g.id]; LZ.store.set('lz.gdSeen', JSON.stringify(seen)); }
      root.innerHTML = LZ.hdr('길잡이', { back: true, noBell: 1 }) + '<div class="wrap gd9"><div class="gdh9"><span class="pill">' + CATS[g.c] + '</span><small>' + (ix + 1) + ' / ' + all.length + '</small></div><h1 class="gdt1">' + esc9(g.t) + '</h1><p class="gdt2">' + esc9(g.s) + '</p>' +
        g.d.map(gdBlock).join('') + '<div class="gdf9"><button type="button" class="btn g" data-act="gdNext" data-v="' + all[(ix + 1) % all.length].id + '">다음 길잡이</button><button type="button" class="btn" data-act="gdGo">' + esc9(g.go[0]) + '</button></div>' +
        '<button type="button" class="lnk gdall9" data-go="gdList">길잡이 ' + all.length + '개 모두 보기</button></div>';
    }
  };
  LZ.act.gdNext = function (el, id) { LZ.go('gd', { id: id }, { replace: true }); };
  LZ.act.gdGo = function () { if (!GD) return; var t = GD.go[1]; if (typeof t === 'function') t(); else LZ.go(t); };
  LZ.screens.gdList = {
    tab: 'home',
    show: function (p, root) {
      var all = LZ.GUIDES(), seen = gdSeen();
      root.innerHTML = LZ.hdr('길잡이 ' + all.length + '개', { back: true, noBell: 1 }) + '<div class="wrap v8 gdl9">' + Object.keys(CATS).map(function (c) { var l = all.filter(function (g) { return g.c === c; }); return '<div class="hdr9">' + CATS[c] + ' <span>' + l.length + '</span></div><div class="list">' + l.map(function (g) { return '<button type="button" class="li" data-go="gd" data-p=\'' + esc9(JSON.stringify({ id: g.id })) + '\'><i class="no">' + (all.indexOf(g) + 1) + '</i><div class="t"><b>' + esc9(g.t) + '</b><span class="su">' + esc9(g.s) + '</span></div>' + (seen.indexOf(g.id) >= 0 ? '<span class="tk9">봄</span>' : '') + LZ.ic('chev') + '</button>'; }).join('') + '</div>'; }).join('') + '</div>';
    }
  };
})();
