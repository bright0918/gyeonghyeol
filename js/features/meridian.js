// 경락 하나(또는 전체)를 몸에 보이고 혈 목록을 연다
import { esc } from '../ui.js';
import * as store from '../store.js';
const DESC = { LU: '가슴 위에서 시작해 팔 앞바깥을 지나 엄지손가락에서 끝나요.', LI: '집게손가락에서 시작해 팔 뒤바깥과 어깨를 지나 콧방울 옆에서 끝나요.', ST: '눈 아래에서 시작해 얼굴·가슴·배와 다리 앞을 지나 둘째 발가락에서 끝나요.', SP: '엄지발가락에서 시작해 다리 안쪽과 배를 지나 옆가슴에서 끝나요.', HT: '겨드랑이에서 시작해 팔 안쪽을 지나 새끼손가락에서 끝나요.', SI: '새끼손가락에서 시작해 팔 뒤안쪽과 견갑골을 지나 귀 앞에서 끝나요.', BL: '안쪽 눈구석에서 시작해 머리·등(두 줄)·다리 뒤를 지나 새끼발가락에서 끝나요.', KI: '발바닥에서 시작해 다리 안쪽과 배·가슴을 지나 쇄골 아래에서 끝나요.', PC: '가슴에서 시작해 팔 앞 가운데를 지나 가운뎃손가락에서 끝나요.', TE: '약손가락에서 시작해 팔 뒤 가운데와 어깨·귀 둘레를 지나 눈썹 끝에서 끝나요.', GB: '눈초리에서 시작해 옆머리·옆구리와 다리 바깥을 지나 넷째 발가락에서 끝나요.', LR: '엄지발가락에서 시작해 다리 안쪽을 지나 옆가슴에서 끝나요.', GV: '꼬리뼈에서 시작해 등과 머리 한가운데를 지나 윗입술 안쪽에서 끝나요.', CV: '회음에서 시작해 배와 가슴 한가운데를 지나 아랫입술 아래에서 끝나요.', EX: '정해진 경락에 들지 않지만 자주 쓰는 혈이에요.' };
export default {
  sheets: {
    mer: (() => {
      const f = (app, c, keep) => {
        const b = app.body, all = c === 'ALL'; b.sel = null; b.marks = []; b.setMeridians(all ? app.data.mer.map(m => m.c) : [c], all ? null : c);
        if (all) return `<div class="ph"><div class="nm"><b>모든 경락</b><span>14경락 361혈과 경외기혈</span></div></div><p class="sub">점을 누르면 혈 설명이 열려요. 가까이 키우면 이름이 보여요.</p>`;
        store.set('lastMer', c); const m = app.M(c), P = app.data.points.filter(p => p.m === c);
        return `<div class="ph"><div class="nm"><b class="dot" style="--c:${m.col}">${m.n}</b><span><span class="hj" style="font-size:1.05rem">${m.h}</span> · ${P.length}혈${m.e ? ` · ${m.e}(${{ 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' }[m.e]})` : ''}</span></div></div><p>${esc(DESC[c])}</p><ul class="list">${P.map(p => app.row(p.c)).join('')}</ul>`;
      };
      f.after = (app, el, c, keep) => { if (keep) return; const all = c === 'ALL'; if (all) app.snap = 'low'; else if (app.wasAll) app.snap = 'mid'; app.wasAll = all; setTimeout(() => all ? app.body.view('front') : app.body.fit(app.data.points.filter(p => p.m === c).map(p => p.c)), 0); };
      return f;
    })()
  },
  actions: { mer: (e, app) => app.nav({ tab: 'body', sheet: ['mer', e.dataset.m] }), allmer: (e, app) => app.nav({ tab: 'body', sheet: ['mer', 'ALL'] }) }
};
