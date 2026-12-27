// 사암침 12경락 × 정격·승격·한격·열격
import { esc } from '../ui.js';
const HJ = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
const WHY = {
  정격: (s, n) => `허증에 쓴다. ${n}(${HJ[s.e]})을 낳는 ${HJ[s.r.mo]}을 보하고, 누르는 ${HJ[s.r.gwan]}을 사한다.`,
  승격: (s, n) => `실증에 쓴다. ${n}(${HJ[s.e]})을 누르는 ${HJ[s.r.gwan]}을 보하고, ${n}이 낳는 ${HJ[s.r.ja]}을 사한다.`,
  한격: () => '열증에 쓴다. 水를 보하고 火를 사한다(보수사화).', 열격: () => '한증에 쓴다. 火를 보하고 水를 사한다(보화사수).'
};
export function saamSet(app, m, g) {
  const s = app.data.saam.find(x => x.m === m), v = s.g[g], n = app.M(m).s; const one = v.bo.length + v.sa.length < 4;
  return { t: `${n}${g}`, d: app.M(m).n, items: [...v.bo.map(c => ({ c, k: 'bo' })), ...v.sa.map(c => ({ c, k: 'sa' }))], why: WHY[g](s, n) + (one ? ' 본경의 혈과 겹쳐 세 혈이다.' : ''), memo: g === '한격' || g === '열격' ? '한격·열격은 책마다 혈 구성이 달라요. 여기는 가장 널리 쓰는 水·火 원리를 따랐어요.' : '' };
}
export default {
  pages: { saam: { tab: 'saam', html: app => `<h1>사암침</h1><p class="sub">처방을 누르면 보할 혈(파랑)과 사할 혈(빨강)이 몸에 나타나요.</p>${app.data.saam.map(s => `<div class="saam"><b><span class="dot" style="--c:${app.M(s.m).col}">${app.M(s.m).s}</span><small>${HJ[s.e]}</small></b>${['정격', '승격', '한격', '열격'].map((g, i) => `<button class="${i < 2 ? 'm' : ''}" data-act="saam" data-m="${s.m}" data-g="${g}" aria-label="${app.M(s.m).s}${g}">${g}</button>`).join('')}</div>`).join('')}<div class="card pad sub" style="margin-top:1.2rem">정격은 허증, 승격은 실증, 한격은 열증, 열격은 한증에 써요.<br>한격·열격은 문헌마다 다르니 쓰시는 방법과 다르면 <b>담기 → 내 처방으로 저장</b>으로 바꿔 두세요.</div>` } },
  actions: { saam: (e, app) => app.showSet(saamSet(app, e.dataset.m, e.dataset.g)) }
};
