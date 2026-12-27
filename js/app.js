// 앱의 중심. 기능은 features 폴더의 파일 하나씩이고, 아래 FEATURES에 넣으면 켜진다.
import { Body } from './body.js';
import * as store from './store.js';
import { $, $$, esc, I, toast, modal, closeModal, swallow } from './ui.js';
import meridian from './features/meridian.js';
import point from './features/point.js';
import ways from './features/ways.js';
import find from './features/find.js';
import write from './features/write.js';
import saam from './features/saam.js';
import records from './features/records.js';
import timer from './features/timer.js';
import tables from './features/tables.js';
import quiz from './features/quiz.js';
import settings from './features/settings.js';
const FEATURES = [meridian, point, ways, find, write, saam, records, timer, tables, quiz, settings];

const TABS = [['body', '몸', 'body'], ['find', '찾기', 'find'], ['saam', '사암침', 'saam'], ['rec', '기록', 'rec'], ['more', '더보기', 'more']];
const root = document.documentElement, sheet = $('#sheet'), sb = $('#sheetBody'), page = $('#page');
const app = window.app = {
  installCard: () => '',
  store, tab: 'body', st: { tab: 'body', sheet: ['mer', 'LU'] }, snap: 'mid', tray: store.get('tray', []), pages: {}, sheets: {}, actions: {}, hooks: { float: [], tick: [] },
  cfg: { size: 1, theme: 'auto', awake: true, sound: true, ...store.get('cfg', {}) },
  P: c => app.by.get(c), M: c => app.mer.get(c),
  hj: p => `<span class="hj" lang="zh-Hant">${esc(p.h)}</span>`,
  // 어디로 갈지: app.nav({tab:'body', sheet:['point','ST36']}) — 뒤로 가기 단추가 되돌린다
  nav(st, rep) { app.st = st; app.pop = false; history[rep ? 'replaceState' : 'pushState'](st, ''); apply(); },
  open(c) { app.nav({ tab: 'body', sheet: ['point', c] }); },
  showSet(s) { app.nav({ tab: 'body', sheet: ['set', s] }); },
  page(id, arg) { app.nav({ tab: app.pages[id]?.tab || 'more', page: id, arg }); },
  refresh() { apply(true); }, setSnap(s) { app.snap = s; layout(); },
  saveCfg() { store.set('cfg', app.cfg); applyCfg(); },
  // 담은 혈(지금 치료에 쓸 혈)
  has: c => app.tray.some(x => x.c === c),
  put(list) { let n = 0; for (const x of [].concat(list)) { const i = typeof x === 'string' ? { c: x, k: 'on' } : { c: x.c, k: x.k || 'on' }; if (!app.has(i.c)) { app.tray.push(i); n++; } } store.set('tray', app.tray); floats(); return n; },
  drop(c) { app.tray = app.tray.filter(x => x.c !== c); store.set('tray', app.tray); floats(); }, clearTray() { app.tray = []; store.set('tray', []); floats(); },
  row(c, o = {}) { const p = app.P(c); if (!p) return ''; const m = app.M(p.m); return `<li><button class="it" data-act="open" data-c="${c}">${o.k ? `<span class="k ${o.k}">${{ bo: '보', sa: '사', on: '·' }[o.k]}</span>` : ''}${app.hj(p)}<span class="tx"><b>${esc(p.n)}</b><small>${esc(o.sub || p.loc)}</small></span>${p.lv === 2 ? I('warn', 'w') : ''}<span class="cd dot" style="--c:${m.col}">${p.m === 'EX' ? '기혈' : c}</span></button></li>`; },
  floats: () => floats(), layout: () => layout()
};
for (const f of FEATURES) { Object.assign(app.pages, f.pages); Object.assign(app.sheets, f.sheets); Object.assign(app.actions, f.actions); f.hooks?.float && app.hooks.float.push(f.hooks.float); f.hooks?.tick && app.hooks.tick.push(f.hooks.tick); }

