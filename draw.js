// Só desenho. Lê o mundo e nunca altera nada nele.
const TINTA = '#4a1d4f', TAU = Math.PI * 2;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONTE = '"Mochiy Pop One","M PLUS Rounded 1c",sans-serif';

function disco(c, x, y, r, cor) { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function oval(c, x, y, rx, ry, cor, a = 0) { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); }
function caixa(c, x, y, w, h, r, cor) { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function sombra(c, x, y, r) { oval(c, x + r * 0.12, y + r * 0.85, r * 0.95, r * 0.42, 'rgba(74,29,79,.2)'); }

// Carinha: olhos brilhantes, bochechas e boca. (ox, oy) é para onde olha.
function rosto(c, r, ox, oy, t, o = {}) {
  const pisca = o.pisca !== false && (t + (o.fase || 0)) % 3.4 < 0.13, e = r * 0.34;
  const px = ox * r * 0.2, py = oy * r * 0.16, cor = o.olho || TINTA;
  for (const s of [-1, 1]) {
    const x = px + s * e, y = py - r * 0.04;
    oval(c, px + s * r * 0.6, py + r * 0.24, r * 0.15, r * 0.09, o.bochecha || '#ff7aa899');
    if (pisca) { c.strokeStyle = cor; c.lineWidth = r * 0.09; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.13, 0.2, Math.PI - 0.2); c.stroke(); continue; }
    oval(c, x, y, r * 0.145, r * 0.2, cor);
    disco(c, x + r * 0.045, y - r * 0.075, r * 0.06, '#fff');
    if (o.bravo) { c.strokeStyle = cor; c.lineWidth = r * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * r * 0.18, y - r * 0.23); c.lineTo(x + s * r * 0.16, y - r * 0.38); c.stroke(); }
  }
  c.strokeStyle = o.boca || TINTA; c.lineWidth = r * 0.08; c.lineCap = 'round'; c.beginPath();
  if (o.surpresa) c.ellipse(px, py + r * 0.32, r * 0.09, r * 0.12, 0, 0, TAU);
  else c.arc(px, py + r * 0.17, r * 0.13, 0.25, Math.PI - 0.25);
  c.stroke();
}

function flor(c, x, y, r, cor, miolo = '#fff') {
  for (let i = 0; i < 5; i++) disco(c, x + Math.cos(i * TAU / 5 - 1.57) * r * 0.62, y + Math.sin(i * TAU / 5 - 1.57) * r * 0.62, r * 0.5, cor);
  disco(c, x, y, r * 0.36, miolo);
}

function estrela(c, x, y, r, cor, a = 0) {
  c.fillStyle = cor; c.beginPath();
  for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.58 : r, g = a + i * TAU / 10; c.lineTo(x + Math.cos(g) * q, y + Math.sin(g) * q); }
  c.closePath(); c.lineJoin = 'round'; c.strokeStyle = cor; c.lineWidth = r * 0.35; c.stroke(); c.fill();
}

// King Crimson em versão bolinha: carmim, treliça branca, olhos verdes e o Epitaph na testa.
function kingCrimson(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), k = calmo ? 0 : Math.min(v / 235, 1.3), ang = Math.atan2(vy, vx);
  const pulo = calmo ? 0 : k > 0.1 ? Math.abs(Math.sin(t * 11)) * r * 0.16 * k : Math.sin(t * 2.6) * r * 0.04;
  if (!o.semSombra) sombra(c, x, y, r);
  c.save(); c.translate(x, y - pulo);
  c.rotate(ang); c.scale(1 + k * 0.1, 1 - k * 0.08); c.rotate(-ang);
  disco(c, 0, 0, r, '#d4123c');
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.strokeStyle = '#ffe3ec'; c.lineWidth = r * 0.075;
  c.beginPath();
  for (let i = -4; i <= 4; i++) { const p = i * r * 0.52 + vx * 0.02; c.moveTo(p - r, -r); c.lineTo(p + r, r); c.moveTo(p + r, -r); c.lineTo(p - r, r); }
  c.stroke();
  const dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0;
  oval(c, dx * r * 0.2, r * 0.16 + dy * r * 0.16, r * 0.8, r * 0.58, '#ff86a6');
  oval(c, -r * 0.35, -r * 0.62, r * 0.28, r * 0.13, '#ffffffaa', -0.6);
  c.restore();
  c.save(); c.translate(0, r * 0.17);
  rosto(c, r * 0.95, dx, dy, t, { olho: o.tonto ? TINTA : '#087d4e', bochecha: '#e8265f88', surpresa: o.tonto });
  c.restore();
  const ex = dx * r * 0.14, ey = -r * 0.62 + dy * r * 0.08;
  oval(c, ex, ey, r * 0.3, r * 0.24, '#ff5fa2');
  for (const s of [-1, 1]) disco(c, ex + s * r * 0.11, ey - r * 0.02, r * 0.05, TINTA);
  c.strokeStyle = TINTA; c.lineWidth = r * 0.04; c.beginPath(); c.arc(ex, ey + r * 0.06, r * 0.05, 0, Math.PI); c.stroke();
  c.restore();
}

function coracao(c, x, y, r, cor) {
  c.fillStyle = cor; c.beginPath(); c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); c.fill();
}

// The World em versão bolinha: dourado, tanques nas costas, faixa e corações verdes.
function theWorld(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), k = calmo ? 0 : Math.min(v / 235, 1.3), ang = Math.atan2(vy, vx);
  const pulo = calmo ? 0 : k > 0.1 ? Math.abs(Math.sin(t * 11)) * r * 0.16 * k : Math.sin(t * 2.6 + 1) * r * 0.04;
  const dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0;
  sombra(c, x, y, r);
  c.save(); c.translate(x, y - pulo);
  c.rotate(ang); c.scale(1 + k * 0.1, 1 - k * 0.08); c.rotate(-ang);
  for (const s of [-1, 1]) { caixa(c, s * r * 0.86 - r * 0.27, -r * 0.95, r * 0.54, r * 1.1, r * 0.25, TINTA); caixa(c, s * r * 0.86 - r * 0.19, -r * 0.87, r * 0.38, r * 0.94, r * 0.18, '#fff'); caixa(c, s * r * 0.86 - r * 0.19, -r * 0.6, r * 0.38, r * 0.14, 0, '#1fb573'); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#ffb400');
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  oval(c, 0, -r * 0.95, r * 0.95, r * 0.5, '#ffe56b');
  oval(c, dx * r * 0.2, r * 0.2 + dy * r * 0.14, r * 0.8, r * 0.56, '#fff0b3');
  c.strokeStyle = '#1fb573'; c.lineWidth = r * 0.2; c.beginPath(); c.ellipse(dx * r * 0.14, -r * 0.05 + dy * r * 0.1, r * 1.05, r * 0.42, 0, Math.PI, TAU); c.stroke();
  oval(c, -r * 0.4, -r * 0.74, r * 0.24, r * 0.1, '#ffffffcc', -0.6);
  c.restore();
  coracao(c, dx * r * 0.14, -r * 0.5 + dy * r * 0.1, r * 0.27, TINTA); coracao(c, dx * r * 0.14, -r * 0.51 + dy * r * 0.1, r * 0.19, '#35e08f');
  c.save(); c.translate(0, r * 0.2);
  rosto(c, r * 0.95, dx, dy, t, { olho: '#c4102f', bochecha: '#ff8a4c99', surpresa: o.tonto, bravo: !o.tonto, fase: 1.7 });
  if (!o.tonto) { const px = dx * r * 0.19 + r * 0.06, py = dy * r * 0.15 + r * 0.27; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px - r * 0.05, py); c.lineTo(px + r * 0.06, py); c.lineTo(px + r * 0.01, py + r * 0.13); c.fill(); }
  c.restore(); c.restore();
}

