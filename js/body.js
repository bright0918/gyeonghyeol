// 3D 몸. 화면에 그리는 일만 한다(무엇을 보여 줄지는 app.js와 features가 정한다).
import * as T from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';

const X = p => new T.Vector3(p[0], p[2], -p[1]);           // 자료 좌표(mm) → 화면 좌표
const BO = '#2563a8', SA = '#c2412d';
const LAYER = { bone: ['bone'], muscle: ['muscle'], vessel: ['artery', 'vein'], organ: ['organ'] };
const COL = { bone: '#e9dec8', muscle: '#b5493f', artery: '#cf3227', vein: '#3f66b8', organ: '#a8584f' };
const ORG = { 간: '#8a3b2e', '콩팥(신장)': '#9a4a44', '지라(비장)': '#7a3c56', '위(위장)': '#d08a78', 방광: '#d9b56a', '쓸개(담낭)': '#5f8f4a', 심장: '#b03038', 기관: '#cfd6d4' };

export class Body {
  constructor(canvas, labels) {
    this.canvas = canvas; this.labels = labels;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.s = new T.Scene();
    this.cam = new T.PerspectiveCamera(28, 1, 20, 9000);
    this.s.add(new T.HemisphereLight('#ffffff', '#b9b2a4', 1.75));
    const key = new T.DirectionalLight('#fff4e6', 1.7); key.position.set(-.55, .7, 1); this.cam.add(key);
    const fill = new T.DirectionalLight('#dfeaf5', .55); fill.position.set(1, -.1, .4); this.cam.add(fill);
    this.s.add(this.cam);
    this.c = new OrbitControls(this.cam, canvas);
    Object.assign(this.c, { enableDamping: true, dampingFactor: .12, rotateSpeed: .75, minDistance: 150, maxDistance: 6200, zoomSpeed: 1.1 });
    this.c.addEventListener('change', () => this.dirty());
    this.c.addEventListener('start', () => { this.anim = null; });
    this.active = new Set(); this.main = null; this.sel = null; this.marks = []; this.side = 'both';
    this.skinMode = 'on'; this.on = { bone: false, muscle: false, vessel: false, organ: false };
    this.showLabels = true; this.showRuler = false; this.quiz = null; this.ins = { t: 0, b: 0 };
    this.parts = {}; this.lineCache = {}; this.pool = []; this.shown = []; this.rulerL = [];
    this.handlers = {}; this.tapInit(); canvas.addEventListener('webglcontextrestored', () => { this.sync(); setTimeout(() => this.dirty(), 50); });
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  }
  onPick(h) { this.handlers = h; }

