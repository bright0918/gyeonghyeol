// 부항·뜸·사혈: 처음에는 단추 세 개만 보이고, 누른 것만 이유와 확인할 것이 펼쳐진다. 혈마다의 내용은 자료/부항뜸사혈.txt
import { esc, $ } from '../ui.js';
// 앞의 세 줄이 혈 화면에 바로 나온다. 중요한 것을 앞에 둔다
export const PRE = {
  '셋 다 하지 않아요': ['상처, 염증, 물집, 습진, 심하게 탄 피부, 멍울, 수술 자국 위', '원인을 모르게 붓거나 뜨거운 곳, 부러지거나 삔 직후', '열이 높거나, 굶었거나, 몹시 지쳤거나, 술을 마신 상태', '항암 치료를 받는 중이면 담당 의사와 먼저 상의해요.'],
  '부항': ['<b>5분</b>쯤, 약하게. 마르거나 나이 든 분은 더 짧게 해요.', '피를 묽게 하는 약을 먹거나 멍이 쉽게 들면 하지 않아요.', '아프거나 물집이 잡히려 하면 바로 떼요.', '자국이 없어지기 전에는 같은 자리에 다시 하지 않아요.', '뗄 때는 당기지 말고 옆을 눌러 공기를 넣어요.', '흉이 크게 지는 피부(켈로이드), 건선이 있으면 하지 않아요.'],
  '뜸': ['뜨거움을 잘 못 느끼는 분(당뇨, 마비, 술, 졸음)에게는 하지 않아요.', '혼자 두지 않고, 뜨겁다고 하면 바로 치워요.', '<b>산소를 쓰는 분 곁에서는 절대 불을 쓰지 않아요.</b> 불이 크게 나요.', '재가 떨어지지 않게 받쳐요.', '창문을 열어요. 천식이 있으면 연기 나는 뜸을 피해요.', '데면 흐르는 찬물에 20분. 물집은 터뜨리지 말고, 크거나 얼굴·손발이면 병원에 가요.'],
  '사혈': ['<b>피를 묽게 하는 약, 피가 안 멎는 병, 심한 빈혈, 임신</b>이면 하지 않아요.', '장갑을 끼고 피부를 소독해요. 사혈침은 <b>한 번 쓰고 버리고</b>, 피가 닿은 부항컵도 다른 사람에게 다시 쓰지 않아요.', '살갗만 얕게. 한 번에 여러 곳을 많이 빼지 않아요.', '뛰는 맥은 찌르지 않아요. <b>피가 뿜듯이 나오면</b> 동맥이니 세게 누르고 119를 불러요.', '끝나면 멎을 때까지 누르고, 10분 넘게 안 멎으면 병원에 가요.', '얼굴이 창백하거나 식은땀이 나면 멈추고 눕혀 다리를 올려요.']
};
const N = ['부항', '뜸', '사혈'], G = ['할 수 있음', '조심', '안 함']; let open = '';   // 펼친 것: '혈 번호|순서'
const no = (p, i) => p.wp === 1 ? '임신부에게는 하지 않아요.' : p.wp === 2 ? (i === 1 ? '임신부는 산부인과에서 확인받은 뒤에만 해요.' : '임신부에게는 하지 않아요.') : '';
function detail(app, p, i) {
  const [g, t] = p.way[i], cs = app.data.cs, why = `<p class="wt">${esc(cs[t])}</p>`; if (g === 2) return why;
  const L = [no(p, i), p.wn.length ? cs[p.wn[i]] : ''].filter(Boolean);
  return why + (L.length ? `<div class="wx">${L.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '') + `<h4>${N[i]} 전에 확인할 것</h4><ul>${PRE[N[i]].slice(0, 3).map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" data-act="page" data-p="wsafe">모두 보기</button>`;
}
const inner = (app, p) => { const k = N.findIndex((_, i) => open === p.c + '|' + i); return `<div class="wbs">${N.map((n, i) => `<button class="wb g${p.way[i][0]}" data-act="way" data-i="${i}" aria-expanded="${i === k}"><b>${n}</b><em>${G[p.way[i][0]]}</em></button>`).join('')}</div>${k < 0 ? '' : `<div class="wd">${detail(app, p, k)}</div>`}`; };
export const ways = (app, p) => `<section class="ways" id="ways">${inner(app, p)}</section>`;
export default { actions: { way: (e, app) => { const p = app.P(app.st.sheet[1]), k = p.c + '|' + e.dataset.i; open = open === k ? '' : k; $('#ways').innerHTML = inner(app, p); $(`#ways [data-i="${e.dataset.i}"]`)?.focus({ preventScroll: true }); } } };