Object.assign(app.actions, {
  tab: e => { const t = e.dataset.t; if (t === 'body') app.nav({ tab: 'body', sheet: app.lastSheet || ['mer', 'LU'] }); else app.nav({ tab: t, page: t }); },
  open: e => app.open(e.dataset.c), page: e => app.page(e.dataset.p, e.dataset.a), back: () => history.back(), reload: () => location.reload(),
  install: async () => { const p = app.prompt; if (!p) return; app.prompt = null; p.prompt(); const r = await p.userChoice.catch(() => 0); if (r?.outcome === 'accepted') toast('설치했어요. 홈 화면에서 여세요'); app.refresh(); },
  // 글자 크기: 어느 화면에서나 ‘가’ 단추로 연다
  fs: e => { app.cfg.fs = Math.max(0, Math.min(FS.length - 1, fsNow() + (+e.dataset.v))); app.saveCfg(); fsUI(); },
  fsopen: () => { modal(`<h3>글자 크기</h3><div id="fsbox">${fsBox()}</div><p class="fsample"><b>족삼리</b> 무릎 아래 3촌, 정강이뼈 바깥</p><div class="row"><button class="btn pri" data-close>다 됐어요</button></div>`, null, () => { if (app.st.tab !== 'body') app.refresh(); }); },
  view: e => app.body.view(e.dataset.v),
  layers: () => { app.pop = !app.pop; sideUI(); },
  skin: e => { app.body.auto = null; app.body.setSkin(e.dataset.v); if (e.dataset.v === 'on') { app.body.clearStruct(); for (const n in app.body.on) if (app.body.on[n]) app.body.setLayer(n, false); } else if (!Object.values(app.body.on).some(Boolean)) layer('bone', true); sideUI(); },
  layer: e => layer(e.dataset.v, e.getAttribute('aria-pressed') !== 'true'),
  labels: () => { app.body.setLabels(!app.body.showLabels); sideUI(); }, ruler: () => { app.body.setRuler(!app.body.showRuler); sideUI(); if (app.body.showRuler) toast('골도분촌 눈금을 켰어요'); },
  side: e => { app.body.setSide(e.dataset.v); sideUI(); }
});
// 글자 크기 일곱 단계(px). 바깥 작은 화면에서는 너무 커지지 않게 막는다
const FS = [15, 17, 19, 21, 23.5, 26, 29], fsNow = () => app.cfg.fs ?? ({ 1: 1, 2: 2, 3: 4 }[app.cfg.size] ?? 1);
const fsBox = () => { const n = fsNow(); return `<div class="fsrow"><button class="btn" data-act="fs" data-v="-1" ${n ? '' : 'disabled'} aria-label="글자 작게"><span style="font-size:17px">가</span> −</button><span class="fsdots">${FS.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span><button class="btn" data-act="fs" data-v="1" ${n < FS.length - 1 ? '' : 'disabled'} aria-label="글자 크게"><span style="font-size:25px">가</span> +</button></div>`; };
function fsUI() { for (const b of $$('#fsbox')) b.innerHTML = fsBox(); } app.fsBox = fsBox;
async function layer(n, v) { const b = app.body; b.auto = null; try { if (v) toast('불러오는 중…'); if (v && b.skinMode === 'on') b.setSkin('half'); await b.setLayer(n, v); if (b.skinMode === 'off' && !Object.values(b.on).some(Boolean)) b.setSkin('on'); $('#toast').classList.remove('on'); } catch { toast('불러오지 못했어요. 인터넷을 확인해 주세요'); } sideUI(); }

document.addEventListener('click', e => {
  const inSide = e.target.closest('#side'), t = e.target.closest('[data-act]'); if (t && app.actions[t.dataset.act]) { e.preventDefault(); app.actions[t.dataset.act](t, app, e); } if (app.pop && !inSide) { app.pop = false; sideUI(); }
});

