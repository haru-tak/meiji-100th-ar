// KVの手前の空間に ロゴの文字を1つずつ風船のように浮かべる。周りにダイヤモンドダストと雪。
// 単位: KVの横幅 = 1。原点はKVの中心。z はKVから手前（カメラ側）。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const KVH = 1973 / 3200;
// 光を足す描き方。透明度は変えない（スマホではカメラの映像の上に透明な画面を重ねるので 透明度を足すと映像がくもる）
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// KVの高さに対する割合。記念撮影の構図: 4mのKVで ロゴの幅約1.4m・下の端が床から約1.78m（人の頭のすぐ上）
const PLACE = { top: 0.10, height: 0.49 };   // 先生の見本（2026-12-19）: meijiの点の上がKVの上から10%・〜100周年〜の下が59%
const CUT_BELOW = 0.74;                       // ロゴ画像のこれより下（「展」）は使わない

// ---------- 動きの数値（道具で調整して logo-3d.json に保存する） ----------
// ばねは「長さ（秒）」と「弾み（0〜0.9）」で決める。弾み0は行き過ぎずに止まる
export const DEFAULT_MOTION = {
  order:   { row1: .6, row2: 1.8, row3: 3.0, stagger1: .2, stagger2: .08, stagger3: .15, jitter: .1, fade: .5, from: 'start',
             // mode 'notes': 駆け上がりのMIDIの音で出る。noteN: 行の最初の文字が出る音（何番目）・stepN: 次の文字まで何音
             mode: 'map', note1: 3, step1: 1, note2: 8, step2: 1, note3: 0, step3: 1, chimeStep: .12, noteStep: .08 },   // noteStep: 1つの音で複数の文字が出るとき 左から右へのずれ（秒）   // chimeStep: チャイムで出る文字の 左から右へのずれ（秒）
  rise:    { depth1: .17, depth2: .12, depth3: .145, random: .03, dur: 2.0, bounce: .1 },
  drop:    { amp: .10, dur: 1.95, bounce: .41 },
  sway:    { amp: .012, dur: 2.6, bounce: .5 },
  scale:   { from: .5, dur: 1.3, bounce: .35 },
  inflate: { from: .25, dur: 1.6, bounce: .35 },
  spin:    { x: .12, y: .3, z: .3, dur: 2.0, bounce: .49 },
  idle:    { float: .012, bob: .006, drift: .002, rotX: .04, rotY: .09, rotZ: .03, speed: 1, rampIn: 1,
             pulse: .006, pulseEvery: 1, pulseWave: .125, pulseFrom: 9,     // 拍ごとの弾み（高さ・何拍ごと・文字ごとのずれ（拍）・始まる小節）
             bassMode: 'notes', bassHop: .02, bassTilt: .08, bassDecay: .28, bassAttack: .025, bassSmooth: 0,   // bassAttack: 跳ねの立ち上がり（秒） bassSmooth: 跳ねの滑らかさ 0〜1
                  // ベースの音で文字が動く（高さ・傾き・余韻）
             bassCount: 1, bassCountVary: 0, bassRandom: 0,
             bassPull: .35, bassReach: .05, bassLag: .04,
             alpSway: .12, alpFreq: 2.5, alpDecay: .5, alpCount: 1, alpHop: .01,
             bellSwing: .35, bellFreq: 1.1, bellDecay: 1.1 },   // ベルのように揺れる（角度・速さ（回/秒）・余韻）。文字の上の端を支点にして振れる   // アルペジオで揺れる（角度・速さ（回/秒）・余韻・音1つの文字の数・跳ねる高さ）   // まわりの文字が引っ張られる（強さ・届く距離・遅れ（秒））                 // 音1つで動く文字の数・数のばらつき・選び方のランダムさ（0: 順番 1: ばらばら）
  burst:   { glitter: 1, glitterSize: 1, runHop: .9, runShift: 0, finale: 1.6,  at: 1.1, count: 7, size: 1, life: 1.4, spread: 1, mode: 'chime', sweep: 1.4, flash: 1, flashLife: 1.8 },   // flash: チャイムで全体のダストが光る強さ・長さ（秒）   // mode: chime（チャイムの音で左から右へ sweep 秒かけて）・appear（出てから at 秒）・both
  dust:    { amount: 1, size: 1, speed: 1, intro: 1.5, snow: .8, snowSize: 1 },   // snow: 雪の量（0〜1）
  shadow:  { opacity: .42, offset: 1 },
  look:    { metalness: .35, roughness: .3, clearcoat: 1, env: .6, glow: .55, sat: .85, contrast: .95, gain: 1, warm: .2, highlight: .45, halo: 0 },   // sat〜warm: 仕上げの色（見本の画像の淡い金に寄せる） halo: 文字のまわりの光   // glow: ロゴ画像の色をそのまま光らせる強さ
  // 行ごとの出方（1: meiji 2: milk chocolate 3: 100周年）。amp: 動きの大きさ（倍）・speed: 速さ（倍）
  rows:    { amp1: 1, speed1: 1, amp2: 1, speed2: 1, amp3: 1, speed3: 1, y1: 0, y2: 0, y3: 0, lift1: 1, lift2: 1, lift3: 1 },   // y: 行の上下の位置・lift: 下から浮き上がる幅（倍）
  layout:  { y: 0, scale: 1, tilt: .0105 },
  // 音: 書き出した音の0秒が何小節目か・動きの0秒にする小節・ループする小節（最初と最後）・テンポ
  sound:   { startBar: 1, startBeat: 1, motionBar: 1, loopFrom: 1, loopLast: 999, bpm: 113, meter: 4, lag: .133, xfade: 0, whole: true, gap: 2, dur: 125.49 },   // whole: 曲全体をくり返す（終わって gap 秒あけて最初から） dur: 曲の長さ（秒）   // lag: 音のファイルが小節の線より遅れている秒  xfade: ループの終わりで 戻り先の直前の音へ切り替える長さ（拍）   // startBeat: 書き出しの頭が その小節の何拍目か・meter: 1小節の拍の数   // 決めた配置からのずれ（上下: KVの横幅=1）と 大きさ
  seed: 7,
  // ノートごとの文字（mode 'map'）。runup: 駆け上がりの音（和音は1つ）・bass: ベースの音。値は文字の番号の配列（空なら動かさない）
  // 文字はいちばん早く割り当てた音で現れ 2回目からの音で跳ねる。null なら 今の決まりから作る
  notemap: { runup: null, bass: null, chime: null, alp: null },
};
// 音の時間の目印（秒）。off: 動きの0秒は音の何秒目か。from/to: ループの範囲（音が短ければ 入る分の小節まで）
export function soundTimes(S, duration = 0) {
  const beat = 60 / S.bpm, meter = S.meter || 4, bar = beat * meter;
  const b0 = (S.startBar - 1) * meter + (S.startBeat || 1) - 1;          // 書き出しの頭の拍（1小節目の頭が0）
  const at = n => ((n - 1) * meter - b0) * beat;                          // n小節目の頭は 音の何秒目か
  const off = at(S.motionBar), from = at(S.loopFrom);
  let to = at(S.loopLast + 1);
  if (duration && to > duration + .01) to = from + Math.floor((duration - from) / bar) * bar;
  if (S.whole) return { beat, bar, meter, b0, at, off, from: 0, to: duration || 1e9, loop: false, whole: true, gap: S.gap ?? 2, lag: S.lag ?? 0, xfade: 0 };
  return { beat, bar, meter, b0, at, off, from, to, loop: to - from > bar / 2, lag: S.lag ?? 0, xfade: (S.xfade ?? 1) * beat };
}
// 1から0へ戻るばね（初めの速さ0）
export function spring(t, dur, bounce) {
  if (t <= 0) return 1;
  const w = 2 * Math.PI / Math.max(.05, dur), z = 1 - Math.min(.95, Math.max(0, bounce));
  if (z >= 1) return Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
}
function mergeMotion(m) {
  const out = JSON.parse(JSON.stringify(DEFAULT_MOTION));
  for (const k in m || {}) out[k] = typeof m[k] === 'object' ? { ...out[k], ...m[k] } : m[k];
  return out;
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function loadImage(src) {
  return new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
}

// ---------- ロゴを1文字ずつに分ける ----------
function splitGlyphs(img) {
  const W = img.width, H = img.height;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
  const a = cx.getImageData(0, 0, W, H).data;
  const lab = new Int32Array(W * H), comps = [null], stack = new Int32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (lab[i] || a[i * 4 + 3] < 16) continue;
    const id = comps.length; let sp = 0, area = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
    stack[sp++] = i; lab[i] = id;
    while (sp) {
      const p = stack[--sp], x = p % W, y = (p / W) | 0; area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && !lab[p - 1] && a[(p - 1) * 4 + 3] >= 16) { lab[p - 1] = id; stack[sp++] = p - 1; }
      if (x < W - 1 && !lab[p + 1] && a[(p + 1) * 4 + 3] >= 16) { lab[p + 1] = id; stack[sp++] = p + 1; }
      if (y > 0 && !lab[p - W] && a[(p - W) * 4 + 3] >= 16) { lab[p - W] = id; stack[sp++] = p - W; }
      if (y < H - 1 && !lab[p + W] && a[(p + W) * 4 + 3] >= 16) { lab[p + W] = id; stack[sp++] = p + W; }
    }
    comps.push({ id, area, x0, y0, x1, y1 });
  }
  const rowOf = cy => cy < H * 0.40 ? 0 : cy < H * 0.56 ? 1 : 2;
  const live = comps.slice(1).filter(k => k.area >= 40);
  live.forEach(k => k.row = rowOf((k.y0 + k.y1) / 2));
  const parent = comps.map((_, i) => i);
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const box = r => { const m = live.filter(k => find(k.id) === r); return {
    x0: Math.min(...m.map(k => k.x0)), y0: Math.min(...m.map(k => k.y0)),
    x1: Math.max(...m.map(k => k.x1)), y1: Math.max(...m.map(k => k.y1)),
    area: m.reduce((s, k) => s + k.area, 0), row: comps[r].row }; };
  let changed = true;
  while (changed) {
    changed = false;
    const roots = [...new Set(live.map(k => find(k.id)))].map(r => ({ r, ...box(r) }));
    outer: for (const s of roots) for (const b of roots) {
      if (s.r === b.r || s.area >= b.area || s.row !== b.row) continue;
      const inside = s.x0 >= b.x0 - 3 && s.x1 <= b.x1 + 3 && s.y0 >= b.y0 - 3 && s.y1 <= b.y1 + 3;
      const ov = Math.min(s.x1, b.x1) - Math.max(s.x0, b.x0), gap = b.y0 - s.y1;
      const dot = ov > 0.5 * (s.x1 - s.x0) && gap > -8 && gap < H * 0.06 && s.area < b.area * 0.45;
      if (inside || dot) { parent[s.r] = b.r; changed = true; break outer; }
    }
  }
  const roots = [...new Set(live.map(k => find(k.id)))].map(r => ({ r, ...box(r) }))
    .filter(g => g.y0 < H * CUT_BELOW && g.area > 300);
  const glyphs = roots.map(g => {
    const pad = 4, gw = g.x1 - g.x0 + 1 + pad * 2, gh = g.y1 - g.y0 + 1 + pad * 2;
    const cc = document.createElement('canvas'); cc.width = gw; cc.height = gh;
    const ctx = cc.getContext('2d'), out = ctx.createImageData(gw, gh);
    for (let y = g.y0; y <= g.y1; y++) for (let x = g.x0; x <= g.x1; x++) {
      const p = y * W + x; if (!lab[p] || find(lab[p]) !== g.r) continue;
      const o = ((y - g.y0 + pad) * gw + (x - g.x0 + pad)) * 4;
      out.data[o] = a[p * 4]; out.data[o + 1] = a[p * 4 + 1]; out.data[o + 2] = a[p * 4 + 2]; out.data[o + 3] = a[p * 4 + 3];
    }
    ctx.putImageData(out, 0, 0);
    return { canvas: cc, alpha: out.data, x: g.x0 - pad, y: g.y0 - pad, w: gw, h: gh, row: g.row };
  });
  glyphs.sort((p, q) => p.row - q.row || p.x - q.x);
  return glyphs;
}