// Mandom em versão bolinha: um polvinho lilás com o relógio de pulso na testa.
function mandom(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0, m = calmo ? 0 : 1;
  const pulo = m * (v > 25 ? Math.abs(Math.sin(t * 9)) * r * 0.14 : Math.sin(t * 2.2 + 2) * r * 0.05);
  sombra(c, x, y, r); c.save(); c.translate(x, y - pulo); c.lineCap = 'round';
  for (const [cor, lar] of [[TINTA, r * 0.46], ['#a993e6', r * 0.32]]) for (let i = -2; i <= 2; i++) {
    c.strokeStyle = cor; c.lineWidth = lar; const b = m * Math.sin(t * 5 + i * 1.3) * r * 0.12;
    c.beginPath(); c.moveTo(i * r * 0.38, r * 0.5); c.quadraticCurveTo(i * r * 0.55, r * 1.05, i * r * 0.62 + b, r * 1.12); c.stroke();
  }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#b9a5f2');
  oval(c, dx * r * 0.2, r * 0.24 + dy * r * 0.12, r * 0.78, r * 0.52, '#e9e0ff');
  for (const [a, b, q] of [[-0.72, -0.2, 0.1], [0.74, -0.16, 0.12], [0.6, -0.5, 0.08], [-0.55, -0.55, 0.07]]) disco(c, a * r, b * r, q * r, '#8a6fd6');
  const rx = dx * r * 0.12, ry = -r * 0.56;
  caixa(c, rx - r * 0.78, ry - r * 0.11, r * 1.56, r * 0.24, r * 0.08, '#7a4a2b');
  disco(c, rx, ry, r * 0.36, TINTA); disco(c, rx, ry, r * 0.29, '#fff'); 
  const g = o.volta ? -o.volta * TAU * 2 : t * 0.7;
  c.strokeStyle = '#d4123c'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.sin(g) * r * 0.22, ry - Math.cos(g) * r * 0.22); c.stroke();
  c.translate(0, r * 0.24); rosto(c, r * 0.92, dx, dy, t, { olho: '#3a2566', surpresa: o.tonto, fase: 2.3 });
  c.restore();
}

// Made in Heaven em versão bolinha: cavalinho branco com crina de vento e velocímetro.
function madeInHeaven(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0, m = calmo ? 0 : 1, R = o.ritmo || 1, ac = Math.min(1, Math.log2(R) / 20);
  const pulo = m * (v > 25 ? Math.abs(Math.sin(t * 12)) * r * 0.18 : Math.sin(t * 2.4) * r * 0.05);
  sombra(c, x, y, r); c.save(); c.translate(x, y - pulo);
  for (const s of [-1, 1]) { c.fillStyle = TINTA; c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.8); c.lineTo(s * r * 0.72, -r * 1.5); c.lineTo(s * r * 0.95, -r * 0.45); c.fill(); c.fillStyle = '#ffc9da'; c.beginPath(); c.moveTo(s * r * 0.46, -r * 0.85); c.lineTo(s * r * 0.7, -r * 1.27); c.lineTo(s * r * 0.8, -r * 0.6); c.fill(); }
  for (let i = 0; i < 4; i++) { const b = m * Math.sin(t * (4 + ac * 14) + i) * r * 0.12; oval(c, r * (0.72 + i * 0.1) + b, -r * 0.55 + i * r * 0.36, r * 0.42, r * 0.2, i % 2 ? '#8fd3ff' : '#c9ecff', 0.35); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#fff');
  oval(c, dx * r * 0.2, r * 0.32 + dy * r * 0.1, r * 0.68, r * 0.44, '#ffe6ee');
  const rx = dx * r * 0.12, ry = -r * 0.42;
  c.fillStyle = TINTA; c.beginPath(); c.arc(rx, ry, r * 0.47, Math.PI, 0); c.fill(); c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(rx, ry, r * 0.4, Math.PI, 0); c.fill();
  c.strokeStyle = '#d4123c'; c.lineCap = 'round'; c.lineWidth = r * 0.08; const a = Math.PI * (1.12 + ac * 0.76); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a) * r * 0.33, ry + Math.sin(a) * r * 0.33); c.stroke();
  c.translate(0, r * 0.26); rosto(c, r * 0.92, dx, dy, t, { olho: '#2563c9', surpresa: o.tonto, fase: 0.9 });
  c.restore();
}

const PINTORES = { jogador: kingCrimson, dio: theWorld, mandom, ceu: madeInHeaven, ger: requiem, kq: killerQueen };
function desenharStand(c, s, t, o = {}) { PINTORES[s.copia || s.id](c, s.x, s.y, s.r, s.vx, s.vy, t, { tonto: s.tonto > 0, ...o }); }

// Tira a cor de tudo o que já foi desenhado, dentro ou fora de um círculo.
function recorte(c, W, H, x, y, r, dentro, f) {
  c.save(); c.beginPath(); if (!dentro) c.rect(-4000, -4000, W + 8000, H + 8000);
  c.arc(x, y, Math.max(0, r), 0, TAU, !dentro); c.clip(); f(); c.restore();
}
function semCor(c, W, H) {
  c.save();
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(-4000, -4000, W + 8000, H + 8000);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#a9b4ee'; c.fillRect(-4000, -4000, W + 8000, H + 8000);
  c.restore();
}
function negativo(c, W, H) { c.save(); c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(-4000, -4000, W + 8000, H + 8000); c.restore(); }

