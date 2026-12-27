// 혈 하나의 설명 + 여러 혈 묶음(사암침·증상·내 처방) 보기
import { esc, I, toast, $, risks } from '../ui.js';
import * as store from '../store.js';
const LN = { muscle: '#b5493f', artery: '#cf3227', vein: '#3f66b8', bone: '#a8977a', organ: '#8a5a4a', vessel: '#cf3227' };
const layerOf = (n, l) => l === 'vessel' ? (/정맥/.test(n) ? 'vein' : 'artery') : l;
const DEEP = { SP21: 1, GB22: 1, GB23: 1, HT1: 1 };
const LV = ['보통', '조심', '위험 높음'];
// 맨 위 한 줄 경고(누르면 자세한 주의로 내려간다)와 자세한 주의 카드
const headline = p => `<button class="cban v${p.lv}" data-act="care">${I('warn')}<span><b>${LV[p.lv]}</b>${esc(p.w || p.care.a.filter(x => x[2] !== '힘줄').map(x => x[1]).join(', ') || p.care.a[0][1])}</span>${I('down')}</button>`;
const care = (app, p) => { const k = p.care, cs = app.data.cs, li = L => `<ul>${L.map(i => `<li>${esc(cs[i])}</li>`).join('')}</ul>`; return `<section class="care v${p.lv}" id="care"><h3>${I('warn')}주의할 점<em>${LV[p.lv]}</em></h3><p class="ct">${esc(k.t)}</p><h4>다치기 쉬운 곳</h4><div class="cw">${k.a.map(([g, n, c]) => `<span class="cx" data-k="${c}"><b>${esc(g)}</b>${esc(n)}</span>`).join('')}</div>${k.h.length ? `<h4>놓을 때 지킬 것</h4>${li(k.h)}` : ''}${k.s.length ? `<div class="stop"><h4>이러면 멈추고</h4>${li(k.s)}</div>` : ''}<button class="btn" data-act="page" data-p="safe">모든 분에게 먼저 확인할 것</button></section>`; };
// 부항·뜸·사혈을 해도 되는지(자료/부항뜸사혈.txt). wp 1 = 임신부에게 셋 다 안 함, 2 = 뜸만 예외
const WG = ['할 수 있음', '조심', '안 함'];
const ways = (app, p) => { const x = /^(직접구|뜸 금지|뜸도 금지|사혈은|뜸을 많이|부항은 괜찮지만)/.test(p.care.x) ? '' : p.care.x; return `<section class="ways" id="ways"><h3>부항·뜸·사혈</h3>${['부항', '뜸', '사혈'].map((n, i) => { const [g, t] = p.way[i]; return `<div class="way g${g}"><b>${n}</b><em>${WG[g]}</em><p>${esc(app.data.cs[t])}</p></div>`; }).join('')}${p.wp ? `<p class="wn"><b>임신부에게는 ${p.wp === 2 ? '부항과 사혈을 하지 않아요. 뜸은 산부인과에서 확인받은 뒤에만 해요.' : '셋 다 하지 않아요.'}</b></p>` : ''}${p.wn.map(i => `<p class="wn">${esc(app.data.cs[i])}</p>`).join('')}${x ? `<p class="wn">${esc(x)}</p>` : ''}<p class="wn sub">뜸은 살에 직접 태우지 않는 간접구가 기준이에요. 피를 묽게 하는 약을 먹거나 피가 잘 안 멎는 분에게는 사혈하지 않아요.</p><button class="btn" style="width:100%;margin-top:.8rem" data-act="page" data-p="wsafe">부항·뜸·사혈 전에 확인할 것</button></section>`; };
export const kinds = { bo: '보', sa: '사', on: '평' };
export default {
  sheets: {
    point: Object.assign((app, c, keep) => {
      const p = app.P(c), m = app.M(p.m), b = app.body, L = app.data.points.filter(q => q.m === p.m), i = L.indexOf(p), fav = store.get('fav', []).includes(c), memo = store.get('memo', {})[c] || '';
      if (!keep) { b.marks = []; b.sel = c; b.setMeridians([p.m], p.m); if (b.hl) b.clearStruct(); }
      const sa = app.data.saam.flatMap(s => Object.entries(s.g).flatMap(([g, v]) => v.bo.includes(c) || v.sa.includes(c) ? [{ m: s.m, g, k: v.bo.includes(c) ? '보' : '사' }] : [])).filter(x => x.g === '정격' || x.g === '승격'), sy = app.data.sym.map((s, j) => [s, j]).filter(([s]) => s.p.includes(c));
      return `<div class="ph">${app.hj(p)}<div class="nm"><b>${esc(p.n)}</b><span class="dot" style="--c:${m.col}">${p.m === 'EX' ? '' : c + '&ensp;'}${m.n}</span></div><button class="star" data-act="fav" data-c="${c}" aria-pressed="${fav}" aria-label="즐겨찾기">${I('star')}</button></div>
      ${headline(p)}
      <div class="row"><button class="btn ${app.has(c) ? '' : 'pri'}" data-act="pick" data-c="${c}">${app.has(c) ? '담음 · 빼기' : I('plus') + '담기'}</button>${p.R.length ? '<button class="btn" data-act="flip" data-c="' + c + '">반대쪽 보기</button>' : ''}</div>
      <dl><div><dt>위치</dt><dd>${esc(p.loc)}</dd></div><div><dt>찾는 법</dt><dd>${esc(p.how)}</dd></div><div><dt>침법</dt><dd>${esc(p.dep)}</dd></div><div><dt>주치</dt><dd>${p.ind.map(esc).join(', ')}</dd></div></dl>
      ${ways(app, p)}
      ${care(app, p)}<dl>
      ${p.t.length ? `<div><dt>특정혈</dt><dd class="tags" style="margin-top:.35rem">${p.t.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</dd></div>` : ''}
      ${p.near.length ? `<div><dt>바늘 길 둘레 구조 · 누르면 몸에서 보여요</dt><dd class="tags" style="margin-top:.35rem">${p.near.map(n => { const [l, nm] = app.data.names[n], k = layerOf(nm, l); return `<button class="tag dot" style="--c:${LN[k]}" data-act="near" data-l="${k}" data-n="${esc(nm)}">${esc(nm)}</button>`; }).join('')}</dd></div>` : ''}
      ${sa.length ? `<div><dt>사암침에서</dt><dd class="tags" style="margin-top:.35rem">${sa.map(x => `<button class="tag" data-act="saam" data-m="${x.m}" data-g="${x.g}">${app.M(x.m).s}${x.g} ${x.k}</button>`).join('')}</dd></div>` : ''}
      ${sy.length ? `<div><dt>함께 쓰는 증상</dt><dd class="tags" style="margin-top:.35rem">${sy.map(([s, j]) => `<button class="tag" data-act="sym" data-i="${j}">${esc(s.n)}</button>`).join('')}</dd></div>` : ''}
      <div><dt><label for="memo">내 메모</label></dt><dd><textarea class="inp" id="memo" placeholder="나만의 취혈법, 경험을 적어 두세요">${esc(memo)}</textarea></dd></div></dl>
      ${DEEP[c] ? '<p class="sub">이 3D 몸은 팔이 옆구리에 붙어 있어 이 혈이 팔 안쪽에 가려져요. 실제로는 팔을 들고 찾으세요.</p>' : ''}
      <div class="row">${i > 0 ? `<button class="btn" data-act="open" data-c="${L[i - 1].c}">${I('back')}${esc(L[i - 1].n)}</button>` : ''}${i < L.length - 1 ? `<button class="btn" data-act="open" data-c="${L[i + 1].c}">${esc(L[i + 1].n)}${I('next')}</button>` : ''}</div>
      <div class="row"><button class="btn" data-act="mer" data-m="${p.m}">${m.n} 목록</button></div>`;
    }, { after(app, el, c, keep) { if (!keep) { if (app.snap === 'high' || app.snap === 'low') app.snap = 'mid'; app.wasAll = false; setTimeout(() => app.body.focus(c), 0); } $('#memo', el).addEventListener('change', e => { const m = store.get('memo', {}), v = e.target.value.trim(); if (v) m[c] = v; else delete m[c]; store.set('memo', m); toast('메모를 저장했어요'); }); } }),

    // s = {t:제목, d:설명, items:[{c,k}], memo, key}
    set: Object.assign((app, s, keep) => {
      const b = app.body; if (!keep) { b.sel = null; b.marks = s.items; b.setMeridians([], null); }
      return `<div class="ph"><div class="nm"><b>${esc(s.t)}</b><span>${esc(s.d || '')}</span></div></div>${s.memo ? `<div class="alert">${I('info')}<span>${esc(s.memo)}</span></div>` : ''}${risks(app, s.items.map(x => x.c))}
      <ul class="list" style="margin-top:.6rem">${s.items.map(x => app.row(x.c, { k: x.k })).join('')}</ul>${s.why ? `<p class="sub">${esc(s.why)}</p>` : ''}
      <div class="row"><button class="btn pri" data-act="putset">${I('plus')}모두 담기</button><button class="btn" data-act="fitset">몸 전체 보기</button></div>`;
    }, { after(app, el, s, keep) { if (!keep) { if (app.snap !== 'mid') app.snap = 'mid'; app.wasAll = false; setTimeout(() => app.body.fit(s.items.map(x => x.c)), 0); } } })
  },
  actions: {
    fav: (e, app) => { let f = store.get('fav', []); const c = e.dataset.c; f = f.includes(c) ? f.filter(x => x !== c) : [c, ...f]; store.set('fav', f); app.refresh(); toast(f.includes(c) ? '즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요'); },
    care: (e, app) => { if (app.snap !== 'high') app.setSnap('high'); $('#care').scrollIntoView({ block: 'start' }); setTimeout(() => $('#care')?.scrollIntoView({ block: 'start' }), 280); },
    pick: (e, app) => { const c = e.dataset.c; if (app.has(c)) app.drop(c); else { app.put(c); toast(`${app.P(c).n}을 담았어요`.replace(/(.)을 /, (m, a) => a + ((a.charCodeAt(0) - 44032) % 28 ? '을 ' : '를 '))); } app.refresh(); },
    flip: (e, app) => { const b = app.body; if (b.side !== 'both') b.setSide(b.side === 'L' ? 'R' : 'L'); else { const q = b.pick1(e.dataset.c), o = b.pts.find(x => x.p === q.p && x.s !== q.s); const s = b.side; b.side = o.s; b.focus(e.dataset.c); b.side = s; return; } b.focus(e.dataset.c); },
    near: (e, app) => { const b = app.body, c = app.st.sheet[1], q = b.pick1(c); if (b.hlName === e.dataset.n) { b.restore(); b.clearStruct(); app.refresh(); return; } b.showStruct(e.dataset.l, e.dataset.n, q?.s === 'M' ? '' : q?.s).then(() => app.refresh()).catch(() => toast('불러오지 못했어요')); },
    sym: (e, app) => { const s = app.data.sym[+e.dataset.i]; app.showSet({ t: s.n, d: s.g, memo: s.memo, items: s.p.map(c => ({ c, k: 'on' })) }); },
    putset: (e, app) => { const n = app.put(app.st.sheet[1].items); toast(n ? `${n}혈을 담았어요` : '이미 다 담겨 있어요'); },
    fitset: (e, app) => app.body.fit(app.st.sheet[1].items.map(x => x.c))
  }
};