// ---------- 膨らみの陰影（輪郭からの距離で厚みを作る） ----------
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = r * 2 + 1;
  for (let y = 0; y < h; y++) { let s = 0;
    for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n;
      s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / n;
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}
// 文字の輪郭からの距離で 風船のように丸く膨らんだ立体を作る（表と裏の2枚で閉じた形）
function balloonGeometry(g, s, cells = 72) {
  const step = Math.max(g.w, g.h) / cells;
  const nx = Math.ceil(g.w / step) + 1, ny = Math.ceil(g.h / step) + 1;
  const inside = new Uint8Array(nx * ny), near = new Uint8Array(nx * ny);
  const alphaAt = (x, y) => { x = Math.min(g.w - 1, Math.max(0, Math.round(x))); y = Math.min(g.h - 1, Math.max(0, Math.round(y))); return g.alpha[(y * g.w + x) * 4 + 3]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = alphaAt(i * step, j * step);
    inside[j * nx + i] = a >= 128; near[j * nx + i] = a >= 8;
  }
  // 輪郭からの距離（2回なぞる近似）
  const INF = 1e9, d = new Float32Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) d[k] = inside[k] ? INF : 0;
  const D = Math.SQRT2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!d[k]) continue;
    let v = d[k];
    if (i > 0) v = Math.min(v, d[k - 1] + 1); else v = Math.min(v, 1);
    if (j > 0) v = Math.min(v, d[k - nx] + 1); else v = Math.min(v, 1);
    if (i > 0 && j > 0) v = Math.min(v, d[k - nx - 1] + D);
    if (i < nx - 1 && j > 0) v = Math.min(v, d[k - nx + 1] + D);
    d[k] = v; }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (!d[k]) continue;
    let v = d[k];
    if (i < nx - 1) v = Math.min(v, d[k + 1] + 1); else v = Math.min(v, 1);
    if (j < ny - 1) v = Math.min(v, d[k + nx] + 1); else v = Math.min(v, 1);
    if (i < nx - 1 && j < ny - 1) v = Math.min(v, d[k + nx + 1] + D);
    if (i > 0 && j < ny - 1) v = Math.min(v, d[k + nx - 1] + D);
    d[k] = v; }
  // 線の太さの半分を半径にした丸い断面。太い所は頭打ちにして なだらかにする
  let R = 0; for (let k = 0; k < nx * ny; k++) R = Math.max(R, d[k]);
  R = Math.max(1.5, R * .9);
  let z = new Float32Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) { if (!inside[k]) continue; const q = Math.min(d[k] - .35, R); z[k] = Math.sqrt(Math.max(0, q * (2 * R - q))); }
  for (let pass = 0; pass < 2; pass++) {   // 表面のでこぼこをならす
    const o = new Float32Array(z);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (!inside[k]) continue;
      o[k] = (z[k] * 4 + z[k - 1] + z[k + 1] + z[k - nx] + z[k + nx]) / 8; }
    z = o;
  }
  const zs = step * s * .85;                 // 格子1つ分の長さに合わせる
  const idx = new Int32Array(nx * ny).fill(-1);
  const pos = [], uv = [], index = [];
  const used = new Uint8Array(nx * ny);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i;
    if (near[k] || near[k + 1] || near[k + nx] || near[k + nx + 1]) used[k] = used[k + 1] = used[k + nx] = used[k + nx + 1] = 1;
  }
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    idx.fill(-1);
    for (let k = 0, n = 0; k < nx * ny; k++) {
      if (!used[k]) continue;
      const i = k % nx, j = (k / nx) | 0;
      idx[k] = base + n++;
      pos.push((i * step - g.w / 2) * s, (g.h / 2 - j * step) * s, side * z[k] * zs * (side > 0 ? 1 : .7));
      uv.push(Math.min(1, i * step / g.w), 1 - Math.min(1, j * step / g.h));
    }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = idx[j * nx + i], b = idx[j * nx + i + 1], c = idx[(j + 1) * nx + i], e = idx[(j + 1) * nx + i + 1];
      if (a < 0 || b < 0 || c < 0 || e < 0) continue;
      if (!(near[j * nx + i] || near[j * nx + i + 1] || near[(j + 1) * nx + i] || near[(j + 1) * nx + i + 1])) continue;
      if (side > 0) index.push(a, c, b, b, c, e); else index.push(a, b, c, b, e, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
function shadowOf(g) {
  const P = Math.round(Math.max(g.w, g.h) * 0.14), w = g.w + P * 2, h = g.h + P * 2;
  let f = new Float32Array(w * h);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) f[(y + P) * w + x + P] = g.alpha[(y * g.w + x) * 4 + 3] / 255;
  const r = Math.max(3, Math.round(P / 3));
  for (let k = 0; k < 3; k++) f = boxBlur(f, w, h, r);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), im = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { im.data[i * 4] = 28; im.data[i * 4 + 1] = 14; im.data[i * 4 + 2] = 8; im.data[i * 4 + 3] = f[i] * 255; }
  ctx.putImageData(im, 0, 0);
  return { canvas: c, grow: w / g.w };
}