// k de 0 a 1: a esfera cresce em negativo e, ao recolher, deixa o mundo sem cor.
function esferaParando(c, W, H, x, y, k) {
  const R = Math.hypot(W, H), r = R * (k < 0.5 ? k * 2 : 2 - k * 2);
  if (k >= 0.5) recorte(c, W, H, x, y, r, false, () => semCor(c, W, H));
  recorte(c, W, H, x, y, r, true, () => negativo(c, W, H));
  c.strokeStyle = '#ffdf7e'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
}
function esferaVoltando(c, W, H, x, y, k) {
  const r = Math.hypot(W, H) * k;
  recorte(c, W, H, x, y, r, false, () => semCor(c, W, H));
  c.strokeStyle = '#fff'; c.lineWidth = 9 * (1 - k); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
}

function grito(c, W, H, texto, k) {
  const s = calmo ? 1 : 1 + Math.max(0, 0.2 - k) * 4;
  c.save(); c.globalAlpha = Math.min(1, (1 - k) * 4); c.translate(W / 2, H * 0.24); c.rotate(-0.06); c.scale(s, s);
  c.font = Math.min(W * 0.115, 76) + 'px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = TINTA; c.lineWidth = 16; c.strokeText(texto, 0, 0); c.fillStyle = '#ffd52e'; c.fillText(texto, 0, 0); c.restore();
}

// Gold Experience Requiem em versão bolinha: lilás bem claro, coroa dourada e a flecha na testa.
function requiem(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0, m = calmo ? 0 : 1;
  const voa = r * 0.28 + m * Math.sin(t * 2) * r * 0.12; // flutua
  sombra(c, x, y, r); c.save(); c.translate(x, y - voa);
  if (o.zero) { c.strokeStyle = '#ffcf3d'; c.lineWidth = r * 0.14; for (let i = 0; i < 2; i++) { const k = m ? 1 - (t * 0.8 + i / 2) % 1 : 0.5; c.globalAlpha = 0.8 * (1 - k); c.beginPath(); c.arc(0, 0, r * (1.1 + k * 1.6), 0, TAU); c.stroke(); } c.globalAlpha = 1; }
  for (const s of [-1, 0, 1]) { c.fillStyle = TINTA; c.beginPath(); c.moveTo(s * r * 0.6 - r * 0.34, -r * 0.6); c.lineTo(s * r * 0.85, -r * 1.55 + Math.abs(s) * r * 0.2); c.lineTo(s * r * 0.6 + r * 0.34, -r * 0.6); c.fill(); c.fillStyle = '#ffcf3d'; c.beginPath(); c.moveTo(s * r * 0.6 - r * 0.22, -r * 0.6); c.lineTo(s * r * 0.83, -r * 1.33 + Math.abs(s) * r * 0.2); c.lineTo(s * r * 0.6 + r * 0.22, -r * 0.6); c.fill(); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#f1dcff');
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); oval(c, 0, -r * 0.95, r, r * 0.55, '#ffcf3d'); c.restore();
  const rx = dx * r * 0.12, ry = -r * 0.5;
  c.fillStyle = TINTA; c.beginPath(); c.moveTo(rx, ry - r * 0.36); c.lineTo(rx + r * 0.24, ry + r * 0.06); c.lineTo(rx, ry + r * 0.32); c.lineTo(rx - r * 0.24, ry + r * 0.06); c.fill();
  c.fillStyle = '#ff5fa2'; c.beginPath(); c.moveTo(rx, ry - r * 0.22); c.lineTo(rx + r * 0.14, ry + r * 0.06); c.lineTo(rx, ry + r * 0.2); c.lineTo(rx - r * 0.14, ry + r * 0.06); c.fill();
  for (const s of [-1, 1]) { disco(c, s * r * 0.78, r * 0.42, r * 0.17, '#d4123c'); disco(c, s * r * 0.74, r * 0.38, r * 0.045, TINTA); disco(c, s * r * 0.83, r * 0.46, r * 0.045, TINTA); }
  c.translate(0, r * 0.2); rosto(c, r * 0.92, dx, dy, t, { olho: '#7a2bbf', surpresa: o.tonto, fase: 1.1 });
  c.restore();
}

// Killer Queen em versão bolinha: gatinha rosa com caveirinhas.
function caveira(c, x, y, r) { disco(c, x, y, r, '#fff'); caixa(c, x - r * 0.55, y + r * 0.4, r * 1.1, r * 0.75, r * 0.2, '#fff'); for (const s of [-1, 1]) disco(c, x + s * r * 0.38, y + r * 0.1, r * 0.27, TINTA); }
function killerQueen(c, x, y, r, vx, vy, t, o = {}) {
  const v = Math.hypot(vx, vy), dx = v > 8 ? vx / v : 0, dy = v > 8 ? vy / v : 0, m = calmo ? 0 : 1;
  const pulo = m * (v > 25 ? Math.abs(Math.sin(t * 9 + 1)) * r * 0.15 : Math.sin(t * 2.3 + 3) * r * 0.04);
  sombra(c, x, y, r); c.save(); c.translate(x, y - pulo);
  for (const s of [-1, 1]) { c.fillStyle = TINTA; c.beginPath(); c.moveTo(s * r * 0.08, -r * 0.8); c.lineTo(s * r * 0.88, -r * 1.48); c.lineTo(s * r * 1.05, -r * 0.3); c.fill(); c.fillStyle = '#ff9ccf'; c.beginPath(); c.moveTo(s * r * 0.24, -r * 0.82); c.lineTo(s * r * 0.8, -r * 1.27); c.lineTo(s * r * 0.92, -r * 0.4); c.fill(); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#ff9ccf');
  oval(c, dx * r * 0.2, r * 0.26 + dy * r * 0.1, r * 0.72, r * 0.5, '#ffd6ea');
  c.fillStyle = '#6b3fa0'; c.beginPath(); c.arc(0, 0, r, 0.22 * Math.PI, 0.78 * Math.PI); c.fill();
  caveira(c, 0, r * 0.8, r * 0.15); caveira(c, dx * r * 0.12, -r * 0.6, r * 0.21);
  if (o.armada) { const p = m ? 0.5 + 0.5 * Math.sin(t * 6) : 1; disco(c, r * 0.95, -r * 0.95, r * (0.3 + p * 0.08), TINTA); disco(c, r * 0.95, -r * 0.95, r * 0.24, p > 0.5 ? '#ff3b1f' : '#ffb400'); }
  c.translate(0, r * 0.12); rosto(c, r * 0.92, dx, dy, t, { olho: '#0a8f5a', surpresa: o.tonto, fase: 2.9 });
  c.restore();
}

const pisos = {};
function piso(W, H) {
  const chave = W + 'x' + H;
  if (pisos[chave]) return pisos[chave];
  const cv = document.createElement('canvas'), k = W > 1500 ? 1 : 1.5; cv.width = W * k; cv.height = H * k;
  const c = cv.getContext('2d'); c.scale(k, k);
  c.fillStyle = '#ffe48f'; c.fillRect(0, 0, W, H);
  const q = 62; c.fillStyle = '#ffdc78';
  for (let y = 0; y < H / q; y++) for (let x = y % 2; x < W / q; x += 2) c.fillRect(x * q, y * q, q, q);
  let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (W > 1500 ? 130 : 34); i++) {
    const x = al() * W, y = al() * H, d = Math.hypot((x - W / 2) / (W * 0.3), (y - H / 2) / (H * 0.3));
    if (d > 0.45 && d < 1.2) continue;
    if (i % 3) flor(c, x, y, 7 + al() * 3, ['#ff9ec4', '#fff', '#c5a8ff'][i % 3], '#ffb52e'); else disco(c, x, y, 4, '#ffc94d');
  }
  // trilho com dormentes
  const rx = W * 0.3, ry = H * 0.3;
  c.strokeStyle = '#e0a04a'; c.lineCap = 'round'; c.lineWidth = 6;
  for (let i = 0; i < (W > 1500 ? 130 : 64); i++) { const a = i / 64 * TAU, u = Math.cos(a), v = Math.sin(a), n = Math.hypot(u / rx, v / ry), nx = u / rx / n, ny = v / ry / n; c.beginPath(); c.moveTo(W / 2 + u * rx - nx * 15, H / 2 + v * ry - ny * 15); c.lineTo(W / 2 + u * rx + nx * 15, H / 2 + v * ry + ny * 15); c.stroke(); }
  c.strokeStyle = '#fff'; c.lineWidth = 4;
  for (const d of [-8, 8]) { c.beginPath(); c.ellipse(W / 2, H / 2, rx + d, ry + d, 0, 0, TAU); c.stroke(); }
  return pisos[chave] = cv;
}

