// 雪（p5.js）: 冬の街に しんしんと降る雪
// 奥（文字の後ろ）と手前（文字の前）の2枚のキャンバスに描く。logo-3d.js がこれを画面に重ねる
//  - 遠くの雪: 細かくぼやけた粒。ゆっくり
//  - 中くらいの雪: ふわっとした綿雪と 六角の結晶。回りながら ひらひら揺れる。結晶は面が光に向くと きらっと光る
//  - 手前の雪: 大きくピントの外れた玉（ボケ）。少なく 速い
//  - 風: ノイズでゆっくり向きと強さが変わり ときどき弱い突風が来る
const P5_URL = 'https://cdn.jsdelivr.net/npm/p5@1.11.3/lib/p5.min.js';

function loadP5() {
  if (window.p5) return Promise.resolve(window.p5);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = P5_URL; s.onload = () => res(window.p5); s.onerror = rej;
    document.head.append(s);
  });
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export async function createSnow({ maxH = 1280 } = {}) {
  const P5 = await loadP5();
  const host = document.createElement('div'); host.style.display = 'none'; document.body.append(host);
  const p = await new Promise(res => new P5(q => {
    q.setup = () => { q.createCanvas(2, 2); q.pixelDensity(1); q.noLoop(); res(q); };
    q.draw = () => {};
  }, host));
  p.noiseSeed(7); p.randomSeed(7);
  const TAU = Math.PI * 2;

  // ---------- 雪の形（最初に1回だけ描いておく） ----------
  const gfx = s => { const g = p.createGraphics(s, s); g.pixelDensity(1); g.clear(); return g; };
  const radial = (ctx, x, y, r, stops) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [o, a] of stops) gr.addColorStop(o, `rgba(255,255,255,${a})`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  // 遠くの粒
  const dot = gfx(32); radial(dot.drawingContext, 16, 16, 16, [[0, 1], [.35, .75], [1, 0]]);
  // 綿雪: やわらかい玉がいくつか寄り集まった形
  const soft = Array.from({ length: 6 }, (_, k) => {
    const S = 96, g = gfx(S), c = g.drawingContext, r = rng(100 + k);
    const n = 5 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = r() * S * .16, rr = S * (.12 + r() * .16);
      radial(c, S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, rr, [[0, .55 + r() * .35], [.5, .35], [1, 0]]);
    }
    // 小さなとげ（結晶のかけら）
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU, d0 = S * (.1 + r() * .1), d1 = d0 + S * (.06 + r() * .1);
      c.lineWidth = 1 + r() * 1.2; c.beginPath();
      c.moveTo(S / 2 + Math.cos(a) * d0, S / 2 + Math.sin(a) * d0); c.lineTo(S / 2 + Math.cos(a) * d1, S / 2 + Math.sin(a) * d1); c.stroke();
    }
    return g;
  });
  // 結晶: 六本の腕に枝が生えた形（樹枝状）と 六角の板
  const crystal = Array.from({ length: 8 }, (_, k) => {
    const S = 160, g = gfx(S), c = g.drawingContext, r = rng(200 + k);
    const plateOnly = k >= 6;
    const L = S * (.36 + r() * .08), w = S * (.022 + r() * .018);
    const br = Array.from({ length: plateOnly ? 0 : 2 + Math.floor(r() * 3) }, () => {
      const t = .22 + r() * .62; return [t, (1 - t) * L * (.28 + r() * .45), w * (.55 + r() * .3)];
    });
    c.translate(S / 2, S / 2);
    c.shadowColor = 'rgba(255,255,255,.85)'; c.shadowBlur = S * .04;
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = 'rgba(255,255,255,.5)'; c.lineCap = 'round'; c.lineJoin = 'round';
    const hex = (rad) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); };
    if (plateOnly) {
      hex(L * .9); c.fill(); c.lineWidth = w * .8; c.stroke();
      hex(L * .55); c.lineWidth = w * .5; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
      c.lineWidth = w * .35;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * L * .9, Math.sin(a) * L * .9); c.stroke(); }
    } else {
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * TAU / 6);
        c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke();
        for (const [t, b, bw] of br) {
          c.lineWidth = bw; c.beginPath();
          c.moveTo(t * L + b * .5, -b * .866); c.lineTo(t * L, 0); c.lineTo(t * L + b * .5, b * .866); c.stroke();
        }
        // 腕の先の小さな板
        c.beginPath(); c.arc(L, 0, w * .9, 0, TAU); c.fill();
        c.restore();
      }
      const pr = S * (.05 + r() * .06); hex(pr); c.fill(); c.lineWidth = w * .5; c.stroke();
    }
    return g;
  });
  // 手前のボケ: 縁が少し明るい丸
  const bokeh = gfx(192); radial(bokeh.drawingContext, 96, 96, 96, [[0, .3], [.55, .34], [.8, .42], [.93, .18], [1, 0]]);
  // きらめき: 細い十字の光
  const glint = (() => {
    const S = 96, g = gfx(S), c = g.drawingContext;
    radial(c, S / 2, S / 2, S * .16, [[0, 1], [1, 0]]);
    for (const [sx, sy] of [[1, .05], [.05, 1]]) {
      c.save(); c.translate(S / 2, S / 2); c.scale(sx, sy);
      radial(c, 0, 0, S / 2, [[0, .9], [.25, .35], [1, 0]]); c.restore();
    }
    return g;
  })();

  // ---------- 雪の粒 ----------
  // 大きさと速さは 画面の高さを1とした値。z: 0（遠い）〜1（近い）
  const r = rng(11);
  const flakes = [];
  // 傾けると雪の降る範囲が広がるので 粒は2倍用意して 範囲の広さに合わせて出す数を変える
  // x, y は降る範囲の中の位置（0〜1）
  const add = (n, make) => { for (let i = 0; i < n * 2; i++) flakes.push({ ...make(), o: r() * 2, x: r(), y: r(), ph: r() * TAU, rot: r() * TAU, tb: r() * TAU }); };
  // 遠くの粒（奥）
  add(380, () => ({ kind: 0, back: true, z: .05 + r() * .25, size: .0035 + r() * .004, vy: .035 + r() * .03, a: .35 + r() * .35,
    sway: .004 + r() * .006, sf: .5 + r() * .6, rv: 0, tv: 0, spr: dot }));
  // 中くらいの雪: 半分は文字の後ろ 半分は手前
  add(170, () => {
    const cr = r() < .35, z = .35 + r() * .4;
    return { kind: cr ? 2 : 1, back: r() < .5, z, size: (cr ? .017 : .015) * (.6 + r() * .8) * (.6 + z), vy: .05 + z * .07 + r() * .02,
      a: .7 + r() * .3, sway: .008 + r() * .014, sf: .6 + r() * .9, rv: (r() - .5) * 1.6, tv: (.4 + r() * 1.2) * (r() < .5 ? -1 : 1),
      spr: cr ? crystal[Math.floor(r() * crystal.length)] : soft[Math.floor(r() * soft.length)] };
  });
  // 手前のボケ
  add(8, () => ({ kind: 3, back: false, z: .9 + r() * .1, size: .05 + r() * .07, vy: .16 + r() * .1, a: .05 + r() * .07,
    sway: .02 + r() * .02, sf: .3 + r() * .4, rv: 0, tv: 0, spr: bokeh }));

  // ---------- 描く先のキャンバス ----------
  let W = 2, H = 2, aspect = 1;
  const back = p.createGraphics(2, 2), front = p.createGraphics(2, 2);
  back.pixelDensity(1); front.pixelDensity(1);
  function resize(w, h) {
    const s = Math.min(1, maxH / h);
    const nw = Math.max(2, Math.round(w * s)), nh = Math.max(2, Math.round(h * s));
    if (nw === W && nh === H) return false;
    W = nw; H = nh; aspect = W / H;
    back.resizeCanvas(W, H); front.resizeCanvas(W, H);
    return true;
  }

  let T = 0;
  const M = .12;   // 画面の外の余白
  // dt: 進める秒  amount: 量 0〜1  size: 大きさの倍率  alpha: 全体の濃さ  flash: チャイムの光 0〜1  pan: 画面がずれた量（px）
  // angle: 降る向きの傾き（ラジアン）。0で画面の下へ降る。KVの下の向きに合わせて回す
  const base = (aspect0 => (aspect0 + 2 * M) * (1 + 2 * M));
  function step(dt, { amount = .8, size = 1, alpha = 1, flash = 0, panX = 0, panY = 0, pw = W, ph = H, angle = 0 } = {}) {
    dt = Math.max(0, Math.min(.1, dt)); T += dt;
    // 風: 少し右へ。ゆっくり変わり ときどき弱い突風
    const gust = Math.pow(p.noise(T * .12, 3.1), 3) * 2.2;
    const wind = .012 + (p.noise(T * .05, 9.7) - .5) * .05 + gust * .025;
    // 降る範囲: 回した画面がすっぽり入る長方形（画面の高さが1）
    const co0 = Math.cos(angle), si0 = Math.sin(angle), ac = Math.abs(co0), as = Math.abs(si0);
    const Dw = aspect * ac + as + 2 * M, Dh = aspect * as + ac + 2 * M;
    const lim = amount * (Dw * Dh) / base(aspect);
    // 画面のずれを 降る範囲の向きに直す
    const sx = panX / ph, sy = panY / ph;
    const px = (co0 * sx + si0 * sy) / Dw, py = (-si0 * sx + co0 * sy) / Dh;
    const cb = back.drawingContext, cf = front.drawingContext;
    cb.setTransform(1, 0, 0, 1, 0, 0); cf.setTransform(1, 0, 0, 1, 0, 0);
    cb.clearRect(0, 0, W, H); cf.clearRect(0, 0, W, H);
    if (alpha <= .001) return;
    for (const f of flakes) {
      // 画面の動きに合わせてずらす（近い雪ほど少し多く動く）
      const par = .9 + f.z * .35;
      f.x += px * par; f.y += py * par;
      const local = (p.noise(f.x * 1.3, f.y * 1.3, T * .15) - .5) * .05;
      const sw = Math.cos(T * f.sf * TAU * .5 + f.ph);
      f.x += (wind * (.35 + .65 * f.z) + local + sw * f.sway * f.sf) * dt / Dw;
      f.y += f.vy * (1 + gust * .25) * dt / Dh;
      f.rot += (f.rv + sw * .3 * Math.sign(f.rv || 1)) * dt; f.tb += f.tv * dt;
      if (f.y > 1) { f.y -= 1; f.x = r(); }
      if (f.y < 0) f.y += 1;
      f.x = (f.x % 1 + 1) % 1;
      if (f.o > lim) continue;
      const c = f.back ? cb : cf;
      const s = f.size * size * H;
      let a = f.a * alpha;
      // 降る範囲の上と下の端で少し薄く
      a *= Math.min(1, f.y * Dh / (M * 1.5)) * Math.min(1, (1 - f.y) * Dh / (M * 1.5));
      if (a <= .003) continue;
      // 降る範囲の位置 → 画面の位置（画面の中心を軸に angle だけ回す）
      const u = (f.x - .5) * Dw, v = (f.y - .5) * Dh;
      const X = (aspect / 2 + co0 * u - si0 * v) * H, Y = (.5 + si0 * u + co0 * v) * H;
      c.globalAlpha = a;
      if (f.kind === 0 || f.kind === 3) {
        c.setTransform(1, 0, 0, 1, X, Y);
        c.drawImage(f.spr.elt, -s / 2, -s / 2, s, s);
        continue;
      }
      // 回りながら傾く（結晶は 横から見ると細くなる）
      const tilt = f.kind === 2 ? .2 + .8 * Math.abs(Math.cos(f.tb)) : .75 + .25 * Math.abs(Math.cos(f.tb));
      const co = Math.cos(f.rot + angle), si = Math.sin(f.rot + angle);
      c.setTransform(co * tilt, si * tilt, -si, co, X, Y);
      c.drawImage(f.spr.elt, -s / 2, -s / 2, s, s);
      if (f.kind === 2) {
        // 面が光に向いたとき きらっと光る。チャイムでは一斉に
        const g = Math.pow(Math.max(0, Math.cos(f.tb + .4)), 24) * .9 + flash * (f.o < .6 ? 1 : 0) * (.6 + .4 * Math.sin(f.ph * 7 + T * 9));
        if (g > .02) {
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = Math.min(1, g) * alpha;
          const gs = s * (1.1 + g * .6);
          c.setTransform(1, 0, 0, 1, X, Y);
          c.drawImage(glint.elt, -gs / 2, -gs / 2, gs, gs);
          c.globalCompositeOperation = 'source-over';
        }
      }
    }
    cb.globalAlpha = 1; cf.globalAlpha = 1;
  }

  return {
    back: back.elt, front: front.elt,
    get size() { return [W, H]; },
    resize, step,
  };
}
