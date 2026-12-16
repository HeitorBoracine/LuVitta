// Prepara a marca a partir das artes em assets/brand (fonte-1 = rosa, fonte-2 = turquesa).
// Gera: logos para dentro do app, ícones PWA e camadas do ícone adaptativo do Android.
import sharp from "sharp";
import { mkdirSync, writeFileSync, existsSync } from "fs";

const SRC = { rose: "assets/brand/fonte-1.jpg", teal: "assets/brand/fonte-2.jpg" };
const TILE = { x: 250, y: 250, size: 1500 }; // quadrado arredondado dentro da imagem de 2000px

mkdirSync("public/brand", { recursive: true });

/** Recorta o quadrado e recorta as bordas arredondadas com transparência (sem franja branca). */
async function tileWithAlpha(file) {
  const crop = await sharp(file).extract({ left: TILE.x, top: TILE.y, width: TILE.size, height: TILE.size }).removeAlpha().toBuffer();
  const { data } = await sharp(crop).raw().toBuffer({ resolveWithObject: true });
  const n = TILE.size * TILE.size;
  // "fora" = pixels quase brancos CONECTADOS às bordas da imagem (o que é claro por dentro do desenho continua dentro)
  const bin = Buffer.alloc(n, 255);
  const W = TILE.size, seen = new Uint8Array(n), queue = new Int32Array(n);
  let qh = 0, qt = 0;
  const isWhite = (i) => 765 - (data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]) <= 100;
  const push = (i) => { if (!seen[i] && isWhite(i)) { seen[i] = 1; queue[qt++] = i; } };
  for (let k = 0; k < W; k++) { push(k); push((W - 1) * W + k); push(k * W); push(k * W + W - 1); }
  while (qh < qt) {
    const i = queue[qh++], x = i % W, y = (i / W) | 0;
    bin[i] = 0;
    if (x > 0) push(i - 1);
    if (x < W - 1) push(i + 1);
    if (y > 0) push(i - W);
    if (y < W - 1) push(i + W);
  }
  // erode ~4px (blur + limiar) para tirar o halo branco e suaviza a borda
  const e1 = await sharp(bin, { raw: { width: TILE.size, height: TILE.size, channels: 1 } }).blur(4).threshold(250).blur(1.2).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  if (e1.data.length !== n) throw new Error("máscara com tamanho inesperado: " + e1.data.length + " canais " + e1.info.channels);
  // RGBA cru (RGB do recorte + alfa suavizado)
  const rgba = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) { rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = e1.data[i]; }
  return { rgb: crop, rgba };
}

async function asPng(t, size) {
  return sharp(t.rgba, { raw: { width: TILE.size, height: TILE.size, channels: 4 } }).resize(size, size).png().toBuffer();
}

const tiles = {};
for (const [k, f] of Object.entries(SRC)) tiles[k] = await tileWithAlpha(f);

// 1) Logos para dentro do app (um por cor) + ícones web
for (const k of Object.keys(tiles)) writeFileSync(`public/brand/logo-${k}.png`, await asPng(tiles[k], 384));
writeFileSync("assets/icon.png", await asPng(tiles.rose, 1024));
writeFileSync("public/icons/icon-512.png", await asPng(tiles.rose, 512));
writeFileSync("public/icons/icon-192.png", await asPng(tiles.rose, 192));
console.log("Logos do app e ícones web gerados.");

const res = "android/app/src/main/res";
if (!existsSync(res)) { console.log("Sem pasta android — pulando ícones nativos."); process.exit(0); }

