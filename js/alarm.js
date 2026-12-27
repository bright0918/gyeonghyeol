// 화면이 꺼져도 울리는 알람.
// 폰은 화면이 꺼지면 웹앱의 시계를 늦추거나 멈춘다. 그래서 "정한 시간만큼 조용하다가 울리는" 소리 파일을 통째로 만들어
// 음악처럼 틀어 둔다. 알람이 소리 안에 들어 있어 시계가 멈춰도 제때 울린다.
const SR = 4000, AGAIN = [0, 60, 120]; let el, url = '', t0 = 0, want = false, sig = '', first = 0;
export const st = { on: false, cut: false, bad: false };   // on 틀어져 있음 · cut 다른 소리에 끊김 · bad 이 브라우저에서는 안 됨
// marks: 울릴 때(초) · total: 전체 길이(초)
export function wav(marks, total) {
  const n = Math.ceil(total * SR), b = new ArrayBuffer(44 + n * 2), v = new DataView(b), a = new Int16Array(b, 44), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
  const P = 160; for (let i = 0; i < P; i++) a[i] = Math.round(40 * Math.sin(i / P * 2 * Math.PI)); for (let k = P; k < n; k *= 2) a.copyWithin(k, 0, Math.min(k, n - k));   // 귀에는 안 들리는 아주 작은 25Hz: 아무 소리도 없으면 폰이 재생을 끊을 수 있다
  for (const m of marks) for (let r = 0; r < 6; r++) for (const d of [0, .3, .6]) { const f = d === .6 ? 1175 : 880, i0 = Math.round((m + r * 2.2 + d) * SR), L = Math.round(.24 * SR); for (let i = 0; i < L && i0 + i < n; i++) if (i0 + i >= 0) { const t = i / SR, e = Math.min(1, i / 60, (L - i) / 200); a[i0 + i] = Math.max(-32000, Math.min(32000, 30000 * e * (Math.sin(2 * Math.PI * f * t) * .75 + Math.sin(4 * Math.PI * f * t) * .3))); } }
  return new Blob([b], { type: 'audio/wav' });
}
const at = () => (Date.now() - t0) / 1000;
// 소리가 잠깐 끊겼다 이어지면(전화 등) 실제 시각에 다시 맞춘다
export function sync() { if (!el || !want) return; if (!el.paused && Math.abs(el.currentTime - at()) > 1.2 && at() < el.duration) el.currentTime = at(); }
function build(ends, sound) {
  const now = Date.now(), m = ends.flatMap(e => AGAIN.map(d => (e - now) / 1000 + d)).filter(x => x > -.5); if (!m.length) return false;
  if (url) URL.revokeObjectURL(url); t0 = now; url = URL.createObjectURL(wav(sound ? m : [], Math.max(...m) + 16)); el.src = url; return true;
}
// 타이머가 바뀔 때마다 부른다. 꼭 손가락으로 누른 순간에 불러야 폰이 소리를 허락한다
export async function set(ends, sound = true, title = '유침 타이머') {
  const s = ends.join() + sound; if (s === sig && st.on && !st.cut) return; sig = s;
  if (!el) { el = new Audio(); el.preload = 'auto'; el.addEventListener('pause', () => { if (want && !el.ended) { st.on = false; st.cut = true; } }); el.addEventListener('playing', () => { st.on = true; st.cut = st.bad = false; sync(); }); el.addEventListener('ended', () => { st.on = false; }); el.addEventListener('timeupdate', () => dispatchEvent(new Event('gh-tick'))); }
  want = false; if (!ends.length || !build(ends, sound)) return stop(); want = true;
  try {
    await el.play(); const M = navigator.mediaSession;
    if (M) { M.metadata = new MediaMetadata({ title, artist: '경혈수첩 · 시간이 되면 울려요', artwork: [{ src: new URL('icons/icon-192.png', document.baseURI).href, sizes: '192x192', type: 'image/png' }] }); for (const k of ['seekto', 'seekforward', 'seekbackward', 'previoustrack', 'nexttrack']) try { M.setActionHandler(k, null); } catch { } M.setActionHandler('play', () => { el.currentTime = at(); el.play(); }); M.setActionHandler('pause', () => { el.currentTime = at(); el.play(); }); }
  } catch (e) { if (e.name !== 'AbortError') { st.on = false; if (e.name === 'NotAllowedError') st.cut = true; else st.bad = true; } }
}
export function stop() { want = false; st.on = st.cut = false; sig = ''; if (el) { el.pause(); el.removeAttribute('src'); el.load(); } if (url) { URL.revokeObjectURL(url); url = ''; } if (navigator.mediaSession) navigator.mediaSession.metadata = null; }
export const info = () => ({ ...st, t: el?.currentTime, d: el?.duration, want: at(), paused: el?.paused });
let one; export const sample = () => { one ??= new Audio(URL.createObjectURL(wav([0.05], 4.6))); one.currentTime = 0; return one.play(); };
// 폰 알림: 진동과 함께 잠금 화면에 뜬다
export const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator && window.top === window;
export const askNotify = async () => { try { if (canNotify() && Notification.permission === 'default') await Notification.requestPermission(); } catch { } };
export async function notify(body) { try { if (!canNotify() || Notification.permission !== 'granted') return; const r = await navigator.serviceWorker.getRegistration(); await r?.showNotification('발침할 시간이에요', { body, tag: 'gh-timer', renotify: true, requireInteraction: true, vibrate: [500, 200, 500, 200, 500, 200, 900], icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); } catch { } }
export async function clearNotify() { try { const r = await navigator.serviceWorker?.getRegistration(); for (const n of await r?.getNotifications({ tag: 'gh-timer' }) || []) n.close(); } catch { } }