// ---------- 화면 그리기 ----------
function tabs() { $('#tabs').innerHTML = TABS.map(([id, n, ic]) => `<button data-act="tab" data-t="${id}" ${app.st.tab === id ? 'aria-current="page"' : ''} aria-label="${n}">${I(ic)}<span>${n}</span></button>`).join(''); }
function top() {
  const cur = app.st.sheet?.[0] === 'mer' ? app.st.sheet[1] : app.body.main, all = app.body.active.size > 3, old = $('.strip')?.scrollLeft;
  $('#top').innerHTML = `<button class="find" data-act="tab" data-t="find">${I('find')}<span>혈 이름·증상으로 찾기</span></button><div class="strip" role="group" aria-label="경락 고르기">${app.data.mer.map(m => `<button class="chip" style="--c:${m.col}" data-act="mer" data-m="${m.c}" aria-pressed="${!all && cur === m.c}"><i></i>${m.s}</button>`).join('')}<button class="chip" data-act="allmer" aria-pressed="${all}">전체</button></div>`;
  const s = $('.strip'); if (old != null) s.scrollLeft = old; const on = $('[aria-pressed=true]', s); if (on && (on.offsetLeft < s.scrollLeft || on.offsetLeft + on.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = on.offsetLeft - 40;
}
function sideUI() {
  const b = app.body, B = (act, v, n, on) => `<button data-act="${act}" data-v="${v}" aria-pressed="${on}">${n}</button>`;
  document.body.classList.toggle('popped', !!app.pop);   // 층 창이 열린 동안 정보창을 내려 몸이 다 보이게 한다
  $('#side').innerHTML = `<div class="vbtn"><button data-act="view" data-v="front">앞</button><button data-act="view" data-v="left">옆</button><button data-act="view" data-v="back">뒤</button></div><div class="vbtn"><button data-act="layers" aria-expanded="${!!app.pop}" aria-label="보이는 것 고르기" aria-pressed="${!!app.pop}">${I('layer')}</button><button class="fsb" data-act="fsopen" aria-label="글자 크기">가</button></div>` + (app.pop ? `<div class="pop"><h4>피부</h4><div class="seg">${B('skin', 'on', '보임', b.skinMode === 'on')}${B('skin', 'half', '반투명', b.skinMode === 'half')}${B('skin', 'off', '숨김', b.skinMode === 'off')}</div><h4>속 구조</h4><div class="seg">${B('layer', 'bone', '뼈', b.on.bone)}${B('layer', 'muscle', '근육', b.on.muscle)}${B('layer', 'vessel', '혈관', b.on.vessel)}${B('layer', 'organ', '장기', b.on.organ)}</div><h4>표시</h4><div class="seg">${B('labels', 1, '이름', b.showLabels)}${B('ruler', 1, '촌 자', b.showRuler)}</div><h4>좌우</h4><div class="seg">${B('side', 'both', '양쪽', b.side === 'both')}${B('side', 'L', '왼쪽', b.side === 'L')}${B('side', 'R', '오른쪽', b.side === 'R')}</div></div>` : '');
}
function floats() { $('#float').innerHTML = (app.fresh ? `<button class="pill" data-act="reload">${I('save')}새 판이 왔어요. 누르면 바뀌어요</button>` : '') + (app.tray.length ? `<button class="pill" data-act="tray">${I('rec')}담은 혈 ${app.tray.length}</button>` : '') + app.hooks.float.map(f => f(app)).join(''); }
function apply(keep) {
  const st = app.st, isBody = st.tab === 'body'; tabs(); page.hidden = isBody; app.body.paused = !isBody; app.leave?.(); app.leave = null;
  if (isBody) {
    if (!keep) app.body.restore(); const [k, a] = st.sheet; app.lastSheet = st.sheet; const y = keep ? sb.scrollTop : 0; sb.innerHTML = app.sheets[k](app, a, keep) || ''; sb.scrollTop = y; app.sheets[k].after?.(app, sb, a, keep); top(); sideUI(); layout(); app.body.dirty();
  } else { const y = keep ? page.scrollTop : 0, f = app.pages[st.page]; page.innerHTML = '<button class="fsb pg" data-act="fsopen" aria-label="글자 크기">가<sup>±</sup></button>' + f.html(app, st.arg); page.scrollTop = y; f.after?.(app, page, st.arg); }
  floats();
}
addEventListener('popstate', e => { if (closeModal() || swallow()) return; app.st = e.state || { tab: 'body', sheet: ['mer', 'LU'] }; apply(); });

// ---------- 정보창 높이 ----------
const wide = matchMedia('(min-width:820px) and (min-height:521px)'), low = matchMedia('(max-height:520px) and (min-aspect-ratio:1/1)'), fold = matchMedia('(vertical-viewport-segments: 2)'), posture = matchMedia('(device-posture: folded)');
function layout() {
  const bar = $('#bar').hidden ? 0 : $('#bar').offsetHeight, H = innerHeight - bar, tabH = $('#tabs').offsetHeight, rem = parseFloat(getComputedStyle(root).fontSize), topH = $('#top').offsetHeight; let h;
  const seg = window.viewport?.segments || window.visualViewport?.segments, flex = !wide.matches && !low.matches && innerHeight > innerWidth && (fold.matches || posture.matches || location.search.includes('fold')); document.body.classList.toggle('flex', flex);
  if (wide.matches || low.matches) h = 0; else if (flex) h = innerHeight - (seg?.[1]?.top ?? innerHeight / 2) - tabH; else { const sd = $('#side'); sd.hidden = false; h = { low: 7.2 * rem, mid: Math.max(.33 * H, Math.min(.44 * H, 27 * rem, H - tabH - sd.offsetTop - sd.offsetHeight - 10)), high: H - tabH - 5 * rem }[app.snap]; }   // 큰 글씨에서도 옆 단추가 정보창에 가리지 않게
  root.style.setProperty('--sh', Math.round(h) + 'px'); $('#float').style.bottom = Math.round(h) + 10 + 'px'; const sd = $('#side'); sd.hidden = $('#float').hidden = h > H * .62; if (app.body) app.body.keepOut = sd.hidden ? null : [sd.offsetLeft - 4, sd.offsetTop, sd.offsetWidth + 8, sd.offsetHeight]; app.body?.setInsets(low.matches ? 0 : topH, low.matches ? $('#side').offsetHeight + 12 : h);
}
{ // 끌어서 높이 바꾸기
  let d = null; const g = $('#grip'); g.addEventListener('pointerdown', e => { d = { y: e.clientY, h: sheet.offsetHeight, m: 0 }; g.setPointerCapture(e.pointerId); sheet.classList.add('drag'); });
  g.addEventListener('pointermove', e => { if (!d) return; d.m = d.y - e.clientY; root.style.setProperty('--sh', Math.max(80, Math.min(innerHeight * .9, d.h + d.m)) + 'px'); });
  const up = () => { if (!d) return; sheet.classList.remove('drag'); const o = ['low', 'mid', 'high'], i = o.indexOf(app.snap); app.setSnap(Math.abs(d.m) < 8 ? (i === 1 ? 'high' : 'mid') : o[Math.max(0, Math.min(2, i + Math.sign(d.m) * (Math.abs(d.m) > innerHeight * .45 ? 2 : 1)))]); d = null; }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
for (const m of [wide, low, fold, posture]) m.addEventListener?.('change', () => layout()); addEventListener('resize', () => applyCfg());
sb.addEventListener('focusin', e => { if (e.target.matches('textarea,input')) { app.setSnap('high'); setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 350); } });

// ---------- 설정 ----------
const dark = matchMedia('(prefers-color-scheme: dark)');
function applyCfg() { const px = FS[fsNow()], small = innerHeight <= 520 || innerWidth < 340; root.style.fontSize = (small ? Math.min(px, 19) : px) + 'px'; root.classList.toggle('big', px >= 23 && !small); const t = app.cfg.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : app.cfg.theme; root.dataset.theme = t; $('meta[name=theme-color]').content = t === 'dark' ? '#141c18' : '#eef2ec'; if (app.body) layout(); awake(); }
dark.addEventListener('change', applyCfg);
// 10분 동안 만지지 않으면 화면이 꺼지게 둔다(배터리·환자 기록 가리기)
let lock, touched = Date.now(); addEventListener('pointerdown', () => { touched = Date.now(); if (!lock) awake(); }, true);
const busy = () => Date.now() - touched < 6e5;
async function awake() { try { if (app.cfg.awake && !document.hidden && busy()) lock ??= await navigator.wakeLock?.request('screen').then(l => (l.addEventListener('release', () => { lock = null; }), l)); else { await lock?.release(); lock = null; } } catch { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); app.body?.dirty(); } });

