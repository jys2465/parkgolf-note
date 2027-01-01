/* 파크골프 공략수첩 v4 — 앱 뼈대: 설정·저장소·서버 연결·화면 이동·공통 화면 요소·볼스피드 계산 */
(function () {
  'use strict';
  var LZ = window.LZ = window.LZ || {};
  var C = window.LZ_CONFIG || {};
  LZ.API = C.API || '';
  LZ.APP_URL = C.APP_URL || (location.origin + location.pathname.replace(/[^\/]*$/, ''));
  LZ.VER = window.LZ_VER || '4.0.0';
  /* 9.10 앱 틀: 화면 전체는 움직이지 않고 내용(#app)만 위아래로 움직여요. 스크롤 위치는 여기서만 읽고 써요 */
  LZ.scr = function () { return document.getElementById('app'); };
  LZ.sy = function () { var a = LZ.scr(); return a ? a.scrollTop : 0; };
  LZ.sto = function (y) { var a = LZ.scr(); if (a) a.scrollTop = y || 0; if (window.scrollY) window.scrollTo(0, 0); };
  LZ.vh = function () { return (document.body && document.body.clientHeight) || window.innerHeight; };
  /* 아이폰 홈 화면 앱은 화면 높이를 실제보다 작게 알려 줄 때가 있어요(위 상태 막대만큼). 그때만 진짜 화면 높이로 틀을 맞춰요 */
  LZ.fitH = function () {
    var de = document.documentElement, ih = window.innerHeight || 0, h = 0, sa = false;
    try {
      if (navigator.standalone === true && /iPhone|iPod/.test(navigator.userAgent) && window.screen) {
        sa = true;
        var land = window.matchMedia && matchMedia('(orientation: landscape)').matches;
        var sh = land ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
        h = sh >= ih && sh - ih < 140 ? sh : ih;                                 // 홈 화면 앱은 화면 전체를 써요 → 늘 진짜 화면 높이
      }
    } catch (e) { h = 0; }
    /* 9.13.1 아이폰 홈 화면 앱: 틀을 '고정(fixed)'으로 두면 작게 알려 준 높이에서 잘려요(아래 50쯤이 빈 띠로 남음).
       그래서 이때만 틀을 문서 안에 그대로 놓고(html.iossa) 높이를 진짜 화면 높이로 줘요 */
    de.classList.toggle('iossa', sa);
    if (h) de.style.setProperty('--appH', h + 'px'); else de.style.removeProperty('--appH');
  };
  window.addEventListener('scroll', function () { if (document.documentElement.classList.contains('iossa') && window.scrollY && !document.body.classList.contains('kb')) window.scrollTo(0, 0); }, { passive: true });
  /** 화면 숫자(문제가 있을 때 사진으로 보내 주시면 원인을 바로 알 수 있어요) */
  LZ.scrInfo = function () {
    var vv = window.visualViewport, b = document.body.getBoundingClientRect(), t = document.getElementById('tabs'), tb = t && t.getClientRects().length ? t.getBoundingClientRect() : null, pr = document.createElement('div');
    pr.style.cssText = 'position:absolute;visibility:hidden;height:100vh;width:1px'; document.body.appendChild(pr); var vh = pr.offsetHeight; pr.style.height = '100dvh'; var dvh = pr.offsetHeight; pr.style.height = 'env(safe-area-inset-top)'; var st = pr.offsetHeight; pr.style.height = 'env(safe-area-inset-bottom)'; var sb = pr.offsetHeight; document.body.removeChild(pr);
    var rows = [['앱', 'v' + LZ.VER], ['홈 화면 앱', (navigator.standalone === true ? '예' : '아니오') + (document.documentElement.classList.contains('iossa') ? ' · iossa' : '')], ['screen', screen.width + ' × ' + screen.height], ['inner', window.innerWidth + ' × ' + window.innerHeight], ['client', document.documentElement.clientWidth + ' × ' + document.documentElement.clientHeight], ['100vh / 100dvh', vh + ' / ' + dvh], ['visual', vv ? Math.round(vv.width) + ' × ' + Math.round(vv.height) + ' @' + Math.round(vv.offsetTop) : '-'], ['안전 영역 위 / 아래', st + ' / ' + sb], ['--appH', getComputedStyle(document.documentElement).getPropertyValue('--appH').trim()], ['틀(body)', Math.round(b.top) + ' ~ ' + Math.round(b.bottom)], ['아래 탭', tb ? Math.round(tb.top) + ' ~ ' + Math.round(tb.bottom) : '-'], ['scrollY', String(window.scrollY)]];
    LZ.dialog({ title: '화면 정보', html: '<table class="scri9">' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td><b>' + String(r[1]).replace(/[<>&]/g, '') + '</b></td></tr>'; }).join('') + '</table><p class="muted" style="margin:8px 0 0">이 화면을 찍어 보내 주세요.</p>', buttons: [{ label: '닫기', kind: 'g', value: 'x' }] });
  };
  LZ.fitH(); ['resize', 'orientationchange', 'pageshow'].forEach(function (ev) { window.addEventListener(ev, function () { LZ.fitH(); setTimeout(LZ.fitH, 350); }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) LZ.fitH(); }); setTimeout(LZ.fitH, 600);
  var S = LZ.S = { user: null, token: '', me: null, br: '', store: '', pw: null, unit: 'p', g: 'p', h: 'm' };
  var $ = LZ.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = LZ.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = LZ.esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  LZ.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ───── 기기 저장소 ───── */
  /* v9.21.3 휴대폰 저장 칸(localStorage)이 꽉 차면 설정(거르기 · 정렬 등)이 저장되지 않아 단추가 안 먹는 것처럼 보였어요.
     → 꽉 차면 미리 받아 둔 화면 자료(lz.k.*)를 비우고 다시 저장 · 그래도 안 되면 이번에 켜 둔 동안은 기억해요 */
  var SMEM = {};
  function purgeCache(keep) { var n = 0; try { var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('lz.k.') === 0 && k !== keep) ks.push(k); } ks.forEach(function (k) { localStorage.removeItem(k); n++; }); } catch (e) { /* 무시 */ } return n; }
  LZ.purgeCache = purgeCache;
  var store = LZ.store = {
    get: function (k) { if (Object.prototype.hasOwnProperty.call(SMEM, k)) return SMEM[k]; try { var v = localStorage.getItem(k); if (v === null && k === 'lz.t') v = sessionStorage.getItem(k); return v; } catch (e) { return null; } },
    set: function (k, v) {
      try { localStorage.setItem(k, v); delete SMEM[k]; return true; }
      catch (e) {
        if (String(k).indexOf('lz.k.') === 0) return false;                      // 화면 자료는 cacheSet 이 알아서
        purgeCache(''); try { localStorage.setItem(k, v); delete SMEM[k]; return true; } catch (e2) { SMEM[k] = String(v); return false; }
      }
    },
    del: function (k) { delete SMEM[k]; try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* 무시 */ } },
    json: function (k) { try { return JSON.parse(store.get(k)); } catch (e) { return null; } },
    setJSON: function (k, v) { return store.set(k, JSON.stringify(v)); }
  };
  /* 휴대폰 고유 번호(가입·비밀번호 찾기 신청에 씀) */
  LZ.devId = function () {
    var d = store.get('lz.dev');
    if (!d || !/^[a-f0-9]{16,64}$/.test(d)) {
      var a = new Uint8Array(16); try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
      d = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); store.set('lz.dev', d);
    }
    return d;
  };
  LZ.devLabel = function () { var ua = navigator.userAgent; return (/iPhone|iPad/.test(ua) ? '아이폰' : /Android/.test(ua) ? '안드로이드' : 'PC') + (window.matchMedia && matchMedia('(display-mode: standalone)').matches ? '(앱)' : ''); };

  /* ───── 화면 설정: 어두운 화면·글씨 크게·진동 ───── */
  LZ.theme = {
    get: function () { return document.documentElement.dataset.theme === 'dark'; },
    set: function (dark) { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; store.set('lz.theme', dark ? 'dark' : 'light'); var t = $('meta[name="theme-color"]'); if (t) t.content = dark ? '#121917' : '#0B5D4B'; }
  };
  LZ.big0 = { get: function () { return document.body.classList.contains('big'); }, set: function (on) { document.body.classList.toggle('big', !!on); store.set('lz.big', on ? '1' : '0'); $$('[data-act="big"]').forEach(function (b) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); } };
  LZ.big = { get: function () { return LZ.big0.get(); }, set: function (on) { LZ.big0.set(on); $$('[data-act="big"] .gat9').forEach(function (e) { e.textContent = on ? '작게' : '크게'; }); } };
  /** 선 아이콘(index.html 의 SVG 묶음 #i-이름). 레벨 배지만 그림 글자를 써요 */
  LZ.ic = function (name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>'; };
  /* 단추 진동: 안드로이드는 vibrate(짧으면 못 느껴서 25ms). 아이폰은 vibrate가 없어서, iOS 18 이상에서 '스위치' 체크박스를 누를 때 나는 햅틱을 빌려 씀(단추를 누른 그 순간에만 동작) */
  LZ.buzz = function () {
    if (store.get('lz.buzz') === '0') return;
    try {
      if (typeof navigator.vibrate === 'function') { navigator.vibrate(25); return; }
      var l = document.createElement('label'), i = document.createElement('input');
      i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); l.style.display = 'none'; l.setAttribute('aria-hidden', 'true'); l.addEventListener('click', function (e) { e.stopPropagation(); });   // 바깥 누르면 닫히는 창이 닫히지 않게
      document.body.appendChild(l); l.click(); document.body.removeChild(l);
    } catch (e) { /* 무시 */ }
  };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  /* 날짜는 항상 연도까지: 2026-10-27 (시간이 붙으면 2026-10-27 14:05) */
  LZ.fmtDate = function (ts, withTime) { if (!ts) return ''; var d = new Date(Number(ts) || ts); if (isNaN(d)) return String(ts); var s = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); if (withTime) s += ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); return s; };
  LZ.fmtYmd = function (ymd) { if (!ymd) return ''; var p = String(ymd).split('-'); return p.length === 3 ? p[0] + '-' + p2(+p[1]) + '-' + p2(+p[2]) : ymd; };
  LZ.won = function (n) { return (Number(n) || 0).toLocaleString('ko-KR') + '원'; };
  LZ.LBL = function (i) { return (i + 1) + '홀'; };

  /* ───── 볼스피드 계산(서버와 같은 공식, v7 #9 탄도 5단계 % 방식) ─────
     총 비거리 = (기준 거리 + (볼스피드 − 모드 기준) × 1당 비거리) × (1 + 탄도 단계 × 간격%)
     탄도 코드: u 더높게 +2 · h 높게 +1 · m 보통 0 · l 낮게 −1 · x 더낮게 −2 (예전 4단계 h/m/l/x 는 뜻 그대로)
     손으로 적는 값은 0.5 단위, 환산한 값은 소수점 1자리(반올림 없이 막대 위 점으로 보여 줌, #31) */
  LZ.MODE = { b: '아마추어', p: '프로', m: '마스터' }; LZ.HL = { u: '더높게', h: '높게', m: '보통', l: '낮게', x: '더낮게' }; LZ.HLSEG = [['u', '더높게'], ['h', '높게'], ['m', '보통'], ['l', '낮게'], ['x', '더낮게']];
  LZ.HLV = { u: 2, h: 1, m: 0, l: -1, x: -2 };
  LZ.DEF_PW = { d0: 50, gap: 3, b: { base: 15, step: 5.5 }, p: { base: 17, step: 5 }, m: { base: 19, step: 4.5 } };
  LZ.pw = function () { var p = S.pw; return p && p.p && p.gap !== undefined ? p : LZ.DEF_PW; };
  LZ.half = function (x) { return Math.round(Number(x) * 2) / 2; };
  LZ.r1 = function (x) { return Math.round(Number(x) * 10) / 10; };
  LZ.clampP = function (x) { return Math.max(7.5, Math.min(40.5, x)); };   // v9 7.5 = Min(8 미만) · 40.5 = Max(40 넘음)
  LZ.hlMul = function (h, pw) { pw = pw || LZ.pw(); return 1 + (LZ.HLV[h] || 0) * pw.gap / 100; };
  LZ.stepOf = function (g, h) { var pw = LZ.pw(); return pw[g].step * LZ.hlMul(h, pw); };
  LZ.distRaw = function (p, g, h, pw) { pw = pw || LZ.pw(); return (pw.d0 + (p - pw[g].base) * pw[g].step) * LZ.hlMul(h, pw); };
  LZ.distOf = function (p, g, h) { return LZ.r1(LZ.distRaw(p, g, h)); };
  LZ.sugRaw = function (m, g, h, pw) { pw = pw || LZ.pw(); return pw[g].base + (m / LZ.hlMul(h, pw) - pw.d0) / pw[g].step; };
  /** 홀 거리 → 기준 볼스피드(소수점 1자리) */
  LZ.sugOf = function (m, g, h) { return LZ.clampP(LZ.r1(LZ.sugRaw(m, g, h))); };
  LZ.convRaw = function (p, g, h, g2, h2) { return LZ.sugRaw(LZ.distRaw(p, g, h), g2, h2); };
  /** 기록 환산: 같은 거리가 나오는 다른 모드·탄도의 볼스피드(소수점 1자리) */
  LZ.conv = function (p, g, h, g2, h2) { return g === g2 && h === h2 ? p : LZ.clampP(LZ.r1(LZ.convRaw(p, g, h, g2, h2))); };
  LZ.convTxt = function (p, g, h, g2, h2) { return LZ.bsTxt(LZ.conv(p, g, h, g2, h2)); };
  /** 받침 따라 "으로/로"(보통 → 보통으로 · 더낮게 → 더낮게로) */
  LZ.ro = function (w) { var c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 && c % 28 !== 8 ? '으로' : '로'; };
  /** 기록 기준 글: "프로 · 더낮게" */
  LZ.modeTxt = function (m) { return LZ.MODE[m.g] + ' · ' + LZ.HL[m.h]; };
  LZ.fmtP = function (n) { return n > 40 ? 'Max' : String(LZ.r1(n)).replace(/\.0$/, ''); };
  LZ.fmtM = function (m) { return String(LZ.r1(m)).replace(/\.0$/, ''); };
  /** 볼스피드 표시(#31): 정수면 "~17"(16━━●17, 17까지), 아니면 "16~"(16━●━17, 16 넘고 17 전, 점은 계산된 자리) */
  LZ.bsParts = function (v) {
    v = LZ.r1(v); if (v > 40) return { t: 'Max', lo: 40, hi: 'Max', pos: 100, int: true, v: v, max: 1 };
    if (v < 8) return { t: 'Min', lo: 'Min', hi: 8, pos: 0, int: true, v: v, min: 1 };   // v9 8 미만 Min · 40 넘음 Max (저장은 숫자 그대로)
    var lo = Math.floor(v + 1e-9), int = Math.abs(v - lo) < 1e-9;
    return int ? { t: '~' + v, lo: v - 1, hi: v, pos: 100, int: true, v: v } : { t: lo + '~', lo: lo, hi: lo + 1, pos: Math.round((v - lo) * 100), int: false, v: v };
  };
  LZ.bsTxt = function (v) { return LZ.bsParts(v).t; };
  /** cls: '' 보통 · 'sm' 작게 · 'lg' 플레이 화면 크게 · 'xl' 내 기록만 */
  LZ.bs = function (v, cls) { var b = LZ.bsParts(v); return '<span class="vs ' + (cls || '') + '" data-bs="' + b.v + '"><b>' + b.t + '</b><span class="vr"><span>' + b.lo + '</span><span class="vb"><i style="left:' + b.pos + '%"></i></span><span>' + b.hi + '</span></span></span>'; };
  /** 기준과 차이(#27): 1 이내 초록 ● · 1 넘게 많으면 ▲(빨강) · 적으면 ▼(파랑) + 차이 */
  LZ.dvOf = function (p, s) { var d = LZ.r1(p - s); return Math.abs(d) <= 1 + 1e-9 ? 0 : d; };
  LZ.dv = function (p, s) { var d = LZ.dvOf(p, s); return !d ? '<span class="dv ok" title="기준과 1 이내"></span>' : '<span class="dv ' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲' : '▼') + ' ' + LZ.fmtP(Math.abs(d)) + '</span>'; };
  /** 홀 번호(앱 전체 같은 모양): 크게·진하게·기울인 에메랄드 숫자 + 작은 "홀" */
  /* v8 동타 백카운트(서버 bcKey_ 와 같아요): 9홀 → 9홀부터 거꾸로 / 18홀 이상 → 마지막 9홀 합계 → 마지막 홀부터 거꾸로. 개인·조별 같게 */
  function bcKey(s) { var n = s.length, k = []; if (n > 9) { var t = 0; for (var i = n - 9; i < n; i++) t += +s[i] || 0; k.push(t); } for (var j = n - 1; j >= 0; j--) k.push(+s[j] || 0); return k; }
  LZ.bcKey = bcKey;
  /** a, b(타수 배열) → { c: 음수면 a 가 앞섬, at: 갈린 단계('back' 마지막 9홀 합계 · 'hole'), h: 갈린 홀(1부터), va, vb } */
  LZ.bcCmp = function (a, b) { var x = bcKey(a), y = bcKey(b), n = a.length, off = n > 9 ? 1 : 0; for (var i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return { c: x[i] - y[i], at: off && i === 0 ? 'back' : 'hole', h: n - (i - off), va: x[i], vb: y[i] }; return { c: 0 }; };
  /** 순위 매기기: list 를 v(작을수록 앞) → 백카운트로 줄 세우고, 동타 이웃이 있으면 x.tie 에 "동타 · 후반 9홀 31타로 앞섬" 같은 말 */
  LZ.bcRank = function (list, sOf, vOf) {
    var out = list.slice().sort(function (a, b) { return (vOf(a) - vOf(b)) || LZ.bcCmp(sOf(a), sOf(b)).c; });
    var nm = function (r, n) { return r.at === 'back' ? (n > 18 ? '마지막 9홀' : '후반 9홀') : r.h + '홀'; };
    out.forEach(function (x, i) {
      var p = out[i - 1], q = out[i + 1]; x.tie = '';
      if (p && vOf(p) === vOf(x)) { var r = LZ.bcCmp(sOf(p), sOf(x)); x.tie = r.c ? '동타 · ' + nm(r, sOf(x).length) + ' ' + r.vb + '타' : '동타'; }
      else if (q && vOf(q) === vOf(x)) { var r2 = LZ.bcCmp(sOf(x), sOf(q)); x.tie = r2.c ? '동타 · ' + nm(r2, sOf(x).length) + ' ' + r2.va + '타로 앞섬' : '동타'; }
    });
    return out;
  };
  LZ.hn = function (n, cls) { return '<b class="hn' + (cls ? ' ' + cls : '') + '">' + n + '<small>홀</small></b>'; };
  /** v9 코스 홀 이름: 후반은 1~9홀로 쓰고 괄호에 전체 번호 — 1홀 (10홀) */
  LZ.hn9 = function (n, cls) { n = +n; return n > 9 && n <= 18 ? '<b class="hn' + (cls ? ' ' + cls : '') + '">' + (n - 9) + '<small>홀</small><small class="hn2">(' + n + '홀)</small></b>' : LZ.hn(n, cls); };
  /** v9 파 표시: 파3 하늘 ● · 파4 초록 ■ · 파5 자홍 ▲ (색만으로 뜻을 전하지 않게 모양도 달라요) */
  LZ.parMk = function (p) { p = +p; var k = p === 3 ? 'p3' : p === 4 ? 'p4' : p >= 5 ? 'p5' : 'p0'; return '<span class="parm ' + k + '">파 ' + (p || '–') + '</span>'; };   // v9.1 도형 없이 색만(파3 하늘 · 파4 초록 · 파5 자홍)
  /* 좌우: 0 = "그대로"(희미하게) · 왼쪽은 빨강 · 오른쪽은 파랑 */
  LZ.lrPlain = function (r) { var n = r.n | 0; return !n ? '그대로' : (r.d === 'L' ? '좌 ' : '우 ') + n; };
  LZ.lrTxt = function (r) { var n = r.n | 0; return '<span class="lrv ' + (!n ? 'c' : r.d === 'L' ? 'l' : 'r') + '">' + LZ.lrPlain(r) + '</span>'; };
  LZ.refTxt = function (r) { return r.r === 'c' ? '홀컵' : r.r === 'u' ? (r.t || '직접') : '첫화면'; };
  /** 예전 표시(● ▲ ▼만) — 다른 화면 호환 */
  LZ.mark = function (p, s) { var d = LZ.dvOf(p, s); if (!d) return '<span class="mk ok">●</span>'; return '<span class="mk ' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲' : '▼') + '</span>'; };
  LZ.markOf = function (r, hm) { return LZ.mark(r.p, LZ.sugOf(hm, r.g || 'p', r.h || 'm')); };
  /** 레벨(v7.1.0 레벨 점수): 새싹·버디·이글·봉황·지존 — 기준 점수는 서버 설정(lv) */
  LZ.LVN = [['🌱', '새싹'], ['🐦', '버디'], ['🦅', '이글'], ['🪶', '봉황'], ['👑', '지존']];
  LZ.lvOf = function (pts, th) { th = th || [0, 100, 500, 1500, 5000]; var k = 0; for (var i = 0; i < th.length; i++) if ((pts || 0) >= th[i]) k = i; return k; };
  LZ.lvBadge = function () { return ''; };   // v9.18 레벨 배지는 쉬어요
  /** 이름 옆 레벨 배지 + 레벨 점수 — 목록용("이글 · 620점") */
  LZ.lvPts = function (pts, th) { return LZ.lvBadge(pts, th) + '<span class="lvp"> · ' + Number(pts || 0).toLocaleString('ko-KR') + '점</span>'; };   // v7.1.0 레벨 점수(점)
  /** 다음 레벨까지: "봉황까지 1,900점"(지존이면 빈칸) */
  LZ.lvNext = function (pts, th) { th = th || (S.me && S.me.lv) || [0, 100, 500, 1500, 5000]; var k = LZ.lvOf(pts, th); return k >= th.length - 1 ? '' : LZ.LVN[k + 1][1] + '까지 ' + Number(th[k + 1] - (pts || 0)).toLocaleString('ko-KR') + '점'; };
  LZ.pp = function (d) { return '<span class="pp ' + (d < 0 ? 'u' : d > 0 ? 'o' : 'e') + '">' + (d > 0 ? '+' + d : d === 0 ? 'E' : d) + '</span>'; };
  /* 등급 동그라미: 🔵 블루 · 🔴 레드 · 🟡 골드 · ⚫ 블랙 */
  LZ.dot = function (u) { var t = u && (u.tier || ({ gold: 'gold', blue: 'blue', red: 'red', black: 'black', admin: 'admin' })[u.kind]) || 'blue'; return '<i class="dot ' + t + '" title="' + ({ blue: '블루', red: '레드', gold: '골드', black: '블랙', admin: '관리자' })[t] + '"></i>'; };
  /* ───── 코치마크: 처음 몇 번만, 화면 요소를 동그랗게 비추고 한 줄 설명 ─────
     steps = [{ sel: CSS 선택자, text, pos: 'below'|'above' }] · 요소가 없으면 건너뜀 */
  LZ.coach = function (key, steps) {
    if (store.get('lz.coach.' + key) === '1' || document.querySelector('.coach')) return; var i = 0, ov = null, dead = false, tmr = 0;
    function end() { dead = true; store.set('lz.coach.' + key, '1'); if (ov) ov.remove(); ov = null; clearTimeout(tmr); document.removeEventListener('click', h, true); window.removeEventListener('resize', show); window.removeEventListener('popstate', end); }
    function show() {
      if (dead) return;
      while (i < steps.length && !document.querySelector(steps[i].sel)) i++;
      if (i >= steps.length) { end(); return; }
      var st = steps[i], el = document.querySelector(st.sel), vv = window.visualViewport, vh = Math.min(LZ.vh(), vv ? vv.height : 1e9), r = el.getBoundingClientRect(), pad = 8;
      if (r.bottom > vh - 8 || r.top < 60) { try { el.scrollIntoView({ block: 'center' }); } catch (e) { /* 무시 */ } r = el.getBoundingClientRect(); }
      if (!ov) { ov = document.createElement('div'); ov.className = 'coach'; document.body.appendChild(ov); }
      var up = r.top + r.height / 2 > vh / 2;                                    // 가리킬 곳이 아래쪽이면 설명은 위에, 위쪽이면 아래에 — 설명과 단추가 화면 밖으로 나가지 않아요
      ov.innerHTML = '<div class="coach-hole" style="left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px"></div>' +
        '<div class="coach-tip ' + (up ? 'ct-t' : 'ct-b') + '" role="dialog" aria-label="따라 하기"><button type="button" class="coach-x" data-coach="skip" aria-label="따라 하기 닫기">✕</button><div class="coach-n">' + (i + 1) + ' / ' + steps.length + '</div><p>' + st.text + '</p><div class="row"><button type="button" class="sm2 g" data-coach="skip">그만 보기</button><button type="button" class="sm2" data-coach="next">' + (i === steps.length - 1 ? '알겠어요' : '다음') + '</button></div></div>';
      clearTimeout(tmr); tmr = setTimeout(end, 90000);                           // 그대로 두면 저절로 닫혀요(화면이 막힌 채 남지 않게)
    }
    function h(e) { if (!ov) return; var b = e.target.closest('[data-coach]'), inside = e.target.closest('.coach'); if (!b && !inside) return; e.preventDefault(); e.stopPropagation(); if (b && b.dataset.coach === 'skip') { end(); return; } i++; if (i >= steps.length) end(); else show(); }
    document.addEventListener('click', h, true); window.addEventListener('resize', show); window.addEventListener('popstate', end);
    setTimeout(show, 350);
  };
  /* 프로필: 사진이 있으면 사진, 없으면 닉네임 첫 글자(닉네임마다 색이 정해짐) */
  var AVC = ['#0B5D4B', '#1D4ED8', '#B45309', '#7C3AED', '#BE185D', '#0F766E', '#4338CA', '#9A3412'];
  LZ.avatar = function (x, cls) { x = x || {}; var nick = x.nick || x.n || '?', h = 0; for (var i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) % 9973; return x.img ? '<img class="av ' + (cls || '') + '" data-img="' + esc(x.img) + '" alt="">' : '<div class="av ' + (cls || '') + '" style="background:' + AVC[h % AVC.length] + '">' + esc(nick.charAt(0)) + '</div>'; };
  /* ───── 간단 글 편집기(공지·소식·문의) v9.1.2: 굵게 · 크게 · 검정(기본) · 빨강 · 파랑 · 초록 · 서식 지우기.
     저장할 때는 화면에 실제로 보이는 모양(글자마다 색 · 굵기 · 크기)을 읽어서 서버가 허용하는 태그(b, span.big/c-r/c-b/c-g, br)로만 바꿔요.
     그래서 빨강으로 쓰다 검정으로 돌아와도, 브라우저마다 다르게 끼워 넣는 태그가 꼬이지 않아요 ───── */
  var RT_COL = { 'c-k': '', 'c-r': '#DC2626', 'c-b': '#2563EB', 'c-g': '#15803D' };
  LZ.richEditor = function (id, html, placeholder) {
    var cb = function (k, label, col) { return '<button type="button" class="rtc" data-rt="' + k + '" aria-label="' + label + '" title="' + label + '"><i style="background:' + col + '"></i></button>'; };
    return '<div class="rtb" role="toolbar" aria-label="글자 모양"><button type="button" data-rt="bold"><b>굵게</b></button><button type="button" data-rt="big"><span style="font-size:1.15em">크게</span></button>' +
      cb('c-k', '검정(기본색)', 'currentColor') + cb('c-r', '빨강', 'var(--red)') + cb('c-b', '파랑', 'var(--blue)') + cb('c-g', '초록', 'var(--green)') +
      '<button type="button" data-rt="clear" aria-label="서식 지우기(고른 글자를 보통 검정 글씨로)">지우기</button>' +
      '<span class="rtsp"></span><button type="button" class="rt2" data-rt="all">전체 선택</button><button type="button" class="rt2" data-rt="copy">복사</button><button type="button" class="rt2" data-rt="paste">붙여넣기</button><button type="button" class="rt2" data-rt="undo">되돌리기</button></div>' +
      '<div class="rte" id="' + id + '" contenteditable="true" data-ph="' + esc(placeholder || '') + '">' + (html || '') + '</div>';
  };
  /* 단추를 눌러도 글을 고른 자리(선택)가 풀리지 않게 */
  document.addEventListener('mousedown', function (e) { if (e.target.closest('[data-rt]')) e.preventDefault(); });
  /* v9.3.1 고른 자리를 기억해 두었다가 단추를 누를 때 되살려요(휴대폰은 단추를 누르는 순간 고른 자리가 풀리기도 해요) */
  var rtSel = null, rtHold = 0;
  ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('[data-rt]') || (rtHold && Date.now() - rtHold < 1500)) return; rtHold = Date.now(); rtKeep(); }, { capture: true, passive: true }); });
  function rtKeep() { var s = window.getSelection(); if (!s || !s.rangeCount) return; var n = s.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentNode), ed = el && el.closest && el.closest('.rte'); if (ed) rtSel = { ed: ed, r: s.getRangeAt(0).cloneRange() }; }
  document.addEventListener('selectionchange', function () { if (rtHold && Date.now() - rtHold < 1500) return; rtKeep(); });
  function rtBack(ed) { var s = window.getSelection(); if (!s) return; if (rtSel && rtSel.ed === ed && document.contains(rtSel.r.startContainer)) { try { s.removeAllRanges(); s.addRange(rtSel.r); } catch (x) { /* 무시 */ } } }
  function rtAll(ed) { var r = document.createRange(); r.selectNodeContents(ed); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  function rtInsert(ed, text) { ed.focus(); rtBack(ed); var ok = false; try { ok = document.execCommand('insertText', false, text); } catch (x) { ok = false; } if (!ok) { var s = window.getSelection(); if (s.rangeCount) { var r = s.getRangeAt(0); r.deleteContents(); r.insertNode(document.createTextNode(text)); r.collapse(false); } else ed.appendChild(document.createTextNode(text)); } }
  /* 붙여 넣을 때는 글자만(다른 앱의 글꼴 · 배경이 딸려 오지 않게) */
  document.addEventListener('paste', function (e) { var ed = e.target && e.target.closest && e.target.closest('.rte'); if (!ed) return; var cd = e.clipboardData || window.clipboardData, t = cd ? cd.getData('text/plain') || cd.getData('text') : ''; if (!t) return; e.preventDefault(); rtInsert(ed, t.replace(/\r\n?/g, '\n')); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rt]'); if (!b) return; e.preventDefault();
    var ed = b.parentNode.nextElementSibling; if (!ed || !ed.isContentEditable) return; ed.focus(); rtBack(ed); setTimeout(function () { rtHold = 0; rtKeep(); }, 0);
    var k = b.dataset.rt;
    if (k === 'all') { rtAll(ed); return; }
    if (k === 'undo') { try { document.execCommand('undo'); } catch (x) { /* 무시 */ } return; }
    if (k === 'copy') { var cs = window.getSelection(); if (!cs || !String(cs)) rtAll(ed); var txt = String(window.getSelection()); if (!txt) { LZ.toast('복사할 글이 없어요'); return; } var done = function () { LZ.toast('복사했어요', 1500); }; var ok2 = false; try { ok2 = document.execCommand('copy'); } catch (x) { ok2 = false; } if (ok2) done(); else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { LZ.toast('글을 길게 눌러 “복사”를 골라 주세요', 3500); }); else LZ.toast('글을 길게 눌러 “복사”를 골라 주세요', 3500); return; }
    if (k === 'paste') { var no = function () { LZ.toast('글 칸을 길게 눌러 “붙여넣기”를 골라 주세요', 3500); }; if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { if (t) rtInsert(ed, t.replace(/\r\n?/g, '\n')); else LZ.toast('복사해 둔 글이 없어요'); }, no); else no(); return; }
    try {
      document.execCommand('styleWithCSS', false, false);
      if (k === 'bold') document.execCommand('bold');
      else if (k === 'clear') { document.execCommand('removeFormat'); document.execCommand('foreColor', false, getComputedStyle(ed).color); }
      else if (k === 'big') { var sel = window.getSelection(), n = sel && sel.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentNode), big = el && parseFloat(getComputedStyle(el).fontSize) > parseFloat(getComputedStyle(ed).fontSize) * 1.1; document.execCommand('fontSize', false, big ? '3' : '5'); }
      else document.execCommand('foreColor', false, RT_COL[k] || getComputedStyle(ed).color);   // 검정 = 편집 칸 기본 글자색(어두운 화면에서는 밝은 글씨)
    } catch (x) { /* 지원 안 되는 브라우저 */ }
  });
  /** 보이는 색 → 빨강 · 파랑 · 초록 · 기본(검정) */
  function rtHue(c) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); if (!m) return '';
    var r = +m[1] / 255, g = +m[2] / 255, b = +m[3] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.18) return '';                                                  // 검정 · 회색 · 흰색 = 기본색
    var h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    return h < 25 || h >= 330 ? 'c-r' : h >= 75 && h < 175 ? 'c-g' : h >= 185 && h < 265 ? 'c-b' : '';
  }
  LZ.richRead = function (id) {
    var ed = $('#' + id); if (!ed) return '';
    var base = parseFloat(getComputedStyle(ed).fontSize) || 16, out = '', run = null;
    function flush() { if (!run || !run.t) { run = null; return; } var h = run.t; if (run.b) h = '<b>' + h + '</b>'; if (run.big) h = '<span class="big">' + h + '</span>'; if (run.c) h = '<span class="' + run.c + '">' + h + '</span>'; out += h; run = null; }
    function isBold(n) { for (var x = n; x && x !== ed; x = x.parentNode) { if (x.nodeType !== 1) continue; var t = x.tagName; if (t === 'B' || t === 'STRONG') return true; var w = x.style && x.style.fontWeight; if (w === 'bold' || +w >= 600) return true; if (w === 'normal' || (w && +w < 600)) return false; } return false; }
    function text(n) {
      var el = n.parentNode, cs = getComputedStyle(el), st = { c: rtHue(cs.color), big: parseFloat(cs.fontSize) > base * 1.1, b: isBold(el) };
      if (run && (run.c !== st.c || run.big !== st.big || run.b !== st.b)) flush();
      if (!run) run = { c: st.c, big: st.big, b: st.b, t: '' };
      run.t += esc(n.nodeValue);
    }
    function walk(n) {
      if (n.nodeType === 3) { if (n.nodeValue) text(n); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName;
      if (tag === 'BR') { flush(); out += '<br>'; return; }
      var block = tag === 'DIV' || tag === 'P' || tag === 'LI';
      if (block) { flush(); if (out && !/<br>$/.test(out)) out += '<br>'; }
      Array.prototype.forEach.call(n.childNodes, walk);
      if (block) { flush(); if (!/<br>$/.test(out)) out += '<br>'; }
    }
    Array.prototype.forEach.call(ed.childNodes, walk); flush();
    return out.replace(/(<br>)+$/, '').replace(/^(<br>)+/, '');
  };
  /** 이름 + 님(손님 이름이 이미 "…님"으로 끝나면 그대로: 박손님 → 박손님) */
  LZ.nim = function (n) { n = n === undefined || n === null ? '' : String(n); return /님$/.test(n) ? n : n + '님'; };
  LZ.nimE = function (n) { return LZ.esc(LZ.nim(n)); };
  /** v8.1 이름 규칙: 목록(순위·점수판·시상식·회원 목록)은 이름만 → LZ.nm, 문장("…님께", "주최 …님", 알림 글)은 님 → LZ.nim / LZ.nimE */
  LZ.nm = function (n) { return LZ.esc(n === undefined || n === null ? '' : String(n)); };
  /** 끝나기 전 알림 날(관리자 설정) → "30일·7일 전과 당일" */
  LZ.remindTxt = function (a) { a = (a || [30, 7, 0]).slice().sort(function (x, y) { return y - x; }); var d = a.filter(function (x) { return x > 0; }).map(function (x) { return x + '일'; }), z = a.indexOf(0) >= 0; return d.length ? d.join('·') + ' 전' + (z ? '과 당일' : '') : z ? '당일' : '정한 날'; };
  LZ.stars = function (n) { n = Math.max(1, Math.min(5, n | 0)) || 3; return '<span class="star">' + '★'.repeat(n) + '<s>' + '★'.repeat(5 - n) + '</s></span>'; };

  /* ───── 공통 화면 요소 ───── */
  var toastT = null;
  LZ.toast = function (msg, ms, actLabel, actFn) {
    var t = $('#toast'); if (!t) return; t.innerHTML = esc(msg) + (actLabel ? '<button type="button" id="toastAct">' + esc(actLabel) + '</button>' : ''); t.classList.add('on'); t.classList.toggle('act', !!actLabel);
    if (actLabel) { var b = $('#toastAct'); if (b) b.onclick = function () { t.classList.remove('on'); actFn && actFn(); }; }
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 2600);
  };
  LZ.sheet = function (html, o) {
    o = o || {}; if (!o.stack) LZ.closeSheet();
    var d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = '<div class="pane">' + html + (o.noClose ? '' : '<button type="button" class="btn g sys9" data-act="sheetClose">닫기</button>') + '</div>';
    d.addEventListener('click', function (e) { if (e.target === d && !o.noClose) { if (d.parentNode) d.parentNode.removeChild(d); } });
    $('#layer').appendChild(d); LZ.enhance(d); return d;
  };
  LZ.closeSheet = function () { $$('#layer .sheet').forEach(function (x) { x.parentNode.removeChild(x); }); };
  /* 콤보박스(select) → 큰 목록 창: 화면·시트가 그려질 때마다 자동으로 바꿔요 */
  LZ.enhance = function (root) {
    $$('select', root || document).forEach(function (sel) {
      if (sel.dataset.pick) return; sel.dataset.pick = '1'; sel.hidden = true;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pickbtn' + (sel.classList.contains('in') ? '' : ' sm');
      var paint = function () { var o = sel.options[sel.selectedIndex]; b.innerHTML = '<span>' + esc(o ? o.textContent : '') + '</span><i>▾</i>'; };
      paint(); sel.parentNode.insertBefore(b, sel.nextSibling);
      b.addEventListener('click', function () {
        var opts = Array.prototype.map.call(sel.options, function (o) { return o; });
        var d = document.createElement('div'); d.className = 'sheet pick';
        d.innerHTML = '<div class="pane"><h2>' + esc(sel.dataset.title || (sel.previousElementSibling && sel.previousElementSibling.classList.contains('lb') ? sel.previousElementSibling.textContent : '고르기')) + '</h2>' + opts.map(function (o, i) { return '<button type="button" class="opt ' + (i === sel.selectedIndex ? 'on' : '') + '" data-i="' + i + '"><b>' + esc(o.textContent) + '</b>' + (i === sel.selectedIndex ? '<span>✓ 지금</span>' : '') + '</button>'; }).join('') + '<button type="button" class="btn g" data-pickclose="1">닫기</button></div>';
        d.addEventListener('click', function (e) { var x = e.target.closest('[data-i]'); if (x) { sel.selectedIndex = +x.dataset.i; paint(); sel.dispatchEvent(new Event('change', { bubbles: true })); d.remove(); LZ.buzz(); return; } if (e.target === d || e.target.closest('[data-pickclose]')) d.remove(); });
        $('#layer').appendChild(d);
      });
      sel.addEventListener('change', paint);
    });
  };
  /** 대화창: buttons [{label, kind, value}] → Promise(value). cancel = 바깥 누르면 돌려줄 값(없으면 못 닫음) */
  LZ.dialog = function (o) {
    return new Promise(function (resolve) {
      var d = document.createElement('div'); d.className = 'dlg';
      d.innerHTML = '<div class="pane">' + (o.title ? '<h2>' + esc(o.title) + '</h2>' : '') + (o.html || (o.body ? '<p>' + esc(o.body) + '</p>' : '')) + (o.row ? '<div class="dbr9">' : '') +
        (o.buttons || [{ label: '확인', kind: 'y', value: true }]).map(function (b, i) { return '<button type="button" class="btn ' + (b.kind === 'y' ? '' : b.kind === 'r' ? 'red' : b.kind === 'o' ? 'o' : 'g') + (b.kind !== 'y' && b.kind !== 'r' && /^(취소|닫기|그만두기|다음에|아니요|계속 고치기|나중에)$/.test(b.label) ? ' sys9' : '') + '" data-dlg="' + i + '">' + esc(b.label) + '</button>'; }).join('') + (o.row ? '</div>' : '') + '</div>';
      var done = function (v) { var vals = {}; $$('input,select,textarea', d).forEach(function (x) { if (x.id) vals[x.id] = x.type === 'checkbox' ? x.checked : x.value; }); LZ.dlgVals = vals; d.hidden = true; resolve(v); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 0); };
      d.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dlg]'); if (b) { done((o.buttons || [{ value: true }])[+b.dataset.dlg].value); return; }
        if (e.target === d && o.cancel !== undefined) done(o.cancel);
      });
      $('#layer').appendChild(d); LZ.enhance(d);
      if (o.focus) { var f = $(o.focus, d); if (f) setTimeout(function () { f.focus(); }, 50); }
    });
  };
  LZ.confirm = function (title, body, yes, kind) { return LZ.dialog({ title: title, body: body, cancel: false, row: 1, buttons: [{ label: yes || '확인', kind: kind || 'y', value: true }, { label: '취소', kind: 'g', value: false }] }); };
  LZ.busy = function (on, msg) { var b = $('#busy'); if (b) b.parentNode.removeChild(b); if (!on) return; b = document.createElement('div'); b.id = 'busy'; b.className = 'busy'; b.innerHTML = '<div class="spin" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></div><div>' + esc(msg || '잠시만요…') + '</div>'; $('#layer').appendChild(b); };
  LZ.errText = function (e) { var w = e && e.data && (e.data.why || e.data.code || (!e.data.msg && e.data.message)), adm = S.asAdm || (S.user && S.user.kind === 'admin') || (S.me && S.me.own); return ((e && e.message) || '문제가 생겼어요. 잠시 뒤에 다시 해 주세요.') + (w && adm ? ' [' + String(w).slice(0, 120) + ']' : ''); };   /* v9.26.2 관리자에게는 까닭도 */
  /* 상단 막대(v7): 뒤로 · 화면 이름(길면 줄임표) · 가+ 큰 글씨 · ◐ 보기 · ? 도움 · 🔔 알림 · (홈·내 정보만) 로그아웃.
     단추는 34~36px 고정이라 알림 숫자가 잘리지 않고, 제목만 줄어요. 긴 제목(코스·클럽 이름)과 동작 단추는 막대 아래 줄(.subh)로 내려요 */
  /* v8 위 막대: ‹ · 정해진 제목 · 그 화면 단추 묶음(가+ · 🔔(홈만) · 화면 단추). ◐ · ? 는 없앰(설정 · ⓘ 로).
     사용자가 정한 이름(코스·클럽·라운드·질문 제목)은 위 막대에 쓰지 않고 본문 제목(.ttl, 두 줄까지)으로 */
  var BAR = { gifts: '받은 수첩', giftSend: '수첩 보내기', giftAsk: '코스 요청', clubBook: '코스 가진 회원', memFind: '회원 찾기', stdCheck: '표준 검사', gd: '길잡이', gdList: '길잡이', chatBox: '채팅방 서랍', albumNew: '사진 올리기', scan: '사진으로 등록', play: '플레이', edit: '플레이', courseEdit: '코스 정보', courses: '내 수첩', club: '클럽', events: '단체 라운드', evMake: '단체 만들기', goldList: '골드회원권', goldCand: '골드 후보', moimAll: '클럽 전체', fieldMng: '구장 관리', round: '점수판', rall: '전체 점수', rres: '라운드 결과', event: '상황판', evInvite: '초대', evEnter: '단체 입장', awards: '시상식', members: '회원', notices: '공지·소식', faqAdmin: '자주 묻는 질문', reg: '새 코스 등록', capDash: '캡틴 대시보드', tv: 'TV', qnaGet: '문의', adminPacks: '회원권', clubKeep: '남길 회원', home: '클럽', me: '내 정보', field: '필드' };
  LZ.BAR = BAR;
  LZ.topBtns = function (o) {
    o = o || {}; var big = LZ.big.get(), name = LZ.cur().name, n = S.me && S.me.noti ? S.me.noti : 0;
    var rf = '';   /* v9.19 새로 고침 단추는 뺐어요(화면을 당기면 새로 고쳐져요) */
    return '<div class="tbr">' + (o.sound || '') + rf + (o.noGa ? '' : '<button type="button" class="tb ga' + (big ? ' on' : '') + '" data-act="big" aria-pressed="' + (big ? 'true' : 'false') + '" aria-label="' + (big ? '글씨 작게' : '글씨 크게') + '"><span class="gat9">' + (big ? '작게' : '크게') + '</span></button>') +
      (S.user && (name === 'home' || name === 'courses') && !o.noBell ? '<button type="button" class="tb bell" data-go="noti" aria-label="알림' + (n ? ' ' + n + '개' : '') + '" title="알림"><span class="gat9">알림</span>' + (n ? '<i>' + (n > 99 ? '99+' : n) + '</i>' : '') + '</button>' : '') +
      String(o.btns || '').split(LZ.ic('more')).join('<span class="gat9">메뉴</span>') +
      (S.user && o.logout ? '<button type="button" class="tb" data-act="logout" aria-label="로그아웃" title="로그아웃"><span class="gat9">나가기</span></button>' : '') + '</div>';
  };
  LZ.titleOf = {}; LZ.ROOT9 = ['courses', 'home', 'chats', 'me'];
  /** v9.17 첫 화면: 회원은 내 수첩, 관리자는 예전처럼 홈 */
  LZ.start = function () { return S.user && S.user.kind === 'admin' ? 'home' : 'courses'; };
  /* v9.1.2 새로고침: ↻ 단추 · 화면을 아래로 당기기 · 앱으로 돌아올 때 · 알림이 올 때. 적는 중인 화면(플레이 · 등록 · 글쓰기 · 결제)은 손대지 않아요 */
  var NORF = { albumNew: 1, scan: 1, chat: 1, play: 1, reg: 1, regOld: 1, courseEdit: 1, noticeEdit: 1, qnaNew: 1, pay: 1, join: 1, login: 1, nickChange: 1, pinChange: 1, round: 1, fieldEdit: 1, fieldReg: 1, evMake: 1, make: 1, tv: 1, ceremony: 1, refund: 1 };
  var AUTORF = { meet: 1, rank: 1, album: 1, stamps: 1, home: 1, courses: 1, cImport: 1, members: 1, dash: 1, adminGroup: 1, pays: 1, refunds: 1, pwreqs: 1, club: 1, myclubs: 1, noti: 1, notices: 1, qnaList: 1, field: 1, me: 1, meTier: 1, mePoints: 1, moimAll: 1, holes: 1, capDash: 1 };
  var rfBusy = false, lastTouch = 0;
  function rfSafe() { var a = document.activeElement; return !document.querySelector('#layer .sheet, #layer .dlg') && !(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) && !(LZ.guard && LZ.guard.dirty && LZ.guard.dirty()); }
  /** 지금 화면을 서버에서 새로 받아 다시 그려요(스크롤 자리는 그대로) */
  LZ.reload = async function (o) {
    o = o || {}; var c = LZ.cur(); if (!S.user || rfBusy || NORF[c.name]) return false;
    if (o.soft && (!AUTORF[c.name] || !rfSafe() || Date.now() - lastTouch < 4000)) return false;
    rfBusy = true; var y = LZ.sy();
    try {
      Q.flush(); LZ.cacheDrop(); try { await LZ.refreshMe(); LZ.paintBell(); } catch (e) { /* 신호 없음: 화면만 */ }
      if (LZ.cur() !== c) return false;
      c.p = Object.assign({}, c.p || {}, { fresh: 1 }); await render(true); LZ.sto(y);
      return true;
    } finally { rfBusy = false; }
  };
  LZ.hdr = function (title, o) {
    o = o || {};
    var name = LZ.cur().name, bar = o.bar || BAR[name] || title, head = !o.nosub && String(title) !== String(bar);
    LZ.titleOf[name] = String(bar); try { LZ.cur().ttl = String(bar); } catch (e0) { /* 없으면 그만 */ }   // v9.23 뒤로 단추 이름: 그 화면이 실제로 보였던 제목
    var prev = LZ.stack && LZ.stack.length > 1 ? LZ.stack[LZ.stack.length - 2] : null, bl = o.back ? (o.backText || (prev && prev.name !== name && (prev.ttl || LZ.titleOf[prev.name])) || '') : ''; var bw = window.innerWidth || 375; if (bl.length > (bw >= 375 ? 7 : bw >= 350 ? 5 : 4) - (document.body.classList.contains('big') ? 1 : 0)) bl = '';   // 좁은 휴대폰(갤럭시 폴드 앞화면 등)은 짧은 이름만
    var root = !o.back && LZ.ROOT9.indexOf(name) >= 0;   // v9 아래 탭 첫 화면: 위 막대는 비우고 본문에 큰 제목
    return '<div class="top' + (root ? ' root9' : '') + '">' + (o.back ? '<button type="button" class="bk' + (bl ? ' bk9' : '') + '" data-act="back" aria-label="' + esc(o.backLabel || (bl ? bl + '(으)로 돌아가기' : '뒤로')) + '">' + LZ.ic('back') + (bl ? '<span class="bkt">' + esc(bl) + '</span>' : '') + '</button>' : '') + '<h2>' + (root ? '' : esc(bar)) + '</h2>' + LZ.topBtns(o) +
      '</div>' + (root ? '<h1 class="lt9">' + esc(bar) + '</h1>' : '') + (head || o.right ? '<div class="subh">' + (head ? '<h1 class="vt">' + esc(title) + '</h1>' : '') + (o.right ? '<div class="acts">' + o.right + '</div>' : '') + '</div>' : '');
  };
  /** v8 ⓘ / ▾ 낱말: 누르면 바로 아래 열리고, 다시 누르면 닫혀요 */
  var kwSeq = 0;
  LZ.kw = function (label, detail, o) {
    o = o || {}; var id = 'kwd' + (++kwSeq);
    return '<button type="button" class="kw" aria-expanded="false" aria-controls="' + id + '" data-kw>' + label + (o.chev ? LZ.ic('down', 'cv') : '<i class="ii" aria-hidden="true">i</i>') + '</button>' +
      '<div class="det" id="' + id + '" hidden>' + detail + '</div>';
  };
  document.addEventListener('click', function (e) { var k = e.target.closest('[data-kw]'); if (!k) return; e.preventDefault(); var d = document.getElementById(k.getAttribute('aria-controls')); if (!d) return; var on = k.getAttribute('aria-expanded') !== 'true'; k.setAttribute('aria-expanded', on ? 'true' : 'false'); d.hidden = !on; });
  LZ.skeleton = function (n) { var s = ''; for (var i = 0; i < (n || 4); i++) s += '<div class="sk" style="width:' + (60 + (i * 13) % 40) + '%"></div>'; return '<div class="wrap">' + s + '</div>'; };
  LZ.seg = function (opts, on, act, cls) { return '<div class="seg ' + (cls || '') + '">' + opts.map(function (x) { return '<button type="button" class="' + (on === x[0] ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; };
  LZ.sw = function (on, act, arg, dis) { return '<button type="button" class="sw ' + (on ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(arg || '') + '"' + (dis ? ' disabled' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '"></button>'; };
  /* 파 단추: 3·4·5만(#8). 예전에 6으로 저장된 홀은 그대로 보이게 6도 함께 */
  LZ.parOpts = function (cur) { var o = [['3', '3'], ['4', '4'], ['5', '5']]; if (String(cur) === '6') o.push(['6', '6']); return o; };
  LZ.inputMode = function (el, kind) { if (el) el.setAttribute('inputmode', kind); };

  /* ───── 서버 ───── */
  function ApiError(code, msg, data) { this.code = code; this.message = msg; this.data = data || {}; this.isApi = true; }
  ApiError.prototype = Object.create(Error.prototype); LZ.ApiError = ApiError;
  var waiting = null;
  function post(a, body, o) {
    o = o || {};
    if (!LZ.API) return Promise.reject(new ApiError('config', '앱 설정이 아직 끝나지 않았어요. 관리자에게 알려 주세요.'));
    var payload = {}; for (var k in (body || {})) payload[k] = body[k];
    payload.a = a; if (S.br && payload.br === undefined) payload.br = S.br;
    if (S.token && !o.noAuth) payload.t = S.token;
    if (S.asAdm && !o.noAdm && payload.as === undefined) payload.as = 'adm';   // v9.1.1 관리 모드: 관리자로 처리(회원에게는 "관리자")
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, o.timeout || 40000) : null;
    return fetch(LZ.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (timer) clearTimeout(timer); return r.text(); }, function () { if (timer) clearTimeout(timer); throw new ApiError('net', '인터넷에 연결되어 있는지 확인해 주세요.'); })
      .then(function (txt) {
        var d; try { d = JSON.parse(txt); } catch (e) { throw new ApiError('server', '서버와 연결이 잠시 원활하지 않아요. 잠시 뒤에 다시 해 주세요.'); }
        if (d && d.ok) { if (d.pw) S.pw = d.pw; if (d.br && d.store && /^(me|courses|course|useBranch)$/.test(a)) { S.br = d.br; S.store = d.store; store.set('lz.br', d.br); } return d; }
        throw new ApiError((d && d.err) || 'server', (d && d.msg) || '서버에 문제가 생겼어요. 잠시 뒤에 다시 해 주세요.', d);
      });
  }
  var inflight = 0; function bar(on) { inflight += on ? 1 : -1; var b = $('#pbar'); if (!b) { b = document.createElement('div'); b.id = 'pbar'; document.body.appendChild(b); } b.classList.toggle('on', inflight > 0); }
  /* v7.1.1 읽기만 하는 요청(다시 보내도 괜찮음). 나머지(쓰기)는 요청 번호(rq)를 붙여 보내고, 서버가 같은 번호는 10분 동안 한 번만 처리해요
     → 응답이 끊겨 다시 보내도 결제·환불·회원권 옮기기·클럽 만들기가 두 번 되지 않아요. 번호 없이 보내는 쓰기(o.rq === false)는 저절로 다시 보내지 않아요 */
  var READS = /^(stdCheck|memFind|courseWho|chatList|mStay|chatHome|stdHub|stdPull|memberBook|courseFind|clog|clogList|backup|cfg|firstSteps|firstAdmin|guideCards|guideAdmin|me|ping|bye|nickCheck|depGet|courses|course|nameCheck|prefs|trust|qnaList|noticeList|payInfo|payList|points|ptLook|ptOwe|packList|goldList|goldCand|members|dash|adminCfg|log|refundInfo|refundList|imgGet|joinCheck|refName|moimFind|moimCode|moimGet|moimAll|feedbackList|fieldList|roundGet|roundMine|eventGet|eventBoard|capDash|eventMine|kakaoCheck|kakaoPeek|pwKakao|pwReqStatus|pwReqList|meetGet|stamps|clubRank|tipList|albumList|vsGet|bioList|giftPeers|giftList|giftGet|giftClub|giftWho|dmRooms|scanPing|bookExport|chatList|chatFind|chatMedia)$/;
  LZ.isRead = function (a) { return READS.test(a); };
  /* v9.31 목록 끌어서 차례 바꾸기: 줄 안의 손잡이(.dh9)를 잡고 위아래로 — 놓으면 done(줄들의 data-oid 차례) */
  LZ.dragSort = function (box, rowSel, done) {
    if (!box || box._ds9) return; box._ds9 = 1; var row = null, moved = false, pid = null;
    var rows = function () { return [].filter.call(box.querySelectorAll(rowSel), function (r) { return r.parentNode === box || box.contains(r); }); };
    box.addEventListener('pointerdown', function (e) { var h = e.target.closest ? e.target.closest('.dh9') : null; if (!h || !box.contains(h)) return; row = h.closest(rowSel); if (!row) return; e.preventDefault(); e.stopPropagation(); moved = false; pid = e.pointerId; try { h.setPointerCapture(pid); } catch (e1) { /* 없어도 됨 */ } row.classList.add('drag9'); LZ.buzz && LZ.buzz(); });
    box.addEventListener('pointermove', function (e) {
      if (!row || e.pointerId !== pid) return; e.preventDefault(); var y = e.clientY, all = rows(), i;
      for (i = 0; i < all.length; i++) { var r = all[i]; if (r === row) continue; var b = r.getBoundingClientRect(), mid = b.top + b.height / 2, mine = row.getBoundingClientRect();
        if (mine.top > b.top && y < mid) { r.parentNode.insertBefore(row, r); moved = true; break; }
        if (mine.top < b.top && y > mid) { r.parentNode.insertBefore(row, r.nextSibling); moved = true; break; } }
    });
    var end = function (e) { if (!row || (e && e.pointerId !== pid)) return; row.classList.remove('drag9'); var m = moved; row = null; pid = null; if (m) done(rows().map(function (r) { return r.getAttribute('data-oid'); }).filter(Boolean)); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.dh9')) { e.preventDefault(); e.stopPropagation(); } }, true);
  };
  LZ.dh9 = function (name) { return '<span class="dh9" role="button" aria-label="' + esc(name || '') + ' 차례 바꾸기 · 잡고 위아래로">' + LZ.ic('sort') + '</span>'; };
  /* v9.31 줄을 왼쪽으로 밀어 지우기: 90px 넘게 밀고 놓으면 ask(줄) — 물어보고 지우는 것은 ask 가 함 */
  LZ.swipeDel = function (box, rowSel, ask) {
    if (!box || box._sw9) return; box._sw9 = 1; var row = null, x0 = 0, y0 = 0, dx = 0, on = false, kill = 0;
    box.addEventListener('touchstart', function (e) { var t = e.target.closest ? e.target.closest(rowSel) : null; if (!t || !box.contains(t) || e.touches.length !== 1 || (e.target.closest && e.target.closest('.dh9, input, textarea'))) { row = null; return; } row = t; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; on = false; }, { passive: true });
    box.addEventListener('touchmove', function (e) {
      if (!row) return; var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!on) { if (Math.abs(my) > 12 && Math.abs(my) > Math.abs(mx)) { row = null; return; } if (mx < -14 && Math.abs(mx) > Math.abs(my) * 1.5) { on = true; row.classList.add('sw9'); } else return; }
      dx = Math.min(0, Math.max(-140, mx)); row.style.transform = 'translateX(' + dx + 'px)'; row.classList.toggle('sw9go', dx < -90);
    }, { passive: true });
    var end = function () { if (!row) return; var r = row, go = on && dx < -90; row = null; r.style.transition = 'transform .18s'; r.style.transform = ''; setTimeout(function () { r.style.transition = ''; r.classList.remove('sw9', 'sw9go'); }, 200); if (on) kill = Date.now(); if (go) { LZ.buzz && LZ.buzz(); ask(r); } };
    box.addEventListener('touchend', end); box.addEventListener('touchcancel', function () { if (row) { row.style.transform = ''; row.classList.remove('sw9', 'sw9go'); row = null; } });
    box.addEventListener('click', function (e) { if (Date.now() - kill < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  };
  /* v9.23 화면 오류 · 사진 읽기 시간을 서버에 남겨요(이름 없이 · 한 번 켤 때 5건까지 · 같은 오류는 한 번만) */
  var ERRN = 0, ERRS = {};
  LZ.clog = function (k, o) { try { if (!S.user || !navigator.onLine) return; LZ.api('clog', Object.assign({ k: k, ver: window.LZ_VER || '', scr: ((LZ.cur && LZ.cur()) || {}).name || '' }, o), { retry: 0, quiet: 1 }).catch(function () { /* 기록은 덤 */ }); } catch (e) { /* 기록은 덤 */ } };
  LZ.errSend = function (msg) { msg = String(msg || '').slice(0, 200); if (!msg || ERRS[msg] || ERRN >= 5) return; ERRS[msg] = 1; ERRN++; LZ.clog('err', { msg: msg }); };
  window.addEventListener('error', function (e) { if (!e || !e.message) return; LZ.errSend(e.message + (e.filename ? ' @' + String(e.filename).split('/').pop().split('?')[0] + ':' + (e.lineno || 0) : '')); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; if (!r || r.code || r.name === 'AbortError') return; LZ.errSend('promise: ' + (r.message || String(r))); });
  LZ.rqId = function () { var s = Date.now().toString(36); try { var b = new Uint8Array(9); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) s += (b[i] % 36).toString(36); } catch (e) { s += Math.random().toString(36).slice(2, 12); } return s.slice(0, 32); };
  /* v9.3.1 화면을 넘길 때 기다리지 않게: 방금 받은 답은 20초 동안 그대로 쓰고, 10분 안의 답은 먼저 보여 준 뒤 뒤에서 새로 받아 달라졌으면 다시 그려요.
     무엇이든 저장(쓰기)하면 모두 비워요. 적는 화면(플레이 · 등록 · 글쓰기 …)과 점수판 · 결제는 늘 새로 받아요 */
  var MEM = {}, memLoaded = '', memT = 0, PERS = /^(moimGet|roundMine|noticeList|fieldList|capDash|points|meetGet|stamps|clubRank|albumList|eventMine)$/, SWRX = /^(moimGet|moimAll|noticeList|fieldList|roundMine|eventMine|capDash|points|payList|qnaList|members|dash|meetGet|stamps|clubRank|albumList|tipList|vsGet|packList|goldList|goldCand|guideCards|firstSteps|refundList|pwReqList|feedbackList|log|giftPeers|dmRooms)$/, MEM_FRESH = 20000, MEM_STALE = 86400000;
  function memKey(a, body) { var b = body || {}, ks = Object.keys(b).sort(), o2 = {}; ks.forEach(function (k) { o2[k] = b[k]; }); return a + '|' + JSON.stringify(o2) + '|' + (S.asAdm ? 1 : 0) + '|' + (S.br || '') + '|' + (S.user ? S.user.uid : ''); }
  function memFile() { return 'lz.mem.' + (S.user ? S.user.uid : ''); }
  function memLoad() { var f = memFile(); if (memLoaded === f) return; memLoaded = f; try { var o = store.json(f) || {}; for (var k in o) if (!MEM[k] && o[k] && o[k].s && Date.now() - o[k].t < MEM_STALE) MEM[k] = { t: Math.min(o[k].t, Date.now() - MEM_FRESH - 1), s: o[k].s }; } catch (e) { /* 무시 */ } }
  function memSave() { clearTimeout(memT); memT = setTimeout(function () { try { var o = {}, n = 0, ks = Object.keys(MEM).filter(function (k) { return PERS.test(k.split('|')[0]); }).sort(function (a, b) { return MEM[b].t - MEM[a].t; }); for (var i = 0; i < ks.length && i < 30; i++) { n += MEM[ks[i]].s.length; if (n > 350000) break; o[ks[i]] = { t: MEM[ks[i]].t, s: MEM[ks[i]].s }; } store.setJSON(memFile(), o); } catch (e) { try { store.del(memFile()); } catch (e2) { /* 무시 */ } } }, 1200); }
  function memWipe() { MEM = {}; clearTimeout(memT); try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('lz.mem.') === 0) localStorage.removeItem(k); }); } catch (e) { /* 무시 */ } }
  LZ.memDrop = memWipe;
  /** 알림이 왔을 때: 지우지 않고 "오래됨"으로만 — 화면은 바로 뜨고 뒤에서 새로 받아요 */
  LZ.memOld = function () { var t = Date.now() - MEM_FRESH - 1; for (var k in MEM) if (MEM[k].t > t) MEM[k].t = t; };
  function memRedrawOk() { var a = document.activeElement; return !document.querySelector('#layer .sheet, #layer .dlg, #layer .qwait, .coach') && !(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) && !(LZ.guard && LZ.guard.dirty && LZ.guard.dirty()); }
  function memRefresh(ck, a, body, hit) {
    if (hit.busy) return; hit.busy = 1; var scr = LZ.cur();
    post(a, body, {}).then(function (d) { var s = JSON.stringify(d), ch = s !== hit.s; if (MEM[ck] !== hit) return; MEM[ck] = { t: Date.now(), s: s }; memSave(); if (ch && LZ.cur() === scr && !NORF[scr.name] && memRedrawOk()) LZ.redraw(); }, function () { hit.busy = 0; });
  }
  /** 미리 받아 두기(홈에서 내 클럽 · 필드 탭) */
  LZ.warm = function (a, body) { if (!S.user || !SWRX.test(a) || MEM[memKey(a, body)] || (navigator.connection && navigator.connection.saveData)) return; LZ.api(a, body, { quiet: 1 }).catch(function () {}); };
  LZ.api = async function (a, body, o) {
    var ck = (!o || (o.quiet && Object.keys(o).length === 1)) && S.user && SWRX.test(a) ? memKey(a, body) : '';
    if (ck) { memLoad(); var hit = MEM[ck], age = hit ? Date.now() - hit.t : 1e12; if (age < MEM_FRESH) return JSON.parse(hit.s); if (age < MEM_STALE && !NORF[LZ.cur().name]) { memRefresh(ck, a, body, hit); return JSON.parse(hit.s); } }
    var d0 = await apiNet(a, body, o);
    if (ck) { try { if (Object.keys(MEM).length > 80) MEM = {}; MEM[ck] = { t: Date.now(), s: JSON.stringify(d0) }; memSave(); } catch (e) { /* 무시 */ } } else if (!READS.test(a)) { LZ.wseq = (LZ.wseq || 0) + 1; if (/^(chat[A-Z]\w*|save|cnoteSet|notiRead\w*|notiSeen\w*)$/.test(a)) LZ.memOld(); else memWipe(); }
    return d0;
  };
  async function apiNet(a, body, o) {
    o = o || {}; var tries = o.retry === undefined ? 1 : o.retry;
    if (!READS.test(a)) { if (o.rq === false) tries = 0; else { var b2 = {}; for (var k in (body || {})) b2[k] = body[k]; if (!b2.rq) b2.rq = LZ.rqId(); body = b2; } }
    var quiet = !!o.quiet; if (!quiet) bar(true);
    try { for (var i = 0; ; i++) {
      try { return await post(a, body, o); }
      catch (e) {
        if (e.code === 'queue') { await LZ.queueWait(e.data); continue; }
        if (e.code === 'auth' && !o.noAuth) { await LZ.sessionLost(e); throw e; }
        if (e.code === 'kidreq' && S.user) { S.user.needKid = 1; LZ.go('kakaoAsk', {}, { reset: true }); throw e; }   // v7.0 서버가 카카오 확인 먼저를 요구
        if (e.code === 'black' && S.user && S.user.kind !== 'black') { S.user.kind = 'black'; LZ.refreshMe().then(function () { LZ.go('blackNote', {}, { reset: true }); }).catch(function () {}); throw e; }
        if (e.code === 'sure' && S.user && S.user.kind === 'admin' && !o.noSure) { if (await LZ.sureDialog()) continue; throw e; }
        if ((e.code === 'net' || e.code === 'server' || e.code === 'busy') && i < tries) { await LZ.sleep(800 + i * 700); continue; }
        throw e;
      }
    } } finally { if (!quiet) bar(false); }
  }
  LZ.queueWait = function (d) {
    if (waiting) return waiting;
    var ov = document.createElement('div'); ov.className = 'qwait';
    function paint(x) { x = x || {}; ov.innerHTML = '<h2 style="margin:0 0 6px">지금 이용하는 분이 많아요</h2><p>내 앞에 기다리는 분</p><div class="n">' + (x.ahead || 0) + '명</div><p class="muted">자리가 나면 자동으로 들어가요. 이 화면을 켜 둔 채로 잠시만 기다려 주세요.</p><div class="spin"></div>'; }
    paint(d); $('#layer').appendChild(ov);
    waiting = new Promise(function (resolve) {
      (function again() {
        setTimeout(function () {
          post('ping', {}, { timeout: 20000 }).then(function () { ov.remove(); waiting = null; resolve(); }, function (e) { if (e.code === 'queue') paint(e.data); else if (e.code === 'auth') { ov.remove(); waiting = null; resolve(); return; } again(); });
        }, window.LZ_QPOLL || 15000);
      })();
    });
    return waiting;
  };
  /* 관리자 재확인: 비밀번호 6자리 */
  LZ.sureDialog = async function () {
    var pin = await LZ.dialog({ title: '비밀번호를 한 번 더', html: '<p class="muted">안전을 위해 결제 승인·회원 변경·임시 번호 발급 때는 관리자 비밀번호를 다시 넣어요(10분 동안 유효).</p><input type="password" inputmode="numeric" maxlength="6" class="in" id="surePin" placeholder="6자리" autocomplete="off">', cancel: null, focus: '#surePin',
      buttons: [{ label: '확인', kind: 'y', value: 'ok' }, { label: '취소', kind: 'g', value: null }] }).then(function (v) { var el = $('#surePin'); return v === 'ok' ? (el ? el.value : '') : null; });
    if (pin === null) return false;
    try { await post('sure', { pin: pin }); return true; } catch (e) { LZ.toast(LZ.errText(e), 4000); return false; }
  };
  LZ.sessionLost = async function (e) {
    var was = !!S.user;
    LZ.clearSession();
    if (was) { if (e && e.data && e.data.pinChanged) await LZ.dialog({ title: '비밀번호가 바뀌었어요', body: '다른 휴대폰에서 비밀번호를 새로 정해서 이 휴대폰은 로그아웃됐어요. 새 비밀번호로 다시 로그인해 주세요.' }); else if (e && e.data && e.data.kicked) { LZ.go('login', {}, { reset: true }); LZ.kickNote(); return; } else if (e && e.data && e.data.depOff) { LZ.go('login', {}, { reset: true }); LZ.dialog({ title: '관리자 대리가 해제되어 로그아웃됐어요', body: '주 관리자가 관리자 대리를 거둬서 이 기기의 관리자 로그인이 끊겼어요. 회원 계정으로는 그대로 쓰실 수 있어요.' }); return; } else LZ.toast(e && e.message ? e.message : '다시 로그인해 주세요.', 4000); }
    LZ.go('login', {}, { reset: true });
  };
  /* v7.1.0 §12 동시 접속: 다른 기기에서 같은 닉네임으로 로그인하면 이 기기는 로그아웃(회원 1대, 관리자 한 사람당 2대) */
  /* v7.1.0 §13 관리자 계정은 관리 전용: 내 수첩·클럽 가입·라운드 기록은 회원 계정으로(이미 있는 기록은 그대로) */
  /** v8 관리자 계정: 스크린·필드 탭은 안내 한 줄(기록하지 않음) · '그래도 보기'로 아래 화면 */
  LZ.admTab = function (p, root, title) {
    if (!S.user || S.user.kind !== 'admin' || (p && p.peek)) return false;
    root.innerHTML = LZ.hdr(title) + '<div class="wrap v8"><div class="admtab">' + LZ.ic('shield') + '<b>관리자 계정에서는 기록하지 않아요 · 회원 계정으로</b></div><button type="button" class="lnk" data-act="admPeek">그래도 보기</button></div>';
    return true;
  };
  LZ.admNote = function (what) { return S.user && S.user.kind === 'admin' ? '<div class="box admnote">' + LZ.ic('shield') + '<span><b>관리자 계정은 관리 전용이에요.</b> ' + (what || '내 수첩·클럽 가입·라운드 기록') + ' 같은 회원 활동은 회원님 본인 계정으로 해 주세요.</span></div>' : ''; };
  LZ.kickNote = function () { LZ.closeSheet && LZ.closeSheet(); return LZ.dialog({ title: '다른 기기에서 로그인해서 로그아웃됐어요', html: '<p class="kicknote">' + LZ.ic('lock') + '<span>같은 닉네임으로 다른 휴대폰(또는 컴퓨터)에서 로그인해서 이 기기는 로그아웃됐어요. 회원님은 한 번에 한 기기에서만 쓸 수 있어요.</span></p><p class="muted">이 기기에서 계속 쓰시려면 다시 로그인해 주세요. 본인이 로그인한 게 아니라면 비밀번호를 바꿔 주세요.</p>' }); };
  LZ.clearSession = function () { LZ.cacheDrop(); store.del('lz.k.me'); S.user = null; S.token = ''; S.me = null; store.del('lz.t'); LZ.rt && LZ.rt.stop(); LZ.nrt && LZ.nrt.stop(); document.body.classList.remove('kb'); };
  LZ.setSession = function (r) { S.token = r.token; S.user = r.user; store.set('lz.t', r.token); store.set('lz.cflt', 'all'); store.set('lz.csort', 'name'); store.set('lz.cdir', '1'); store.set('lz.cq', '');   /* v9.28 다시 로그인하면 내 수첩은 전체 · 이름순 */ if (r.pw) S.pw = r.pw; };
  function applyMe(r) { S.me = r; S.user = r.user; S.br = r.br; S.store = r.store; S.pw = r.pw; S.unit = r.user.unit || 'p'; if (r.appVer && LZ.pwa && LZ.pwa.verCheck) LZ.pwa.verCheck(r.appVer); if (S.asAdm) return; if (r.rt) NR.start(r.rt); LZ.rememberMe(r.user); }
  /* 이 휴대폰으로 들어왔던 분: 다음 로그인 화면에 프로필 사진·닉네임을 미리 보여 줘요(사진은 작게 줄여 이 휴대폰에만) */
  LZ.rememberMe = function (u) {
    if (!u || !u.nick) return; var old = store.json('lz.who') || {}, nk = u.kind === 'admin' ? '관리자' : u.nick;   // v7.1.0 §13 관리자 계정은 늘 '관리자'로 로그인(주 관리자·대리 모두, 6자리)
    var o = { nick: nk, img: u.img || '', av: old.nick === nk && old.img === (u.img || '') ? old.av || '' : '' };
    store.setJSON('lz.who', o); store.set('lz.nick', nk);
    if (o.img && !o.av && /^[\w-]{4,80}$/.test(o.img)) LZ.api('imgGet', { id: o.img }).then(function (r) { if (r && r.data && r.data.length < 60000) { o.av = r.data; store.setJSON('lz.who', o); } }).catch(function () {});
    else if (o.img && /^(data:image|assets\/)/.test(o.img)) { o.av = o.img; store.setJSON('lz.who', o); }
  };
  LZ.refreshMe = async function (quiet) { var r = await LZ.api('me', {}, quiet ? { quiet: 1 } : undefined); applyMe(r); if (!S.asAdm) { try { store.setJSON('lz.k.me', { t: Date.now(), d: r }); } catch (e) { /* 무시 */ } } return r; };
  /* ───── v9.1.1 관리자 겸 회원: 내 계정 그대로 관리 화면에 들어가요(다시 로그인 없음). 관리 화면에서 한 일은 회원님께 "관리자"로 보여요 ───── */
  function admBar(on) {
    var b = document.getElementById('admBar');
    if (on && !b) { b = document.createElement('div'); b.id = 'admBar'; b.setAttribute('role', 'status'); b.innerHTML = '<span>' + LZ.ic('shield') + '<b>관리 중</b> · 회원님께는 “관리자”로 보여요</span><button type="button" data-act="admExit">끝내기</button>'; document.body.appendChild(b); }
    if (!on && b) b.parentNode.removeChild(b);
    document.body.classList.toggle('admmode', !!on);
  }
  LZ.admEnter = async function (to) {
    if (!S.asAdm) {
      if (!(S.me && S.me.own)) { LZ.toast('관리자 권한이 없어요'); return; }
      S.asAdm = true; LZ.busy(true, '관리 화면 여는 중…');
      try { await LZ.refreshMe(); } catch (e) { S.asAdm = false; LZ.busy(false); LZ.toast(LZ.errText(e), 4500); try { await LZ.refreshMe(); } catch (e2) { /* 무시 */ } return; }
      LZ.busy(false); admBar(true);
    }
    await LZ.go('dash', {}, { reset: true });
    if (to && to !== 'dash') LZ.goTo(to);
  };
  LZ.admExit = async function () { S.asAdm = false; admBar(false); LZ.cacheDrop && LZ.cacheDrop(); try { await LZ.refreshMe(); } catch (e) { /* 무시 */ } LZ.go(LZ.start(), {}, { reset: true }); };

  /* ───── 마지막 응답 저장: 화면을 열 때 먼저 보여 주고 뒤에서 새로 받음 ───── */
  LZ.cacheGet = function (k) { try { var x = store.json('lz.k.' + (S.user ? S.user.uid : '') + '.' + k); return x && Date.now() - x.t < 7 * 86400000 ? x.d : null; } catch (e) { return null; } };
  LZ.cacheSet = function (k, d) {
    var key = 'lz.k.' + (S.user ? S.user.uid : '') + '.' + k, js; try { js = JSON.stringify({ t: Date.now(), d: d }); } catch (e) { return; }
    if (js.length > 600000) { store.del(key); return; }                           // 너무 큰 것은 담아 두지 않아요
    if (k.indexOf('course2:') === 0) { try { var cs = []; for (var i = 0; i < localStorage.length; i++) { var x = localStorage.key(i); if (x && x.indexOf('lz.k.') === 0 && x.indexOf('.course2:') > 0 && x !== key) cs.push(x); } if (cs.length > 24) cs.forEach(function (x) { localStorage.removeItem(x); }); } catch (e) { /* 무시 */ } }   // 코스 화면 자료는 스물몇 개까지만
    if (!store.set(key, js)) { purgeCache(key); store.set(key, js); }
  };
  LZ.cacheDrop = function () { memWipe(); try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('lz.k.') === 0) localStorage.removeItem(k); }); } catch (e) { /* 무시 */ } };
  /* ───── 오프라인 큐: 신호가 약할 때 저장을 모아 두었다가 보냄 ───── */
  var Q = LZ.queue = {
    list: function () { return store.json('lz.q') || []; },
    push: function (a, body) { var l = Q.list(); if (S.asAdm) body = Object.assign({ as: 'adm' }, body); l.push({ a: a, body: body, at: Date.now() }); store.setJSON('lz.q', l.slice(-300)); LZ.paintSync(); },
    size: function () { return Q.list().length; },
    flushing: false,
    flush: async function () {
      if (Q.flushing) return; var l = Q.list(); if (!l.length || !navigator.onLine) return;
      Q.flushing = true;
      try {
        while (l.length) {
          var it = l[0];
          try { await post(it.a, it.body, { timeout: 15000, noAdm: true }); }
          catch (e) { if (e.code === 'net' || e.code === 'server' || e.code === 'busy') break; }   // 안 되면 다음에, 규칙 오류면 버림
          l.shift(); store.setJSON('lz.q', l);
        }
      } finally { Q.flushing = false; LZ.paintSync(); if (!Q.size() && LZ.onFlushed) LZ.onFlushed(); }
    }
  };
  LZ.paintSync = function () { var b = $('#syncbar'); if (!b) return; var n = Q.size(); b.hidden = !n && navigator.onLine; b.textContent = n ? '신호 약함 · ' + n + '건을 휴대폰에 저장했어요. 연결되면 보내요' : '인터넷이 끊겼어요 · 저장은 돼요'; };
  window.addEventListener('online', function () { LZ.paintSync(); Q.flush(); });
  window.addEventListener('offline', LZ.paintSync);
  setInterval(function () { Q.flush(); }, 15000);

  /* ───── v7.0.1 필요할 때 불러오기: 관리자(admin.js)·단체 대회(event.js)·도움말(help.js)·QR(qrcode.js)은
     그 화면·단추를 처음 쓸 때 받아요(첫 화면이 가벼워짐). 서비스 워커가 미리 저장해 두어서 인터넷이 없어도 열려요.
     ★ admin.js·event.js 에 화면(LZ.screens.X)이나 단추(LZ.act.X)를 새로 만들면 아래 목록에도 이름을 넣으세요(v701.mjs 가 검사해요) */
  var MODS = { admin: 'js/admin.js', event: 'js/event.js', help: 'js/help.js', qr: 'vendor/qrcode.js' }, modP = {}, modDone = {};
  function lazyMap(o) { var m = {}; Object.keys(o).forEach(function (k) { o[k].split(' ').forEach(function (n) { m[n] = k; }); }); return m; }
  var LAZY_SCR = LZ.lazyScr = lazyMap({ admin: 'adminCfg adminGroup adminPacks adminSeats dash faqAdmin firstAdmin goldCand goldList log members moimAll pays promo ptGive ptOwe pwreqs refunds', event: 'awards ceremony evEnter evInvite evMake event events tv' });
  var LAZY_ACT = LZ.lazyAct = lazyMap({ admin: 'ownNew ownOff cfgJoin cfgPt cfgPw cfgQna cfgSave cfgSeat cfgSeatTxt depNew depOff faqDel faqEdit faqMove faqReset faqSave fsReset fsSave goldGive goldOk logoReset mGrant mGrantGo mMore mNew mNewGo mNewKind mOp mOpen mPurge mPurgeOk mbGo mgD mgKind mgN moimDrop paClear paGo paOwe paPick paQuick paReset paSign payNo payOk pkD pkDel pkExt pkGrant pkK pkMoveA pkMoveGo pkN pkRevoke promoCopy promoJoin promoReset promoShare promoSms pwNo pwOk refNo refOk testPurge', event: 'awMove awNodup awPart awPick awScopeLap awScopeTeams awShare awTeamSave awTeamSel awTnodup awToggle ceremonyEnd evDel evEnd evEnterCode evEnterGo evHelperSave evHelperSel evHelpers evInviteKakao evInviteSms evLock evMore evPickTeam evTab evTeamEdit evTm fullscreen luckAdd mkAdd mkAuto mkAutoOrder mkClubAdd mkClubPick mkClubSel mkCreate mkFromClub mkHoles mkLap mkLapNew mkLapPick mkLapSave mkMove mkNext mkOrd mkOut mkSel mkTeams teAdd teMove teOut teSave teSel twLuckAdd twMove' });
  /** 모듈 하나를 불러옴 → Promise. 두 번 불러도 한 번만 받아요. 실패하면 다음에 다시 시도 */
  LZ.need = function (name) {
    if (modP[name]) return modP[name];
    var src = MODS[name]; if (!src) return Promise.reject(new Error('모듈 이름이 틀렸어요: ' + name));
    if (name === 'qr' && window.qrcode) return (modP[name] = Promise.resolve(true));
    modP[name] = new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = src; sc.async = true;
      sc.onload = function () { modDone[name] = 1; ok(true); };
      sc.onerror = function () { delete modP[name]; sc.remove(); var e = new Error('화면을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'); e.code = 'net'; no(e); };
      document.head.appendChild(sc);
    });
    return modP[name];
  };
  LZ.loaded = function (name) { return !!modDone[name] || (name === 'qr' && !!window.qrcode); };

  /* ───── 화면 이동 ───── */
  LZ.screens = {}; LZ.stack = []; LZ.guard = null;
  var BLK_OK = { blackNote: 1, qnaList: 1, qnaNew: 1, qnaGet: 1, noti: 1, login: 1, pinFirst: 1, offline: 1 };
  var seq = 0, navBusy = false;
  LZ.cur = function () { return LZ.stack[LZ.stack.length - 1] || { name: '' }; };
  async function render(keep) {
    var cur = LZ.cur(), s = LZ.screens[cur.name], root = $('#app'), my = ++seq, alive = function () { return my === seq; };
    if (!s && LAZY_SCR[cur.name]) {                                                     // v7.0.1 처음 여는 관리자·단체 화면: 모듈 먼저
      try { await LZ.need(LAZY_SCR[cur.name]); }
      catch (e) { if (!alive()) return; var bt = $('#boot'); if (bt) bt.remove(); root.hidden = false; if (e && (!e.code || e.code === 'server')) LZ.errSend('screen: ' + ((e.data && e.data.why) || e.code || e.message || '')); root.innerHTML = LZ.hdr('문제가 생겼어요', { back: true }) + '<div class="wrap"><div class="card"><p class="err">' + esc(LZ.errText(e)) + '<small class="errw9">' + esc('까닭: ' + ((e && e.data && e.data.why) || (e && e.code) || (e && e.message) || '') + ' · ' + ((LZ.cur() || {}).name || '') + ' · ' + LZ.VER) + '</small></p><button type="button" class="btn" data-act="retry">다시 시도</button></div></div>'; LZ.booted = true; return; }
      if (!alive()) return; s = LZ.screens[cur.name];
    }
    if (!s) { cur.name = S.user ? LZ.start() : 'login'; s = LZ.screens[cur.name]; }
    if (S.user && S.user.kind === 'black' && !BLK_OK[cur.name]) { cur.name = 'blackNote'; cur.p = {}; s = LZ.screens.blackNote; }   // v7.3 블랙은 안내·문의·알림만
    else if (S.user && S.user.needKid && S.user.kind !== 'admin' && !BLK_OK[cur.name] && cur.name !== 'kakaoAsk') { cur.name = 'kakaoAsk'; cur.p = {}; s = LZ.screens.kakaoAsk; }   // v7.0 카카오 확인 전: 확인·문의·알림만
    var boot = $('#boot'); if (boot) boot.remove();
    root.hidden = false; if (!keep) LZ.sto(0);
    root.classList.toggle('nobar', !!s.nobar); LZ.tabs(s.tab); document.body.dataset.scr = cur.name; if (cur.name !== 'play') document.body.classList.remove('easy9', 'easyx'); 
    if (s.wake) LZ.wake.on(); else LZ.wake.off();
    if (!s.rt && LZ.rt) LZ.rt.stop();
    try { await s.show(cur.p || {}, root, alive); if (alive()) { LZ.enhance(root); if (LZ.fillImgs) LZ.fillImgs(root); } }
    catch (e) {
      if (!alive()) return;
      if (e && e.code === 'auth') return;
      if (e && (!e.code || e.code === 'server')) LZ.errSend('screen: ' + ((e.data && e.data.why) || e.code || e.message || '')); root.innerHTML = LZ.hdr('문제가 생겼어요', { back: true }) + '<div class="wrap"><div class="card"><p class="err">' + esc(LZ.errText(e)) + '<small class="errw9">' + esc('까닭: ' + ((e && e.data && e.data.why) || (e && e.code) || (e && e.message) || '') + ' · ' + ((LZ.cur() || {}).name || '') + ' · ' + LZ.VER) + '</small></p><button type="button" class="btn" data-act="retry">다시 시도</button></div></div>';
    }
    LZ.booted = true;
  }
  LZ.render = render;
  LZ.redraw = function () { var y = LZ.sy(); render(true).then(function () { LZ.sto(y); }); };
  LZ.go = async function (name, p, o) {
    o = o || {};
    if (navBusy) return false; navBusy = true;
    try {
      if (!o.skipGuard && LZ.guard && LZ.guard.dirty && LZ.guard.dirty()) { var ok = await LZ.guard.ask(); if (!ok) return false; }
      LZ.guard = null; LZ.closeSheet();
      if (o.reset) { LZ.stack = [{ name: name, p: p || {} }]; history.replaceState({ i: 0 }, '', location.pathname + location.search); }
      else if (o.replace) { LZ.stack[LZ.stack.length - 1] = { name: name, p: p || {} }; history.replaceState({ i: LZ.stack.length - 1 }, '', location.pathname + location.search); }
      else { LZ.cur().y = LZ.sy(); LZ.stack.push({ name: name, p: p || {} }); history.pushState({ i: LZ.stack.length - 1 }, '', location.pathname + location.search); }
    } finally { navBusy = false; }
    await render(); return true;
  };
  LZ.back = function () { if (LZ.stack.length > 1) history.back(); else LZ.go(LZ.start(), {}, { reset: true }); };
  window.addEventListener('popstate', async function () {
    if (LZ.stack.length <= 1) return;
    if (LZ.guard && LZ.guard.dirty && LZ.guard.dirty()) { var ok = await LZ.guard.ask(); if (!ok) { history.pushState({ i: LZ.stack.length - 1 }, '', location.pathname + location.search); return; } }
    LZ.guard = null; LZ.closeSheet(); LZ.stack.pop(); var y = LZ.cur().y || 0; await render(); if (y) requestAnimationFrame(function () { LZ.sto(y); });
  });
  /* 아래 탭 */
  var TABS = [['courses', '수첩', 'book'], ['home', '클럽', 'club'], ['chats', '채팅', 'chat'], ['me', '나', 'user']];   // v9.27 네 탭: 수첩 · 클럽 · 채팅 · 나
  LZ.chatN = function () { var c = (S.me && S.me.chat) || {}, n = 0; Object.keys(c).forEach(function (k) { n += +c[k] || 0; }); return n; };   // v9.17 세 탭(필드 · 모임 투표 · 클럽 소식은 쉬어요)
  LZ.tabs = function (on) {
    var t = $('#tabs'); if (!t) return;
    if (!S.user || !on || S.user.kind === 'black') { t.hidden = true; return; }
    t.hidden = false; t.innerHTML = TABS.map(function (x) { var cn = x[0] === 'chats' ? LZ.chatN() : 0; return '<button type="button" class="' + (on === x[0] ? 'on' : '') + '" data-tab="' + x[0] + '"' + (cn ? ' aria-label="채팅 새 글 ' + cn + '개"' : '') + '>' + LZ.ic(x[2]) + x[1] + (cn ? '<i class="tn9">' + (cn > 99 ? '99+' : cn) + '</i>' : '') + '</button>'; }).join('');
  };
  /* 깊은 링크: #club:id · #course:id · #round:id · #event:code · #inv=코드 · #pwreq 등 */
  LZ.goTo = function (to) {
    to = String(to || ''); var m = /^([a-z]+)(?::(.*))?$/.exec(to); if (!m) return;
    if (m[1] === 'adm') { if (S.asAdm) return LZ.goTo(m[2] || 'dash'); return LZ.admEnter(m[2] || ''); }   // v9.1.1 관리자 알림 → 관리 화면
    var map = { myclubs: ['myclubs'], stdHub: ['stdHub'], chats: ['chats'], gifts: ['gifts'], gift: ['giftOpen', { id: m[2] }], dm: ['chats'], home: ['home'], howto: ['howto'], chat: ['chat', { mid: m[2] }], meet: ['meet', { mid: m[2] }], vs: ['versus', { code: m[2] }], rank: ['rank', { mid: m[2] }], album: ['album', { mid: m[2] }], me: ['me'], pay: [LZ.S.user && LZ.S.user.kind === 'admin' ? 'pays' : 'meTier'], join: ['join'], courses: ['courses'], club: ['club', { id: m[2] }], reqs: ['club', { id: m[2], reqs: 1 }], keep: ['clubKeep', { id: m[2] }], course: ['holes', { id: m[2] }], round: ['round', { id: m[2] }], event: ['event', { code: m[2] }], find: ['find'], qna: ['qnaList'], notices: ['notices'], dash: ['dash'], members: ['members'], pwreq: ['pwreqs'], refund: ['refunds'], fb: ['feedbacks'], meTier: ['meTier'], goldList: ['goldList'], points: ['mePoints'], mePoints: ['mePoints'] };
    var x = map[m[1]]; if (x) LZ.go(x[0], x[1] || {});
  };
  /* 단추 공통 처리: data-go / data-tab / data-act */
  LZ.act = {}; LZ.act.scrInfo = function () { LZ.scrInfo(); };
  LZ.act.admEnter = function () { LZ.admEnter(); };   // v9.1.1 관리자 겸 회원
  LZ.act.admExit = function () { LZ.admExit(); };
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); LZ.go(g.dataset.go, g.dataset.p ? JSON.parse(g.dataset.p) : {}); return; }
    var t = e.target.closest('[data-tab]'); if (t) { e.preventDefault(); if (LZ.cur().name !== t.dataset.tab) LZ.go(t.dataset.tab, {}, { reset: true }); return; }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var name = a.dataset.act, fn = LZ.act[name], mod = !fn && LAZY_ACT[name]; if (!fn && !mod) return;
    e.preventDefault(); if (a.tagName === 'BUTTON' && !/sheetClose|back|retry/.test(name)) LZ.buzz();
    var run = fn ? Promise.resolve(fn(a, a.dataset.v, e)) : LZ.need(mod).then(function () { var f = LZ.act[name]; return f ? f(a, a.dataset.v, e) : null; });   // v7.0.1 관리자·단체 단추: 모듈 먼저
    run.catch(function (err) { LZ.toast(LZ.errText(err), 4500); });
  });
  LZ.act.back = function () { LZ.back(); };
  LZ.act.admPeek = function () { LZ.go(LZ.cur().name, { peek: 1 }, { replace: true }); };
  /* 꾹 누르면 연속으로(좌우·볼스피드·점수 단추) */
  var HOLD = /^(edLr|edP|plLr|plP|sc|regLr:|regP:)/, holdT = null, holdI = null, held = false;
  function holdStop() { clearTimeout(holdT); clearInterval(holdI); holdT = holdI = null; }
  document.addEventListener('pointerdown', function (e) {
    var a = e.target.closest('[data-act]'); if (!a || !HOLD.test(a.dataset.act) || a.disabled) return;
    held = false; holdStop();
    holdT = setTimeout(function () { holdI = setInterval(function () { held = true; var fn = LZ.act[a.dataset.act]; if (fn) { LZ.buzz(); Promise.resolve(fn(a, a.dataset.v, e)).catch(function () {}); } else { held = false; a.click(); held = true; } }, 160); }, 600);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { document.addEventListener(ev, function () { holdStop(); if (held) setTimeout(function () { held = false; }, 400); }, true); });   // 길게 누른 뒤 click 이 안 오는 휴대폰에서 다음 탭이 먹히는 것 방지
  document.addEventListener('click', function (e) { if (held) { held = false; var a = e.target.closest('[data-act]'); if (a && HOLD.test(a.dataset.act)) { e.stopImmediatePropagation(); e.preventDefault(); } } }, true);
  LZ.act.help = async function () { try { await LZ.need('help'); } catch (e) { /* 도움말 없이 */ } var h = LZ.HELP && LZ.HELP[LZ.cur().name]; if (!h) { if (S.user) LZ.go('helpHub'); else LZ.go('guide'); return; } LZ.sheet('<h2>' + esc(h.t) + '</h2>' + (h.img ? '<img src="assets/guide/' + h.img + '.webp" alt="" style="width:100%;border-radius:14px;border:1px solid var(--line);margin:4px 0 10px">' : '') + (typeof h.html === 'function' ? h.html() : h.html)); };
  LZ.act.sheetClose = function (el) { var s9 = el && el.closest ? el.closest('.sheet') : null; if (s9 && s9.parentNode) s9.parentNode.removeChild(s9); else LZ.closeSheet(); };   // 9.11 겹친 창은 누른 창만 닫아요
  LZ.act.retry = function () { render(); };
  LZ.act.reload = async function (el) {
    if (LZ.guard && LZ.guard.dirty && LZ.guard.dirty() && !(await LZ.guard.ask())) return;
    if (el) el.classList.add('spin');
    var ok = await LZ.reload(); LZ.toast(ok ? '새로 불러왔어요' : '지금은 새로 불러올 수 없어요', 1500);
  };
  /* 화면 맨 위에서 아래로 당기면 새로고침 */
  (function () {
    var y0 = -1, dy = 0, ind = null;
    function bar() { if (!ind) { ind = document.createElement('div'); ind.id = 'ptr9'; ind.innerHTML = LZ.ic('rf'); document.body.appendChild(ind); } return ind; }
    document.addEventListener('touchstart', function (e) {
      lastTouch = Date.now(); y0 = -1;
      if (LZ.sy() > 0 || !S.user || NORF[LZ.cur().name] || e.touches.length !== 1 || e.target.closest('#layer, .sheet, .dlg, input, textarea, [contenteditable], .flt9, .seg, .bnr, .cmb')) return;
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (y0 < 0) return; if (LZ.sy() > 0) { y0 = -1; if (ind) ind.className = ''; return; }
      dy = e.touches[0].clientY - y0; if (dy < 10) return;
      var b = bar(), k = Math.min(dy, 110); b.className = 'on' + (dy > 75 ? ' go' : ''); b.style.transform = 'translate(-50%,' + (k * 0.6) + 'px) rotate(' + (k * 3) + 'deg)';
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (y0 < 0) return; var go = dy > 75; y0 = -1; var b = ind; if (!b) return;
      if (!go) { b.className = ''; b.style.transform = ''; return; }
      b.className = 'on go spin'; b.style.transform = '';
      LZ.reload().then(function (ok) { b.className = ''; if (ok) LZ.toast('새로 불러왔어요', 1300); });
    }, { passive: true });
  })();
  LZ.flip = function (el) { if (el && el.classList.contains('sw')) { el.classList.toggle('on'); el.setAttribute('aria-pressed', el.classList.contains('on')); return true; } return false; };
  LZ.act.theme = function (el) { LZ.theme.set(!LZ.theme.get()); if (!LZ.flip(el)) LZ.redraw(); };
  LZ.act.big = function () { LZ.big.set(!LZ.big.get()); LZ.toast(LZ.big.get() ? '글씨를 크게 했어요' : '보통 글씨로 했어요'); };
  LZ.act.buzz = function (el) { store.set('lz.buzz', store.get('lz.buzz') === '0' ? '1' : '0'); if (!LZ.flip(el)) LZ.redraw(); };
  LZ.act.logout = async function () { if (!(await LZ.confirm('로그아웃할까요?', '다시 들어올 때 닉네임과 비밀번호를 넣어요.', '로그아웃'))) return; try { await post('logout', {}); } catch (e) { /* 무시 */ } LZ.clearSession(); LZ.go('login', {}, { reset: true }); };
  LZ.act.copy = async function (el, v) { try { await navigator.clipboard.writeText(v); LZ.toast('복사했어요'); } catch (e) { LZ.toast('복사하지 못했어요. 길게 눌러 복사해 주세요.'); } };
  /** v7.1.0 §16 공유 글: 링크는 글 맨 끝 줄에 붙여 글 하나로(카카오톡이 링크 카드를 글 아래에 붙이게) */
  LZ.shareJoin = function (text, url) { var t = String(text || '').replace(/\s+$/, ''); if (!url) return t; if (t.slice(-String(url).length) === url) return t; return (t ? t + '\n' : '') + url; };
  LZ.act.share = async function (el, v) { var o = JSON.parse(v), p = { title: o.title, text: LZ.shareJoin(o.text, o.url) }; try { if (navigator.share) { await navigator.share(p); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(p.text); LZ.toast('내용을 복사했어요. 카카오톡에 붙여 넣어 주세요.'); } catch (e2) { LZ.toast('공유하지 못했어요.'); } };
  /** 초대 시트 하나: 글+링크를 카카오톡 / 문자 / QR 로. (그림은 안 붙임 — 링크 미리보기 카드가 그림을 보여 줌) */
  LZ.inviteSheet = function (title, text, url, extra) {
    var full = LZ.shareJoin(text, url);
    LZ.sheet('<h2>' + esc(title) + '</h2><div class="box" style="white-space:pre-wrap;font-size:var(--t1);margin-top:0">' + esc(full) + '</div>' +
      '<button type="button" class="btn kakao" data-act="share" data-v=\'' + esc(JSON.stringify({ title: title, text: full })) + '\'>카카오톡으로 보내기</button>' +
      '<div class="row" style="margin-top:8px"><a class="btn o" style="margin:0" href="sms:?&body=' + encodeURIComponent(full) + '">문자로</a><button type="button" class="btn o" style="margin:0" data-act="inviteQrShow" data-v="' + esc(url) + '">QR 보기</button></div>' +
      (extra || ''));
  };
  LZ.act.inviteQrShow = function (el, url) { LZ.sheet('<h2>QR</h2><p class="muted center">휴대폰 카메라로 찍으면 바로 열려요.</p><div class="qr" id="qrbox"></div><p class="center muted small">' + esc(url) + '</p>'); LZ.qr($('#qrbox'), url); };
  LZ.kakaoShare = function (text, url) { return LZ.act.share(null, JSON.stringify({ title: '파크골프 공략수첩', text: text, url: url })); };

  /* ───── 화면 켜짐 유지(기록·라운드 화면) ───── */
  var wl = null, vid = null;
  LZ.wake = {
    on: async function () {
      try { if (navigator.wakeLock && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', function () { wl = null; }); return; } } catch (e) { /* 아래 영상 방식으로 */ }
      if (!vid) { vid = document.createElement('video'); vid.setAttribute('playsinline', ''); vid.muted = true; vid.loop = true; vid.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none'; vid.innerHTML = '<source src="assets/nosleep.webm" type="video/webm"><source src="assets/nosleep.mp4" type="video/mp4">'; document.body.appendChild(vid); }
      try { await vid.play(); } catch (e) { /* 사용자가 누른 뒤에 됨 */ }
    },
    off: function () { try { if (wl) { wl.release(); wl = null; } } catch (e) { /* 무시 */ } if (vid) { try { vid.pause(); } catch (e) { /* 무시 */ } } }
  };
  var hidAt = 0;
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { hidAt = Date.now(); return; } if (document.visibilityState === 'visible') { var s = LZ.screens[LZ.cur().name]; if (s && s.wake) LZ.wake.on(); Q.flush(); if (hidAt && Date.now() - hidAt > 30000) { lastTouch = 0; LZ.reload({ soft: true }).then(function (ok) { if (!ok) LZ.meSync(); }); } else LZ.meSync(); hidAt = 0; } });
  /* 보고만 있는 목록 화면(회원 · 코스 · 결제 …)은 2분마다 조용히 새로(손대고 있으면 건너뜀) */
  setInterval(function () { if (document.visibilityState === 'visible' && /^(members|dash|pays|cImport|courses|noti|adminGroup|refunds|pwreqs)$/.test(LZ.cur().name)) LZ.reload({ soft: true }); }, 120000);
  /* ───── 알림 바로 받기(v7 #30): 내 정보를 새로 받아 🔔 숫자·홈 클럽 목록을 고침 ─────
     ① 서버가 알림을 만들면 내 채널(noti-<열쇠>)로 방송 → 바로  ② 화면이 다시 보일 때  ③ 화면이 보이는 동안 1분마다 */
  function meSig(m) { return m ? JSON.stringify([m.noti || 0, m.reqs || 0, (m.moims || []).map(function (x) { return [x.id, x.members, x.cap, x.role, x.reqs || 0, x.locked ? 1 : 0, x.meLock ? 1 : 0, x.grace || 0]; }), m.user && m.user.tier, m.user && m.user.end, m.points && m.points.bal]) : ''; }
  var syncBusy = false;
  LZ.meSync = async function (toast) {
    if (!S.user || !S.token || syncBusy || !LZ.booted) return; syncBusy = true;
    var before = meSig(S.me);
    try {
      await LZ.refreshMe(true); LZ.paintBell();
      if (toast) LZ.toast(toast, 4000);
      if (meSig(S.me) !== before) LZ.memOld();
      if (meSig(S.me) !== before && /^(home|me)$/.test(LZ.cur().name) && !document.querySelector('#layer .sheet, #layer .dlg')) LZ.redraw();
    } catch (e) { /* 다음에 */ } finally { syncBusy = false; }
  };
  setInterval(function () { if (document.visibilityState === 'visible') LZ.meSync(); }, window.LZ_MEPOLL || 60000);
  var NR = LZ.nrt = { ws: null, key: '', hb: null, again: null, tries: 0 };
  NR.start = function (key) {
    if (!key || !window.WebSocket) return; var url = (window.LZ_CONFIG && LZ_CONFIG.RT) || ''; if (!url) return;
    if (NR.key === key && NR.ws && NR.ws.readyState <= 1) return;
    NR.stop(); NR.key = key; var topic = 'realtime:noti-' + key, ref = 0;
    var send = function (ev, payload, t) { try { if (NR.ws && NR.ws.readyState === 1) NR.ws.send(JSON.stringify({ topic: t || topic, event: ev, payload: payload, ref: String(++ref) })); } catch (e) { /* 무시 */ } };
    try {
      var ws = NR.ws = new WebSocket(url);
      ws.onopen = function () { NR.tries = 0; send('phx_join', { config: { broadcast: { self: false }, presence: { key: '' } } }); NR.hb = setInterval(function () { send('heartbeat', {}, 'phoenix'); }, 25000); };
      ws.onmessage = function (e) { try { var m = JSON.parse(e.data); if (m.topic === topic && m.event === 'broadcast' && m.payload && m.payload.event === 'noti') { var x = m.payload.payload || {}; LZ.memOld(); if (x.kind === 'chat') { var cm = String(x.to || '').replace(/^chat:/, ''); if (LZ.chatPing) LZ.chatPing(cm); if (LZ.cur().name !== 'chat') LZ.meSync(); return; } setTimeout(function () { LZ.reload({ soft: true }); }, 1500); if (x.kind === 'kick') { LZ.api('ping', {}).catch(function () { /* 끊긴 기기면 api 가 로그인 화면으로 */ }); return; } LZ.meSync(x.t || '새 알림이 왔어요'); } } catch (x2) { /* 무시 */ } };
      ws.onclose = function () { if (ws !== NR.ws) return; clearInterval(NR.hb); NR.ws = null; if (S.user && NR.key === key) { NR.tries++; NR.again = setTimeout(function () { if (S.user && NR.key === key) { NR.key = ''; NR.start(key); } }, Math.min(60000, 3000 * NR.tries)); } };
      ws.onerror = function () { /* onclose 에서 다시 */ };
    } catch (e) { NR.ws = null; }
  };
  NR.stop = function () { clearInterval(NR.hb); clearTimeout(NR.again); var w = NR.ws; NR.ws = null; NR.key = ''; try { if (w) w.close(); } catch (e) { /* 무시 */ } };
  /* ───── 아이폰 키보드: 입력칸을 누르면 아래 탭을 숨기고, 키보드가 내려가면 다시 보여요(#7) ───── */
  function isField(el) { if (!el || !el.tagName) return false; var t = el.tagName; if (t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable) return true; return t === 'INPUT' && !/^(checkbox|radio|button|submit|file|range|color|hidden)$/i.test(el.type || ''); }
  function kb(on) { document.body.classList.toggle('kb', !!on); }
  document.addEventListener('focusin', function (e) { if (isField(e.target)) kb(true); });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!isField(document.activeElement)) kb(false); }, 120); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { var vv = window.visualViewport; if (vv.height < window.innerHeight * 0.75 && isField(document.activeElement)) kb(true); });   // 켜기만(끄기는 focusout) — 안드로이드는 화면 높이가 같이 줄어 이 조건에 안 걸림
  LZ.paintBell = function () { var n = S.me && S.me.noti ? S.me.noti : 0; try { if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (eb) { /* 홈 화면 숫자는 되는 휴대폰만 */ } $$('.top .bell').forEach(function (b) { b.innerHTML = '<span class="gat9">알림</span>' + (n ? '<i>' + (n > 99 ? '99+' : n) + '</i>' : ''); b.setAttribute('aria-label', '알림' + (n ? ' ' + n + '개' : '')); }); };

  /* ───── 시작 ───── */
  LZ.boot = async function () {
    try { var used = 0; for (var si = 0; si < localStorage.length; si++) { var sk = localStorage.key(si); used += (sk || '').length + (localStorage.getItem(sk) || '').length; } if (used > 1500000) purgeCache(''); } catch (e) { /* 무시 */ }   // v9.21.3 저장 칸이 많이 찼으면 미리 비워요
    if (store.get('lz.big') === '1') document.body.classList.add('big');   // v7: 처음엔 보통 글씨, 가+ 로 켜고 끔
    var t = store.get('lz.t'), hash = location.hash.replace(/^#/, ''), q = new URLSearchParams(location.search);
    if (q.get('inv') === '0') { store.del('lz.inv'); store.set('lz.noclub', '1'); } else if (q.get('inv')) { store.set('lz.inv', q.get('inv')); store.del('lz.noclub'); }
    if (q.get('ref')) store.set('lz.ref', q.get('ref'));
    if (q.get('r')) store.set('lz.joinRound', q.get('r'));
    if (q.get('g')) store.set('lz.gift', q.get('g'));                                   // v9.20 링크로 받은 수첩
    if (q.get('e') && q.get('tv')) { LZ.tvCode = q.get('e'); }
    else if (q.get('e')) store.set('lz.joinEvent', q.get('e') + (q.get('t') ? ':' + q.get('t') : ''));
    if (q.get('join')) store.set('lz.joinNow', '1');                                   // 홍보 안내문 링크: 가입 화면 바로
    var kBack = store.get('lz.kakaoBack') || '', kakaoCode = kBack && q.get('code') ? q.get('code') : '', kFail = kBack && !kakaoCode && (q.get('error') || q.get('state')) ? 1 : 0;   // 카카오에서 돌아옴: 1 = 알림 연결, join·verify·pw = v7.3 본인 확인
    if (kBack && (kakaoCode || kFail)) store.del('lz.kakaoBack');
    var kWhy = kakaoCode || kFail ? kBack : '';
    LZ.stack = [{ name: 'login', p: {} }];
    if (t) {
      S.token = t;
      var cm = store.json('lz.k.me');
      if (cm && cm.d && cm.d.user && Date.now() - cm.t < 7 * 86400000) {                      // 저장해 둔 내 정보로 바로 열고, 뒤에서 새로 받음
        applyMe(cm.d); LZ.stack = [{ name: LZ.start(), p: {} }];
        LZ.refreshMe().then(function () { if (LZ.cur().name === LZ.start()) LZ.redraw(); else LZ.paintBell(); }).catch(function (e) { if (e.code === 'auth') LZ.sessionLost(e); });
      } else {
        try { await LZ.refreshMe(); LZ.stack = [{ name: LZ.start(), p: {} }]; }
        catch (e) { if (e.code === 'auth') { LZ.clearSession(); if (e.data && e.data.pinChanged) LZ.pinChangedNote = true; if (e.data && e.data.kicked) LZ.kickedNote = true; } else { S.token = t; LZ.stack = [{ name: 'offline', p: { err: e } }]; } }
      }
    }
    if (!S.user && store.get('lz.joinNow') === '1') { store.del('lz.joinNow'); LZ.stack = [{ name: 'join', p: {} }]; }
    if (kWhy === 'join' && !S.user) LZ.stack = [{ name: 'login', p: {} }, { name: 'join', p: { kcode: kakaoCode, kfail: kFail } }];
    if (kWhy === 'pw' && !S.user) LZ.stack = [{ name: 'login', p: {} }, { name: 'pwFind', p: { kcode: kakaoCode, kfail: kFail } }];
    if (kWhy === 'verify' && S.user) LZ.stack = [{ name: 'kakaoAsk', p: { kcode: kakaoCode, kfail: kFail } }];
    if (q.get('s') || q.get('u') || q.get('g') || q.get('inv') || q.get('r') || q.get('e') || q.get('t') || q.get('ref') || q.get('join') || q.get('code') || q.get('state') || q.get('error')) { try { history.replaceState(null, '', location.pathname + (hash ? '#' + hash : '')); } catch (e) { /* 무시 */ } }
    if (LZ.tvCode) LZ.stack = [{ name: 'tv', p: { code: LZ.tvCode } }];
    await render();
    if (S.user) { if (kWhy === '1' && kakaoCode && LZ.kakaoReturn) { LZ.kakaoReturn(kakaoCode); return; } if (kWhy === 'verify') return; if (LZ.cur().name === LZ.start() && LZ.acctGate && LZ.acctGate()) return; LZ.afterLogin(hash); }
  };
  LZ.afterLogin = function (hash) {
    Q.flush();
    var jr = store.get('lz.joinRound'); if (jr) { store.del('lz.joinRound'); LZ.go('round', { code: jr }); return; }
    var je = store.get('lz.joinEvent'); if (je) { store.del('lz.joinEvent'); var jp = je.split(':'); LZ.go('evEnter', { code: jp[0], t: jp[1] ? +jp[1] : 0 }); return; }
    var gg = store.get('lz.gift'); if (gg && S.user) { store.del('lz.gift'); LZ.go('giftOpen', { id: gg }); return; }
    var inv = store.get('lz.inv'); if (inv && S.user) { store.del('lz.inv'); LZ.go('find', { inv: inv }); return; }
    if (hash) LZ.goTo(decodeURIComponent(hash));
    LZ.noticePopup && LZ.noticePopup();
    if (LZ.pwa && LZ.pwa.installNudge) LZ.pwa.installNudge();
    LZ.pushCheck && LZ.pushCheck();
    if (S.user && S.user.kind === 'admin') setTimeout(function () { LZ.need('admin').catch(function () { /* 열 때 다시 */ }); }, 2500);   // v7.0.1 관리자는 홈이 뜬 뒤 미리 받아 둠
  };
  document.addEventListener('DOMContentLoaded', function () { LZ.boot(); });
})();