const estrelas = Array.from({ length: 130 }, (_, i) => { const f = n => { const q = Math.sin(i * n) * 43758.5; return q - Math.floor(q); }; return [f(12.9), f(78.2), 0.6 + f(37.7) * 2.2, f(4.1) * 6]; });

// O vazio atrás do mundo quebrado, com cacos do chão boiando.
function vazio(c, W, H, t, cacos) {
  const g = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * 0.7);
  g.addColorStop(0, '#7d0f35'); g.addColorStop(1, '#22040f');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [x, y, r, f] of estrelas) { c.globalAlpha = calmo ? 0.7 : 0.45 + 0.45 * Math.sin(t * 2 + f); disco(c, x * W, y * H, r, '#ffd9e6'); }
  c.globalAlpha = 1;
  if (!cacos) return;
  for (let i = 0; i < 16; i++) {
    const [fx, fy, , f] = estrelas[i * 5], x = fx * W, y = fy * H + (calmo ? 0 : Math.sin(t * 0.8 + f) * 9), s = 20 + (i % 4) * 11;
    c.save(); c.translate(x, y); c.rotate(f + (calmo ? 0 : t * 0.12 * (i % 2 ? 1 : -1)));
    c.globalAlpha = 0.4; c.fillStyle = i % 2 ? '#ff7a9f' : '#ffdf7e';
    c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(s * 0.5, -s * 0.8); c.lineTo(s * 0.8, s * 0.6); c.lineTo(-s * 0.3, s * 0.7); c.fill(); c.restore();
  }
  c.globalAlpha = 1;
}

function relogioDeChao(c, w, apagado) {
  const R = Math.min(w.W, w.H) * 0.15, x = w.W / 2, y = w.H / 2, cor = apagado ? '#ff9db8' : '#ff9ec4';
  c.globalAlpha = apagado ? 0.75 : 1;
  for (let i = 0; i < 12; i++) disco(c, x + Math.cos(i * TAU / 12) * R, y + Math.sin(i * TAU / 12) * R, R * 0.27, cor);
  disco(c, x, y, R, apagado ? '#4a0a20' : '#fff6fa');
  for (let i = 0; i < 12; i++) disco(c, x + Math.cos(i * TAU / 12) * R * 0.82, y + Math.sin(i * TAU / 12) * R * 0.82, i % 3 ? 3 : 6, cor);
  c.lineCap = 'round';
  for (const [seg, tam, lar, cr] of [[60, 0.5, 9, apagado ? '#ffe3ec' : TINTA], [6, 0.68, 5, '#d4123c']]) {
    const a = w.t / seg * TAU - Math.PI / 2; c.strokeStyle = cr; c.lineWidth = lar; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R * tam, y + Math.sin(a) * R * tam); c.stroke();
  }
  disco(c, x, y, 8, '#d4123c'); c.globalAlpha = 1;
}

function planta(c, f, t) {
  const k = (t % 40) / 40, cresce = Math.min(k / 0.45, 1), abre = limitar((k - 0.4) / 0.2, 0, 1), murcha = limitar((k - 0.85) / 0.15, 0, 1);
  sombra(c, f.x, f.y, f.r);
  const bal = calmo ? 0 : Math.sin(t * 1.7) * 3, alt = 8 + cresce * 48 * (1 - murcha * 0.8), tx = f.x + bal + murcha * 14, ty = f.y - 6 - alt;
  c.strokeStyle = '#3aa35b'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x - bal, f.y - alt * 0.6, tx, ty); c.stroke();
  oval(c, f.x - 11 * cresce, f.y - alt * 0.45, 12 * cresce, 6 * cresce, '#5cc77a', 0.5); oval(c, f.x + 11 * cresce, f.y - alt * 0.55, 12 * cresce, 6 * cresce, '#5cc77a', -0.5);
  if (abre) { const r = 25 * abre * (1 - murcha * 0.7); flor(c, tx, ty, r, murcha ? '#d79a8f' : '#ff5fa2', '#ffdf7e'); if (abre > 0.8) { c.save(); c.translate(tx, ty); rosto(c, r * 0.42, 0, 0, t); c.restore(); } }
  else disco(c, tx, ty, 6 + cresce * 5, '#5cc77a');
  caixa(c, f.x - 26, f.y - 8, 52, 34, 13, '#a56bff'); caixa(c, f.x - 30, f.y - 13, 60, 13, 7, '#bf92ff');
  c.save(); c.translate(f.x, f.y + 10); rosto(c, 21, 0, 0, t, { fase: 1 }); c.restore();
}

