// Desenho da cidade e dos poderes de espaço. Também não altera nada no mundo.
const PREDIOS = [['#ff9fb2', '#ffd3dc', '#e8788f'], ['#7fd3c4', '#c9f2ea', '#54b3a3'], ['#ffc36b', '#ffe7bd', '#e39f3f'], ['#8db8ff', '#d3e3ff', '#648fdd'], ['#c9a2f5', '#ead9ff', '#a479d8'], ['#fff3e6', '#ffffff', '#dcc7d6']];
const CARROS = ['#ff6d90', '#3fbfae', '#ffb52e', '#6f9dff', '#b68cf0', '#fff', '#ff8a5c'];

function piso(W, H) {
  const chave = W + 'x' + H;
  if (pisos[chave]) return pisos[chave];
  const P = plantaDe(W, H), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#7f7aa8'; c.fillRect(0, 0, W, H);
  // faixas no meio das ruas
  c.strokeStyle = '#d9d2f0'; c.lineWidth = 5; c.setLineDash([26, 24]); c.beginPath();
  for (let i = 0; i < 6; i++) { const x = 120 + i * 640; c.moveTo(x, 0); c.lineTo(x, H); }
  for (let j = 0; j < 4; j++) { const y = 120 + j * 560; c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke(); c.setLineDash([]);
  c.fillStyle = '#7f7aa8'; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) c.fillRect(i * 640, j * 560, 240, 240);
  for (const q of P.quadras) {
    caixa(c, q.x - 44, q.y - 40, q.w + 88, q.h + 88, 46, '#6a6594'); caixa(c, q.x - 44, q.y - 44, q.w + 88, q.h + 88, 46, '#f6ecf6');
    caixa(c, q.x - 14, q.y - 14, q.w + 28, q.h + 28, 26, q.tipo === 'p' ? '#a5e0ae' : q.tipo === 'o' ? '#ffe3ea' : '#eadff0');
    if (q.tipo === 'p') {
      c.strokeStyle = '#f7ecd2'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x - 14, q.y + 250); c.bezierCurveTo(q.x + 120, q.y + 260, q.x + 90, q.y + 70, q.x + q.w + 14, q.y + 80); c.stroke();
      oval(c, q.x + 240, q.y + 210, 84, 50, '#7cc9ee'); oval(c, q.x + 232, q.y + 202, 62, 32, '#a5e0fa');
      for (let i = 0; i < 26; i++) { const x = q.x + al() * q.w, y = q.y + al() * q.h; if (Math.hypot((x - q.x - 240) / 90, (y - q.y - 210) / 56) > 1) flor(c, x, y, 6 + al() * 3, ['#ff9ec4', '#fff', '#c5a8ff'][i % 3], '#ffb52e'); }
    }
  }
  // travessias
  c.fillStyle = '#fff6fa';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) for (const x of [i * 640 + 246, i * 640 + 616]) c.fillRect(x + (x % 640 < 300 ? -30 : 26), j * 560 + 52 + k * 25, 26, 13);
  // trilho do bonde
  const v = P.vias[0]; c.lineCap = 'butt';
  for (let a = 0; a < v.L; a += 30) { const p = pontoDaVia(v, a); c.save(); c.translate(p.x, p.y); c.rotate(p.ang); caixa(c, -4, -19, 8, 38, 3, '#5f5a88'); c.restore(); }
  c.strokeStyle = '#e9e4ff'; c.lineWidth = 4;
  for (const d of [-10, 10]) { c.beginPath(); for (let a = 0; a <= v.L + 6; a += 6) { const p = pontoDaVia(v, a); c.lineTo(p.x - Math.sin(p.ang) * d, p.y + Math.cos(p.ang) * d); } c.stroke(); }
  return pisos[chave] = cv;
}