// ---------- 설치·새 판·앱 안 브라우저 ----------
const alone = matchMedia('(display-mode: standalone)').matches, framed = window.top !== window, UA = navigator.userAgent;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.prompt = e; if (app.st.page === 'more') app.refresh(); });
app.installCard = () => alone || framed ? '' : app.prompt ? `<button class="btn pri" style="width:100%;margin-bottom:1rem" data-act="install">${I('save')}이 폰에 앱으로 설치</button>` : /Android/.test(UA) ? '<div class="alert" style="margin:0 auto 1rem">' + I('info') + '<span>' + (/SamsungBrowser/.test(UA) ? '삼성 인터넷에서는 아래 ≡ → ‘현재 페이지 추가’ → ‘홈 화면’이에요. 브라우저마다 기록이 따로 저장되니 한 곳에서만 써 주세요.' : '크롬 오른쪽 위 ⋮ → ‘홈 화면에 추가’ → ‘설치’를 누르면 앱처럼 쓸 수 있어요.') + '</span></div>' : '';
// 카카오톡 같은 앱 안에서 열리면 설치가 안 되고 기록도 사라질 수 있어 크롬으로 보낸다
async function leaveInApp() {
  const kakao = /KAKAOTALK/i.test(UA), other = /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps/i.test(UA) || /; wv\)/.test(UA); if (!kakao && !other || framed) return;
  const url = location.href, go = kakao ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url) : `intent://${url.replace(/^https?:\/\//, '').split('#')[0]}#Intent;scheme=https;package=com.android.chrome;end`;
  $('#bootMsg').innerHTML = `<p style="max-width:19rem;text-align:center">지금 다른 앱 안에서 열렸어요. 여기서는 설치가 안 되고 기록이 사라질 수 있어요.</p><a class="btn pri" href="${esc(go)}">크롬에서 열기</a><button class="btn" id="stay" style="margin-top:.6rem">여기서 구경만 하기</button>`;
  if (kakao) location.href = go; await new Promise(r => { $('#stay').onclick = r; }); $('#bootMsg').textContent = '여는 중…';
}
function worker() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' && !framed || location.search.includes('sw'))) return; // 시험할 때는 주소 뒤에 ?sw 를 붙여야 켜진다
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { app.fresh = true; floats(); } had = true; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { let t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 36e5) { t = Date.now(); r.update().catch(() => { }); } }); }).catch(() => { });
}
function welcome() {
  if (store.get('hello')) return; store.set('hello', 1);
  modal(`<h3>글자가 잘 보이시나요?</h3><div id="fsbox">${fsBox()}</div><p class="sub" style="margin:.6rem 0 0">나중에도 <b>가</b> 단추를 누르면 바꿀 수 있어요.</p><p style="margin:1.1rem 0 0"><b>한 손가락</b>으로 몸을 돌리고 <b>두 손가락</b>으로 키워요.<br><b>점</b>을 누르면 혈 설명이 나와요.</p><p class="sub"><b>공부와 참고용이에요.</b> 진단과 치료를 대신하지 않아요. 침은 한의사만 놓아야 하니 혼자 따라 놓지 마세요.</p>${alone || framed ? '' : '<p class="sub">‘더보기’에서 앱으로 설치하면 홈 화면에서 바로 열려요.</p>'}<div class="row"><button class="btn pri" data-close>시작하기</button></div>`);
}