// 2) Ícone adaptativo (um conjunto por cor: rosa = padrão, turquesa = ic_launcher_teal*)
for (const [ck, sfx] of [["rose", ""], ["teal", "_teal"]]) {
// fundo = degradê liso ajustado ao fundo da arte; frente = só o estetoscópio.
const T = TILE.size;
const { data: px } = await sharp(tiles[ck].rgb).raw().toBuffer({ resolveWithObject: true });
const margin = Math.round(T * 0.1);
// ajuste de plano c(x,y)=a+bx+cy por canal, descartando o que destoa (o desenho)
const fit = () => {
  let keep = (x, y) => x > margin && x < T - margin && y > margin && y < T - margin;
  let coef = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let it = 0; it < 4; it++) {
    for (let ch = 0; ch < 3; ch++) {
      // mínimos quadrados 3x3
      let S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
      for (let y = margin; y < T - margin; y += 6) for (let x = margin; x < T - margin; x += 6) {
        if (!keep(x, y)) continue;
        const v = px[(y * T + x) * 3 + ch], r = [1, x / T, y / T];
        for (let i = 0; i < 3; i++) { B[i] += r[i] * v; for (let j = 0; j < 3; j++) S[i][j] += r[i] * r[j]; }
      }
      const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const D = det(S), sol = [];
      for (let c = 0; c < 3; c++) { const M = S.map((row, i) => row.map((v, j) => (j === c ? B[i] : v))); sol.push(det(M) / D); }
      coef[ch] = sol;
    }
    const prev = keep;
    keep = (x, y) => {
      if (!prev(x, y)) return false;
      const i = (y * T + x) * 3;
      let d = 0; for (let ch = 0; ch < 3; ch++) d += Math.abs(px[i + ch] - (coef[ch][0] + coef[ch][1] * x / T + coef[ch][2] * y / T));
      return d / 3 < 9;
    };
  }
  return coef;
};
const coef = fit();
const plane = (x, y) => coef.map((c) => Math.max(0, Math.min(255, c[0] + c[1] * x / T + c[2] * y / T)));

// alfa do estetoscópio = quanto o pixel difere do plano; cor "desmultiplicada" para compor igual ao original
const fg = Buffer.alloc(T * T * 4);
let bx0 = T, by0 = T, bx1 = 0, by1 = 0;
for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
  const i = (y * T + x) * 3, o = (y * T + x) * 4;
  const inner = x > margin * 0.6 && x < T - margin * 0.6 && y > margin * 0.6 && y < T - margin * 0.6;
  const bg = plane(x, y);
  let d = 0; for (let ch = 0; ch < 3; ch++) d += Math.abs(px[i + ch] - bg[ch]); d /= 3;
  let a = inner ? Math.min(1, Math.max(0, (d - 6) / 26)) : 0;
  if (a > 0.02) {
    for (let ch = 0; ch < 3; ch++) fg[o + ch] = Math.max(0, Math.min(255, Math.round((px[i + ch] - (1 - a) * bg[ch]) / a)));
    if (a > 0.4) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  }
  fg[o + 3] = Math.round(a * 255);
}
// mantém só o maior objeto conectado (descarta pontinhos de ruído nos cantos)
{
  const G = 4, gw = Math.floor(T / G);
  const mask = new Uint8Array(gw * gw), lab = new Int32Array(gw * gw);
  for (let gy = 0; gy < gw; gy++) for (let gx = 0; gx < gw; gx++) mask[gy * gw + gx] = fg[((gy * G) * T + gx * G) * 4 + 3] > 50 ? 1 : 0;
  let best = 0, bestId = 0, id = 0;
  for (let s0 = 0; s0 < gw * gw; s0++) {
    if (!mask[s0] || lab[s0]) continue;
    id++; const q = [s0]; lab[s0] = id; let cnt = 0;
    while (q.length) {
      const c = q.pop(); cnt++;
      const cx = c % gw, cy = (c / gw) | 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gw) continue;
        const ni = ny * gw + nx;
        if (mask[ni] && !lab[ni]) { lab[ni] = id; q.push(ni); }
      }
    }
    if (cnt > best) { best = cnt; bestId = id; }
  }
  bx0 = T; by0 = T; bx1 = 0; by1 = 0;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = Math.min(gw - 1, (x / G) | 0), gy = Math.min(gw - 1, (y / G) | 0);
    // vizinhança 3x3 do rótulo vencedor: preserva as bordas suaves/sombra do objeto
    let ok = false;
    for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1 && !ok; dx++) {
      const nx = gx + dx, ny = gy + dy;
      if (nx >= 0 && ny >= 0 && nx < gw && ny < gw && lab[ny * gw + nx] === bestId) ok = true;
    }
    const o = (y * T + x) * 4;
    if (!ok) { fg[o + 3] = 0; continue; }
    if (fg[o + 3] > 100) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  }
}
const bcx = (bx0 + bx1) / 2, bcy = (by0 + by1) / 2;
let R = 0;
for (let y = by0; y <= by1; y += 3) for (let x = bx0; x <= bx1; x += 3) if (fg[(y * T + x) * 4 + 3] > 100) R = Math.max(R, Math.hypot(x - bcx, y - bcy));
console.log("Estetoscópio:", bx0, by0, bx1, by1, "raio", Math.round(R));

