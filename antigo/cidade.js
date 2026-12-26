// A cidade: geometria fixa, calculada uma vez. O que muda (o dano) fica no mundo.
const LOTE = 80, ANDAR = 80, RESISTE = 90; // lado de um pedaço de prédio, em px, e energia que ele aguenta, em J

// Quarteirões de 5×4 lotes. Cada letra é um prédio; ponto é chão livre.
const QUADRAS = {
  a: ['aabbb', 'aabbb', 'aabbb', '.....'],
  b: ['aaaaa', 'aaaaa', '.....', 'bb.cc'],
  c: ['aa.bb', 'aa.bb', '...bb', 'cc.bb'],
  d: ['aaaa.', 'aaaa.', 'aaaa.', '.....'],
  e: ['aaabb', 'aaabb', '.....', 'ccc..'],
  p: ['.....', '.....', '.....', '.....'], // parque
  o: ['.....', '.....', '.....', '.....'], // praça central
};
const BAIRRO = ['acpbd', 'epoca', 'bdaep'];
const ANDARES = [2, 3, 1, 3, 4, 2]; // de cada prédio
const ALTO = { arvore: 125, poste: 150, semaforo: 125, planta: 60, vela: 60 };

const plantas = {};
function plantaDe(W, H) {
  const chave = W * 10000 + H;
  if (plantas[chave]) return plantas[chave];
  const P = plantas[chave] = { nx: Math.ceil(W / LOTE), ny: Math.ceil(H / LOTE), celulas: [], predios: [], quadras: [], fixos: [], vias: [] };
  P.grade = new Int16Array(P.nx * P.ny);
  if (W < 3000) {
    P.vias.push(via(W * 0.2, H * 0.2, W * 0.8, H * 0.8, 90));
    const m = 92;
    P.fixos.push(['planta', W - m, m, 30], ['vela', m, H - m, 26], ['semaforo', W - m, H - m, 24]);
    return P;
  }
  let predio = 0;
  BAIRRO.forEach((linha, j) => [...linha].forEach((tipo, i) => {
    const cx = 3 + i * 8, cy = 3 + j * 7, donos = {};
    P.quadras.push({ x: cx * LOTE, y: cy * LOTE, w: 5 * LOTE, h: 4 * LOTE, tipo });
    QUADRAS[tipo].forEach((fila, y) => [...fila].forEach((l, x) => {
      if (l === '.') return;
      const n = donos[l] ??= predio++;
      // Cada coluna é uma pilha de blocos, do chão para cima. A grade guarda o primeiro.
      const alto = ANDARES[n % ANDARES.length];
      P.grade[(cy + y) * P.nx + cx + x] = P.celulas.length + 1;
      for (let k = 0; k < alto; k++) { (P.predios[n] ||= []).push(P.celulas.length); P.celulas.push({ tx: cx + x, ty: cy + y, k, n: alto, x: (cx + x) * LOTE, y: (cy + y) * LOTE, z: k * ANDAR, predio: n, porta: false }); }
    }));
    const X = cx * LOTE, Y = cy * LOTE;
    if (tipo === 'p') for (const [a, b] of [[0.14, 0.2], [0.5, 0.14], [0.86, 0.22], [0.2, 0.82], [0.8, 0.8]]) P.fixos.push(['arvore', X + a * 400, Y + b * 320, 24]);
    else if (tipo !== 'o') P.fixos.push(['poste', X - 26, Y + 346, 9], ['poste', X + 426, Y - 26, 9], ['arvore', X + 426, Y + 200, 18]);
  }));
  P.celulas.forEach((c, i) => {
    c.lados = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => { const q = P.grade[(c.ty + b) * P.nx + c.tx + a] - 1; return q >= 0 && P.celulas[q].predio === c.predio ? q + c.k : -1; });
    if (c.k) return;
    const v = P.grade[(c.ty + 1) * P.nx + c.tx], e = P.grade[c.ty * P.nx + c.tx - 1]; c.porta = !v && (!e || P.celulas[e - 1].predio !== c.predio); });
  // Cantos da praça: árvores, e semáforos.
  P.fixos.push(['arvore', 1555, 835, 24], ['arvore', 1885, 1085, 24], ['semaforo', 1935, 775, 14], ['semaforo', 1290, 640, 14], ['semaforo', 2570, 80, 14]);
  // O bonde dá a volta na praça; os carros, nos quarteirões. As voltas são retângulos de cantos redondos.
  P.vias.push(via(1400, 680, 2040, 1240, 90), via(70, 70, 3370, 1850, 80, -1), via(820, 740, 1340, 1740, 70), via(2100, 180, 2620, 1180, 70), via(180, 180, 700, 620, 70), via(2740, 1300, 3260, 1740, 70));
  return P;
}

function via(x0, y0, x1, y1, R, sentido = 1) {
  const a = x1 - x0 - 2 * R, b = y1 - y0 - 2 * R, q = Math.PI * R / 2;
  return { x0, y0, x1, y1, R, a, b, q, L: 2 * (a + b) + 4 * q, sentido, parada: a - 50 };
}
// Posição a `s` px do começo da via, com a direção do movimento.
function pontoDaVia(v, s) {
  s = ((s * v.sentido) % v.L + v.L) % v.L;
  const lados = [[v.x0 + v.R, v.y0, 0, v.a], [v.x1, v.y0 + v.R, 1, v.b], [v.x1 - v.R, v.y1, 2, v.a], [v.x0, v.y1 - v.R, 3, v.b]];
  const vira = v.sentido < 0 ? Math.PI : 0;
  for (const [x, y, k, l] of lados) {
    const g = k * Math.PI / 2, cx = Math.cos(g), cy = Math.sin(g);
    if (s <= l) return { x: x + cx * s, y: y + cy * s, ang: g + vira, curva: false };
    s -= l;
    if (s <= v.q) {
      const u = s / v.R, fx = x + cx * l, fy = y + cy * l; // centro da curva fica à direita do movimento
      return { x: fx - cy * v.R + Math.sin(g + u) * v.R, y: fy + cx * v.R - Math.cos(g + u) * v.R, ang: g + u + vira, curva: true };
    }
    s -= v.q;
  }
  return { x: v.x0 + v.R, y: v.y0, ang: vira, curva: false };
}

const colunaEm = (P, x, y) => { const tx = Math.floor(x / LOTE), ty = Math.floor(y / LOTE); return tx < 0 || ty < 0 || tx >= P.nx || ty >= P.ny ? -1 : P.grade[ty * P.nx + tx] - 1; };
const celulaEm = (P, x, y, z = 0) => { const i = colunaEm(P, x, y), k = Math.max(0, Math.floor(z / ANDAR)); return i < 0 || k >= P.celulas[i].n ? -1 : i + k; };
const temPredio = (w, x, y, z = 0) => { const i = celulaEm(plantaDe(w.W, w.H), x, y, z); return i >= 0 && w.celulas[i] > 0; };

if (typeof module !== 'undefined') module.exports = { LOTE, ANDAR, ALTO, RESISTE, plantaDe, pontoDaVia, colunaEm, celulaEm, temPredio };