function vela(c, f, t) {
  const alt = 62 * (1 - (t % 30) / 30) + 14, y = f.y + 16;
  sombra(c, f.x, f.y, f.r); oval(c, f.x, y, 34, 13, '#ff8f5a'); oval(c, f.x, y - 4, 27, 9, '#ffb38a');
  caixa(c, f.x - 18, y - alt - 4, 36, alt, 11, '#fff'); caixa(c, f.x - 18, y - alt - 4, 36, 10, 6, '#ffd3e2'); caixa(c, f.x - 13, y - alt, 9, Math.min(17, alt), 5, '#ffd3e2');
  const ch = calmo ? 0 : Math.sin(t * 13) * 2, fy = y - alt - 17;
  disco(c, f.x, fy, 26, '#ff9a2e33'); oval(c, f.x + ch * 0.5, fy, 9, 14 + ch, '#ff8a1f'); oval(c, f.x, fy + 4, 5, 7, '#fff2b8');
  if (alt > 26) { c.save(); c.translate(f.x, y - alt / 2 - 2); rosto(c, 17, 0, 0, t, { fase: 2 }); c.restore(); }
}

function semaforo(c, f, t) {
  const fase = faseSemaforo(t);
  sombra(c, f.x, f.y, f.r); caixa(c, f.x - 5, f.y - 20, 10, 42, 5, TINTA);
  caixa(c, f.x - 20, f.y - 76, 40, 78, 19, '#7a3cff');
  ['#ff3b5c', '#ffc21f', '#24c98b'].forEach((cor, i) => { const on = 2 - i === fase, y = f.y - 60 + i * 23; disco(c, f.x, y, 10, on ? cor : '#4d1fae'); if (on) { disco(c, f.x, y, 16, cor + '44'); c.save(); c.translate(f.x, y); rosto(c, 12, 0, 0, t, { pisca: false }); c.restore(); } });
}

function canhao(c, k, t) {
  sombra(c, k.x, k.y, k.r); const rec = k.recarga > 2.4 ? (k.recarga - 2.4) * 45 : 0, carga = limitar(1 - k.recarga / 0.6, 0, 1);
  c.save(); c.translate(k.x, k.y); c.rotate(k.ang); caixa(c, 6 - rec, -15, 42, 30, 11, '#3b7dd8'); caixa(c, 38 - rec, -18, 13, 36, 6, carga ? '#ff4d78' : '#8fc0ff'); c.restore();
  disco(c, k.x, k.y, k.r * (1 + carga * 0.08), '#5da2f5'); oval(c, k.x - 12, k.y - 21, 10, 5, '#ffffff99', -0.5);
  c.save(); c.translate(k.x, k.y); rosto(c, k.r, Math.cos(k.ang), Math.sin(k.ang), t, { bravo: true }); c.restore();
}

function carrinho(c, o, w) {
  if (o.fora) return;
  const ang = o.solto ? Math.atan2(o.vy, o.vx) + (calmo ? 0 : w.t * 5) : Math.atan2(Math.cos(o.a) * w.trilho.ry, -Math.sin(o.a) * w.trilho.rx), vira = Math.cos(ang) < 0 ? -1 : 1;
  sombra(c, o.x, o.y, o.r); c.save(); c.translate(o.x, o.y + (calmo ? 0 : Math.sin(w.t * 18) * o.v)); c.rotate(ang); c.scale(1, vira);
  for (const x of [-13, 13]) disco(c, x, 17, 8, TINTA);
  caixa(c, -30, -16, 60, 33, 14, '#12a594'); caixa(c, -28, -29, 27, 24, 9, '#5fd6c8'); caixa(c, 11, -29, 10, 16, 4, '#ffdf7e');
  c.translate(8, 1); rosto(c, 19, 0.4, 0, w.t, { fase: 0.7 }); c.restore();
  if (!calmo && o.v > 0.2 && !o.solto) for (let i = 0; i < 3; i++) { const q = (w.t * 1.4 + i / 3) % 1; c.globalAlpha = 0.8 * (1 - q); disco(c, o.x + Math.sin(i * 4 + q * 3) * 9, o.y - 32 - q * 32, 4 + q * 8, '#fff'); } c.globalAlpha = 1;
}

// Pessoas são gatinhos que acompanham a bolinha com os olhos.
function gatinho(c, p, i, t) {
  const cor = ['#fff', '#ffb066', '#6b5a7d'][i], pulo = calmo || p.confusa ? 0 : Math.abs(Math.sin(t * 6 + i)) * 4, r = p.r + 3;
  sombra(c, p.x, p.y, r); c.save(); c.translate(p.x, p.y - pulo);
  c.strokeStyle = cor; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(r * 0.7, r * 0.5); c.quadraticCurveTo(r * 1.6, r * 0.4, r * 1.35, -r * 0.3 + Math.sin(t * 3 + i) * 3); c.stroke();
  for (const s of [-1, 1]) { c.fillStyle = cor; c.beginPath(); c.moveTo(s * r * 0.95, -r * 1.15); c.lineTo(s * r * 0.15, -r * 0.8); c.lineTo(s * r * 0.95, -r * 0.2); c.fill(); c.fillStyle = '#ff9ec4'; c.beginPath(); c.moveTo(s * r * 0.8, -r * 0.9); c.lineTo(s * r * 0.4, -r * 0.75); c.lineTo(s * r * 0.8, -r * 0.45); c.fill(); }
  oval(c, 0, 0, r * 1.05, r * 0.95, cor); rosto(c, r, Math.cos(p.olhar), Math.sin(p.olhar), t, { fase: i, surpresa: p.confusa > 0, olho: i === 2 ? '#2a0f33' : TINTA });
  c.restore();
  if (p.confusa) { const s = Math.min(1, (1.8 - p.confusa) * 7); c.save(); c.translate(p.x + 20, p.y - 34); c.scale(s, s); disco(c, 0, 0, 17, '#fff'); c.fillStyle = '#d4123c'; c.font = '22px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); c.restore(); }
}

// Cor de corpo quente: vermelho, amarelo, branco.
const brasa = k => k < 0.4 ? '#ff4a1f' : k < 0.75 ? '#ffb52e' : '#fff7d6';
function bola(c, b, i, t, ritmo = 1) {
  const rapido = Math.hypot(b.vx, b.vy) * ritmo / METRO, k = limitar((293 + rapido ** 2 / 2000 - 700) / 5000, 0, 1);
  if (ritmo > 3) { // rastro do que ela andou neste instante
    const a = Math.atan2(b.vy, b.vx), l = Math.min(420, rapido * METRO * DT * 1.5);
    c.strokeStyle = k ? brasa(k) : b.cor; c.globalAlpha = 0.45; c.lineCap = 'round'; c.lineWidth = b.r * 1.5; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - Math.cos(a) * l, b.y - Math.sin(a) * l); c.stroke(); c.globalAlpha = 1;
  }
  sombra(c, b.x, b.y, b.r); const v = Math.hypot(b.vx, b.vy);
  disco(c, b.x, b.y, b.r, b.cor); if (k) { c.globalAlpha = 0.35; disco(c, b.x, b.y, b.r * 1.7, brasa(k)); c.globalAlpha = 0.4 + k * 0.5; disco(c, b.x, b.y, b.r, brasa(k)); c.globalAlpha = 1; } oval(c, b.x - b.r * 0.35, b.y - b.r * 0.6, b.r * 0.28, b.r * 0.14, '#ffffffbb', -0.6);
  c.save(); c.translate(b.x, b.y); rosto(c, b.r, b.vx / v, b.vy / v, t, { fase: i * 0.8 }); c.restore();
}