// O muro que fecha a cidade, com cerca viva.
function cerca(c, w, apagado) {
  const { W, H } = w; c.lineCap = 'round';
  [[0, 0, 0, H], [W, 0, W, H], [0, 0, W, 0], [0, H, W, H]].forEach(([x1, y1, x2, y2], k) => {
    const d = w.paredes[k], n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 90);
    if (d >= 1) { for (let i = 0; i < n; i++) { const q = acaso(i * 5 + k), f = (i + 0.5) / n; if (q > 0.5) disco(c, x1 + (x2 - x1) * f + (acaso(i + k) - 0.5) * 80, y1 + (y2 - y1) * f + (acaso(i * 2 + k) - 0.5) * 80, 7 + q * 8, apagado ? '#ff9db8' : '#6bbd86'); } return; }
    const traco = (cor, l, dy = 0) => { c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); c.moveTo(x1, y1 + dy); c.lineTo(x2, y2 + dy); c.stroke(); };
    traco(apagado ? '#7d1f3f' : '#4a9c6a', 34, 6); traco(apagado ? '#ff9db8' : '#7ed39a', 28);
    if (d > 0.02) { c.globalAlpha = d; traco('#ff5a1f', 18); c.globalAlpha = 1; }
  });
}

const mesmo = (w, P, c, dx, dy) => { const i = P.grade[(c.ty + dy) * P.nx + c.tx + dx] - 1; return i >= 0 && w.celulas[i] > 0 && P.celulas[i].predio === c.predio; };

function arvore(c, f, t) {
  const b = calmo ? 0 : Math.sin(t * 1.4 + f.x) * 2, r = f.r * 1.45;
  oval(c, f.x + 4, f.y + 8, r, r * 0.45, 'rgba(74,29,79,.2)'); caixa(c, f.x - 6, f.y - 18, 12, 30, 5, '#a8704c');
  for (const [x, y, k, cor] of [[-0.5, -0.9, 0.72, '#5cbf82'], [0.5, -0.9, 0.72, '#5cbf82'], [0, -1.5, 0.85, '#7ed39a']]) disco(c, f.x + x * r + b, f.y + y * r, r * k, cor);
  const e = (t % 60) / 60; if (e > 0.35) for (let i = 0; i < 5; i++) disco(c, f.x + b + Math.cos(i * 2.2) * r * 0.75, f.y - r * 1.15 + Math.sin(i * 2.2) * r * 0.6, 5, e > 0.75 ? '#ff4d5e' : '#ffc4dc');
  c.save(); c.translate(f.x + b, f.y - r * 1.1); rosto(c, r * 0.6, 0, 0, t, { fase: f.x }); c.restore();
}
function poste(c, f, t) { const n = noiteDe(t); oval(c, f.x + 3, f.y + 4, 13, 6, 'rgba(74,29,79,.2)'); caixa(c, f.x - 4, f.y - 74, 8, 78, 4, '#5a4a86'); caixa(c, f.x - 14, f.y - 92, 28, 24, 10, '#5a4a86'); disco(c, f.x, f.y - 80, 8, n > 0.15 ? '#ffe37a' : '#efe9ff'); }