// ---------- 시작 ----------
(async () => {
  applyCfg(); await leaveInApp();
  try {
    const r = await fetch('data/data.json'); if (!r.ok) throw new Error('자료'); app.data = await r.json(); app.by = new Map(app.data.points.map(p => [p.c, p])); app.mer = new Map(app.data.mer.map(m => [m.c, m]));
    $('#bootMsg').textContent = '몸을 그리는 중…'; try { app.body = new Body($('#view'), $('#labels')); } catch (x) { x.gl = 1; throw x; } await app.body.load(app.data); app.tray = app.tray.filter(x => app.by.has(x.c));
    app.body.onPick({ point: c => app.sheets.set.pick?.(app, c) || app.open(c), struct: h => { toast((h.s === 'L' ? '왼쪽 ' : h.s === 'R' ? '오른쪽 ' : '') + h.n); }, empty: () => { if (app.snap === 'high') app.setSnap('mid'); }, resize: layout });
    tabs(); top(); layout(); app.body.view('front', true); const h = decodeURIComponent(location.hash.slice(1)); app.nav(app.by.has(h) ? { tab: 'body', sheet: ['point', h] } : { tab: 'body', sheet: ['mer', store.get('lastMer', 'LU')] }, true); $('#boot').classList.add('off');
    const beat = () => { app.hooks.tick.forEach(f => f(app)); if (lock && !busy()) awake(); }; setInterval(beat, 500); addEventListener('gh-tick', beat); beat(); store.onFull(() => setTimeout(() => toast('저장 공간이 모자라 저장하지 못했어요. 백업한 뒤 오래된 기록을 지워 주세요'), 50));
    worker(); welcome(); store.onOther(() => { app.tray = store.get('tray', []).filter(x => app.by.has(x.c)); app.refresh(); }); if (alone) navigator.storage?.persist?.();
  } catch (e) { console.error(e); $('#bootMsg').innerHTML = (e.gl ? '이 브라우저는 3D를 그리지 못해요. 크롬에서 열어 주세요. ' : '열지 못했어요. 인터넷을 확인하고 ') + '<button class="btn" onclick="location.reload()">다시 열기</button>'; }
})();