function tiro(c, s, t) {
  for (let i = 1; i < 5; i++) { c.globalAlpha = 0.5 - i * 0.1; disco(c, s.x - s.vx * 0.022 * i, s.y - s.vy * 0.022 * i, 8 - i * 1.3, '#ff6a3d'); }
  c.globalAlpha = 1; estrela(c, s.x, s.y, 11, '#ff4d3d', calmo ? 0 : t * 7);
  c.save(); c.translate(s.x, s.y); rosto(c, 11, 0, 0, t, { bravo: true, pisca: false }); c.restore();
}

// Quanto do chão o tempo já comeu: começa em 1 ano e termina perto de 10 trilhões.
const desgaste = t => limitar((Math.log10(Math.max(1, t)) - 7.5) / 13, 0, 1);

// Cerca do mapa: racha, esquenta e quebra com a energia dos impactos.
function cerca(c, w, apagado) {
  const { W, H } = w;
  c.lineCap = 'round';
  [[0, 0, 0, H], [W, 0, W, H], [0, 0, W, 0], [0, H, W, H]].forEach(([x1, y1, x2, y2], k) => {
    const d = w.paredes[k], n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 66);
    if (d >= 1) { // restos
      for (let i = 0; i < n; i++) { const q = acaso(i * 5 + k), f = (i + 0.5) / n; if (q < 0.45) continue; c.save(); c.translate(x1 + (x2 - x1) * f + (acaso(i + k) - 0.5) * 70, y1 + (y2 - y1) * f + (acaso(i * 2 + k) - 0.5) * 70); c.rotate(q * 6); caixa(c, -16, -7, 32, 14, 5, apagado ? '#ff9db8' : '#fff6fa'); c.restore(); }
      return;
    }
    c.strokeStyle = apagado ? '#ff9db877' : '#e985ad'; c.lineWidth = 22; c.beginPath(); c.moveTo(x1, y1 + 5); c.lineTo(x2, y2 + 5); c.stroke();
    c.strokeStyle = apagado ? '#ffd9e6' : '#fff6fa'; c.lineWidth = 16; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    if (d > 0.02) { c.globalAlpha = d; c.strokeStyle = '#ff5a1f'; c.lineWidth = 12; c.stroke(); c.globalAlpha = 1; }
    for (let i = 0; i <= n; i++) flor(c, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 9, i % 2 ? '#ff5fa2' : '#c5a8ff', '#ffdf7e');
    if (d > 0.1) { c.strokeStyle = TINTA; c.lineWidth = 3; for (let i = 0; i < n * d; i++) { const f = acaso(i * 3 + k), x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f; c.beginPath(); c.moveTo(x - 9, y - 8); c.lineTo(x + 3, y - 1); c.lineTo(x - 3, y + 3); c.lineTo(x + 9, y + 9); c.stroke(); } }
  });
}

