// 찾기: 혈 이름·한자·번호·초성·증상
import { esc, I, $, day } from '../ui.js';
import * as store from '../store.js';
const CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 44032; return k >= 0 && k < 11172 ? CH[k / 588 | 0] : c; }).join('');
const norm = s => s.replace(/\s/g, '').toLowerCase();
// "소화가 안 돼요"처럼 말로 물어도 알아듣는다(말 목록은 자료/말.txt). 많이 겹치는 증상이 먼저 온다
const EXTRA = /너무|많이|자꾸|계속|조금|아주|진짜|엄청|굉장히|요즘|요새|어제|오늘|갑자기|자주|가끔|또|좀|막/g;   // 끼어들어도 뜻이 안 바뀌는 말
const heard = (app, n) => app.data.sym.map((s, i) => ({ ...s, i, hit: Math.max(0, ...s.k.flatMap(k => [n, n.replace(EXTRA, '')].map(t => t.match(new RegExp(k))?.[0].length || 0))) })).filter(s => s.hit).sort((a, b) => b.hit - a.hit);
// "무릎이 아파요" → "무릎통증"
const ache = n => n.replace(/(이|가|은|는|도|을|를)?(많이|너무|자꾸|계속|좀|막)?(아프|아파|아픈|아플|쑤시|쑤셔|결리|결려|땡기|땡겨|당기|당겨).*$/, '통증');
// 침보다 병원이 먼저인 말
export const urgent = q => /가슴(이|에)?(너무|많이|갑자기)?(아프|아파|쥐어|조이|조여|통증)|흉통|말이?어눌|(한쪽|팔다리|팔|다리)(에|이|가)?힘이?(빠|없)|마비(가|됐|왔|되)|숨을?못|숨이안|숨이막|의식|쓰러|피를?토|벼락|경련|열이(39|40)/.test(norm(q));
export function search(app, q) {
  let n = norm(q).replace(/[?.!,~]/g, ''); if (n.length > 2 && n.endsWith('혈') && !app.data.points.some(p => p.n.includes(n)) && !/^(원|낙|극|모|정|형|수|경|합|팔회|사총|하합|배수|팔맥교회)혈$/.test(n)) n = n.slice(0, -1); if (!n) return { pts: [], sym: [], sets: [] };
  const isCho = /^[ㄱ-ㅎ]+$/.test(n), out = [], n2 = ache(n);
  for (const p of app.data.points) {
    const nm = norm(p.n); let s = 0; if (nm === n || p.h === q.trim() || p.c.toLowerCase() === n) s = 100; else if (isCho) s = cho(nm).startsWith(n) ? 70 : 0; else if (nm.startsWith(n)) s = 80; else if (nm.includes(n) || p.h.includes(n) || p.c.toLowerCase().startsWith(n)) s = 60; else if (p.ind.some(x => norm(x).includes(n) || norm(x).includes(n2))) s = 40; else if (p.t.some(x => norm(x).includes(n))) s = 38; else if (norm(p.loc + p.how).includes(n)) s = 20;
    if (s) out.push([s, p]);
  }
  const say = isCho ? [] : heard(app, n), seen = new Set(say.map(s => s.i)), sym = [...say, ...app.data.sym.map((s, i) => ({ ...s, i })).filter(s => !isCho && !seen.has(s.i) && norm(s.n + s.g + s.memo).includes(n))];
  // 내 처방은 이름·메모·혈 이름으로, 또는 같은 증상을 말하는 이름이면 찾는다
  const sets = isCho ? [] : store.get('sets', []).filter(s => norm(s.t + s.memo + s.items.map(x => app.P(x.c)?.n).join(' ')).includes(n) || say.length && heard(app, norm(s.t)).some(x => seen.has(x.i)) || norm(s.t).length > 1 && n.includes(norm(s.t)));
  return { pts: out.sort((a, b) => b[0] - a[0]).map(x => x[1]), sym, sets };
}
let q = '', g = '';
const symRow = (s, i, app) => `<li><button class="it" data-act="sym" data-i="${i}"><span class="tx"><b>${esc(s.n)}</b><small>${s.p.map(c => app.P(c).d).join(' · ')}</small></span>${I('next')}</button></li>`;
const setRows = (app, L) => `<div class="card"><ul class="list">${L.map(s => `<li style="display:flex;align-items:center"><button class="it" data-act="myset" data-id="${s.id}"><span class="tx"><b>${esc(s.t)}</b><small>${s.items.map(x => app.P(x.c)?.d).filter(Boolean).join(' · ')}</small></span></button><button class="ic" data-act="delset" data-id="${s.id}" aria-label="지우기">${I('trash')}</button></li>`).join('')}</ul></div>`;
function body(app) {
  if (q.trim()) { const r = search(app, q), P = r.pts.slice(0, 60); const hot = urgent(q) ? `<div class="alert hi">${I('warn')}<span>갑자기 생긴 가슴 통증, 마비, 말 어눌함, 심한 숨참은 침보다 <b>119·응급실이 먼저</b>예요.</span></div>` : ''; if (!P.length && !r.sym.length && !r.sets.length) return hot + `<p class="empty">찾는 혈이 없어요.<br>증상(두통, 소화가 안 돼요), 이름(족삼리), 초성(ㅈㅅㄹ), 번호(ST36)로 찾을 수 있어요.</p>`; return hot + (r.sets.length ? `<h2>내 처방</h2>${setRows(app, r.sets)}` : '') + (r.sym.length ? `<h2>이럴 때 쓰는 혈</h2><p class="sub" style="margin:0 0 .6rem">한의사를 위한 참고 목록이에요. 심하거나 오래가면 진료가 먼저예요.</p><div class="card"><ul class="list">${r.sym.map(s => symRow(s, s.i, app)).join('')}</ul></div>` : '') + (P.length ? `<h2>혈 ${r.pts.length}개</h2><div class="card"><ul class="list">${P.map(p => app.row(p.c)).join('')}</ul></div>` : ''); }
  const fav = store.get('fav', []).filter(c => app.P(c)), sets = store.get('sets', []), G = [...new Set(app.data.sym.map(s => s.g))]; g = g || G[0];
  return (sets.length ? `<h2>내 처방</h2>${setRows(app, sets)}` : '') + `<button class="btn" style="width:100%;margin-top:.8rem" data-act="page" data-p="write">${I('plus')}내 처방 글로 적어 넣기</button>` +
    `<h2>증상으로 찾기</h2><button class="btn" style="width:100%;margin-bottom:.8rem" data-act="page" data-p="symall">${I('info')}알아듣는 증상 ${app.data.sym.length}가지 모두 보기</button><div class="strip" style="margin:0 -1.1rem .6rem;padding-inline:1.1rem">${G.map(x => `<button class="chip" data-act="symg" data-g="${x}" aria-pressed="${x === g}">${x}</button>`).join('')}</div><div class="card"><ul class="list">${app.data.sym.map((s, i) => s.g === g ? symRow(s, i, app) : '').join('')}</ul></div>` +
    (fav.length ? `<h2>즐겨찾기</h2><div class="card"><ul class="list">${fav.map(c => app.row(c)).join('')}</ul></div>` : `<p class="sub">혈 설명에서 별을 누르면 즐겨찾기가 여기에 모여요.</p>`);
}
export default {
  pages: {
    symall: { tab: 'find', html: app => `<h1>알아듣는 증상 ${app.data.sym.length}가지</h1><p class="sub">‘찾기’에 말하듯 적으면 이 목록에서 찾아 줘요. 똑같이 적지 않아도 돼요. 폰 자판의 마이크로 말해도 돼요. 누르면 몸에서 혈이 보여요.</p>${[...new Set(app.data.sym.map(s => s.g))].map(g => `<h2>${g}</h2><div class="card"><ul class="list">${app.data.sym.map((s, i) => s.g === g ? `<li><button class="it" data-act="sym" data-i="${i}"><span class="tx"><b>${esc(s.n)}</b><span class="say">“${esc(s.x)}”</span><small>${s.p.map(c => app.P(c).d).join(' · ')}</small></span>${I('next')}</button></li>` : '').join('')}</ul></div>`).join('')}` },
    find: { tab: 'find', html: app => `<h1>찾기</h1><input class="inp" id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="두통, 소화가 안 돼요, 족삼리" value="${esc(q)}" aria-label="혈 이름이나 증상"><div id="res">${body(app)}</div>`, after(app, el) { const i = $('#q', el); i.addEventListener('input', () => { q = i.value; $('#res', el).innerHTML = body(app); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); }); } } },
  actions: {
    symg: (e, app) => { g = e.dataset.g; const s = e.parentElement.scrollLeft; $('#res').innerHTML = body(app); $('#res .strip').scrollLeft = s; },
    myset: (e, app) => { const s = store.get('sets', []).find(x => x.id === e.dataset.id); app.showSet({ t: s.t, d: '내 처방', memo: s.memo, items: s.items }); },
    delset: async (e, app) => { const { ask } = await import('../ui.js'); const s = store.get('sets', []); const x = s.find(v => v.id === e.dataset.id); if (await ask(`'${x.t}' 처방을 지울까요?`, '지우기', true)) { store.set('sets', s.filter(v => v !== x)); app.refresh(); } }
  }
};