function tiro(c, s, t) {
  const a = Math.atan2(s.vy, s.vx), m = calmo ? 0 : t;
  if (s.tipo === 'roxo') {
    c.globalAlpha = 0.35; disco(c, s.x, s.y, s.r * 1.35, '#c08bff'); c.globalAlpha = 1; disco(c, s.x, s.y, s.r, '#5a1fb8'); disco(c, s.x, s.y, s.r * 0.72, '#a45bff'); disco(c, s.x, s.y, s.r * 0.36, '#fff');
    c.lineCap = 'round'; c.lineWidth = 6; for (const [cor, f] of [['#4aa8ff', 0], ['#ff3b5c', Math.PI]]) { c.strokeStyle = cor; c.beginPath(); c.arc(s.x, s.y, s.r * 1.1, m * 6 + f, m * 6 + f + 1.7); c.stroke(); }
    return;
  }
  if (s.tipo === 'act4' || s.tipo === 'unha') {
    const g = s.tipo === 'act4', r = g ? 20 : 11;
    c.lineCap = 'round'; for (let i = 1; i < 7; i++) { c.globalAlpha = 0.6 - i * 0.09; disco(c, s.x - Math.cos(a) * i * r * 0.9, s.y - Math.sin(a) * i * r * 0.9, r * (1 - i * 0.12), g ? '#ff8fd0' : '#ffd6ea'); }
    c.globalAlpha = 1; espiral(c, s.x, s.y, r * 2, m * 16, g ? '#ffcf3d' : '#fff', g ? 5 : 3); estrela(c, s.x, s.y, r, g ? '#ff4fb0' : '#ff9ccf', m * 14); disco(c, s.x, s.y, r * 0.4, '#fff');
    return;
  }
  if (DESENHO_TIRO[s.tipo]) { c.save(); c.translate(s.x, s.y); c.rotate(a); DESENHO_TIRO[s.tipo](c, s, m); c.restore(); return; }
  if (s.tipo === 'entulho') { c.save(); c.translate(s.x, s.y); c.rotate(m * 6); caixa(c, -s.r, -s.r * 0.8, s.r * 2, s.r * 1.6, 6, TINTA); caixa(c, -s.r + 4, -s.r * 0.8 + 4, s.r * 2 - 8, s.r * 1.6 - 8, 4, '#b98ad8'); c.restore(); return; }
  for (let i = 1; i < 5; i++) { c.globalAlpha = 0.5 - i * 0.1; disco(c, s.x - s.vx * 0.022 * i, s.y - s.vy * 0.022 * i, 9 - i * 1.4, '#8fd8ff'); }
  c.globalAlpha = 1; disco(c, s.x, s.y, 11, '#2f8fd8'); disco(c, s.x, s.y, 9, '#7cc9ee'); c.save(); c.translate(s.x, s.y); rosto(c, 10, 0, 0, t, { bravo: true, pisca: false }); c.restore();
}
// Espiral áurea: r = a·e^(bθ).
function espiral(c, x, y, r, giro, cor, l) { c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); for (let q = 0; q < 11; q += 0.35) { const d = r * Math.exp(-B_OURO * q); c.lineTo(x + Math.cos(q + giro) * d, y + Math.sin(q + giro) * d); } c.stroke(); }