// ---------- 粒子のシェーダー ----------
const dustVS = `
attribute vec4 aSeed;   // 位相, 速さ, 大きさ, 種類(0:ダスト 1:雪)
uniform float uTime, uScale, uWorld, uIntro, uYMin, uYRange, uSize, uSnow, uSnowSize, uFlash;
varying float vFlare, vAlpha, vKind; varying vec3 vColor;
void main(){
  vec3 p = position;
  p.y = uYMin + mod(p.y - uYMin - uTime * aSeed.y, uYRange);
  p.x += sin(uTime * .5 + aSeed.x) * .012; p.z += cos(uTime * .4 + aSeed.x * 1.3) * .01;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float fl = pow(max(0., sin(uTime * (.5 + fract(aSeed.x * 5.3) * 1.4) + aSeed.x * 7.)), 28.);
  vKind = aSeed.w;
  // チャイムで 半分ほどのダストが一斉にきらめく
  fl = max(fl, uFlash * step(.5, fract(aSeed.x * 13.7)) * (.6 + .4 * fract(aSeed.x * 29.1)));
  vFlare = aSeed.w > .5 ? 0. : fl;
  float size = aSeed.z * (aSeed.w > .5 ? uSnowSize : uSize) * (1. + vFlare * 3.);
  gl_PointSize = clamp(size * uWorld * uScale / -mv.z, 1., aSeed.w > .5 ? 22. : 160.);
  float edge = smoothstep(0., .06, p.y - uYMin) * smoothstep(0., .06, uYMin + uYRange - p.y);
  vAlpha = uIntro * edge * (aSeed.w > .5 ? .55 * step(fract(aSeed.w), uSnow - .001) : (.4 + .6 * fl));
  vColor = aSeed.w > .5 ? vec3(1., .98, .95) : mix(vec3(1., .84, .55), vec3(1., .97, .9), fract(aSeed.x * 3.1));
}`;
const dustFS = `
varying float vFlare, vAlpha, vKind; varying vec3 vColor;
void main(){
  vec2 p = gl_PointCoord - .5; float d = length(p);
  float a;
  if (vKind > .5) a = smoothstep(.5, .1, d);
  else {
    float core = exp(-d * d * 70.);
    float cr = (exp(-abs(p.x) * 70.) * exp(-abs(p.y) * 6.) + exp(-abs(p.y) * 70.) * exp(-abs(p.x) * 6.)) * vFlare;
    a = core * (.55 + .45 * vFlare) + cr;
  }
  a *= vAlpha; if (a < .01) discard;
  gl_FragColor = vec4(vColor, a);
}`;
const glitVS = `
attribute vec4 aG;   // 位相, 速さ, 大きさ, 回る半径
uniform float uT, uScale, uWorld, uFlash, uGSize, uOp;
varying float vA;
void main(){
  vec3 p = position;
  if (aG.w > 0.) { float an = uT * aG.y * .5 + aG.x; p.xy += vec2(cos(an), sin(an * 1.3)) * aG.w; p.z += .004; }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float tw = pow(max(0., sin(uT * aG.y * 2.2 + aG.x * 7.)), 6.);
  float f = max(tw, uFlash * (.5 + .5 * sin(aG.x * 13.)));
  vA = uOp * (.3 + .7 * f);
  gl_PointSize = clamp(aG.z * uGSize * (.45 + f) * uWorld * uScale / -mv.z, 1., 120.);
}`;
const glitFS = `
varying float vA;
void main(){
  vec2 p = gl_PointCoord - .5; float d = length(p);
  float core = exp(-d * d * 90.);
  float cr = exp(-abs(p.x) * 55.) * exp(-abs(p.y) * 4.5) + exp(-abs(p.y) * 55.) * exp(-abs(p.x) * 4.5);
  float a = (core + cr * .8) * vA; if (a < .01) discard;
  gl_FragColor = vec4(1., .95, .82, a);
}`;
const burstVS = `
attribute float aLife; attribute float aSize;
uniform float uScale, uWorld;
varying float vLife;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  vLife = aLife;
  gl_PointSize = clamp(aSize * (.5 + aLife) * uWorld * uScale / -mv.z, 1., 200.);
}`;
const burstFS = `
varying float vLife;
void main(){
  if (vLife <= 0.) discard;
  vec2 p = gl_PointCoord - .5; float d = length(p);
  float core = exp(-d * d * 60.);
  float cr = exp(-abs(p.x) * 60.) * exp(-abs(p.y) * 5.) + exp(-abs(p.y) * 60.) * exp(-abs(p.x) * 5.);
  float a = (core + cr) * vLife; if (a < .01) discard;
  gl_FragColor = vec4(1., .9, .7, a);
}`;