  async load(data, base = 'data/') {
    this.data = data; this.by = new Map(data.points.map(p => [p.c, p]));
    this.color = Object.fromEntries(data.mer.map(m => [m.c, m.col]));
    this.base = base;
    const st17 = this.by.get('ST17').L[0]; this.nip = [st17[0], st17[2]];
    const [skin, tint, paint] = await Promise.all([this.bin('skin'), fetch(base + 'tint.bin').then(r => r.arrayBuffer()), new T.TextureLoader().loadAsync(base + 'paint.webp')]);
    Object.assign(paint, { flipY: false, anisotropy: Math.min(8, this.r.capabilities.getMaxAnisotropy()), generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.buildSkin(skin, new Uint8Array(tint), paint); this.buildPoints(); this.resize(); this.view('front', true); this.dirty();
  }
  async bin(n) {
    const r = await fetch(this.base + n + '.bin'); if (!r.ok) throw new Error(n);
    const b = await r.arrayBuffer(), L = new DataView(b).getUint32(4, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, L))), o = 8 + L;
    let nv = 0, ni = 0; head.forEach(h => { nv += h.v[1]; ni += h.i[1]; });
    const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni); let pv = 0, pi = 0;
    for (const h of head) {
      const q = new Uint16Array(b, o + h.v[0], h.v[1] * 3), k = h.e / 65535;
      for (let i = 0; i < h.v[1]; i++) {
        pos[(pv + i) * 3] = h.o[0] + q[i * 3] * k; pos[(pv + i) * 3 + 1] = h.o[2] + q[i * 3 + 2] * k; pos[(pv + i) * 3 + 2] = -(h.o[1] + q[i * 3 + 1] * k);
      }
      const A = h.w === 4 ? Uint32Array : Uint16Array, t = new A(b, o + h.i[0], h.i[1]);
      for (let i = 0; i < t.length; i++) idx[pi + i] = t[i] + pv;
      h.fs = pi / 3; h.fn = h.i[1] / 3; h.vs = pv; pv += h.v[1]; pi += h.i[1];
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
    return { head, g };
  }
  buildSkin({ head, g }, tint, paint) {
    const n = g.attributes.position.count, col = new Float32Array(n * 3), pm = new Float32Array(n), c = new T.Color();
    const PART = { 피부: '#e8c1a4', '귀(귓바퀴)': '#e6b89b', 속옷: '#7f949b', 손발톱: '#f1cfc1', 입안: '#4a1f1b' }, lash = new T.Color('#2a1c17'), lip = new T.Color('#c67f74'), half = tint.length / 2;   // tint: 앞 절반은 속눈썹, 뒤 절반은 입술
    for (const h of head) for (let i = 0; i < h.v[1]; i++) {
      const k = h.vs + i; c.set(PART[h.n] || PART.피부); if (h.n === '피부') { pm[k] = 1; if (tint[half + i]) c.lerp(lip, tint[half + i] / 255 * .8); if (tint[i]) c.lerp(lash, tint[i] / 255 * .85); }
      col.set([c.r, c.g, c.b], k * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('pm', new T.BufferAttribute(pm, 1));
    this.skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, side: T.DoubleSide });
    // 머리카락·눈썹: 정수리를 가운데 둔 그림(paint.webp)을 머리에 씌운다. 젖꽃판은 식으로 칠한다
    // 피부는 속옷 밑에 조금 겹쳐 있다. 반투명일 때 두 겹으로 비치지 않게 속옷 높이의 피부는 그리지 않는다
    const box = new T.Box3(), v3 = new T.Vector3(); head.filter(h => h.n === '속옷').forEach(h => { for (let i = 0; i < h.v[1]; i++) box.expandByPoint(v3.fromBufferAttribute(g.attributes.position, h.vs + i)); });
    this.half = { value: 0 }; const under = { value: box.isEmpty() ? new T.Vector3() : new T.Vector3(box.min.y + .3, box.max.y - .3, Math.max(-box.min.x, box.max.x) + 6) };
    this.skinMat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { paint: { value: paint }, hf: this.half, under });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pm;varying float vPm;varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm=pm;vObj=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D paint;uniform float hf;uniform vec3 under;varying float vPm;varying vec3 vObj;')
        .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))   // 뒤집힌 작은 면이 검은 점으로 보이지 않게
        .replace('#include <color_fragment>', `#include <color_fragment>
        if(hf>.5&&vPm>.5&&vObj.y>under.x&&vObj.y<under.y&&abs(vObj.x)<under.z)discard;
        vec3 hd=vObj-vec3(0.,1535.,75.);float hh=length(hd.xz)+1e-4;vec2 puv=vec2(.5)+.5*acos(clamp(hd.y/length(hd),-1.,1.))/2.6179939*hd.xz/hh;
        float ha=texture2D(paint,puv).r*step(1400.,vObj.y)*step(.5,vPm);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.026,.022),min(1.,ha*1.05));
        float ar=length(vec2(abs(vObj.x)-NIPX,vObj.y-NIPY));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.24,.17),(1.-smoothstep(9.,12.,ar))*.55*step(150.,vObj.z)*step(.5,vPm));`.replace('NIPX', this.nip[0].toFixed(1)).replace('NIPY', this.nip[1].toFixed(1)));
    };
    this.skin = new T.Mesh(g, this.skinMat); this.skin.renderOrder = 1; this.s.add(this.skin);
    this.eyes = new T.Group(); const E = this.data.eyes; if (E) for (const e of E.slice(0, 2)) this.eyes.add(this.eye(e, E[2])); this.s.add(this.eyes);
  }
  // 눈알: 앞을 보는 축을 따라 고리로 만들어 눈동자·홍채 테두리가 또렷하다
  eye(o, r) {
    const R = [[0, '#0b0807'], [2.0, '#0b0807'], [2.05, '#3b2416'], [3.6, '#5a3a22'], [5.3, '#3a2517'], [5.75, '#2a1c14'], [6.1, '#d9d2cb'], [7.4, '#efeae5'], [10, '#f3eeea'], [12.8, '#e9d9d2'], [r, '#dcc0b8']], N = 40, pos = [], col = [], idx = [], c = new T.Color();
    R.forEach(([a, h]) => { c.set(h); const z = Math.sqrt(Math.max(0, r * r - a * a)) + (a < 5.8 ? .35 * (1 - (a / 5.8) ** 2) : 0); for (let i = 0; i < N; i++) { const t = i / N * 2 * Math.PI; pos.push(a * Math.cos(t), a * Math.sin(t), z); col.push(c.r, c.g, c.b); } });
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N; idx.push(a, a + N, b + N, a, b + N, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .18, side: T.DoubleSide })); m.position.copy(X(o)); return m;
  }
  buildPoints() {
    const L = []; for (const p of this.data.points) {
      p.L.forEach((a, i) => L.push({ p, s: 'L', a, n: p.N[i] })); p.R.forEach((a, i) => L.push({ p, s: 'R', a, n: [-p.N[i][0], p.N[i][1], p.N[i][2]] }));
      if (!p.R.length) L.filter(q => q.p === p).forEach(q => { q.s = 'M'; });
    }
    this.pts = L; const N = L.length, g = new T.BufferGeometry();
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), rim = new Float32Array(N);
    L.forEach((q, i) => { q.i = i; q.v = X(q.a); q.nv = X(q.n).normalize(); q.v.clone().addScaledVector(q.nv, 1.6).toArray(pos, i * 3); });
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('siz', new T.BufferAttribute(siz, 1)); g.setAttribute('rim', new T.BufferAttribute(rim, 1));
    const mk = (depthTest, op) => new T.ShaderMaterial({
      uniforms: { dpr: { value: this.r.getPixelRatio() }, op: { value: op } }, transparent: true, depthTest, depthWrite: false,
      vertexShader: 'attribute vec3 color;attribute float siz;attribute float rim;varying vec3 c;varying float w;varying float z;uniform float dpr;void main(){c=color;w=rim;z=siz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_Position.z-=.0006*gl_Position.w;float k=clamp(900./-m.z,.55,1.25);gl_PointSize=siz*dpr*k;}',
      fragmentShader: 'varying vec3 c;varying float w;varying float z;uniform float op;void main(){if(z<.5)discard;float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.92,1.,d);if(a<.01)discard;float e=w>1.5?.62:.76;vec3 k=mix(c,vec3(1.),smoothstep(e-.05,e+.05,d));if(w>1.5&&d>.62&&d<.8)k=vec3(1.);if(w>1.5&&d>=.8)k=c;gl_FragColor=vec4(k,a*op);\n#include <colorspace_fragment>\n}'
    });
    this.cloud = new T.Points(g, mk(true, 1)); this.cloud.frustumCulled = false; this.cloud.renderOrder = 6;
    this.ghost = new T.Points(g.clone(), mk(false, .4)); this.ghost.frustumCulled = false; this.ghost.renderOrder = 5;
    this.s.add(this.ghost, this.cloud);
    this.lineG = new T.Group(); this.rulerG = new T.Group(); this.s.add(this.lineG, this.rulerG); this.sync();
  }

  // ---------- 무엇을 보일지 ----------
  setMeridians(list, main) { this.active = new Set(list); this.main = main || list[0] || null; this.sync(); }
  select(c) { this.sel = c; this.sync(); }
  setMarks(list) { this.marks = list || []; this.sync(); }                 // [{c, k:'bo'|'sa'|'on'}]
  setSide(s) { this.side = s; this.sync(); }
  setQuiz(q) { this.quiz = q; this.sync(); }                                 // {hide:true} 또는 {ring:코드}
  setLabels(v) { this.showLabels = v; this.dirty(); }
  setRuler(v) { this.showRuler = v; this.sync(); }
  vis(q) { return this.side === 'both' || q.s === 'M' || q.s === this.side; }
  sync() {
    if (!this.cloud) return; const g = this.cloud.geometry, h = this.ghost.geometry, c = new T.Color(), mk = new Map(this.marks.map(m => [m.c, m.k]));
    this.shown = [];
    for (const q of this.pts) {
      let s = 0, w = 0, gs = 0; const m = mk.get(q.p.c); c.set(this.color[q.p.m]);
      if (this.active.has(q.p.m)) s = 13;
      if (m) { s = 19; gs = 17; c.set(m === 'bo' ? BO : m === 'sa' ? SA : this.color[q.p.m]); }
      if (q.p.c === this.sel) { s = 25; w = 2; gs = 22; }
      if (this.quiz) { s = gs = w = 0; if (this.quiz.ring === q.p.c || this.quiz.show === q.p.c) { s = 26; w = 2; gs = 22; } }
      if (!this.vis(q)) s = gs = 0;
      g.attributes.siz.setX(q.i, s); g.attributes.rim.setX(q.i, w); g.attributes.color.setXYZ(q.i, c.r, c.g, c.b);
      h.attributes.siz.setX(q.i, gs); h.attributes.rim.setX(q.i, w); h.attributes.color.setXYZ(q.i, c.r, c.g, c.b);
      q.css = '#' + c.getHexString(); q.mk = m; if (s) this.shown.push(q);
    }
    for (const a of [g, h]) for (const k of ['siz', 'rim', 'color']) a.attributes[k].needsUpdate = true;
    this.lineG.clear(); const want = this.quiz && !this.quiz.line ? [] : [...this.active];
    for (const m of want) for (const s of ['L', 'R']) if (this.data.lines[m + s] && (this.side === 'both' || this.side === s || 'GVCV'.includes(m))) this.lineG.add(this.line(m, s));
    this.rulers(); this.dirty();
  }
  line(m, s) {
    const k = m + s; if (this.lineCache[k]) return this.lineCache[k]; const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: this.color[m] });
    // 선을 눈 쪽으로 3.5mm 당겨 견줘서 속옷 끝단이나 주름에서 끊기지 않게 한다
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=mvPosition;q.z+=3.5;vec4 c=projectionMatrix*q;gl_Position.z=c.z/c.w*gl_Position.w;}'); };
    for (const br of this.data.lines[k]) { const cv = new T.CatmullRomCurve3(br.map(X), false, 'centripetal'); g.add(new T.Mesh(new T.TubeGeometry(cv, br.length * 2, .85, 5), mat)); }
    g.children.forEach(o => { o.renderOrder = 4; }); return this.lineCache[k] = g;
  }
  rulers() {
    this.rulerG.clear(); this.rulerL = []; if (!this.showRuler || !this.data) return;
    const near = this.sel && this.by.get(this.sel), mat = new T.LineBasicMaterial({ color: '#1b2a22' });
    this.data.rulers.forEach(r => {
      const P = r.p.map(X); if (this.side !== 'both' && Math.abs(r.p[0][0]) > 40 && r.p[0][0] * r.p.at(-1)[0] > 0 && (r.p[0][0] > 0 ? 'L' : 'R') !== this.side) return;
      if (near) { const q = X(near.L[0]), q2 = near.R[0] ? X(near.R[0]) : q; if (!P.some(v => v.distanceTo(q) < 110 || v.distanceTo(q2) < 110)) return; }
      const cv = new T.CatmullRomCurve3(P); const tube = new T.Mesh(new T.TubeGeometry(cv, P.length * 2, .7, 4), new T.MeshBasicMaterial({ color: '#1b2a22' })); this.rulerG.add(tube);
      const seg = []; r.t.forEach(([p, d], i) => { const L = i % r.c === 0 ? 11 : i % 3 ? 5 : 8, a = X(p), b = X(d); seg.push(a.clone().addScaledVector(b, L), a.clone().addScaledVector(b, -L)); });
      const ls = new T.LineSegments(new T.BufferGeometry().setFromPoints(seg), mat); this.rulerG.add(ls);
      const mid = X(r.t[Math.floor(r.t.length / 2)][0]); this.rulerL.push({ v: mid, t: `${r.n} ${r.c}촌` });
    });
  }
  // ---------- 층 ----------
  setSkin(m) {
    this.skinMode = m; const t = m === 'half'; if (this.half) this.half.value = +t; this.skin.visible = m !== 'off'; this.eyes.visible = m !== 'off';
    Object.assign(this.skinMat, { transparent: t, opacity: t ? .28 : 1, depthWrite: !t, side: t ? T.FrontSide : T.DoubleSide }); this.skinMat.needsUpdate = true; this.dirty();
  }
  async setLayer(n, v) {
    this.on[n] = v; if (v && !this.parts[n]) {
      this.parts[n] = 'wait'; try { const d = await this.bin(n); this.buildLayer(n, d); } catch (e) { this.parts[n] = null; this.on[n] = false; throw e; }
    }
    if (this.parts[n]?.mesh) this.parts[n].mesh.visible = this.on[n]; this.dirty();
  }
  buildLayer(n, { head, g }) {
    const col = new Float32Array(g.attributes.position.count * 3), c = new T.Color(), hsl = {};
    head.forEach((h, j) => { c.set(h.l === 'organ' ? ORG[h.n] || COL.organ : COL[h.l]); if (h.l === 'muscle') { if (/힘줄|인대|띠|막|백색선/.test(h.n)) c.set('#ddd0bd'); else { c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * .95, hsl.l + ((j * 37 % 9) - 4) * .011); } } if (/연골|원반/.test(h.n)) c.set('#cfd8d8'); for (let i = 0; i < h.v[1]; i++) col.set([c.r, c.g, c.b], (h.vs + i) * 3); });
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: n === 'bone' ? .8 : .6, side: T.DoubleSide })); mesh.userData = { layer: n, head }; this.s.add(mesh); this.parts[n] = { mesh, head, g };
  }
  // 혈 설명에서 구조를 눌러 잠깐 연 속 모습은, 다른 화면으로 가면 원래대로 돌린다
  restore() { if (!this.auto) return; const a = this.auto; this.auto = null; this.clearStruct(); for (const n in a.on) { this.on[n] = a.on[n]; if (this.parts[n]?.mesh) this.parts[n].mesh.visible = a.on[n]; } this.setSkin(a.skin); }
  async showStruct(layer, name, side) {
    this.auto ??= { skin: this.skinMode, on: { ...this.on } };
    const n = Object.keys(LAYER).find(k => LAYER[k].includes(layer)) || layer; if (!this.on[n] || !this.parts[n]?.mesh) await this.setLayer(n, true);
    if (this.skinMode === 'on') this.setSkin('half'); this.lightUp(n, h => h.n === name && (!h.s || !side || h.s === side), name, layer === 'vein' ? '#3f66b8' : null);
  }
  lightUp(n, test, name) {
    if (this.hl) { this.s.remove(this.hl); this.hl.geometry.dispose(); this.hl = null; } this.hlName = null; this.hlAt = null; const P = this.parts[n]; if (!P?.mesh || !test) return this.dirty();
    const idx = []; const box = new T.Box3(), v = new T.Vector3(), src = P.g.index.array, pos = P.g.attributes.position;
    P.head.filter(test).forEach(h => { for (let i = h.fs * 3; i < (h.fs + h.fn) * 3; i++) idx.push(src[i]); for (let i = 0; i < h.v[1]; i += 3) box.expandByPoint(v.fromBufferAttribute(pos, h.vs + i)); });
    if (!idx.length) return this.dirty(); const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', P.g.attributes.normal); g.setIndex(idx);
    this.hl = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#f2b632', emissive: '#a8700a', emissiveIntensity: .55, roughness: .5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.hl.renderOrder = 2; this.s.add(this.hl);
    this.hlName = name; this.hlAt = box.getCenter(new T.Vector3()); this.dirty(); return true;
  }
  clearStruct() { this.lightUp(null); }

  // ---------- 카메라 ----------
  setInsets(t, b) { if (t === this.ins.t && b === this.ins.b) return; this.ins = { t, b }; this.offset(); }
  offset() { const w = this.w, h = this.h; if (w) { this.cam.setViewOffset(w, h, 0, (this.ins.b - this.ins.t) / 2, w, h); this.dirty(); } }
  resize() {
    const e = this.canvas.parentElement, w = e.clientWidth, h = e.clientHeight; if (!w || !h || (w === this.w && h === this.h)) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.offset(); this.handlers.resize?.();
  }
  dist(rx, ry) { const vh = Math.max(140, this.h - this.ins.t - this.ins.b), k = 2 * Math.tan(this.cam.fov * Math.PI / 360); return Math.max(ry * 2 * this.h / vh, rx * 2 * this.h / this.w) / k; }
  go(target, dir, d, now) {
    dir = dir.clone().normalize(); const to = target.clone().addScaledVector(dir, d);
    if (now) { this.anim = null; this.c.target.copy(target); this.cam.position.copy(to); this.c.update(); return this.dirty(); }
    const a = new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.c.target)), b = new T.Spherical().setFromVector3(to.clone().sub(target));
    let dt = b.theta - a.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt)); this.anim = { t0: performance.now(), a, b, dt, p: this.c.target.clone(), q: target.clone() }; this.dirty();
  }
  view(n, now) {
    const D = { front: [0, 0, 1], back: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0] }[n]; const cur = this.c.target.clone(), far = this.cam.position.distanceTo(cur) > this.dist(300, 700);
    if (now || far || !this.sel || n === 'front' && this.lastView === 'front') this.go(new T.Vector3(0, 780, 100), new T.Vector3(...D), this.dist(355, 900), now); else this.go(cur, new T.Vector3(...D), this.cam.position.distanceTo(cur));
    this.lastView = n;
  }
  pick1(c) { // 지금 카메라에서 더 잘 보이는 쪽
    const L = this.pts.filter(q => q.p.c === c && this.vis(q)); const d = this.cam.position.clone().sub(this.c.target).normalize();
    return L.sort((a, b) => b.nv.dot(d) - a.nv.dot(d) + (b.v.x - a.v.x) * 1e-4)[0] || this.pts.find(q => q.p.c === c);
  }
  focus(c, r = 105) {
    const q = this.pick1(c); if (!q) return; const n = q.nv.clone(); if (Math.abs(n.y) < .8) n.y *= .45; n.y = Math.max(-.93, Math.min(.93, n.y)); if (['GB22', 'GB23', 'SP21', 'HT1'].includes(c)) n.set(Math.sign(q.v.x) * .62, -.12, .8);
    this.go(q.v.clone(), n, this.dist(r, r));
  }
  fit(codes) {
    const Q = codes.map(c => this.pick1(c)).filter(Boolean); if (!Q.length) return; if (Q.length === 1) return this.focus(codes[0]);
    const L = this.side !== 'both' || Q.length < 8 ? Q : this.pts.filter(q => codes.includes(q.p.c) && q.s !== 'R');
    const box = new T.Box3(), n = new T.Vector3(); L.forEach(q => { box.expandByPoint(q.v); n.add(q.nv); }); const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
    n.y = 0; if (n.length() < L.length * .15) n.set(.25, 0, 1); n.normalize(); const wx = Math.abs(n.z) * s.x + Math.abs(n.x) * s.z; this.go(c, n, this.dist(wx / 2 + 60, s.y / 2 + 60));
  }

  // ---------- 그리기 ----------
  dirty() { if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame() {
    this.raf = 0; if (!this.w || this.paused) return; let more = false;
    if (this.anim) {
      const A = this.anim, k = Math.min(1, (performance.now() - A.t0) / 650), e = 1 - Math.pow(1 - k, 3); const s = new T.Spherical(A.a.radius + (A.b.radius - A.a.radius) * e, A.a.phi + (A.b.phi - A.a.phi) * e, A.a.theta + A.dt * e);
      this.c.target.lerpVectors(A.p, A.q, e); this.cam.position.copy(this.c.target).add(new T.Vector3().setFromSpherical(s)); this.cam.lookAt(this.c.target); if (k < 1) more = true; else { this.anim = null; this.c.update(); }
    } else more = this.c.update();
    const d = this.cam.position.distanceTo(this.c.target); this.cam.near = Math.max(8, d * .08); this.cam.far = d + 2500; this.cam.updateProjectionMatrix();
    this.r.render(this.s, this.cam); this.drawLabels(); if (more) this.dirty();
  }
  scr(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, z: p.z }; }
  facing(q) { return q.nv.dot(this.tmp.copy(this.cam.position).sub(q.v).normalize()); }
  tmp = new T.Vector3();
  drawLabels() {
    const out = [], S = this.keepOut, boxes = S ? [S] : [], fs = parseFloat(getComputedStyle(document.documentElement).fontSize), tight = this.shown.length > 150;
    const put = (id, x, y, text, cls, css, force) => {
      const w = (text.length * .82 + 1.1) * fs * (cls.includes('on') ? .95 : .78), h = fs * 1.45; let bx = x + 11, by = y - h / 2; const over = S && bx + w > S[0] && by < S[1] + S[3] && by + h > S[1]; if (bx + w > this.w - 4 || over) bx = x - 11 - w;
      if (!force) { if (by < this.ins.t - 6 || by + h > this.h - this.ins.b + 4 || bx < 2) return; for (const b of boxes) if (bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + b[3] && by + h > b[1]) return; }
      boxes.push([bx, by, w, h]); out.push([id, bx, by, text, cls, css]);
    };
    if (this.hlAt) { const p = this.scr(this.hlAt); put('hl', p.x - 30, p.y, this.hlName, 'lb st', '', true); }
    if (!this.quiz) {
      const Q = this.shown.filter(q => q.p.c === this.sel || q.mk || this.showLabels); const pr = q => (q.p.c === this.sel ? 9 : 0) + (q.mk ? 5 : 0) + (q.p.m === this.main ? 1 : 0) + this.facing(q) * .5;
      const cam = this.cam.position.distanceTo(this.c.target);
      for (const q of Q.sort((a, b) => pr(b) - pr(a))) {
        const s = q.p.c === this.sel, f = this.facing(q); if (f < (s ? -.25 : .12) && this.skinMode === 'on' && !(s || q.mk && f > -.2)) continue; if (s && f < -.1) continue; if (tight && !s && !q.mk && cam > 1300) continue;
        const p = this.scr(q.v); if (p.z > 1 || p.x < 0 || p.x > this.w || p.y < 0 || p.y > this.h) continue;
        put('p' + q.i, p.x, p.y, q.p.d, 'lb' + (s ? ' on' : '') + (q.mk === 'bo' ? ' bo' : q.mk === 'sa' ? ' sa' : ''), q.css, s);
      }
    }
    if (this.showRuler && !this.quiz) this.rulerL.forEach((r, i) => { const p = this.scr(r.v); if (p.z < 1) put('r' + i, p.x, p.y, r.t, 'lb ru', ''); });
    while (this.pool.length < out.length) { const e = document.createElement('div'); this.labels.append(e); this.pool.push(e); }
    this.pool.forEach((e, i) => { const o = out[i]; if (!o) { if (e.style.display !== 'none') e.style.display = 'none'; return; } if (e.textContent !== o[3]) e.textContent = o[3]; if (e.className !== o[4]) e.className = o[4]; if (e.dataset.c !== o[5]) { e.dataset.c = o[5]; e.style.setProperty('--c', o[5]); if (!o[5]) e.style.removeProperty('--c'); } e._q = o[0][0] === 'p' ? this.pts[+o[0].slice(1)] : null; e.style.display = ''; e.style.transform = `translate(${o[1].toFixed(1)}px,${o[2].toFixed(1)}px)`; });
  }

  // ---------- 누르기 ----------
  tapInit() {
    let d = null, multi = false; const el = this.canvas, rc = new T.Raycaster();
    el.addEventListener('pointerdown', e => { if (!e.isPrimary) { multi = true; return; } multi = false; d = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
    el.addEventListener('pointerup', e => {
      if (!d || !e.isPrimary || multi || e.timeStamp - d.t > 600 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9) return; const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      rc.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam);
      if (this.quiz?.tap) { const h = rc.intersectObject(this.skin)[0]; if (h) this.quiz.tap(h.point); return; }
      // 이름표를 눌러도 그 혈이 골라진다. 이름표는 손짓을 막지 않게 두고(몸 돌리기) 여기서 자리만 견준다
      let tag = null, td = 1e9; for (const l of this.pool) { if (!l._q || l.style.display === 'none') continue; const r = l.getBoundingClientRect(); if (e.clientX < r.left - 4 || e.clientX > r.right + 4 || e.clientY < r.top - 6 || e.clientY > r.bottom + 6) continue; const k = Math.abs(e.clientY - (r.top + r.bottom) / 2); if (k < td) { td = k; tag = l._q; } }
      if (tag) return this.handlers.point?.(tag.p.c);
      let best = null, bd = 30; for (const q of this.shown) { if (this.skinMode === 'on' && this.facing(q) < -.05 && !q.mk) continue; const p = this.scr(q.v), k = Math.hypot(p.x - x, p.y - y) - (q.p.c === this.sel ? -4 : 0); if (k < bd && p.z < 1) { bd = k; best = q; } }
      if (best) return this.handlers.point?.(best.p.c);
      const M = Object.values(this.parts).filter(p => p?.mesh?.visible).map(p => p.mesh); if (this.skinMode === 'on' || !M.length) return this.handlers.empty?.();
      const h = rc.intersectObjects(M)[0]; if (!h) return this.handlers.empty?.(); const f = h.faceIndex, hd = h.object.userData.head.find(p => f >= p.fs && f < p.fs + p.fn);
      this.lightUp(h.object.userData.layer, q => q === hd, hd.n); this.handlers.struct?.(hd);
    });
  }
  nearest(c, point) { let m = 1e9; for (const q of this.pts) if (q.p.c === c) m = Math.min(m, q.v.distanceTo(point)); return m; }
}
