export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  body: '<circle cx="12" cy="4.6" r="2.4"/><path d="M12 7.5v7M6 10l6-1.6L18 10M12 14.5 8.8 21M12 14.5l3.2 6.5"/>', find: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  saam: '<path d="M12 3.5 20 9.4l-3 9.4H7L4 9.4z"/><circle cx="12" cy="11.8" r="2.2"/>', rec: '<path d="M6 3.5h9l3.5 3.5v13.5H6zM9 11h6M9 14.5h6M9 7.5h3"/>', more: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>', warn: '<path d="M12 4 21 19.5H3zM12 10v4.4M12 17v.1"/>', timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 3h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', layer: '<path d="m12 3.5 8.5 4.6L12 12.700 3.500 8.100zM4 12.500l8 4.300 8-4.300M4 16.400l8 4.300 8-4.300"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="m5 9 7 7 7-7"/>', next: '<path d="m9 5 7 7-7 7"/>',
  quiz: '<path d="M9 9.200a3 3 0 1 1 4.400 2.700c-1 .5-1.400 1.100-1.400 2.100M12 17.500v.1"/><circle cx="12" cy="12" r="9"/>', table: '<path d="M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14"/>', ruler: '<path d="M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>', trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.600v.1"/>', save: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>'
};
export const I = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
let tt; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
// 창이 떠 있을 때 뒤로 가기를 누르면 창만 닫힌다
let openModal = null, closing = null; export const swallow = () => { if (!closing) return false; const f = closing; closing = null; f(); return true; }; export const closeModal = wait => { if (!openModal) return false; const f = openModal; openModal = null; f(wait); return true; };
export function modal(html, on, onClose) {
  const m = $('#modal'); if (openModal) closeModal(); else history.pushState({ ...history.state, modal: 1 }, ''); m.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  openModal = wait => { m.hidden = true; m.innerHTML = ''; m.onclick = null; if (wait) { closing = () => onClose?.(); history.back(); } else onClose?.(); }; const close = () => closeModal(true);
  m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) return close(); on?.(e, close); }; return close;
}
export const ask = (msg, yes, danger) => new Promise(r => { let v = false; modal(`<h3>${esc(msg)}</h3><div class="row"><button class="btn" data-close>취소</button><button class="btn ${danger ? 'dan' : 'pri'}" data-y>${esc(yes)}</button></div>`, (e, close) => { if (e.target.closest('[data-y]')) { v = true; close(); } }, () => r(v)); });
export const day = t => { const d = new Date(t), w = '일월화수목금토'[d.getDay()]; return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()} (${w})`; };
// 고른 혈들의 위험을 갈래별로 묶어 보여 준다
export const risks = (app, codes) => { const g = {}; for (const c of new Set(codes)) for (const r of app.P(c)?.r || []) (g[r] ??= []).push(app.P(c).d); const e = Object.entries(g).filter(([k]) => k !== '임신부 주의' || !g['임신부 금침']); return e.length ? `<div class="alert hi">${I('warn')}<span>${e.map(([k, v]) => `${k}: ${esc(v.join(', '))}`).join('<br>')}</span></div>` : ''; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
