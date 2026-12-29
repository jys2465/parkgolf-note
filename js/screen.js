/* 스크린 공략(v8 단계 B): 내 수첩 목록 · 코스 화면(한 격자·1st/2nd·비교 끔 기본·끊어가기·주의 고치기) · 플레이(고정 조정 칸·홀 안내) · 쉬는/끝 화면 · 코스 등록(주의·끊어) · 코스 정보 고치기 */
(function () {
  'use strict';
  var LZ = window.LZ, S = LZ.S, $ = LZ.$, $$ = LZ.$$, esc = LZ.esc, store = LZ.store;
  var CUR = { id: '', d: null, at: 0, key: '' };
  function emptyRec() { return { r: '', t: '', d: 'R', n: 0, p: 17, o: '', g: 'p', h: 'm', i: '', hs: [] }; }
  function lrNum(r) { return (r.d === 'L' ? -1 : 1) * (r.n | 0); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function nOf(c) { return c.stage === 'done' ? 18 : 9; }
  /* 예전 "어느 클럽 기록을 볼까요?"(홈에서 부름) — 이제 비교할 클럽만 기억 */
  LZ.act.clubPick = function () {
    var list = (S.me && S.me.moims) || [];
    LZ.sheet('<h2>어느 클럽과 비교할까요?</h2>' + list.map(function (m) { return '<button type="button" class="opt ' + (store.get('lz.cmpBr') === m.id ? 'on' : '') + '" data-act="openClubCourses" data-v="' + esc(m.id) + '"><b>' + esc(m.name) + '</b><span>' + esc(m.area || '') + ' · 회원 ' + m.members + '명</span></button>'; }).join(''));
  };

  /* ═════════ 내 수첩 코스 목록(#23) ═════════ */
  var FLT = [['all', '전체'], ['done', '완료'], ['par', '파거리'], ['spd', '볼속도']];   // 파거리 = 파 · 거리가 덜 됨 / 볼속도 = 볼스피드가 덜 됨(둘 다 덜 됐으면 양쪽에 다 나와요)   // v9.21 완료 = 파 · 거리와 볼스피드를 다 적음 / 남은 것: 파거리만 · 볼속도만 · 둘 다
  var CSORT = 'name', CLT9 = 0, CLW9 = -1;
  var SORTS = [['name', '이름'], ['len', '거리'], ['p5', '파5'], ['rec', '기록'], ['new', '최근']];   // v9.19 두 글자 · 누를 때마다 차례가 뒤집혀요
  var SEL = null, LPX = 0;   // 여러 코스 고르기
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function cho9(t) { var o = ''; t = String(t || ''); for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); if (c >= 0xAC00 && c <= 0xD7A3) o += CHO.charAt(Math.floor((c - 0xAC00) / 588)); else if (t.charAt(i) !== ' ') o += t.charAt(i).toLowerCase(); } return o; }
  var SORT_REV = { new: 'old', old: 'new', name: 'namez', namez: 'name', diff: 'easy', easy: 'diff' };
  function sortFn(sort, dir) {
    return function (a, b) {
      var v = sort === 'name' ? a.name.localeCompare(b.name, 'ko') : sort === 'len' ? lenOf(a).t - lenOf(b).t : sort === 'p5' ? lenOf(a).p5 - lenOf(b).p5 : sort === 'rec' ? (a.mine * 100 + infoN(a)) - (b.mine * 100 + infoN(b)) : (a.created || 0) - (b.created || 0);
      return v * dir || a.name.localeCompare(b.name, 'ko');
    };
  }
  /** 숫자로 찾기: 전장 · 전반 · 후반 · 파5 최장 거리 가운데 하나와 5m 안쪽이거나 앞자리가 같으면 */
  function lenHit(q, lens) { q = String(q).replace(/,/g, '').replace(/m$/, ''); if (!/^\d+(\.\d*)?$/.test(q)) return false; var x = parseFloat(q); return String(lens || '').split(' ').some(function (s) { var n = parseFloat(s); return n > 0 && (Math.abs(n - x) <= 5 || String(Math.round(n)).indexOf(q.split('.')[0]) === 0 && q.length >= 2); }); }
  function cStat(c) { return c.mine >= c.n ? 'done' : c.mine > 0 ? 'ing' : 'no'; }
  function infoN(c) { if (c.infoN !== undefined) return c.infoN; var k = 0; (c.holes || []).slice(0, c.n).forEach(function (h) { if (h && +h[0] > 0 && +h[1] > 0) k++; }); return k; }
  function fHit(c, f) { var i = infoN(c) >= c.n, r = c.mine >= c.n; return f === 'all' || (f === 'done' ? i && r : f === 'par' ? !i : f === 'spd' ? !r : false); }
  function cCard(c) {
    var st = cStat(c), pct = Math.round(Math.min(1, c.mine / c.n) * 100);
    var chip = st === 'done' ? '<span class="st done">' + LZ.ic('check') + '완료</span>' : st === 'ing' ? '<span class="st ing">기록 중</span>' : '<span class="st no">안 함</span>';
    return '<div class="ccard ' + st + '" data-act="openC" data-v="' + esc(c.id) + '" role="button" tabindex="0">' +
      '<div class="ct"><b>' + esc(c.name) + '</b>' + chip + '<button type="button" class="lockb' + (c.pub ? '' : ' off') + '" data-act="cPub" data-v="' + esc(c.id) + '" aria-label="' + (c.pub ? '공개 중 · 누르면 비공개' : '비공개 · 누르면 공개') + '" title="' + (c.pub ? '공개' : '비공개') + '">' + LZ.ic(c.pub ? 'unlock' : 'lock') + '</button></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="su">' + c.mine + ' / ' + c.n + '홀' + (c.filledH !== undefined && c.filledH < 18 ? ' · 파·거리 ' + c.filledH + '/18' : '') + (c.mode ? ' · ' + LZ.MODE[c.mode.g] + ' · ' + LZ.HL[c.mode.h] : '') + ' · ' + (c.pub ? '공개' : '비공개') + (c.others ? ' · 회원 ' + c.others + '명' : '') + '</div>' +
      '<div class="su">' + LZ.stars(c.stars) + ' · 등록 ' + esc(c.reg || '') + ' ' + LZ.fmtDate(c.created, true) + '</div></div>';
  }
  var CL = null;
  LZ.screens.courses = {
    tab: 'courses',
    show: async function (p, root, alive) {
      if (LZ.admTab(p, root, '내 수첩')) return;
      var cached = LZ.cacheGet('courses2');
      if (cached) paint(cached); else root.innerHTML = LZ.hdr('내 수첩') + LZ.skeleton(5);
      if (cached && !p.fresh && CLW9 === (LZ.wseq || 0) && Date.now() - CLT9 < 30000) return;   // v9.22 거르기 · 정렬 · 돌아오기는 기다리지 않아요
      var js0 = cached ? JSON.stringify(cached) : '';
      var r = await LZ.api('courses', {}); CLT9 = Date.now(); CLW9 = LZ.wseq || 0; if (!alive()) return; LZ.cacheSet('courses2', r); if (js0 && JSON.stringify(r) === js0) { CL = r; return; } paint(r);
      function paint(r) {
        CL = r; S.unit = r.unit || S.unit;
        var flt = store.get('lz.cflt') || 'all', sort = store.get('lz.csort') || 'name', q = store.get('lz.cq') || '';
        if (!SORTS.some(function (x) { return x[0] === sort; })) sort = 'name';
        if (!FLT.some(function (x) { return x[0] === flt; })) flt = 'all';
        var all = r.courses.filter(function (c) { return (c.my === undefined || c.my) && c.id !== LZ.delPend; }).map(function (c) { c.n = c.n || nOf(c); if (c.pub === undefined) c.pub = 1; return c; });   // v9 내 수첩 = 내가 등록 · 가져옴 · 기록한 코스
        CSORT = sort; var list = all.filter(function (c) { return fHit(c, flt); });
        var dir = store.get('lz.cdir') === '-1' ? -1 : 1; list.sort(sortFn(sort, dir)); if (SEL) Object.keys(SEL).forEach(function (k) { if (!all.some(function (c) { return c.id === k; })) delete SEL[k]; });
        var sortName = SORTS.filter(function (x) { return x[0] === sort; })[0][1], fName = FLT.filter(function (x) { return x[0] === flt; })[0][1];
        /* v9 설계안: 큰 제목 · 코스 찾기 칸 · [＋ 새 코스 등록] [정렬] · 한 묶음 목록(진행 고리 · 이름 · 상태 · 자물쇠) */
        var nsel = SEL ? Object.keys(SEL).length : 0, gn = S.me && S.me.gift ? S.me.gift : 0;
        if (!LZ.warmC9 && S.me && S.user.kind !== 'admin') { LZ.warmC9 = 1; setTimeout(function () { (S.me.moims || []).slice(0, 2).forEach(function (m, i) { setTimeout(function () { LZ.warm('moimGet', { id: m.id }); }, i * 500); }); }, 2000); }   // v9.22 내 클럽 화면을 미리 받아 둬요
        setTimeout(function () { var tb = document.querySelector('#app > .top'); if (tb) document.documentElement.style.setProperty('--topH', Math.round(tb.getBoundingClientRect().height) + 'px'); }, 0);   // v9.21.4 거르기 줄이 위 막대에 가리지 않게
        root.innerHTML = LZ.hdr('내 수첩', { btns: '<button type="button" class="tb selb9' + (SEL ? ' on' : '') + '" data-act="cSelOn" aria-pressed="' + !!SEL + '"><span class="gat9">' + (SEL ? '해제' : '선택') + '</span></button>' }) + '<div id="syncbar" class="sync wait" hidden></div><div class="wrap clist v9list">' + (LZ.admNote ? LZ.admNote('홀 기록(내 수첩)·클럽 가입·라운드 기록') : '') + obCard() + (SEL || q ? '' : (LZ.resumeBtn ? LZ.resumeBtn() : '')) + askTop(r.asks) +
          '<div class="stk9"><div class="flt9" role="tablist">' + FLT.map(function (x) { var cn = all.filter(function (c) { return fHit(c, x[0]); }).length; return '<button type="button" role="tab" aria-selected="' + (flt === x[0]) + '" class="' + (flt === x[0] ? 'on' : '') + '" data-act="cFltSet" data-v="' + x[0] + '">' + x[1] + ' <b>' + cn + '</b></button>'; }).join('') + '</div>' +
          '<label class="srch9">' + LZ.ic('search') + '<input type="search" id="cq" value="' + esc(q) + '" placeholder="코스 이름 찾기 · 초성도 돼요(ㅇㅅ)" aria-label="코스 이름이나 전장 거리로 찾기"></label>' +
          '<div class="srt9" role="group" aria-label="정렬">' + SORTS.map(function (x) { var on = sort === x[0]; return '<button type="button" class="' + (on ? 'on' : '') + '" data-act="cSortSet" data-v="' + x[0] + '" aria-pressed="' + on + '">' + x[1] + (on ? (dir > 0 ? ' ↑' : ' ↓') : '') + '</button>'; }).join('') + '</div></div>' +
          (SEL ? '' : '<div class="big2"><button type="button" class="bb9' + (r.canReg ? '' : ' off') + '" ' + (r.canReg ? 'data-go="scan"' : 'data-act="cNoReg"') + '>' + LZ.ic('cam') + '<b>사진으로 등록</b><small>수첩을 찍어 표로</small></button><button type="button" class="bb9 g' + (r.canReg ? '' : ' off') + '" ' + (r.canReg ? 'data-go="reg"' : 'data-act="cNoReg"') + '>' + LZ.ic('edit') + '<b>직접 등록</b><small>이름부터 적기</small></button></div>' +
            '') +
          (list.length ? '<div class="grp9">' + list.map(cRow).join('') + '</div>' : '<div class="empty">' + (all.length ? '고른 조건에 맞는 코스가 없어요.' : '아직 내 수첩에 코스가 없어요.<br>위 단추로 첫 코스를 등록해 보세요.') + '</div>') +
          '<div id="cfind9"></div></div>' + (SEL ? '<div class="v9foot sel9"><button type="button" class="btn" data-act="cSelSend"' + (nsel ? '' : ' disabled') + '>보내기' + (nsel ? ' ' + nsel : '') + '</button>' + (nsel >= 1 && nsel <= 3 ? '<button type="button" class="btn g" data-act="cSelMulti">파 · 거리 넣기</button>' : '') + '<button type="button" class="sm9" data-act="cSelAll">모두</button></div>' : '');
        LZ.paintSync();
        var cq = $('#cq'), filt = function () { var v = cq.value.toLowerCase().replace(/\s+/g, ''); store.set('lz.cq', cq.value); var ch = /^[ㄱ-ㅎ]+$/.test(v); $$('.crow9', root).forEach(function (b) { b.hidden = !!v && (ch ? (b.dataset.cho || '').indexOf(v) < 0 : b.dataset.nm.indexOf(v) < 0 && !lenHit(v, b.dataset.len)); }); cFind(v, root); };
        if (!root._lp19) { root._lp19 = 1; var lp = 0, off = function () { clearTimeout(lp); }; root.addEventListener('pointerdown', function (e) { var b = e.target.closest ? e.target.closest('.crow9.r19 .l') : null; off(); if (!b || SEL || LZ.cur().name !== 'courses') return; lp = setTimeout(function () { SEL = {}; SEL[b.dataset.v] = 1; LPX = Date.now(); LZ.redraw(); LZ.toast('여러 코스를 골라 한 번에 보내요', 2500); }, 600); }); ['pointerup', 'pointercancel', 'pointermove'].forEach(function (k) { root.addEventListener(k, off); }); root.addEventListener('scroll', off, true); }
        if (cq) { cq.addEventListener('input', filt); if (q) filt(); }
      }
    }
  };
  /** 진행 고리: 다 적으면 청록 ✓ · 적는 중이면 금색 고리 + 홀 수 · 안 적었으면 빈 고리 */
  function ring(c) {
    var st = cStat(c), p = Math.min(1, c.mine / c.n), C = 2 * Math.PI * 12;
    if (SIMPLE) return '<span class="cnt9' + (st === 'done' ? ' done' : '') + '" aria-label="' + c.mine + '/' + c.n + '홀 기록"><b>' + c.mine + '</b><small>/' + c.n + '</small></span>';
    if (st === 'done') return '<span class="ring done" aria-label="기록 완료">' + LZ.ic('check') + '</span>';
    return '<span class="ring" aria-label="' + c.mine + '/' + c.n + '홀"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12" class="rb"/>' + (p > 0 ? '<circle cx="15" cy="15" r="12" class="rf" stroke-dasharray="' + (C * p).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 15 15)"/>' : '') + '</svg>' + (c.mine ? '<b>' + c.mine + '</b>' : '') + '</span>';
  }
  function hbar9(t, n, m) { return '<span class="hb9' + (n >= 9 ? ' full' : '') + '"><span class="hl9"><b>' + t + ' ' + n + '/9</b>' + (m ? '<em>' + Math.round(m).toLocaleString('ko-KR') + 'm</em>' : '') + '</span><i><u style="width:' + Math.round(Math.min(9, n) / 9 * 100) + '%"></u></i></span>'; }
  /** 고른 정렬 기준의 값을 이름 아래에 보여 줘요(파5 거리 · 등록한 지 며칠 · 전체 거리 · 적은 홀) */
  /* v9.26 표준 코스: 이름 · 파 · 거리는 모든 회원이 같고 회원은 자물쇠를 눌러 알리기만 · 표준에 없는 코스는 "확인 중" */
  var LOCK9 = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function stdLine(c) { return c.std && !c.canEdit ? '<button type="button" class="stdl9" data-act="stdRep">' + LOCK9 + '표준 코스 · 틀린 곳 알리기</button>' : c.solo ? '<span class="solo9">확인 중 · 나만 써요</span>' : ''; }
  var SR = null;
  function srPaint() {
    var c = SR.c, n = nOf(c), h = c.holes[SR.i] || [0, 0];
    var html = '<div id="srsheet"><h2>' + LOCK9 + ' 틀린 곳 알리기</h2><label class="lb" for="srName">코스 이름</label><input type="text" id="srName" class="nosp9" maxlength="30" value="' + esc(SR.name) + '">' +
      '<label class="lb" for="srHole">홀</label><select id="srHole">' + Array.from({ length: n }, function (_, k) { return '<option value="' + k + '"' + (k === SR.i ? ' selected' : '') + '>' + (k > 8 ? '후반 ' : '') + (k % 9 + 1) + '홀 · 지금 파 ' + (+(c.holes[k] || [])[0] || '–') + ' · ' + (+(c.holes[k] || [])[1] ? LZ.fmtM(c.holes[k][1]) + 'm' : '–') + '</option>'; }).join('') + '</select>' +
      '<div class="pinr9 srr9"><div><small>바꿀 파</small><div class="pinp9" role="group" aria-label="바꿀 파">' + [3, 4, 5].map(function (v) { return '<button type="button" class="' + (SR.par === v ? 'on' : '') + '" data-act="srPar" data-v="' + v + '" aria-pressed="' + (SR.par === v) + '">' + v + '</button>'; }).join('') + '</div></div><label><small>바꿀 거리 (m)</small><input type="text" inputmode="decimal" id="srM" maxlength="5" placeholder="' + (+h[1] ? LZ.fmtM(h[1]) : '–') + '" value="' + esc(SR.m) + '"></label></div>' +
      '<button type="button" class="btn" data-act="srGo">관리자에게 알리기</button></div>';
    var old = $('#srsheet'); if (old) { var box = old.parentNode, tmp = document.createElement('div'); tmp.innerHTML = html; box.replaceChild(tmp.firstChild, old); LZ.enhance && LZ.enhance(box); } else LZ.sheet(html);
    var sel = $('#srHole'); if (sel) sel.onchange = function () { srRead(); SR.i = +sel.value; SR.par = 0; SR.m = ''; srPaint(); };
  }
  function srRead() { var a = $('#srName'), b = $('#srM'); if (a) SR.name = a.value; if (b) SR.m = b.value; }
  LZ.act.stdRep = function (el, v) { var d = (LZ.cur().name === 'play' && ED && ED.d) || CUR.d; if (!d) return; LZ.closeSheet(); SR = { c: d.course, name: d.course.name, i: v !== undefined && v !== '' && v !== null && !isNaN(+v) ? +v : (LZ.cur().name === 'play' && ED ? ED.i : 0), par: 0, m: '' }; srPaint(); };
  LZ.act.srPar = function (el, v) { srRead(); SR.par = SR.par === +v ? 0 : +v; srPaint(); };
  LZ.act.srGo = async function () {
    srRead(); var nm = String(SR.name || '').replace(/\s+/g, ''), m = parseFloat(String(SR.m).replace(/[^0-9.]/g, '')) || 0, body = { cid: SR.c.id };
    if (nm && nm !== SR.c.name) body.name = nm; if (SR.par || m) { body.i = SR.i; body.par = SR.par; body.m = m; }
    if (!body.name && body.i === undefined) { LZ.toast('바꿀 이름이나 파 · 거리를 넣어 주세요', 3000); return; }
    try { await LZ.api('stdReport', body, { retry: 0 }); LZ.closeSheet(); LZ.toast('관리자에게 알렸어요', 3000); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  function sortTag(c, L9) { return (c.solo ? '<span class="solo9 sm">확인 중</span>' : '') + sortTag0(c, L9); }
  function sortTag0(c, L9) {
    var at = c.created || 0, d = at ? Math.max(0, Math.floor((Date.now() - at) / 86400000)) : -1;
    var it = [['len', L9.t ? '전체 ' + Number(L9.t).toLocaleString('ko-KR') + 'm' : '전체 –'], ['p5', L9.p5 ? '파5 ' + LZ.fmtM(L9.p5) + 'm' : '파5 –'], ['new', d < 0 ? '등록 –' : d === 0 ? '오늘 등록' : '등록 ' + d + '일'], ['rec', '기록 ' + c.mine + '/' + c.n]];
    return '<span class="stag9">' + it.map(function (x) { return '<em class="' + (CSORT === x[0] ? 'on' : '') + (/–$/.test(x[1]) ? ' emp9t' : '') + '">' + x[1] + '</em>'; }).join('') + '</span>';
  }
  function cRow(c) {
    var L9 = lenOf(c), on = SEL && SEL[c.id], f = c.mf !== undefined ? c.mf : Math.min(9, c.mine), b = c.mb !== undefined ? c.mb : Math.max(0, c.mine - 9);
    return '<div class="crow9 r19' + (on ? ' on' : '') + '" data-nm="' + esc(String(c.name).toLowerCase().replace(/\s+/g, '')) + '" data-cho="' + esc(cho9(c.name)) + '" data-len="' + [L9.t, L9.f, L9.b, L9.p5].join(' ') + '">' +
      (SEL ? '<button type="button" class="ckb9' + (on ? ' on' : '') + '" data-act="cSelTg" data-v="' + esc(c.id) + '" aria-pressed="' + !!on + '" aria-label="' + esc(c.name) + ' 고르기"></button>' : '') +
      '<button type="button" class="l" data-act="' + (SEL ? 'cSelTg' : 'openC') + '" data-v="' + esc(c.id) + '"><b class="v9one">' + esc(c.name) + '</b>' + sortTag(c, L9) + '<span class="hbw9">' + hbar9('전반', f, L9.f) + (c.n === 18 ? hbar9('후반', b, L9.b) : '') + '</span></button>' +
      (SEL ? '' : '<button type="button" class="dots9" data-act="cRowMenu" data-v=\'' + esc(JSON.stringify({ id: c.id, name: c.name })) + '\' aria-label="' + esc(c.name) + ' 더보기">' + LZ.ic('more') + '</button>') + '</div>';
  }
  /* v9.19 여러 코스 고르기 · 줄의 ⋯ */
  LZ.act.cSelOn = function () { SEL = SEL ? null : {}; LZ.redraw(); };
  LZ.act.cSelTg = function (el, id) { if (!SEL || Date.now() - LPX < 700) return; if (SEL[id]) delete SEL[id]; else SEL[id] = 1; LZ.redraw(); };
  LZ.act.cSelAll = function () { if (!SEL || !CL) return; var ids = CL.courses.filter(function (c) { return c.my === undefined || c.my; }).map(function (c) { return c.id; }), all = ids.length && ids.every(function (i) { return SEL[i]; }); SEL = {}; if (!all) ids.forEach(function (i) { SEL[i] = 1; }); LZ.redraw(); };
  /* v9.24 내 수첩 위 "요청 중" · 내게 없는 코스는 가진 클럽 회원에게 요청 · 다른 화면으로 가면 찾던 글자는 지움 */
  function askTop(a) { return a && a.length && !SEL ? '<div class="ask9">' + a.map(function (x) { return '<div><b>요청 중</b><span>' + esc(x.name) + ' · ' + esc(x.nick) + '</span></div>'; }).join('') + '</div>' : ''; }
  var CFT = 0, CFQ = '';
  function cFind(v, root) {
    var box = $('#cfind9', root); if (!box) return; clearTimeout(CFT);
    var vis = $$('.crow9', root).filter(function (b) { return !b.hidden; }).length;
    if (!v || v.length < 2 || vis) { box.innerHTML = ''; CFQ = ''; return; }
    if (CFQ === v) return;
    CFT = setTimeout(async function () {
      try {
        var r = await LZ.api('courseFind', { q: v }, { quiet: 1 }); var cq = $('#cq'); if (!cq || cq.value.toLowerCase().replace(/\s+/g, '') !== v || !$('#cfind9')) return; CFQ = v;
        $('#cfind9').innerHTML = r.list.length ? '<div class="cf9"><h3>내 수첩에는 없어요 · 가진 회원에게 요청</h3>' + r.list.map(function (c) { return '<div class="cfc9"><b>' + esc(c.name) + '</b>' + c.who.map(function (w, k) { return '<div class="cfw9"><i>' + (k + 1) + '</i>' + LZ.avatar(w) + '<span class="t"><b>' + esc(w.nick) + '</b><small>코스 ' + w.cnt + '개 · ' + w.n + '홀 적음</small></span><button type="button" class="btn sm' + (w.asked ? ' g' : '') + '" data-act="cfAsk" data-v=\'' + esc(JSON.stringify({ uid: w.uid, cid: c.id })) + '\'' + (w.asked ? ' disabled' : '') + '>' + (w.asked ? '요청함' : '요청') + '</button></div>'; }).join('') + '</div>'; }).join('') + '</div>'
          : '<div class="empty">찾는 코스가 없어요.</div>';
        LZ.fillImgs && LZ.fillImgs($('#cfind9'));
      } catch (e) { /* 찾기는 덤 */ }
    }, 450);
  }
  LZ.act.cfAsk = async function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v;
    try { await LZ.api('giftAskTo', o, { retry: 0 }); el.disabled = true; el.textContent = '요청함'; el.classList.add('g'); LZ.cacheSet('courses2', null); LZ.toast('요청했어요 · 수락하면 내 수첩에 담겨요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  (function () { var go0 = LZ.go; LZ.go = function (name) { if (name !== 'courses') { try { store.set('lz.cq', ''); } catch (e) { /* 무시 */ } CFQ = ''; } return go0.apply(this, arguments); }; })();
  /* v9.23 처음 오신 분: 내 수첩 위 안내 한 줄(닫으면 다시 안 나와요 · 도움말에서 언제든 다시) */
  function obKey() { return 'lz.ob9.' + (S.user ? S.user.uid : ''); }
  function obCard() { if (!S.user || S.user.kind === 'admin' || SEL || LZ.store.get(obKey())) return ''; return '<div class="ob9" id="ob9"><div><b>처음이세요?</b><span>그림 3장으로 바로 시작해요</span></div><button type="button" class="go" data-act="obGo">보기</button><button type="button" class="x" data-act="obEnd">닫기</button></div>'; }
  LZ.act.obEnd = function () { LZ.store.set(obKey(), '1'); var e = $('#ob9'); if (e && e.parentNode) e.parentNode.removeChild(e); };
  LZ.act.obGo = function () { LZ.store.set(obKey(), '1'); LZ.go('howto'); };
  LZ.act.cSelMulti = function () { var ids = Object.keys(SEL || {}).slice(0, 3); if (!ids.length) return; SEL = null; LZ.go('multi', { ids: ids }); };
  /* ───── v9.24 파 · 거리 한 번에: 1~3코스를 한 화면에서(가로로 돌리면 넓어져요) · 칸을 벗어나면 바로 저장 ───── */
  var MU = null;
  function muPaint(root) {
    root = root || $('#app'); var cs = MU.list, n = Math.max.apply(null, cs.map(function (d) { return nOf(d.course); }).concat([9]));
    var head = '<div class="muh9" style="--mc:' + cs.length + '">' + '<span></span>' + cs.map(function (d, k) { return '<button type="button" data-act="muSlot" data-v="' + k + '">' + esc(d.course.name) + '</button>'; }).join('') + (cs.length < 3 ? '<button type="button" class="add" data-act="muSlot" data-v="' + cs.length + '">+ 코스</button>' : '') + '</div>';
    var rows = ''; for (var i = 0; i < n; i++) {
      if (i === 9) rows += '<tr class="mub9"><th scope="row">후</th>' + cs.map(function () { return '<td><br></td><td><br></td>'; }).join('') + '</tr>';
      rows += '<tr><th scope="row">' + (i % 9 + 1) + '</th>' + cs.map(function (d, k) { var c = d.course, h = c.holes[i] || [0, 0], off = i >= nOf(c) || !hdEditable(c, i), lk = !!c.std && !c.canEdit;   /* 표준 코스: 회원은 빈 칸만 */ return '<td><input type="text" inputmode="numeric" maxlength="1" class="mup' + (+h[0] ? '' : ' e') + '" data-k="' + k + '" data-i="' + i + '" aria-label="' + esc(c.name) + ' ' + (i + 1) + '홀 파" value="' + (+h[0] || '') + '"' + (off || (lk && +h[0]) ? ' disabled' : '') + '></td><td><input type="text" inputmode="decimal" maxlength="5" class="mum' + (+h[1] ? '' : ' e') + '" data-k="' + k + '" data-i="' + i + '" aria-label="' + esc(c.name) + ' ' + (i + 1) + '홀 거리" value="' + (+h[1] ? LZ.fmtM(h[1]) : '') + '"' + (off || (lk && +h[1]) ? ' disabled' : '') + '></td>'; }).join('') + '</tr>';
    }
    root.innerHTML = LZ.hdr('파 · 거리 한 번에', { back: true }) + '<div class="wrap mu9" style="--mc:' + cs.length + '">' + head +
      '<table class="mut9"><thead><tr><th scope="col">홀</th>' + cs.map(function () { return '<th scope="col">파</th><th scope="col">거리</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table><div class="mus9" id="muSt" aria-live="polite"></div></div>';
  }
  var MUQ = Promise.resolve();
  function muSave(k, i) {
    var d = MU.list[k]; if (!d) return; var pe = $('.mup[data-k="' + k + '"][data-i="' + i + '"]'), me = $('.mum[data-k="' + k + '"][data-i="' + i + '"]'); if (!pe || !me) return;
    var par = +pe.value || 0, m = LZ.r1(parseFloat(String(me.value).replace(/[^0-9.]/g, ''))) || 0, h = d.course.holes[i] || [0, 0];
    if (par && (par < 3 || par > 5)) { pe.value = ''; pe.classList.add('e'); LZ.toast('파는 3 · 4 · 5 가운데 하나예요', 2500); return; }
    if (!(m >= 0 && m <= 999.9)) { me.value = ''; LZ.toast('거리는 0.1~999.9m로 넣어 주세요', 2500); return; }
    pe.classList.toggle('e', !par); me.classList.toggle('e', !m);
    if (!par || (par === (+h[0] || 0) && m === (+h[1] || 0))) return;   /* 파가 있어야 저장해요(거리만 먼저 적어 두면 파를 넣을 때 같이 저장) */
    var st = $('#muSt'); if (st) st.textContent = '저장 중…';
    MUQ = MUQ.then(async function () {
      try { var r = await LZ.api('holeSet', { id: d.course.id, i: i, par: par, m: m }, { quiet: 1 }); d.course = Object.assign(d.course, r.course); MU.n++; var s2 = $('#muSt'); if (s2) s2.textContent = '저장했어요 · ' + MU.n + '칸'; }
      catch (e) { if (e.code === 'net' || e.code === 'server' || e.code === 'busy') { LZ.queue.push('holeSet', { id: d.course.id, i: i, par: par, m: m }); d.course.holes[i] = [par, m]; var s3 = $('#muSt'); if (s3) s3.textContent = '신호가 약해서 휴대폰에 먼저 저장했어요'; } else { LZ.toast(LZ.errText(e), 4000); var s4 = $('#muSt'); if (s4) s4.textContent = ''; } }
      LZ.cacheSet('courses2', null); CUR.id = ''; CUR.key = '';
    });
  }
  LZ.screens.multi = {
    tab: 'courses',
    show: async function (p, root, alive) {
      var ids = (p.ids || []).slice(0, 3);
      if (!MU || MU.key !== ids.join(',')) { root.innerHTML = LZ.hdr('파 · 거리 한 번에', { back: true }) + LZ.skeleton(6); var list = []; for (var k = 0; k < ids.length; k++) { try { list.push(fixRecs(await LZ.api('course', { id: ids[k] }))); } catch (e) { /* 지워진 코스는 건너뜀 */ } } if (!alive()) return; MU = { key: ids.join(','), list: list, n: 0 }; }
      if (!MU.list.length) { root.innerHTML = LZ.hdr('파 · 거리 한 번에', { back: true }) + '<div class="wrap"><div class="empty">코스를 골라 주세요.</div><button type="button" class="btn" data-act="muSlot" data-v="0">코스 고르기</button></div>'; return; }
      muPaint(root);
      if (!root._mu9) { root._mu9 = 1; root.addEventListener('change', function (e) { var t = e.target; if (LZ.cur().name !== 'multi' || !t || !t.dataset || t.dataset.k === undefined) return; muSave(+t.dataset.k, +t.dataset.i); }); root.addEventListener('input', function (e) { var t = e.target; if (LZ.cur().name !== 'multi' || !t.classList || !t.classList.contains('mup')) return; t.value = t.value.replace(/[^345]/g, ''); if (t.value) { var m2 = $('.mum[data-k="' + t.dataset.k + '"][data-i="' + t.dataset.i + '"]'); if (m2 && !m2.value) m2.focus(); } }); }
    }
  };
  LZ.act.muSlot = async function (el, k) {
    k = +k; var r; try { r = LZ.cacheGet('courses2'); if (!r || !r.courses) r = await LZ.api('courses', {}); } catch (e) { LZ.toast(LZ.errText(e), 4000); return; }
    var have = MU ? MU.list.map(function (d) { return d.course.id; }) : [], cs = (r.courses || []).filter(function (c) { return (c.my === undefined || c.my) && have.indexOf(c.id) < 0; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ko'); });
    LZ.sheet('<h2>' + (MU && MU.list[k] ? '코스 바꾸기' : '코스 더하기') + '</h2><label class="srch9 big9s">' + LZ.ic('search') + '<input type="search" id="muQ" placeholder="코스 찾기 · 초성도 돼요" aria-label="코스 찾기"></label>' + (MU && MU.list[k] && MU.list.length > 1 ? '<button type="button" class="opt red" data-act="muPick" data-v=\'' + esc(JSON.stringify({ k: k, id: '' })) + '\'><b>이 코스 빼기</b></button>' : '') +
      '<div class="cbk9" id="muL">' + cs.map(function (c) { return '<button type="button" class="opt" data-nm="' + esc(String(c.name).toLowerCase()) + '" data-cho="' + esc(cho9(c.name)) + '" data-act="muPick" data-v=\'' + esc(JSON.stringify({ k: k, id: c.id })) + '\'><b>' + esc(c.name) + '</b><span>파 · 거리 ' + (c.infoN || 0) + '/' + (c.n || nOf(c)) + '</span></button>'; }).join('') + '</div>');
    LZ.pickFilter('#muQ', '#muL');
  };
  LZ.act.muPick = function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v, ids = MU ? MU.list.map(function (d) { return d.course.id; }) : []; if (o.id) ids[o.k] = o.id; else ids.splice(o.k, 1); LZ.closeSheet(); LZ.go('multi', { ids: ids.filter(Boolean).slice(0, 3) }, { replace: true }); };
  /** 창 안 목록을 이름 · 초성으로 거르기(보낼 코스 · 코스 더하기) */
  LZ.cho9 = function (t) { return cho9(t); };
  LZ.pickFilter = function (qSel, lSel) { var q = $(qSel), l = $(lSel); if (!q || !l) return; q.addEventListener('input', function () { var v = q.value.toLowerCase().replace(/\s+/g, ''), ch = /^[ㄱ-ㅎ]+$/.test(v); $$('.opt', l).forEach(function (b) { b.hidden = !!v && (ch ? (b.dataset.cho || '').indexOf(v) < 0 : (b.dataset.nm || '').indexOf(v) < 0); }); }); };
  LZ.act.cSelSend = function () { var ids = Object.keys(SEL || {}); if (!ids.length) return; LZ.sendSheet(ids, '코스 ' + ids.length + '개'); };
  /* v9.23 보내기 한 곳: 회원에게 · 카카오톡으로 · 그림으로 */
  var SND = null;
  LZ.sendSheet = function (ids, name) {
    SND = { ids: ids, name: name || '' };
    LZ.sheet('<h2>보내기</h2><p class="muted" style="margin-top:0">' + esc(name || '') + '</p><div class="snd9">' +
      '<button type="button" data-act="sndGo" data-v="mem"><b>회원에게</b><span>같은 클럽 회원 · 클럽 전체</span></button>' +
      '<button type="button" class="kk" data-act="sndGo" data-v="kakao"><b>카카오톡으로</b><span>링크 · 받은 분이 눌러서 담아요</span></button>' +
      '<button type="button" data-act="sndGo" data-v="img"><b>그림으로</b><span>수첩 표를 사진 한 장으로</span></button></div>');
  };
  LZ.act.sndGo = function (el, k) {
    var o = SND; LZ.closeSheet(); if (!o) return;
    if (k === 'mem') { SEL = null; LZ.go('giftSend', o.ids.length > 1 ? { ids: o.ids, name: o.name } : { id: o.ids[0], name: o.name }); }
    else if (k === 'kakao') { if (LZ.giftLink) LZ.giftLink(o.ids); }
    else imgSend(o.ids);
  };
  LZ.act.cSendOpen = function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet(); LZ.sendSheet([o.id], o.name); };
  LZ.act.cSelImg = function () { var ids = Object.keys(SEL || {}); if (ids.length) imgSend(ids); };
  LZ.act.cRowMenu = function (el, v) {
    var o = typeof v === 'string' ? JSON.parse(v) : v, p = esc(JSON.stringify(o));
    LZ.sheet('<h2>' + esc(o.name) + '</h2>' +
      '<button type="button" class="opt" data-act="cRowGo" data-v=\'' + esc(JSON.stringify({ k: 'edit', id: o.id })) + '\'><b>코스 정보 고치기</b><span>이름 · 파 · 거리</span></button>' +
      '<button type="button" class="opt" data-act="cSendOpen" data-v=\'' + esc(JSON.stringify({ id: o.id, name: o.name })) + '\'><b>보내기</b><span>회원 · 카카오톡 · 그림</span></button>' +
      '<button type="button" class="opt red" data-act="cDrop" data-v=\'' + p + '\'><b>코스 지우기</b><span>내 기록까지 지워요</span></button>');
  };
  LZ.act.cRowGo = function (el, v) { var o = typeof v === 'string' ? JSON.parse(v) : v; LZ.closeSheet(); if (o.k === 'edit') LZ.go('holes', { id: o.id, edit: 1 }); else if (o.k === 'send') LZ.go('giftSend', { id: o.id, name: o.name }); else imgSend([o.id]); };
  /** 코스 여럿의 수첩 그림을 한 번에(그림만 · 글은 안 붙여요) */
  async function imgSend(ids) {
    var files = [], k = 0;
    try {
      for (k = 0; k < ids.length && k < 10; k++) { LZ.busy(true, '그림 만드는 중 ' + (k + 1) + ' / ' + Math.min(10, ids.length)); var d = await LZ.api('course', { id: ids[k] }); var blob = await tableImage(d); if (blob) files.push(imgFile(blob, ids[k])); }
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 4500); return; }
    LZ.busy(false); if (!files.length) { LZ.toast('그림을 만들지 못했어요', 3500); return; }
    if (ids.length > 10) LZ.toast('그림은 한 번에 10장까지 보내요', 3500);
    imgOut(files, files.length > 1 ? '' : (CL && CL.courses ? ((CL.courses.filter(function (c) { return c.id === ids[0]; })[0] || {}).name || '') : ''));
  }
  LZ.imgSend = imgSend;
  /* 정렬 창: 보기(전체 · 완료 · 기록 중 · 안 함) + 정렬 하나로 */
  LZ.act.cSort = function () {
    var cur = store.get('lz.csort') || 'new', flt = store.get('lz.cflt') || 'all';
    LZ.sheet('<h2>정렬</h2>' +
      SORTS.map(function (x) { return '<button type="button" class="opt ' + (cur === x[0] ? 'on' : '') + '" data-act="cSortSet" data-v="' + x[0] + '"><b>' + x[1] + '</b>' + (cur === x[0] ? '<span>' + LZ.ic('check') + ' 지금</span>' : '') + '</button>'; }).join(''));
  };
  LZ.act.cFltSet = function (el, v) { store.set('lz.cflt', v); LZ.closeSheet(); LZ.redraw(); };
  LZ.act.cNoReg = function () { LZ.toast('코스 등록은 이용 중인 회원님이 할 수 있어요', 3500); };
  LZ.act.openC = function (el, id) { LZ.go('holes', { id: id }); };
  LZ.act.cFlt = function (el, v) { store.set('lz.cflt', v); LZ.redraw(); };
  var CQ_OPEN = false;
  /* 🔍: 다시 그리지 않고 찾기 칸만 열고 닫아요(누른 그 순간에 글자판이 뜨게) */
  LZ.act.cSrch = function (el) {
    var box = $('.csrch'), on = !box; CQ_OPEN = on; el.setAttribute('aria-expanded', on ? 'true' : 'false'); el.classList.toggle('on', on);
    if (!on) { box.parentNode.removeChild(box); store.set('lz.cq', ''); $$('.ccard').forEach(function (b) { b.hidden = false; }); return; }
    var w = document.createElement('div'); w.className = 'csrch'; w.innerHTML = '<input type="search" id="cq" placeholder="코스 이름" aria-label="코스 이름 찾기">';
    var at = $('.csort2'); at.parentNode.insertBefore(w, at.nextSibling);
    var cq = $('#cq'); cq.addEventListener('input', function () { var v = cq.value.toLowerCase(); store.set('lz.cq', cq.value); $$('.ccard').forEach(function (b) { b.hidden = !!v && b.querySelector('.ct b').textContent.toLowerCase().indexOf(v) < 0; }); }); cq.focus();
  };
  LZ.act.cSortSet = function (el, v) { var cur = store.get('lz.csort') || 'name'; if (cur === v) store.set('lz.cdir', store.get('lz.cdir') === '-1' ? '1' : '-1'); else { store.set('lz.cdir', v === 'name' ? '1' : '-1'); store.set('lz.csort', v); store.set('lz.cdir', v === 'name' ? '1' : '-1'); } LZ.closeSheet(); LZ.redraw(); };
  /* 코스마다 자물쇠: 공개 ↔ 비공개 */
  async function setPub(cid, pub) {
    var r = await LZ.api('coursePub', { id: cid, pub: pub ? 1 : 0 });
    if (CL) CL.courses.forEach(function (c) { if (c.id === cid) c.pub = r.pub; });
    if (CUR.d && CUR.id === cid) CUR.d.pub = r.pub;
    LZ.toast(r.pub ? '이 코스 기록을 클럽 회원님이 볼 수 있어요' : '이 코스 기록을 숨겼어요 · 클럽 평균에도 안 들어가요', 3500);
    return r.pub;
  }
  LZ.act.cPub = async function (el, cid) { var c = CL && CL.courses.filter(function (x) { return x.id === cid; })[0]; await setPub(cid, !(c ? c.pub : 1)); if (CL) LZ.cacheSet('courses2', CL); LZ.redraw(); };

  /* ═════════ v8 공통: 끊어가기·주의(코스에 하나) · 한 격자 줄 ═════════ */
  var OFF9 = 0, OFFC = '';   // v9.19 플레이: 오늘 전체 높게 · 낮게 보기(보기만 · 적은 값은 그대로)
  var SIMPLE = true;   // v9.8 코스 전체 · 홀별 특이사항만 남기고 끊어치기 · 주의하기 · 막대 그림은 쉬어요
  function layAt(c, i) { if (SIMPLE) return 0; var L = +((c.lay || [])[i]) || 0, hm = +(c.holes[i] && c.holes[i][1]) || 0; return L > 0 && L < hm ? L : 0; }
  /** v9 두 번째 끊는 거리(세 번에 나눠 칠 때만) */
  function lay2At(c, i) { var L = layAt(c, i), M = +((c.lay2 || [])[i]) || 0, hm = +(c.holes[i] && c.holes[i][1]) || 0; return L && M > 0 && L + M < hm ? M : 0; }
  /** 이 홀을 몇 번에 나눠 쳐요: 1 · 2 · 3 */
  function nSh(c, i) { return layAt(c, i) ? (lay2At(c, i) ? 3 : 2) : 1; }
  var SHN = ['1st', '2nd', '3rd'];
  function shotOf(r, k) { return k === 2 ? r.s3 : k === 1 ? r.s2 : r; }
  /** 파 합계 점검: 9홀 = 파3 넷 · 파4 넷 · 파5 하나(33타). 다 넣은 구간만 봐요 */
  function parWarn(c) {
    var n = c.stage === 'done' ? 18 : 9, ps = c.holes.slice(0, n).map(function (h) { return +(h && h[0]) || 0; });
    var half = function (a, b) { var x = ps.slice(a, b); if (x.some(function (p) { return !p; })) return null; var o = { sum: 0, c: { 3: 0, 4: 0, 5: 0 } }; x.forEach(function (p) { o.sum += p; if (o.c[p] !== undefined) o.c[p]++; }); return o; };
    var F = half(0, 9), B = n === 18 ? half(9, 18) : null, std = { 3: 4, 4: 4, 5: 1 };
    var say = function (o, k) { var out = []; [3, 4, 5].forEach(function (p) { var d = o.c[p] - std[p] * k; if (d) out.push('파' + p + (d > 0 ? ' ' + d + '개 많음' : ' ' + (-d) + '개 적음')); }); return out.join(' · '); };
    var parts = [];
    if (F && B) { if (F.sum + B.sum === 66) return null; var T = { sum: F.sum + B.sum, c: { 3: F.c[3] + B.c[3], 4: F.c[4] + B.c[4], 5: F.c[5] + B.c[5] } }; parts.push('전체 ' + T.sum + '타(기준 66) · ' + say(T, 2)); if (F.sum !== 33) parts.push('전반 ' + F.sum + '타(기준 33) · ' + say(F, 1)); if (B.sum !== 33) parts.push('후반 ' + B.sum + '타(기준 33) · ' + say(B, 1)); }
    else if (F && F.sum !== 33) parts.push('전반 ' + F.sum + '타(기준 33) · ' + say(F, 1));
    else if (B && B.sum !== 33) parts.push('후반 ' + B.sum + '타(기준 33) · ' + say(B, 1));
    return parts.length ? { lines: parts, short: parts[0] } : null;
  }
  /** 5 · 6. 거리 합계: 전반 · 후반 · 전장 · 파5 가장 긴 홀 */
  function lenOf(c) {
    var n = c.stage === 'done' ? 18 : 9, f = 0, b = 0, k = 0, p5 = 0, p5h = -1;
    for (var i = 0; i < n; i++) { var h = c.holes[i] || [0, 0], m = +h[1] || 0; if (m > 0) { k++; if (i < 9) f += m; else b += m; if (+h[0] === 5 && m > p5) { p5 = m; p5h = i; } } }
    return { f: LZ.r1(f), b: LZ.r1(b), t: LZ.r1(f + b), k: k, n: n, p5: p5, p5h: p5h };
  }
  function lenTxt(c, long) {
    var L = lenOf(c); if (!L.k) return '';
    var nf = function (x) { return Number(x).toLocaleString('ko-KR'); };
    return '전장 ' + nf(L.t) + 'm' + (L.k < L.n ? '(' + L.k + '홀 합)' : '') + (L.n === 18 && (long || L.k === 18) ? ' · 전반 ' + nf(L.f) + ' · 후반 ' + nf(L.b) : '') + (L.p5 ? ' · 파5 최장 ' + nf(L.p5) + 'm' + (long ? '(' + (L.p5h + 1) + '홀)' : '') : '');
  }
  function hasDist(c, i) { return +(c.holes[i] && c.holes[i][1]) > 0; }
  function slAt(c, i) { if (SIMPLE) return ''; var s = (c.slope || [])[i]; return s === 'up' || s === 'down' ? s : ''; }
  /** v9 주의하기 · 조심하기(코스에 하나, 홀마다) */
  function caAt(c, i) { var x = SIMPLE ? { u: [], d: [], z: [], ut: '', dt: '', zt: '' } : (c.ca || [])[i]; if (!x || typeof x !== 'object') { var sl = slAt(c, i); x = { u: sl === 'up' ? ['오르막'] : [], d: sl === 'down' ? ['내리막'] : [], z: [], ut: '', dt: '', zt: '' }; } x.u = x.u || []; x.d = x.d || []; x.z = x.z || []; return x; }
  function caParts(c, i) { var x = caAt(c, i); return { u: x.u.concat(x.ut ? [x.ut] : []), d: x.d.concat(x.dt ? [x.dt] : []), z: x.z.concat(x.zt ? [x.zt] : []) }; }
  function caN(c, i) { var p = caParts(c, i); return p.u.length + p.d.length + p.z.length; }
  /** 주의 · 조심 낱말을 모두 한 번에(“외 2” 없이) — 바로 아래에 기록이 붙어요 */
  function caTags(c, i) { var p = caParts(c, i), t = function (a, cls, ar) { return a.map(function (w) { return '<span class="cat ' + cls + '">' + ar + ' ' + esc(w) + '</span>'; }).join(''); }; var h = t(p.u, 'u', '↑') + t(p.d, 'd', '↓') + t(p.z, 'z', '⚠'); return h ? '<div class="catags">' + h + '</div>' : ''; }
  LZ.lay2At = lay2At; LZ.nSh = nSh; LZ.caAt = caAt;
  function shotDist(c, i, k) { var hm = +c.holes[i][1], L = layAt(c, i), M = lay2At(c, i); if (!L) return hm; if (!k) return L; if (M) return k === 1 ? M : LZ.r1(hm - L - M); return LZ.r1(hm - L); }
  function baseOf(c, i, k, v) { if (!hasDist(c, i)) return 17; return LZ.sugOf(shotDist(c, i, k), v.g, v.h); }
  LZ.layAt = layAt; LZ.slAt = slAt;
  function bar9(v, cls) { if (SIMPLE) return ''; var b = LZ.bsParts(v); return '<span class="bar9 ' + (cls || '') + '" aria-hidden="true"><span class="bl">' + b.lo + '</span><span class="bt"><i style="left:' + b.pos + '%"></i></span><span class="bh">' + b.hi + '</span></span>'; }
  /** 기준과 차이: 1 이내 ● · 주의가 있으면 "크게 +1.5"(설명된 차이) · 없으면 ▲▼ */
  function dTxt(p, s, sl) { if (SIMPLE) return ''; var d = LZ.dvOf(p, s); if (!d) return '<span class="okd" aria-label="기준과 1 이내">●</span>'; return '<span class="dvt">' + (sl ? (sl === 'up' ? '크게 ' : '작게 ') + (d > 0 ? '+' : '−') : (d > 0 ? '▲' : '▼')) + LZ.fmtP(Math.abs(d)) + '</span>'; }
  function slTag(sl) { return sl === 'up' ? '↑ 강하게' : sl === 'down' ? '↓ 약하게' : '없음'; }
  function distH(c, i) { if (!hasDist(c, i)) return '<span class="dm none">거리 –</span>'; var sl = slAt(c, i); return '<span class="dm' + (sl ? ' ' + (sl === 'up' ? 'up' : 'dn') : '') + '">' + LZ.fmtM(c.holes[i][1]) + 'm' + (sl ? (sl === 'up' ? '↑' : '↓') : '') + '</span>'; }
  /** 참고 글: **낱말** 은 굵게, 자주 쓰는 낱말은 저절로 굵게 */
  var KWS = /(오르막|내리막|맞바람|뒷바람|바람|OB|벙커|해저드|그린|나무|벽|세게|약하게|크게|작게|반 칸|한 칸|두 칸)/g;
  function hiNote(t) { return String(t || '').split('**').map(function (x, k) { return k % 2 ? '<b>' + esc(x) + '</b>' : esc(x).replace(KWS, '<b>$1</b>'); }).join(''); }
  LZ.hiNote = hiNote;
  function cmpTxt(lr, p) { return LZ.lrPlain({ d: lr < 0 ? 'L' : 'R', n: Math.abs(lr) }) + ' · ' + LZ.bsTxt(p); }
  function lrOf(x) { return (x.d === 'L' ? -1 : 1) * (x.n | 0); }
  function shotVals(rec, shot, base, sl, v) {
    if (!shot) return { dir: '아직 없음', bs: LZ.bsTxt(base), v: base, dim: 1, ref: '기준 ' + LZ.bsTxt(base), bar: bar9(base, 'c-bar') };
    var mv = LZ.conv(shot.p, rec.g, rec.h, v.g, v.h);
    return { dir: esc(LZ.refTxt(shot)) + ' ' + LZ.lrTxt(shot), bs: LZ.bsTxt(mv), v: mv, ref: '기준 ' + LZ.bsTxt(base) + ' ' + dTxt(mv, base, sl), bar: bar9(mv, 'c-bar') };
  }
  function cells(x, cmp) {
    return '<span class="g3 l1 c-dir' + (x.dim ? ' dimx' : '') + '"><span class="fit3">' + x.dir + '</span></span><span class="g4 l1 c-bs' + (x.dim ? ' dimx' : '') + '" data-bs="' + x.v + '">' + x.bs + '</span>' +
      '<span class="g3 l2 c-ref"><span class="fit3">' + x.ref + '</span></span><span class="g4 l2">' + x.bar + '</span>' + (cmp ? '<span class="g34 l3 c-cmp">' + cmp + '</span>' : '');
  }
  /** 비교 줄(클럽 평균·회원): { one: 한 번에 홀 글, s: [1st 글, 2nd 글], all: 끊어 홀인데 다른 쪽이 한 번에 친 경우 글 } */
  function cmpOf(d, i, v, mode) {
    if (mode === 'off') return null;
    var c = d.course, L = layAt(c, i), tk = function (t) { return '<span class="tk" data-act="cmpTake" data-v="' + i + '" role="button" tabindex="0" aria-label="' + (i + 1) + '홀에 담기">' + t + '</span>'; };
    if (mode === 'avg') {
      var a = d.avg && d.avg[i], nm = '클럽 평균', one = a && !a.none ? nm + ' ' + cmpTxt(a.lr, LZ.sugOf(a.m, v.g, v.h)) : '';
      if (!L) return { one: one ? tk(one) : nm + ' 없음' };
      if (nSh(c, i) === 3) return { all: nm + ' · 세 번 끊는 홀은 평균이 없어요' };
      if (a && a.s) return { s: [tk(nm + ' ' + cmpTxt(a.s[0].lr, LZ.sugOf(a.s[0].m, v.g, v.h))), tk(nm + ' ' + cmpTxt(a.s[1].lr, LZ.sugOf(a.s[1].m, v.g, v.h)))] };
      return { all: one ? tk(nm + ' · 한 번에 ' + cmpTxt(a.lr, LZ.sugOf(a.m, v.g, v.h))) : nm + ' 없음' };
    }
    var pk = d.pick, o = pk && pk.recs[i], nk = pk ? pk.nick : '클럽 회원';
    if (!o || !o.r) return L ? { all: pk ? esc(nk) + ' 기록 없음' : '공개한 회원 없음' } : { one: pk ? esc(nk) + ' 기록 없음' : '공개한 회원 없음' };
    var p1 = LZ.conv(o.p, o.g, o.h, v.g, v.h);
    if (!L) return { one: tk(esc(nk) + ' ' + cmpTxt(lrOf(o), p1)) };
    if (o.s2 && (nSh(c, i) === 3) === !!o.s3) return { s: [tk(esc(nk) + ' ' + cmpTxt(lrOf(o), p1)), tk(esc(nk) + ' ' + cmpTxt(lrOf(o.s2), LZ.conv(o.s2.p, o.g, o.h, v.g, v.h)))].concat(o.s3 ? [tk(esc(nk) + ' ' + cmpTxt(lrOf(o.s3), LZ.conv(o.s3.p, o.g, o.h, v.g, v.h)))] : []) };
    return { all: tk(esc(nk) + ' · 한 번에 ' + cmpTxt(lrOf(o), p1)) };
  }
  /** 홀 한 칸(코스·쉬는/끝 화면 같은 모양): 홀 | 거리·파 | 방향·좌우 / 기준 | 볼스피드 / 막대, 끊어 홀은 1st(모래)·2nd(민트) 줄 */
  function recBox(c, i, k, r, x, v, sl, cm, lay) {
    var base = baseOf(c, i, k, v), lab = lay ? '<span class="shb">' + SHN[k] + '</span> ' + LZ.fmtM(shotDist(c, i, k)) + 'm · ' : '';
    if (!x) return '<div class="rec9' + (lay ? ' s' + (k + 1) : '') + ' e"><div class="l"><small>' + lab + '아직 없음</small><span class="lr0">–</span>' + (SIMPLE ? '' : '<small>기준 ' + LZ.bsTxt(base) + '</small>') + '</div><b class="bs">' + LZ.bsTxt(base) + '</b>' + (cm ? '<div class="cm">' + cm + '</div>' : '') + '</div>';
    var mv = LZ.conv(x.p, r.g, r.h, v.g, v.h);
    return '<div class="rec9' + (lay ? ' s' + (k + 1) : '') + '"><div class="l"><small>' + lab + esc(LZ.refTxt(x)) + '</small><span class="lr">' + LZ.lrTxt(x) + '</span>' + (SIMPLE ? '' : '<small>기준 ' + LZ.bsTxt(base) + ' ' + dTxt(mv, base, sl) + '</small>') + '</div><b class="bs" data-bs="' + mv + '">' + LZ.bsTxt(mv) + '</b>' + (cm ? '<div class="cm">' + cm + '</div>' : '') + '</div>';
  }
  function holeRow(d, i, v, mode, o) {
    o = o || {};
    var c = d.course, h = c.holes[i], r = d.mine[i], L = layAt(c, i), ns = nSh(c, i), sl = slAt(c, i), ed = !o.ro && EDIT === c.id, cm = cmpOf(d, i, v, mode) || {};
    var act = ' data-act="' + (o.act || 'hHole') + '" data-v="' + i + '" role="button" tabindex="0"';
    var nt = SIMPLE ? '' : r.r && r.o ? '<span class="ntb" role="button" tabindex="0" data-act="cNote" data-v="' + i + '" aria-expanded="' + (NOTE === i) + '" aria-label="' + (i + 1) + '홀 메모 ' + (NOTE === i ? '닫기' : '보기') + '">' + LZ.ic('notef', 'nt') + '</span>' : '';
    var head = '<div class="hh9"' + act + ' aria-label="' + (i + 1) + '홀 플레이">' + LZ.hn9(i + 1) + '<span class="hm">' + LZ.parMk(h[0]) + ' · ' + distH(c, i) + (L ? ' · <span class="cutn">끊어치기 ' + ns + '번</span>' : '') + '</span>' + nt + '</div>';
    var edr = ed ? '<div class="edch"><button type="button" class="lchip' + (L ? ' on' : '') + '" data-act="cLay" data-v="' + i + '">끊어치기 · ' + (L ? ns + '번' : '없음') + ' ▾</button><button type="button" class="lchip' + (caN(c, i) ? ' on' : '') + '" data-act="cSlope" data-v="' + i + '">주의 · ' + (caN(c, i) ? caN(c, i) + '개' : '없음') + ' ▾</button></div>' : '';
    var extra = (o.note ? '<div class="cnote">' + o.note + '</div>' : '') + (r.chg && !o.ro && !SIMPLE ? '<div class="cnote chg">기준 바뀜 · 예전 값은 플레이 › 메모 ▾</div>' : '') + ((SIMPLE || NOTE === i) && r.o ? '<div class="cnote open hn9t">' + noteLines(r.o).map(lineHtml).join('<br>') + '</div>' : '');
    var body;
    if (!hasDist(c, i) && !r.r) body = '<div class="rec9 none"' + act + '>아직 기록이 없어요 · 눌러서 적기</div>';
    else if (!L) body = '<div' + act + '>' + recBox(c, i, 0, r, r.r ? r : null, v, sl, cm.one || '', false) + '</div>';
    else { body = '<div class="subs9"' + act + '>'; var s3 = cm.s || []; for (var k = 0; k < ns; k++) body += recBox(c, i, k, r, r.r ? shotOf(r, k) : null, v, sl, s3[k] || '', true); body += (cm.all ? '<div class="cm">' + cm.all + '</div>' : '') + '</div>'; }
    return '<div class="hb9' + (r.r ? '' : ' e') + '">' + head + caTags(c, i) + edr + body + extra + '</div>';
  }

  /* ═════════ 코스 화면(v8) ═════════ */
  var EDIT = '', NOTE = -1;
  function fixRecs(d) { if (!d.mine || !d.mine.length) d.mine = []; for (var i = 0; i < 18; i++) d.mine[i] = d.mine[i] || emptyRec(); if (!d.authors) d.authors = []; if (!d.clubs) d.clubs = []; if (!d.cmp) d.cmp = { id: '', name: '', n: 0 }; if (d.pub === undefined) d.pub = 1; if (d.course) { ['lay', 'slope', 'lay2', 'ca', 'hEd'].forEach(function (k) { if (!d.course[k]) d.course[k] = []; }); } return d; }
  var BGN = 0, BGQ = Promise.resolve();   /* v9.28.1 뒤에서 저장 중인 홀 수 · 차례대로 보내는 줄 */
  async function loadCourse(id, force, soft) {
    var who = store.get('lz.who.' + id) || '', cmp = store.get('lz.cmpBr') || '', key = id + '|' + cmp + '|' + who;
    if (!force && CUR.key === key && CUR.d) {
      var age = Date.now() - CUR.at; if (age < 120000) return CUR.d;
      if (soft && age < 6 * 3600000) {   /* v9.28.1 플레이: 가진 것으로 바로 그리고, 뒤에서 새로 받아요(그 사이 저장한 것이 없을 때만 바꿈) */
        if (!CUR.bg && !BGN) { CUR.bg = 1; var k0 = key, w0 = LZ.wseq || 0; LZ.api('course', { id: id, who: who, cmp: cmp }, { quiet: 1 }).then(function (x) { if (CUR.key !== k0) return; if (!BGN && (LZ.wseq || 0) === w0 && !(ED && ED.dirty)) { CUR = { id: id, d: fixRecs(x), at: Date.now(), key: k0 }; } else { CUR.bg = 0; CUR.at = Date.now() - 100000; } }).catch(function () { if (CUR.key === k0) CUR.bg = 0; }); }
        return CUR.d;
      }
    }
    var d = fixRecs(await LZ.api('course', { id: id, who: who, cmp: cmp }));
    CUR = { id: id, d: d, at: Date.now(), key: key }; S.unit = d.unit || S.unit;
    return d;
  }
  LZ.loadCourse = loadCourse;
  /** 오늘 칠 기준(게임 모드·센서 탄도) — 코스마다 기억. 처음엔 기록 기준 */
  function viewOf(d) {
    var v = store.get('lz.view.' + d.course.id), m = d.mode || { g: 'p', h: 'm' };
    if (v) { var a = v.split('|'); if (LZ.MODE[a[0]] && LZ.HL[a[1]]) return { g: a[0], h: a[1] }; }
    return { g: m.g, h: m.h };
  }
  /** 기록 기준: 이 코스에 처음 기록할 때 정해짐(아직 없으면 오늘 칠 기준으로 적힘) */
  function basisOf(d) { return d.mode || viewOf(d); }
  /** v8 비교는 기본 끔 */
  function cmpMode(d) { return 'off';   /* v9.17 비교하기는 없앴어요 */ var m = store.get('lz.cmpMode') || 'off'; return /^(avg|mem|off)$/.test(m) ? m : 'off'; }
  function playAt(d) {
    var n = nOf(d.course), v = parseInt(store.get('lz.playAt.' + d.course.id), 10);
    if (v > 0 && v < n) return v;
    var f = d.mine.slice(0, n).filter(function (r) { return r.r; }).length; if (f > 0 && f < n) for (var i = 0; i < n; i++) if (!d.mine[i].r) return i;
    return 0;
  }
  function coursePage(d) {
    var c = d.course, v = viewOf(d), bm = basisOf(d), n = nOf(c), start = playAt(d), mode = cmpMode(d);
    var diff = v.g !== bm.g || v.h !== bm.h, filled = d.mine.slice(0, n).filter(function (r) { return r.r; }).length, ed = EDIT === c.id;
    var cmpName = mode === 'avg' ? '클럽 평균' : mode === 'mem' ? (d.pick ? d.pick.nick : '클럽 회원') : '끔';
    var empt = 0; if (mode === 'mem' && d.pick) d.pick.recs.forEach(function (r, i) { if (i < n && r.r && !d.mine[i].r) empt++; });
    var half = n === 18 && store.get('lz.half2.' + c.id) === 'b' ? 'b' : 'f', A = '', nn = nineNames(c);   // 9.11 수첩 표: 9홀씩
    for (var i = (half === 'b' ? 9 : 0), e9 = Math.min(n, half === 'b' ? 18 : 9); i < e9; i++) A += tRow(d, i, v, mode);
    var more = '<button type="button" class="tb" data-act="cMore" aria-label="더보기" title="더보기">' + LZ.ic('more') + '</button>';
    var colh = '<div class="colh9"><span>홀</span><span>방향 · 좌우</span><span>볼스피드</span></div>';
    return LZ.hdr('코스', { back: true, btns: more }) + '<div class="wrap cpage cpage9 ntp9">' +
      '<h1 class="ct9 ctn9">' + esc(c.name) + '</h1>' + stdLine(c) +
      (function (w) { return w ? '<div class="parw9" role="alert"><b>파 합계가 기준과 달라요</b>' + w.lines.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : ''; })(parWarn(c)) +
      '<button type="button" class="nr9 co cn9c' + (d.cnote ? ' on' : '') + '" data-act="plCnote"><span class="k">코스</span><span class="v">' + (d.cnote ? hiNote(d.cnote) : '<em>코스 전체 특이사항</em>') + '</span>' + LZ.ic(d.cnote ? 'edit' : 'plus') + '</button>' +
      (c.stage === 'front' && (c.mineReg || S.user.kind === 'admin') ? '<button type="button" class="btn g" data-go="reg" data-p=\'' + esc(JSON.stringify({ id: c.id, half: 1, name: c.name })) + '\'>후반 9홀 등록 마치기 ›</button>' : '') +
      '' +
      (diff ? '<p class="fn9">기록은 ' + LZ.modeTxt(bm) + '로 적었어요 · 지금은 ' + LZ.modeTxt(v) + '로 바꿔 보여요</p>' : '') +
      (empt ? '<div class="imp9"><div><small>클럽 회원 기록 담기</small><b>' + LZ.nimE(d.pick.nick) + ' · 빈 홀 ' + empt + '개</b></div><button type="button" class="btn" data-act="importAll">담기</button></div>' : '') +
      (ed ? '<div class="edbar"><div><b>끊어치기 · 주의 고치는 중</b><span>홀마다 [끊어치기 ▾] · [주의 ▾] · 코스에 하나 · 포인트 없음</span></div><button type="button" class="btn" data-act="cEdit" data-v="0">완료</button></div>' : '') +
      '<div class="cbtn9"><button type="button" class="btn" data-act="hPlay" data-v="' + start + '">' + (start > 0 ? '이어서 플레이 · ' + (start > 8 ? '후반 ' + (start - 8) : start + 1) + '홀' : '플레이 시작') + '</button>' + (n === 18 ? '<button type="button" class="btn g" data-act="hPlay" data-v="9">후반부터</button>' : '') + '</div>' +
      (n === 18 ? '<div class="seg sgw nine9" role="group" aria-label="9홀 고르기">' + [['f', nn[0], '전반'], ['b', nn[1], '후반']].map(function (x) { return '<button type="button" class="' + (half === x[0] ? 'on' : '') + '" data-act="hHalf" data-v="' + x[0] + '" aria-pressed="' + (half === x[0]) + '">' + esc(x[1]) + (x[1] !== x[2] ? ' <small>' + x[2] + '</small>' : '') + '</button>'; }).join('') + '</div>' : '') +
      '<table class="nt9"><thead><tr><th>홀</th><th>파</th><th class="l">방향 · 특이사항</th><th>볼스피드</th></tr></thead><tbody>' + A + '</tbody></table>' +
      '<button type="button" class="btn shr9 shr1" data-act="cShareSheet">' + LZ.ic('up') + '보내기</button>' +
      '<p class="fn9">줄을 누르면 그 홀을 고쳐요 · ' + n + '홀 가운데 ' + filled + '홀 적음' + (d.from ? ' · <span class="gfrom9">' + esc(d.from) + '님에게 받음</span>' : '') + '</p>' + (lenTxt(c, 1) ? '<p class="fn9 len9">' + lenTxt(c, 1) + '</p>' : '') +
      (d.nine && d.nine.length ? '<p class="fn9 nz9">' + d.nine.map(function (x) { return '<b>' + esc(x.L) + ' 코스</b>는 ' + x.names.map(function (nm) { return '“' + esc(nm) + '”'; }).join(' · ') + '와 같이 써요'; }).join('<br>') + '<br>한쪽에서 고치면 같은 9홀이 함께 바뀌어요</p>' : '') +
      (mode !== 'off' ? '<p class="fn9">' + esc(cmpName) + ' 기록도 ' + LZ.modeTxt(v) + LZ.ro(LZ.HL[v.h]) + ' 바꿔 보여요. 기록 칸 아래 글을 누르면 그 홀에 가져와요.' + (mode === 'avg' ? ' 평균은 공개한 회원 3명부터 보여요.' : '') + '</p>' : '') +
      '</div>';
  }

  /* ═════════ 9.11 수첩 표: 한 줄 = 한 홀(홀 · 파 · 방향과 특이사항 · 볼스피드). 줄을 누르면 그 자리에서 고쳐요 ═════════ */
  function nineNames(c) { var m = /([A-Za-z])([A-Za-z])$/.exec(String(c.name || '')); return m ? [m[1].toUpperCase() + ' 코스', m[2].toUpperCase() + ' 코스'] : ['전반', '후반']; }
  function hNm(i) { return (i > 8 ? i - 8 : i + 1) + '홀'; }
  function tRow(d, i, v, mode) {
    var c = d.course, h = c.holes[i] || [0, 0], r = d.mine[i], par = +h[0] || 0, cm = cmpOf(d, i, v, mode) || {}, mid = '';
    if (r.r) mid += '<div class="d"><em>' + esc(LZ.refTxt(r)) + '</em>' + LZ.lrTxt(r) + '</div>';
    noteLines(r.o).forEach(function (t) { mid += '<div class="n">' + lineHtml(t) + '</div>'; });
    if (!mid) mid = '<span class="e">눌러서 적기</span>';
    if (cm.one || cm.all) mid += '<div class="cm">' + (cm.one || cm.all) + '</div>';
    return '<tr class="tr9' + (r.r ? '' : ' e') + '" data-act="rwOpen" data-v="' + i + '" role="button" tabindex="0" aria-label="' + hNm(i) + ' 고치기"><td class="h">' + (i > 8 ? i - 8 : i + 1) + '</td>' +
      '<td class="p p' + par + '">' + (par ? '<span>' + par + '</span>' : '<span class="e emp9">파</span>') + (+h[1] > 0 ? '' : '<small class="emp9 nod9">거리</small>') + '</td><td class="m">' + mid + '</td>' +
      '<td class="s">' + (r.r ? LZ.bsTxt(LZ.conv(r.p, r.g, r.h, v.g, v.h)) : '<span class="e emp9">–</span>') + '</td></tr>';
  }
  function rowOpen(i) {
    var d = CUR.d; if (!d) return; var n = nOf(d.course); i = Math.max(0, Math.min(n - 1, +i || 0));
    edInit(d, i, 0); ED.sheet = true; ED.shot = 0;
    LZ.guard = { dirty: function () { return ED && ED.sheet && ED.dirty; }, ask: async function () { return await rowAsk(); } };
    rowPaint();
  }
  async function rowAsk() {
    var x = await LZ.dialog({ title: '고친 내용을 저장할까요?', cancel: 'stay', buttons: [{ label: '저장하고 닫기', kind: 'y', value: 'save' }, { label: '저장하지 않고 닫기', kind: 'r', value: 'drop' }, { label: '계속 고치기', kind: 'g', value: 'stay' }] });
    if (x === 'save') return await plSaveHole(); return x === 'drop';
  }
  function rowEnd() { ED = null; LZ.guard = null; LZ.closeSheet(); if (LZ.cur().name === 'holes') LZ.redraw(); }
  function rowPaint() {
    var d = ED.d, c = d.course, i = ED.i, r = ED.r, h = c.holes[i] || [0, 0], n = nOf(c), last = i === n - 1 || i === 8, ls = noteLines(r.o), b = LZ.bsParts(ED.disp[0]);
    var st = ED.dirty ? '● 고쳤어요 · [저장]을 눌러야 수첩에 적혀요' : ED.isNew ? '처음 적는 홀이에요 · 스크린에 나온 대로 맞추고 [저장]' : '';
    var html = '<div id="rwsheet" class="rw9"><div class="rwh"><b>' + hNm(i) + '</b><span>' + (+h[0] ? '파 ' + h[0] : '파 없음') + (hasDist(c, i) ? ' · ' + LZ.fmtM(h[1]) + 'm' : '') + '</span>' + (hdEditable(c, i) ? '<button type="button" class="lnk" data-act="rwHd">파 · 거리 고치기</button>' : '') + '</div>' +
      '<div class="rwb"><div class="rwt"><small>방향</small><button type="button" class="rwref" data-act="rwRef" aria-label="방향 기준 바꾸기 · 지금 ' + esc(LZ.refTxt(r)) + '">' + esc(LZ.refTxt(r)) + ' 기준 ⇄</button></div><div class="rwr"><button type="button" class="stp tri" data-act="plLr" data-v="-1" aria-label="좌로 한 칸">' + LZ.ic('tl') + '<small>좌</small></button><span class="rwv' + (ED.isNew && !ED.dirty ? ' dim' : '') + '" aria-live="polite">' + LZ.lrTxt(r) + '</span><button type="button" class="stp tri" data-act="plLr" data-v="1" aria-label="우로 한 칸">' + LZ.ic('tr') + '<small>우</small></button></div></div>' +
      '<div class="rwb"><div class="rwt"><small>볼스피드</small></div><div class="rwr"><button type="button" class="stp tri" data-act="plP" data-v="-0.5" data-hold="1" aria-label="볼스피드 0.5 낮추기">' + LZ.ic('td') + '<small>낮게</small></button><span class="rwv' + (ED.isNew && !ED.dirty ? ' dim' : '') + '" data-bs="' + b.v + '" aria-live="polite">' + b.t + '</span><button type="button" class="stp tri" data-act="plP" data-v="0.5" data-hold="1" aria-label="볼스피드 0.5 높이기">' + LZ.ic('tu') + '<small>높게</small></button></div></div>' +
      '<small class="rwl">홀 특이사항 · 두 줄까지</small>' +
      ls.map(function (t, k) { return '<button type="button" class="rwn on" data-act="plHnote" data-v="' + k + '"><span>' + lineHtml(t) + '</span>' + LZ.ic('edit') + '</button>'; }).join('') +
      (ls.length < 2 ? '<button type="button" class="rwn add" data-act="plHnote" data-v="' + ls.length + '">' + LZ.ic('plus') + (ls.length ? '한 줄 더 적기' : '특이사항 적기') + '</button>' : '') +
      (st ? '<p class="rwst' + (ED.dirty ? ' no' : '') + '">' + st + '</p>' : '') +
      '<div class="rwf"><button type="button" class="btn g" data-act="rwClose">닫기</button><button type="button" class="btn" data-act="rwSave">' + (last ? '저장' : '저장하고 ' + hNm(i + 1) + ' ›') + '</button></div></div>';
    if ($('#rwsheet')) { $('#rwsheet').outerHTML = html; return; }
    var sh = LZ.sheet(html, { noClose: true }); sh.addEventListener('click', function (e) { if (e.target === sh) LZ.act.rwClose(); });
  }
  LZ.act.rwOpen = function (el, i) { rowOpen(+i); };
  LZ.act.rwRef = function () { if (!ED || !ED.sheet) return; var r = ED.r; r.r = r.r === 'f' ? 'c' : 'f'; r.t = ''; ED.dirty = true; rowPaint(); };
  LZ.act.rwClose = async function () { if (!ED || !ED.sheet) { LZ.closeSheet(); return; } if (ED.dirty && !(await rowAsk())) return; rowEnd(); };
  LZ.act.rwSave = async function () {
    if (!ED || !ED.sheet) return; var d = ED.d, i = ED.i, n = nOf(d.course), wrote = ED.dirty || ED.isNew;
    if (!(await plSaveHole())) return;
    if (wrote) { flash('✓ ' + hNm(i) + ' 저장'); LZ.v9 && LZ.v9.buzz && LZ.v9.buzz(); }
    if (i === n - 1 || i === 8) { rowEnd(); return; }
    rowOpen(i + 1); LZ.redraw();
  };
  LZ.act.rwHd = async function () {
    if (!ED || !ED.sheet) return; if (ED.dirty && !(await plSaveHole())) return;
    var c = ED.d.course, i = ED.i, h = c.holes[i] || [0, 0]; ED = null; LZ.guard = null;
    HD = { i: i, par: +h[0] || 4, m: +h[1] > 0 ? LZ.fmtM(h[1]) : '', back: 1 }; hdPaint();
  };
  LZ.screens.holes = {
    tab: 'courses', wake: true,   // 9.14 코스(수첩 표)를 보는 동안에도 화면이 꺼지지 않아요
    show: async function (p, root, alive) {
      if (EDIT && EDIT !== p.id) EDIT = '';
      if (ED && ED.sheet && !$('#rwsheet')) { ED = null; LZ.guard = null; }
      var ck = 'course2:' + p.id + '|' + (store.get('lz.cmpBr') || '') + '|' + (store.get('lz.who.' + p.id) || '');
      var cachedD = !p.fresh && !(CUR.d && CUR.id === p.id) && LZ.cacheGet(ck);
      if (cachedD) paint(fixRecs(cachedD)); else if (!(CUR.d && CUR.id === p.id)) {
        var li9 = CL && CL.courses ? CL.courses.filter(function (c) { return c.id === p.id; })[0] : null, okp = false;
        if (li9) { try { var pd = fixRecs({ ok: true, course: Object.assign({}, li9, { canEdit: 0, edits: [] }), mine: [], nine: [], authors: [], pick: null, ref: null, from: '', cnote: '', tips: null, mode: li9.mode || null, pub: 1, unit: S.unit || 'p', clubs: [], cmp: { id: '', name: '', n: 0 }, avg: null }); var h9 = coursePage(pd); root.innerHTML = '<div class="prov9" aria-busy="true">' + h9 + '</div>'; okp = true; } catch (e9) { okp = false; } }
        if (!okp) root.innerHTML = LZ.hdr('코스', { back: true, bar: '코스' }) + LZ.skeleton(6);
      }
      else paint(CUR.d);
      var d = await loadCourse(p.id, p.fresh); if (!alive()) return;
      LZ.cacheSet(ck, d); paint(d);
      if (p.edit) { p.edit = 0; setTimeout(function () { if (LZ.cur().name === 'holes' && CUR.d && CUR.d.course.id === d.course.id) LZ.act.cInfoEdit(); }, 200); }   // 목록 ⋯ > 코스 정보 고치기
      function paint(d) { root.innerHTML = coursePage(d); LZ.fillImgs && LZ.fillImgs(root); }
    }
  };
  function reCourse(force) { var p = LZ.cur().p; LZ.go('holes', Object.assign({}, p, { fresh: force ? 1 : 0 }), { replace: true }); }
  LZ.act.hHole = function (el, i) { if (EDIT) return; LZ.go('play', { id: CUR.d.course.id, hole: +i, auto: 1 }); };
  LZ.act.hPlay = function (el, i) { LZ.go('play', { id: CUR.d.course.id, hole: +i || 0, auto: 1 }); };
  LZ.act.hHalf = function (el, v) { store.set('lz.half2.' + CUR.d.course.id, v); LZ.redraw(); };
  LZ.act.cNote = function (el, i) { NOTE = NOTE === +i ? -1 : +i; LZ.redraw(); };
  LZ.act.hPub = async function () { var d = CUR.d; await setPub(d.course.id, !d.pub); LZ.redraw(); };
  LZ.act.hPubSheet = function () { var d = CUR.d; LZ.sheet('<h2>이 코스 기록</h2><p class="muted">공개면 클럽 수첩에 “가진 회원”으로 보여요. 비공개면 나만 봐요.</p>' + [[1, '공개', '클럽 회원이 볼 수 있어요'], [0, '비공개', '나만 봐요 · 클럽 평균에도 안 들어가요']].map(function (x) { var on = !!d.pub === !!x[0]; return '<button type="button" class="opt ' + (on ? 'on' : '') + '" data-act="hPubSet" data-v="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + (on ? ' · ✓ 지금' : '') + '</span></button>'; }).join('')); };
  LZ.act.hPubSet = async function (el, v) { var d = CUR.d; LZ.closeSheet(); if (!!d.pub !== (v === '1')) await setPub(d.course.id, v === '1'); LZ.redraw(); };
  LZ.act.cMore = function () {
    var c = CUR.d.course;
    var pinned = !!(CL && CL.courses && CL.courses.some(function (x) { return x.id === c.id && x.pin; }));
    LZ.sheet('<h2>' + esc(c.name) + '</h2>' +
      '<button type="button" class="opt" data-act="cSendOpen" data-v=\'' + esc(JSON.stringify({ id: c.id, name: c.name })) + '\'><b>보내기</b><span>회원 · 카카오톡 · 그림</span></button>' +
      (c.canEdit ? '<button type="button" class="opt" data-act="cInfoEdit"><b>코스 정보 고치기</b><span>이름 · 파 · 거리</span></button>' : '') +
      '<button type="button" class="opt" data-go="multi" data-p=\'' + esc(JSON.stringify({ ids: [c.id] })) + '\'><b>파 · 거리 한 번에 넣기</b><span>최대 3코스를 한 화면에서</span></button>' +
      '<button type="button" class="opt red" data-act="cDrop" data-v=\'' + esc(JSON.stringify({ id: c.id, name: c.name })) + '\'><b>코스 지우기</b><span>내 기록까지 지워요</span></button>' +
      (S.user.kind === 'admin' ? '<button type="button" class="opt" data-act="cMerge"><b>다른 코스와 합치기</b><span>같은 코스가 두 번 등록됐을 때 · 기록 · 파 · 거리를 옮기고 하나를 지워요</span></button>' : '') +
      (S.user.kind === 'admin' ? '<button type="button" class="opt dng" data-act="cDel"><b>원본 코스 지우기(관리자)</b><span>모든 회원님의 이 코스 기록도 지워져요</span></button>' : ''));
  };
  /** 코스 지우기: 다른 회원님이 쓰면 관리자에게 요청 · 나만 쓰면 지우고 5초 동안 되돌리기(그 뒤에 서버로 보내요) */
  LZ.act.cDel = async function () {
    var c = CUR.d.course; LZ.closeSheet();
    if (S.user.kind === 'admin') return LZ.act.ceDel();
    var r; try { r = await LZ.api('delCourse', { id: c.id, dry: 1 }); } catch (e) { LZ.toast(LZ.errText(e), 4500); return; }
    if (r.others > 0) {
      if (!(await LZ.confirm('바로 지울 수 없어요', '다른 회원님 ' + r.others + '명이 이 코스를 쓰고 있어요. 관리자에게 지우기를 요청할까요? 관리자가 확인하고 정리해요.', '요청하기'))) return;
      try { var a = await LZ.api('delCourse', { id: c.id, ask: 1 }); LZ.toast(a.again ? '이미 요청했어요 · 관리자가 확인 중이에요' : '관리자에게 지우기를 요청했어요', 3500); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
      return;
    }
    if (!(await LZ.confirm('이 코스를 지울까요?', '“' + c.name + '”과 내 기록이 함께 지워져요. 이 코스로 받은 포인트는 거둬요.', '지우기', 'r'))) return;
    var id = c.id, gone = false; LZ.delPend = id; CUR.id = ''; CUR.key = ''; LZ.cacheSet('courses2', null);
    LZ.go('courses', {}, { reset: true });
    var t = setTimeout(async function () { gone = true; try { await LZ.api('delCourse', { id: id }); } catch (e) { LZ.toast(LZ.errText(e), 4500); } LZ.delPend = ''; LZ.cacheSet('courses2', null); if (LZ.cur().name === 'courses') LZ.redraw(); }, 5000);
    LZ.undo('코스를 지웠어요', function () { if (gone) return; clearTimeout(t); LZ.delPend = ''; LZ.toast('되돌렸어요'); if (LZ.cur().name === 'courses') LZ.redraw(); }, 5000);
  };
  /** 관리자: 같은 코스 합치기 */
  LZ.act.cMerge = async function () {
    var c = CUR.d.course; LZ.closeSheet();
    var r; try { r = await LZ.api('courseSimilar', { id: c.id }); } catch (e) { LZ.toast(LZ.errText(e), 4500); return; }
    LZ.sheet('<h2>다른 코스와 합치기</h2><p class="muted">“' + esc(c.name) + '”(기록 ' + r.me.n + '명)의 기록 · 파 · 거리 · 끊어치기 · 주의를 고른 코스로 옮기고, 이 코스는 지워요. 같은 홀에 둘 다 있으면 고른 코스 것을 남겨요.</p>' +
      (r.list.length ? r.list.map(function (x) { return '<button type="button" class="opt" data-act="cMergeGo" data-v="' + esc(x.id) + '"><b>' + esc(x.name) + (x.same ? ' · 같은 이름' : '') + '</b><span>기록 ' + x.n + '명 · 파 · 거리 ' + x.filled + '홀 · 여기로 합치기</span></button>'; }).join('') : '<p class="empty">비슷한 이름의 코스가 없어요.</p>'));
  };
  LZ.act.cMergeGo = async function (el, to) {
    var c = CUR.d.course, nm = el ? el.querySelector('b').textContent : ''; LZ.closeSheet();
    if (!(await LZ.confirm('코스를 합칠까요?', '“' + c.name + '” → “' + nm.replace(/ · 같은 이름$/, '') + '”. 합친 뒤 “' + c.name + '”는 지워져요. 되돌릴 수 없어요.', '합치기', 'r'))) return;
    LZ.busy(true, '합치는 중…');
    try { var r = await LZ.api('courseMerge', { from: c.id, to: to }); LZ.busy(false); CUR.id = ''; CUR.key = ''; LZ.cacheSet('courses2', null); LZ.toast('합쳤어요 · 기록 ' + r.moved + '명 옮김' + (r.mixed ? ' · ' + r.mixed + '명 빈 홀 채움' : ''), 4000); LZ.go('holes', { id: to, fresh: 1 }, { replace: true }); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.cPin = async function (el, v) {
    var c = CUR.d.course; LZ.closeSheet();
    try { var r = await LZ.api('coursePin', { id: c.id, pin: v === '1' ? 1 : 0 }, { retry: 0 }); if (CL && CL.courses) { CL.courses.forEach(function (x) { if (x.id === c.id) x.pin = r.pin; }); LZ.cacheSet('courses2', CL); } else LZ.cacheSet('courses2', null); LZ.toast(r.pin ? '★ 내 수첩 맨 위에 고정했어요' : '고정을 풀었어요', 2500); }
    catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  /** 9.15 수첩 표를 그림 한 장으로: 코스 이름 · 코스 전체 특이사항 · 9홀 표 둘(홀 · 파 · 방향과 특이사항 · 볼스피드) */
  async function tableImage(d) {
    var c = d.course, v = viewOf(d), n = nOf(c), nn = nineNames(c), W = 1080, P = 48, F = '"Noto Sans KR", sans-serif', rowsOf = function (a, b) { var o = []; for (var i = a; i < b; i++) { var r = d.mine[i], h = c.holes[i] || [0, 0], ls = noteLines(r.o); o.push({ h: i > 8 ? i - 8 : i + 1, m: +h[1] || 0, par: +h[0] || 0, dir: r.r ? LZ.refTxt(r) + ' ' + LZ.lrPlain(r) : '', notes: ls, sp: r.r ? LZ.bsTxt(LZ.conv(r.p, r.g, r.h, v.g, v.h)) : '' }); } return o; };
    var secs = [{ t: n === 18 ? nn[0] + (nn[0] === '전반' ? '' : ' · 전반') : '1~9홀', rows: rowsOf(0, Math.min(9, n)) }]; if (n === 18) secs.push({ t: nn[1] + (nn[1] === '후반' ? '' : ' · 후반'), rows: rowsOf(9, 18) });
    try { await document.fonts.load('700 40px "Noto Sans KR"'); } catch (e) { /* 기본 글꼴 */ }
    var rh = function (r) { return Math.max(76, 30 + (r.dir ? 44 : 0) + r.notes.length * 38); }, H = 190 + (d.cnote ? 90 : 0) + 70 + 190;
    var joinUrl = LZ.refLink ? LZ.refLink(null) : LZ.APP_URL, qr = null; try { if (LZ.need) await LZ.need('qr'); if (window.qrcode) { qr = window.qrcode(0, 'M'); qr.addData(joinUrl); qr.make(); } } catch (e) { qr = null; }   // v9.17 그림 아래 가입 QR · 주소
    secs.forEach(function (s) { H += 70 + 56 + s.rows.reduce(function (a, r) { return a + rh(r); }, 0) + 30; });
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
    g.fillStyle = '#F2F3F1'; g.fillRect(0, 0, W, H); g.fillStyle = '#0F766E'; g.fillRect(0, 0, W, 150);
    g.fillStyle = '#fff'; g.font = '700 54px ' + F; g.textBaseline = 'middle'; var nm = c.name; while (g.measureText(nm).width > W - 2 * P && nm.length > 4) nm = nm.slice(0, -1); g.fillText(nm, P, 66);
    g.font = '500 28px ' + F; g.fillStyle = 'rgba(255,255,255,.9)'; var tot = 0; secs.forEach(function (x) { x.rows.forEach(function (r) { tot += r.m || 0; }); }); g.fillText((LZ.nimE ? S.user.nick + '의 공략수첩' : '공략수첩') + (tot ? ' · 전체 ' + Math.round(tot).toLocaleString('ko-KR') + 'm' : ''), P, 118);
    var y = 180;
    if (d.cnote) { g.fillStyle = '#FFF8C9'; g.beginPath(); g.roundRect ? g.roundRect(P, y, W - 2 * P, 70, 18) : g.rect(P, y, W - 2 * P, 70); g.fill(); g.fillStyle = '#8A6400'; g.font = '700 26px ' + F; g.fillText('코스 전체', P + 24, y + 36); g.fillStyle = '#3D2C00'; g.font = '700 32px ' + F; var cn = d.cnote; while (g.measureText(cn).width > W - 2 * P - 190 && cn.length > 4) cn = cn.slice(0, -1); g.fillText(cn, P + 160, y + 36); y += 90; }
    var X = [P, P + 84, P + 172, P + 300, W - P - 190], PC = { 3: ['#E2F2EF', '#0B5D4B'], 4: ['#E7ECF8', '#27407A'], 5: ['#FBE7DA', '#9A3D06'], 6: ['#FBE7DA', '#9A3D06'] };
    secs.forEach(function (s) {
      g.fillStyle = '#0B5D4B'; g.font = '700 36px ' + F; g.fillText(s.t, P, y + 36); var sm = s.rows.reduce(function (a, r) { return a + (r.m || 0); }, 0); if (sm) { g.textAlign = 'right'; g.font = '700 32px ' + F; g.fillText(Math.round(sm).toLocaleString('ko-KR') + 'm', W - P, y + 36); g.textAlign = 'left'; } y += 70;
      var th = s.rows.reduce(function (a, r) { return a + rh(r); }, 0) + 56; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(P, y, W - 2 * P, th, 22) : g.rect(P, y, W - 2 * P, th); g.fill();
      g.fillStyle = '#5F6A66'; g.font = '500 24px ' + F; g.textAlign = 'center'; g.fillText('홀', X[0] + 42, y + 30); g.fillText('파', X[1] + 42, y + 30); g.fillText('거리', X[2] + 56, y + 30); g.textAlign = 'left'; g.fillText('방향 · 특이사항', X[3], y + 30); g.textAlign = 'center'; g.fillText('볼스피드', X[4] + 95, y + 30); y += 56;
      s.rows.forEach(function (r, ri) {
        var hh = rh(r), cy = y + hh / 2; if (ri % 2) { g.fillStyle = '#EEF5F3'; g.fillRect(P, y, W - 2 * P, hh); } g.strokeStyle = '#E4E7E3'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, y); g.lineTo(W - P, y); g.stroke();
        g.textAlign = 'center'; g.fillStyle = '#0B5D4B'; g.font = '700 44px ' + F; g.fillText(String(r.h), X[0] + 42, cy);
        if (r.par) { var pc = PC[r.par] || PC[4]; g.fillStyle = pc[0]; g.beginPath(); g.roundRect ? g.roundRect(X[1] + 12, cy - 30, 60, 60, 14) : g.rect(X[1] + 12, cy - 30, 60, 60); g.fill(); g.fillStyle = pc[1]; g.font = '700 34px ' + F; g.fillText(String(r.par), X[1] + 42, cy + 2); }
        g.textAlign = 'center'; g.fillStyle = r.m ? '#3C4743' : '#B0B7B3'; g.font = '500 30px ' + F; g.fillText(r.m ? LZ.fmtM(r.m) + 'm' : '–', X[2] + 56, cy);
        g.textAlign = 'left'; var ty = y + 15 + (hh - 30 - ((r.dir ? 44 : 0) + r.notes.length * 38)) / 2;
        if (r.dir) { g.fillStyle = '#1B211F'; g.font = '700 36px ' + F; g.fillText(r.dir, X[3], ty + 22); ty += 44; }
        r.notes.forEach(function (t) { g.fillStyle = '#8A4B00'; g.font = '500 30px ' + F; var tx = t; while (g.measureText(tx).width > X[4] - X[3] - 16 && tx.length > 3) tx = tx.slice(0, -1); g.fillText(tx, X[3], ty + 19); ty += 38; });
        if (!r.dir && !r.notes.length) { g.fillStyle = '#B0B7B3'; g.font = '500 28px ' + F; g.fillText('–', X[3], cy); }
        g.textAlign = 'center'; g.fillStyle = r.sp ? '#1B211F' : '#B0B7B3'; g.font = '700 46px ' + F; g.fillText(r.sp || '–', X[4] + 95, cy);
        y += hh;
      });
      g.textAlign = 'left'; y += 30;
    });
    var fy = H - 250; g.fillStyle = '#E2F2EF'; g.beginPath(); g.roundRect ? g.roundRect(P, fy, W - 2 * P, 180, 22) : g.rect(P, fy, W - 2 * P, 180); g.fill();
    var tx0 = P + 30;
    if (qr) { var mc = qr.getModuleCount(), qs = 140, cell = qs / mc, qx = P + 20, qy = fy + 20; g.fillStyle = '#fff'; g.fillRect(qx - 8, qy - 8, qs + 16, qs + 16); g.fillStyle = '#111'; for (var qr1 = 0; qr1 < mc; qr1++) for (var qc1 = 0; qc1 < mc; qc1++) if (qr.isDark(qr1, qc1)) g.fillRect(qx + qc1 * cell, qy + qr1 * cell, Math.ceil(cell), Math.ceil(cell)); tx0 = qx + qs + 36; }
    g.textAlign = 'left'; g.fillStyle = '#0B5D4B'; g.font = '700 38px ' + F; g.fillText('파크골프 공략수첩 · 무료', tx0, fy + 52);
    g.fillStyle = '#1B211F'; g.font = '500 28px ' + F; g.fillText(qr ? 'QR을 찍으면 가입하고 내 수첩을 적어요' : '가입하고 내 수첩을 적어요', tx0, fy + 100);
    g.fillStyle = '#5F6A66'; g.font = '500 24px ' + F; var ju = String(LZ.APP_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, ''); while (g.measureText(ju).width > W - P - tx0 - 20 && ju.length > 8) ju = ju.slice(0, -1); g.fillText(ju, tx0, fy + 142);
    g.fillStyle = '#8A938F'; g.font = '500 24px ' + F; g.fillText('파크골프 공략수첩 · ' + LZ.fmtDate(Date.now()), P, H - 36);
    return new Promise(function (r) { cv.toBlob(r, 'image/png'); });
  }
  function imgFile(blob, id) { return new File([blob], 'note-' + id + '.png', { type: 'image/png' }); }   /* 9.16.1 과 같은 이름 · 형식 */
  /** 만든 그림을 먼저 보여 주고, 단추를 눌렀을 때 보내요(누른 바로 그때 보내야 휴대폰이 막지 않아요). 안 되면 사진으로 저장 */
  var IMG9 = null;
  function imgOut(files, name) {
    if (IMG9 && IMG9.url) { try { URL.revokeObjectURL(IMG9.url); } catch (e) { /* 무시 */ } }
    IMG9 = { files: files, url: URL.createObjectURL(files[0]), name: name || '파크골프 공략수첩' };
    var can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: files })); } catch (e) { can = false; }
    LZ.sheet('<h2>수첩 그림 ' + (files.length > 1 ? files.length + '장' : '') + '</h2><div class="imgpv9"><img src="' + IMG9.url + '" alt="수첩 그림 미리 보기"></div>' +
      (can ? '<button type="button" class="btn kakao" data-act="imgShare">' + LZ.ic('kakao') + '카카오톡 · 문자로 보내기</button>' : '') +
      '<button type="button" class="btn' + (can ? ' g' : '') + '" data-act="imgSave">사진으로 저장</button>' +
      '<ul class="rule9"><li>보내기가 안 되면 [사진으로 저장]</li><li>저장한 뒤 카카오톡에서 사진으로 보내요</li></ul>');
  }
  LZ.act.imgShare = async function () {
    if (!IMG9) return;
    try { var ms9 = (S.me && S.me.moims || []).filter(function (m) { return m.code; }), m9 = ms9.length === 1 ? ms9[0] : null, inv9 = LZ.refLink ? LZ.refLink(m9) : LZ.APP_URL;   /* v9.21.4 글 없이 링크만 */ await navigator.share({ files: IMG9.files, title: '파크골프 공략수첩', text: inv9 }); LZ.closeSheet(); }   /* v9.21.3 그림 아래 글은 친구 초대(가입 링크) */   /* v9.21.2 그림만 넘기면 카카오톡에서 “메시지 전송 실패”가 났어요 → 9.16.1 처럼 제목 · 글 한 줄과 함께 */
    catch (e) { if (e && e.name === 'AbortError') return; LZ.toast('보내지 못했어요 · [사진으로 저장]을 눌러 주세요', 4500); }
  };
  LZ.act.imgSave = function () {
    if (!IMG9) return;
    IMG9.files.forEach(function (f, i) { setTimeout(function () { var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 8000); }, i * 400); });
    LZ.toast('수첩 그림 ' + (IMG9.files.length > 1 ? IMG9.files.length + '장을 ' : '을 ') + '내려받았어요 · 사진첩(다운로드)에서 보내요', 5000);
  };
  /** v9.18.1 공유하기: 그림(가입 QR · 링크) · 클럽/회원에게 보내기 · 초대 링크 */
  LZ.act.cShareSheet = function () { var c = CUR.d.course; LZ.sendSheet([c.id], c.name); };   // v9.23 보내기는 한 곳: 회원에게 · 카카오톡으로 · 그림으로
  LZ.act.cShareLink = function (el, v) { LZ.closeSheet(); LZ.giftLink([v]); };
  LZ.act.cShareGift = function (el, v) { LZ.closeSheet(); LZ.go('giftSend', typeof v === 'string' ? JSON.parse(v) : v); };
  LZ.act.cShareInvite = function () { LZ.closeSheet(); if (LZ.act.inviteKakao) LZ.act.inviteKakao(); };
  LZ.act.cShare = async function () {
    var d = CUR.d; if (!d) return; LZ.closeSheet(); LZ.busy(true, '그림 만드는 중…'); var blob = null;
    try { blob = await tableImage(d); } catch (e) { blob = null; } finally { LZ.busy(false); }
    if (!blob) { LZ.toast('그림을 만들지 못했어요', 3500); return; }
    imgOut([imgFile(blob, d.course.id)], d.course.name);
  };
  LZ.tableImage = tableImage;
  /* v9.20 코스 정보 고치기: 화면 안 창 · 파 기본(9홀에 파3 넷 · 파4 넷 · 파5 하나) · 하나 바꾸면 안 정한 홀이 따라 맞춰짐 · 내 수첩에만 저장 */
  var CE = null, PAR9 = [4, 3, 4, 3, 5, 4, 3, 4, 3];
  function ceBal(k) {
    var b = k * 9, need = { 3: 4, 4: 4, 5: 1 }, i, U = [];
    for (i = 0; i < 9; i++) { if (CE.fix[b + i]) need[CE.par[b + i]] = (need[CE.par[b + i]] || 0) - 1; else U.push(i); }
    U.forEach(function (j) { var p = PAR9[j]; if (need[p] > 0) { CE.par[b + j] = p; need[p]--; } else CE.par[b + j] = 0; });
    U.forEach(function (j) { if (CE.par[b + j]) return; var p = [4, 3, 5].filter(function (x) { return need[x] > 0; })[0] || 4; CE.par[b + j] = p; if (need[p] > 0) need[p]--; });
  }
  function ceCnt(k) { var o = { 3: 0, 4: 0, 5: 0, 6: 0 }; for (var i = 0; i < 9; i++) o[CE.par[k * 9 + i]]++; return o; }
  function ceCntHtml(k) { var o = ceCnt(k), ok = o[3] === 4 && o[4] === 4 && o[5] === 1; return '<span class="' + (ok ? 'ok' : 'no') + '">파3 ' + o[3] + ' · 파4 ' + o[4] + ' · 파5 ' + o[5] + (o[6] ? ' · 파6 ' + o[6] : '') + (ok ? ' ✓' : ' (기준 4 · 4 · 1)') + '</span>'; }
  function ceSegHtml(i) { var ps = [3, 4, 5]; if (CE.par[i] === 6) ps.push(6); return ps.map(function (p) { return '<button type="button" class="' + (CE.par[i] === p ? 'on' : '') + (CE.fix[i] ? '' : ' auto') + '" data-act="cePar2" data-v="' + i + ':' + p + '" aria-pressed="' + (CE.par[i] === p) + '">' + p + '</button>'; }).join(''); }
  LZ.act.cInfoEdit = function () {
    var c = CUR.d.course, adm9 = S.user.kind === 'admin'; LZ.closeSheet();
    var n = nOf(c); CE = { id: c.id, n: n, par: [], fix: [], m: [] };
    for (var i = 0; i < 18; i++) { var h = c.holes[i] || [0, 0]; CE.par[i] = +h[0] || 0; CE.fix[i] = CE.par[i] > 0 ? 1 : 0; CE.m[i] = +h[1] || 0; }
    for (var k = 0; k < n / 9; k++) ceBal(k);
    var half = function (k) { var out = '<div class="ceh9"><b>' + (n === 18 ? (k ? '후반' : '전반') : '9홀') + '</b><span id="ceCnt' + k + '">' + ceCntHtml(k) + '</span></div>'; for (var j = 0; j < 9; j++) { var x = k * 9 + j; out += '<div class="cer9"><b>' + (j + 1) + '</b><div class="seg cep9" id="ceSeg' + x + '" role="group" aria-label="' + (j + 1) + '홀 파">' + ceSegHtml(x) + '</div><input type="text" inputmode="decimal" class="cem9" data-ch2="' + x + '" value="' + (CE.m[x] || '') + '" placeholder="거리" aria-label="' + (j + 1) + '홀 거리"><span class="u">m</span></div>'; } return out; };
    LZ.sheet('<div class="ce9"><h2>코스 정보 고치기</h2><p class="muted">' + (adm9 ? '관리자: 원본 코스를 고쳐요.' : '내 수첩에만 저장돼요.') + '</p><label class="lb" for="ceName2">코스 이름</label><input type="text" id="ceName2" class="nosp9" maxlength="30" value="' + esc(c.name) + '" autocomplete="off">' + half(0) + (n === 18 ? half(1) : '') + '</div><button type="button" class="btn" data-act="ceSave2">저장</button>');
  };
  LZ.act.cePar2 = function (el, v) {
    var a = String(v).split(':'), i = +a[0], p = +a[1], k = Math.floor(i / 9); if (!CE) return; CE.par[i] = p; CE.fix[i] = 1; ceBal(k);
    for (var j = 0; j < 9; j++) { var e = $('#ceSeg' + (k * 9 + j)); if (e) e.innerHTML = ceSegHtml(k * 9 + j); } var ce = $('#ceCnt' + k); if (ce) ce.innerHTML = ceCntHtml(k);
  };
  LZ.act.ceSave2 = async function () {
    if (!CE) return; var nm = String(($('#ceName2') || {}).value || '').replace(/\s+/g, ''); if (nm.length < 2) { LZ.toast('코스 이름을 넣어 주세요', 3000); return; }
    $$('[data-ch2]').forEach(function (e) { var v = parseFloat(e.value); CE.m[+e.dataset.ch2] = v > 0 ? Math.round(v * 10) / 10 : 0; });
    var bad = []; for (var k = 0; k < CE.n / 9; k++) { var o = ceCnt(k); if (!(o[3] === 4 && o[4] === 4 && o[5] === 1)) bad.push((CE.n === 18 ? (k ? '후반' : '전반') : '9홀') + ': 파3 ' + o[3] + '개 · 파4 ' + o[4] + '개 · 파5 ' + o[5] + '개' + (o[6] ? ' · 파6 ' + o[6] + '개' : '')); }
    if (bad.length && !(await LZ.dialog({ title: '파 개수가 기준과 달라요', html: '<p>기준은 9홀에 <b>파3 4개 · 파4 4개 · 파5 1개</b>예요.</p><p>' + bad.map(esc).join('<br>') + '</p>', cancel: false, buttons: [{ label: '다시 보기', kind: 'y', value: false }, { label: '이대로 저장', kind: 'g', value: true }] }))) return;
    var hs = []; for (var i = 0; i < 18; i++) hs.push([CE.par[i] || (CUR.d.course.holes[i] || [0])[0] || 4, CE.m[i]]);
    var body = { id: CE.id, name: nm, front: hs.slice(0, 9) }; if (CE.n === 18) body.back = hs.slice(9);
    LZ.busy(true, '저장 중…');
    try { var er = await LZ.api('editCourse', body, { retry: 0 }), eid = CE.id; LZ.busy(false); LZ.closeSheet(); CE = null; CUR.id = ''; CUR.key = ''; LZ.cacheSet('courses2', null); LZ.toast('내 수첩에 저장했어요', 2500); LZ.redraw(); LZ.sibAsk(er, eid); }
    catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.dropCourse = function () { CUR.id = ''; CUR.key = ''; };
  /** 같은 9홀을 쓰는 내 다른 코스: 알려 주고, 고르면 같이 바꿔요 */
  LZ.sibAsk = async function (r, id) {
    if (!r || !r.sib || !r.sib.length) return;
    var y = await LZ.dialog({ title: '같은 9홀을 쓰는 코스가 있어요', html: '<p>' + r.sib.map(function (x) { return '· <b>' + esc(x.name) + '</b> ' + esc(x.L) + ' 코스 · 다른 홀 ' + x.n + '개'; }).join('<br>') + '</p><p>방금 고친 파 · 거리를 여기에도 넣을까요?</p>', cancel: false, buttons: [{ label: '같이 바꾸기', kind: 'y', value: true }, { label: '이 코스만', kind: 'g', value: false }] });
    if (!y) return;
    try { await LZ.api('nineCopy', { id: id, to: r.sib.map(function (x) { return x.id; }), idxs: r.idxs || [] }, { retry: 0 }); LZ.cacheSet('courses2', null); LZ.toast('같이 바꿨어요', 2500); } catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  /* 코스 이름 칸: 띄어쓰기는 적는 대로 지워요 */
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.classList || !(t.classList.contains('nosp9') || t.id === 'scName' || t.id === 'rnBase' || t.id === 'rnOwn' || t.id === 'gaQ' || t.id === 'ceName')) return; if (/\s/.test(t.value)) { var p = t.selectionStart, cut = (t.value.slice(0, p).match(/\s/g) || []).length; t.value = t.value.replace(/\s+/g, ''); try { t.setSelectionRange(p - cut, p - cut); } catch (x) { /* 무시 */ } } });
  /* 비슷한 이름 알림: 구장 이름(파크골프장 · AB 같은 조합 빼고)이 두 글자 넘게 겹치면 알려요. 돌려주는 값: '' 계속 · 'stop' 그만 */
  function simCore(nm) { return String(nm || '').replace(/\s+/g, '').replace(/파크골프장|파크골프|골프장|구장/g, '').replace(/[A-Za-z]{1,2}$/, '').toLowerCase(); }
  function simHit(a, b) { if (a.length < 2 || b.length < 2) return false; for (var i = 0; i + 2 <= a.length; i++) if (b.indexOf(a.substr(i, 2)) >= 0) return true; return false; }
  LZ.simNames = function (nm, list) { var k = simCore(nm), full = String(nm || '').replace(/\s+/g, '').toLowerCase(); return (list || []).filter(function (c) { return String(c.name).toLowerCase() !== full && simHit(k, simCore(c.name)); }); };
  LZ.simAsk = async function (nm) {
    var list = []; try { var r = LZ.cacheGet('courses2'); if (!r || !r.courses) r = await LZ.api('courses', {}); list = (r.courses || []).filter(function (c) { return c.my === undefined || c.my; }); } catch (e) { return ''; }
    var hit = LZ.simNames(nm, list); if (!hit.length) return '';
    var top = hit.slice(0, 3);
    var v = await LZ.dialog({ title: '비슷한 이름이 있어요', html: '<p>새로 적는 이름: <b>' + esc(nm) + '</b></p><p>같은 곳이면 그 코스를 열고, 다른 곳이면 새로 등록해요.</p>', cancel: 'stop', buttons: top.map(function (c, k) { return { label: '“' + c.name + '” 열기', kind: 'o', value: 'open' + k }; }).concat([{ label: '새 코스로 등록', kind: 'y', value: 'new' }, { label: '이름 고치기', kind: 'g', value: 'stop' }]) });
    if (/^open\d$/.test(String(v))) { LZ.guard = null; LZ.go('holes', { id: top[+String(v).slice(4)].id }, { replace: true, skipGuard: true }); return 'stop'; }
    return v === 'new' ? '' : 'stop';
  };
  LZ.act.cEdit = function (el, v) { LZ.closeSheet(); EDIT = v === '1' ? CUR.d.course.id : ''; if (EDIT && CUR.d.course.stage === 'done' && (store.get('lz.half2.' + EDIT) || 'f') === 'f') { /* 그대로 */ } LZ.redraw(); };
  /** 끊는 거리·주의 바꾸기(코스에 하나): 다른 분 기록이 있으면 "n명의 기준이 바뀌어요" 확인 */
  async function layApply(i, ch) {
    var d = CUR.d, c = d.course, body = Object.assign({ id: c.id, i: i }, ch);
    try {
      var r = await LZ.api('courseLay', body);
      if (r.need) {
        if (!(await LZ.confirm(r.need + '명의 기준이 바뀌어요', '이 홀을 기록한 회원님 ' + r.need + '명의 기록에 "기준 바뀜"이 붙어요. 예전 값은 되돌릴 수 있어요. 포인트는 생기지 않아요.', '바꾸기'))) return false;
        r = await LZ.api('courseLay', Object.assign({ confirm: 1 }, body));
      }
      c.lay = c.lay.slice(); c.slope = c.slope.slice(); c.lay[i] = r.lay; c.slope[i] = r.slope; c.lay2 = (c.lay2 || []).slice(); c.lay2[i] = r.lay2 || 0; c.ca = (c.ca || []).slice(); if (r.ca) c.ca[i] = r.ca;
      CUR.at = 0; await loadCourse(c.id, true); LZ.cacheSet && LZ.cacheSet('course2:' + c.id + '|' + (store.get('lz.cmpBr') || '') + '|' + (store.get('lz.who.' + c.id) || ''), CUR.d);
      return true;
    } catch (e) {
      if (e.code === 'net' || e.code === 'server' || e.code === 'busy') {
        LZ.queue.push('courseLay', Object.assign({ confirm: 1 }, body));
        if (ch.lay !== undefined) { c.lay = c.lay.slice(); c.lay[i] = ch.lay; c.lay2 = (c.lay2 || []).slice(); c.lay2[i] = ch.lay2 || 0; }
        if (ch.ca) { c.ca = (c.ca || []).slice(); c.ca[i] = ch.ca; }
        LZ.toast('신호가 약해서 휴대폰에 먼저 저장했어요. 연결되면 보내요', 4000); return true;
      }
      LZ.toast(LZ.errText(e), 5000); return false;
    }
  }
  LZ.layApply = layApply;
  LZ.act.cLay = function (el, i) { cutSheet(+i, false); };
  LZ.act.cSlope = function (el, i) { caSheet(+i, false); };
  /** 게임 모드 · 센서 탄도(5단계) 한 창 */
  function viewSheet() {
    var d = CUR.d, v = viewOf(d), bm = basisOf(d);
    LZ.sheet('<h2>게임 모드 · 센서 탄도</h2><p class="muted">고르면 볼스피드를 같은 거리가 나오게 바꿔 보여 드려요. 지금 기록 기준은 ' + LZ.MODE[bm.g] + ' · ' + LZ.HL[bm.h] + (LZ.ro(LZ.HL[bm.h]) === '으로' ? '이에요' : '예요') + '. 다른 기준으로 보면서 플레이 화면에서 고쳐 저장하면, 이 코스 기록 기준이 그 기준으로 바뀌고 다른 홀도 같은 거리로 함께 바뀌어요.</p>' +
      '<div class="seg s" role="group" aria-label="게임 모드">' + [['b', '아마추어'], ['p', '프로'], ['m', '마스터']].map(function (x) { return '<button type="button" class="' + (v.g === x[0] ? 'on' : '') + '" data-act="hViewSet" data-v="g' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div style="height:10px"></div>' +
      LZ.HLSEG.map(function (x) { return '<button type="button" class="opt ' + (v.h === x[0] ? 'on' : '') + '" data-act="hViewSet" data-v="h' + x[0] + '"><b>' + x[1] + '</b>' + (bm.h === x[0] ? '<span>기록 기준</span>' : '') + '</button>'; }).join(''));
  }
  LZ.act.hMode = function () { viewSheet(); };
  LZ.act.hHl = function () { viewSheet(); };
  LZ.act.hViewSet = function (el, v) { var d = CUR.d, cur = viewOf(d), k = v.charAt(0), x = v.slice(1); cur[k] = x; store.set('lz.view.' + d.course.id, cur.g + '|' + cur.h); if (k === 'h') LZ.closeSheet(); else viewSheet(); LZ.redraw(); };
  LZ.act.hCmpSheet = function () {
    var d = CUR.d, cur = cmpMode(d);
    if (!d.clubs.length) { LZ.toast('클럽에 들면 회원님들 기록과 비교할 수 있어요', 3500); return; }
    LZ.sheet('<h2>비교</h2><p class="muted">켜면 줄 아래에 "클럽 평균 우 3 · 22~"처럼 보여요. 누르면 그 홀에 가져와요.</p>' + [['off', '끔', '내 기록만'], ['avg', '클럽 평균', esc(d.cmp.name || '클럽') + ' · 공개 ' + d.cmp.n + '명'], ['mem', '클럽 회원', d.pick ? esc(d.pick.nick) : '공개한 회원 없음']].map(function (x) { return '<button type="button" class="opt ' + (cur === x[0] ? 'on' : '') + '" data-act="hCmp" data-v="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + (cur === x[0] ? ' · ✓ 지금' : '') + '</span></button>'; }).join('') +
      (cur !== 'off' ? '<div class="row2"><button type="button" class="btn g" data-act="hClub">비교할 클럽</button>' + (cur === 'mem' ? '<button type="button" class="btn g" data-act="hWho">비교할 회원</button>' : '') + '</div>' : ''));
  };
  LZ.act.hCmp = async function (el, v) {
    var d = CUR.d, cur = cmpMode(d);
    if (v === cur && v === 'avg') return LZ.act.hClub();
    if (v === cur && v === 'mem') return LZ.act.hWho();
    store.set('lz.cmpMode', v); LZ.closeSheet(); LZ.redraw();
    if (v === 'mem' && !d.authors.length) LZ.toast('이 코스를 공개한 클럽 회원이 아직 없어요', 3500);
  };
  LZ.act.hClub = function () {
    var d = CUR.d, cur = d.cmp.id, list = d.clubs.slice(); if (list.length > 1) list.push({ id: '_all', name: '내 모든 클럽 합쳐서' });
    LZ.sheet('<h2>어느 클럽과 비교할까요?</h2><p class="muted">클럽 평균은 이 코스를 공개한 회원님이 3명부터 보여요.</p>' + list.map(function (m) { return '<button type="button" class="opt ' + (cur === m.id ? 'on' : '') + '" data-act="hClubSet" data-v="' + esc(m.id) + '"><b>' + esc(m.name) + '</b>' + (cur === m.id ? '<span>✓ 지금 · 공개 ' + d.cmp.n + '명</span>' : '') + '</button>'; }).join(''));
  };
  LZ.act.hClubSet = async function (el, id) { store.set('lz.cmpBr', id); if (cmpMode(CUR.d) === 'off') store.set('lz.cmpMode', 'avg'); LZ.closeSheet(); reCourse(true); };
  LZ.act.hWho = function () {
    var d = CUR.d; if (!d.authors.length) { LZ.toast('이 코스를 공개한 클럽 회원이 아직 없어요', 3500); return; }
    LZ.sheet('<h2>비교할 회원</h2><p class="muted">' + esc(d.cmp.name) + ' · 이 코스 공개 기록 · 레벨 점수 높은 순</p>' + d.authors.map(function (a) { var on = d.pick && d.pick.uid === a.uid; return '<button type="button" class="opt whoopt ' + (on ? 'on' : '') + '" data-act="hWhoSet" data-v="' + esc(a.uid) + '">' + LZ.avatar({ nick: a.nick, img: a.img }, 'xs') + '<span class="t"><b>' + esc(a.nick) + '</b><span>' + LZ.lvPts(a.pts, d.lv) + ' · ' + a.filled + '홀 기록</span></span>' + (on ? '<b class="ck">✓</b>' : '') + '</button>'; }).join(''));
    LZ.fillImgs && LZ.fillImgs($('#layer'));
  };
  LZ.act.hWhoSet = function (el, uid) { store.set('lz.who.' + CUR.d.course.id, uid); store.set('lz.cmpMode', 'mem'); LZ.closeSheet(); reCourse(true); };
  /* 가져오기: 비교 줄(클럽 평균·회원 기록)을 내 기록 기준으로 환산해서 그 홀에(끊어 홀은 1st·2nd 함께) */
  function takeRec(d, i, bm) {
    var mode = cmpMode(d), c = d.course, L = layAt(c, i), cur = d.mine[i], rec = null;
    if (mode === 'avg') {
      var a = d.avg && d.avg[i]; if (!a) return null;
      if (L && a.s && nSh(c, i) === 2) rec = { r: 'f', t: '', d: a.s[0].lr < 0 ? 'L' : 'R', n: Math.abs(a.s[0].lr), p: LZ.sugOf(a.s[0].m, bm.g, bm.h), s2: { r: 'c', t: '', d: a.s[1].lr < 0 ? 'L' : 'R', n: Math.abs(a.s[1].lr), p: LZ.sugOf(a.s[1].m, bm.g, bm.h) } };
      else if (!a.none) rec = { r: 'f', t: '', d: a.lr < 0 ? 'L' : 'R', n: Math.abs(a.lr), p: LZ.sugOf(a.m, bm.g, bm.h) };
      if (rec) rec.o = cur.o || '';
      return rec ? { rec: rec, who: '클럽 평균' } : null;
    }
    var o = d.pick && d.pick.recs[i]; if (!o || !o.r) return null;
    rec = { r: o.r, t: o.t, d: o.d, n: o.n, p: LZ.conv(o.p, o.g, o.h, bm.g, bm.h), o: o.o || cur.o || '' };
    if (L && o.s2) rec.s2 = { r: o.s2.r, t: o.s2.t || '', d: o.s2.d, n: o.s2.n, p: LZ.conv(o.s2.p, o.g, o.h, bm.g, bm.h) };
    if (rec.s2 && lay2At(c, i) && o.s3) rec.s3 = { r: o.s3.r, t: o.s3.t || '', d: o.s3.d, n: o.s3.n, p: LZ.conv(o.s3.p, o.g, o.h, bm.g, bm.h) };
    return { rec: rec, who: LZ.nim(d.pick.nick) + ' 기록' };
  }
  LZ.act.cmpTake = async function (el, i) {
    i = +i; var d = CUR.d, bm = basisOf(d), mode = cmpMode(d), cur = d.mine[i], t = takeRec(d, i, bm); if (!t) return;
    var rec = t.rec, sh = function (x) { return LZ.refTxt(x) + ' ' + LZ.lrPlain(x) + ' · 볼스피드 ' + LZ.bsTxt(x.p); };
    if (!(await LZ.confirm((i + 1) + '홀에 ' + t.who + '을 가져올까요?', (cur.r ? '지금 내 기록(' + sh(cur) + ')이 바뀌어요. ' : '') + LZ.MODE[bm.g] + ' · ' + LZ.HL[bm.h] + ' 기준으로 바꿔서 넣어요: ' + sh(rec) + (rec.s2 ? ' / 2nd ' + sh(rec.s2) : '') + '. 가져온 뒤 내 손에 맞게 고치세요.', '가져오기'))) return;
    rec = Object.assign({}, cur, rec, { g: bm.g, h: bm.h, i: cur.i || '', hs: cur.hs || [] }); if (!layAt(d.course, i)) delete rec.s2; if (!rec.s2 || !lay2At(d.course, i)) delete rec.s3; delete rec.chg;
    try {
      var out = await LZ.api('save', { cid: d.course.id, items: [{ i: i, rec: rec }], g: bm.g, h: bm.h });
      d.mine[i] = Object.assign({}, rec, { upd: out.upd }); if (!d.mode) d.mode = out.mode || { g: bm.g, h: bm.h };
      if (mode === 'mem') LZ.api('use', { cid: d.course.id, from: d.pick.uid, cmp: d.cmp.id }).catch(function () {});
      LZ.toast((i + 1) + '홀에 가져왔어요'); LZ.redraw();
    } catch (e) { LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.importAll = async function () {
    var d = CUR.d, src = d.pick, bm = basisOf(d), n = nOf(d.course), items = [];
    src.recs.forEach(function (r, i) { if (i < n && r.r && !d.mine[i].r) { var x = Object.assign({}, r, { p: LZ.conv(r.p, r.g, r.h, bm.g, bm.h), g: bm.g, h: bm.h, i: '', hs: [] }); delete x.ohs; delete x.chg; if (r.s2 && layAt(d.course, i)) x.s2 = Object.assign({}, r.s2, { p: LZ.conv(r.s2.p, r.g, r.h, bm.g, bm.h) }); else delete x.s2; if (x.s2 && r.s3 && lay2At(d.course, i)) x.s3 = Object.assign({}, r.s3, { p: LZ.conv(r.s3.p, r.g, r.h, bm.g, bm.h) }); else delete x.s3; items.push({ i: i, rec: x }); } });
    if (!items.length) { LZ.toast('가져올 빈 홀이 없어요'); return; }
    if (!(await LZ.confirm(LZ.nim(src.nick) + ' 기록을 가져올까요?', '빈 홀 ' + items.length + '개에 ' + LZ.MODE[bm.g] + ' · ' + LZ.HL[bm.h] + ' 기준으로 바꿔서 넣어요. 가져온 뒤 내 손에 맞게 고치세요.', '가져오기'))) return;
    try { await LZ.api('save', { cid: d.course.id, items: items, g: bm.g, h: bm.h, src: src.uid }); await LZ.api('use', { cid: d.course.id, from: src.uid, cmp: d.cmp.id }).catch(function () {}); LZ.toast('가져왔어요 · ' + items.length + '홀'); reCourse(true); } catch (e) { LZ.toast(LZ.errText(e), 5000); }
  };
  /* 예전 "홀 기록" 화면 주소는 플레이 화면으로 */
  LZ.screens.edit = { tab: 'courses', show: function (p) { LZ.go('play', { id: p.id, hole: p.i || 0 }, { replace: true }); } };

  /* ═════════ 플레이(v8): 한 홀씩, 조정 칸·아래 막대는 모든 홀에서 같은 자리 ═════════ */
  var ED = null, PL = null;
  function plState(cid) {
    if (!PL || PL.cid !== cid) { PL = store.json('lz.pl.' + cid); if (!PL || PL.cid !== cid || Date.now() - (PL.at || 0) > 12 * 3600000) PL = { cid: cid, orig: {}, pts: 0, at: Date.now() }; }
    return PL;
  }
  function plKeep() { if (PL) { PL.at = Date.now(); store.setJSON('lz.pl.' + PL.cid, PL); } }
  function plReset(cid) { PL = { cid: cid, orig: {}, pts: 0, at: Date.now() }; plKeep(); }
  function sayOn() { return store.get('lz.say') === '1'; }
  function sayBtns() { var on = sayOn(); return '<span class="sndw"><button type="button" class="tb snd' + (on ? ' on' : '') + '" data-act="say" aria-pressed="' + on + '" aria-label="홀 안내 ' + (on ? '켜짐 · 누르면 끔' : '꺼짐 · 누르면 켬') + '" title="홀 안내"><span class="gat9">' + (on ? '소리 켬' : '소리 끔') + '</span></button><button type="button" class="tb sagain" data-act="sayNow" aria-label="홀 안내 다시 듣기" title="다시 듣기"' + (on ? '' : ' disabled hidden') + '><span class="gat9">다시</span></button></span>'; }
  function playHdr() { return LZ.hdr('플레이', { back: true, nosub: 1, sound: sayBtns(), noRf: 1 }); }
  /** v9.1.3 쉬운 기록: 좌우 · 볼스피드만 크게(처음엔 켜짐 — 기록이 아직 없는 분) */
  function easyOn() { return store.get('lz.easy') !== '0'; }   // v9.5 누구나 기본은 간단히(좌우 · 볼스피드 · 다음) — 설정에서 끌 수 있어요
  var EASYX = false;
  LZ.act.plMoreEz = function () { EASYX = !EASYX; document.body.classList.toggle('easyx', EASYX); var b = $('.more9e'); if (b) b.innerHTML = EASYX ? '− 접기' : '방향 기준 바꾸기 <small>첫화면 · 홀컵 · 직접</small>'; if (typeof fitPad === 'function') fitPad(); };
  var HARD = ['좌우가 뭔지', '볼스피드 숫자', '저장이 됐는지', '글씨가 작아요', '파 · 거리 넣기', '끊어치기 · 주의', '기타'];
  LZ.act.plHard = function () {
    LZ.sheet('<h2>어디가 어려우세요?</h2><p class="muted">누르면 우리 클럽 캡틴이 도와드려요(관리자에게는 이름 없이)</p><div class="chips9">' + HARD.map(function (w) { return '<button type="button" data-act="plHardGo" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn" data-act="plCoachAgain">사용법 다시 보기</button>' +
      (easyOn() ? '' : '<button type="button" class="btn g" data-act="plEasy">쉬운 기록으로 바꾸기</button>'));
  };
  LZ.act.plHardGo = function (el, v) { LZ.api('hard', { what: v, scr: 'play' }).catch(function () {}); LZ.closeSheet(); if (v === '글씨가 작아요' && !LZ.big.get()) { LZ.big.set(true); LZ.redraw(); LZ.toast('글씨를 크게 바꿨어요 · 위 가 단추로 돌아가요', 3500); return; } LZ.toast('알려 주셔서 고마워요. 캡틴이 도와드릴 거예요', 3000); if (v === '좌우가 뭔지' || v === '볼스피드 숫자' || v === '저장이 됐는지') LZ.act.plCoachAgain(); };
  LZ.act.plCoachAgain = function () { LZ.closeSheet(); store.del('lz.coach.play9'); playCoach(); };
  LZ.act.plEasy = function () { LZ.closeSheet(); store.set('lz.easy', '1'); EASYX = false; rep(); LZ.toast('쉬운 기록 · 설정에서 끌 수 있어요', 3000); };
  function playCoach() {
    LZ.coach('play9', [
      { sel: '.pfix .ctlp .ctr2', text: '<b>① 방향 · 좌우</b><br>스크린에서 공이 왼쪽으로 갔으면 ◀, 오른쪽이면 ▶를 눌러요. 똑바로 갔으면 그대로 두세요.' },
      { sel: '.pfix .ctlp .vd + .ctr2', text: '<b>② 볼스피드</b><br>스크린에 나온 볼스피드 숫자에 ▼▲로 맞춰요. 0.5씩 움직여요.' },
      { sel: '.pfix [data-act="plNext"]', text: '<b>③ 다음 = 저장</b><br>다 맞췄으면 [다음]. 수첩에 저장되고 다음 홀로 가요.' }
    ]);
  }
  /** 새 샷 기본값: 마지막 샷은 홀컵, 그 앞 샷은 첫화면에서 */
  function newShot(c, i, k, v, a) { var last = k > 0 && k === nSh(c, i) - 1; return { r: last ? 'c' : 'f', t: '', d: a && a.lr < 0 ? 'L' : 'R', n: a ? Math.abs(a.lr) : 0, p: LZ.half(a ? LZ.sugOf(a.m, v.g, v.h) : baseOf(c, i, k, v)) }; }
  /* ═════════ 플레이(v9): 위 = 홀 · 가운데 = 샷 구역(1st · 2nd · 3rd) · 아래 = 조정 칸. “다음” = 저장하고 넘어가기 ═════════ */
  /** 한 홀을 고칠 준비(ED): 플레이 화면과 수첩 표의 줄 고치기 창이 같이 써요 */
  function edInit(d, i, shot) {
    var c = d.course, v = viewOf(d); plState(c.id);
    var bm = basisOf(d), L = layAt(c, i), M = lay2At(c, i), ns = nSh(c, i);
    if (PL.orig[i] === undefined) { PL.orig[i] = clone(d.mine[i]); plKeep(); }
    var r = clone(d.mine[i]), isNew = !r.r, av = d.avg && d.avg[i], a1 = av && !av.none && !L ? av : av && av.s && ns === 2 ? av.s[0] : null, a2 = av && av.s && ns === 2 ? av.s[1] : null;
    var sim = isNew && !L && !a1 && hasDist(c, i) ? simRec(d, i) : null;
    if (sim) a1 = { m: LZ.distOf(LZ.conv(sim.r.p, sim.r.g, sim.r.h, v.g, v.h), v.g, v.h) + (+c.holes[i][1] - sim.m), lr: lrNum(sim.r) };   // 거리 차이만큼 볼스피드를 옮겨요
    if (isNew) { var s0 = newShot(c, i, 0, v, a1); r.g = bm.g; r.h = bm.h; r.r = sim ? sim.r.r : 'f'; r.t = sim ? sim.r.t || '' : ''; r.d = s0.d; r.n = s0.n; r.p = LZ.conv(s0.p, v.g, v.h, bm.g, bm.h); }
    var fresh2 = false, fresh3 = false;
    if (L && !r.s2) { var x2 = newShot(c, i, 1, v, a2); x2.p = LZ.conv(x2.p, v.g, v.h, r.g, r.h); r.s2 = x2; fresh2 = !isNew; }
    if (M && !r.s3) { var x3 = newShot(c, i, 2, v, null); x3.p = LZ.conv(x3.p, v.g, v.h, r.g, r.h); r.s3 = x3; fresh3 = !isNew; }
    if (!L) delete r.s2; if (!M) delete r.s3;
    ED = { d: d, i: i, r: r, isNew: isNew, dirty: fresh2 || fresh3, v: v, shot: Math.max(0, Math.min(ns - 1, shot || 0)), note: false, disp: [] };
    ED.disp[0] = isNew ? newShot(c, i, 0, v, a1).p : LZ.conv(r.p, r.g, r.h, v.g, v.h);
    if (L) ED.disp[1] = isNew || fresh2 ? newShot(c, i, 1, v, a2).p : LZ.conv(r.s2.p, r.g, r.h, v.g, v.h);
    if (M) ED.disp[2] = isNew || fresh3 ? newShot(c, i, 2, v, null).p : LZ.conv(r.s3.p, r.g, r.h, v.g, v.h);
  }
  LZ.screens.play = {
    wake: true, nobar: true,
    show: async function (p, root, alive) {
      if (!(CUR.d && CUR.id === p.id)) root.innerHTML = playHdr() + LZ.skeleton(3);   /* 가진 코스면 빈 화면 없이 바로 */
      var d = await loadCourse(p.id, false, true); if (!alive()) return;
      var c = d.course, n = nOf(c);
      plState(c.id);
      if (p.done) { ED = null; BIGV = false; bigOff(); paintDone(root, d, p.done); return; }
      var i = Math.max(0, Math.min(n - 1, p.hole || 0)), v = viewOf(d);
      store.set('lz.playAt.' + c.id, String(i));
      edInit(d, i, +p.shot || 0);
      LZ.guard = { dirty: function () { return ED && ED.dirty; }, ask: async function () { var x = await LZ.dialog({ title: '고친 내용을 저장할까요?', cancel: 'stay', buttons: [{ label: '저장하고 나가기', kind: 'y', value: 'save' }, { label: '저장하지 않고 나가기', kind: 'r', value: 'drop' }, { label: '계속 고치기', kind: 'g', value: 'stay' }] }); if (x === 'save') return await plSaveHole(); return x === 'drop'; } };
      paintPlay(root);
      if (p.auto && sayOn()) setTimeout(function () { if (ED && ED.i === i) LZ.act.sayNow(); }, 250);
    }
  };
  /** 비슷한 거리 홀(같은 코스 · 같은 파 · ±3m · 한 번에 치는 홀)의 내 기록 — 처음 적는 홀의 시작 값으로 */
  function simRec(d, i) { var c = d.course, h = c.holes[i], best = null; for (var j = 0; j < 18; j++) { var r = d.mine[j]; if (j === i || !r.r || layAt(c, j) || !hasDist(c, j) || +c.holes[j][0] !== +h[0]) continue; var df = Math.abs(c.holes[j][1] - h[1]); if (df <= 3 && (!best || df < best.df)) best = { df: df, r: r, m: +c.holes[j][1] }; } return best; }
  function curShot() { return shotOf(ED.r, ED.shot) || ED.r; }
  function hdEditable(c, i) { return !!(c.hEd && c.hEd[i]) || !!c.canEdit || S.user.kind === 'admin'; }
  function parLine(c, i) { var h = c.holes[i]; return LZ.parMk(h[0]); }
  /* v9.24 파 · 거리가 비어 있으면 홀 이름 바로 아래에서 넣어요(코스 정보 고치기로 가지 않아도 됨) */
  function pinForm(c, i) {
    var h = c.holes[i] || [0, 0]; if ((+h[0] && +h[1] > 0) || !hdEditable(c, i)) return '';
    if (!PIN || PIN.k !== c.id + ':' + i) PIN = { k: c.id + ':' + i, par: +h[0] || 0, m: +h[1] > 0 ? LZ.fmtM(h[1]) : '' };
    return '<div class="hdempty pin9"><div class="pinr9"><div><small>파</small><div class="pinp9" role="group" aria-label="파">' + [3, 4, 5].map(function (v) { return '<button type="button" class="' + (PIN.par === v ? 'on' : '') + '" data-act="plParIn" data-v="' + v + '" aria-pressed="' + (PIN.par === v) + '"' + (c.std && !c.canEdit && +h[0] && v !== +h[0] ? ' disabled' : '') + '>' + v + '</button>'; }).join('') + '</div></div><label><small>거리 (m)</small><input type="text" inputmode="decimal" id="plMIn" maxlength="5" placeholder="–" value="' + esc(PIN.m) + '"></label><button type="button" class="btn" data-act="plHdIn">저장</button></div></div>';
  }
  function playHead() {
    var d = ED.d, c = d.course, i = ED.i, h = c.holes[i], v = ED.v, bm = basisOf(d), vdiff = v.g !== bm.g || v.h !== bm.h, sl = slAt(c, i), nx = i + 1 < nOf(c) ? i + 1 : -1;
    return '<div class="cname">' + esc(c.name) + (vdiff ? ' · <span class="hmode9">' + LZ.modeTxt(v) + '</span>' : '') + '</div>' +
      '<div class="hrow9"><span class="hbig9" aria-label="' + (i > 8 ? (i - 8) + '홀, 전체 ' + (i + 1) + '홀' : (i + 1) + '홀') + '">' + (i > 8 ? i - 8 : i + 1) + '<small>홀</small>' + (i > 8 ? '<small class="hn2">(' + (i + 1) + '홀)</small>' : '') + '</span>' +
      '<button type="button" class="hpd9" data-act="plHd" aria-label="' + (i + 1) + '홀 파 · 거리 고치기">' + (+c.holes[i][0] ? parLine(c, i) : '<span class="hset9">파 · 거리 넣기</span>') + (hasDist(c, i) ? '<span class="dot9">·</span><span class="hd9' + (sl ? (sl === 'up' ? ' up' : ' dn') : '') + '">' + LZ.fmtM(h[1]) + '<small>m</small>' + (sl ? (sl === 'up' ? '↑' : '↓') : '') + '</span>' : '') + '</button></div>' +
      (nx >= 0 && hasDist(c, nx) ? '<div class="nxp" aria-label="다음 홀 미리 보기">다음 ' + (nx > 8 ? (nx - 8) + '홀 (' + (nx + 1) + '홀)' : (nx + 1) + '홀') + ' · ' + LZ.parMk(c.holes[nx][0]) + ' · ' + LZ.fmtM(c.holes[nx][1]) + 'm' + (nSh(c, nx) > 1 ? ' · 끊어치기 ' + nSh(c, nx) + '번' : '') + '</div>' : '');
  }
  function playBody() {
    var d = ED.d, c = d.course, i = ED.i, r = ED.r, v = ED.v, L = layAt(c, i), ns = nSh(c, i), sl = slAt(c, i), lay = !!(L && r.s2), sh = lay ? ED.shot : 0;
    var dim = ED.isNew && !ED.dirty;
    var dirI = LZ.kw('방향 · 좌우', '<b>방향</b>은 어디서 잰 칸인지예요: <b>첫화면</b> · <b>홀컵</b> · <b>직접</b>(내가 정한 곳). ◀▶는 한 칸씩.' + (lay ? ' 끊어치는 홀은 샷마다 한 줄이에요. 줄을 누르면 아래 단추가 그 줄을 고쳐요. 마지막 샷은 처음에 <b>홀컵</b>이에요.' : ''));
    var bsI = LZ.kw('볼스피드', '<b>17~</b> = 17 넘게 18 전까지 · <b>~18</b> = 18까지 · 8 미만은 <b>Min</b>, 40 넘으면 <b>Max</b>. ▼▲는 0.5씩, 길게 누르면 빨리. 기준과 1 넘게 다르면 기준 줄에 차이가 보여요.' + (lay ? ' 샷마다 그 샷 거리로 기준을 계산해요.' : ''));
    var aim;
    if (lay) {
      var row = function (k) {
        var x = shotOf(r, k), dp = ED.disp[k], base = baseOf(c, i, k, v), bp = LZ.bsParts(dp);
        return '<button type="button" class="shotr zn s' + (k + 1) + (sh === k ? ' on' : '') + '" data-act="plShot" data-v="' + k + '" aria-pressed="' + (sh === k) + '" aria-label="' + SHN[k] + ' 고르기">' +
          '<span class="sl"><small><span class="shb">' + SHN[k] + '</span> ' + LZ.fmtM(shotDist(c, i, k)) + 'm · <b>' + esc(LZ.refTxt(x)) + '</b></small><span class="bv lrb">' + LZ.lrTxt(x) + '</span></span><span class="vl" aria-hidden="true"></span>' +
          '<span class="sl r"><small>기준 <b>' + LZ.bsTxt(base) + '</b> ' + dTxt(dp, base, sl) + '</small><span class="bv' + (sh === k ? ' pbig' : '') + (dim && !k ? ' dim' : '') + '" data-bs="' + bp.v + '">' + bp.t + '</span>' + bar9(dp, 'lgb') + '</span></button>';
      };
      var rows = ''; for (var k = 0; k < ns; k++) rows += row(k);
      aim = '<section class="aim lay" aria-label="방향, 좌우, 볼스피드"><div class="lbl" style="grid-area:1/1">' + dirI + '</div><div class="lbl r" style="grid-area:1/3">' + bsI + '</div><div class="shots n' + ns + '">' + rows + '</div></section>';
    } else {
      if (OFFC !== c.id) { OFFC = c.id; OFF9 = 0; } var base = baseOf(c, i, 0, v), b = LZ.bsParts(ED.disp[0] + (r.r ? OFF9 : 0));
      /* 9.14 한 화면에: 맨 위 줄 = 방향 기준(첫화면 · 홀컵 · 직접)을 바로 고름 · 아래 줄 = 좌우 | 볼스피드 */
      aim = '<section class="aim aim9s" aria-label="방향, 좌우, 볼스피드"><div class="seg ref9" role="group" aria-label="방향 기준">' + [['f', '첫화면'], ['c', '홀컵'], ['u', r.r === 'u' && r.t ? r.t : '직접']].map(function (x) { return '<button type="button" class="' + (r.r === x[0] ? 'on' : '') + '" data-act="plRef" data-v="' + x[0] + '" aria-pressed="' + (r.r === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="a9row"><div class="a9c"><small>방향 · 좌우</small><div class="val lrb' + (dim ? ' dim' : '') + '" aria-live="polite">' + LZ.lrTxt(r) + '</div></div><span class="dvd" aria-hidden="true"></span>' +
        '<div class="a9c r"><small class="vref">볼스피드 · ' + (hasDist(c, i) ? '기준 <b>' + LZ.bsTxt(base) + '</b>' : '<span class="nod9">거리 없음</span>') + '</small><div class="val bsv pbig' + (dim ? ' dim' : '') + '" data-bs="' + b.v + '" aria-live="polite">' + b.t + '</div></div></div></section>';
    }
    /* 최근 3번 값 */
    var hs = r.hs && r.hs.length ? r.hs.slice(-3).map(function (x) { return LZ.fmtDate(x[0]) + ' ' + LZ.bsTxt(LZ.conv(x[1], r.g, r.h, v.g, v.h)) + '(' + LZ.lrPlain({ d: x[2] < 0 ? 'L' : 'R', n: Math.abs(x[2] || 0) }) + ')'; }).join(' → ') : '';
    var oh = r.ohs && r.ohs.length ? r.ohs[r.ohs.length - 1] : null;
    if (oh && oh.one) { var ps = [oh.one].concat(oh.s2 ? [oh.s2] : []).concat(oh.s3 ? [oh.s3] : []); hs += (hs ? ' · ' : '') + '예전 ' + ps.map(function (x, k) { return (ps.length > 1 ? SHN[k] + ' ' : '') + esc(LZ.refTxt(x)) + ' ' + LZ.lrPlain(x) + ' ' + LZ.bsTxt(LZ.conv(x.p, r.g, r.h, v.g, v.h)); }).join(' · '); }
    var noteTx = r.o ? hiNote(r.o) : '없음';
    var cutTx = L ? '끊어치기 <b>' + ns + '</b>' : '끊어치기';
    return playHead() + pinForm(c, i) + courseNote(d) +
      (SIMPLE ? '' : '<div class="opts9">' + '<button type="button" class="chip9' + (L ? ' on' : '') + '" data-act="plLaySheet">' + cutTx + LZ.ic('down') + '</button>' +
      '<button type="button" class="chip9' + (caN(c, i) ? ' on' : '') + '" data-act="plSlope">' + (caN(c, i) ? '주의 <b>' + caN(c, i) + '</b>' : '주의하기') + LZ.ic('down') + '</button>' +
      '<button type="button" class="chip9 memo9' + (r.o ? ' on' : '') + (r.chg ? ' chg' : '') + '" data-act="plNoteTgl" aria-expanded="' + !!ED.note + '" aria-controls="notep">' + (r.chg ? '기준 바뀜' : '지난 값') + LZ.ic('down') + '</button></div>') +
      aim + '<div class="act9r"></div>' + holeNotes(i, r) +
      '<div class="notep" id="notep"' + (ED.note && !SIMPLE ? '' : ' hidden') + '>' +
      (r.chg ? '<p class="chgn">다른 회원님이 끊는 거리 · 주의를 바꿔서 기준이 바뀌었어요. 확인하고 저장하면 표시가 없어져요.</p>' : '') +
      '<div class="hs"><span>' + (hs ? '지난 값 ' + hs : '지난 값 없음') + '</span>' + ((r.ohs && r.ohs.length) || (r.hs && r.hs.length) ? '<button type="button" data-act="plUndo">예전 값으로</button>' : '') + '</div></div>';
  }
  /** v9.6 특이사항 두 칸: 위 = 코스 전체(어느 홀에서나 같은 글, 강조) · 아래 = 이 홀(메모 + 주의 표시) */
  var CN_Q = ['공이 많이 튐', '5~10m 적게 치기', '5~10m 크게 치기', '특이 홀이 많음'];   // v9.19 네 가지만
  var HN_Q = ['끊어치기', '홀컵 바로가기', '망치기', '나무 조심', '바위 조심', '헤비러프', '말뚝 무시', '화단 통과됨'];   // v9.19 여덟 가지만
  function noteLines(o) { return String(o || '').split('\n').map(function (x) { return x.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }).filter(Boolean).slice(0, 3); }
  /** 줄 = 말머리 + 글. 말머리는 미리 만든 낱말 가운데 맨 앞에 온 것 */
  function lineParts(t) { for (var k = 0; k < HN_Q.length; k++) { var w = HN_Q[k]; if (t === w || t.indexOf(w + ' ') === 0) return { k: w, t: t.slice(w.length).replace(/^\s+/, '') }; } return { k: '', t: t }; }
  function lineHtml(t) { var x = lineParts(t); return (x.k ? '<b class="hk9">' + esc(x.k) + '</b>' : '') + (x.t ? ' ' + hiNote(x.t) : ''); }
  function courseNote(d) {
    var cn = d.cnote || '';
    return '<button type="button" class="nr9 co cn9p' + (cn ? ' on' : '') + '" data-act="plCnote"><span class="k">코스</span><span class="v">' + (cn ? hiNote(cn) : '<em>코스 전체 특이사항</em>') + '</span>' + LZ.ic(cn ? 'edit' : 'plus') + '</button>';
  }
  function holeNotes(i, r) {
    var ls = noteLines(r.o), h = '<section class="nc9 hn9' + (ls.length > 2 ? ' n3' : '') + '" aria-label="' + (i + 1) + '홀 특이사항">';
    ls.forEach(function (t, k) { h += '<button type="button" class="nr9 ho on" data-act="plHnote" data-v="' + k + '">' + (k ? '<span class="k"></span>' : '<span class="k">홀</span>') + '<span class="v">' + lineHtml(t) + '</span>' + LZ.ic('edit') + '</button>'; });
    if (ls.length < 2) h += '<button type="button" class="nr9 ho add" data-act="plHnote" data-v="' + ls.length + '">' + (ls.length ? '<span class="k"></span>' : '<span class="k">홀</span>') + '<span class="v"><em>' + (ls.length ? '한 줄 더 적기' : '이 홀 특이사항 적기') + '</em></span>' + LZ.ic('plus') + '</button>';
    return h + '</section>';
  }
  var HN = null;
  function hnPaint() {
    var cur = $('#plO'); if (cur && $('#hnsheet')) HN.t = cur.value;                // 말머리를 바꿔도 적던 글은 그대로
    var html = '<div id="hnsheet"><h2>' + (ED.i + 1) + '홀 특이사항 ' + (HN.k + 1) + '번째 줄</h2><p class="muted" style="margin-top:0">말머리를 고르고 뒤에 글을 적어요 · 두 줄까지</p>' +
      '<div class="q9 hq9">' + HN_Q.map(function (w) { return '<button type="button" class="' + (HN.key === w ? 'on' : '') + '" data-act="plOq" data-v="' + esc(w) + '" aria-pressed="' + (HN.key === w) + '">' + esc(w) + '</button>'; }).join('') + '</div>' +
      '<div class="hni9">' + (HN.key ? '<b class="hk9">' + esc(HN.key) + '</b>' : '') + '<input type="text" id="plO" class="in" maxlength="24" value="' + esc(HN.t) + '" placeholder="' + (HN.key ? '뒤에 적을 말(선택) · 예: 30m에서' : '말머리를 고르거나 바로 적어요') + '" aria-label="특이사항 글" enterkeyhint="done"></div>' +
      '<button type="button" class="btn" data-act="plHnSave">넣기</button>' + (HN.old ? '<button type="button" class="btn g" data-act="plHnSave" data-v="del">이 줄 지우기</button>' : '') + '</div>';
    if ($('#hnsheet')) $('#hnsheet').outerHTML = html; else LZ.sheet(html, { stack: !!(ED && ED.sheet) });
    var t = $('#plO'); if (t) t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); LZ.act.plHnSave(); } });
  }
  LZ.act.plHnote = function (el, v) {
    if (!ED || ED.empty) return; var ls = noteLines(ED.r.o), k = Math.max(0, Math.min(ls.length, +v || 0, ls.length > 2 ? 2 : 1)), x = lineParts(ls[k] || '');
    HN = { k: k, key: x.k, t: x.t, old: !!ls[k] }; hnPaint();
  };
  LZ.act.plOq = function (el, w) { if (!HN) return; HN.key = HN.key === w ? '' : w; hnPaint(); var t = $('#plO'); if (t) t.focus(); };
  LZ.act.plHnSave = function (el, v) {
    if (!HN || !ED) return; var t = $('#plO'), txt = t ? t.value.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 24) : '', ls = noteLines(ED.r.o);
    var line = v === 'del' ? '' : ((HN.key ? HN.key + (txt ? ' ' : '') : '') + txt);
    if (line) ls[HN.k] = line; else ls.splice(HN.k, 1);
    var o = ls.filter(Boolean).slice(0, 3).join('\n'); if (o !== (ED.r.o || '')) { ED.r.o = o; ED.dirty = true; }
    HN = null; var hs9 = $('#hnsheet'); if (ED.sheet && hs9) { var sh9 = hs9.closest('.sheet'); if (sh9 && sh9.parentNode) sh9.parentNode.removeChild(sh9); } else LZ.closeSheet(); rep();
  };
  function noteD() { return LZ.cur().name === 'play' && ED ? ED.d : (CUR && CUR.d) || null; }
  LZ.act.plCnote = function () {
    var D0 = noteD(); if (!D0) return; var cur = D0.cnote || '';
    var sh = LZ.sheet('<h2>코스 전체 특이사항</h2><p class="muted" style="margin-top:0">' + esc(D0.course.name) + ' · 어느 홀에서나 위에 보여요 · 나만 봐요</p>' +
      '<textarea id="cnIn" class="in" rows="2" maxlength="60" placeholder="예: 공이 많이 튐 · 평소보다 5~10m 적게 치기">' + esc(cur) + '</textarea>' +
      '<div class="q9">' + CN_Q.map(function (w) { return '<button type="button" data-act="plCnQ" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn" data-act="plCnSave">저장</button>' + (cur ? '<button type="button" class="btn g" data-act="plCnSave" data-v="del">지우기</button>' : ''));
    var t = $('#cnIn', sh); if (t && !cur) setTimeout(function () { t.focus(); }, 200);
  };
  LZ.act.plCnQ = function (el, w) { var t = $('#cnIn'); if (!t) return; var has = t.value.split(' · ').indexOf(w) >= 0; t.value = (has ? t.value.split(' · ').filter(function (x) { return x !== w; }).join(' · ') : (t.value ? t.value + ' · ' : '') + w).slice(0, 60); };
  LZ.act.plCnSave = async function (el, v) {
    var t = $('#cnIn'), text = v === 'del' ? '' : (t ? t.value : '');
    var D0 = noteD(); if (!D0) return;
    try { var r = await LZ.api('cnoteSet', { cid: D0.course.id, text: text }); D0.cnote = r.cnote; if (CUR && CUR.d && CUR.d.course.id === D0.course.id) CUR.d.cnote = r.cnote; LZ.closeSheet(); if (LZ.cur().name === 'play') rep(); else LZ.redraw(); LZ.toast(r.cnote ? '코스 전체 특이사항을 저장했어요' : '지웠어요', 2000); }
    catch (e) { LZ.toast(LZ.errText(e), 4000); }
  };
  function playFix() {
    var d = ED.d, c = d.course, i = ED.i, n = nOf(c), ns = nSh(c, i), lay = !ED.empty && !!(layAt(c, i) && ED.r.r && ED.r.s2), sh = lay ? ED.shot : 0, sx = ED.empty ? null : curShot();
    var st = ED.empty ? '파 · 거리를 넣으면 기록할 수 있어요' : ED.dirty ? '● 고침 · “다음”을 누르면 저장' : ED.isNew ? '기준값 · “다음”을 누르면 수첩에 적혀요' : '내 수첩 기록이에요';
    var nxt = lay && sh < ns - 1 ? SHN[sh + 1] + ' ›' : (i >= n - 1 ? '끝내기 ›' : '다음 ›');
    var nav = '<div class="pbar2"><button type="button" class="offc9' + (OFF9 ? ' on' : '') + '" data-act="plOffSheet" aria-label="오늘 전체 볼스피드 높게 낮게 보기">전체 ' + (OFF9 ? (OFF9 > 0 ? '+' : '') + OFF9 : '그대로') + ' ▾</button><div class="pst saved' + (ED.dirty ? ' no' : '') + '">' + (lay ? SHN[sh] + ' · ' : '') + st + '</div><div class="pbtns pnav"><button type="button" class="btn g" data-act="plNav" data-v="-1"' + (i <= 0 && !sh ? ' disabled' : '') + '>‹ ' + (sh ? SHN[sh - 1] : '이전') + '</button><button type="button" class="btn" data-act="plNext">' + nxt + '</button></div></div>';
    if (ED.empty) return '<div class="pfix" id="pfix">' + nav + '</div>';
    return '<div class="pfix" id="pfix"><div class="ctlp"><div class="ctr2"><button type="button" class="stp tri" data-act="plLr" data-v="-1" aria-label="좌로 한 칸">' + LZ.ic('tl') + '<small>좌</small></button><button type="button" class="stp tri" data-act="plLr" data-v="1" aria-label="우로 한 칸">' + LZ.ic('tr') + '<small>우</small></button></div>' +
      '<span class="vd" aria-hidden="true"></span><div class="ctr2"><button type="button" class="stp tri" data-act="plP" data-v="-0.5" data-hold="1" aria-label="볼스피드 0.5 낮추기">' + LZ.ic('td') + '<small>낮게</small></button><button type="button" class="stp tri" data-act="plP" data-v="0.5" data-hold="1" aria-label="볼스피드 0.5 높이기">' + LZ.ic('tu') + '<small>높게</small></button></div>' +
      '</div>' + nav + '</div>';
  }
  /* 조정 칸(#pfix)은 모든 홀에서 같은 자리. 그 위 내용은 자기 칸(.play3) 안에서만 스크롤 */
  function fitPad() {
    var f = $('#pfix'), w = $('.play3'); if (!f || !w) return;
    LZ.sto(0);
    var top = w.getBoundingClientRect().top, h = Math.max(160, Math.floor(f.getBoundingClientRect().top - top));
    w.style.height = h + 'px'; w.style.paddingBottom = '';
  }
  function paintPlay(root) {
    root = root || $('#app');
    root.innerHTML = playHdr() + '<div class="wrap play3 play2 v9play">' + playBody() + '</div>' + playFix();
    var ez = easyOn() && !ED.empty; document.body.classList.toggle('easy9', ez); document.body.classList.toggle('easyx', ez && EASYX);
    var tp = !SIMPLE && ED.d && ED.d.tips; if (tp && !ED.empty) { var tw = root.querySelector('.v9play'); if (tw) tw.insertAdjacentHTML('afterbegin', '<button type="button" class="tip9c" data-act="plTips">' + LZ.ic('bulb') + '<b>클럽 팁</b>' + (tp[ED.i] ? '<span>' + tp[ED.i] + '</span>' : '<small>첫 팁 남기기</small>') + '</button>'); }   // v9.3
    var hr9 = root.querySelector('.v9play .hrow9'); if (hr9 && !ED.empty) hr9.insertAdjacentHTML('beforeend', '<button type="button" class="bgb9" data-act="plBig" aria-label="크게 보기">확대</button>');   /* v9.30 */
    if (BIGV) bigPaint(); else bigOff();
    fitPad();
    if (!ED.empty && !BIGV) setTimeout(function () { if (!BIGV) playCoach(); }, 450);
    var o = $('#plO'); if (o) o.addEventListener('input', function () { ED.r.o = o.value; ED.dirty = true; var t = $('.nrow .tx'); if (t) { t.innerHTML = o.value ? hiNote(o.value) : '없음'; t.classList.toggle('e', !o.value); } var ps = $('.pfix .pst'); if (ps) { ps.textContent = '● 고침 · “다음”을 누르면 저장'; ps.classList.add('no'); } });
  }
  /* v9.30 크게 보기: 멀리서도 보이게 홀 · 파 거리 · 방향 · 볼스피드 · 특이사항만 화면 가득 — 이전/다음으로 넘기고, 고칠 때는 닫기 */
  var BIGV = false;
  function bigOff() { var e = document.getElementById('bigv9'); if (e) e.remove(); }
  function bigPaint() {
    bigOff(); if (!ED || ED.empty || LZ.cur().name !== 'play') { BIGV = false; return; }
    var d = ED.d, c = d.course, i = ED.i, r = ED.r, h = c.holes[i] || [0, 0], L = layAt(c, i), ns = L && r.s2 ? nSh(c, i) : 1, rows = '';
    for (var k = 0; k < ns; k++) { var x = ns > 1 ? shotOf(r, k) : r, bp = LZ.bsParts(ED.disp[k]); rows += '<div class="br"><small>' + (ns > 1 ? SHN[k] + ' · ' : '') + esc(LZ.refTxt(x)) + '</small><div class="lr lrb">' + LZ.lrTxt(x) + '</div><div class="bs">' + bp.t + '</div></div>'; }
    var cn = String((d.cnote && (d.cnote.t || d.cnote)) || '').trim(), on = String(r.o || '').trim();
    var e = document.createElement('div'); e.id = 'bigv9'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '크게 보기');
    e.innerHTML = '<div class="bh"><b>' + (i > 8 ? '후반 ' + (i - 8) : i + 1) + '<small>홀</small></b><span>' + (+h[0] ? '파' + h[0] : '') + (+h[1] ? ' · ' + LZ.fmtM(h[1]) + 'm' : '') + '</span><button type="button" data-act="plBigOff">닫기</button></div>' +
      '<div class="bb">' + (ED.isNew && !ED.dirty ? '<p class="be">아직 적지 않은 홀이에요<br><small>닫고 적어 주세요</small></p>' : rows) + (on ? '<p class="bn">' + esc(on).replace(/\n/g, '<br>') + '</p>' : '') + (typeof cn === 'string' && cn && cn !== '[object Object]' ? '<p class="bn c">' + esc(cn).replace(/\n/g, '<br>') + '</p>' : '') + '</div>' +
      '<div class="bf"><button type="button" data-act="plBigNav" data-v="-1"' + (i ? '' : ' disabled') + '>‹ 이전</button><button type="button" class="nx" data-act="plBigNav" data-v="1">' + (i >= nOf(c) - 1 ? '끝' : '다음 ›') + '</button></div>';
    document.body.appendChild(e);
  }
  LZ.act.plBig = function () { if (!ED || ED.empty) return; BIGV = true; try { if (LZ.coachOff) LZ.coachOff(); } catch (e) { /* 없으면 그만 */ } [].forEach.call(document.querySelectorAll('.coach,.coach9'), function (x) { x.remove(); }); bigPaint(); };
  LZ.act.plBigOff = function () { BIGV = false; bigOff(); };
  LZ.act.plBigNav = async function (el, v) {
    if (!ED) return; var i = ED.i + (+v), id = ED.d.course.id, n = nOf(ED.d.course);
    if (ED.dirty && !(await plSaveHole(true))) return;
    if (i < 0) return; if (i >= n) { BIGV = false; bigOff(); LZ.go('play', { id: id, done: 'end' }, { replace: true, skipGuard: true }); return; }
    await LZ.go('play', { id: id, hole: i, auto: 1 }, { replace: true, skipGuard: true });
  };
  window.addEventListener('popstate', function () { BIGV = false; bigOff(); });
  window.addEventListener('resize', function () { if (LZ.cur && LZ.cur().name === 'play') fitPad(); });
  LZ.act.plTips = function () { if (!ED) return; var c = ED.d.course, h = c.holes && c.holes[ED.i]; LZ.tipSheet(c.id, ED.i, c.name, h ? +h[0] : 0); };
  LZ.tipCount = function (cid, h, n) { if (ED && ED.d && ED.d.course.id === cid && ED.d.tips) { ED.d.tips[h] = n; if (ED.i === h && LZ.cur().name === 'play') { var b = $('.tip9c'); if (b) b.innerHTML = LZ.ic('bulb') + '<b>클럽 팁</b>' + (n ? '<span>' + n + '</span>' : '<small>첫 팁 남기기</small>'); } } };
  function rep() { if (ED && ED.sheet) return rowPaint(); var w = $('.play3'), y = w ? w.scrollTop : 0; paintPlay(); w = $('.play3'); if (w) w.scrollTop = y; }
  LZ.act.plP = function (el, v) { if (OFF9 && !ED.sheet) { OFF9 = 0; rep(); LZ.toast('고칠 때는 적은 값 그대로 보여요', 2500); }
    if (!ED || ED.empty) return;
    var k = ED.shot && shotOf(ED.r, ED.shot) ? ED.shot : 0, x = ED.disp[k], st = +v, nx = LZ.clampP(LZ.r1(st > 0 ? Math.floor(x * 2 + 1e-6) / 2 + 0.5 : Math.ceil(x * 2 - 1e-6) / 2 - 0.5));   // 0.5 칸에 맞춰 움직임 · 7.5 = Min · 40.5 = Max
    if (nx === x) return;
    ED.disp[k] = nx; shotOf(ED.r, k).p = LZ.conv(nx, ED.v.g, ED.v.h, ED.r.g, ED.r.h); ED.dirty = true; rep();
  };
  /* 길게 누르면 빨리(▼▲): 0.4초 뒤부터 0.1초마다 */
  var holdT = 0, holdI = 0;
  function holdStop() { clearTimeout(holdT); clearInterval(holdI); holdT = holdI = 0; }
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-hold]'); if (!b) return; holdStop(); holdT = setTimeout(function () { holdI = setInterval(function () { var cur = $('[data-act="plP"][data-v="' + b.dataset.v + '"]'); if (!cur) return holdStop(); LZ.act.plP(cur, b.dataset.v); }, 100); }, 400); }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { document.addEventListener(t, holdStop, { passive: true }); });
  LZ.act.plLr = function (el, v) { var r = curShot(), cur = Math.max(-10, Math.min(10, lrNum(r) + (+v))); r.d = cur < 0 ? 'L' : 'R'; r.n = Math.abs(cur); ED.dirty = true; rep(); };
  LZ.act.plRef = function (el, v) { var was = curShot().r; curShot().r = v; ED.dirty = ED.dirty || was !== v; rep(); if (v === 'u') LZ.act.plDirect(); };
  LZ.act.plDirect = function () {
    var x = curShot(), lay = !!(ED.r.s2 && layAt(ED.d.course, ED.i)), who = lay ? SHN[ED.shot] + ' ' : '';
    var d = LZ.sheet('<h2>' + who + '직접 · 어디서 잰 칸인지</h2><p class="muted" style="margin-top:0">20자까지 · 방향 자리에 그대로 보여요.</p><input type="text" id="plTx" class="in" maxlength="20" value="' + esc(x.t || '') + '" placeholder="예: 큰 나무 밑" aria-label="직접 위치(20자)" autocomplete="off"><p class="muted plcnt" style="text-align:right;margin:4px 2px 0"><span id="plTn">' + String(x.t || '').length + '</span>/20</p><button type="button" class="btn" data-act="plDirectSave">저장</button>');
    var t = $('#plTx', d); if (t) { t.addEventListener('input', function () { var n = $('#plTn', d); if (n) n.textContent = t.value.length; }); t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); LZ.act.plDirectSave(); } }); setTimeout(function () { t.focus(); }, 60); }
  };
  LZ.act.plDirectSave = function () { var t = $('#plTx'), x = curShot(); if (!t) return; var v = t.value.replace(/\s+/g, ' ').trim().slice(0, 20); if (v !== (x.t || '') || x.r !== 'u') { x.t = v; x.r = 'u'; ED.dirty = true; } LZ.closeSheet(); rep(); };
  LZ.act.plShot = function (el, v) { ED.shot = Math.max(0, Math.min(nSh(ED.d.course, ED.i) - 1, +v || 0)); rep(); };
  LZ.act.plNote = LZ.act.plNoteTgl = function () { ED.note = !ED.note; rep(); if (ED.note) { var w = $('.play3'), np = $('#notep'); if (w && np) { var b = np.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom + 8; } } };
  LZ.act.plUndo = function () {
    var r = ED.r, v = ED.v, c = ED.d.course, bk = clone(r), bkD = ED.disp.slice(), bkDirty = ED.dirty;
    if (r.ohs && r.ohs.length) {
      var x = r.ohs[r.ohs.length - 1]; r.ohs = r.ohs.slice(0, -1);
      if (x.one) { r.r = x.one.r; r.t = x.one.t || ''; r.d = x.one.d; r.n = x.one.n; r.p = x.one.p; }
      if (x.s2 && layAt(c, ED.i)) r.s2 = clone(x.s2);
      if (x.s3 && lay2At(c, ED.i)) r.s3 = clone(x.s3);
    } else { var hs = r.hs, y = hs[hs.length - 1]; r.p = y[1]; r.d = y[2] < 0 ? 'L' : 'R'; r.n = Math.abs(y[2]); }
    ED.disp[0] = LZ.conv(r.p, r.g, r.h, v.g, v.h); if (r.s2) ED.disp[1] = LZ.conv(r.s2.p, r.g, r.h, v.g, v.h); if (r.s3) ED.disp[2] = LZ.conv(r.s3.p, r.g, r.h, v.g, v.h);
    ED.dirty = true; rep();
    LZ.undo ? LZ.undo('예전 값으로 바꿨어요 · “다음”을 누르면 저장', function () { ED.r = bk; ED.disp = bkD; ED.dirty = bkDirty; rep(); }) : LZ.toast('예전 값으로 바꿨어요');
  };
  /** bg = 다음 홀로 넘어갈 때: 휴대폰에 먼저 반영하고 바로 넘어가요(서버에는 뒤에서 차례대로 · 신호가 약하면 보낼 것에 담아 둠) */
  async function plSaveHole(bg) {
    if (!ED || ED.empty) return true; var d = ED.d, r = ED.r, i = ED.i, bm = basisOf(d), c = d.course;
    if (!ED.dirty && !ED.isNew) return true;
    if (S.user.st === 'expired') { LZ.toast('이용 기간이 끝나서 기록은 볼 수만 있어요', 4000); ED.dirty = false; return true; }
    var v = ED.v, rec = Object.assign({}, r, { vp: ED.disp[0] }); delete rec.chg;
    if (r.s2 && layAt(c, i)) rec.s2 = Object.assign({}, r.s2, { vp: ED.disp[1] }); else delete rec.s2;
    if (rec.s2 && r.s3 && lay2At(c, i)) rec.s3 = Object.assign({}, r.s3, { vp: ED.disp[2] }); else delete rec.s3;
    var body = { cid: c.id, items: [{ i: i, rec: rec }], g: bm.g, h: bm.h, vg: v.g, vh: v.h };
    var done = function (out) {
      if (Array.isArray(out.recs) && out.recs.length) { if (bg && !out.switched) { var keep = d.mine; d.mine = out.recs; fixRecs(d); var one = d.mine[i]; d.mine = keep; d.mine[i] = one; } else { d.mine = out.recs; fixRecs(d); } } else { d.mine[i] = Object.assign({}, r, { upd: out.upd }); delete d.mine[i].chg; }
      if (out.mode && out.mode.g) d.mode = out.mode; else if (!d.mode) d.mode = { g: bm.g, h: bm.h };
      if (out.switched) basisSwitched(d, out.switched.to);
      plState(c.id).pts += out.pts || (out.bonus && out.bonus.pts) || 0; plKeep(); if (CUR.d === d) CUR.at = Date.now();
    };
    var fail = function (e) {
      if (e.code === 'net' || e.code === 'server') { LZ.queue.push('save', Object.assign({ br: S.br }, body)); d.mine[i] = Object.assign({}, r); LZ.toast('신호가 약해서 휴대폰에 먼저 저장했어요. 연결되면 보내요', 4000); return true; }
      LZ.toast(LZ.errText(e), 5000); return false;
    };
    if (bg) {
      d.mine[i] = Object.assign({}, r, { upd: Date.now() }); delete d.mine[i].chg; if (!d.mode) d.mode = { g: bm.g, h: bm.h }; ED.dirty = false; ED.isNew = false; BGN++;
      BGQ = BGQ.then(function () { return LZ.api('save', body, { quiet: 1 }).then(done, fail); }).catch(function () { /* 화면은 그대로 */ }).then(function () { BGN--; });
      return true;
    }
    try { var out = await LZ.api('save', body); done(out); ED.dirty = false; ED.isNew = false; return true; }
    catch (e) { var ok9 = fail(e); if (ok9) { ED.dirty = false; ED.isNew = false; } return ok9; }
  }
  function basisSwitched(d, to) {
    d.mode = { g: to.g, h: to.h };
    if (CL) { CL.courses.forEach(function (c) { if (c.id === d.course.id) c.mode = d.mode; }); LZ.cacheSet('courses2', CL); }
    LZ.toast('이 코스 기록 기준을 ' + LZ.modeTxt(to) + LZ.ro(LZ.HL[to.h]) + ' 바꿔 저장했어요', 4000);
  }
  function goHole(id, i, extra) { LZ.go('play', Object.assign({ id: id, hole: i, auto: 1 }, extra || {}), { replace: true, skipGuard: true }); }
  /** “✓ 3홀 저장” 잠깐 보여 주기 */
  function flash(t) { var f = document.createElement('div'); f.className = 'v9flash'; f.setAttribute('role', 'status'); f.textContent = t; document.body.appendChild(f); setTimeout(function () { f.classList.add('off'); }, 900); setTimeout(function () { f.remove(); }, 1300); }
  LZ.act.plNext = async function () {
    var d = ED.d, i = ED.i, n = nOf(d.course), id = d.course.id, ns = nSh(d.course, i);
    if (!ED.empty && layAt(d.course, i) && ED.r.s2 && ED.shot < ns - 1) { ED.shot++; rep(); return; }   // 1st → 2nd → 3rd → 다음 홀
    var wrote = !ED.empty && (ED.dirty || ED.isNew);
    if (!(await plSaveHole(true))) return;
    if (wrote) { flash('✓ ' + (i > 8 ? (i - 8) + '홀 (' + (i + 1) + '홀)' : (i + 1) + '홀') + ' 저장'); LZ.v9 && LZ.v9.buzz && LZ.v9.buzz(); }
    if (i >= n - 1) LZ.go('play', { id: id, done: 'end' }, { replace: true, skipGuard: true });
    else if (n === 18 && i === 8) LZ.go('play', { id: id, done: 'rest' }, { replace: true, skipGuard: true });
    else goHole(id, i + 1);
  };
  LZ.act.plNav = async function (el, v) {
    if (+v < 0 && ED.shot > 0) { ED.shot--; rep(); return; }
    var i = ED.i + (+v), id = ED.d.course.id; if (i < 0) return; if (ED.dirty && !(await plSaveHole(true))) return; goHole(id, i);
  };

  /* ═════════ 파 · 거리 넣기(플레이하며): 파 3·4·5·6 + 숫자판(소수 한 자리) ═════════ */
  var HD = null;
  function hdPaint() {
    var c = CUR.d.course, i = HD.i, nm = i > 8 ? (i - 8) + '홀 (' + (i + 1) + '홀)' : (i + 1) + '홀', keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
    var html = '<div id="hdsheet"><h2>' + nm + ' 파 · 거리</h2><p class="muted" style="margin-top:0">스크린에 나온 대로 넣어요. 처음 넣으면 포인트, 틀린 값을 바로잡아도 포인트가 있어요(같은 코스 하루 한 번 · 되돌려지면 회수).</p>' +
      '<div class="seg s hdpar" role="group" aria-label="파">' + (HD.par === 6 ? [3, 4, 5, 6] : [3, 4, 5]).map(function (p) { return '<button type="button" class="' + (HD.par === p ? 'on' : '') + '" data-act="hdPar" data-v="' + p + '">' + LZ.parMk(p) + '</button>'; }).join('') + '</div>' +
      '<div class="hdval" aria-live="polite"><b>' + (HD.m || '0') + '</b><small>m</small></div>' +
      '<div class="kpad">' + keys.map(function (k) { return '<button type="button" data-act="hdKey" data-v="' + k + '" aria-label="' + (k === 'del' ? '지우기' : k === '.' ? '소수점' : k) + '">' + (k === 'del' ? '⌫' : k) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn" data-act="hdSave">' + (parseFloat(HD.m) > 0 ? '저장' : '파만 저장 · 거리는 나중에') + '</button></div>';
    if ($('#hdsheet')) $('#hdsheet').outerHTML = html; else LZ.sheet(html);
  }
  LZ.act.plHd = function () {
    var c = (ED && ED.d.course) || CUR.d.course, i = ED ? ED.i : 0;
    if (!hdEditable(c, i)) { if (c.std) LZ.act.stdRep(null, i); else LZ.toast('코스 정보는 이용 중인 회원님이 고칠 수 있어요', 3500); return; }
    var h = c.holes[i] || [0, 0]; HD = { i: i, par: +h[0] || 4, m: +h[1] > 0 ? LZ.fmtM(h[1]) : '' }; hdPaint();
  };
  var PIN = null;
  LZ.act.plParIn = function (el, v) { var e = $('#plMIn'); if (PIN) { PIN.par = +v; if (e) PIN.m = e.value; } $$('.pinp9 button').forEach(function (b) { var on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (e && !e.value) e.focus(); };
  LZ.act.plHdIn = function () {
    var e = $('#plMIn'), m = e ? String(e.value).replace(/[^0-9.]/g, '') : ''; if (!PIN || !ED) return;
    if (!PIN.par) { LZ.toast('파를 골라 주세요 (3 · 4 · 5)', 3000); return; }
    HD = { i: ED.i, par: PIN.par, m: m }; PIN = null; return LZ.act.hdSave();
  };
  LZ.act.hdPar = function (el, v) { HD.par = +v; hdPaint(); };
  LZ.act.hdKey = function (el, k) {
    var m = HD.m || '';
    if (k === 'del') m = m.slice(0, -1);
    else if (k === '.') { if (m.indexOf('.') < 0) m = (m || '0') + '.'; }
    else { if (/\.\d$/.test(m)) return; if (m.replace('.', '').length >= 4) return; m = m === '0' ? k : m + k; }
    HD.m = m; hdPaint();
  };
  LZ.act.hdSave = async function () {
    var m = LZ.r1(parseFloat(HD.m)) || 0, c = CUR.d.course, i = HD.i;
    if (!(m >= 0 && m <= 999.9)) { LZ.toast('거리는 0.1~999.9m로 넣어 주세요'); return; }
    LZ.busy(true, '저장 중…');
    try {
      var r = await LZ.api('holeSet', { id: c.id, i: i, par: HD.par, m: m }); if (r && r.sib && r.sib.length) setTimeout(function () { LZ.sibAsk(r, c.id); }, 600);
      LZ.busy(false); LZ.closeSheet();
      CUR.d.course = Object.assign(CUR.d.course, r.course); fixRecs(CUR.d); CUR.at = Date.now();
      var pw = parWarn(CUR.d.course);
      if (pw) { LZ.toast('파 합계가 기준과 달라요 · ' + pw.short, 7000); var te = document.querySelector('.toast'); if (te) te.classList.add('warn9'); } else LZ.toast('✓ 파 ' + HD.par + (m ? ' · ' + LZ.fmtM(m) + 'm' : '') + ' 저장했어요' + (r.pts ? ' · 포인트 +' + r.pts + 'P' : '') + (r.also && r.also.length ? ' · “' + r.also[0] + '”' + (r.also.length > 1 ? ' 외 ' + (r.also.length - 1) + '곳' : '') + '도 같이 바뀜' : ''), r.pts || (r.also && r.also.length) ? 4000 : 2000);
      if (LZ.cur().name === 'play') goHole(c.id, i, { auto: 0 }); else { LZ.redraw(); if (HD.back) setTimeout(function () { if (LZ.cur().name === 'holes' && CUR.d && CUR.d.course.id === c.id) rowOpen(i); }, 350); }
    } catch (e) {
      LZ.busy(false);
      if (e.code === 'net' || e.code === 'server' || e.code === 'busy') {
        LZ.queue.push('holeSet', { id: c.id, i: i, par: HD.par, m: m }); LZ.closeSheet();
        c.holes = c.holes.slice(); c.holes[i] = [HD.par, m || +(c.holes[i] || [])[1] || 0]; CUR.at = Date.now();
        LZ.toast('신호가 약해서 휴대폰에 먼저 저장했어요. 연결되면 보내요', 4000);
        if (LZ.cur().name === 'play') goHole(c.id, i, { auto: 0 }); else { LZ.redraw(); if (HD.back) setTimeout(function () { if (LZ.cur().name === 'holes' && CUR.d && CUR.d.course.id === c.id) rowOpen(i); }, 350); } return;
      }
      LZ.toast(LZ.errText(e), 5000);
    }
  };

  /* ═════════ 끊어치기(최대 3번) — 코스에 하나 · 포인트 없음 ═════════ */
  var LS = null;
  function cutPaint() {
    var c = CUR.d.course, i = LS.i, hm = +c.holes[i][1], nm = i > 8 ? (i - 8) + '홀 (' + (i + 1) + '홀)' : (i + 1) + '홀';
    var ds = LS.n === 1 ? [] : LS.n === 2 ? [LS.L] : [LS.L, LS.M], last = LZ.r1(hm - ds.reduce(function (a, x) { return a + x; }, 0));
    var rows = ds.map(function (x, k) { return '<div class="cutr s' + (k + 1) + '"><span class="l"><b>' + SHN[k] + '</b></span><span class="stepper"><button type="button" class="stp" data-act="cutD" data-v="' + k + '|-1" aria-label="' + SHN[k] + ' 1m 줄이기">' + LZ.ic('td') + '</button><button type="button" class="cv" data-act="cutIn" data-v="' + k + '" aria-label="' + SHN[k] + ' 거리 직접 넣기">' + LZ.fmtM(x) + 'm</button><button type="button" class="stp" data-act="cutD" data-v="' + k + '|1" aria-label="' + SHN[k] + ' 1m 늘리기">' + LZ.ic('tu') + '</button></span></div>'; }).join('') +
      (ds.length ? '<div class="cutr s' + (ds.length + 1) + '"><span class="l"><b>' + SHN[ds.length] + '</b></span><span class="r">' + LZ.fmtM(last) + 'm · 남은 거리</span></div>' : '');
    var html = '<div id="cutsheet"><h2>' + nm + ' 끊어치기</h2><p class="muted" style="margin-top:0">홀 거리 ' + LZ.fmtM(hm) + 'm · 코스에 하나예요 · 마지막 샷은 남은 거리로 저절로 · 포인트는 없어요.</p>' +
      '<div class="seg s" role="group" aria-label="몇 번에 나눠 쳐요">' + [[1, '안 끊어요'], [2, '2번'], [3, '3번']].map(function (x) { return '<button type="button" class="' + (LS.n === x[0] ? 'on' : '') + '" data-act="cutN" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cutrows">' + rows + '</div><button type="button" class="btn" data-act="cutSave">저장</button></div>';
    if ($('#cutsheet')) $('#cutsheet').outerHTML = html; else LZ.sheet(html);
  }
  function cutSheet(i, inPlay) {
    var c = CUR.d.course; if (!hasDist(c, i)) { LZ.toast('파 · 거리를 먼저 넣어 주세요'); return; }
    var L = layAt(c, i), M = lay2At(c, i); LS = { i: i, play: inPlay, n: nSh(c, i), L: L, M: M }; cutPaint();
  }
  function cutFix() {
    var hm = +CUR.d.course.holes[LS.i][1];
    if (LS.n >= 2 && !(LS.L > 0)) LS.L = Math.max(5, Math.round(hm * (LS.n === 3 ? 0.45 : 0.6)));
    if (LS.n === 3 && !(LS.M > 0)) LS.M = Math.max(5, Math.round(hm * 0.3));
    if (LS.n < 3) LS.M = 0; if (LS.n < 2) LS.L = 0;
  }
  LZ.act.cutN = function (el, v) { LS.n = +v; cutFix(); cutPaint(); };
  LZ.act.cutD = function (el, v) {
    var a = v.split('|'), k = +a[0], hm = +CUR.d.course.holes[LS.i][1], key = k ? 'M' : 'L', other = k ? LS.L : LS.M, nx = Math.round(LS[key]) + (+a[1]);
    if (nx < 5 || hm - other - nx < 5) { LZ.toast('남은 거리가 5m 넘게 남아야 해요'); return; }
    LS[key] = nx; cutPaint();
  };
  /* 끊어치기 거리 직접 넣기: 휴대폰 글자판 대신 앱 숫자판(소수 한 자리) */
  var CP = null;
  function cutPadPaint() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
    var html = '<div id="cpsheet"><h2>' + SHN[CP.k] + ' 거리</h2><p class="muted" style="margin-top:0">남은 거리가 5m 넘게 남아야 해요 · 소수 한 자리까지</p>' +
      '<div class="hdval" aria-live="polite"><b>' + (CP.v || '0') + '</b><small>m</small></div>' +
      '<div class="kpad">' + keys.map(function (k) { return '<button type="button" data-act="cpKey" data-v="' + k + '" aria-label="' + (k === 'del' ? '지우기' : k === '.' ? '소수점' : k) + '">' + (k === 'del' ? '⌫' : k) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn" data-act="cpOk"' + (parseFloat(CP.v) > 0 ? '' : ' disabled') + '>넣기</button></div>';
    if ($('#cpsheet')) $('#cpsheet').outerHTML = html; else LZ.sheet(html);
  }
  LZ.act.cutIn = function (el, k) { CP = { k: +k, v: LZ.fmtM(LS[+k ? 'M' : 'L']) }; cutPadPaint(); };
  LZ.act.cpKey = function (el, k) {
    var m = CP.v || '';
    if (k === 'del') m = m.slice(0, -1);
    else if (k === '.') { if (m.indexOf('.') < 0) m = (m || '0') + '.'; }
    else { if (/\.\d$/.test(m)) return; if (m.replace('.', '').length >= 4) return; m = m === '0' ? k : m + k; }
    CP.v = m; cutPadPaint();
  };
  LZ.act.cpOk = function () {
    var k = CP.k, key = k ? 'M' : 'L', hm = +CUR.d.course.holes[LS.i][1], other = k ? LS.L : LS.M, nv = LZ.r1(parseFloat(CP.v));
    if (!(nv >= 5) || hm - other - nv < 5) { LZ.toast('남은 거리가 5m 넘게 남아야 해요'); return; }
    LS[key] = nv; cutPaint(); LZ.toast(SHN[k] + ' ' + LZ.fmtM(nv) + 'm로 넣었어요');
  };
  LZ.act.cutSave = async function () {
    var i = LS.i, inPlay = LS.play, ch = { lay: LS.n >= 2 ? LS.L : 0, lay2: LS.n === 3 ? LS.M : 0 };
    if (inPlay && ED && ED.dirty && !(await plSaveHole())) return;
    LZ.closeSheet();
    if (await layApply(i, ch)) { LZ.toast(ch.lay ? '끊어치기 ' + LS.n + '번으로 저장했어요' : '끊어치기를 껐어요'); if (inPlay) goHole(CUR.d.course.id, i, { auto: 0 }); else LZ.redraw(); }
  };
  LZ.act.plLaySheet = function () { if (ED.empty) return; cutSheet(ED.i, true); };

  /* ═════════ 주의하기(↑ 강하게 · ↓ 약하게 — 한쪽만) · ⚠ 조심하기(어느 쪽과도 함께) ═════════ */
  var UPK = ['오르막', '오르막 언덕', '언덕 넘기', '망치기', '러프', '헤비러프', '벙커', '맞바람', '젖은 잔디', '둔덕'];
  var DNK = ['내리막', '내리막 언덕', '튀어서 점프', '뒷바람', '빠른 그린', '마른 잔디', '굴러 내려감'];
  var CZK = ['우측 OB', '좌측 OB', '우측 흘러내림', '좌측 흘러내림', '홀컵 뒤 OB', '벙커 앞', '물(해저드)', '나무', '벽 튕김'];
  LZ.CA_WORDS = { u: UPK, d: DNK, z: CZK };
  var CS = null;
  function caPaint() {
    var x = CS.x, nm = CS.i > 8 ? (CS.i - 8) + '홀 (' + (CS.i + 1) + '홀)' : (CS.i + 1) + '홀', hasU = x.u.length || x.ut, hasD = x.d.length || x.dt;
    var grp = function (g, title, words, arr, tk, dim) {
      return '<div class="kw9 ' + g + (dim ? ' dim' : '') + '"><div class="gh">' + title + '</div><div class="kws">' + words.map(function (w) { var on = arr.indexOf(w) >= 0; return '<button type="button" class="kwb' + (on ? ' on' : '') + '" data-act="caW" data-v="' + g + '|' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + '</button>'; }).join('') +
        '</div><input type="text" class="in kwt" data-ct="' + tk + '" maxlength="10" value="' + esc(x[tk] || '') + '" placeholder="직접 (10자)" aria-label="' + title + ' 직접 적기"></div>';
    };
    var html = '<div id="casheet"><h2>' + nm + ' 주의하기</h2><p class="muted" style="margin-top:0">강하게 · 약하게는 한쪽만 · 같은 쪽은 여러 개 · 조심하기는 함께 골라도 돼요. 코스에 하나예요.</p>' +
      grp('u', '↑ 강하게 쳐요', UPK, x.u, 'ut', hasD) + grp('d', '↓ 약하게 쳐요', DNK, x.d, 'dt', hasU) + grp('z', '⚠ 조심하기 · 피할 곳', CZK, x.z, 'zt', 0) +
      '<div class="row2"><button type="button" class="btn g" data-act="caClear">모두 빼기</button><button type="button" class="btn" data-act="caSave">저장</button></div></div>';
    if ($('#casheet')) $('#casheet').outerHTML = html; else LZ.sheet(html);
    $$('#casheet [data-ct]').forEach(function (t) { t.addEventListener('input', function () { var k = t.dataset.ct; CS.x[k] = t.value.trim(); if (k === 'ut' && t.value.trim()) { CS.x.d = []; CS.x.dt = ''; } if (k === 'dt' && t.value.trim()) { CS.x.u = []; CS.x.ut = ''; } }); t.addEventListener('change', caPaint); });
  }
  function caSheet(i, inPlay) { var c = CUR.d.course; CS = { i: i, play: inPlay, x: clone(caAt(c, i)) }; ['ut', 'dt', 'zt'].forEach(function (k) { CS.x[k] = CS.x[k] || ''; }); caPaint(); }
  LZ.act.caW = function (el, v) {
    var p = v.split('|'), g = p[0], w = p.slice(1).join('|'), arr = CS.x[g], ix = arr.indexOf(w);
    if (ix >= 0) arr.splice(ix, 1);
    else { arr.push(w); if (g === 'u' && (CS.x.d.length || CS.x.dt)) { CS.x.d = []; CS.x.dt = ''; LZ.toast('강하게를 골라서 약하게는 뺐어요'); } if (g === 'd' && (CS.x.u.length || CS.x.ut)) { CS.x.u = []; CS.x.ut = ''; LZ.toast('약하게를 골라서 강하게는 뺐어요'); } }
    caPaint();
  };
  LZ.act.caClear = function () { CS.x = { u: [], d: [], z: [], ut: '', dt: '', zt: '' }; caPaint(); };
  LZ.act.caSave = async function () {
    var i = CS.i, inPlay = CS.play, x = CS.x;
    if (inPlay && ED && ED.dirty && !(await plSaveHole())) return;
    LZ.closeSheet();
    if (await layApply(i, { ca: x })) { LZ.toast('주의하기를 저장했어요'); if (inPlay) goHole(CUR.d.course.id, i, { auto: 0 }); else LZ.redraw(); }
  };
  LZ.act.plSlope = function () { caSheet(ED.i, true); };
  /* 옆으로 밀어 홀 넘기기(플레이 화면에서만) */
  var swX = 0, swY = 0;
  document.addEventListener('touchstart', function (e) { swX = e.touches[0].clientX; swY = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (LZ.cur().name !== 'play' || !ED) return; if (e.target.closest('input, textarea, .bar9, .pfix')) return; var dx = e.changedTouches[0].clientX - swX, dy = e.changedTouches[0].clientY - swY; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) { if (dx < 0) LZ.act.plNext(); else LZ.act.plNav(null, -1); } }, { passive: true });

  /* ───── 9홀 쉬는 화면 · 끝 화면(같은 1st/2nd 줄) ───── */
  function shotCh(o, r) { if (!o || !r) return false; return Math.abs(LZ.r1(r.p - o.p)) >= 0.1 || lrNum(r) !== lrNum(o) || o.r !== r.r || (o.r === 'u' && o.t !== r.t); }
  function changesOf(d, a, b) {
    var out = [], fresh = 0, v = viewOf(d);
    for (var i = a; i < b; i++) {
      var o = PL.orig[i], r = d.mine[i]; if (o === undefined || !r.r) continue;
      if (!o.r) { fresh++; continue; }
      var op = LZ.conv(o.p, o.g, o.h, r.g, r.h), dp = LZ.r1(r.p - op), dl = lrNum(r) - lrNum(o), refCh = o.r !== r.r || (o.r === 'u' && o.t !== r.t), ch2 = !!(r.s2 && o.s2 && shotCh(Object.assign({}, o.s2, { p: LZ.conv(o.s2.p, o.g, o.h, r.g, r.h) }), r.s2)) || (!!r.s2 !== !!o.s2) || !!(r.s3 && o.s3 && shotCh(Object.assign({}, o.s3, { p: LZ.conv(o.s3.p, o.g, o.h, r.g, r.h) }), r.s3)) || (!!r.s3 !== !!o.s3);
      if (Math.abs(dp) >= 0.1 || dl || refCh || ch2) out.push({ i: i, dp: Math.abs(dp) >= 0.1 ? dp : 0, dl: dl, ref: refCh, s2: ch2, from: LZ.conv(o.p, o.g, o.h, v.g, v.h), to: LZ.conv(r.p, r.g, r.h, v.g, v.h), o: o, r: r });
    }
    out.sort(function (x, y) { return (Math.abs(y.dp) * 2 + Math.abs(y.dl)) - (Math.abs(x.dp) * 2 + Math.abs(x.dl)) || x.i - y.i; });
    return { list: out, fresh: fresh, nP: out.filter(function (x) { return x.dp; }).length, nL: out.filter(function (x) { return x.dl || x.ref; }).length };
  }
  function chgNote(x, lay) {
    var parts = [], p1 = lay ? '1st ' : '';
    if (x.dp) parts.push(p1 + LZ.bsTxt(x.from) + ' → <b>' + LZ.bsTxt(x.to) + '</b> ' + (x.dp > 0 ? '▲' : '▼'));
    if (x.ref) parts.push(esc(LZ.refTxt(x.o)) + ' → <b>' + esc(LZ.refTxt(x.r)) + '</b>');
    if (x.dl) parts.push(LZ.lrPlain(x.o) + ' → <b>' + LZ.lrPlain(x.r) + '</b>');
    if (x.s2) parts.push(x.r.s3 ? '2nd · 3rd 고침' : '2nd 고침');
    return '고침 · ' + parts.join(' · ');
  }
  function chgList(d, C) {
    var v = viewOf(d);
    if (!C.list.length) return '<div class="hlist" id="chl"><div class="empty">기록대로 잘 맞았어요' + (C.fresh ? ' · 새로 적은 홀 ' + C.fresh + '개' : '') + '</div></div>';
    return '<div class="hlist chgs" id="chl">' + C.list.map(function (x) { return holeRow(d, x.i, v, 'off', { ro: 1, act: 'plJump', note: chgNote(x, !!layAt(d.course, x.i)) }); }).join('') + '</div>';
  }
  /** 기준과 다른 홀: 두 샷 모두 세고, 주의로 설명되는 홀(오르막·내리막)은 빼요 */
  function oddOf(d, n) {
    var c = d.course, L = [];
    for (var i = 0; i < n; i++) {
      var r = d.mine[i]; if (!r.r || slAt(c, i)) continue;
      var m = { g: r.g, h: r.h }, s0 = baseOf(c, i, 0, m); if (LZ.dvOf(r.p, s0)) L.push({ i: i, k: 0, p: r.p, s: s0, lay: !!layAt(c, i) });
      if (layAt(c, i) && r.s2) { var s1 = baseOf(c, i, 1, m); if (LZ.dvOf(r.s2.p, s1)) L.push({ i: i, k: 1, p: r.s2.p, s: s1, lay: true }); }
      if (lay2At(c, i) && r.s3) { var s2b = baseOf(c, i, 2, m); if (LZ.dvOf(r.s3.p, s2b)) L.push({ i: i, k: 2, p: r.s3.p, s: s2b, lay: true }); }
    }
    return L;
  }
  function paintDone(root, d, kind) {
    var c = d.course, n = nOf(c), v = viewOf(d), pts = PL.pts || 0, html;
    if (kind === 'rest') {
      var R = changesOf(d, 0, 9);
      html = '<div class="pdone v8d"><div class="pdi">' + LZ.ic('flag') + '</div><h1>전반 끝</h1><p class="pds">' + esc(c.name) + '</p><p class="pds sm">자동으로 저장됐어요 · 적립 포인트 +' + pts + 'P</p></div>' +
        '<div class="kwrow">' + LZ.kw('전반에 고친 홀 ' + R.list.length, '누르면 그 홀을 다시 쳐요. 기록은 그대로 있어요. 끊어 가는 홀은 1st · 2nd 모두 보여요.') + '</div>' + chgList(d, R) +
        '<button type="button" class="btn pgo" data-act="plGo" data-v="9">후반 시작 · 10홀 ›</button><button type="button" class="lnk pdl" data-act="plEnd">여기서 끝내기</button>';
    } else {
      var E = changesOf(d, 0, n), filled = d.mine.slice(0, n).filter(function (r) { return r.r; }).length, oddL = oddOf(d, n), odd = oddL.length; ODD = oddL;
      html = '<div class="pdone v8d"><div class="pdi">' + LZ.ic('trophy') + '</div><h1>경기 끝</h1><p class="pds">' + esc(c.name) + '</p><p class="pds sm">' + n + '홀 · ' + LZ.modeTxt(v) + '</p></div>' +
        '<div class="ptiles"><div><span>내 수첩</span><b>' + filled + '/' + n + '홀' + (filled >= n ? LZ.ic('check', 'tk') : '') + '</b></div><div><span>적립 포인트</span><b class="au">+' + pts + 'P</b></div>' + (odd ? '<button type="button" class="ptodd" data-act="plOdd"><span>기준과 다른 홀</span><b>' + odd + '개 ›</b></button>' : '<div><span>기준과 다른 홀</span><b>0개</b></div>') + '</div>' +
        '<div class="kwrow">' + LZ.kw('오늘 고친 홀 ' + E.list.length, '볼스피드 · 좌우 · 방향이 바뀐 홀이에요(끊어 가는 홀은 1st · 2nd 모두). 누르면 그 홀을 다시 쳐요. 기준과 다른 홀은 두 샷을 모두 세고, 주의(오르막·내리막)로 설명되는 홀은 빼요.') + '</div>' + chgList(d, E) +
        '<button type="button" class="btn pgo" data-act="plFinish">저장하고 코스 화면으로 ›</button><button type="button" class="lnk pdl" data-act="plRestart">1홀부터 다시 플레이</button>';
    }
    root.innerHTML = LZ.hdr('플레이', { back: true, nosub: 1 }) + '<div class="wrap v8c">' + html + '</div>';
  }
  var ODD = [];
  LZ.act.plOdd = function () {
    var L = ODD || []; if (!L.length) return;
    if (L.length === 1) { LZ.act.plJump(null, String(L[0].i)); return; }
    LZ.sheet('<h2>기준과 다른 홀 ' + L.length + '개</h2><p class="muted" style="margin:0 0 6px">홀을 누르면 그 홀부터 다시 쳐요. 기록은 그대로 있어요.</p><div class="list oddl">' + L.map(function (x) {
      var up = x.p > x.s; return '<button type="button" class="li" data-act="plJump" data-v="' + x.i + '">' + LZ.hn9(x.i + 1) + '<span class="chgv">' + (x.lay ? '<span class="shb">' + SHN[x.k] + '</span> ' : '') + '내 기록 <b>' + LZ.bsTxt(x.p) + '</b> <span class="dv ' + (up ? 'up' : 'dn') + '">' + (up ? '▲' : '▼') + '</span><br><span class="muted">기준 ' + LZ.bsTxt(x.s) + '</span></span>' + LZ.ic('chev') + '</button>'; }).join('') + '</div>');
  };
  LZ.act.plJump = function (el, v) { LZ.closeSheet && LZ.closeSheet(); LZ.act.plGo(el, v); };
  LZ.act.plMore = function (el) { var m = el.parentNode.querySelector('.more'); if (m) m.hidden = false; el.remove(); };
  LZ.act.plGo = function (el, v) { LZ.go('play', { id: CUR.d.course.id, hole: +v, auto: 1 }, { replace: true }); };
  LZ.act.plEnd = function () { LZ.go('play', { id: CUR.d.course.id, done: 'end' }, { replace: true }); };
  LZ.act.plFinish = function () {
    var id = CUR.d.course.id; plReset(id); store.del('lz.playAt.' + id); CUR.at = Date.now();
    var below = LZ.stack[LZ.stack.length - 2]; if (below && below.name === 'holes' && below.p && below.p.id === id) LZ.back(); else LZ.go('holes', { id: id }, { replace: true });
  };
  LZ.act.plRestart = function () { var id = CUR.d.course.id; plReset(id); LZ.go('play', { id: id, hole: 0, auto: 1 }, { replace: true }); };

  /* ───── 홀 안내(#32): 휴대폰 한국어 목소리 ───── */
  var NUMK = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십', '십일', '십이', '십삼', '십사', '십오', '십육', '십칠', '십팔'];
  var NATK = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  var PARE = { 3: '쓰리', 4: '포', 5: '파이브', 6: '식스' };
  /** 받침 있으면 a, 없으면 b(숫자·영문도: 3 → 삼 받침) */
  function josa(w, a, b) { w = String(w).trim(); var ch = w.charAt(w.length - 1), c = ch.charCodeAt(0) - 0xAC00; if (c >= 0 && c <= 11171) return c % 28 ? a : b; var dg = { 0: 1, 1: 1, 3: 1, 6: 1, 7: 1, 8: 1, 2: 0, 4: 0, 5: 0, 9: 0 }; if (/\d/.test(ch)) return dg[ch] ? a : b; return /[lmnr]$/i.test(ch) ? a : b; }
  LZ.josa = josa;
  function refSay(o) { var t = String(o.t || '').trim(); return o.ref === 'c' ? '홀컵에서' : o.ref === 'u' ? (t || '직접 놓은 곳') + '에서' : '첫화면에서'; }
  function lrSay(o) { return o.n ? (o.d === 'L' ? '좌 ' : '우 ') + (NATK[o.n] || o.n) + ' 칸' : '그대로'; }
  function spk(p, sep) { var b = LZ.bsParts(p); return b.max ? '맥스로' : b.min ? '민으로' : b.int ? b.v + '까지' : b.lo + ' 넘게' + sep + b.hi + ' 전까지'; }
  /** 읽어 줄 문장. o = { hole, par, ref(f|c|u), t, d(L|R), n, p, o(참고), none, slope(up|down), lay(끊는 거리), rest(남은 거리), s2:{ref,t,d,n,p} }
   *  예: "삼 홀, 파 포. 홀컵에서 좌 세 칸. 볼스피드 24 넘게, 25 전까지 치세요. 참고로, 오르막입니다."
   *  끊어 가는 홀: "구 홀, 파 포. 끊어 가는 홀이에요. 첫 번째 샷 54미터, 첫화면에서 우 네 칸, 볼스피드 17 넘게 18 전까지. 두 번째 샷 34.5미터, 홀컵에서 그대로, 14까지. 오르막이에요, 크게 치세요." */
  LZ.sayText = function (o) {
    var s = (NUMK[o.hole] || o.hole) + ' 홀, 파 ' + (PARE[o.par] || o.par) + '. ';
    if (o.shots && o.shots.length > 1) {
      var ORD = ['첫 번째', '두 번째', '세 번째'];
      s += o.shots.length + '번에 끊어 치는 홀이에요. ' + o.shots.map(function (x, k) { return ORD[k] + ' 샷 ' + LZ.fmtM(x.m) + '미터, ' + refSay(x) + ' ' + lrSay(x) + ', ' + (k ? '' : '볼스피드 ') + spk(x.p, ' ') + '.'; }).join(' ');
    } else if (o.lay && o.s2) {
      s += '끊어 가는 홀이에요. 첫 번째 샷 ' + LZ.fmtM(o.lay) + '미터, ' + refSay(o) + ' ' + lrSay(o) + ', 볼스피드 ' + spk(o.p, ' ') + '. 두 번째 샷 ' + LZ.fmtM(o.rest) + '미터, ' + refSay(o.s2) + ' ' + lrSay(o.s2) + ', ' + spk(o.s2.p, ' ') + '.';
    } else {
      if (o.none) s += '아직 기록이 없어요. 기준 ';
      else s += refSay(o) + ' ' + lrSay(o) + '. ';
      s += '볼스피드 ' + spk(o.p, ', ') + ' 치세요.';
    }
    if (o.ca && (o.ca.u.length || o.ca.d.length)) s += ' ' + (o.ca.u.length ? o.ca.u.join(', ') + ', 강하게 치세요.' : o.ca.d.join(', ') + ', 약하게 치세요.');
    else if (o.slope) s += ' ' + (o.slope === 'up' ? '오르막이에요, 크게 치세요.' : '내리막이에요, 작게 치세요.');
    if (o.ca && o.ca.z.length) s += ' 조심하세요, ' + o.ca.z.join(', ') + '.';
    var note = String(o.o || '').replace(/\*\*/g, '').trim().replace(/[.!?。]+$/, '');
    if (note) s += ' 참고로, ' + note + (/(다|요)$/.test(note) ? '.' : '입니다.');
    return s;
  };
  var VF = /female|여성|여자|yuna|유나|sora|소라|heami|혜미|sunhi|선희|seoyeon|서연|jimin|지민|narae|나래|eunbi|은비|google 한국의|sun-hi|kyuri|규리/i;
  var VM = /\bmale|남성|남자|minsu|민수|injoon|인준|hyunsu|현수|bongjin|봉진|gookmin|국민|jihun|지훈|sangwoo|상우|seojun|서준|kangkang/i;
  /** 휴대폰의 한국어 목소리에 이름 붙이기: 남 톰→마이클→제임스, 여 에밀리→소피아→그레이스, 모르는 목소리는 "목소리 n" */
  LZ.voiceList = function (all) {
    try { all = all || (window.speechSynthesis ? speechSynthesis.getVoices() : []) || []; } catch (e) { all = []; }
    var ko = all.filter(function (v) { return /^ko/i.test(v.lang || ''); }), m = 0, f = 0, u = 0;
    var out = ko.map(function (v) { var g = VF.test(v.name) ? 'f' : VM.test(v.name) ? 'm' : '', nm = g === 'm' ? ['톰', '마이클', '제임스'][m++] : g === 'f' ? ['에밀리', '소피아', '그레이스'][f++] : ''; return { id: v.voiceURI || v.name, name: nm || '', g: nm ? g : '', v: v }; });
    out.forEach(function (x) { if (!x.name) x.name = '목소리 ' + (++u); });
    return out.sort(function (a, b) { var o = { m: 0, f: 1, '': 2 }; return o[a.g] - o[b.g]; });
  };
  LZ.myVoice = function () { return myVoice(); };
  function myVoice() { var id = store.get('lz.voice'), l = LZ.voiceList(); return l.filter(function (x) { return x.id === id; })[0] || l[0] || null; }
  LZ.speak = function (t, vid) {
    try {
      var u = new SpeechSynthesisUtterance(t), l = LZ.voiceList(), vo = vid ? l.filter(function (x) { return x.id === vid; })[0] : myVoice();
      u.lang = 'ko-KR'; u.rate = 0.92; if (vo) u.voice = vo.v; speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { LZ.toast('이 휴대폰은 소리 읽기를 지원하지 않아요'); }
  };
  try { if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', function () { if ($('#vsheet')) LZ.act.voicePick(); }); } catch (e) { /* 무시 */ }
  function sayNowText() {
    var d = ED.d, c = d.course, i = ED.i, h = c.holes[i], r = ED.r, L = layAt(c, i);
    if (ED.empty) return (i + 1) + ' 홀. 파와 거리를 넣어 주세요.';
    var cp = caParts(c, i), o = { hole: i + 1, par: h[0], ref: r.r, t: r.t, d: r.d, n: r.n, p: ED.disp[0], o: r.o, none: ED.isNew && !ED.dirty && !L, slope: slAt(c, i), ca: cp };
    if (L && r.s2) { o.shots = []; for (var k = 0; k < nSh(c, i); k++) { var x = shotOf(r, k); if (x) o.shots.push({ m: shotDist(c, i, k), ref: x.r, t: x.t, d: x.d, n: x.n, p: ED.disp[k] }); } }
    return LZ.sayText(o);
  }
  LZ.act.sayNow = function () { if (!ED) return; LZ.speak(sayNowText()); };
  /** 🔊 진짜 켬/끔(마지막 상태 기억) · 켜면 바로 한 번 읽고 홀을 넘길 때마다 읽어요 · ↻ 다시 듣기 */
  LZ.act.say = function () {
    var on = store.get('lz.say') !== '1'; store.set('lz.say', on ? '1' : '0');
    $$('.top .snd').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', '홀 안내 ' + (on ? '켜짐 · 누르면 끔' : '꺼짐 · 누르면 켬')); b.innerHTML = LZ.ic(on ? 'sound' : 'mute'); });
    $$('.top .sagain').forEach(function (b) { b.disabled = !on; });
    if (on) { LZ.toast('홀을 넘길 때마다 읽어 드려요 · ↻ 다시 듣기', 3000); LZ.act.sayNow(); } else { try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ } LZ.toast('홀 안내를 껐어요'); }
  };
  LZ.act.sayTgl = function (el) { var on = store.get('lz.say') !== '1'; store.set('lz.say', on ? '1' : '0'); LZ.flip(el); $$('.top .snd').forEach(function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); LZ.toast(on ? '홀을 넘길 때마다 읽어 드려요' : '홀 안내를 껐어요'); };
  LZ.sayPopRows = function () { var v = myVoice(); return '<div class="tgl"><span>' + LZ.ic('sound') + ' 홀 안내</span>' + LZ.sw(store.get('lz.say') === '1', 'sayTgl') + '</div><button type="button" class="vsel" data-act="voicePick"><span>목소리</span><b>' + esc(v ? v.name : '휴대폰 기본') + '</b>' + LZ.ic('chev') + '</button>'; };
  LZ.act.voicePick = function () {
    var l = LZ.voiceList(), cur = myVoice();
    var html = '<div id="vsheet"><h2>홀 안내 목소리</h2><p class="muted">이 휴대폰에 들어 있는 한국어 목소리예요. 휴대폰마다 종류와 수가 달라요.</p>' +
      (l.length ? l.map(function (x) { var on = cur && cur.id === x.id; return '<div class="vrow"><button type="button" class="opt ' + (on ? 'on' : '') + '" data-act="voiceSet" data-v="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span>' + (x.g === 'm' ? '남자 목소리' : x.g === 'f' ? '여자 목소리' : '휴대폰 목소리') + (on ? ' · ✓ 지금' : '') + '</span></button><button type="button" class="sm2 g" data-act="voiceTry" data-v="' + esc(x.id) + '">미리 듣기</button></div>'; }).join('') :
        '<div class="box">한국어 목소리를 아직 찾지 못했어요. 잠시 뒤에 다시 열어 보시거나, 휴대폰 설정 → 손쉬운 사용(접근성) → 말하기(음성 출력)에서 한국어 목소리를 받아 주세요.</div>') + '</div>';
    if ($('#vsheet')) { $('#vsheet').outerHTML = html; } else LZ.sheet(html, { stack: true });
  };
  var SAMPLE = function () { return LZ.sayText({ hole: 3, par: 4, ref: 'c', d: 'L', n: 3, p: 24.6, o: '오르막' }); };
  LZ.act.voiceSet = function (el, id) { store.set('lz.voice', id); LZ.act.voicePick(); LZ.speak(SAMPLE(), id); var vp = $('#vpop .vsel b'); if (vp) vp.textContent = myVoice() ? myVoice().name : ''; };
  LZ.act.voiceTry = function (el, id) { LZ.speak(SAMPLE(), id); };

  /* ═════════ 코스 등록(v8): 전반 → 후반, 홀마다 파 · 거리 · [주의] · [끊어], 내 기록도 같이 적기 ═════════ */
  var RG = null;
  function rgDist(j, k) { var r = RG.rows[j], m = parseFloat(r.m); if (!(m > 0)) return 0; return !r.lay ? m : k ? LZ.r1(m - r.lay) : r.lay; }
  function rgSug(j, k) { var m = rgDist(j, k || 0); return m > 0 ? LZ.sugOf(m, RG.g, RG.h) : null; }
  function rgShot(j, k) { var r = RG.rows[j]; return k ? r.s2 : r; }
  function rgP(j, k) { var x = rgShot(j, k || 0), s = rgSug(j, k || 0); return s === null ? null : (x.p === null ? LZ.half(s) : x.p); }
  function parSeg(j, par) { return '<span class="pseg">' + LZ.parOpts(par).map(function (x) { return '<button type="button" class="' + (String(par) === x[0] ? 'on' : '') + '" data-act="regPar:' + j + '" data-v="' + x[0] + '" aria-label="파 ' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span>'; }
  function rgSugH(j) { var s = rgSug(j, 0); return s === null ? '<span class="dim">—</span>' : (RG.rec ? '<em>기준</em>' : '') + LZ.bs(s, 'sm'); }
  function rgRow(j) {
    var r = RG.rows[j], i = (RG.half ? 9 : 0) + j;
    return '<div class="rgrow">' + LZ.hn9(i + 1) + parSeg(j, r.par) + '<input type="text" inputmode="decimal" data-row="' + j + '" value="' + esc(r.m) + '" placeholder="거리" aria-label="' + (i + 1) + '홀 거리(m)"><span class="sug" id="sg' + j + '">' + rgSugH(j) + '</span></div>' +
      '<div class="rgopt"><button type="button" class="lchip' + (r.sl ? ' on ' + (r.sl === 'up' ? 'up' : 'dn') : '') + '" data-act="regSl:' + j + '" aria-label="' + (i + 1) + '홀 주의 바꾸기">주의 · ' + slTag(r.sl) + '</button><button type="button" class="lchip' + (r.lay ? ' on' : '') + '" data-act="regLay:' + j + '" aria-pressed="' + !!r.lay + '" aria-label="' + (i + 1) + '홀 끊어가기">' + (r.lay ? '끊어 ×' : '끊어 +') + '</button></div>';
  }
  /** 내 기록 칸(한 번에 친 홀 또는 1st/2nd 줄 안): 방향 · 좌우 ◀▶ · 볼스피드 −+ (44px 단추) */
  function recCells(j, k) {
    var x = rgShot(j, k), s = rgSug(j, k), p = rgP(j, k), key = j + (k ? '.2' : '');
    if (s === null) return '';
    return '<div class="rgr2"><div class="rgc"><div class="rgl"><em>방향</em><span class="seg3 sm">' + [['f', '첫화면'], ['c', '홀컵'], ['u', '직접']].map(function (y) { return '<button type="button" class="' + (x.ref === y[0] ? 'on' : '') + '" data-act="regRef:' + key + '" data-v="' + y[0] + '">' + y[1] + '</button>'; }).join('') + '</span></div>' +
      '<div class="mini"><button type="button" class="stp sm l" data-act="regLr:' + key + '" data-v="-1" aria-label="좌">' + LZ.ic('tl') + '</button><b class="lrm">' + LZ.lrTxt({ d: x.lr < 0 ? 'L' : 'R', n: Math.abs(x.lr) }) + '</b><button type="button" class="stp sm r" data-act="regLr:' + key + '" data-v="1" aria-label="우">' + LZ.ic('tr') + '</button></div>' +
      (x.ref === 'u' ? '<input type="text" class="rgt" data-t="' + key + '" maxlength="20" placeholder="직접 (20자)" value="' + esc(x.t) + '">' : '') + '</div>' +
      '<div class="rgc"><div class="rgl"><em>볼스피드</em>' + LZ.dv(p, s) + '</div><div class="mini"><button type="button" class="stp sm" data-act="regP:' + key + '" data-v="-0.5" aria-label="0.5 줄이기">' + LZ.ic('td') + '</button>' + LZ.bs(p, 'sm') + '<button type="button" class="stp sm" data-act="regP:' + key + '" data-v="0.5" aria-label="0.5 늘리기">' + LZ.ic('tu') + '</button></div></div></div>';
  }
  function regRec(j) {
    var r = RG.rows[j], s = rgSug(j, 0), p = rgP(j, 0);
    var subs = '';
    if (r.lay) {
      var m = parseFloat(r.m) > 0 ? parseFloat(r.m) : 0;
      subs = '<div class="rsub s1"><div class="rh"><span class="shb">1st</span><b class="rd0">' + r.lay + 'm</b><span class="lstep"><button type="button" class="stp sm" data-act="regLayStep:' + j + '" data-v="-1" aria-label="끊는 거리 1m 줄이기">' + LZ.ic('td') + '</button><button type="button" class="stp sm" data-act="regLayStep:' + j + '" data-v="1" aria-label="끊는 거리 1m 늘리기">' + LZ.ic('tu') + '</button></span><span class="rsg">' + (rgSug(j, 0) !== null ? '기준 ' + LZ.bsTxt(rgSug(j, 0)) : '') + '</span></div>' + (RG.rec ? recCells(j, 0) : '') + '</div>' +
        '<div class="rsub s2"><div class="rh"><span class="shb">2nd</span><b class="rd0">' + (m ? LZ.fmtM(LZ.r1(m - r.lay)) + 'm' : '—') + '</b><span class="muted sm">나머지 거리 · 저절로</span><span class="rsg">' + (rgSug(j, 1) !== null ? '기준 ' + LZ.bsTxt(rgSug(j, 1)) : '') + '</span></div>' + (RG.rec ? recCells(j, 1) : '') + '</div>';
    } else if (RG.rec) subs = recCells(j, 0);
    if (!RG.rec || s === null) return subs;
    var off = !r.lay && LZ.dvOf(p, s) && !r.sl;
    return subs + (off ? '<div class="why"><label class="warn">기준보다 1 넘게 달라요 · 참고(선택, 40자)</label><input type="text" data-o="' + j + '" maxlength="40" placeholder="예: 오르막, 그린 뒤 OB" value="' + esc(r.o) + '"></div>' :
      r.noteOpen || r.o ? '<div class="why soft"><label>참고(선택, 40자)</label><input type="text" data-o="' + j + '" maxlength="40" placeholder="예: 바람 우" value="' + esc(r.o) + '"></div>' :
      '<button type="button" class="lnk notel" data-act="regNote:' + j + '">' + LZ.ic('note') + '참고 적기 <span class="muted">(선택)</span></button>');
  }
  function regSumText() {
    var sum = RG.rows.reduce(function (a, r) { return a + r.par; }, 0), dist = LZ.r1(RG.rows.reduce(function (a, r) { return a + (parseFloat(r.m) > 0 ? parseFloat(r.m) : 0); }, 0)), got = RG.rows.filter(function (r) { return parseFloat(r.m) > 0; }).length;
    return '파 ' + sum + (sum === 33 ? ' ✓' : ' (보통 33)') + ' · ' + LZ.fmtM(dist) + 'm' + (RG.rec ? ' · ' + got + '/9홀 적음' : '');
  }
  function regPaint(root) {
    var half = RG.half, title = half ? '후반 9홀 등록' : '새 코스 등록', mini = !half && RG.rec && !RG.infoOpen && RG.name;
    var chips = '<div class="chips"><button type="button" class="chip" data-act="regStarSheet" aria-label="난이도 별 ' + RG.stars + '">' + LZ.stars(RG.stars) + LZ.ic('down') + '</button><button type="button" class="chip" data-act="regModeSheet" aria-label="게임 모드와 센서 탄도">' + LZ.MODE[RG.g] + ' · ' + LZ.HL[RG.h] + LZ.ic('down') + '</button></div>';
    root.innerHTML = LZ.hdr(title, { back: true }) + '<div class="wrap reg2 v8c">' +
      (half ? '<div class="card tight"><b>' + esc(RG.name) + '</b><div class="muted">전반은 저장됐어요. 후반 9홀(10~18홀)을 넣어 주세요.</div></div>' :
        mini ? '<div class="card rgmini"><div class="t"><b>' + esc(RG.name) + '</b><div class="su">★' + RG.stars + ' · ' + LZ.MODE[RG.g] + ' · ' + LZ.HL[RG.h] + '</div></div><button type="button" class="lnk" data-act="rgInfo">' + LZ.ic('edit') + '고치기</button></div>' :
        '<div class="rginfo"><input type="text" id="rgName" class="reginp" maxlength="30" value="' + esc(RG.name) + '" placeholder="코스 이름 (예: 화천AB)" aria-label="코스 이름 · 스크린에 나오는 이름 그대로">' + chips +
        '<div class="kwrow">' + LZ.kw('★ · 모드 · 탄도', '난이도는 스크린에 나오는 별 그대로, 게임 모드는 기계에서 고른 모드, 센서 탄도는 이 매장 센서 설정이에요. 수첩에는 이 기준으로 적혀요. 다른 모드·매장에서는 같은 거리가 나오는 볼스피드로 바꿔 보여 드려요.') + '</div></div>') +
      '<div class="list1 tgl rgtgl"><span><b>내 기록도 같이 적기</b><span class="muted">평균(없으면 기준)이 미리 들어 있어요</span></span>' + LZ.sw(RG.rec, 'regRecTgl') + '</div>' +
      '<div class="kwrow">' + LZ.kw('홀 · 파 · 거리 · 주의 · 끊어', '<b>파</b>는 9홀 합계 33으로 미리 채워져요. <b>주의</b>는 보통 · 오르막 · 내리막을 차례로 바꿔요. <b>끊어</b>를 켜면 그 홀 아래에 <b>1st</b>(끊는 거리 ▼▲, 처음 60%) · <b>2nd</b>(나머지 거리) 두 줄이 생겨요. 내 기록을 켜면 각 줄 안에 방향·좌우·볼스피드를 적어요. 끊어·주의는 포인트가 없어요.') + '</div>' +
      '<div class="rgholes"><div class="rgh"><b>' + (half ? '후반 9홀' : '전반 9홀') + '</b><span class="su" id="regSum">' + regSumText() + '</span></div>' +
      RG.rows.map(function (r, j) { return '<div class="hb rgb' + (j % 2 ? ' z' : '') + '">' + rgRow(j) + '<div id="rr' + j + '">' + regRec(j) + '</div></div>'; }).join('') + '</div>' +
      '<button type="button" class="btn" data-act="regSave">' + (half ? '후반 저장하고 등록 마치기 ›' : '전반 저장 → 후반 9홀 ›') + '</button></div>';
    root.oninput = function (e) {
      var t = e.target;
      if (t.dataset.row !== undefined) { var j = +t.dataset.row, r = RG.rows[j]; r.m = t.value; r.p = null; r.s2.p = null; var m = parseFloat(t.value); if (r.lay && m > 0 && r.lay >= m) r.lay = Math.max(1, Math.round(m * 0.6)); $('#sg' + j).innerHTML = rgSugH(j); var rr = $('#rr' + j); if (rr) rr.innerHTML = regRec(j); var sm = $('#regSum'); if (sm) sm.textContent = regSumText(); }
      else if (t.dataset.t !== undefined) { var a = t.dataset.t.split('.'); rgShot(+a[0], a[1] ? 1 : 0).t = t.value; }
      else if (t.dataset.o !== undefined) RG.rows[+t.dataset.o].o = t.value;
      else if (t.id === 'rgName') RG.name = t.value;
    };
    LZ.guard = { dirty: function () { return RG.rows.some(function (r) { return r.m; }) && !RG.saved; }, ask: async function () { return LZ.confirm('나갈까요?', '적던 내용이 사라져요.', '나가기', 'r'); } };
  }
  function newRows(pars) { return pars.map(function (par) { return { par: par, m: '', lr: 0, p: null, ref: 'f', t: '', o: '', noteOpen: false, lay: 0, sl: '', s2: { ref: 'c', lr: 0, p: null, t: '' } }; }); }
  var regOld = {
    tab: 'courses', wake: true,
    show: function (p, root) {
      if (!RG || p.id !== RG.id || RG.saved) { var bm0 = p.id && CUR.d && CUR.id === p.id && CUR.d.mode; RG = { id: p.id || '', name: p.name || '', stars: 3, g: bm0 ? bm0.g : 'p', h: bm0 ? bm0.h : 'm', rec: false, half: p.half || 0, rows: newRows([3, 3, 3, 3, 4, 4, 4, 4, 5]), saved: false, infoOpen: false }; }
      regPaint(root);
    }
  };
  function regRe() { var y = LZ.sy(); regPaint($('#app')); LZ.sto(y); }
  LZ.act.regStars = function (el, v) { RG.stars = +v; LZ.closeSheet(); regRe(); };
  LZ.act.regStarSheet = function () { LZ.sheet('<h2>난이도</h2><p class="muted">스크린에 나오는 별 그대로 골라요.</p>' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" class="opt ' + (RG.stars === k ? 'on' : '') + '" data-act="regStars" data-v="' + k + '"><b>' + LZ.stars(k) + '</b><span>★' + k + '</span></button>'; }).join('')); };
  LZ.act.regModeSheet = function () {
    LZ.sheet('<div id="rmsheet"><h2>게임 모드 · 센서 탄도</h2><p class="muted">게임 모드는 기계에서 고른 모드, 센서 탄도는 이 매장 센서 설정이에요.</p>' + LZ.seg([['b', '아마추어'], ['p', '프로'], ['m', '마스터']], RG.g, 'regG', 's') + '<div style="height:10px"></div>' + LZ.seg(LZ.HLSEG, RG.h, 'regH', 'hl s hl5') + '<button type="button" class="btn" data-act="sheetClose" style="margin-top:14px">확인</button></div>');
  };
  function regModeRe() { RG.rows.forEach(function (r) { r.p = null; r.s2.p = null; }); if ($('#rmsheet')) LZ.act.regModeSheet(); regRe(); }
  LZ.act.regG = function (el, v) { RG.g = v; regModeRe(); };
  LZ.act.regH = function (el, v) { RG.h = v; regModeRe(); };
  LZ.act.rgInfo = function () { RG.infoOpen = true; regRe(); };
  LZ.act.regRecTgl = function () { RG.rec = !RG.rec; if (RG.rec) RG.infoOpen = !RG.name; regRe(); };
  /* 파 연쇄 맞춤(필드 구장과 같음): j홀을 a→b로 바꾸면 뒤 홀부터 b, b-1… 파인 첫 홀을 한 단계 내려 9홀 기준 33을 지킴 */
  function regCascade(j, a, b) {
    var pars = RG.rows.map(function (r) { return r.par; }), dir = b > a ? -1 : 1, v = b;
    while (v !== a) {
      var k = -1; for (var i = j + 1; i < 9; i++) if (pars[i] === v) { k = i; break; } if (k < 0) for (var q = 0; q < j; q++) if (pars[q] === v) { k = q; break; }
      if (k < 0) break; pars[k] = v + dir; v = v + dir;
    }
    RG.rows.forEach(function (r, i) { r.par = pars[i]; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a || !RG) return; var m = /^reg(Par|Ref|Lr|P|Note|Sl|Lay|LayStep):(\d+)(\.2)?$/.exec(a.dataset.act); if (!m) return;
    e.preventDefault(); var j = +m[2], k = m[3] ? 1 : 0, r = RG.rows[j], x = rgShot(j, k), v = a.dataset.v, full = false;
    if (m[1] === 'Par') { var a0 = r.par, b0 = +v; if (a0 !== b0) { r.par = b0; regCascade(j, a0, b0); } }
    else if (m[1] === 'Ref') x.ref = v; else if (m[1] === 'Lr') x.lr = Math.max(-10, Math.min(10, x.lr + (+v))); else if (m[1] === 'Note') r.noteOpen = true;
    else if (m[1] === 'Sl') { r.sl = r.sl === '' ? 'up' : r.sl === 'up' ? 'down' : ''; full = true; }
    else if (m[1] === 'Lay') { var mm = parseFloat(r.m); if (!r.lay && !(mm > 0)) { LZ.toast((RG.half ? 10 + j : j + 1) + '홀 거리를 먼저 넣어 주세요'); return; } r.lay = r.lay ? 0 : Math.max(1, Math.round(mm * 0.6)); r.p = null; r.s2.p = null; full = true; }
    else if (m[1] === 'LayStep') { var hm = parseFloat(r.m); r.lay = Math.max(1, Math.min(Math.ceil(hm) - 1, r.lay + (+v))); r.p = null; r.s2.p = null; }
    else { var px = rgP(j, k), st = +v; if (px === null) return; x.p = LZ.clampP(st > 0 ? Math.floor(px * 2 + 1e-6) / 2 + 0.5 : Math.ceil(px * 2 - 1e-6) / 2 - 0.5); }
    LZ.buzz();
    if (m[1] === 'Par') { RG.rows.forEach(function (row, q) { $$('[data-act="regPar:' + q + '"]').forEach(function (b) { b.classList.toggle('on', +b.dataset.v === row.par); }); }); var sm = $('#regSum'); if (sm) sm.textContent = regSumText(); }
    else if (full) regRe();
    else { var rr = $('#rr' + j); if (rr) { rr.innerHTML = regRec(j); if (m[1] === 'Note' || (m[1] === 'Ref' && v === 'u')) { var f = rr.querySelector(m[1] === 'Note' ? '[data-o]' : '[data-t="' + j + (k ? '.2' : '') + '"]'); if (f) f.focus(); } } }
  });
  LZ.act.regSave = async function () {
    var holes = [], recs = [], lay = [], slope = [];
    if (!RG.half && !String(RG.name || '').trim()) { RG.infoOpen = true; regRe(); LZ.toast('코스 이름을 넣어 주세요'); var nm = $('#rgName'); if (nm) nm.focus(); return; }
    for (var j = 0; j < 9; j++) {
      var r = RG.rows[j], m = parseFloat(r.m); if (!(m > 0)) { LZ.toast((RG.half ? 10 + j : j + 1) + '홀 거리를 넣어 주세요'); return; }
      holes.push([r.par, m]); lay.push(r.lay && r.lay < m ? r.lay : 0); slope.push(r.sl);
      var rc = RG.rec ? { r: r.ref, t: r.t, d: r.lr < 0 ? 'L' : 'R', n: Math.abs(r.lr), p: rgP(j, 0), o: r.o || '' } : null;
      if (rc && lay[j]) rc.s2 = { r: r.s2.ref, t: r.s2.t, d: r.s2.lr < 0 ? 'L' : 'R', n: Math.abs(r.s2.lr), p: rgP(j, 1) };
      recs.push(rc);
    }
    var psum = RG.rows.reduce(function (a, r) { return a + r.par; }, 0);
    if (psum !== 33 && !(await LZ.confirm('파 합이 33이 아니에요 (' + psum + ')', '파3이나 파5가 하나 더 있는 코스면 맞아요. 이대로 저장할까요?', '이대로 저장'))) return;
    LZ.busy(true, '저장 중…');
    try {
      if (!RG.half) {
        var f = await LZ.api('regFront', { name: RG.name, holes: holes, stars: RG.stars, g: RG.g, h: RG.h, recs: RG.rec ? recs : undefined, lay: lay, slope: slope, confirm: RG.confirm ? 1 : 0 }, { retry: 0 });
        LZ.busy(false); RG = { id: f.id, name: f.name, stars: RG.stars, g: RG.g, h: RG.h, rec: RG.rec, half: 1, rows: newRows([3, 3, 3, 3, 4, 4, 4, 4, 5]), saved: false };
        LZ.toast('전반을 저장했어요. 후반을 이어서 넣어 주세요' + (f.pts ? ' · 적립 포인트 +' + f.pts + 'P' : ''), f.pts ? 4000 : 2500); LZ.go('reg', { id: f.id, half: 1 }, { replace: true, skipGuard: true });
      } else {
        var bk = await LZ.api('regBack', { id: RG.id, holes: holes, recs: RG.rec ? recs : undefined, lay: lay, slope: slope, vg: RG.g, vh: RG.h }, { retry: 0 });
        LZ.busy(false); RG.saved = true; LZ.toast('코스 등록을 마쳤어요' + (bk.switched ? ' · 기록 기준을 ' + LZ.modeTxt(bk.switched.to) + LZ.ro(LZ.HL[bk.switched.to.h]) + ' 바꿔 저장했어요' : '') + (bk.pts ? ' · 적립 포인트 +' + bk.pts + 'P' : ''), bk.pts || bk.switched ? 4500 : 2500); CUR.id = ''; CUR.key = ''; LZ.go('holes', { id: RG.id, fresh: 1 }, { replace: true, skipGuard: true });
      }
    } catch (e) {
      LZ.busy(false);
      if ((e.code === 'similar' || e.code === 'suggest') && e.data) { var v = await LZ.dialog({ title: e.message, cancel: false, buttons: [{ label: e.code === 'suggest' ? '"' + e.data.suggest + '"로 등록' : '다른 조합이 맞아요, 등록', kind: 'y', value: 'go' }, { label: e.data.name + ' 열기', kind: 'o', value: 'open' }, { label: '취소', kind: 'g', value: false }] }); if (v === 'go') { if (e.code === 'suggest') RG.name = e.data.suggest; RG.confirm = 1; LZ.act.regSave(); } else if (v === 'open') { RG.saved = true; LZ.go('holes', { id: e.data.id }, { skipGuard: true }); } return; }
      if (e.code === 'dup' && e.data) { if (await LZ.confirm(e.message, '', '그 코스 열기')) { RG.saved = true; LZ.go('holes', { id: e.data.id }, { skipGuard: true }); } return; }
      LZ.toast(LZ.errText(e), 5000);
    }
  };

  /* ═════════ 새 코스 등록(v9): 두 단계 — 이름 → 기준. 18홀 고정 · 파 · 거리는 플레이하며 ═════════ */
  var RN = null, rnT = 0;
  var COMBO = ['AB', 'CD', 'EF', 'GH'];
  /** "파크골프" → "파크골프장"(이름은 하나로) */
  var pkName = LZ.pkName = function (s) { return String(s || '').replace(/\s+/g, '').replace(/파크골프(?!장)/g, '파크골프장'); };
  function rnBase() { var b = pkName(RN.base); return b + (RN.pk && b && !/파크골프장$/.test(b) ? '파크골프장' : ''); }
  function rnName() { var b = rnBase(); if (!b) return ''; return b + (RN.cb === 'own' ? String(RN.own || '').replace(/\s+/g, '') : RN.cb); }
  /** 이름 칸 안 회색 뒷부분: 적은 글자 뒤에 저절로 붙는 부분 */
  function rnGhost() {
    var g = $('#rnGh'), b = $('#rnBase'); if (!g || !b) return;
    var raw = String(RN.base || ''), b0 = raw.replace(/\s+/g, ''), full = rnName(), suf = !b0 ? '' : full.indexOf(b0) === 0 ? full.slice(b0.length) : full.slice(pkName(b0).length);
    g.innerHTML = '<span class="gt">' + esc(raw) + '</span><i>' + esc(suf) + '</i>';
    g.hidden = !suf || b.scrollWidth > b.clientWidth + 1;
  }
  function rnStat() {
    var nm = rnName();
    if (!nm) return '<span class="muted">구장 이름만 적으면 뒤는 저절로 채워져요</span>';
    if (RN.dupId) return '<em>이미 등록된 코스예요 · 아래에서 가져오기</em>';
    return '<i class="ok">✓ 새 코스예요 · ' + esc(nm) + (RN.taken.length && RN.cb !== 'own' ? ' · ' + RN.taken.join(' · ') + '는 이미 있어서 ' + RN.cb + '로 골랐어요' : '') + '</i>';
  }
  function rnPaint(root) {
    root = root || $('#app');
    var nm = rnName(), step = RN.step, same = RN.same || [];
    var body;
    if (step === 1) {
      body = '<div class="rn"><label class="lb" for="rnBase">코스 이름</label><div class="rnin"><span id="rnGh" class="rngh" aria-hidden="true" hidden></span><input type="text" id="rnBase" class="reginp" maxlength="20" value="' + esc(RN.base) + '" placeholder="구장 이름 (예: 목행충주호)" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></div>' +
        '<div id="rnSt" class="rnst" aria-live="polite">' + rnStat() + '</div>' +
        '<div id="rnDyn1">' + rnDyn1() + '</div>' +
        '<input type="text" id="rnOwn" class="reginp" maxlength="6" value="' + esc(RN.own) + '" placeholder="예: 가나" aria-label="조합 직접 적기" autocomplete="off"' + (RN.cb === 'own' ? '' : ' hidden') + '>' +
        '<div id="rnDyn2">' + rnDyn2() + '</div>' +
        '</div>';
    } else {
      body = '<div class="rn"><div class="rnprev"><span>코스 이름</span><b>' + esc(nm) + '</b></div>' +
        '<label class="lb">난이도 <span class="muted">스크린에 나오는 별 그대로</span></label><div class="seg s star" role="group" aria-label="난이도">' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" class="' + (RN.stars === k ? 'on' : '') + '" data-act="rnStar" data-v="' + k + '">★' + k + '</button>'; }).join('') + '</div>' +
        '<label class="lb">게임 모드</label>' + LZ.seg([['b', '아마추어'], ['p', '프로'], ['m', '마스터']], RN.g, 'rnG', 's') +
        '<label class="lb">센서 탄도</label>' + LZ.seg(LZ.HLSEG, RN.h, 'rnH', 'hl s hl5') +
        '<div class="list1 tgl"><span><b>내 기록도 함께 적을까요?</b><span class="muted">켜면 등록하고 바로 1홀 플레이로 가요</span></span>' + LZ.sw(RN.rec, 'rnRec') + '</div>' +
        '' +
        '<div class="row2"><button type="button" class="btn g" data-act="rnBack">‹ 이름</button><button type="button" class="btn" data-act="rnSave">등록</button></div></div>';
    }
    root.innerHTML = LZ.hdr('새 코스 등록', { back: true }) + '<div class="wrap reg9">' + body + (step === 1 ? '' : '') + '</div>';
    var b = $('#rnBase'); if (b) { var gh = $('#rnGh'), cs = getComputedStyle(b); gh.style.font = cs.font; gh.style.letterSpacing = cs.letterSpacing; gh.style.paddingLeft = (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) + 'px'; rnGhost(); b.addEventListener('input', function () { RN.base = b.value; rnLook(); }); b.addEventListener('compositionend', function () { RN.base = b.value; rnLook(); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter') b.blur(); }); }
    var ow = $('#rnOwn'); if (ow) ow.addEventListener('input', function () { RN.own = ow.value; rnDup(); rnUpd(2); });
    LZ.guard = { dirty: function () { return !!RN.base && !RN.saved; }, ask: async function () { return LZ.confirm('나갈까요?', '적던 내용이 사라져요.', '나가기', 'r'); } };
  }
  /** 이름 칸 아래(파크골프장 붙이기 · 조합)만 */
  function rnDyn1() {
    return '<label class="lb">코스 조합 <span class="muted">스크린에 나온 대로</span></label><div class="seg s cmb" role="group" aria-label="코스 조합">' + COMBO.concat(['own']).map(function (k) { var tk = RN.taken.indexOf(k) >= 0; return '<button type="button" class="' + (RN.cb === k ? 'on' : '') + (tk ? ' tk' : '') + '" data-act="rnCb" data-v="' + k + '"' + (tk ? ' aria-label="' + k + ' · 이미 있어요"' : '') + '>' + (k === 'own' ? '직접' : k) + (tk ? '<small>있음</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  /** 등록할 이름 · 이미 있는 코스 · 다음 단추 */
  function rnDyn2() {
    var nm = rnName(), same = RN.same || [];
    return (same.length ? '<div class="kwrow"><b class="sm">이미 있는 코스 · 담기</b></div><div class="list rnsame">' + same.map(function (c) { return '<button type="button" class="li" data-act="rnTake" data-v="' + esc(c.id) + '"><span class="t"><b>' + esc(c.name) + '</b><span>' + LZ.stars(c.stars) + '</span></span><span class="go">담기</span></button>'; }).join('') + '</div>' : '') +
      '<button type="button" class="btn rnok9" data-act="rnSave"' + (nm && !RN.dupId ? '' : ' disabled') + '>' + (nm ? '“' + esc(nm) + '” 등록' : '등록') + '</button>';
  }
  /** 이름 칸은 그대로 두고 아래만 고쳐 그려요(글자판 · 한글 조합이 끊기지 않게) */
  function rnUpd(which) {
    if (RN.step !== 1) return rnRe();
    var d1 = $('#rnDyn1'), d2 = $('#rnDyn2'), ow = $('#rnOwn');
    if (d1 && which !== 2) d1.innerHTML = rnDyn1();
    if (d2) d2.innerHTML = rnDyn2();
    if (ow) ow.hidden = RN.cb !== 'own';
    var st = $('#rnSt'); if (st) st.innerHTML = rnStat(); rnGhost();
  }
  /** 바탕 이름이 바뀌면 잠깐 뒤에 서버에 물어서 AB · CD … 중 빈 첫 조합을 골라 둬요 */
  function rnLook() {
    clearTimeout(rnT); rnDup(); rnUpd(2);
    rnT = setTimeout(async function () {
      var base = rnBase(); if (base.length < 2) { RN.taken = []; RN.same = []; RN.dupId = ''; rnUpd(); return; }
      try { var r = await LZ.api('nameNext', { base: base, q: pkName(RN.base) }); if (base !== rnBase()) return; RN.taken = r.taken || []; RN.same = r.same || []; if (RN.cb !== 'own' && (RN.auto || RN.taken.indexOf(RN.cb) >= 0)) { RN.cb = r.next || 'own'; RN.auto = true; } rnDup(); rnUpd(); } catch (e) { /* 신호 없음: 그대로 */ }
    }, 350);
  }
  function rnDup() { var key = pkName(rnName()).toLowerCase(), hit = (RN.same || []).filter(function (c) { return pkName(c.name).toLowerCase() === key; })[0]; RN.dupId = hit ? hit.id : ''; }
  function rnRe() { var a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; rnPaint(); if (id) { var e = $('#' + id); if (e) { e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) { /* 무시 */ } } } }
  LZ.screens.reg = {
    tab: 'courses', wake: true,
    show: function (p, root, alive) {
      if (p.half) return regOld.show(p, root, alive);                      // v8 에서 전반만 등록한 코스 마치기
      if (!RN || RN.saved) { var bm0 = CUR.d && CUR.d.mode; RN = { step: 1, base: p.name || '', pk: true, cb: 'AB', own: '', auto: true, taken: [], same: [], dupId: '', stars: 3, g: bm0 ? bm0.g : 'p', h: bm0 ? bm0.h : 'm', rec: true, saved: false }; }
      rnPaint(root); if (RN.base) rnLook();
      if (RN.step === 1) setTimeout(function () { var b = $('#rnBase'); if (b && !RN.base) b.focus(); }, 80);
    }
  };
  LZ.act.rnPk = function () { RN.pk = !RN.pk; rnLook(); rnUpd(); };
  LZ.act.rnCb = function (el, v) { if (RN.taken.indexOf(v) >= 0) { LZ.toast(rnBase() + v + ' 코스가 이미 있어요 · 아래에서 가져올 수 있어요', 3500); } RN.cb = v; RN.auto = false; rnDup(); rnUpd(); if (v === 'own') setTimeout(function () { var o = $('#rnOwn'); if (o) o.focus(); }, 50); };
  LZ.act.rnNext = function () { var nm = rnName(); if (!nm || nm.length < 2) { LZ.toast('구장 이름을 넣어 주세요'); return; } if (RN.dupId) return LZ.act.rnTake(null, RN.dupId); RN.step = 2; rnPaint(); LZ.sto(0); };
  LZ.act.rnBack = function () { RN.step = 1; rnPaint(); };
  LZ.act.rnStar = function (el, v) { RN.stars = +v; rnRe(); };
  LZ.act.rnG = function (el, v) { RN.g = v; rnRe(); };
  LZ.act.rnH = function (el, v) { RN.h = v; rnRe(); };
  LZ.act.rnRec = function () { RN.rec = !RN.rec; rnRe(); };
  LZ.act.rnTake = async function (el, id) {
    try { await LZ.api('courseAdd', { id: id }); RN.saved = true; LZ.cacheSet('courses2', null); LZ.toast('내 수첩에 담았어요'); LZ.go('holes', { id: id, fresh: 1 }, { replace: true, skipGuard: true }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.rnSave = async function () {
    var nm = rnName(); if (!nm || nm.length < 2) { LZ.toast('구장 이름을 넣어 주세요'); return; } if (RN.dupId) return LZ.act.rnTake(null, RN.dupId);
    if ((await LZ.simAsk(nm)) === 'stop') return;
    LZ.busy(true, '등록 중…');
    try {
      var r = await LZ.api('regCourse', { name: nm, stars: RN.stars, g: RN.g, h: RN.h }, { retry: 0 });
      LZ.busy(false); RN.saved = true; LZ.cacheSet('courses2', null); CUR.id = ''; CUR.key = '';
      store.set('lz.view.' + r.id, RN.g + '|' + RN.h);
      var fr = r.from && r.from.length ? r.from.map(function (f) { return f.L + ' 코스는 “' + f.name + '”에서'; }).join(', ') + ' 가져왔어요' + (r.mineN ? ' · 내 기록 ' + r.mineN + '홀도' : '') : '';
      LZ.toast('“' + r.name + '” 코스를 등록했어요' + (fr ? ' · ' + fr : ''), fr ? 6000 : 3000);
      LZ.go('holes', { id: r.id, fresh: 1 }, { replace: true, skipGuard: true });
    } catch (e) {
      LZ.busy(false);
      if (e.code === 'dup' && e.data && e.data.id) { if (await LZ.confirm(e.message, '새로 만들지 않고 그 코스를 내 수첩에 담아요.', '담기')) LZ.act.rnTake(null, e.data.id); return; }
      LZ.toast(LZ.errText(e), 5000);
    }
  };

  /* ═════════ 코스 가져오기: 모든 회원이 등록한 코스 → 내 수첩 ═════════ */
  var IMP = {};
  LZ.screens.cImport = {
    tab: 'courses',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('코스 담기', { back: true }) + LZ.skeleton(5);
      var r = await LZ.api('courses', {}); if (!alive()) return; CL = r; IMP = {};
      var list = r.courses.filter(function (c) { return !c.my; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
      root.innerHTML = LZ.hdr('코스 담기', { back: true }) + '<div class="wrap cimp"><p class="muted">모든 회원님이 등록한 코스예요. 골라서 내 수첩에 담아요. 기록은 각자 따로예요.</p>' +
        '<div class="csrch"><input type="search" id="iq" placeholder="코스 이름 또는 거리(예: 1408)" aria-label="코스 이름이나 전장 거리로 찾기"></div>' +
        (list.length ? '<div class="list">' + list.map(function (c) { return '<button type="button" class="li imp" data-act="impTgl" data-v="' + esc(c.id) + '" data-len="' + (function (L) { return [L.t, L.f, L.b, L.p5].join(' '); })(lenOf(c)) + '" aria-pressed="false"><span class="ck" aria-hidden="true"></span><span class="t"><b>' + esc(c.name) + '</b><span>' + LZ.stars(c.stars) + ' · 등록 ' + esc(c.reg || '') + (c.filledH < 18 ? ' · 파·거리 ' + c.filledH + '/18' : '') + '</span>' + (lenTxt(c) ? '<span class="len9">' + lenTxt(c) + '</span>' : '') + '</span></button>'; }).join('') + '</div>' : '<div class="empty">가져올 코스가 없어요. 모두 내 수첩에 있어요.</div>') +
        '</div><div class="v9foot"><button type="button" class="btn" data-act="impSave" disabled>내 수첩에 담기</button></div>';
      var iq = $('#iq'); if (iq) iq.addEventListener('input', function () { var v = iq.value.toLowerCase().replace(/\s+/g, ''); $$('.li.imp').forEach(function (b) { b.hidden = !!v && b.querySelector('b').textContent.toLowerCase().indexOf(v) < 0 && !lenHit(v, b.dataset.len); }); });
    }
  };
  LZ.act.impTgl = function (el, id) { IMP[id] = !IMP[id]; if (!IMP[id]) delete IMP[id]; el.setAttribute('aria-pressed', String(!!IMP[id])); el.classList.toggle('on', !!IMP[id]); var n = Object.keys(IMP).length, b = $('[data-act="impSave"]'); if (b) { b.disabled = !n; b.textContent = n ? n + '개 내 수첩에 담기' : '내 수첩에 담기'; } };
  LZ.act.impSave = async function () {
    var ids = Object.keys(IMP); if (!ids.length) return;
    try { await LZ.api('courseAdd', { ids: ids }); LZ.cacheSet('courses2', null); LZ.toast(ids.length + '개 코스를 내 수첩에 담았어요'); LZ.go('courses', {}, { replace: true }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };
  LZ.act.cHide = async function () {
    var c = CUR.d.course; LZ.closeSheet();
    try { await LZ.api('courseHide', { id: c.id }); LZ.cacheSet('courses2', null); LZ.go('courses', {}, { reset: true }); LZ.undo('“' + c.name + '”을 내 수첩에서 뺐어요', async function () { await LZ.api('courseAdd', { id: c.id }); LZ.cacheSet('courses2', null); LZ.redraw(); }); } catch (e) { LZ.toast(LZ.errText(e), 4500); }
  };

  /* ═════════ 코스 정보 고치기 ═════════ */
  LZ.screens.courseEdit = {
    tab: 'courses',
    show: async function (p, root, alive) {
      root.innerHTML = LZ.hdr('코스 정보', { back: true }) + LZ.skeleton(5);
      var d = await loadCourse(p.id, true); if (!alive()) return; var c = d.course;
      root.innerHTML = LZ.hdr('코스 정보 고치기', { back: true }) + '<div class="wrap"><div class="card"><label class="lb" style="margin-top:0">코스 이름</label><input type="text" id="ceName" maxlength="30" value="' + esc(c.name) + '"' + (c.canEdit ? '' : ' disabled') + '><input type="hidden" id="ceStars" value="' + c.stars + '"></div>' +
        '<div class="card"><h3>홀별 파·거리</h3><p class="muted" style="margin:-4px 0 8px">파만 넣어도 저장돼요. 거리는 나중에 넣어도 돼요.</p>' + c.holes.slice(0, nOf(c)).map(function (h, i) { return '<div class="frow">' + LZ.hn9(i + 1) + LZ.seg(LZ.parOpts(h[0]), String(h[0]), 'cePar:' + i, 's par') + '<input type="text" inputmode="decimal" data-ch="' + i + '" value="' + (h[1] || '') + '" placeholder="거리" class="cem"' + (c.canEdit ? '' : ' disabled') + ' aria-label="' + (i + 1) + '홀 거리"></div>'; }).join('') + '</div>' +
        (c.canEdit ? '<button type="button" class="btn" data-act="ceSave">저장</button>' : '') +
        '<div class="card"><h3>고친 기록</h3>' + (c.edits && c.edits.length ? c.edits.map(function (e) { return '<div class="muted" style="padding:4px 0;border-bottom:1px solid var(--line)">' + LZ.fmtDate(e.at, true) + ' · <b>' + LZ.nimE(e.nick) + '</b> · ' + esc(e.what) + '</div>'; }).join('') : '<p class="muted" style="margin:0">아직 고친 적이 없어요.</p>') + '</div>' +
        (S.user.kind === 'admin' ? '<button type="button" class="btn g" data-act="ceDel">코스 지우기(관리자)</button>' : '') + '</div>';
      CUR.pars = c.holes.map(function (h) { return h[0]; });
    }
  };
  LZ.act.ceStars = function (el, v) { $('#ceStars').value = v; $$('[data-act="ceStars"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  LZ.act.ceG = function (el, v) { $('#ceG').value = v; $$('[data-act="ceG"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  LZ.act.ceH = function (el, v) { $('#ceH').value = v; $$('[data-act="ceH"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); }); };
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-act^="cePar:"]'); if (!a || !CUR.pars) return; e.preventDefault(); var i = +a.dataset.act.split(':')[1]; CUR.pars[i] = +a.dataset.v; $$('[data-act="cePar:' + i + '"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === a.dataset.v); }); });
  LZ.act.ceSave = async function () {
    var d = CUR.d, c = d.course, holes = c.holes.map(function (h, i) { var el = $('[data-ch="' + i + '"]'); return [CUR.pars[i], el ? (parseFloat(el.value) || h[1]) : h[1]]; });
    LZ.busy(true, '저장 중…');
    try {
      var body = { id: c.id, name: $('#ceName').value, stars: +$('#ceStars').value, front: holes.slice(0, 9) }; if (c.stage === 'done') body.back = holes.slice(9);
      var ec = await LZ.api('editCourse', body, { retry: 0 });
      if (0) { var r = await LZ.api('courseMode', { id: c.id, g: $('#ceG').value, h: $('#ceH').value }); store.del('lz.view.' + c.id); LZ.toast('기록 ' + r.converted + '개를 새 기준으로 환산했어요'); }
      LZ.busy(false); CUR.id = ''; CUR.key = ''; LZ.toast('저장했어요' + (ec && ec.pts ? ' · 적립 포인트 +' + ec.pts + 'P' : '') + (ec && ec.also && ec.also.length ? ' · “' + ec.also[0] + '”' + (ec.also.length > 1 ? ' 외 ' + (ec.also.length - 1) + '곳' : '') + '도 같이 바뀜' : ''), ec && (ec.pts || (ec.also && ec.also.length)) ? 4500 : 2500); LZ.go('holes', { id: c.id, fresh: 1 }, { replace: true });
    } catch (e) { LZ.busy(false); LZ.toast(LZ.errText(e), 5000); }
  };
  LZ.act.ceDel = async function () { var c = CUR.d.course; if (!(await LZ.confirm('이 코스를 지울까요?', '모든 회원님의 이 코스 기록도 함께 지워져요. 되돌릴 수 없어요.', '지우기', 'r'))) return; try { await LZ.api('delCourse', { id: c.id }); CUR.id = ''; CUR.key = ''; LZ.go('courses', {}, { reset: true }); LZ.toast('지웠어요'); } catch (e) { LZ.toast(LZ.errText(e), 4500); } };

  /* ═════════ 9.13 사진으로 등록: 휴대폰의 글자 읽기(텍스트 스캔)로 수첩 글을 넣으면 표로 나눠요. 서버 · 외부 서비스 비용 없음 ═════════ */
  var SC = null;
  function scEmpty() { var a = []; for (var i = 0; i < 18; i++) a.push({ par: 0, memo: '', sp: '' }); return a; }
  /** 읽은 글 → { name, rows[18]{ par, memo, sp }, hit } · 한 줄 = "홀 파 메모 볼스피드"(없는 칸은 비워 둠) · 홀 번호가 다시 1로 가면 다음 9홀 · "14~15"는 가운데 값 */
  function scanParse(txt) {
    var rows = scEmpty(), name = '', half = 0, last = 0, seen = false, hit = 0, more = false;
    var t = String(txt || '').replace(/[０-９]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 65248); }).replace(/[∼〜～]/g, '~').replace(/[|｜│┃¦]/g, ' ').replace(/[，]/g, ',');
    t.split(/\r?\n/).forEach(function (ln) {
      ln = ln.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); if (!ln || more) return;
      if (!/\d/.test(ln) && /(홀|hole).*(파|par)|(파|par).*(메모|볼|스피드|비고)/i.test(ln)) return;      // 표 머리(홀 파 메모 볼스피드)
      var m = /^(\d{1,2})\s*(?:홀|번|[.)\]:])?(?:\s+|$)(.*)$/.exec(ln) || /^(\d{1,2})(?:홀|번)(.*)$/.exec(ln);
      if (!m || +m[1] < 1 || +m[1] > 18) { if (!seen && !name && /[가-힣]{2,}/.test(ln) && ln.length <= 30) name = ln; return; }
      var h = +m[1], rest = (m[2] || '').replace(/^\s+/, ''), idx;
      if (h > 9) { idx = h - 1; half = 1; }
      else { if (seen && h <= last) { if (half === 1) { more = true; return; } half = 1; } idx = half * 9 + h - 1; }
      last = h > 9 ? h - 9 : h; seen = true;
      var par = 0, pm = /^(?:파|par|p)?\s*([3-6])(?=\s|$)/i.exec(rest); if (pm) { par = +pm[1]; rest = rest.slice(pm[0].length).replace(/^\s+/, ''); }
      var sp = '', sm = /(\d{1,2}(?:\.\d)?)(?:\s*[~\-]\s*(\d{1,2}(?:\.\d)?))?\s*$/.exec(rest);
      if (sm) { var a = +sm[1], b = sm[2] !== undefined ? +sm[2] : a; if (a >= 7 && a <= 41 && b >= 7 && b <= 41) { sp = String(Math.round((a + b)) / 2); rest = rest.slice(0, sm.index).replace(/\s+$/, ''); } }
      rows[idx] = { par: par, memo: rest.replace(/^[\-·,.\s]+|[\-·,\s]+$/g, '').slice(0, 40), sp: sp }; hit++;
    });
    var cb = '', nm = name;
    var cm = /\s*([A-Za-z])\s*[\/·,\-&]?\s*([A-Za-z])\s*(?:코스)?\s*$/.exec(nm) || /\s*([A-Za-z])\s*(?:코스)\s*$/.exec(nm);
    if (cm) { cb = (cm[1] + (cm[2] || '')).toUpperCase(); nm = nm.slice(0, cm.index); }
    return { name: (nm.replace(/\s+/g, '') + cb).slice(0, 30), rows: rows, hit: hit, more: more };
  }
  LZ.scanParse = scanParse;
  function scRead() {
    if (!SC) return; var t = $('#scTxt'); if (t) SC.txt = t.value; var n = $('#scName'); if (n) SC.name = n.value;
    $$('[data-scm]').forEach(function (e) { SC.rows[+e.dataset.scm].memo = e.value.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 40); });
    $$('[data-scs]').forEach(function (e) { var v = parseFloat(String(e.value).replace(',', '.')); SC.rows[+e.dataset.scs].sp = v >= 7 && v <= 41 ? String(Math.round(v * 2) / 2) : ''; });
  }
  function scTable(half) {
    var h = '<table class="nt9 sct9"><thead><tr><th>홀</th><th>파</th><th class="l">메모(특이사항)</th><th>볼스피드</th></tr></thead><tbody>';
    for (var k = 0; k < 9; k++) { var i = half * 9 + k, r = SC.rows[i];
      h += '<tr><td class="h">' + (k + 1) + '</td><td class="p p' + r.par + '"><button type="button" class="scp" data-act="scPar" data-v="' + i + '" aria-label="' + (k + 1) + '홀 파 · 지금 ' + (r.par || '없음') + ' · 누르면 바뀜">' + (r.par || '–') + '</button></td>' +
        '<td class="m"><input type="text" data-scm="' + i + '" maxlength="40" value="' + esc(r.memo) + '" aria-label="' + (k + 1) + '홀 메모"></td><td class="s"><input type="text" inputmode="decimal" data-scs="' + i + '" maxlength="4" value="' + esc(r.sp) + '" aria-label="' + (k + 1) + '홀 볼스피드"></td></tr>'; }
    return h + '</tbody></table>';
  }
  function scPaint(root) {
    root = root || $('#app'); var body;
    if (SC.step === 1) {
      body = '<p class="sclead9">표가 화면에 꽉 차게 · 밝은 곳에서</p>' +
        '<div class="big2 sc2b9"><button type="button" class="bb9 sccam9" data-act="scCamOpen">' + LZ.ic('cam') + '<b>카메라로 찍기</b><small>표를 틀에 맞추기</small></button><label class="bb9 sclib9">' + LZ.ic('book') + '<b>사진첩에서 고르기</b><small>찍어 둔 사진</small><input type="file" id="scLib" accept="image/*" hidden></label></div><input type="file" id="scCam" accept="image/*" capture="environment" hidden>' +
        '<div class="scf9" aria-label="차례"><div><i>1</i><b>찍기</b></div><span>›</span><div><i>2</i><b>표 확인</b></div><span>›</span><div><i>3</i><b>저장</b></div></div><ul class="rule9 sct9"><li>한 장에 코스 둘까지</li><li>틀린 칸은 눌러서 고쳐요</li><li>보통 5~15초</li></ul>';
    } else {
      var n = SC.rows.filter(function (r) { return r.par || r.memo || r.sp; }).length, b2 = SC.rows.slice(9).some(function (r) { return r.par || r.memo || r.sp; }) || SC.show2;
      var cb = /([A-Za-z])([A-Za-z])$/.exec(SC.name || ''), n1 = cb ? cb[1].toUpperCase() + ' 코스 · 1~9홀' : '전반 · 1~9홀', n2 = cb ? cb[2].toUpperCase() + ' 코스 · 1~9홀' : '후반 · 1~9홀';
      body = '<label class="lb" for="scName" style="margin-top:0">코스 이름 <span class="muted">구장 이름 + 조합(AB · CD …)</span></label><input type="text" id="scName" class="in" maxlength="30" value="' + esc(SC.name) + '" placeholder="예: 황산파크골프장CD" autocomplete="off">' +
        '<p class="scsum9' + (SC.ai || SC.hit || !SC.txt ? '' : ' no') + '">' + (SC.ai ? '사진에서 읽은 홀 <b>' + SC.hit + '</b>개 · 수첩과 견주어 틀린 칸은 눌러서 고쳐 주세요' : SC.txt ? (SC.hit ? '읽은 홀 <b>' + SC.hit + '</b>개 · 틀린 칸은 눌러서 고쳐 주세요' + (SC.more ? ' · 18홀이 넘는 줄은 뺐어요' : '') : '홀 번호로 시작하는 줄을 못 찾았어요 · 표에 바로 적어 주세요') : '아는 칸만 적어요 · 빈 칸은 나중에 채워도 돼요') + '</p>' +
        '<div class="hdr9">' + n1 + '</div>' + scTable(0) +
        (b2 ? '<div class="hdr9">' + n2 + '</div>' + scTable(1) : '<button type="button" class="btn g" data-act="scMore">' + n2.replace(' · 1~9홀', '') + ' 9홀도 적기</button>') +
        '' +
        '<div class="row2"><button type="button" class="btn g" data-act="scBack">‹ 다시 읽기</button><button type="button" class="btn" data-act="scSave">저장</button></div>';
    }
    root.innerHTML = LZ.hdr('사진으로 등록', { back: true }) + '<div class="wrap sc9">' + body + '</div>';
    ['scCam', 'scLib'].forEach(function (id) { var e = $('#' + id); if (e) e.addEventListener('change', function () { var f = e.files && e.files[0]; e.value = ''; if (f) scPhoto(f); }); });
  }
  /** 사진 읽은 결과(JSON) → 표. 코스 둘까지 · 볼스피드 "14~15" 는 가운데 값 */
  function scFromAi(d) {
    var rows = scEmpty(), hit = 0, cs = (d && Array.isArray(d.courses) ? d.courses : []).slice(0, 2), letters = '';
    cs.forEach(function (c, ci) {
      var L = String((c && c.letter) || '').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase(); letters += L;
      ((c && Array.isArray(c.holes)) ? c.holes : []).forEach(function (h) {
        var n = parseInt(h && h.hole, 10); if (!(n >= 1 && n <= 9)) return; var par = parseInt(h.par, 10), sp = '', memo = String(h.memo === undefined || h.memo === null ? '' : h.memo).replace(/[<>]/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 40);
        var sm = /(\d{1,2}(?:\.\d)?)(?:\s*[~\-∼〜]\s*(\d{1,2}(?:\.\d)?))?/.exec(String(h.speed === undefined || h.speed === null ? '' : h.speed));
        if (sm) { var a = +sm[1], b = sm[2] !== undefined ? +sm[2] : a; if (a >= 7 && a <= 41 && b >= 7 && b <= 41) sp = String(Math.round(a + b) / 2); }
        rows[ci * 9 + n - 1] = { par: par >= 3 && par <= 6 ? par : 0, memo: memo, sp: sp }; if (par || memo || sp) hit++;
      });
    });
    var nm = String((d && d.name) || '').replace(/[<>]/g, '').replace(/\s+/g, '');
    return { rows: rows, hit: hit, name: (nm + (letters.length === cs.length ? letters : '')).slice(0, 30), two: cs.length > 1 };
  }
  LZ.scFromAi = scFromAi;
  async function scPhoto(file) {
    scRead(); LZ.busy(true, '사진을 줄이는 중…');
    try { var img = await LZ.shrink(file, 1024, 0.7); if (img.length > 330000) img = await LZ.shrink(file, 900, 0.62); await scSend(img); }   // v9.19 작게 보내야 빨리 읽어요
    catch (e) { LZ.busy(false); scFail({ err: 'photo', why: LZ.errText(e) }, 0, 0); }
  }
  /** 줄인 사진(data:…)을 서버로 보내 읽기. 어떤 경우든 왜 안 됐는지 보여 줘요(v9.17) */
  async function scSend(img) {
    var t0 = Date.now(), kb = Math.round(img.length * 0.75 / 1024);
    LZ.busy(true, '사진을 읽는 중… 보통 5~15초'); var tk = setInterval(function () { var b = document.querySelector('#busy div:last-child'); if (!b) { clearInterval(tk); return; } b.textContent = '사진을 읽는 중… ' + Math.round((Date.now() - t0) / 1000) + '초'; }, 1000);
    try {
      var r = await LZ.api('scanRead', { img: img }, { retry: 0, timeout: 135000 }), sc = r.scan || { err: 'old' };
      LZ.busy(false);
      if (sc.data) {
        var x = scFromAi(sc.data);
        if (!x.hit) { scFail({ err: 'empty' }, kb, t0); return; }
        LZ.clog('scan', { ok: 1, ms: Date.now() - t0 });
        SC.rows = x.rows; SC.hit = x.hit; SC.more = false; SC.ai = true; SC.txt = ''; SC.show2 = x.two; if (x.name) SC.name = x.name; SC.step = 2; scPaint(); LZ.sto(0); LZ.toast('읽었어요 · ' + Math.round((Date.now() - t0) / 1000) + '초 걸림', 3500); return;
      }
      scFail(sc, kb, t0);
    } catch (e) { LZ.busy(false); scFail({ err: 'net', why: LZ.errText(e) + (e && e.code ? ' [' + e.code + ']' : '') }, kb, t0); }
  }
  var SCMSG = { nokey: '사진 읽기가 아직 켜져 있지 않아요(관리자가 Supabase 에 읽기 열쇠 GEMINI_API_KEY 를 넣어야 해요).', old: '서버가 옛 판이에요. Supabase 의 index.ts 를 새 판으로 다시 올려야 해요(관리자 확인 필요).', key: '읽기 열쇠가 맞지 않아요(관리자 확인 필요).', model: '읽기 모델 이름이 맞지 않아요(관리자 확인 필요).', slow: '읽는 데 시간이 너무 오래 걸렸어요. 표만 틀에 꽉 차게, 밝은 곳에서 다시 찍어 주세요.', busy: '무료로 쓸 수 있는 횟수가 잠깐 다 찼어요. 조금 뒤에 다시 해 주세요.', empty: '사진에서 표를 찾지 못했어요. 표가 틀에 꽉 차게 다시 찍어 주세요.', bad: '사진 모양이 맞지 않아요. 다시 찍어 주세요.', photo: '휴대폰에서 사진을 열지 못했어요.', net: '서버와 주고받다가 끊겼어요.' };
  async function scFail(sc, kb, t0) {
    if (t0) LZ.clog('scan', { ok: 0, ms: Date.now() - t0, why: sc.err || '' });
    var info = '코드 ' + (sc.err || '-') + (kb ? ' · 사진 ' + kb + 'KB' : '') + (t0 ? ' · ' + Math.round((Date.now() - t0) / 1000) + '초' : '') + ' · 앱 ' + (window.LZ_VER || '');
    var v = await LZ.dialog({ title: sc.err === 'busy' ? '지금은 사진 읽기가 붐벼요' : '사진을 읽지 못했어요', html: '<p>' + (SCMSG[sc.err] || '잠시 뒤 다시 찍어 주세요.') + '</p><p class="muted">다시 찍거나, [직접 등록]으로 넣을 수 있어요.</p><p class="muted why9">까닭(관리자에게 이 글을 보여 주세요)<br>' + LZ.esc(info) + (sc.why ? '<br>' + LZ.esc(sc.why) : '') + '</p>', buttons: [{ label: '확인', kind: 'y', value: 'ok' }, { label: '읽기 점검', kind: 'g', value: 'ping' }] });
    if (v === 'ping') LZ.act.scPing();
  }
  /** 읽기 점검: 사진 없이 열쇠 · 모델만 확인 */
  LZ.act.scPing = async function () {
    LZ.busy(true, '읽기 점검 중…'); var p, er = '';
    try { var r = await LZ.api('scanPing', {}, { retry: 0, timeout: 60000 }); p = r.ping || null; if (!p) er = '서버가 옛 판이에요(index.ts 를 새 판으로 올려 주세요)'; } catch (e) { er = LZ.errText(e); }
    LZ.busy(false);
    var ok = p && p.status === 200, head = er ? er : !p.key ? '읽기 열쇠(GEMINI_API_KEY)가 Supabase 에 없어요.' : ok ? '열쇠와 모델은 정상이에요. 사진을 읽을 때만 문제가 있어요.' : p.status === 429 ? '무료 횟수가 다 찼어요(구글 쪽 제한).' : p.status === 404 ? '모델 이름이 맞지 않아요.' : p.status === 400 || p.status === 401 || p.status === 403 ? '열쇠가 맞지 않거나 쓸 수 없는 열쇠예요.' : p.status === 0 ? '구글에 닿지 못했어요.' : '구글이 답을 거절했어요.';
    LZ.dialog({ title: ok ? '읽기 점검 · 정상' : '읽기 점검 · 문제 있음', html: '<p>' + LZ.esc(head) + '</p>' + (p ? '<p class="muted why9">열쇠 ' + (p.key ? '있음(' + (p.klen || 0) + '자)' : '없음') + ' · 모델 ' + LZ.esc(p.model || '') + ' · 답 ' + (p.status || '-') + (p.ms ? ' · ' + (Math.round(p.ms / 100) / 10) + '초' : '') + '<br>' + LZ.esc(p.msg || '') + '</p>' : ''), buttons: [{ label: '확인', kind: 'y', value: 'ok' }] });
  };
  /* ───── v9.17 앱 안 카메라: 표를 틀에 맞추고 찍기(QR 찍듯). 카메라를 못 열면 휴대폰 카메라로 넘어가요 ───── */
  var CAM = null;
  function camClose() { if (!CAM) return; try { CAM.stream && CAM.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* 이미 꺼짐 */ } if (CAM.el && CAM.el.parentNode) CAM.el.parentNode.removeChild(CAM.el); window.removeEventListener('popstate', camClose); document.removeEventListener('visibilitychange', CAM.vis); CAM = null; }
  LZ.camClose = camClose;
  function camFallback() { camClose(); var e = $('#scCam'); if (e) e.click(); }
  LZ.act.scCamOpen = async function () {
    scRead();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camFallback(); return; }
    var el = document.createElement('div'); el.className = 'cam9';
    el.innerHTML = '<video playsinline autoplay muted></video><div class="cmask9"><div class="cfr9"><i></i><i></i><i></i><i></i></div></div><p class="ctip9">수첩 표가 틀 안에 꽉 차게 맞춰 주세요</p>' +
      '<div class="cbar9"><button type="button" data-cam="x">닫기</button><button type="button" class="shot" data-cam="shot" aria-label="찍기"><i></i></button><button type="button" data-cam="lib">사진첩</button></div>';
    document.body.appendChild(el);
    CAM = { el: el, stream: null, vis: function () { if (document.hidden) camClose(); } };
    el.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-cam]') : null; if (!b) return; var k = b.getAttribute('data-cam'); if (k === 'x') camClose(); else if (k === 'lib') { camClose(); var l = $('#scLib'); if (l) l.click(); } else if (k === 'shot') camShot(); });
    window.addEventListener('popstate', camClose); document.addEventListener('visibilitychange', CAM.vis);
    try {
      var st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (!CAM || CAM.el !== el) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      CAM.stream = st; var v = el.querySelector('video'); v.srcObject = st; try { await v.play(); } catch (e2) { /* 자동 재생 */ }
    } catch (e) { LZ.toast('앱 안 카메라를 열 수 없어 휴대폰 카메라로 찍어요', 3000); camFallback(); }
  };
  function camShot() {
    if (!CAM) return; var el = CAM.el, v = el.querySelector('video'), fr = el.querySelector('.cfr9'), iw = v.videoWidth, ih = v.videoHeight;
    if (!iw || !ih) { LZ.toast('카메라가 아직 준비 중이에요', 2000); return; }
    var vr = v.getBoundingClientRect(), r = fr.getBoundingClientRect(), k = Math.max(vr.width / iw, vr.height / ih), ox = (iw * k - vr.width) / 2, oy = (ih * k - vr.height) / 2, pad = r.width * 0.03;
    var sx = Math.max(0, (r.left - vr.left - pad + ox) / k), sy = Math.max(0, (r.top - vr.top - pad + oy) / k), sw = Math.min(iw - sx, (r.width + pad * 2) / k), sh = Math.min(ih - sy, (r.height + pad * 2) / k);
    var mk = function (max, q) { var z = Math.min(1, max / Math.max(sw, sh)), cv = document.createElement('canvas'); cv.width = Math.round(sw * z); cv.height = Math.round(sh * z); cv.getContext('2d').drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q); };
    var img = mk(1024, 0.7); if (img.length > 330000) img = mk(900, 0.62);
    camClose(); scSend(img);
  }
  LZ.act.scTxtOn = function () { scRead(); SC.txtOn = true; scPaint(); var t = $('#scTxt'); if (t) t.focus(); };
  LZ.screens.scan = {
    tab: 'courses',
    show: async function (p, root) { if (!SC || SC.saved) SC = { step: 1, txt: '', name: '', rows: scEmpty(), hit: 0, more: false, show2: false, saved: false, txtOn: false, ai: false }; scPaint(root); LZ.guard = { dirty: function () { return !!SC && !SC.saved && SC.step === 2 && (scRead(), SC.rows.some(function (r) { return r.par || r.memo || r.sp; })); }, ask: async function () { var y = await LZ.confirm('저장하지 않고 나갈까요?', '표에 적은 내용이 없어져요.', '나가기', 'r'); if (y) SC = null; return y; } }; }
  };
  /* 글로 표 만들기(화면 단추는 없앰 · 점검용으로만 남김) */
  LZ.scText = function (t) { SC.txt = String(t || ''); var e = $('#scTxt'); if (e) e.value = SC.txt; LZ.act.scMake(); };
  LZ.act.scMake = function () { scRead(); if (!SC.txt.replace(/\s/g, '')) { LZ.toast('읽은 글이 없어요 · 칸을 길게 눌러 [텍스트 스캔]을 골라 주세요', 4000); return; } var r = scanParse(SC.txt); SC.ai = false; SC.rows = r.rows; SC.hit = r.hit; SC.more = r.more; if (r.name && !SC.name) SC.name = r.name; SC.step = 2; scPaint(); LZ.sto(0); };
  LZ.act.scBlank = function () { scRead(); SC.txt = ''; SC.hit = 0; SC.ai = false; SC.step = 2; scPaint(); LZ.sto(0); };
  LZ.act.scBack = function () { scRead(); SC.step = 1; scPaint(); LZ.sto(0); };
  LZ.act.scMore = function () { scRead(); SC.show2 = true; var y = LZ.sy(); scPaint(); LZ.sto(y); };
  LZ.act.scPar = function (el, i) { var r = SC.rows[+i]; r.par = r.par === 0 ? 3 : r.par >= 5 ? 0 : r.par + 1; el.textContent = r.par || '–'; el.parentNode.className = 'p p' + r.par; el.setAttribute('aria-label', (+i % 9 + 1) + '홀 파 · 지금 ' + (r.par || '없음') + ' · 누르면 바뀜'); };
  LZ.act.scSave = async function () {
    scRead(); var nm = String(SC.name || '').replace(/\s+/g, ''), rows = SC.rows;
    if (nm.length < 2) { LZ.toast('코스 이름을 넣어 주세요 (예: 황산파크골프장CD)', 3500); var ne = $('#scName'); if (ne) ne.focus(); return; }
    if (!rows.some(function (r) { return r.par || r.memo || r.sp; })) { LZ.toast('표가 비어 있어요 · 아는 칸을 적어 주세요', 3500); return; }
    if ((await LZ.simAsk(nm)) === 'stop') return;
    var id = '', how = 'new', made = null, sibI = [], sibM = {};
    LZ.busy(true, '저장 중…');
    try {
      try { made = await LZ.api('regCourse', { name: nm, stars: 3, g: 'p', h: 'm' }, { retry: 0 }); id = made.id; }
      catch (e) {
        if (!(e.code === 'dup' && e.data && e.data.id)) throw e;
        LZ.busy(false);
        how = await LZ.dialog({ title: '이미 있는 코스예요', html: '<p>“' + esc(e.data.name || nm) + '”는 이미 등록돼 있어요. 읽은 내용을 어떻게 할까요?</p>', cancel: 'stop', buttons: [{ label: '빈 칸만 채우기', kind: 'y', value: 'fill' }, { label: '모두 바꾸기', kind: 'o', value: 'over' }, { label: '골라서 담기', kind: 'o', value: 'pick' }, { label: '그만두기', kind: 'g', value: 'stop' }] });
        if (how !== 'fill' && how !== 'over' && how !== 'pick') return;
        id = e.data.id; LZ.busy(true, '저장 중…');
      }
      var d = fixRecs(await LZ.api('course', { id: id }, { retry: 0 })), c = d.course, nPar = 0, nRec = 0, skip = 0, items = [];
      var PK = {};
      if (how === 'pick') {   /* v9.23 골라서 담기: 읽은 홀마다 체크(내 기록이 없는 홀은 미리 체크) */
        LZ.busy(false);
        var ph = ''; for (var k = 0; k < 18; k++) { var rk = rows[k], mk = d.mine[k], hk = c.holes[k] || [0, 0]; if (!(rk.par || rk.sp || rk.memo)) continue; var hasK = !!(mk.r || mk.o) || (rk.par && +hk[0] && +hk[0] !== rk.par && !rk.sp && !rk.memo);
          ph += '<label class="pk9"><input type="checkbox" id="pk' + k + '"' + (hasK ? '' : ' checked') + '><span><b>' + (k < 9 ? '' : '후반 ') + (k % 9 + 1) + '홀</b> ' + esc([rk.par ? '파 ' + rk.par : '', rk.sp ? '볼스피드 ' + rk.sp : '', rk.memo || ''].filter(Boolean).join(' · ')) + (mk.r || mk.o ? '<small>지금 내 기록: ' + esc([mk.r ? '볼스피드 ' + mk.p : '', String(mk.o || '').replace(/\n/g, ' · ')].filter(Boolean).join(' · ')) + '</small>' : '') + '</span></label>'; }
        var go9 = await LZ.dialog({ title: '담을 홀을 골라 주세요', html: '<p class="muted">체크한 홀만 읽은 값으로 바꿔요.</p><div class="pkl9">' + ph + '</div>', cancel: false, row: 1, buttons: [{ label: '고른 홀 담기', kind: 'y', value: true }, { label: '그만두기', kind: 'g', value: false }] });
        if (!go9) return; for (var k2 = 0; k2 < 18; k2++) if (LZ.dlgVals && LZ.dlgVals['pk' + k2]) PK[k2] = 1;
        if (!Object.keys(PK).length) { LZ.toast('고른 홀이 없어요', 3000); return; }
        LZ.busy(true, '저장 중…');
      }
      for (var i = 0; i < 18; i++) {
        var r = rows[i], h = c.holes[i] || [0, 0], mine = d.mine[i], hw = how;
        if (how === 'pick') { if (!PK[i]) { if (r.par || r.sp || r.memo) skip++; continue; } hw = 'over'; }
        if (r.par && +h[0] !== r.par) { if (!hdEditable(c, i) || (hw === 'fill' && +h[0])) skip++; else { var hr = await LZ.api('holeSet', { id: id, i: i, par: r.par, m: 0 }, { retry: 0 }); nPar++; if (hr && hr.sib && hr.sib.length) { sibI.push(i); hr.sib.forEach(function (x) { if (sibM[x.id]) sibM[x.id].n += x.n; else sibM[x.id] = x; }); } } }
        if (!r.sp && !r.memo) continue;
        var has = !!(mine.r || mine.o); if (hw === 'fill' && has) { skip++; continue; }
        var rec = mine.r ? Object.assign({}, mine) : { r: '', d: 'R', n: 0, p: 17, o: mine.o || '' };
        if (r.sp) { if (!rec.r) { rec.r = 'f'; rec.d = 'R'; rec.n = 0; } rec.p = +r.sp; }
        if (r.memo) rec.o = hw !== 'fill' || !rec.o ? r.memo : rec.o;
        delete rec.upd; delete rec.chg; items.push({ i: i, rec: rec }); nRec++;
      }
      var bm = d.mode || { g: 'p', h: 'm' };
      if (items.length) await LZ.api('save', { cid: id, items: items, g: bm.g, h: bm.h }, { retry: 0 });
      LZ.busy(false); SC.saved = true; LZ.guard = null; LZ.cacheSet('courses2', null); CUR.id = ''; CUR.key = '';
      var fr = made && made.from && made.from.length ? ' · 같은 9홀은 “' + made.from[0].name + '”에서 가져왔어요' : '';
      LZ.toast((how === 'new' ? '“' + (made.name || nm) + '” 등록 · ' : '') + '파 ' + nPar + '홀 · 기록 ' + nRec + '홀을 넣었어요' + (skip ? ' · 이미 있던 ' + skip + '칸은 그대로' : '') + fr, 6000);
      LZ.go('holes', { id: id, fresh: 1 }, { replace: true, skipGuard: true });
      if (sibI.length) setTimeout(function () { LZ.sibAsk({ sib: Object.keys(sibM).map(function (k) { return sibM[k]; }), idxs: sibI }, id); }, 900);
    } catch (e2) { LZ.busy(false); LZ.toast(LZ.errText(e2), 5000); }
  };
  LZ.act.plOffSheet = function () {
    LZ.sheet('<h2>오늘 전체 볼스피드</h2><p class="muted">오늘 스크린이 세거나 약하면 골라요. 보기만 바뀌고 적은 값은 그대로예요.</p><div class="seg off9" role="group" aria-label="전체 높게 낮게 보기">' + [-2, -1, 0, 1, 2].map(function (o) { return '<button type="button" class="' + (OFF9 === o ? 'on' : '') + '" data-act="plOff" data-v="' + o + '" aria-pressed="' + (OFF9 === o) + '">' + (o ? (o > 0 ? '+' : '') + o : '그대로') + '</button>'; }).join('') + '</div>');
  };
  LZ.act.plOff = function (el, v) { OFF9 = +v || 0; LZ.closeSheet(); rep(); if (OFF9) LZ.toast('모든 홀 볼스피드를 ' + (OFF9 > 0 ? '+' : '') + OFF9 + ' 해서 보여요 · 적은 값은 그대로', 3000); };
})();