const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const SAFE = 0.315; // fração do lado do ícone adaptativo (zona segura ~66% de diâmetro)
const fgImg = sharp(fg, { raw: { width: T, height: T, channels: 4 } });
for (const [d, m] of Object.entries(dens)) {
  const dir = `${res}/mipmap-${d}`, C = Math.round(108 * m);
  const sc = (SAFE * C) / R;
  // camada de frente
  const scaled = await fgImg.clone().resize(Math.round(T * sc), Math.round(T * sc)).png().toBuffer();
  const left = Math.round(C / 2 - bcx * sc), top = Math.round(C / 2 - bcy * sc);
  const base = sharp({ create: { width: C, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  // recorte para o canvas (a imagem escalada pode passar das bordas)
  const sw = Math.round(T * sc);
  const ex = Math.max(0, -left), ey = Math.max(0, -top);
  const vis = await sharp(scaled).extract({ left: ex, top: ey, width: Math.min(sw - ex, C - Math.max(0, left)), height: Math.min(sw - ey, C - Math.max(0, top)) }).png().toBuffer();
  writeFileSync(`${dir}/ic_launcher${sfx}_foreground.png`, await base.composite([{ input: vis, left: Math.max(0, left), top: Math.max(0, top) }]).png().toBuffer());
  // camada de fundo: o plano estendido por todo o canvas
  const bgBuf = Buffer.alloc(C * C * 3);
  for (let v = 0; v < C; v++) for (let u = 0; u < C; u++) {
    const x = bcx + (u - C / 2) / sc, y = bcy + (v - C / 2) / sc, p = plane(x, y), o = (v * C + u) * 3;
    bgBuf[o] = p[0]; bgBuf[o + 1] = p[1]; bgBuf[o + 2] = p[2];
  }
  writeFileSync(`${dir}/ic_launcher${sfx}_background.png`, await sharp(bgBuf, { raw: { width: C, height: C, channels: 3 } }).png().toBuffer());
  // ícones antigos (Android < 8): quadrado arredondado e redondo
  const full = Math.round(48 * m);
  writeFileSync(`${dir}/ic_launcher${sfx}.png`, await asPng(tiles[ck], full));
  const sq = await asPng(tiles[ck], full);
  writeFileSync(`${dir}/ic_launcher${sfx}_round.png`, await sharp(sq).composite([{ input: Buffer.from(`<svg width="${full}" height="${full}"><circle cx="${full / 2}" cy="${full / 2}" r="${full / 2}"/></svg>`), blend: "dest-in" }]).png().toBuffer());
}
for (const f of ["ic_launcher", "ic_launcher_round"])
  writeFileSync(`${res}/mipmap-anydpi-v26/${f.replace("ic_launcher", "ic_launcher" + sfx)}.xml`,
    `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher${sfx}_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher${sfx}_foreground"/>\n</adaptive-icon>\n`);

}

// 2b) Ícone da abertura (Android 12+): o Android recorta em círculo (2/3 da tela do ícone),
// então o logo completo vai menor, centralizado, com o quadrado inscrito nesse círculo.
mkdirSync(`${res}/drawable-nodpi`, { recursive: true });
for (const k of Object.keys(tiles)) {
  const C = 576, side = Math.round(C * 0.45);
  const t = await asPng(tiles[k], side);
  await sharp({ create: { width: C, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: t, gravity: "center" }]).png().toFile(`${res}/drawable-nodpi/splash_icon_${k}.png`);
}

// 3) Splash antigo (Android < 12): fundo claro com o logo rosa ao centro
const logo = await asPng(tiles.rose, 1024);
const { readdirSync, renameSync } = await import("fs");
for (const dir of readdirSync(res).filter((x) => x.startsWith("drawable"))) {
  const f = `${res}/${dir}/splash.png`;
  if (!existsSync(f)) continue;
  const { width: w, height: h } = await sharp(f).metadata();
  const ic = await sharp(logo).resize(Math.round(Math.min(w, h) * 0.36)).png().toBuffer();
  await sharp({ create: { width: w, height: h, channels: 4, background: "#f7f5f6" } }).composite([{ input: ic, gravity: "center" }]).png().toFile(f + ".tmp");
  renameSync(f + ".tmp", f);
}
console.log("Ícones nativos e splash gerados.");