// ---------- novos personagens ----------
function base(c, x, y, r, vx, vy, t, fase) {
  const v = Math.hypot(vx, vy), m = calmo ? 0 : 1, pulo = m * (v > 25 ? Math.abs(Math.sin(t * 10 + fase)) * r * 0.15 : Math.sin(t * 2.3 + fase) * r * 0.04);
  sombra(c, x, y, r); c.save(); c.translate(x, y - pulo);
  return [v > 8 ? vx / v : 0, v > 8 ? vy / v : 0];
}
// D4C: azul-bebê, orelhas de coelho, costuras e estrela.
function d4c(c, x, y, r, vx, vy, t, o = {}) {
  const [dx, dy] = base(c, x, y, r, vx, vy, t, 0.5);
  for (const s of [-1, 1]) { oval(c, s * r * 0.5, -r * 1.35, r * 0.3, r * 0.78, TINTA, s * 0.2); oval(c, s * r * 0.5, -r * 1.35, r * 0.21, r * 0.68, '#bfe3ff', s * 0.2); oval(c, s * r * 0.5, -r * 1.3, r * 0.1, r * 0.45, '#ff9ec4', s * 0.2); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#bfe3ff');
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); for (let i = -2; i < 3; i++) { c.fillStyle = i % 2 ? '#ff9ec4' : '#fff'; c.fillRect(-r + (i + 2) * r * 0.4, -r, r * 0.4, r * 0.62); } c.restore();
  c.strokeStyle = '#4a6fb8'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.92, -r * 0.36); c.lineTo(r * 0.92, -r * 0.36); for (let i = -3; i <= 3; i++) { c.moveTo(i * r * 0.27, -r * 0.45); c.lineTo(i * r * 0.27, -r * 0.27); } c.stroke();
  estrela(c, dx * r * 0.1, -r * 0.68, r * 0.17, '#ffcf3d');
  c.translate(0, r * 0.2); rosto(c, r * 0.95, dx, dy, t, { olho: '#2a4fa8', surpresa: o.tonto, fase: 0.4 }); c.restore();
}
// Tusk ACT 4: rosa, capacete com estrela e brocas nos ombros.
function tusk(c, x, y, r, vx, vy, t, o = {}) {
  const [dx, dy] = base(c, x, y, r, vx, vy, t, 1.5), g = calmo ? 0 : t * 5;
  for (const s of [-1, 1]) { c.save(); c.translate(s * r * 1.12, r * 0.12); disco(c, 0, 0, r * 0.38, TINTA); disco(c, 0, 0, r * 0.31, '#fff'); espiral(c, 0, 0, r * 0.3, g * s, '#ff4fb0', r * 0.07); c.restore(); }
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#ffa3d2'); oval(c, dx * r * 0.2, r * 0.28 + dy * r * 0.1, r * 0.74, r * 0.5, '#ffe3f1');
  c.fillStyle = TINTA; c.beginPath(); c.arc(0, -r * 0.18, r * 0.98, Math.PI, 0); c.fill(); c.fillStyle = '#8f6ce0'; c.beginPath(); c.arc(0, -r * 0.24, r * 0.88, Math.PI, 0); c.fill();
  for (const s of [-1, 1]) { c.fillStyle = '#ffcf3d'; c.beginPath(); c.moveTo(s * r * 0.35, -r * 0.95); c.lineTo(s * r * 0.75, -r * 1.42); c.lineTo(s * r * 0.8, -r * 0.7); c.fill(); }
  estrela(c, dx * r * 0.12, -r * 0.62, r * 0.24, '#fff'); c.translate(0, r * 0.22); rosto(c, r * 0.92, dx, dy, t, { olho: '#7a1f5c', surpresa: o.tonto, fase: 2 }); c.restore();
}
// Wonder of U: senhorzinho de cartola, bengala e sombra atrás.
function wonderOfU(c, x, y, r, vx, vy, t, o = {}) {
  const [dx, dy] = base(c, x, y, r, vx, vy, t, 2.5);
  if (o.calamidade) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + (calmo ? 0 : t * 0.8); c.globalAlpha = 0.3; disco(c, Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r * 0.42, '#3a2566'); } c.globalAlpha = 1;
  c.strokeStyle = '#7a4a2b'; c.lineWidth = r * 0.14; c.lineCap = 'round'; c.beginPath(); c.moveTo(r * 1.15, r * 0.95); c.lineTo(r * 1.15, -r * 0.05); c.arc(r * 0.98, -r * 0.05, r * 0.17, 0, Math.PI, true); c.stroke();
  disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#e8d8f2'); oval(c, 0, r * 0.95, r * 0.9, r * 0.5, '#5a4a86');
  for (const s of [-1, 1]) oval(c, s * r * 0.88, r * 0.02, r * 0.2, r * 0.34, '#fff');
  caixa(c, -r * 1.08, -r * 0.72, r * 2.16, r * 0.24, r * 0.1, TINTA); caixa(c, -r * 0.68, -r * 1.62, r * 1.36, r * 1, r * 0.14, TINTA); caixa(c, -r * 0.68, -r * 0.94, r * 1.36, r * 0.2, 0, '#c9a2f5');
  c.translate(0, r * 0.12); rosto(c, r * 0.92, dx, dy, t, { olho: '#5a2f8f', surpresa: o.tonto, fase: 1.2 });
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.13; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, r * 0.2); c.quadraticCurveTo(s * r * 0.2, r * 0.13, s * r * 0.34, r * 0.27); c.stroke(); } c.restore();
}
// Gojo: cabelo branco espetado e venda.
function gojo(c, x, y, r, vx, vy, t, o = {}) {
  const [dx, dy] = base(c, x, y, r, vx, vy, t, 3.5);
  const pontas = k => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI + i * Math.PI / 14, q = i % 2 ? r * (1.5 + (i % 4 === 1 ? 0.12 : 0)) + k : r * 0.95 + k; c.lineTo(Math.cos(a) * q * 0.95, Math.sin(a) * q); } c.closePath(); c.fill(); };
  c.fillStyle = TINTA; pontas(r * 0.09); disco(c, 0, 0, r * 1.07, TINTA); disco(c, 0, 0, r, '#ffe6d6'); oval(c, 0, r * 1, r * 0.95, r * 0.42, '#2b2f55');
  c.fillStyle = '#fff'; pontas(0); oval(c, 0, -r * 0.7, r * 0.82, r * 0.35, '#fff');
  const py = dy * r * 0.12; c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.fillStyle = '#23264a'; c.fillRect(-r, -r * 0.34 + py, r * 2, r * 0.5); c.restore();
  if (o.infinito) for (const s of [-1, 1]) { disco(c, dx * r * 0.2 + s * r * 0.34, -r * 0.09 + py, r * 0.13, '#7fe3ff'); disco(c, dx * r * 0.2 + s * r * 0.34, -r * 0.09 + py, r * 0.06, '#fff'); }
  for (const s of [-1, 1]) oval(c, dx * r * 0.2 + s * r * 0.58, r * 0.34 + py, r * 0.15, r * 0.09, '#ff7aa899');
  c.strokeStyle = TINTA; c.lineWidth = r * 0.08; c.lineCap = 'round'; c.beginPath(); if (o.tonto) c.ellipse(dx * r * 0.2, r * 0.48, r * 0.1, r * 0.13, 0, 0, TAU); else c.arc(dx * r * 0.2 + r * 0.05, r * 0.36 + py, r * 0.17, 0.1, Math.PI - 0.7); c.stroke(); c.restore();
}
Object.assign(PINTORES, { d4c, tusk, wou: wonderOfU, gojo });