// ---------- 組み立て ----------
export async function createLogo3D({ renderer, layer = null, world = 1, lights = true, place = PLACE, motion = null } = {}) {
  // 曲のMIDIの音の位置（拍・1小節目の頭が0）
  let NOTES = { runup: [], bass: [], chime: [], alp: [] };
  try { NOTES = await (await fetch(new URL('./logo-notes.json', import.meta.url).href, { cache: 'no-store' })).json(); } catch (e) {}
  const RUN = [...new Set(NOTES.runup.map(n => n[0]))];          // 同じ時刻の和音は1つに
  if (!motion) {
    try { motion = await (await fetch(new URL('./logo-3d.json', import.meta.url).href, { cache: 'no-store' })).json(); } catch (e) { motion = {}; }
  }
  let M = mergeMotion(motion);
  const img = await loadImage(new URL('../logo-motion_web/img/logo.png', import.meta.url).href);
  const glyphs = splitGlyphs(img);
  const ux0 = Math.min(...glyphs.map(g => g.x)), uy0 = Math.min(...glyphs.map(g => g.y));
  const ux1 = Math.max(...glyphs.map(g => g.x + g.w)), uy1 = Math.max(...glyphs.map(g => g.y + g.h));
  const s = place.height * KVH / (uy1 - uy0);          // ロゴ画像1pxあたりの長さ
  const group = new THREE.Group();

  let envMap = null;
  if (renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }
  if (lights) {
    group.add(new THREE.HemisphereLight(0xfff4e6, 0x3a1a10, .6));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(-.5, .8, 1); group.add(key);
    const rim = new THREE.DirectionalLight(0xffd9a8, 1.2); rim.position.set(.8, -.2, .4); group.add(rim);
    const rt = new THREE.Object3D(); group.add(rt); rim.target = rt;
    const tgt = new THREE.Object3D(); group.add(tgt); key.target = tgt;
  }

  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const clearer = new THREE.Mesh(new THREE.PlaneGeometry(1e-4, 1e-4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, transparent: true }));
  clearer.renderOrder = 19; clearer.frustumCulled = false;
  clearer.onBeforeRender = r => r.clearDepth();
  const inner = new THREE.Group(); group.add(inner);   // 文字・影・きらめき（配置で動かす）
  inner.add(clearer);
  // 仕上げの色: 鮮やかさ・コントラスト・明るさ・暖かさ（画面に出す色の上で直す）
  const GR = { uSat: { value: .85 }, uCon: { value: .95 }, uGain: { value: .9 }, uWarm: { value: .2 }, uHi: { value: .35 } };
  const grade = sh => {
    Object.assign(sh.uniforms, GR);
    sh.fragmentShader = 'uniform float uSat, uCon, uGain, uWarm, uHi;\n' + sh.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.299, .587, .114));
        c = mix(vec3(l), c, uSat); c = (c - .5) * uCon + .5; c *= uGain * vec3(1. + uWarm * .2, 1., 1. - uWarm);
        c = mix(c, .78 + (c - .78) * uHi, step(.78, c));   // 白く飛ぶところを抑える
        gl_FragColor.rgb = clamp(c, 0., 1.); }`);
  };
  const items = glyphs.map((g, i) => {
    const w = g.w * s, h = g.h * s;
    const x = (g.x + g.w / 2 - (ux0 + ux1) / 2) * s;
    const y = KVH / 2 - place.top * KVH - (g.y + g.h / 2 - uy0) * s;
    const map = tex(g.canvas);
    const mat = new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .55, metalness: .35, roughness: .3, clearcoat: 1, clearcoatRoughness: .08,
      envMap, envMapIntensity: 1, transparent: true, alphaTest: .5, depthWrite: true, depthTest: true });
    mat.onBeforeCompile = grade;
    const mesh = new THREE.Mesh(balloonGeometry(g, s), mat);
    mesh.renderOrder = 20;
    const sh = shadowOf(g);
    // 文字のまわりの光: 影と同じぼかしを 暖かい色で 文字の後ろに
    const gc = document.createElement('canvas'); gc.width = sh.canvas.width; gc.height = sh.canvas.height;
    { const x = gc.getContext('2d'); x.drawImage(sh.canvas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(255,214,150)'; x.fillRect(0, 0, gc.width, gc.height); }
    const hmat = new THREE.MeshBasicMaterial({ map: tex(gc), transparent: true, depthWrite: false, depthTest: true, opacity: 0, ...ADD, toneMapped: false });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * sh.grow, h * sh.grow), hmat);
    halo.renderOrder = 21; halo.position.z = -.001; mesh.add(halo);
    const smat = new THREE.MeshBasicMaterial({ map: tex(sh.canvas), transparent: true, depthWrite: false, depthTest: false, opacity: 0, toneMapped: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * sh.grow, h * sh.grow), smat);
    shadow.renderOrder = 15;
    inner.add(shadow, mesh);
    return { mesh, mat, shadow, halo, g, x, y, w, h, row: g.row, k: 0 };
  });
  items.forEach((it, i) => { const row = items.filter(q => q.row === it.row); it.k = row.indexOf(it); it.n = row.length; it.gi = i; it.mapHits = []; it.alpHits = []; });
  // 行の中の横の位置（0〜1）。ベースの音の高さで どの文字がいちばん動くかを決める
  { const xs = items.map(q => q.x), a = Math.min(...xs), b = Math.max(...xs); items.forEach(q => { q.u = (q.x - a) / Math.max(1e-6, b - a); }); }
  // 乱数と出る順番は 数値が変わるたびに決め直す（同じ数値なら いつも同じ動き）
  // ノートの割り当て: 決まり（note1/step1…・ベースは音の順）から作った初めの表
  function defaultMap() {
    const o = M.order, runup = RUN.map(() => []), bass = bassRule();
    // チャイム: 文字が出終わったあとの最初のチャイムで 〜100周年〜 の行（3行目）が出る。ほかのチャイムはダストだけ
    const lastRun = Math.max(-1e9, ...RUN), c0 = Math.max(0, (NOTES.chime || []).findIndex(c => c[0] > lastRun));   // 駆け上がりの音のあとの 最初のチャイム
    const chime = (NOTES.chime || []).map((_, i) => i === c0 ? items.filter(q => q.row === 2).map(q => q.gi) : []);
    const ac = Math.max(1, Math.round(M.idle.alpCount)), alp = (NOTES.alp || []).map((_, i) => Array.from({ length: ac }, (_, k) => (i * ac + k) % items.length));
    for (const it of items) {
      if (!([o.note1, o.note2, o.note3][it.row] >= 1)) continue;      // 0 の行は 駆け上がりの音では出さない
      const n = Math.round([o.note1, o.note2, o.note3][it.row] - 1 + it.k * [o.step1, o.step2, o.step3][it.row]);
      if (n >= 0 && n < runup.length) runup[n].push(it.gi);
    }
    return { runup, bass, chime, alp };
  }
  // ベースの割り当ての決まり: 音1つにつき数文字。ランダムさ0なら左上から順に続けて 1なら毎回ばらばらに選ぶ
  function bassRule() {
    const I = M.idle, N = items.length, r = rng(M.seed * 31 + 7);
    let cursor = 0;
    return NOTES.bass.map(() => {
      const vary = Math.round((r() * 2 - 1) * I.bassCountVary);
      const n = Math.max(1, Math.min(N, Math.round(I.bassCount) + vary));
      const pick = new Set();
      for (let k = 0; k < n; k++) {
        if (r() < I.bassRandom) { let g; do { g = Math.floor(r() * N); } while (pick.has(g) && pick.size < N); pick.add(g); }
        else { while (pick.has(cursor % N) && pick.size < N) cursor++; pick.add(cursor % N); cursor++; }
      }
      return [...pick].sort((a, b) => a - b);
    });
  }
  // 駆け上がりの音の時刻（曲の秒）。1つの駆け上がりは 音の時刻の配列で 最後の音がチャイム
  const runSec = ST => (NOTES.runs || []).map(r => r.map(b => (b - ST.b0 + (M.burst.runShift ?? 0)) * ST.beat));   // runShift: 前後にずらす（拍・マイナスで早く）
  // そのチャイムで終わる駆け上がり（なければ null）
  const runOf = (ST, nt) => runSec(ST).find(r => Math.abs(r[r.length - 1] - nt) < .15) || null;   // nt はずらしたあとのチャイムの時刻
  // 文字ごとの 音の時刻（曲の秒）
  function mapHits() {
    const ST = soundTimes(M.sound), b0 = ST.b0, d = defaultMap();
    // 1つの数（前の形）でも 配列でも読めるようにそろえる
    const norm = (a, n) => Array.from({ length: n }, (_, i) => { const v = a ? a[i] : undefined; return Array.isArray(v) ? v.filter(g => g >= 0 && g < items.length) : v >= 0 && v < items.length ? [v] : []; });
    const nm = M.notemap || {};
    const AL = NOTES.alp || [];
    const map = { runup: nm.runup ? norm(nm.runup, RUN.length) : d.runup, bass: nm.bass ? norm(nm.bass, NOTES.bass.length) : d.bass,
                  alp: nm.alp ? norm(nm.alp, AL.length) : d.alp, chime: nm.chime ? norm(nm.chime, (NOTES.chime || []).length) : d.chime };
    const alpPer = items.map(() => []);
    AL.forEach(([b, , vel], i) => map.alp[i].forEach(g => alpPer[g].push([(b - b0) * ST.beat, vel / 80])));
    const per = items.map(() => []);
    RUN.forEach((b, i) => [...map.runup[i]].sort((a, c) => items[a].x - items[c].x)
      .forEach((g, k) => per[g].push([(b - b0) * ST.beat + k * (M.order.noteStep ?? .08), 1])));
    NOTES.bass.forEach(([b, , vel], i) => map.bass[i].forEach(g => per[g].push([(b - b0) * ST.beat, vel / 100])));
    // チャイム: 割り当てた文字が 左から右へ chimeStep 秒ずつずれて
    (NOTES.chime || []).forEach(([b], i) => [...map.chime[i]].sort((a, c) => items[a].x - items[c].x)
      .forEach((g, k) => per[g].push([(b - b0) * ST.beat + k * (M.order.chimeStep ?? .12), 1])));
    per.forEach(p => p.sort((a, b) => a[0] - b[0]));
    // 駆け上がり: 左の文字から順に 駆け上がりの音1つずつで跳ねる（出たあとの文字だけ）
    for (const b of NOTES.finale || []) items.forEach((it, g) => {          // 最後の音: 全部の文字が一緒に跳ねる
      const tt = (b - b0) * ST.beat; if (per[g].length && tt > per[g][0][0] + 1e-3) per[g].push([tt, M.burst.runHop ?? .9]);
    });
    for (const r of runSec(ST)) items.forEach((it, g) => {
      const tt = r[Math.min(r.length - 1, Math.floor(it.u * r.length))];
      if (per[g].length && tt > per[g][0][0] + 1e-3) per[g].push([tt, M.burst.runHop ?? .9]);
    });
    per.forEach(p => p.sort((a, b) => a[0] - b[0]));
    return { map, per, alpPer, off: ST.off };
  }
  let MAP = null;
  function applyMotion() {
    const r = rng(M.seed);
    MAP = mapHits();
    items.forEach((it, i) => { const p = MAP.per[i]; it.mapHits = p; it.alpHits = MAP.alpPer[i]; it.mapStart = p.length ? p[0][0] - MAP.off : undefined; });
    const rank = new Map();   // 「ランダム」の順番
    for (const row of [0, 1, 2]) { const g = items.filter(q => q.row === row); const keys = g.map(() => r()); const sorted = [...keys].sort(); g.forEach((q, i) => rank.set(q, sorted.indexOf(keys[i]))); }
    const idx = it => { const f = M.order.from;
      return f === 'end' ? it.n - 1 - it.k : f === 'center' ? Math.abs(it.k - (it.n - 1) / 2) : f === 'random' ? rank.get(it) : it.k; };
    for (const it of items) {
      it.rDepth = r() - .5; it.ph = r() * 6.28; it.jit = r();
      it.sx = r() < .5 ? -1 : 1; it.sy = r() < .5 ? -1 : 1; it.sz = r() < .5 ? -1 : 1; it.sw = r() < .5 ? -1 : 1;
      const o = M.order;
      it.hits = [];
      if (o.mode === 'map' && it.mapStart !== undefined) {
        it.start = it.mapStart;
      } else if ((o.mode === 'notes' || o.mode === 'map') && RUN.length) {
        const ST = soundTimes(M.sound);
        const n = Math.round([o.note1, o.note2, o.note3][it.row] - 1 + idx(it) * [o.step1, o.step2, o.step3][it.row]);
        const beat = RUN[Math.max(0, Math.min(RUN.length - 1, n))];
        it.start = (beat - ST.b0) * ST.beat - ST.off + it.jit * o.jitter;
      } else it.start = [o.row1, o.row2, o.row3][it.row] + idx(it) * [o.stagger1, o.stagger2, o.stagger3][it.row] + it.jit * o.jitter;
      it.depth = [M.rise.depth1, M.rise.depth2, M.rise.depth3][it.row] + it.rDepth * M.rise.random;
      it.burst = Array.from({ length: 12 }, () => [r() - .5, r() - .5, r() - .5, r() - .5, r(), r() - .3, r(), r()]);
      it.mat.metalness = M.look.metalness; it.mat.roughness = M.look.roughness; it.mat.clearcoat = M.look.clearcoat; it.mat.envMapIntensity = M.look.env; it.mat.emissiveIntensity = M.look.glow ?? 0;
      GR.uSat.value = M.look.sat ?? 1; GR.uCon.value = M.look.contrast ?? 1; GR.uGain.value = M.look.gain ?? 1; GR.uWarm.value = M.look.warm ?? 0; GR.uHi.value = M.look.highlight ?? 1;
    }
  }
  applyMotion();

  // ダイヤモンドダストと雪
  const dr = rng(3);
  const ND = 520, NS = 420, N = ND + NS;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  const Y0 = -KVH * .55, YR = KVH * 1.0;
  for (let i = 0; i < N; i++) {
    const snow = i >= ND;
    pos[i * 3] = (dr() - .5) * (snow ? 1.5 : 1.25);
    pos[i * 3 + 1] = Y0 + dr() * YR;
    pos[i * 3 + 2] = .02 + dr() * (snow ? .32 : .45);     // 雪はカメラの手前に来ないように
    seed[i * 4] = dr() * 6.28;
    seed[i * 4 + 1] = snow ? .02 + dr() * .03 : .004 + dr() * .01;
    seed[i * 4 + 2] = snow ? .008 + dr() * .01 : .003 + dr() * .005;
    seed[i * 4 + 3] = snow ? 1 + dr() * .99 : 0;     // 雪は 1〜2（小数の部分で 量を減らすときの順番）
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const du = { uTime: { value: 0 }, uScale: { value: 800 }, uWorld: { value: world }, uIntro: { value: 0 }, uSize: { value: 1 }, uYMin: { value: Y0 }, uYRange: { value: YR }, uSnow: { value: .8 }, uSnowSize: { value: 1 }, uFlash: { value: 0 } };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ vertexShader: dustVS, fragmentShader: dustFS, uniforms: du,
    transparent: true, depthWrite: false, depthTest: false, ...ADD }));
  dust.renderOrder = 30; dust.frustumCulled = false; group.add(dust);

  // 文字にまとわりつくキラキラ: 文字の表面の明るいところに付いて 文字と一緒に動き またたく。一部は文字のふちを回る
  const GU = { uT: { value: 0 }, uScale: du.uScale, uWorld: du.uWorld, uFlash: du.uFlash, uGSize: { value: 1 } };
  for (const it of items) {
    const g = it.g, gp = it.mesh.geometry.attributes.position, guv = it.mesh.geometry.attributes.uv;
    const px = g.canvas.getContext('2d').getImageData(0, 0, g.w, g.h).data;
    const cand = [];
    for (let v = 0; v < gp.count; v++) {
      if (gp.getZ(v) <= 0) continue;
      const ix = Math.min(g.w - 1, Math.round(guv.getX(v) * (g.w - 1))), iy = Math.min(g.h - 1, Math.round((1 - guv.getY(v)) * (g.h - 1)));
      const o = (iy * g.w + ix) * 4; if (px[o + 3] < 200) continue;
      const lum = (px[o] * .3 + px[o + 1] * .59 + px[o + 2] * .11) / 255;
      cand.push([v, Math.pow(lum, 4)]);
    }
    if (!cand.length) continue;
    const gr = rng(500 + it.gi), tot = cand.reduce((a, c) => a + c[1], 0);
    const N = Math.max(8, Math.min(40, Math.round(it.w * it.h * 14000)));
    const P = new Float32Array(N * 3), A = new Float32Array(N * 4);
    for (let n = 0; n < N; n++) {
      let q = gr() * tot, c = cand[0]; for (const cc of cand) { q -= cc[1]; if (q <= 0) { c = cc; break; } }
      P[n * 3] = gp.getX(c[0]); P[n * 3 + 1] = gp.getY(c[0]); P[n * 3 + 2] = gp.getZ(c[0]) + .0015;
      const orbit = gr() < .4;
      A[n * 4] = gr() * 6.28; A[n * 4 + 1] = .6 + gr() * 1.8; A[n * 4 + 2] = (.004 + gr() * .006) * (gr() < .15 ? 1.8 : 1); A[n * 4 + 3] = orbit ? (.25 + gr() * .35) * Math.min(it.w, it.h) : 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aG', new THREE.BufferAttribute(A, 4));
    const mat = new THREE.ShaderMaterial({ vertexShader: glitVS, fragmentShader: glitFS, uniforms: { ...GU, uOp: { value: 0 } },
      transparent: true, depthWrite: false, depthTest: false, ...ADD });
    const pts = new THREE.Points(geo, mat); pts.renderOrder = 32; pts.frustumCulled = false;
    it.mesh.add(pts); it.glit = mat;
  }

  // 文字が止まったときのきらめき（時間を決めれば位置が決まる。巻き戻しても同じ）
  const BMAX = 12, NB = items.length * BMAX, bpos = new Float32Array(NB * 3), blife = new Float32Array(NB), bsize = new Float32Array(NB);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  bg.setAttribute('aLife', new THREE.BufferAttribute(blife, 1));
  bg.setAttribute('aSize', new THREE.BufferAttribute(bsize, 1));
  const bu = { uScale: du.uScale, uWorld: du.uWorld };
  const bursts = new THREE.Points(bg, new THREE.ShaderMaterial({ vertexShader: burstVS, fragmentShader: burstFS, uniforms: bu,
    transparent: true, depthWrite: false, depthTest: false, ...ADD }));
  bursts.renderOrder = 31; bursts.frustumCulled = false; inner.add(bursts);

  // 雪（p5.js）: 奥の雪は文字の後ろ（文字の奥行きで隠れる）・手前の雪は文字の前に 画面いっぱいに重ねる
  let snow = null;
  try { snow = await Promise.race([import('../snow_p5/snow.js').then(m => m.createSnow()), new Promise((_, rej) => setTimeout(rej, 8000))]); } catch (e) { snow = null; }
  const snowVS = `varying vec2 vUv; uniform float uDepth; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., uDepth, 1.); }`;
  const snowFS = `varying vec2 vUv; uniform sampler2D map; uniform float uOpacity; void main(){ gl_FragColor = texture2D(map, vUv) * uOpacity; }`;
  const snowQuads = snow ? [snow.back, snow.front].map((cv, k) => {
    const tx = new THREE.CanvasTexture(cv); tx.premultiplyAlpha = true; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
    const m = new THREE.ShaderMaterial({ vertexShader: snowVS, fragmentShader: snowFS, uniforms: { map: { value: tx }, uOpacity: { value: 1 }, uDepth: { value: k ? -1 : .99 } },
      transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: !k });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    q.renderOrder = k ? 40 : 25; q.frustumCulled = false; group.add(q);
    return q;
  }) : null;
  const snowAt = new THREE.Vector3(), snowBelow = new THREE.Vector3();
  let snowLastT = null, snowLastX = null, snowLastY = null, snowAng = 0, snowAngT = null;
  function renderSnow(t, camera, heightPx, yc, flash) {
    if (!snow) return;
    const aspect = camera && camera.aspect ? camera.aspect : 1;
    const Wp = heightPx * aspect;
    if (snow.resize(Wp, heightPx)) snowQuads.forEach(q => { q.material.uniforms.map.value.dispose(); });
    // 画面の動き: KVの上のロゴの中心が 画面でどれだけずれたか
    let panX = 0, panY = 0;
    if (camera) {
      camera.updateMatrixWorld(); snowAt.set(0, yc, .012); group.localToWorld(snowAt); snowAt.project(camera);
      const x = snowAt.x * .5 * Wp, y = -snowAt.y * .5 * heightPx;
      if (snowLastX !== null && Math.abs(x - snowLastX) < heightPx * .25 && Math.abs(y - snowLastY) < heightPx * .25) { panX = x - snowLastX; panY = y - snowLastY; }
      snowLastX = x; snowLastY = y;
      // 雪の落ちる向き: KVの「下」が画面でどちらを向いているか（スマホを傾けても KVの上から下へ降る）
      snowBelow.set(0, yc - .1, .012); group.localToWorld(snowBelow); snowBelow.project(camera);
      const dx = snowBelow.x * .5 * Wp - x, dy = -snowBelow.y * .5 * heightPx - y;
      if (dx * dx + dy * dy > 1) {
        const target = Math.atan2(-dx, dy);
        const k = snowAngT === null || t - snowAngT > .5 || t < snowAngT ? 1 : 1 - Math.exp(-(t - snowAngT) * 10);
        let d = target - snowAng; d = Math.atan2(Math.sin(d), Math.cos(d));
        snowAng += d * k; snowAngT = t;
      }
      snowQuads[0].material.uniforms.uDepth.value = Math.min(.9999, Math.max(-1, snowAt.z));
    }
    let dt = snowLastT === null ? 0 : t - snowLastT; if (dt < 0 || dt > .25) dt = 1 / 60; snowLastT = t;
    const D = M.dust;
    const alpha = Math.min(1, Math.max(0, (t + soundTimes(M.sound).off) / Math.max(.01, D.intro * 1.5))) * opacity;
    snow.step(dt, { amount: D.snow ?? .8, size: D.snowSize ?? 1, alpha, flash, panX, panY, ph: heightPx, angle: snowAng });
    snowQuads.forEach(q => { q.material.uniforms.map.value.needsUpdate = true; q.visible = alpha > .001; });
  }

  if (layer !== null) group.traverse(o => o.layers.set(layer));
  group.visible = false;

  let t0 = null, opacity = 1;
  const wsc = new THREE.Vector3();
  const sin = Math.sin;
  // 時間 t（秒・動き始めから）のときの姿にする
  function render(t, camera, heightPx) {
    if (camera && camera.isPerspectiveCamera) du.uScale.value = heightPx / (2 * Math.tan(camera.fov * Math.PI / 360));
    group.getWorldScale(wsc); du.uWorld.value = wsc.x;
    const D = M.dust, I = M.idle, B = M.burst, L = M.layout;
    const yc = KVH / 2 - place.top * KVH - place.height * KVH / 2;
    // 大きさと傾きは ロゴの中心（0, yc）を軸にする。tilt: プラスで左が上がる（ラジアン）
    const phi = -(L.tilt ?? 0), a = yc * L.scale;
    inner.scale.setScalar(L.scale); inner.rotation.z = phi;
    inner.position.x = a * Math.sin(phi); inner.position.y = yc - a * Math.cos(phi) + L.y;
    du.uTime.value = t * D.speed + 50; GU.uT.value = t; GU.uGSize.value = M.burst.glitterSize ?? 1; du.uSize.value = D.size; du.uSnow.value = snow ? 0 : D.snow ?? .8; du.uSnowSize.value = D.snowSize ?? 1;
    // ダイヤモンドダストは 音が鳴り始めたところから（文字が出る前から）
    du.uIntro.value = Math.min(1, Math.max(0, (t + soundTimes(M.sound).off) / Math.max(.01, D.intro))) * opacity * D.amount;
    const it2 = t * I.speed;
    const ST = soundTimes(M.sound), sb = (t + ST.off) / ST.beat;                  // 音の拍（書き出しの頭から）
    const pr = Math.min(1, Math.max(0, (t + ST.off - ST.at(I.pulseFrom)) / (2 * ST.beat)));
    // ベース: 今の曲の位置（ループで戻る）の少し前までに鳴った音を集める
    const song = t + ST.off, loopLen = ST.to - ST.from;
    const pos = ST.loop && song >= ST.to ? ST.from + (song - ST.from) % loopLen : song, looped = ST.loop && song >= ST.to;
    const hits = [];
    const CHIME = (NOTES.chime || []).map(n => (n[0] - ST.b0 + (M.burst.runShift ?? 0)) * ST.beat);   // ダストと光は 駆け上がりと一緒にずらす
    // チャイム: 全体のダストが光る
    let flash = 0;
    for (const nt of CHIME) { let a = pos - nt; if (a < 0 && looped && nt >= ST.from - 1e-6) a += loopLen;
      if (a >= 0) flash = Math.max(flash, (1 - Math.exp(-a / .06)) * Math.exp(-a / Math.max(.1, B.flashLife ?? 1.8))); }
    // 最後の音: 全体がもう一度強く光る
    const FIN = (NOTES.finale || []).map(b => (b - ST.b0) * ST.beat);
    for (const nt of FIN) { const a = pos - nt;
      if (a >= 0) flash = Math.max(flash, (B.finale ?? 1.6) * (1 - Math.exp(-a / .04)) * Math.exp(-a / Math.max(.1, B.flashLife ?? 1.8))); }
    du.uFlash.value = flash * (B.flash ?? 1);
    renderSnow(t, camera, heightPx, yc, flash * (B.flash ?? 1));
    const useMap = M.order.mode === 'map';
    if (useMap) items.forEach((it, gi) => it.mapHits.forEach(([nt, v], hi) => {
      let tau = pos - nt;
      if (tau < 0 && looped && nt >= ST.from - 1e-6) tau += loopLen;
      if (hi === 0 && Math.abs(song - nt - tau) < 1e-6) return;     // 1回目は現れる音（跳ねない）
      if (tau >= 0 && tau < Math.max(I.bassDecay, I.bellDecay ?? 0) * 6) hits.push([tau, gi, v]);
    }));
    else if (I.bassMode === 'notes') for (let ni = 0; ni < NOTES.bass.length; ni++) {
      const [b, , vel] = NOTES.bass[ni];
      const nt = (b - ST.b0) * ST.beat;
      let tau = pos - nt;
      if (tau < 0 && looped && nt >= ST.from - 1e-6) tau += loopLen;
      if (tau >= 0 && tau < Math.max(I.bassDecay, I.bellDecay ?? 0) * 6) hits.push([tau, ni % items.length, vel / 100]);   // 音の順に 1文字ずつ
    }
    for (const it of items) {
      const tau = t - it.start, m = it.mesh, sh = it.shadow;
      for (let n = 0; n < BMAX; n++) blife[items.indexOf(it) * BMAX + n] = 0;
      if (tau <= 0) { m.visible = sh.visible = false; continue; }
      m.visible = sh.visible = true;
      const ramp = 1 - Math.exp(-tau / Math.max(.05, I.rampIn));
      // 行ごとの出方: ka 動きの大きさ・tq 速さをかけた時間
      const ka = [M.rows.amp1, M.rows.amp2, M.rows.amp3][it.row], tq = tau * [M.rows.speed1, M.rows.speed2, M.rows.speed3][it.row];
      const z = it.depth * (1 - spring(tq, M.rise.dur, M.rise.bounce)) + I.float * sin(it2 * 1.1 + it.ph) * ramp;
      // 拍ごとの弾み: 音の拍に合わせて 文字が順に小さく跳ねる
      let hop = 0, bh = 0, bt = 0, bell = 0;
      if (useMap || I.bassMode === 'notes') {
        // ベースの音: 割り当てた文字が跳ねて 少し傾く。まわりの文字は近いほど強く 少し遅れて引っ張られ 跳ねた文字の方へ傾く
        for (const [ht, gi, v] of hits) {
          let w = 1, lag = 0, dir = it.sw;
          if (gi !== it.gi) {
            if (I.bassPull <= 0) continue;
            const src = items[gi], ddx = src.x - it.x, d = Math.hypot(ddx, src.y - it.y) / Math.max(1e-4, I.bassReach);
            if (d > 3) continue;
            w = I.bassPull * Math.exp(-d * d); lag = I.bassLag * d; dir = -Math.sign(ddx);
          }
          const h2 = ht - lag; if (h2 <= 0) continue;
          const att = Math.max(.005, I.bassAttack ?? .025), sm = Math.min(1, Math.max(0, I.bassSmooth ?? 0)), dc = Math.max(.03, I.bassDecay);
          // 滑らかさ 0: すっと上がって すっと戻る  1: ゆっくり丸く上がり 丸く戻る
          const ra = 1 - Math.exp(-h2 / att), rs = Math.min(1, h2 / (att * 3)), rise = ra + (rs * rs * (3 - 2 * rs) - ra) * sm;
          const fall = Math.exp(-h2 / dc) * (1 - sm) + Math.exp(-Math.pow(h2 / (dc * 1.3), 2)) * sm;
          const e = rise * fall;
          bh += w * v * e; bt += w * v * e * dir;
          bell += w * v * dir * Math.sin(h2 * (I.bellFreq ?? 1.1) * Math.PI * 2) * Math.exp(-h2 / Math.max(.05, I.bellDecay ?? 1.1)) * (1 - Math.exp(-h2 / .03));
        }
      } else {
        const ph = (((sb - it.gi * I.pulseWave) % I.pulseEvery) + I.pulseEvery) % I.pulseEvery / I.pulseEvery;
        hop = ph < .3 ? Math.sin(ph / .3 * Math.PI) : 0;
      }
      const dy = -M.drop.amp * ka * [M.rows.lift1, M.rows.lift2, M.rows.lift3][it.row] * spring(tq, M.drop.dur, M.drop.bounce) + I.bob * sin(it2 * 1.3 + it.ph) * ramp + I.pulse * hop * pr + I.bassHop * bh * ramp;
      const dx = it.sw * M.sway.amp * ka * spring(tq, M.sway.dur, M.sway.bounce) + I.drift * sin(it2 * .9 + it.ph * 2) * ramp;
      const sc = 1 - (1 - M.scale.from) * ka * spring(tq, M.scale.dur, M.scale.bounce);
      const inflate = 1 - (1 - M.inflate.from) * ka * spring(tq, M.inflate.dur, M.inflate.bounce);
      const sp = spring(tq, M.spin.dur, M.spin.bounce) * ka;
      const ry = [M.rows.y1, M.rows.y2, M.rows.y3][it.row], iy = it.y + ry;
      m.position.set(it.x + dx, iy + dy, z);
      // アルペジオ: 音が鳴ると その文字が振り子のように揺れて おさまる
      let sw = 0, ah = 0;
      for (const [nt, v] of it.alpHits) {
        let a = pos - nt;
        if (a < 0 && looped && nt >= ST.from - 1e-6) a += loopLen;
        if (a < 0 || a > I.alpDecay * 6) continue;
        sw += v * Math.sin(a * I.alpFreq * Math.PI * 2) * Math.exp(-a / Math.max(.05, I.alpDecay)) * (1 - Math.exp(-a / .02));
        ah += v * (1 - Math.exp(-a / .03)) * Math.exp(-a / Math.max(.03, I.alpDecay * .5));   // 上へ小さく跳ねて戻る
      }
      m.rotation.set(it.sx * M.spin.x * sp + I.rotX * sin(it2 * .7 + it.ph) * ramp,
                     it.sy * M.spin.y * sp + I.rotY * sin(it2 * .55 + it.ph) * ramp,
                     it.sz * M.spin.z * sp + I.rotZ * sin(it2 * 1.1 + it.ph) * ramp - I.bassTilt * bt * ramp + I.alpSway * sw * it.sw * ramp);
      m.position.y += I.alpHop * ah * ramp;
      // ベルの振れ: 文字の上の端を支点に回すので 中心は横へずれて少し上がる
      const th = (I.bellSwing ?? 0) * bell * ramp;
      if (th) { m.rotation.z += th; const hh = it.h * sc / 2; m.position.x += hh * Math.sin(th); m.position.y += hh * (1 - Math.cos(th)); }
      m.scale.set(sc, sc, sc * inflate);
      const a = Math.min(1, tq / Math.max(.01, M.order.fade)) * opacity;
      it.mat.opacity = a;
      it.halo.material.opacity = a * (M.look.halo ?? 0); it.halo.visible = it.halo.material.opacity > .001;
      if (it.glit) it.glit.uniforms.uOp.value = a * (B.glitter ?? 1);
      const so = M.shadow.offset;
      sh.position.set(it.x + dx + z * .22 * so, iy + dy - z * .3 * so, .002);
      sh.scale.setScalar(sc * (1 + z * 1.2 * so));
      sh.material.opacity = a * M.shadow.opacity * Math.max(0, 1 - z * 1.6);
      // きらめき: チャイムの音で 左の文字から右の文字へ順に（ループでもくり返す）
      let age = -1;
      if (B.mode !== 'appear' && CHIME.length) {
        for (const nt of CHIME) {
          const rn = runOf(ST, nt);           // 駆け上がりがあれば その音で 左の文字から順に
          const tt = rn ? rn[Math.min(rn.length - 1, Math.floor(it.u * rn.length))] : nt + B.sweep * it.u;
          let a = pos - tt;
          if (a < 0 && looped && tt >= ST.from - 1e-6) a += loopLen;
          if (a >= 0 && (age < 0 || a < age)) age = a;
        }
      }
      if (B.mode !== 'chime' || !CHIME.length) { const a2 = tq - B.at; if (a2 >= 0 && (age < 0 || a2 < age)) age = a2; }
      // 最後の音: すべての文字のまわりで 同時にパッと（広がりと大きさを finale 倍）
      let fin = 1;
      for (const nt of FIN) { const a = pos - nt; if (a >= 0 && (age < 0 || a < age)) { age = a; fin = B.finale ?? 1.6; } }
      const base = items.indexOf(it) * BMAX;
      for (let n = 0; n < Math.min(BMAX, B.count); n++) {
        const q = it.burst[n], life = B.life * (1 + q[6] * .3), f = age / life, i = base + n;
        if (age <= 0 || f >= 1) { blife[i] = 0; continue; }
        blife[i] = (1 - f) * opacity;
        bsize[i] = (.012 + q[7] * .014) * B.size * Math.sqrt(fin);
        bpos[i * 3] = it.x + q[0] * .04 * B.spread * fin + q[3] * .05 * B.spread * fin * age;
        bpos[i * 3 + 1] = iy + q[1] * .04 * B.spread * fin + (.01 + q[4] * .04) * fin * age;
        bpos[i * 3 + 2] = it.depth + .02 + q[2] * .03 + q[5] * .04 * age;
      }
    }
    bg.attributes.position.needsUpdate = true; bg.attributes.aLife.needsUpdate = true; bg.attributes.aSize.needsUpdate = true;
  }
  return {
    group,
    get motion() { return M; },
    get glyphs() { return items.map(it => ({ row: it.row, start: it.start })); },
    get notes() { return NOTES; },
    get runNotes() { return RUN; },
    get noteMap() { return MAP.map; },     // 今の割り当て（決まりから作ったものを含む）
    setMotion(m) { M = mergeMotion(m); applyMotion(); },
    start(now) { t0 = now; group.visible = true; },
    reset() { t0 = null; group.visible = false; },
    setOpacity(a) { opacity = a; },
    render(t, camera, heightPx) {
      group.visible = true;
      // 曲全体をくり返すとき: 曲が終わったら 間のあいだに ロゴを消していく
      const S = M.sound, o = opacity;
      if (S.whole && S.dur) opacity *= 1 - Math.min(1, Math.max(0, (t + soundTimes(S).off + (S.lag || 0) - S.dur) / Math.max(.2, (S.gap ?? 2) * .7)));
      render(t, camera, heightPx); opacity = o;
    },
    // now: 秒  camera: 描くカメラ  heightPx: 描く画面の高さ(px)
    update(now, camera, heightPx) { if (t0 !== null) render(now - t0, camera, heightPx); },
  };
}

// ---------- 道具からの中継を受け取る ----------
// 道具で数値を変えると サーバー（ar-phone.py）を通ってここに届く。replay が true なら最初から動かし直す
export function watchLiveMotion(logo, { onReplay } = {}) {
  let v = -1, stopped = false;
  (async function loop() {
    while (!stopped) {
      try {
        const r = await fetch(`/live-motion?v=${v}`, { cache: 'no-store' });
        if (!r.ok) return;                       // 中継のないサーバーでは何もしない
        const d = await r.json();
        if (d.v !== v) {
          const first = v < 0; v = d.v;
          if (d.motion && d.motion.motion) {
            logo.setMotion(d.motion.motion);
            if (d.motion.replay && !first && onReplay) onReplay();
          }
        }
      } catch (e) { await new Promise(res => setTimeout(res, 2000)); }
    }
  })();
  return () => { stopped = true; };
}

// ---------- 音に合わせた時計 ----------
// 音は Web Audio で鳴らす。ループのつなぎ目で途切れず 動きの時間を音の時計にそろえられる
// loop: 音の長さ（秒）を受け取って {from, to, loop} を返す関数
export function createSoundClock(src, { loop } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iPhoneのマナーモードでも鳴らす
  const gain = ctx.createGain(); gain.connect(ctx.destination);
  let buffer = null, node = null, t0 = null, muted = false, volume = 1;
  // ローディング画面で先に読み込んでいれば それを使う（同じ音を2回ダウンロードしない）
  const pre = globalThis.__preload && globalThis.__preload[new URL(src, location.href).href];
  const ready = (pre || fetch(src).then(r => r.arrayBuffer())).then(b => b.slice(0))
    .then(b => new Promise((ok, ng) => ctx.decodeAudioData(b, ok, ng))).then(b => { buffer = b; }).catch(() => {});
  let lag = 0, looped = null, loopKey = '';
  // ループ用の音: ループの終わりの xfade 秒で 戻り先の直前の音へ少しずつ切り替える（戻った瞬間に 響きが途切れたり急に現れたりしない）
  function loopBuffer(L) {
    const fromB = L.from + L.lag, toB = L.to + L.lag, X = Math.max(0, Math.min(L.xfade, fromB));
    const key = [fromB, toB, X, buffer.length].join();
    if (key === loopKey) return looped;
    const sr = buffer.sampleRate, n = Math.ceil(toB * sr), len = Math.round((toB - fromB) * sr), x0 = n - Math.round(X * sr);
    const out = ctx.createBuffer(buffer.numberOfChannels, n, sr);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const src = buffer.getChannelData(c), dst = out.getChannelData(c);
      dst.set(src.subarray(0, Math.min(n, src.length)));
      for (let i = Math.max(0, x0); i < n; i++) {
        const p = (i - x0) / Math.max(1, n - x0), a = Math.cos(p * Math.PI / 2), b = Math.sin(p * Math.PI / 2);
        dst[i] = (i < src.length ? src[i] : 0) * a + (src[i - len] || 0) * b;
      }
    }
    loopKey = key; looped = out;
    return out;
  }
  let whole = 0;   // 曲全体をくり返すときの 1回の長さ（曲の長さ＋間）
  function play() {
    if (node) { try { node.stop(); } catch (e) {} node.disconnect(); node = null; }
    if (!buffer) return;
    node = ctx.createBufferSource();
    const L = loop && loop(buffer.duration);
    whole = L && L.whole ? buffer.duration + (L.gap || 0) : 0;
    lag = L ? L.lag || 0 : 0;
    if (L && L.loop) { node.buffer = loopBuffer(L); node.loop = true; node.loopStart = L.from + lag; node.loopEnd = L.to + lag; }
    else node.buffer = buffer;
    node.connect(gain); node.start();
  }
  return {
    get muted() { return muted; },
    ready,
    // iPhoneでは 指で触れたときに音の準備をしておかないと あとから鳴らせない
    unlock() {
      ctx.resume();
      const b = ctx.createBuffer(1, 1, 22050), n = ctx.createBufferSource(); n.buffer = b; n.connect(ctx.destination); n.start(0);
    },
    async restart() { await ctx.resume().catch(() => {}); await ready; play(); t0 = ctx.currentTime; },
    // 音を止めて 時計を始める前に戻す
    stop() { if (node) { try { node.stop(); } catch (e) {} node.disconnect(); node = null; } t0 = null; },
    setMuted(m) { muted = m; gain.gain.value = m ? 0 : volume; },
    // 音の大きさ 0〜1（ミュート中は 解除したときの大きさとして覚えておく）
    get volume() { return volume; },
    setVolume(v) { volume = Math.min(1, Math.max(0, v)); gain.gain.value = muted ? 0 : volume; },
    // 動きの時間（秒）。offset: 音の何秒目を動きの0秒にするか。まだ始めていなければ null
    time(offset = 0) {
      if (t0 === null) return null;
      // 曲全体のくり返し: 曲が終わって 間を空けたら 頭から鳴らし直す（動きも最初から）
      if (whole && ctx.currentTime - t0 >= whole) { play(); t0 = ctx.currentTime; }
      return ctx.currentTime - t0 - (ctx.outputLatency || ctx.baseLatency || 0) - lag - offset;
    },
  };
}
