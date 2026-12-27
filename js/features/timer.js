// 유침 타이머: 여러 사람(침대)을 한꺼번에. 화면이 꺼져도 울린다(js/alarm.js)
import { esc, I, $, toast, uid } from '../ui.js';
import * as store from '../store.js';
import * as alarm from '../alarm.js';
const fresh = L => L.filter(t => Date.now() - t.end < 6 * 36e5);   // 여섯 시간 넘게 지난 타이머는 다시 열 때 치운다
let T = fresh(store.get('timers', [])), name = '', drawn = ''; store.onOther(() => { T = store.get('timers', []); });
const left = t => Math.max(0, Math.ceil((t.end - Date.now()) / 1000)), mmss = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, clock = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
const late = t => { const m = Math.floor((Date.now() - t.end) / 6e4); return m > 0 ? `${m}분 지났어요` : '지금이에요'; }, soon = () => [...T].sort((a, b) => a.end - b.end);
const arm = app => { alarm.set(T.map(t => t.end), app.cfg.sound, T.length > 1 ? `유침 타이머 ${T.length}개` : '유침 타이머'); if (T.every(t => left(t))) alarm.clearNotify(); };
const save = app => { store.set('timers', T); arm(app); };
// 앱을 다시 켰거나 다른 소리에 끊겼으면, 화면을 한 번 누를 때 알람을 다시 건다
addEventListener('pointerdown', () => { if (T.length && !alarm.st.on && !alarm.st.bad && T.some(t => t.end + 13e4 > Date.now())) arm(window.app); }, true);
const state = () => alarm.st.bad ? `<div class="alert hi">${I('warn')}<span>이 화면에서는 폰 화면이 꺼지면 울리지 않아요. 설치한 앱에서 써 주세요.</span></div>` : T.length && !alarm.st.on && T.some(left) ? `<div class="alert hi">${I('warn')}<span>알람이 쉬고 있어요. <b>화면을 한 번 누르면</b> 다시 걸려요.</span></div>` : T.some(left) ? `<div class="alert ok">${I('timer')}<span>${window.app.cfg.sound ? '알람이 걸렸어요. <b>화면을 꺼도 울려요.</b> 앱을 완전히 닫거나 음악·영상을 틀면 끊겨요.' : '<b>알람 소리가 꺼져 있어요.</b> ‘설정’에서 켤 수 있어요.'}</span></div>` : '';
const rows = () => soon().map(t => { const s = left(t); return `<div class="card pad tm ${s ? '' : 'done'}"><div class="tmh"><b>${esc(t.n)}</b><span class="sub">${s ? `${t.min}분 · ${clock(t.end)}에 울려요` : '발침할 시간'}</span></div><div class="t" data-t="${t.id}">${s ? mmss(s) : late(t)}</div><div class="row"><button class="btn" data-act="tadd" data-id="${t.id}">5분 더</button><button class="btn ${s ? '' : 'pri'}" data-act="tdel" data-id="${t.id}">${s ? '그만' : '발침했어요'}</button></div></div>`; }).join('');
function bar(app) {
  const b = $('#bar'), L = soon(), n = L[0], show = !!n; if (b.hidden === show) { b.hidden = !show; document.documentElement.classList.toggle('timing', show); app.layout(); } if (!n) return;
  if (!b.firstElementChild.firstChild) b.firstElementChild.innerHTML = I('timer');
  const s = left(n), done = L.filter(t => !left(t)), txt = done.length ? `발침할 시간 · ${done.map(t => t.n).join(', ')}` : `${mmss(s)} · ${n.n}${L.length > 1 ? ` 외 ${L.length - 1}` : ''}`; b.classList.toggle('done', !!done.length); const e = $('span', b); if (e.textContent !== txt) e.textContent = txt; $('small', b).textContent = !done.length && !alarm.st.on ? '알람 켜기' : '';
}
export function tick(app) {
  bar(app); if (!T.length) return; alarm.sync(); let ring = null;
  for (const t of T) { const s = left(t), e = $(`[data-t="${t.id}"]`); if (!s && !t.rang) { t.rang = Date.now(); ring = t; } if (e) { const v = s ? mmss(s) : late(t); if (e.textContent !== v) e.textContent = v; } }
  if (ring) { store.set('timers', T); navigator.vibrate?.([500, 200, 500, 200, 900]); const N = T.filter(t => !left(t)).map(t => t.n); alarm.notify(N.every(x => /^\d+번$/.test(x)) ? N.join(', ') : '앱을 열어 확인하세요'); if (app.cfg.sound && !alarm.st.on) alarm.sample().catch(() => { }); }   // 잠금 화면에는 환자 이름을 내보내지 않는다
  const k = T.map(t => t.id + !left(t)).join() + JSON.stringify(alarm.st); if (app.st.page === 'timer' && k !== drawn) { drawn = k; const v = $('#tlist'); if (v) v.innerHTML = state() + rows(); }
}
export default {
  hooks: { tick },
  pages: { timer: { html: app => { drawn = ''; return `<h1>유침 타이머</h1><div id="tlist">${state()}${rows()}</div><div class="card pad"><label class="f">이름<input class="inp" id="tn" value="${esc(name)}" placeholder="비워 두면 1번, 2번" autocomplete="off"></label><div class="grid3">${[10, 15, 20, 25, 30, 40].map(m => `<button data-act="tnew" data-m="${m}" class="btn big">${m}분</button>`).join('')}</div></div>
      <div class="card pad"><b>처음 한 번은 시험해 보세요</b><p class="sub" style="margin:.4rem 0 0">‘1분 시험’을 누르고 폰 화면을 끈 뒤 울리는지 확인해요. 소리 크기는 폰 옆 단추의 <b>미디어 소리</b>를 따라가요.</p><div class="row"><button class="btn" data-act="thear">소리 들어 보기</button><button class="btn" data-act="tnew" data-m="1">1분 시험</button></div></div>`; }, after(app, el) { $('#tn', el).addEventListener('input', e => { name = e.target.value; }); } } },
  actions: {
    tnew: (e, app) => { const m = +e.dataset.m, used = new Set(T.map(t => t.n)); let k = 1; while (used.has(k + '번')) k++; T.push({ id: uid(), n: name.trim() || (m === 1 ? '시험' : `${k}번`), min: m, end: Date.now() + m * 6e4 }); name = ''; save(app); alarm.askNotify(); app.refresh(); tick(app); toast(`${m}분을 재기 시작했어요`); },
    tadd: (e, app) => { const t = T.find(x => x.id === e.dataset.id); if (!t) return; t.end = Math.max(Date.now(), t.end) + 3e5; t.min += 5; t.rang = 0; save(app); app.refresh(); tick(app); },
    tdel: (e, app) => { T = T.filter(x => x.id !== e.dataset.id); save(app); app.refresh(); tick(app); },
    thear: () => alarm.sample().catch(() => toast('소리를 낼 수 없어요. 폰의 소리 설정을 확인해 주세요'))
  }
};