// ---------- dia, noite e o mundo inteiro ----------
const noiteDe = t => limitar((0.5 - 0.5 * Math.cos(t * TAU / 90) - 0.55) * 2.6, 0, 1);

// Dimensão vizinha: as mesmas ruas com outra luz.
function outraLuz(c, w, k) {
  c.save(); c.globalCompositeOperation = 'color'; c.globalAlpha = 0.42; c.fillStyle = ['#ff8fc4', '#58c9a8', '#7f9bff'][k]; c.fillRect(-4000, -4000, w.W + 8000, w.H + 8000); c.restore();
}

// Mapa pequeno: chão, prédios de pé e pontos. Barato o bastante para todo quadro.
function miniatura(c, w, quem, luz) {
  c.drawImage(piso(w.W, w.H), 0, 0, w.W, w.H);
  if (w.celulas.length) plantaDe(w.W, w.H).celulas.forEach((l, i) => { if (w.celulas[i] > 0) { c.fillStyle = PREDIOS[l.predio % 6][0]; c.fillRect(l.x, l.y, 81, 81); } });
  for (const q of veiculos(w)) disco(c, q.x, q.y, 34, CARROS[(q.cor || 1) % 7]);
  for (const s of stands(w)) { disco(c, s.x, s.y, s.id === quem ? 78 : 50, '#fff'); disco(c, s.x, s.y, s.id === quem ? 56 : 34, COR_DE[s.copia || s.id]); }
  if (luz !== undefined) outraLuz(c, w, luz);
}
const COR_DE = { jogador: '#d4123c', dio: '#ffb400', mandom: '#8a6fd6', ceu: '#8fd3ff', ger: '#ffcf3d', kq: '#ff7abf', d4c: '#6fb8ff', tusk: '#ff4fb0', wou: '#3a2566', gojo: '#49c8ff' };