// O mundo como ele está. Não sabe nada sobre poderes.
function desenharMundo(c, w, o = {}) {
  const tv = o.tv ?? w.t, velho = desgaste(w.t);
  if (o.soCoisas) ; else if (!o.apagado) c.drawImage(piso(w.W, w.H), 0, 0, w.W, w.H);
  else { c.setLineDash([10, 14]); c.strokeStyle = '#ff9db888'; c.lineWidth = 4; c.beginPath(); c.ellipse(w.W / 2, w.H / 2, w.trilho.rx, w.trilho.ry, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
  if (!o.soCoisas) {
    if (velho && !o.apagado) emCacos(c, w.W, w.H, 77, velho * 0.9, () => { c.fillStyle = '#160b2b'; c.fillRect(0, 0, w.W, w.H); for (const [x, y, r] of estrelas) disco(c, x * w.W, y * w.H, r * 1.6, '#ffe9f2'); });
    cerca(c, w, o.apagado);
    if (velho < 0.6) relogioDeChao(c, w, o.apagado);
  }
  o.noChao?.();
  const fora = o.fora || [];
  // Cópias aparecem dobradas, com as cores fora do lugar.
  const dobrar = (s, f) => () => {
    if (!s.copia) return f();
    for (const d of [-5, 5]) { c.save(); c.globalAlpha = 0.35; c.translate(d, 0); f(); c.restore(); }
    c.save(); c.globalAlpha = 0.72; f(); c.restore();
    c.strokeStyle = '#00b4e6'; c.lineWidth = 3; c.setLineDash([4, 6]); c.beginPath(); c.arc(s.x, s.y, s.r + 8, 0, TAU); c.stroke(); c.setLineDash([]);
  };
  const itens = [
    ...w.fixos.map(f => [f.y, () => ({ planta, vela, semaforo })[f.tipo](c, f, tv)]),
    ...w.canhoes.map(k => [k.y, () => canhao(c, k, w.t)]), [w.carrinho.y, () => carrinho(c, w.carrinho, w)],
    ...w.bolas.map((b, i) => [b.y, dobrar(b, () => bola(c, b, i, w.t, o.ritmo))]), ...w.pessoas.map(p => [p.y, dobrar(p, () => gatinho(c, p, p.pelo, tv))]),
    ...stands(w).filter(s => !fora.includes(s.id)).map(s => [s.y, dobrar(s, () => desenharStand(c, s, tv, { ritmo: o.ritmo, zero: o.zero, armada: o.armada }))]),
  ];
  itens.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
  for (const s of w.tiros) tiro(c, s, w.t);
  for (const b of w.brilhos) { const k = limitar((w.t - b.t) / 0.6, 0, 1); c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 8 * (1 - k) + 1; c.beginPath(); c.arc(b.x, b.y, 14 + k * 46, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) estrela(c, b.x + Math.cos(i * TAU / 6) * k * 52, b.y + Math.sin(i * TAU / 6) * k * 52, 6, i % 2 ? '#ff5fa2' : '#ffd52e', k * 3); c.globalAlpha = 1; }
}

// Aura do Epitaph: a visão selada, do instante atual até a hora dela.
// Azul quando o Mandom desfez o passado em que ela foi vista.
function desenharPrevisao(c, p, agora, t, apagado) {
  c.lineCap = c.lineJoin = 'round';
  const i = Math.max(0, Math.round((agora - p.de) / DT));
  for (const [id, { r, i0, pontos }] of Object.entries(p.rastros)) {
    const a = Math.max(0, i - i0), n = pontos.length - 1;
    if (a >= n) continue;
    const meu = id === 'jogador', cor = p.refeita ? '#0092c7' : meu ? '#ff2f7e' : id.startsWith('tiro') ? '#ff3b1f' : apagado ? '#ffd9e6' : IDS.includes(id) ? '#d98200' : '#8a3cff', u = pontos[n];
    c.strokeStyle = cor; c.globalAlpha = meu ? 0.75 : 0.5; c.lineWidth = meu ? 5 : 3; c.setLineDash([2, 9]); c.lineDashOffset = calmo ? 0 : -t * 30;
    c.beginPath(); for (let k = a; k < n; k += 6) c.lineTo(...pontos[k]); c.lineTo(...u); c.stroke(); c.setLineDash([]);
    for (let k = Math.ceil((a + i0) / 45) * 45 - i0; k < n; k += 45) if (k >= 0) { c.globalAlpha = 0.16; disco(c, ...pontos[k], r, cor); }
    if (n + i0 < p.n) continue;
    c.globalAlpha = 0.22; disco(c, ...u, r * 1.12, cor); c.globalAlpha = 0.95; c.lineWidth = 3; c.beginPath(); c.arc(...u, r * 1.12, 0, TAU); c.stroke();
  }
  c.globalAlpha = 1;
  if (p.impacto && !p.impacto.feito) { const q = p.impacto; estrela(c, q.x, q.y, 25, '#fff', 0.2); estrela(c, q.x, q.y, 18, '#ff2f1f', 0.2); c.fillStyle = '#fff'; c.font = '20px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', q.x, q.y + 1); }
}

// Fio que liga a bolinha ao lugar onde o destino a quer.
function fioDoDestino(c, w, p, t) {
  const q = p.rastros.jogador, k = q?.pontos[Math.round((w.t - p.de) / DT) - q.i0], j = w.jogador;
  if (!k || p.refeita || !j.solido || Math.hypot(k[0] - j.x, k[1] - j.y) < 14) return;
  const n = 9, dx = k[0] - j.x, dy = k[1] - j.y, d = Math.hypot(dx, dy);
  c.strokeStyle = '#ff2f7e'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(j.x, j.y);
  for (let i = 1; i < n; i++) { const s = (i % 2 ? 1 : -1) * 7; c.lineTo(j.x + dx * i / n - dy / d * s, j.y + dy * i / n + dx / d * s); }
  c.lineTo(...k); c.stroke();
  c.globalAlpha = 0.4; disco(c, k[0], k[1], j.r, '#ff2f7e'); c.globalAlpha = 1;
}

// Rastro dos movimentos que aconteceram dentro do tempo apagado.
function desenharRastros(c, hist) {
  c.lineCap = c.lineJoin = 'round';
  for (const [id, { r, pontos }] of Object.entries(hist)) {
    if (id === 'jogador') continue;
    c.strokeStyle = '#ff6d90'; c.globalAlpha = 0.45; c.lineWidth = 4; c.beginPath(); pontos.forEach(q => c.lineTo(q.x, q.y)); c.stroke();
    pontos.forEach((q, i) => { if (i % 4 === 0) { c.globalAlpha = 0.22; disco(c, q.x, q.y, r, '#ff6d90'); } });
  }
  c.globalAlpha = 1;
}

function desenharDestino(c, j, t, W, H) {
  c.globalAlpha = 0.45; kingCrimson(c, j.x, j.y, j.r, j.vx, j.vy, t, { semSombra: true }); c.globalAlpha = 1;
  c.setLineDash([5, 7]); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(j.x, j.y, j.r + 7, 0, TAU); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#fff'; c.font = '16px ' + FONTE; c.textAlign = 'center'; c.fillText('destino', limitar(j.x, 40, W - 40), j.y + j.r + (j.y > H - 60 ? -58 : 26));
}

function ameaca(c, x, y, t, letra = 'ゴ') {
  c.fillStyle = '#ffdf7e'; c.strokeStyle = '#7a0f3a'; c.lineWidth = 6; c.lineJoin = 'round'; c.textAlign = 'center';
  [[-52, -34, 30], [-78, 4, 23], [54, -40, 26]].forEach(([dx, dy, s], i) => { c.font = s + 'px ' + FONTE; const q = calmo ? 0 : Math.sin(t * 9 + i * 2) * 2.5; c.strokeText(letra, x + dx + q, y + dy); c.fillText(letra, x + dx + q, y + dy); });
}

// Quebra a imagem `fonte` em triângulos. k: 0 inteira, 1 toda espalhada.
const malhas = {};
function fazerMalha(W, H) {
  const chave = Math.round(W) + 'x' + Math.round(H);
  if (malhas[chave]) return malhas[chave];
  const cel = Math.max(W, H) / (W > 1500 ? 16 : 9), nx = Math.max(3, Math.round(W / cel)), ny = Math.max(3, Math.round(H / cel)), p = [], tri = [];
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) p.push([(x + (x && x < nx ? Math.random() * 0.8 - 0.4 : 0)) * W / nx, (y + (y && y < ny ? Math.random() * 0.8 - 0.4 : 0)) * H / ny]);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + 1, d = a + nx + 1; tri.push([p[a], p[b], p[d]], [p[b], p[d + 1], p[d]]); }
  return malhas[chave] = { tri: tri.map(q => ({ q, x: (q[0][0] + q[1][0] + q[2][0]) / 3, y: (q[0][1] + q[1][1] + q[2][1]) / 3, g: Math.random() * 4 - 2, d: Math.random() * 0.25 })) };
}
function estilhacar(c, fonte, W, H, k) {
  const malha = fazerMalha(W, H);
  for (const m of malha.tri) {
    const u = limitar((k - m.d) / 0.75, 0, 1), f = u * u;
    if (u >= 1) continue;
    c.save(); c.globalAlpha = 1 - f;
    c.translate(m.x + (m.x - W / 2) * f * 0.9, m.y + (m.y - H / 2) * f * 0.7 + f * 150); c.rotate(m.g * f); c.scale(1 - f * 0.5, 1 - f * 0.5); c.translate(-m.x, -m.y);
    c.beginPath(); m.q.forEach(q => c.lineTo(q[0], q[1])); c.closePath();
    c.save(); c.clip(); c.drawImage(fonte, 0, 0, W, H); c.restore();
    if (k > 0.01) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
    c.restore();
  }
}

