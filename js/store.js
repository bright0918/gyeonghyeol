// 이 폰 안에만 저장한다(인터넷으로 보내지 않는다).
const K = 'gh.'; const mem = {};
export const get = (k, d) => { if (k in mem) return mem[k]; try { const v = localStorage.getItem(K + k); if (v == null) return d; try { return mem[k] = JSON.parse(v); } catch { localStorage.setItem(K + k + '.bad', v); return d; } } catch { return d; } };
let full = null; export const onFull = f => { full = f; };
export const set = (k, v) => { try { const s = JSON.stringify(v); localStorage.setItem(K + k, s); if (localStorage.getItem(K + k) !== s) throw 0; mem[k] = v; return true; } catch { mem[k] = v; full?.(); return false; } };
// 같은 앱을 두 창에서 열어도 서로의 기록을 덮어쓰지 않게 한다
export const onOther = f => addEventListener('storage', e => { if (e.key === null) for (const k in mem) delete mem[k]; else if (e.key.startsWith(K)) delete mem[e.key.slice(K.length)]; else return; f(); });
export const KEYS = ['fav', 'memo', 'rec', 'sets', 'cfg', 'quiz', 'recent'];
export const dump = () => ({ app: '경혈수첩', v: 1, at: new Date().toISOString(), data: Object.fromEntries(KEYS.map(k => [k, get(k, null)]).filter(x => x[1] != null)) });
const S = v => String(v ?? '').slice(0, 4000), ID = v => String(v ?? '').replace(/[^\w-]/g, '').slice(0, 40), IT = a => (Array.isArray(a) ? a : []).filter(x => /^[A-Z]{2}\d{1,2}$/.test(x?.c)).map(x => ({ c: x.c, k: ['bo', 'sa'].includes(x.k) ? x.k : 'on' }));
function clean(d) { // 백업 파일 속 이상한 값은 걸러 낸다
  const o = {}; if (Array.isArray(d.rec)) o.rec = d.rec.filter(r => r && ID(r.id) && +r.at).map(r => ({ id: ID(r.id), at: +r.at, who: S(r.who), cc: S(r.cc), items: IT(r.items), memo: S(r.memo), mt: +r.mt || 0 }));
  if (Array.isArray(d.sets)) o.sets = d.sets.filter(r => r && ID(r.id)).map(r => ({ id: ID(r.id), t: S(r.t), memo: S(r.memo), items: IT(r.items), mt: +r.mt || 0 }));
  if (Array.isArray(d.fav)) o.fav = d.fav.filter(c => /^[A-Z]{2}\d{1,2}$/.test(c)); if (d.memo && typeof d.memo === 'object') o.memo = Object.fromEntries(Object.entries(d.memo).filter(([c]) => /^[A-Z]{2}\d{1,2}$/.test(c)).map(([c, v]) => [c, S(v)])); return o;
}
export function restore(o) { // 합치기: 지금 있는 기록은 지우지 않는다
  if (o?.app !== '경혈수첩' || !o.data) throw new Error('이 앱의 백업 파일이 아니에요');
  const d = clean(o.data), un = (a = [], b = []) => { const m = new Map(); for (const x of [...a, ...b]) { const p = m.get(x.id); if (!p || (x.mt || 0) > (p.mt || 0)) m.set(x.id, x); } return [...m.values()]; };
  const empty = !get('rec', []).length; let ok = true; if (Array.isArray(d.rec)) ok = set('rec', un(get('rec', []), d.rec).sort((a, b) => b.at - a.at)); if (Array.isArray(d.sets)) set('sets', un(get('sets', []), d.sets));
  if (Array.isArray(d.fav)) set('fav', [...new Set([...get('fav', []), ...d.fav])]); if (d.memo) set('memo', { ...d.memo, ...get('memo', {}) });
  if (!ok) throw new Error('저장 공간이 모자라요'); if (empty) set('lastBackup', Date.now()); return (d.rec || []).length;
}