// ---------- luta ----------
const DESENHO_TIRO = {
  punho(c, s) { c.globalAlpha = 0.35; oval(c, -16, 0, 20, 8, '#fff'); c.globalAlpha = 1; const cor = COR_DE[s.dono] || '#ffb066'; disco(c, 0, 0, 13, TINTA); disco(c, 0, 0, 10.5, cor); c.fillStyle = '#ffffffaa'; for (let i = -1; i < 2; i++) c.fillRect(4, i * 6 - 1.5, 6, 3); },
  faca(c) { c.fillStyle = TINTA; c.beginPath(); c.moveTo(18, 0); c.lineTo(-4, -6); c.lineTo(-4, 6); c.fill(); c.fillStyle = '#e9f1ff'; c.beginPath(); c.moveTo(15, 0); c.lineTo(-3, -4); c.lineTo(-3, 4); c.fill(); caixa(c, -14, -3.5, 11, 7, 3, '#ffb400'); },
  bala(c) { c.globalAlpha = 0.4; caixa(c, -44, -2.5, 40, 5, 2, '#ffe37a'); c.globalAlpha = 1; caixa(c, -8, -4.5, 17, 9, 4.5, TINTA); caixa(c, -6, -3, 13, 6, 3, '#ffcf3d'); },
  raio(c) { c.globalAlpha = 0.5; caixa(c, -40, -3, 40, 6, 3, '#ffcf3d'); c.globalAlpha = 1; estrela(c, 0, 0, 12, TINTA, 0); estrela(c, 0, 0, 9, '#ffcf3d', 0); },
  pedra(c, s, t) { c.rotate(t * 7); caixa(c, -11, -9, 22, 18, 7, TINTA); caixa(c, -8.5, -6.5, 17, 13, 5, '#b9a9d6'); },
  chinelo(c, s, t) { c.rotate(t * 12); caixa(c, -14, -7, 28, 14, 7, TINTA); caixa(c, -11.5, -4.5, 23, 9, 4.5, '#3fbfae'); c.strokeStyle = '#ffe37a'; c.lineWidth = 3; c.beginPath(); c.moveTo(1, -5); c.lineTo(8, 0); c.lineTo(1, 5); c.stroke(); },
  bomba(c, s, t) { disco(c, 0, 0, 13, TINTA); disco(c, 0, 0, 10, '#ff7abf'); disco(c, -3, -4, 3, '#fff'); estrela(c, -14, 0, 6 + Math.sin(t * 30) * 2, '#ffcf3d', t * 9); },
  energia(c, s, t) { c.globalAlpha = 0.35; disco(c, 0, 0, 19, '#6fb8ff'); c.globalAlpha = 1; disco(c, 0, 0, 11, '#2f6fe0'); disco(c, 0, 0, 6, '#dff2ff'); },
};
function barra(c, s, meu) {
  const max = s.pelo !== undefined ? VIDA_GENTE : VIDA, k = limitar(s.hp / max, 0, 1), l = meu ? 62 : 46, y = s.y + s.r + 11;
  caixa(c, s.x - l / 2 - 2.5, y - 2.5, l + 5, meu ? 13 : 10, 6, TINTA); caixa(c, s.x - l / 2, y, l, meu ? 8 : 5, 3, '#fff6fa');
  if (k > 0.03) caixa(c, s.x - l / 2, y, l * k, meu ? 8 : 5, 3, k > 0.5 ? '#3fbf6f' : k > 0.25 ? '#ffb52e' : '#ef3f63');
}
// Quem morreu vira uma alminha até renascer.
function alma(c, s, t) {
  const sobe = calmo ? 20 : (RENASCE - s.morto) * 13, y = s.y - sobe, r = s.r * 0.85;
  c.save(); c.globalAlpha = 0.35 + 0.45 * limitar(s.morto / RENASCE, 0, 1); c.translate(s.x + (calmo ? 0 : Math.sin(t * 2.5) * 8), y);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.lineTo(r, r); for (let i = 3; i >= -3; i--) c.lineTo(i * r / 3, r + (i % 2 ? 7 : -1)); c.fill();
  oval(c, 0, -r * 1.35, r * 0.6, r * 0.18, '#ffcf3d'); oval(c, 0, -r * 1.35, r * 0.4, r * 0.09, '#fff'); rosto(c, r, 0, 0, t, { tonto: true, pisca: false }); c.restore();
}