// ---------- paradoxos ----------
// Chama `f` recortado em parte dos cacos. `parte` e `fase` escolhem quais.
function emCacos(c, W, H, fase, parte, f) {
  const malha = fazerMalha(W, H);
  c.save(); c.beginPath();
  malha.tri.forEach((m, i) => { if (acaso(i * 7 + fase * 131) < parte) { c.moveTo(...m.q[0]); c.lineTo(...m.q[1]); c.lineTo(...m.q[2]); c.closePath(); } });
  c.clip(); f(); c.restore();
}
const acaso = n => { const q = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };

function rachaduras(c, W, H, f) {
  const malha = fazerMalha(W, H);
  c.strokeStyle = '#fff'; c.globalAlpha = Math.min(1, f * 1.3); c.lineWidth = 1 + f * 3; c.beginPath();
  malha.tri.forEach((m, i) => { if (acaso(i * 3 + 1) < f * 1.2) { c.moveTo(...m.q[0]); c.lineTo(...m.q[1]); c.lineTo(...m.q[2]); } });
  c.stroke(); c.globalAlpha = 1;
}

// O ritmo de cada coisa, escrito em cima dela.
function etiquetas(c, w) {
  c.font = '15px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const o of moveis(w)) {
    if (o.mult === undefined || o.id.startsWith('tiro')) continue;
    const txt = '×' + String(Math.round(o.mult * 10) / 10).replace('.', ',').replace('-', '−'), l = c.measureText(txt).width + 12, y = o.y - o.r - 20;
    caixa(c, o.x - l / 2, y - 11, l, 22, 9, o.mult === 0 ? '#5a66b8' : o.mult < 0 ? '#0092c7' : o.mult > 1 ? '#ff8a1f' : '#d4123c');
    c.fillStyle = '#fff'; c.fillText(txt, o.x, y + 1);
  }
}

// A própria imagem falha: faixas e blocos fora do lugar.
function bugar(c, cv, f, t) {
  const fase = Math.floor(t * 3), W = cv.width, H = cv.height;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < f * 10; i++) {
    const q = fase * 17 + i, h = H * (0.01 + acaso(q) * 0.06), y = acaso(q + 0.3) * (H - h);
    c.drawImage(cv, 0, y, W, h, (acaso(q + 0.6) - 0.5) * W * 0.16 * f, y, W, h);
  }
  for (let i = 0; i < f * 6; i++) {
    const q = Math.floor(t * 2) * 29 + i, s = W * (0.05 + acaso(q) * 0.1);
    c.drawImage(cv, acaso(q + 0.2) * (W - s), acaso(q + 0.4) * (H - s), s, s, acaso(q + 0.6) * (W - s), acaso(q + 0.8) * (H - s), s, s);
  }
  c.restore();
}

// Made in Heaven: linhas de velocidade e o céu passando.
function ceuCorrendo(c, W, H, ritmo, fase) {
  const k = limitar(Math.log2(ritmo) / 5, 0, 1);
  c.globalAlpha = k * 0.35 * (0.5 - 0.5 * Math.cos(fase)); c.fillStyle = '#1b2a6b'; c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  const L = Math.hypot(W, H) / 2, n = Math.round(k * 46);
  c.strokeStyle = '#fff'; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = acaso(i) * TAU, p = calmo ? acaso(i + 0.5) : (acaso(i + 0.5) + fase * 0.35) % 1, d = L * (0.5 + p * 0.6);
    c.globalAlpha = 0.6 * p * k; c.lineWidth = 2 + p * 4; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d); c.lineTo(W / 2 + Math.cos(a) * (d + 90 * k), H / 2 + Math.sin(a) * (d + 90 * k)); c.stroke();
  }
  c.globalAlpha = 1;
}

// Mandom: os últimos 6 segundos voltando de trás para a frente.
function rebobinar(c, W, H, trilha, k) {
  c.globalAlpha = 0.4 * (1 - k); c.fillStyle = '#6a4fc4'; c.fillRect(0, 0, W, H);
  c.lineCap = c.lineJoin = 'round';
  for (const { r, pontos } of Object.values(trilha)) {
    const n = Math.min(pontos.length - 1, Math.floor(k * 1.5 * pontos.length));
    c.globalAlpha = 0.8 * (1 - k); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); pontos.slice(0, n + 1).forEach(q => c.lineTo(q.x, q.y)); c.stroke();
    c.globalAlpha = 0.45 * (1 - k); disco(c, pontos[n].x, pontos[n].y, r, '#fff');
  }
  const R = Math.min(W, H) * 0.3, a = -Math.PI / 2 - k * TAU;
  c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(W / 2, H / 2, R, -Math.PI / 2, a, true); c.stroke();
  c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a) * R * 0.8, H / 2 + Math.sin(a) * R * 0.8); c.stroke();
  c.globalAlpha = 1;
}

// Anel que enche durante o segundo de ativação.
function anelDeCarga(c, s, k, cor) {
  c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = '#ffffffaa'; c.beginPath(); c.arc(s.x, s.y, s.r + 14, 0, TAU); c.stroke();
  c.strokeStyle = cor; c.beginPath(); c.arc(s.x, s.y, s.r + 14, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke();
}

// Requiem: anéis que encolhem até o zero.
function voltarAoZero(c, x, y, k) {
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const q = limitar(k * 1.5 - i * 0.1, 0, 1), r = 760 * (1 - q) ** 2; c.globalAlpha = q * (1 - k); c.strokeStyle = i % 2 ? '#fff' : '#ffcf3d'; c.lineWidth = 5 + 9 * (1 - q); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  c.globalAlpha = Math.min(1, (1 - k) * 3); c.font = '64px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = TINTA; c.strokeText('0', x, y - 74); c.fillStyle = '#ffcf3d'; c.fillText('0', x, y - 74);
  c.globalAlpha = 1;
}
// Bites the Dust: a explosão engole o mapa e recolhe, levando tudo ao início.
function explosao(c, x, y, k) {
  const r = 1500 * Math.sin(Math.min(1, k * 1.15) * Math.PI);
  c.globalAlpha = 0.85 * (1 - k * 0.6);
  for (const [f, cor] of [[1, '#ff6a2e'], [0.78, '#ffb400'], [0.5, '#ffe9a8'], [0.24, '#fff']]) {
    c.fillStyle = cor; c.beginPath();
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = r * f * (1 + (acaso(i + f * 9) - 0.5) * 0.25); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.fill();
  }
  c.globalAlpha = 1; if (r > 60) caveira(c, x, y - 10, Math.min(120, r * 0.12));
}
