// 손으로 적어 둔 처방을 글로 옮겨 넣기. 한 줄에 하나씩  "두통: 합곡, 태충, 풍지 / 메모"
import { esc, I, $, toast, uid } from '../ui.js';
import * as store from '../store.js';
const ALIAS = { 인중: ['GV26'], 절골: ['GB39'], 낙침: ['EX14'], 외노궁: ['EX14'], 단중: ['CV17'], 사관: ['LI4', 'LR3'], 삼리: ['ST36'], 백로: ['GV14'] };
// 혈 하나를 알아듣는다 → { c:[코드], k } 또는 { many:[혈] } 또는 { no:true }
function one(app, w) {
  const m = w.match(/^(.*?)\s*(?:\((보|사|평)\)|([+-]))$/), k = m ? { 보: 'bo', 사: 'sa', 평: 'on', '+': 'bo', '-': 'sa' }[m[2] || m[3]] : 'on', x = (m ? m[1] : w).trim(), P = app.data.points;
  const code = P.find(p => p.c === x.toUpperCase().replace(/[\s-]/g, '')) || P.find(p => p.h === x || p.d === x); if (code) return { c: [code.c], k };
  for (const y of [x, x.replace(/혈$/, '')]) { const hit = P.filter(p => p.n.replace(/\(.*/, '') === y); if (hit.length > 1) return { many: hit }; if (hit.length) return { c: [hit[0].c], k }; if (ALIAS[y]) return { c: ALIAS[y], k }; }
  return { no: true };
}
export function parse(app, text) {
  return text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.search(/[:：=]/); if (i < 1) return { t: l, bad: '이름 뒤에 : 를 찍고 혈을 적어 주세요' };
    const rest = l.slice(i + 1), j = rest.indexOf('/'), memo = j < 0 ? '' : rest.slice(j + 1).trim(), items = [], no = [], many = [];
    for (const w of (j < 0 ? rest : rest.slice(0, j)).split(/[,，·、\s]+(?!\()/).map(x => x.trim()).filter(Boolean)) { const r = one(app, w); if (r.no) no.push(w); else if (r.many) many.push({ w, L: r.many }); else for (const c of r.c) if (!items.some(x => x.c === c)) items.push({ c, k: r.k }); }
    return { t: l.slice(0, i).trim(), items, memo, no, many };
  });
}
const view = (app, R) => R.map((r, i) => `<div class="card pad" style="margin-bottom:.7rem"><b>${esc(r.t)}</b>${r.bad ? `<div class="sub" style="color:var(--sa)">${r.bad}</div>` : `<div>${r.items.map(x => esc(app.P(x.c).d) + ({ bo: '(보)', sa: '(사)' }[x.k] || '')).join(' · ') || '<span class="sub">아직 알아들은 혈이 없어요</span>'}</div>${r.memo ? `<div class="sub">${esc(r.memo)}</div>` : ''}${r.many.map(m => `<p style="margin:.5rem 0 .3rem">‘${esc(m.w)}’은 두 개예요. 어느 쪽인가요?</p><div class="row" style="margin:0">${m.L.map(p => `<button class="btn" data-act="wpick" data-l="${i}" data-w="${esc(m.w)}" data-c="${p.c}">${esc(p.h)} ${p.c}</button>`).join('')}</div>`).join('')}${r.no.length ? `<div class="sub" style="color:var(--sa)">못 알아들은 말: ${esc(r.no.join(', '))} — 저장하면 메모에 남겨요</div>` : ''}`}</div>`).join('');
export default {
  pages: { write: { tab: 'find', html: app => `<h1>처방 적어 넣기</h1><p class="sub">한 줄에 처방 하나씩 적어요. 이름 뒤에 <b>:</b> 를 찍고 혈을 적고, 메모는 <b>/</b> 뒤에 적어요. 보사는 합곡(보), 태충(사)처럼요.</p><textarea class="inp" id="wt" style="min-height:11rem" placeholder="두통: 합곡, 태충, 풍지&#10;체했을 때: 중완 족삼리 내관 / 급하면 소상 사혈">${esc(store.get('write', ''))}</textarea><div id="wv" style="margin-top:1rem">${view(app, parse(app, store.get('write', '')))}</div><button class="btn pri" style="width:100%" data-act="wsave">${I('save')}내 처방에 저장</button>`,
    after(app, el) { $('#wt', el).addEventListener('input', e => { store.set('write', e.target.value); $('#wv', el).innerHTML = view(app, parse(app, e.target.value)); }); } } },
  actions: {
    // 이름이 같은 혈은 고른 쪽 번호로 글을 바꿔 준다
    wpick: (e, app) => { const t = $('#wt'); let n = -1; t.value = t.value.split('\n').map(l => { if (l.trim()) n++; const i = l.search(/[:：=]/); return n === +e.dataset.l && i > 0 && l.trim() ? l.slice(0, i + 1) + l.slice(i + 1).replace(e.dataset.w, e.dataset.c) : l; }).join('\n'); t.dispatchEvent(new Event('input')); },
    wsave: (e, app) => {
      const R = parse(app, $('#wt').value), ok = R.filter(r => !r.bad && r.items.length && !r.many.length), left = R.filter(r => !ok.includes(r)); if (!ok.length) return toast('저장할 처방이 아직 없어요');
      if (!store.set('sets', [...ok.map(r => ({ id: uid(), t: r.t, memo: [r.memo, r.no.length ? `못 찾은 혈: ${r.no.join(', ')}` : ''].filter(Boolean).join(' · '), items: r.items, mt: Date.now() })), ...store.get('sets', [])])) return;
      const keep = new Set(left.map(r => r.t)); store.set('write', $('#wt').value.split('\n').filter(l => { const i = l.search(/[:：=]/); return l.trim() && keep.has((i > 0 ? l.slice(0, i) : l).trim()); }).join('\n'));
      toast(`처방 ${ok.length}개를 저장했어요${left.length ? `. ${left.length}개는 더 고쳐 주세요` : ''}`); if (left.length) app.refresh(); else app.nav({ tab: 'find', page: 'find' }, true);
    }
  }
};
