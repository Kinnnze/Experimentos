// Simulação pura: não desenha nada e não usa Math.random, então o mesmo
// estado sempre leva ao mesmo futuro. É isso que permite prever de verdade.
const DT = 1 / 60;
const RECARGA = 2, ATIVACAO = 1, VOLTA = 6, ZERAR = 0.8, SUBPASSOS = 16, MAX_COPIAS = 22;
if (typeof module !== 'undefined') Object.assign(globalThis, require('./cidade.js'));
const IDS = ['jogador', 'dio', 'mandom', 'ceu', 'ger', 'kq', 'd4c', 'tusk', 'wou', 'gojo'];
const CAMPO = 170;  // alcance do Infinito, em px
const FI = (1 + Math.sqrt(5)) / 2, B_OURO = 2 * Math.log(FI) / Math.PI; // espiral áurea: r = a·e^(bθ)
const SECULO = 3.156e9;
const clonar = o => JSON.parse(JSON.stringify(o));
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function sorteio(w) {
  w.semente = (w.semente * 1664525 + 1013904223) >>> 0;
  return w.semente / 4294967296;
}

// ---------- mundo ----------
function criarMundo(W, H) {
  const P = plantaDe(W, H), grande = P.celulas.length > 0;
  const w = {
    W, H, t: 0, semente: 1986, proximoId: 1,
    canhoes: P.canhoes.map(([x, y, ang, recarga]) => ({ x, y, r: grande ? 22 : 34, ang, recarga })),
    paredes: [0, 0, 0, 0], // dano: esquerda, direita, cima, baixo; 1 quebra
    fixos: P.fixos.map(([tipo, x, y, r]) => ({ tipo, x, y, r, vida: tipo === 'arvore' ? 60 : 30 })),
    celulas: P.celulas.map(() => RESISTE), // energia que cada pedaço de prédio ainda aguenta
    carrinho: { id: 'carrinho', via: 0, a: 200, v: 0, base: 300, x: 0, y: 0, ang: 0, r: 24, m: 24 },
    carros: [], bolas: [], pessoas: [], tiros: [], cacos: [], campos: [], ecos: [], brilhos: [], fatos: [],
  };
  // Dois círculos em volta do centro, com o King Crimson no meio.
  const lugar = grande
    ? [[0, 0], [250, 80], [-250, 80], [250, -80], [-250, -80], [0, 130], [-640, 0], [-120, -250], [640, 0], [120, -250]]
    : [[0, 0], [0.12 * W, 0.1 * H], [-0.12 * W, 0.1 * H], [0.12 * W, -0.1 * H], [-0.12 * W, -0.1 * H], [0, 0.18 * H], [-0.36 * W, 0], [-0.14 * W, -0.36 * H], [0.36 * W, 0.05 * H], [0.14 * W, -0.36 * H]];
  lugar.forEach(([x, y], i) => {
    w[IDS[i]] = { id: IDS[i], x: W / 2 + x, y: H / 2 + y, vx: 0, vy: 0, r: 22, tonto: 0, solido: true, golpes: 0 };
  });
  const cores = ['#12a594', '#7a3cff', '#ff5fa2', '#ffffff', '#12a594', '#ff8a3c', '#7a3cff'];
  for (let i = 0; i < (grande ? 10 : 7); i++) {
    const a = sorteio(w) * 6.28, v = 110 + (i % 7) * 11;
    const b = {
      id: 'bola' + i, cor: cores[i % 7], r: 13 + (i % 3) * 4, base: v, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      x: W * (0.18 + 0.107 * (i % 7)), y: H * (i % 2 ? 0.24 : 0.76),
    };
    if (grande) [b.x, b.y] = lugarLivre(w);
    w.bolas.push(b);
  }
  for (let i = 0; i < (grande ? 14 : 3); i++) {
    const p = { id: 'pessoa' + i, pelo: i % 3, x: W * (0.3 + 0.2 * (i % 3)), y: H * (i % 2 ? 0.68 : 0.36), vx: 0, vy: 0, r: 16, olhar: 0, confusa: 0 };
    if (grande) [p.x, p.y] = i < 5 ? [W / 2 + Math.cos(i * 1.26 + 0.5) * 300, H / 2 + Math.sin(i * 1.26 + 0.5) * 210] : lugarLivre(w);
    novoDestino(w, p);
    w.pessoas.push(p);
  }
  for (let k = 1; k < P.vias.length; k++) for (let n = 0; n < (k === 1 ? 3 : 1); n++) {
    const c = { id: 'carro' + w.carros.length, via: k, a: P.vias[k].L * (n / 3 + 0.1 * k), v: 0, base: 190 + k * 8, x: 0, y: 0, ang: 0, r: 26, m: 14, cor: w.carros.length };
    w.carros.push(c);
  }
  for (const c of [w.carrinho, ...w.carros]) posicionar(w, c);
  for (const s of stands(w)) novoDestino(w, s);
  return w;
}

const semEu = s => s && !s.longe; // quem está em outra dimensão não está neste mundo
const stands = w => [...IDS.map(i => w[i]).filter(semEu), ...w.ecos];
const veiculos = w => w.carrinho.fora ? w.carros : [w.carrinho, ...w.carros];
const moveis = w => [...stands(w), w.carrinho, ...w.carros, ...w.bolas, ...w.pessoas, ...w.tiros];
const fato = (w, tipo, o, forca = 1) => { if (w.fatos.length < 40) w.fatos.push({ tipo, x: Math.round(o.x), y: Math.round(o.y), forca }); };
function lugarLivre(w) {
  let x = w.W / 2, y = w.H / 2 + 200;
  for (let i = 0; i < 8; i++) { x = 100 + sorteio(w) * (w.W - 200); y = 100 + sorteio(w) * (w.H - 200); if (![[-22, -22], [22, -22], [-22, 22], [22, 22]].some(([a, b]) => temPredio(w, x + a, y + b))) break; }
  return [x, y];
}
const vivos = w => [...stands(w), ...w.pessoas];
function maisPerto(w, o, lista = stands(w)) {
  let melhor = lista[0], m = Infinity;
  for (const s of lista) { const dx = s.x - o.x, dy = s.y - o.y, d = dx * dx + dy * dy; if (d < m) { m = d; melhor = s; } }
  return melhor;
}

// Passeio de quem não está sendo controlado.
function passear(w, s, dt) {
  const dx = s.dx - s.x, dy = s.dy - s.y, d = Math.hypot(dx, dy);
  s.prazo -= dt;
  if (d < 12 || s.prazo < 0) { novoDestino(w, s); return { x: 0, y: 0 }; }
  return { x: dx / d * 0.45, y: dy / d * 0.45 };
}

function novoDestino(w, p) {
  if (w.celulas?.length) [p.dx, p.dy] = lugarLivre(w);
  else { p.dx = 150 + sorteio(w) * (w.W - 300); p.dy = 150 + sorteio(w) * (w.H - 300); }
  p.prazo = 7;
  p.espera = 0.4 + sorteio(w);
}

function posicionar(w, c) {
  const p = pontoDaVia(plantaDe(w.W, w.H).vias[c.via], c.a);
  c.x = p.x; c.y = p.y; c.ang = p.ang;
  return p;
}

// 0 verde, 1 amarelo, 2 vermelho
const faseSemaforo = t => { const s = t % 11; return s < 5.5 ? 0 : s < 7 ? 1 : 2; };

// Com `quica`, bate e volta; se a parede já quebrou, passa direto.
function dentroDoMapa(w, o, quica) {
  const lado = (k, eixo, v, fora, limite, sinal) => {
    if (!fora || (quica && w.paredes[k] >= 1)) return;
    o[eixo] = limite;
    if (!quica) return;
    // Energia do impacto como quem está de fora vê: ½·m·(v·r)².
    const E = massa(o) * (o[v] * (w.visto || 1) / METRO) ** 2 / 2;
    if (E > 2e4) w.paredes[k] = Math.min(1, w.paredes[k] + E / 2e6);
    o[v] = Math.abs(o[v]) * sinal;
  };
  lado(0, 'x', 'vx', o.x < o.r, o.r, 1);
  lado(1, 'x', 'vx', o.x > w.W - o.r, w.W - o.r, -1);
  lado(2, 'y', 'vy', o.y < o.r, o.r, 1);
  lado(3, 'y', 'vy', o.y > w.H - o.r, w.H - o.r, -1);
}

// Tira `o` de dentro de `b`; devolve a direção do contato, ou null.
function separar(o, b) {
  let dx = o.x - b.x, dy = o.y - b.y;
  const soma = o.r + b.r;
  if (dx >= soma || dx <= -soma || dy >= soma || dy <= -soma) return null; // longe: nem calcula a raiz
  let d = Math.sqrt(dx * dx + dy * dy);
  if (d >= soma) return null;
  if (d < 0.001) { dx = 1; dy = 0; d = 1; }
  const n = { x: dx / d, y: dy / d };
  o.x = b.x + n.x * (o.r + b.r);
  o.y = b.y + n.y * (o.r + b.r);
  return n;
}

function rebater(o, n, bvx = 0, bvy = 0) {
  const rel = (o.vx - bvx) * n.x + (o.vy - bvy) * n.y;
  if (rel < 0) { o.vx -= 2 * rel * n.x; o.vy -= 2 * rel * n.y; }
}

// Unidades: 100 px = 1 m; a massa cresce com a área (2 kg para raio de 20 px).
const METRO = 100;
const massa = o => o.m || 2 * (o.r / 20) ** 2;

// Choque elástico: J = 2·v_rel / (1/m1 + 1/m2). Conserva momento e energia.
function chocar(a, b, n) {
  const rel = (a.vx - b.vx) * n.x + (a.vy - b.vy) * n.y;
  if (rel >= 0) return;
  const ma = massa(a), mb = massa(b), J = -2 * rel / (1 / ma + 1 / mb);
  a.vx += J / ma * n.x; a.vy += J / ma * n.y;
  b.vx -= J / mb * n.x; b.vy -= J / mb * n.y;
}

function mover(o, dir, dt, W, H) {
  const k = 1 - Math.exp(-(o.tonto > 0 ? 3 : 12) * dt), v = o.tonto > 0 ? 0 : 235;
  o.vx += (dir.x * v - o.vx) * k;
  o.vy += (dir.y * v - o.vy) * k;
  o.x = limitar(o.x + o.vx * dt, o.r, W - o.r);
  o.y = limitar(o.y + o.vy * dt, o.r, H - o.r);
}

// Aceleração na curva, em g: a = (v·r)² / R. Passando de 40 g, sai da via.
function centripeta(w, c = w.carrinho) {
  const R = plantaDe(w.W, w.H).vias[c.via].R / METRO;
  return c.solto ? 0 : (c.v * (w.visto || 1) / METRO) ** 2 / R / 9.8;
}

function golpear(j, nx, ny, forca = 520) {
  if (j.tonto > 0) return false;
  j.vx = nx * forca; j.vy = ny * forca; j.tonto = 0.5; j.golpes++;
  return true;
}

// ---------- cidade que quebra ----------
function quebrarCelula(w, i, E, vx = 0, vy = 0) {
  if (!(w.celulas[i] > 0)) return false;
  w.celulas[i] = Math.max(0, Math.round(w.celulas[i] - E));
  if (w.celulas[i] > 0) { if (E > 15) fato(w, 'baque', centroDe(w, i), 0.5); return false; }
  const o = centroDe(w, i);
  soltarCacos(w, o, 5, vx, vy, plantaDe(w.W, w.H).celulas[i].predio);
  fato(w, 'quebra', o);
  return true;
}
const centroDe = (w, i) => { const c = plantaDe(w.W, w.H).celulas[i]; return { x: c.x + LOTE / 2, y: c.y + LOTE / 2 }; };
function soltarCacos(w, o, n, vx, vy, cor) {
  for (let i = 0; i < n && w.cacos.length < 60; i++) {
    const a = sorteio(w) * 6.28, v = 80 + sorteio(w) * 190;
    w.cacos.push({ x: o.x + Math.cos(a) * 20, y: o.y + Math.sin(a) * 20, vx: Math.cos(a) * v + limitar(vx * 0.3, -300, 300), vy: Math.sin(a) * v + limitar(vy * 0.3, -300, 300), r: 7 + sorteio(w) * 9, vida: 5 + sorteio(w) * 4, cor });
  }
}
function quebrarFixo(w, f, vx = 0, vy = 0) {
  w.fixos = w.fixos.filter(o => o !== f);
  soltarCacos(w, f, 3, vx, vy, f.tipo);
  fato(w, f.tipo === 'arvore' ? 'quebra' : 'vidro', f);
}
// Círculo contra os pedaços de prédio. A parede leva ½·m·v² do choque; se não aguenta, abre caminho.
function baterCidade(w, o, volta = 0) {
  if (!w.celulas.length || !(Math.abs(o.x) < 1e6 && Math.abs(o.y) < 1e6)) return;
  const P = plantaDe(w.W, w.H), a = Math.floor((o.x - o.r) / LOTE), b = Math.floor((o.x + o.r) / LOTE), c = Math.floor((o.y - o.r) / LOTE), d = Math.floor((o.y + o.r) / LOTE);
  for (let ty = Math.max(0, c); ty <= Math.min(P.ny - 1, d); ty++) for (let tx = Math.max(0, a); tx <= Math.min(P.nx - 1, b); tx++) {
    const i = P.grade[ty * P.nx + tx] - 1;
    if (i < 0 || !(w.celulas[i] > 0)) continue;
    const X = tx * LOTE, Y = ty * LOTE, dx = o.x - limitar(o.x, X, X + LOTE), dy = o.y - limitar(o.y, Y, Y + LOTE), l = Math.hypot(dx, dy);
    if (l >= o.r) continue;
    let n = { x: dx / l, y: dy / l }, fundo = o.r - l;
    if (l < 1e-6) { // centro dentro da parede: sai pelo lado livre mais perto
      const lados = [[-1, 0, o.x - X], [1, 0, X + LOTE - o.x], [0, -1, o.y - Y], [0, 1, Y + LOTE - o.y]];
      const [nx, ny, f] = lados.sort((p, q) => p[2] + (temPredio(w, X + 40 + p[0] * LOTE, Y + 40 + p[1] * LOTE) ? 900 : 0) - q[2] - (temPredio(w, X + 40 + q[0] * LOTE, Y + 40 + q[1] * LOTE) ? 900 : 0))[0];
      n = { x: nx, y: ny }; fundo = f + o.r;
    }
    const vn = (o.vx || 0) * n.x + (o.vy || 0) * n.y, E = vn < 0 ? massa(o) * (vn * (volta ? w.visto || 1 : 1) / METRO) ** 2 / 2 : 0;
    if (E > 12 && quebrarCelula(w, i, E, o.vx, o.vy)) { o.vx *= 0.75; o.vy *= 0.75; continue; }
    o.x += n.x * fundo; o.y += n.y * fundo;
    if (vn < 0) { o.vx -= (1 + volta) * vn * n.x; o.vy -= (1 + volta) * vn * n.y; }
  }
}
function desentalar(w, o) { for (let i = 0; i < 8 && temPredio(w, o.x, o.y); i++) baterCidade(w, o); baterCidade(w, o); }
function estrondo(w, x, y, raio, E) {
  plantaDe(w.W, w.H).celulas.forEach((c, i) => { const d = Math.hypot(c.x + LOTE / 2 - x, c.y + LOTE / 2 - y); if (d < raio && w.celulas[i] > 0) quebrarCelula(w, i, E * (1 - d / raio), (c.x - x) * 2, (c.y - y) * 2); });
  for (const f of w.fixos) if (Math.hypot(f.x - x, f.y - y) < raio * 0.8) quebrarFixo(w, f, (f.x - x) * 2, (f.y - y) * 2);
}
// Muda a velocidade de qualquer coisa solta. Carro empurrado com força sai da rua.
function empurrar(o, dvx, dvy) {
  if (o.via !== undefined && !o.solto) {
    if (Math.hypot(dvx, dvy) < 60) return;
    o.solto = true; o.vx = Math.cos(o.ang) * o.v; o.vy = Math.sin(o.ang) * o.v; o.giro = (dvx * Math.sin(o.ang) - dvy * Math.cos(o.ang)) / 90;
  }
  o.vx += dvx; o.vy += dvy;
}

// ---------- Infinito ----------
// Cada pedaço do caminho custa mais que o anterior: dg/ds = −g/D, então g = g₀·e^(−s/D).
// A distância cai pela metade para sempre e nunca chega a zero, seja qual for a velocidade.
function zeno(G, o, rel) {
  if (!rel || o === G) return;
  const soma = G.r + o.r, d0 = Math.hypot(rel[0], rel[1]) || 1, g0 = d0 - soma, dx = o.x - G.x, dy = o.y - G.y, d = Math.hypot(dx, dy);
  if (g0 < 0) return;
  // Num passo enorme dá para pular por cima do campo: conta o trecho que entraria nele.
  const mx = dx - rel[0], my = dy - rel[1], l2 = mx * mx + my * my;
  const u = l2 ? limitar(-(rel[0] * mx + rel[1] * my) / l2, 0, 1) : 0, perto = Math.hypot(rel[0] + mx * u, rel[1] + my * u);
  const pula = perto < soma && l2 > 0, g = pula ? g0 - Math.sqrt(l2) : d - soma;
  if (!pula && (g >= g0 || g >= CAMPO)) return;
  const novo = Math.max(1e-6, g0 > CAMPO ? CAMPO * Math.exp(-(CAMPO - g) / CAMPO) : g0 * Math.exp(-(g0 - g) / CAMPO));
  const nx = pula ? rel[0] / d0 : dx / d, ny = pula ? rel[1] / d0 : dy / d;
  o.x = G.x + nx * (soma + novo); o.y = G.y + ny * (soma + novo);
}

// ---------- Calamidade (Wonder of U) ----------
// Quem persegue acumula azar; quando enche, o objeto mais próximo vira o acidente.
function calamidade(w, vivo) {
  const u = w.wou;
  if (!semEu(u) || !u.ativo || !u.solido) return;
  for (const p of vivo) {
    if (p === u || p.solido === false || p.copia === 'wou') continue;
    const dx = u.x - p.x, dy = u.y - p.y, d = Math.hypot(dx, dy) || 1, va = ((p.vx || 0) * dx + (p.vy || 0) * dy) / d, dt = DT * Math.abs(p.ritmo ?? 1);
    if (va > 55 && d < 1000 && !(p.tonto > 0)) p.azar = (p.azar || 0) + dt * va / 235 * (0.35 + 260 / (d + 100));
    else if (p.azar) p.azar = Math.max(0, p.azar - dt * 0.25);
    if (p.azar >= 1) { p.azar = 0; acidente(w, p); }
  }
}
function acidente(w, p) {
  const perto = l => l.map(o => [Math.hypot(o.x - p.x, o.y - p.y), o]).filter(([d, o]) => d < 800 && d > 60 && !o.praga).sort((a, b) => a[0] - b[0])[0];
  const c = perto([...veiculos(w), ...w.bolas]), f = perto(w.fixos);
  let o = c?.[1];
  if (f && (!c || f[0] < c[0] * 0.7)) { quebrarFixo(w, f[1]); o = { id: 'praga' + w.proximoId++, tipo: 'entulho', x: f[1].x, y: f[1].y, vx: 0, vy: 0, r: 16, vida: 3 }; w.tiros.push(o); }
  if (!o) { o = { id: 'praga' + w.proximoId++, tipo: 'entulho', x: limitar(p.x + 420, 20, w.W - 20), y: limitar(p.y - 420, 20, w.H - 20), vx: 0, vy: 0, r: 18, vida: 3 }; w.tiros.push(o); }
  empurrar(o, 0.01, 0); if (o.via !== undefined) { o.solto = true; o.vx ||= 0; o.vy ||= 0; o.giro = 5; }
  o.praga = 1.6; o.alvo = p.id;
  fato(w, 'calamidade', o);
}
// Enquanto dura, o objeto corrige a rota: o acaso todo aponta para o alvo.
function guiarPraga(w, o, dt) {
  if (!o.praga) return;
  o.praga -= Math.abs(dt);
  const p = vivos(w).find(v => v.id === o.alvo);
  if (o.praga <= 0 || !p) { delete o.praga; delete o.alvo; return; }
  const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-9 * Math.abs(dt)), v = 820;
  o.vx += (dx / d * v - o.vx) * k; o.vy += (dy / d * v - o.vy) * k;
}
function castigar(w, o, j) { // o acidente acerta
  const v = Math.hypot(o.vx, o.vy) || 1;
  if (!o.praga || o.alvo !== j.id) return false;
  delete o.praga; delete o.alvo;
  fato(w, 'batida', j);
  if (j.golpes !== undefined) return golpear(j, o.vx / v, o.vy / v, 880);
  j.vx = o.vx / v * 500; j.vy = o.vy / v * 500; j.confusa = 1.5;
  return true;
}

// ---------- Azul, Vermelho ----------
// Azul: gravidade para um ponto, a = K / (d² + 120²). Vermelho: o mesmo sinal trocado, de uma vez só.
function puxarCampos(w, soltas) {
  for (const f of w.campos) {
    f.vida -= DT * Math.max(0, w.ritmo ?? 1);
    for (const o of soltas) {
      if (o.id === 'gojo' || o.tipo === 'act4' || o.solido === false) continue;
      const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy) || 1;
      if (d > 700) continue;
      const a = 1.5e8 / (d * d + 14400), dt = DT * (o.ritmo ?? 1);
      if (o.via !== undefined && !o.solto) { if (a < 1300) continue; empurrar(o, dx / d * 61, dy / d * 61); }
      if (o.vx === undefined) continue;
      o.vx += dx / d * a * dt; o.vy += dy / d * a * dt;
      const v = Math.hypot(o.vx, o.vy); if (v > 1400) { o.vx *= 1400 / v; o.vy *= 1400 / v; }
    }
    if (w.celulas.length) plantaDe(w.W, w.H).celulas.forEach((c, i) => { if (w.celulas[i] > 0 && Math.hypot(c.x + 40 - f.x, c.y + 40 - f.y) < 170) quebrarCelula(w, i, 1.2, f.x - c.x, f.y - c.y); });
  }
  w.campos = w.campos.filter(f => f.vida > 0);
}

// ---------- projéteis ----------
// Devolve false quando o projétil acaba.
function passoTiro(w, s, dt, solidos, frear) {
  const v = Math.hypot(s.vx, s.vy) || 1;
  if (s.vida !== undefined && (s.vida -= Math.abs(dt)) <= 0) return false;
  if (s.tipo === 'unha') {
    // Espiral áurea exata: o raio de curvatura é b vezes o caminho que falta até o centro.
    // Vai em 8 pedacinhos: perto do centro ela gira rápido demais para um passo só.
    for (let i = 0; i < 8; i++) {
      const ds = v * Math.abs(dt) / 8, a = s.lado * ds / (B_OURO * Math.max(20, s.resta - ds / 2)) * Math.sign(dt);
      girar(s, a / 2); s.x += s.vx * dt / 8; s.y += s.vy * dt / 8; girar(s, a / 2);
      s.resta -= ds;
    }
    if (s.resta < 30) { fato(w, 'baque', s); return false; }
  }
  if (s.tipo === 'act4') {
    const p = solidos.find(j => j.id === s.alvo);
    s.idade = (s.idade || 0) + Math.abs(dt);
    if (p) { const dx = p.x - s.x, dy = p.y - s.y, a = Math.atan2(s.vx * dy - s.vy * dx, s.vx * dx + s.vy * dy); girar(s, limitar(a, -7 * dt, 7 * dt)); }
  }
  guiarPraga(w, s, dt);
  if (s.tipo !== 'unha') { s.x += s.vx * dt; s.y += s.vy * dt; }
  if (s.tipo !== 'act4') frear(s);
  const u = w.wou;
  if (semEu(u) && u.ativo && s.tipo !== 'act4' && !s.praga && s.dono !== 'wou' && Math.hypot(u.x - s.x, u.y - s.y) < 150 && (u.x - s.x) * s.vx + (u.y - s.y) * s.vy > 0) {
    // Atacar também é perseguir: o tiro erra e volta para quem estiver mais perto.
    const alvo = solidos.filter(j => j !== u).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    if (alvo) { const a = Math.atan2(alvo.y - s.y, alvo.x - s.x); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.dono = 'wou'; if (s.tipo === 'unha') { s.tipo = undefined; s.vida = 2; } fato(w, 'calamidade', s, 0.4); }
  }
  for (const j of solidos) if (j.id !== s.dono && !(s.feitos || []).includes(j.id) && Math.hypot(s.x - j.x, s.y - j.y) < s.r + j.r) {
    const l = Math.hypot(s.vx, s.vy) || 1;
    if (s.tipo === 'roxo') { golpear(j, s.vx / l, s.vy / l, 1100); s.feitos = [...(s.feitos || []), j.id]; fato(w, 'baque', j); continue; }
    if (s.tipo === 'act4') {
      j.tonto = 0; golpear(j, s.vx / l, s.vy / l, 300); j.roda = 6; // rotação que não termina
      if (j.id === 'gojo') j.infinito = false;
      if (j.id === 'wou') j.ativo = false;
      fato(w, 'girou', j);
      return false;
    }
    if (s.praga) { castigar(w, s, j); return false; }
    golpear(j, s.vx / l, s.vy / l);
    if (s.tipo === 'unha') j.roda = 1.2;
    fato(w, s.tipo ? 'baque' : 'agua', j);
    return false;
  }
  if (s.tipo === 'roxo' || s.tipo === 'act4' || s.tipo === 'unha') {
    if (s.tipo !== 'unha') { // massa imaginária: o que toca deixa de existir. O ACT 4 só perfura.
      const some = o => Math.hypot(o.x - s.x, o.y - s.y) < s.r + o.r * 0.5;
      for (const f of w.fixos) if (some(f)) quebrarFixo(w, f, s.vx, s.vy);
      if (s.tipo === 'roxo') { w.bolas = w.bolas.filter(o => !some(o)); w.carros = w.carros.filter(o => !some(o)); w.cacos = w.cacos.filter(o => !some(o)); }
    }
    if (w.celulas.length) for (let y = s.y - s.r; y <= s.y + s.r + 1; y += Math.min(LOTE / 2, s.r || 1)) for (let x = s.x - s.r; x <= s.x + s.r + 1; x += Math.min(LOTE / 2, s.r || 1)) {
      const i = celulaEm(plantaDe(w.W, w.H), x, y);
      if (i >= 0 && w.celulas[i] > 0) { quebrarCelula(w, i, s.tipo === 'unha' ? 50 : 1e6, s.vx, s.vy); if (s.tipo === 'unha') s.resta -= 60; }
    }
    if (s.tipo === 'unha') for (const o of [...w.bolas, ...w.carros]) if (Math.hypot(o.x - s.x, o.y - s.y) < s.r + o.r) { const f = 9 / massa(o); empurrar(o, s.vx * f, s.vy * f); o.giro = (o.giro || 0) + s.lado * 14; fato(w, 'batida', o); return false; }
  } else {
    if (temPredio(w, s.x, s.y)) { quebrarCelula(w, celulaEm(plantaDe(w.W, w.H), s.x, s.y), s.tipo === 'entulho' ? 60 : 4, s.vx, s.vy); fato(w, s.tipo ? 'baque' : 'agua', s, 0.6); return false; }
    if (w.fixos.some(f => Math.hypot(s.x - f.x, s.y - f.y) < s.r + f.r)) return false;
  }
  const m = s.r + 20;
  return s.x > -m && s.y > -m && s.x < w.W + m && s.y < w.H + m;
}
function girar(s, a) { const c = Math.cos(a), n = Math.sin(a), x = s.vx; s.vx = x * c - s.vy * n; s.vy = x * n + s.vy * c; }

// Carros e bonde na via: param no sinal vermelho, freiam para gente e para quem está na frente.
function andarNaVia(w, c, dt, G) {
  const V = plantaDe(w.W, w.H).vias[c.via], s = ((c.a % V.L) + V.L) % V.L, falta = ((V.parada - s) % V.L + V.L) % V.L, fx = Math.cos(c.ang), fy = Math.sin(c.ang);
  const px = c.x + fx * 58, py = c.y + fy * 58;
  const freia = o => { const dx = px - o.x, dy = py - o.y, l = o.r + 26; return o !== c && dx * dx + dy * dy < l * l && (o.x - c.x) * fx + (o.y - c.y) * fy > 0; };
  const alvo = (faseSemaforo(w.t) === 2 && falta < 90) || w.carros.some(freia) || (c.id !== 'carrinho' && w.pessoas.some(freia)) ? 0 : c.base;
  if (dt > 0) { if (alvo === 0 && c.v > c.base * 0.9 && w.pessoas.some(freia)) fato(w, 'buzina', c); c.v += limitar(alvo - c.v, -900 * dt, 260 * dt); }
  let ds = c.v * dt;
  if (G) { const dx = G.x - c.x, dy = G.y - c.y, g = Math.hypot(dx, dy) - G.r - c.r; if (g < CAMPO && dx * fx + dy * fy > 0) ds = Math.max(0, g) * (1 - Math.exp(-ds / CAMPO)); }
  c.a = (c.a + ds) % V.L;
  const p = posicionar(w, c);
  if ((p.curva || ds > V.q) && centripeta(w, c) > 40) { c.solto = true; c.vx = Math.cos(c.ang) * c.v; c.vy = Math.sin(c.ang) * c.v; c.giro = 6; fato(w, 'batida', c); }
}
function andarSolto(w, c, dt) {
  c.x += c.vx * dt; c.y += c.vy * dt; c.ang += (c.giro || 0) * limitar(dt, -0.1, 0.1);
  const k = Math.exp(-0.9 * Math.max(0, dt)); c.vx *= k; c.vy *= k; c.giro = (c.giro || 0) * k;
  const m = 300; return !(c.x < -m || c.y < -m || c.x > w.W + m || c.y > w.H + m);
}

// Duas versões da mesma coisa. Quando se encostam, a cópia some.
function copiar(w, o, x, y) {
  const n = [...w.bolas, ...w.pessoas, ...w.carros, ...w.ecos].filter(c => c.copia).length;
  if (o.copia || n >= MAX_COPIAS) return false;
  const c = { ...o, id: 'copia' + w.proximoId++, copia: o.id, vida: 11, x, y };
  if (IDS.includes(o.id)) { c.solido = true; c.tonto = 0; w.ecos.push(c); }
  else if (w.bolas.includes(o)) w.bolas.push(c);
  else if (w.pessoas.includes(o)) w.pessoas.push(c);
  else if (w.carros.includes(o)) { c.solto = true; c.vx = c.vy = 0; w.carros.push(c); }
  else return false;
  w.brilhos.push({ x, y, t: w.t });
  return true;
}
function gastarCopias(w, dt) {
  const fim = [];
  const vive = c => {
    if (!c.copia) return true;
    c.vida -= dt;
    const o = moveis(w).find(m => m.id === c.copia);
    const encostou = o && o.solido !== false && Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + 3;
    if (c.paralela && o && !encostou) { // as duas versões se atraem
      const d = Math.hypot(o.x - c.x, o.y - c.y) || 1, a = 260 * dt; c.vx += (o.x - c.x) / d * a; c.vy += (o.y - c.y) / d * a;
    }
    if (c.vida > 0 && !encostou) return true;
    if (c.paralela && encostou) { fim.push([o, c]); return false; }
    w.brilhos.push({ x: c.x, y: c.y, t: w.t });
    return false;
  };
  w.bolas = w.bolas.filter(vive); w.pessoas = w.pessoas.filter(vive); w.ecos = w.ecos.filter(vive); w.carros = w.carros.filter(vive);
  // Mesma coisa de duas dimensões no mesmo lugar: as duas se destroem.
  for (const [o, c] of fim) {
    if (o.golpes !== undefined) { const d = Math.hypot(o.x - c.x, o.y - c.y) || 1; golpear(o, (o.x - c.x) / d, (o.y - c.y) / d, 900); }
    else for (const k of ['bolas', 'pessoas', 'carros']) w[k] = w[k].filter(x => x !== o);
    explodirEm(w, (o.x + c.x) / 2, (o.y + c.y) / 2, 260, 700, 170, o);
    w.massaPerdida = (w.massaPerdida || 0) + massa(o) + massa(c);
    fato(w, 'aniquilar', o);
  }
  w.brilhos = w.brilhos.filter(b => w.t - b.t < 0.6 && b.t <= w.t);
}

// Empurrão para fora de um ponto, que enfraquece com a distância.
function explodirEm(w, x, y, raio, forca, E, menos) {
  for (const o of [...stands(w), ...veiculos(w), ...w.bolas, ...w.pessoas, ...w.tiros, ...w.cacos]) {
    if (o === menos || o.id === 'gojo' || o.tipo === 'act4' || o.solido === false) continue;
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, k = 1 - d / raio;
    if (k <= 0) continue;
    if (o.golpes !== undefined) golpear(o, dx / d, dy / d, forca * (0.3 + 0.7 * k)); else empurrar(o, dx / d * forca * k, dy / d * forca * k);
    if (o.confusa !== undefined) o.confusa = 1.2;
  }
  estrondo(w, x, y, raio * 0.8, E);
}

// Avança o mundo um passo. `dirs` tem a direção de cada Stand; null deixa passear.
// Cada coisa pode ter o próprio `ritmo`: 0 parada, 1 normal, negativo ao contrário.
function passo(w, dirs) {
  const dtDe = o => DT * (o.ritmo ?? 1);
  w.t += dtDe(w);
  for (const o of moveis(w)) o.tau = (o.tau || 0) + dtDe(o); // tempo próprio de cada coisa
  gastarCopias(w, DT);
  if (w.t > SECULO && (w.fixos.length || w.celulas.length || w.canhoes.length)) { w.fixos = []; w.canhoes = []; w.celulas = []; } // nada resiste a um século
  const G = semEu(w.gojo) && w.gojo.infinito ? w.gojo : null, antes = new Map();
  if (G) for (const o of [...moveis(w), ...w.cacos]) antes.set(o, [o.x - G.x, o.y - G.y]);
  const frear = o => { if (G) zeno(G, o, antes.get(o)); };
  if (w.campos.length) puxarCampos(w, [...moveis(w), ...w.cacos]);

  const obstaculos = [...w.fixos, ...w.canhoes], todos = stands(w);
  for (const j of G ? [G, ...todos.filter(s => s !== G)] : todos) {
    const dt = dtDe(j);
    j.tonto = Math.max(0, j.tonto - dt);
    if (j.roda > 0) { j.roda = Math.max(0, j.roda - Math.abs(dt)); j.tonto = Math.max(j.tonto, 0.1); }
    mover(j, dirs[j.id] || passear(w, j, dt), dt, w.W, w.H);
    frear(j);
    if (j.solido) { for (const f of obstaculos) separar(j, f); baterCidade(w, j); }
  }
  const solidos = todos.filter(j => j.solido);
  for (let i = 0; i < solidos.length; i++) for (let k = i + 1; k < solidos.length; k++) separar(solidos[k], solidos[i]);

  for (const c of [w.carrinho, ...w.carros]) {
    if (c.fora) continue;
    const dt = dtDe(c);
    guiarPraga(w, c, dt);
    if (!c.solto) { andarNaVia(w, c, dt, G); if (G && Math.hypot(c.x - G.x, c.y - G.y) < c.r + G.r + 1) { frear(c); empurrar(c, 61, 0); } continue; }
    const fica = andarSolto(w, c, dt);
    frear(c);
    for (const f of w.fixos) { const n = separar(c, f), E = massa(c) * (Math.hypot(c.vx, c.vy) / METRO) ** 2 / 2; if (n) { if (E > f.vida) quebrarFixo(w, f, c.vx, c.vy); else rebater(c, n); } }
    baterCidade(w, c, 0.35);
    dentroDoMapa(w, c, true);
    if (!fica) { c.fora = true; c.x = c.y = -9999; c.vx = c.vy = 0; }
  }
  w.carros = w.carros.filter(c => !c.fora);
  const rodas = veiculos(w);
  for (let i = 0; i < rodas.length; i++) for (let k = i + 1; k < rodas.length; k++) {
    const a = rodas[i], b = rodas[k];
    if (!a.solto && !b.solto || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1.5 * (a.r + b.r) || Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r) continue;
    const [x, y] = a.solto ? [a, b] : [b, a], v = Math.hypot(x.vx, x.vy);
    if (v > 150) { empurrar(y, x.vx * 0.5, x.vy * 0.5); fato(w, 'batida', y); }
    const n = separar(x, y); if (n && y.solto) chocar(x, y, n); else if (n) rebater(x, n);
  }

  for (const b of w.bolas) {
    const dt = dtDe(b), v = Math.hypot(b.vx, b.vy) || 1, nv = v + (b.base - v) * Math.min(1, Math.abs(dt));
    if (b.praga) guiarPraga(w, b, dt); else { b.vx *= nv / v; b.vy *= nv / v; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    frear(b);
    for (const f of obstaculos) { const n = separar(b, f); if (n) rebater(b, n); }
    for (const c of rodas) { const n = separar(b, c); if (n) rebater(b, n); }
    for (const j of solidos) { const n = separar(b, j); if (n && !castigar(w, b, j)) rebater(b, n, j.vx, j.vy); }
    baterCidade(w, b, 1);
    dentroDoMapa(w, b, true);
  }
  w.bolas = w.bolas.filter(b => b.x > -300 && b.y > -300 && b.x < w.W + 300 && b.y < w.H + 300);
  for (let i = 0; i < w.bolas.length; i++) for (let k = i + 1; k < w.bolas.length; k++) {
    const a = w.bolas[i], b = w.bolas[k], n = separar(a, b);
    if (!n) continue;
    chocar(a, b, n);
    dentroDoMapa(w, a, w.paredes.some(d => d >= 1));
  }

  for (const p of w.pessoas) {
    const dt = dtDe(p), dx = p.dx - p.x, dy = p.dy - p.y, d = Math.hypot(dx, dy), x0 = p.x, y0 = p.y, k = Math.exp(-3 * Math.abs(dt));
    p.confusa = Math.max(0, p.confusa - dt);
    p.prazo -= dt;
    if (d < 6 || p.prazo < 0) { p.espera -= dt; if (p.espera < 0) novoDestino(w, p); }
    else if (!p.confusa) { p.x += dx / d * 62 * dt; p.y += dy / d * 62 * dt; }
    // Empurrões somam ao passo e se perdem com o atrito.
    p.x += limitar(p.vx * dt, -200, 200); p.y += limitar(p.vy * dt, -200, 200); p.vx *= k; p.vy *= k;
    frear(p);
    const j = maisPerto(w, p, todos), perto = Math.abs(j.x - p.x) + Math.abs(j.y - p.y) < 340;
    if (dt) p.olhar = perto ? Math.atan2(j.y - p.y, j.x - p.x) : Math.atan2(dy, dx);
    for (const f of obstaculos) separar(p, f);
    for (const c of rodas) if (separar(p, c)) { if (c.praga) castigar(w, c, p); else if (c.solto && Math.hypot(c.vx, c.vy) > 200) { p.vx = c.vx * 0.5; p.vy = c.vy * 0.5; p.confusa = 1.2; } }
    for (const s of solidos) separar(p, s);
    baterCidade(w, p);
    dentroDoMapa(w, p);
    if (Math.abs(p.x - x0) + Math.abs(p.y - y0) > 200) { p.x = limitar(p.x, p.r, w.W - p.r); p.y = limitar(p.y, p.r, w.H - p.r); }
  }

  for (const k of w.canhoes) {
    const dk = Math.max(0, dtDe(k)), mira = maisPerto(w, k, todos), quer = Math.atan2(mira.y - k.y, mira.x - k.x);
    const dif = Math.atan2(Math.sin(quer - k.ang), Math.cos(quer - k.ang));
    k.ang += limitar(dif, -2.6 * dk, 2.6 * dk);
    if (Math.hypot(mira.x - k.x, mira.y - k.y) > 700) { k.recarga = Math.max(k.recarga, 0.6); continue; }
    k.recarga -= dk;
    if (k.recarga <= 0) {
      k.recarga = Math.max(0, k.recarga + 2.6);
      const cx = Math.cos(k.ang), cy = Math.sin(k.ang);
      w.tiros.push({ id: 'tiro' + w.proximoId++, x: k.x + cx * (k.r + 12), y: k.y + cy * (k.r + 12), vx: cx * 330, vy: cy * 330, r: 8 });
    }
  }
  w.tiros = w.tiros.filter(s => passoTiro(w, s, dtDe(s), solidos, frear));
  calamidade(w, vivos(w));

  for (const j of solidos) {
    for (const c of rodas) {
      const n = separar(j, c);
      if (n && !castigar(w, c, j)) { if (!c.solto || Math.hypot(c.vx, c.vy) > 150) { if (golpear(j, n.x, n.y)) fato(w, 'batida', j); } }
    }
    const u = w.wou;
    if (j !== u && semEu(u) && u.ativo && u.solido && Math.hypot(j.x - u.x, j.y - u.y) < j.r + u.r + 2) { const n = separar(j, { ...u, r: u.r + 2 }); if (n && golpear(j, n.x, n.y, 700)) fato(w, 'calamidade', j); }
    baterCidade(w, j);
    dentroDoMapa(w, j);
  }
  if (w.cacos.length) {
    for (const o of w.cacos) { const dt = dtDe(o), k = Math.exp(-2.4 * Math.max(0, dt)); o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= k; o.vy *= k; o.vida -= Math.max(0, dt); frear(o); }
    w.cacos = w.cacos.filter(o => o.vida > 0);
  }
}

// Tempo parado: só o The World anda, e o relógio do mundo não avança. Ele pode
// empurrar as coisas; o impulso fica guardado nelas até o tempo voltar.
function passoParado(w, dir) {
  const d = w.dio, G = semEu(w.gojo) && w.gojo.infinito ? w.gojo : null, rel = o => G && [o.x - G.x, o.y - G.y];
  // Rotação infinita não obedece nem ao tempo parado.
  w.tiros = w.tiros.filter(s => s.tipo !== 'act4' || passoTiro(w, s, DT, stands(w).filter(j => j.solido), () => {}));
  const r0 = rel(d);
  d.tonto = Math.max(0, d.tonto - DT);
  mover(d, dir || passear(w, d, DT), DT, w.W, w.H);
  if (G) zeno(G, d, r0); // o espaço continua dividido, mesmo sem tempo
  for (const f of [...w.fixos, ...w.canhoes, ...veiculos(w)]) separar(d, f);
  baterCidade(w, d);
  calamidade(w, [d]);
  const tocar = (o, forca) => {
    const r1 = rel(o), n = separar(o, d);
    if (!n) return null;
    if (G) zeno(G, o, r1);
    baterCidade(w, o);
    dentroDoMapa(w, o);
    if (forca) {
      const dx = n.x * forca - o.vx, dy = n.y * forca - o.vy;
      w.guardado = (w.guardado || 0) + massa(o) * Math.hypot(dx, dy) / METRO;
      o.vx += dx; o.vy += dy;
    }
    separar(d, o);
    return n;
  };
  for (const b of w.bolas) tocar(b, 300);
  for (const s of w.tiros) if (s.tipo !== 'act4') tocar(s, 330);
  for (const p of w.pessoas) tocar(p);
  for (const j of stands(w)) if (j !== d && j.solido) { const n = tocar(j); if (n) golpear(j, n.x, n.y); }
  dentroDoMapa(w, d);
}

// ---------- previsão ----------
// Copia o mundo e deixa a cópia correr na frente. rastros[id].pontos[k] é a
// posição no passo i0 + k.
function prever(w, dirs, segundos) {
  const v = comecarVisao(w, dirs, segundos);
  while (!v.avancar(60));
  return v.p;
}
// O mesmo cálculo, em fatias: a tela pede um pouco por quadro para não engasgar.
function comecarVisao(w, dirs, segundos) {
  const f = clonar(w), rastros = {}, golpes = f.jogador.golpes, n = Math.round(segundos / DT);
  delete f.visto;
  f.fatos = [];
  for (const o of [f, ...f.canhoes, ...f.cacos, ...moveis(f)]) { delete o.ritmo; delete o.mult; }
  const p = { de: w.t, T: w.t + n * DT, n, rastros, impacto: null, fim: f }, v = { p, i: 0 };
  v.avancar = quantos => {
    for (; quantos-- && v.i <= n; v.i++) {
      if (v.i) passo(f, dirs);
      if (!p.impacto && f.jogador.golpes > golpes) p.impacto = { x: f.jogador.x, y: f.jogador.y, vx: f.jogador.vx, vy: f.jogador.vy, t: p.de + v.i * DT };
      for (const o of moveis(f)) (rastros[o.id] ||= { r: o.r, i0: v.i, pontos: [] }).pontos.push([o.x, o.y]);
    }
    return v.i > n;
  };
  return v;
}

const visaoAtiva = e => e.profecias.find(p => !p.cumprida);

// Regra do Epitaph: o que foi visto SEMPRE acontece. A visão é selada, e o
// destino puxa cada coisa para o lugar visto conforme a hora chega.
// Se o Mandom desfez o passado da visão, puxar não basta: ela se cumpre com uma cópia.
function cumprirDestino(e) {
  const w = e.mundo;
  for (const p of e.profecias) {
    if (p.cumprida || w.t < p.de) continue;
    const i = Math.min(p.n, Math.round((w.t - p.de) / DT)), u = i / p.n, fim = w.t >= p.T - 1e-6;
    if (e.ger.ativo) p.negada = true;
    if (p.negada) {
      // Requiem: a visão acontece, mas numa realidade que ninguém daqui alcança.
      if (!fim) continue;
      p.cumprida = true;
      e.outra = { mundo: p.fim, resta: 4 };
      e.zeros++;
      const q = p.rastros.jogador?.pontos[0], j = w.jogador;
      if (q && j.solido) { j.x = q[0]; j.y = q[1]; j.vx = j.vy = 0; j.tonto = 0; }
      e.eventos.push({ tipo: 'inalcancavel' });
      continue;
    }
    if (p.impacto && !p.impacto.feito && w.t >= p.impacto.t - 1e-6) {
      const q = p.impacto, j = w.jogador;
      q.feito = true;
      if (!j.solido) e.eventos.push({ tipo: 'driblado' });
      else if (!(j.tonto > 0)) {
        if (p.refeita) { if (copiar(w, j, q.x, q.y)) { const c = w.ecos[w.ecos.length - 1]; c.vx = q.vx; c.vy = q.vy; c.tonto = 0.5; e.eventos.push({ tipo: 'copia' }); } }
        else { const d = Math.hypot(q.vx, q.vy) || 1; golpear(j, q.vx / d, q.vy / d); w.brilhos.push({ x: j.x, y: j.y, t: w.t }); }
      }
    }
    if (!p.refeita || fim) for (const o of moveis(w)) {
      const r = p.rastros[o.id], q = r?.pontos[i - r.i0];
      if (!q || o.solto) continue;
      const dx = q[0] - o.x, dy = q[1] - o.y, d = Math.hypot(dx, dy);
      if (d < 0.01) continue;
      if (!p.refeita) { const k = fim ? 1 : u ** 6 * 0.3; o.x += dx * k; o.y += dy * k; }
      else if (d > 60 && o.solido !== false && copiar(w, o, q[0], q[1])) {
        e.fratura = Math.min(0.95, e.fratura + 0.08);
        e.eventos.push({ tipo: 'copia' });
      }
    }
    if (fim) p.cumprida = true;
  }
}

// ---------- experimento ----------
function criarExperimento(W, H) {
  const e = {
    mundo: criarMundo(W, H), escolhido: 'jogador', semente: 77,
    regra: 'paradoxo', // King Crimson x The World: paradoxo, primeiro, jogador ou dio
    prevendo: false, alcance: 3, profecias: [],
    real: null, resta: 0, destino: null, recarga: 0, cortes: [],
    parado: 0, recargaParar: 0, pausas: [],
    carga: { dio: 0, mandom: 0, kq: 0 }, duracaoParar: 5,
    recargaVoltar: 0, voltas: 0, semOrigem: false, historia: [],
    ceu: { ativo: false, ritmo: 1 }, passos: 0,
    ger: { ativo: false, prazo: ZERAR }, zeros: 0, outra: null, eterno: null,
    bomba: null, loops: 0, laco: false, relogio: 0, ultimaExplosao: -9, inicio: '',
    fratura: 0, conflitos: [], eventos: [],
    memoria: null, vivido: { jogador: 0, dio: 0, mandom: 0, ceu: 0, ger: 0, kq: 0, d4c: 0, tusk: 0, wou: 0, gojo: 0, outros: 0 },
    sonho: null, fatias: 0, paralelo: null, dims: 0, espera: {}, salto: false,
  };
  e.inicio = JSON.stringify(e.mundo);
  gravar(e);
  return e;
}

const acelerado = e => e.ceu.ritmo > 1.05;
const impasse = e => !!e.real && e.parado > 0 && e.regra === 'paradoxo';

// Quem consegue agir por vontade própria agora. O Requiem age em qualquer tempo.
function livres(e) {
  if (!e.real && !(e.parado > 0)) return IDS;
  const l = impasse(e) ? ['jogador', 'dio'] : e.real && (!(e.parado > 0) || e.regra !== 'dio') ? ['jogador'] : ['dio'];
  if (e.parado > 0 && acelerado(e)) l.push('ceu');
  if (e.paralelo) l.push('d4c'); // em outra dimensão, este tempo não alcança
  if (e.ger.ativo) l.push('ger');
  return l;
}
const controlado = e => { const l = livres(e); return l.includes(e.escolhido) ? e.escolhido : l[0]; };
function trocar(e) { const l = livres(e); e.escolhido = l[(l.indexOf(controlado(e)) + 1) % l.length]; }

function direcoes(e, dir) {
  const d = { ...Object.fromEntries(IDS.map(i => [i, null])), ...(e.real ? e.destino : {}) }, c = controlado(e);
  for (const id of livres(e)) if (!(e.real && id === 'jogador')) d[id] = id === c && !(e.salto && !dir.x && !dir.y) ? { x: dir.x, y: dir.y } : null;
  return d;
}
const lembrar = e => { if (!e.memoria) { e.memoria = clonar(e.mundo); e.passado = e.historia.slice(); } };
function esquecer(e) {
  if (e.real || e.parado > 0) return;
  e.memoria = e.passado = null;
  e.semOrigem = false;
  for (const p of e.mundo.pessoas) p.confusa = 1.8;
}

// King Crimson. O corpo "destinado" segue no mundo com o último movimento, e a
// bolinha de verdade (`real`) sai da simulação: nada a toca, ela não toca em nada.
function apagarTempo(e, dir, segundos) {
  if (e.real || e.recarga > 0) return false;
  if (e.parado > 0 && (e.regra === 'primeiro' || e.regra === 'dio')) return false;
  const j = e.mundo.jogador, destino = direcoes(e, dir);
  lembrar(e);
  e.real = { ...j, tonto: 0, ox: j.x, oy: j.y };
  e.destino = destino;
  j.solido = false;
  e.resta = segundos;
  e.cortes = [...e.cortes.slice(-11), { de: e.mundo.t, ate: e.mundo.t, dur: 0 }];
  if (e.parado > 0 && e.regra === 'jogador') soltarTempo(e); // o tempo parado é apagado junto
  return true;
}

function devolverTempo(e) {
  if (!e.real) return;
  const { x, y, vx, vy } = e.real;
  Object.assign(e.mundo.jogador, { x, y, vx, vy, tonto: 0, solido: true });
  desentalar(e.mundo, e.mundo.jogador);
  e.real = e.destino = null;
  e.resta = 0;
  e.recarga = RECARGA;
  // Apagar o tempo é o único jeito de escapar do que foi previsto.
  for (const p of e.profecias) if (!p.cumprida) { delete p.rastros.jogador; if (!p.impacto?.feito) p.impacto = null; }
  if (e.parado > 0 && e.regra === 'jogador') soltarTempo(e);
  esquecer(e);
}

// The World leva 1 segundo para ativar.
function prepararParar(e, segundos) {
  if (e.parado > 0 || e.recargaParar > 0 || e.carga.dio > 0) return false;
  e.duracaoParar = segundos;
  e.carga.dio = ATIVACAO;
  return true;
}
function pararTempo(e, segundos) {
  if (e.parado > 0) return false;
  lembrar(e);
  e.parado = segundos;
  e.mundo.guardado = 0;
  e.pausas = [...e.pausas.slice(-11), { em: e.mundo.t, dur: 0 }];
  e.eventos.push({ tipo: 'parou' });
  return true;
}
function soltarTempo(e) {
  if (!(e.parado > 0)) return;
  e.parado = 0;
  e.recargaParar = RECARGA;
  esquecer(e);
}

// Mandom leva 1 segundo para ajeitar o relógio e volta exatamente 6.
function prepararVoltar(e) {
  if (e.recargaVoltar > 0 || e.carga.mandom > 0) return false;
  e.carga.mandom = ATIVACAO;
  return true;
}
function gravar(e) {
  const h = e.historia, t = e.mundo.t;
  h.push({ t, s: JSON.stringify(e.mundo) });
  while (h[1] && h[1].t <= t - VOLTA + 1e-6) h.shift();
}
// Quem está usando um poder agora está fora do tempo e não volta junto.
function foraDoTempo(e, m) {
  const w = e.mundo;
  if (e.parado > 0) m.dio = w.dio;
  if (e.ceu.ativo) m.ceu = w.ceu;
  if (e.ger.ativo) m.ger = w.ger;
  m.jogador.solido = !e.real;
  m.brilhos = []; m.fatos = [];
  acertarD4c(e, m);
}
// Quem está em outra dimensão não é alcançado pelo que muda nesta.
function acertarD4c(e, m) {
  if (e.paralelo) m.d4c = e.mundo.d4c;
  else if (m.d4c.longe) Object.assign(m.d4c, { longe: false, solido: true });
}
function passadoDesfeito(e) {
  const t = e.mundo.t;
  if (e.real) { const c = e.cortes[e.cortes.length - 1]; if (t < c.de) { c.de = t; e.semOrigem = true; } }
  if (e.parado > 0) e.semOrigem = true;
  // As visões não são desfeitas: o que foi visto ainda precisa acontecer.
  for (const p of e.profecias) if (p.T > t && !p.negada) { p.refeita = true; p.cumprida = false; if (p.impacto) p.impacto.feito = false; }
}
function voltarNoTempo(e) {
  const w = e.mundo, h = e.historia, alvo = w.t - VOLTA + 1e-6;
  let i = h.length - 1;
  while (i >= 0 && h[i].t > alvo) i--;
  if (w.t - VOLTA === w.t) { e.eventos.push({ tipo: 'inutil' }); e.recargaVoltar = VOLTA; return false; } // número grande demais para sentir 6 s
  if (i < 0) { e.eventos.push({ tipo: 'cedo' }); return false; }
  const trilha = {};
  for (let k = h.length - 1; k >= i; k -= 8) for (const o of moveis(JSON.parse(h[k].s))) (trilha[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });

  const m = JSON.parse(h[i].s);
  if (h[i].t < alvo - 0.5) m.t = w.t - VOLTA; // acelerado demais: não há registro no meio
  foraDoTempo(e, m);
  const antes = energia(w);
  // Todo mundo lembra dos 6 segundos, então quem é vivo muda de ideia. Objetos repetem tudo.
  m.semente = (m.semente + ++e.voltas * 7919) >>> 0;
  for (const p of vivos(m)) novoDestino(m, p);
  for (const p of m.pessoas) p.confusa = 1.2;
  e.mundo = m;
  e.deltaK = energia(m) - antes;
  e.historia = h.slice(0, i + 1);
  passadoDesfeito(e);
  e.recargaVoltar = VOLTA;
  e.eventos.push({ tipo: 'volta', trilha });
  return true;
}

// Made in Heaven: o ritmo dobra a cada 1,6 s, sem limite. Objetos aceleram, seres vivos não.
function alternarCeu(e) { e.ceu.ativo = !e.ceu.ativo; }

// Gold Experience Requiem: enquanto ativo, leva a zero uma ação de cada vez.
function alternarZero(e) { e.ger.ativo = !e.ger.ativo; e.ger.prazo = ZERAR; if (!e.ger.ativo) e.eterno = null; }

function zerarAcao(e) {
  if (e.real || e.parado > 0) {
    // O mundo volta ao instante em que a ação começou, como se ela não tivesse existido.
    const m = clonar(e.memoria);
    m.ger = e.mundo.ger;
    m.jogador.solido = true;
    m.brilhos = []; m.fatos = [];
    acertarD4c(e, m);
    e.mundo = m;
    e.historia = e.passado || [];
    if (e.real) { e.cortes.pop(); e.recarga = RECARGA; }
    if (e.parado > 0) { e.pausas.pop(); e.recargaParar = RECARGA; }
    e.real = e.destino = null; e.resta = e.parado = 0;
    esquecer(e);
  } else if (e.ceu.ativo) e.ceu.ativo = false;
  else if (e.paralelo) { const { ox, oy } = e.paralelo; Object.assign(e.paralelo.mundo.d4c, { x: ox, y: oy }); voltarDaDimensao(e); }
  else if (e.mundo.gojo.infinito) e.mundo.gojo.infinito = false;
  else e.mundo.wou.ativo = false;
  e.zeros++;
  e.eventos.push({ tipo: 'zerou' });
}
function agirZero(e) {
  if (!e.ger.ativo || e.eterno) return;
  if (!e.real && !(e.parado > 0) && !e.ceu.ativo && !e.paralelo && !e.mundo.gojo.infinito && !e.mundo.wou.ativo) { e.ger.prazo = ZERAR; return; }
  if ((e.ger.prazo -= DT) <= 0) { e.ger.prazo = ZERAR; zerarAcao(e); }
}

// Killer Queen: Bites the Dust. Explode o tempo e tudo volta ao início. A bomba
// continua armada: quando chega a mesma hora, explode de novo.
function alternarBomba(e) {
  if (e.bomba || e.carga.kq > 0) { e.bomba = null; e.carga.kq = 0; e.laco = false; e.eterno = null; return; }
  e.carga.kq = ATIVACAO;
}
function explodir(e) {
  const w = e.mundo, x = w.kq.x, y = w.kq.y, t = w.t, m = JSON.parse(e.inicio);
  e.bomba ||= { t };
  e.laco = e.relogio - e.ultimaExplosao < 0.5; // o laço ficou curto demais para existir
  e.ultimaExplosao = e.relogio;
  e.loops++;
  e.eventos.push({ tipo: 'explosao', x, y });
  // O Requiem zera a volta, e a volta zera o Requiem: nenhum dos dois termina.
  if (e.ger.ativo) e.eterno ||= { outro: JSON.stringify(w), periodo: 1.2, prazo: 1.2 };
  foraDoTempo(e, m);
  e.mundo = m;
  e.historia = [];
  // Só quem está fora do tempo guarda o que viveu. Para o resto, nunca aconteceu.
  const l = livres(e);
  for (const k in e.vivido) if (!(l.length < IDS.length && l.includes(k)) && !(k === 'ger' && e.ger.ativo)) e.vivido[k] = 0;
  passadoDesfeito(e);
  gravar(e);
}
function oscilar(e) {
  const o = e.eterno;
  if (!o || (o.prazo -= DT) > 0) return;
  const m = JSON.parse(o.outro);
  o.outro = JSON.stringify(e.mundo);
  foraDoTempo(e, m);
  e.mundo = m;
  e.historia = [];
  gravar(e);
  o.prazo = o.periodo = Math.max(0.35, o.periodo * 0.8);
}

// ---------- espaço ----------
// Para onde um Stand aponta: o próprio movimento ou, parado, o rival mais perto.
function mirar(w, s, longe = 900) {
  const v = Math.hypot(s.vx, s.vy), rivais = stands(w).filter(o => o !== s && o.solido && o.copia !== s.id).map(o => [Math.hypot(o.x - s.x, o.y - s.y), o]).filter(q => q[0] < longe).sort((a, b) => a[0] - b[0]);
  const frente = v > 40 ? rivais.filter(([d, o]) => ((o.x - s.x) * s.vx + (o.y - s.y) * s.vy) / d / v > 0.6) : rivais, alvo = frente[0]?.[1];
  const a = alvo ? Math.atan2(alvo.y - s.y, alvo.x - s.x) : v > 40 ? Math.atan2(s.vy, s.vx) : 0;
  return { alvo, a, x: Math.cos(a), y: Math.sin(a) };
}
// Só age quem está solto no tempo e com o golpe pronto.
function podeUsar(e, id, golpe, espera) {
  if (!livres(e).includes(id) || !semEu(e.mundo[id]) && id !== 'd4c' || e.mundo[id].roda > 0) { e.eventos.push({ tipo: 'preso', id }); return false; }
  if (e.espera[golpe] > 0) return false;
  if (espera) e.espera[golpe] = espera;
  return true;
}

// D4C: entra numa dimensão vizinha, onde a mesma cidade seguiu outro caminho.
function atravessar(e) {
  if (e.paralelo) return voltarDaDimensao(e);
  if (!podeUsar(e, 'd4c', 'atravessar', 0.5)) return false;
  const w = e.mundo, m = clonar(w);
  e.dims++;
  m.semente = (m.semente + e.dims * 7919 + 13) >>> 0;
  m.cor = e.dims % 3;
  Object.assign(m, { tiros: [], campos: [], cacos: [], fatos: [], brilhos: [], ecos: [] });
  for (const o of [m, ...m.canhoes, ...moveis(m)]) { delete o.ritmo; delete o.mult; delete o.praga; }
  delete m.visto;
  m.gojo.infinito = m.wou.ativo = false; m.jogador.solido = true;
  m.celulas = m.celulas.map(c => { const q = sorteio(m); return q < 0.16 ? 0 : q < 0.5 ? RESISTE : c; });
  for (const o of [...m.pessoas, ...m.bolas, ...stands(m)]) if (o.id !== 'd4c') { if (sorteio(m) < 0.7) [o.x, o.y] = lugarLivre(m); novoDestino(m, o); }
  e.paralelo = { mundo: m, ox: w.d4c.x, oy: w.d4c.y };
  w.d4c.longe = true; w.d4c.solido = false;
  desentalar(m, m.d4c);
  e.eventos.push({ tipo: 'atravessou' });
  return true;
}
function voltarDaDimensao(e) {
  const { x, y, vx, vy } = e.paralelo.mundo.d4c, d = e.mundo.d4c;
  Object.assign(d, { x, y, vx, vy, longe: false, solido: true });
  e.paralelo = null;
  desentalar(e.mundo, d);
  e.mundo.brilhos.push({ x: d.x, y: d.y, t: e.mundo.t });
  e.eventos.push({ tipo: 'atravessou' });
  return true;
}
// D4C: traz a outra versão de quem estiver mais perto. Se as duas se tocarem, somem juntas.
function trazerVizinho(e) {
  const w = e.mundo, d = w.d4c;
  if (e.paralelo || !podeUsar(e, 'd4c', 'vizinho', 1)) return false;
  const o = [...w.bolas, ...w.pessoas, ...w.carros, ...stands(w)].filter(q => q !== d && !q.copia && q.solido !== false).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
  if (!o) return false;
  const l = Math.hypot(d.x - o.x, d.y - o.y) || 1, s = Math.max(150, l + 60), x = limitar(o.x + (d.x - o.x) / l * s, 40, w.W - 40), y = limitar(o.y + (d.y - o.y) / l * s, 40, w.H - 40);
  if (!copiar(w, o, x, y)) return false;
  const c = moveis(w).find(q => q.id === 'copia' + (w.proximoId - 1));
  c.paralela = true;
  desentalar(w, c);
  fato(w, 'vizinho', c);
  return true;
}

// Tusk: a unha sai de lado e entra em espiral áurea até o alvo.
// Numa espiral r = a·e^(bθ), o caminho até o centro é r·√(1+b²)/b e o ângulo com o raio é atan(1/b).
function atirarUnha(e) {
  const w = e.mundo, s = w.tusk;
  if (!podeUsar(e, 'tusk', 'unha', 0.45)) return false;
  const m = mirar(w, s), d = m.alvo ? Math.hypot(m.alvo.x - s.x, m.alvo.y - s.y) : 420, lado = w.proximoId % 2 ? 1 : -1, a = m.a - lado * Math.atan(1 / B_OURO), v = 900;
  w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'unha', dono: 'tusk', x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, lado, resta: d * Math.sqrt(1 + B_OURO ** 2) / B_OURO });
  fato(w, 'unha', s);
  return true;
}
// ACT 4: rotação infinita. Atravessa prédio, Infinito, tempo parado e dimensão.
function atirarAct4(e) {
  const w = e.mundo, s = w.tusk;
  if (!podeUsar(e, 'tusk', 'act4', 6)) return false;
  const m = mirar(w, s, 1e9);
  w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'act4', dono: 'tusk', alvo: m.alvo?.id, x: s.x + m.x * 34, y: s.y + m.y * 34, vx: m.x * 560, vy: m.y * 560, r: 16, vida: 7 });
  fato(w, 'act4', s);
  return true;
}

function alternarCalamidade(e) { const u = e.mundo.wou; if (!u.ativo && !podeUsar(e, 'wou')) return; u.ativo = !u.ativo; if (!u.ativo) for (const p of vivos(e.mundo)) delete p.azar; }
function alternarInfinito(e) {
  const w = e.mundo, G = w.gojo;
  if (!G.infinito && !podeUsar(e, 'gojo')) return;
  G.infinito = !G.infinito;
  if (G.infinito) fato(w, 'infinito', G);
}
function lancarAzul(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'azul', 5)) return false;
  const m = mirar(w, G);
  w.campos.push({ x: limitar(G.x + m.x * 300, 40, w.W - 40), y: limitar(G.y + m.y * 300, 40, w.H - 40), vida: 3 });
  fato(w, 'azul', G);
  return true;
}
function lancarVermelho(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'vermelho', 3)) return false;
  const m = mirar(w, G), x = G.x + m.x * 90, y = G.y + m.y * 90;
  explodirEm(w, x, y, 460, 1500, 240, G);
  w.brilhos.push({ x, y, t: w.t, vermelho: true });
  fato(w, 'vermelho', { x, y });
  return true;
}
// Roxo: Azul e Vermelho juntos. O que toca é apagado.
function lancarRoxo(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'roxo', 8)) return false;
  const m = mirar(w, G);
  w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'roxo', dono: 'gojo', x: G.x + m.x * 80, y: G.y + m.y * 80, vx: m.x * 760, vy: m.y * 760, r: 62, vida: 2.6 });
  fato(w, 'roxo', G);
  return true;
}

// Visão de quem está na rua: tempo apagado ou parado não existe para eles. O experimento
// calcula tudo de uma vez e só mostra o resultado, então quem usou o poder parece teleportar.
function saltar(e, dir) {
  let n = 0;
  e.salto = true;
  while ((e.real || e.parado > 0) && n++ < 1800) avancar(e, dir);
  e.salto = false;
  return n;
}

function ligarTodos(e, dir, apagado, parado) {
  e.prevendo = true;
  if (!e.mundo.gojo.infinito) alternarInfinito(e);
  if (!e.mundo.wou.ativo) alternarCalamidade(e);
  atirarUnha(e); atirarAct4(e); lancarAzul(e);
  if (!e.paralelo) atravessar(e);
  apagarTempo(e, dir, apagado);
  prepararParar(e, parado);
  prepararVoltar(e);
  e.ceu.ativo = true;
  if (!e.ger.ativo) alternarZero(e);
  if (!e.bomba && !e.carga.kq) alternarBomba(e);
}

// ---------- medidas ----------
// A velocidade que se vê é v·ritmo: por isso a energia deixa de se conservar num paradoxo.
const corpos = w => [...w.bolas, ...w.tiros, ...stands(w), ...veiculos(w).filter(c => c.solto)];
const energia = w => corpos(w).reduce((s, o) => s + massa(o) * ((o.vx * (o.ritmo ?? 1)) ** 2 + (o.vy * (o.ritmo ?? 1)) ** 2) / 2 / METRO ** 2, 0);
const passosPor = e => e.parado > 0 ? 1 : e.salto ? Math.min(6, e.ceu.ritmo / 3) : Math.min(SUBPASSOS, e.ceu.ritmo); // passos por quadro
const taxaFratura = e => Math.min(0.3, e.conflitos.length * 0.21);

function medir(e) {
  const w = e.mundo, cs = corpos(w), parouTudo = e.parado > 0 && !e.conflitos.length;
  const soma = k => cs.reduce((s, o) => s + massa(o) * o[k] * (o.ritmo ?? 1), 0) / METRO;
  const tau = moveis(w).filter(o => !o.id.startsWith('tiro') && !o.copia).map(o => o.tau || 0), med = tau.reduce((a, b) => a + b, 0) / tau.length;
  const p = visaoAtiva(e), q = p?.rastros.jogador, i = p ? Math.min(p.n, Math.round((w.t - p.de) / DT)) : 0, r = q?.pontos[i];
  const G = w.gojo, perto = G.infinito && semEu(G) ? [...moveis(w), ...w.cacos].filter(o => o !== G && o.solido !== false && !o.fora).map(o => Math.hypot(o.x - G.x, o.y - G.y) - o.r - G.r).filter(g => g > 0 && g < CAMPO).sort((a, b) => a - b) : [];
  const unha = w.tiros.find(s => s.tipo === 'unha');
  return {
    zeno: perto.length ? { n: perto.length, g: perto[0] / METRO, fator: perto[0] / CAMPO, metades: Math.log2(CAMPO / perto[0]) } : null,
    unha: unha ? { R: B_OURO * unha.resta / METRO, w: 9 / (B_OURO * unha.resta / METRO) } : null,
    azar: w.wou.ativo ? Math.max(0, ...vivos(w).map(p => p.azar || 0)) : null,
    predios: w.celulas.filter(c => c <= 0).length, aniquilada: w.massaPerdida || 0,
    calor: 293 + Math.max(0, ...w.bolas.map(b => Math.hypot(b.vx, b.vy) * (b.ritmo ?? 1) * passosPor(e) / METRO)) ** 2 / 2000,
    veloz: Math.max(0, ...w.bolas.map(b => Math.hypot(b.vx, b.vy))) * e.ceu.ritmo / METRO,
    g: centripeta(w), paredes: Math.max(...w.paredes),
    K: parouTudo ? 0 : energia(w), p: parouTudo ? 0 : Math.hypot(soma('vx'), soma('vy')),
    sigma: Math.sqrt(tau.reduce((s, x) => s + (x - med) ** 2, 0) / tau.length),
    gama: e.ceu.ritmo, beta: Math.sqrt(1 - 1 / e.ceu.ritmo ** 2),
    desloc: e.real ? Math.hypot(e.real.x - e.real.ox, e.real.y - e.real.oy) / METRO : 0,
    guardado: w.guardado || 0, deltaK: e.deltaK || 0, taxa: taxaFratura(e),
    desvio: r && !p.refeita ? Math.hypot(w.jogador.x - r[0], w.jogador.y - r[1]) / METRO : 0, u: p ? i / p.n : 0,
  };
}

// ---------- paradoxos ----------
// Situações que não têm resposta possível. Enquanto durarem, a realidade racha.
function acharConflitos(e) {
  const l = [], t = e.mundo.t;
  if (impasse(e)) l.push('impasse');
  if (e.parado > 0 && acelerado(e)) l.push('contra');
  if (e.semOrigem) l.push('origem');
  if (e.eterno) l.push('eterno');
  if (e.ger.ativo && e.mundo.tiros.some(s => s.tipo === 'act4')) l.push('giro');
  if (e.laco && e.bomba) l.push('laco');
  if (!e.real && e.cortes.some(c => !c.gasto && t > c.de + 1e-6 && t < c.ate - 1e-6)) l.push('buraco');
  return l;
}

// Num paradoxo, o tempo deixa de ser um só: cada coisa ganha o próprio ritmo.
function ajustarRitmos(e) {
  const w = e.mundo, R = e.parado > 0 ? 1 : e.ceu.ritmo, N = passosPor(e), cs = e.conflitos, dono = controlado(e), solto = livres(e), op = [];
  if (cs.includes('impasse')) op.push(0, 0, 1, 1);
  if (cs.includes('contra')) op.push(0, 1, Math.min(8, e.ceu.ritmo));
  if (cs.some(c => c !== 'impasse' && c !== 'contra')) op.push(-1, -1, 0, 1, 1);
  const vivo = new Set(vivos(w));
  w.visto = R;
  for (const o of [w, ...w.canhoes, ...w.cacos, ...moveis(w)]) {
    // Acima de 16 passos por quadro o passo cresce, e as coisas começam a atravessar umas às outras.
    let base = vivo.has(o) ? 1 / N : R / N;
    if (o === w.ceu) base = Math.min(1, Math.min(R, 3) / N);
    const livre = o.id === dono || (solto.length < IDS.length && solto.includes(o.id));
    if (op.length && !livre) {
      o.prazoR = (o.prazoR || 0) - DT;
      if (o.prazoR <= 0 || o.mult === undefined) { o.prazoR = 0.2 + sorteio(e) * 0.6; o.mult = op[Math.floor(sorteio(e) * op.length)]; }
      if (vivo.has(o) || o === w) o.mult = Math.max(0, o.mult);
      base *= o.mult;
    } else delete o.mult;
    o.ritmo = base;
  }
  // Diante do Requiem, quanto mais perto do futuro visto, mais devagar o King Crimson anda.
  const p = visaoAtiva(e);
  if (e.ger.ativo && p && w.jogador.solido) w.jogador.ritmo *= limitar(1 - (w.t - p.de) / (p.T - p.de), 0, 1);
  // Tremores: coisas pulam de lugar enquanto a rachadura estiver aberta.
  if (e.fratura > 0.05) for (const o of [...w.bolas, ...w.pessoas, ...w.tiros]) if (sorteio(e) < e.fratura * 0.02) {
    const a = sorteio(e) * 6.28, d = 25 + e.fratura * 70;
    o.x += Math.cos(a) * d; o.y += Math.sin(a) * d;
    if (!w.tiros.includes(o)) dentroDoMapa(w, o);
  }
}

// A realidade não aguentou: os poderes caem e pedaços de momentos diferentes ficam misturados.
function colapsar(e) {
  const w = e.mundo, dono = controlado(e), h = e.historia;
  if (e.real) devolverTempo(e);
  soltarTempo(e);
  e.ceu.ativo = false; e.ceu.ritmo = 1;
  e.carga = { dio: 0, mandom: 0, kq: 0 };
  if (e.paralelo) voltarDaDimensao(e);
  w.gojo.infinito = w.wou.ativo = false; w.tiros = w.tiros.filter(s => s.tipo !== 'act4');
  e.ger.ativo = false; e.bomba = e.eterno = e.outra = null; e.laco = false;
  e.semOrigem = false; e.conflitos = [];
  for (const c of e.cortes) c.gasto = true;
  for (const o of [...w.bolas, ...w.pessoas, ...stands(w)]) {
    if (o.id === dono || o.copia || !h.length) continue;
    const antigo = JSON.parse(h[Math.floor(sorteio(e) * h.length)].s), a = moveis(antigo).find(m => m.id === o.id), q = sorteio(e);
    if (!a) continue;
    if (q < 0.4) copiar(w, o, a.x, a.y);
    else if (q < 0.75) { o.x = a.x; o.y = a.y; }
  }
  for (const s of w.tiros) if (sorteio(e) < 0.5) { s.vx *= -1; s.vy *= -1; }
  e.fratura = 0.6;
  e.eventos.push({ tipo: 'colapso' });
}

// Passeio do King Crimson fora do tempo: sorteia pelo experimento, sem mexer no destino do mundo.
function passearLivre(e) {
  const m = { W: e.mundo.W, H: e.mundo.H, semente: e.semente }, d = passear(m, e.real, DT);
  e.semente = m.semente;
  return d;
}

// Uma volta do relógio de quem assiste: DT segundos.
function avancar(e, dir) {
  const parouPuro = () => e.parado > 0 && !e.conflitos.length;
  if (e.eventos.length > 40) e.eventos.splice(0, 20);

  // Ativações. O segundo do Mandom e o da Killer Queen não passam com o tempo parado.
  const prontos = [];
  e.relogio += DT;
  for (const id of ['mandom', 'dio', 'kq']) if (e.carga[id] > 0 && !(id !== 'dio' && parouPuro())) {
    e.carga[id] -= DT;
    if (e.carga[id] <= 1e-6) { e.carga[id] = 0; prontos.push(id); }
  }
  if (prontos.includes('dio')) pararTempo(e, e.duracaoParar);
  if (prontos.includes('mandom')) voltarNoTempo(e);
  if (prontos.includes('kq')) explodir(e);
  agirZero(e);
  oscilar(e);
  for (const k in e.espera) e.espera[k] = Math.max(0, e.espera[k] - DT);
  if (e.mundo.fatos.length > 30) e.mundo.fatos.splice(0, 20);
  if (e.paralelo) {
    passo(e.paralelo.mundo, { d4c: controlado(e) === 'd4c' ? { x: dir.x, y: dir.y } : null });
    // O ACT 4 atravessa a parede entre as dimensões e puxa o D4C de volta.
    const s = e.mundo.tiros.find(s => s.tipo === 'act4' && s.idade > 0.9 && (!s.alvo || s.alvo === 'd4c'));
    if (s) { voltarDaDimensao(e); s.alvo = 'd4c'; e.eventos.push({ tipo: 'puxado' }); }
  }
  if (e.outra) { passo(e.outra.mundo, {}); if ((e.outra.resta -= DT) <= 0) e.outra = null; }

  const c = e.ceu;
  // 1e290 não é regra: é onde os números do computador acabam.
  if (c.ativo) c.ritmo = Math.min(1e290, c.ritmo * 2 ** (DT / 1.6));
  else c.ritmo = c.ritmo < 1.02 ? 1 : c.ritmo ** (1 - DT * 2.5);

  e.conflitos = acharConflitos(e);
  e.fratura = e.conflitos.length ? e.fratura + taxaFratura(e) * DT : Math.max(0, e.fratura - 0.1 * DT);
  if (e.fratura >= 1) return colapsar(e);

  const w = e.mundo, solto = livres(e), todos = solto.length === IDS.length, dirs = direcoes(e, dir);
  for (const k in e.vivido) if (todos || solto.includes(k)) e.vivido[k] += DT;
  if (!parouPuro()) {
    if (!e.real) e.recarga = Math.max(0, e.recarga - DT);
    if (!(e.parado > 0)) e.recargaParar = Math.max(0, e.recargaParar - DT);
    e.recargaVoltar = Math.max(0, e.recargaVoltar - DT);
  }

  if (parouPuro()) passoParado(w, solto.includes('dio') ? dirs.dio : e.destino.dio);
  else {
    // Acima de ×60 o futuro chega antes de dar tempo de olhar.
    if (!e.prevendo || e.conflitos.length || visaoAtiva(e) || c.ritmo >= 60 || e.salto || e.sonho && w.t < e.sonho.p.de) e.sonho = null;
    else {
      e.sonho ||= comecarVisao(w, dirs, e.alcance);
      if (e.sonho.avancar(e.fatias || 1e9)) { e.profecias = [...e.profecias.slice(-5), e.sonho.p]; e.sonho = null; }
    }
    ajustarRitmos(e);
    e.passos += passosPor(e);
    for (; e.passos >= 1 - 1e-9; e.passos--) {
      passo(w, dirs); cumprirDestino(e);
      if (e.ceu.ritmo < 4 || e.passos < 2) gravar(e); // com passos enormes, um registro por quadro basta
      if (e.bomba && w.t >= e.bomba.t && !e.eterno) {
        if (!e.real) { e.passos = 0; return explodir(e); }
        e.bomba = null; // a hora da explosão foi apagada
        e.eventos.push({ tipo: 'bombaApagada' });
      }
    }
  }

  if (e.real && solto.includes('jogador')) {
    mover(e.real, controlado(e) === 'jogador' && !(e.salto && !dir.x && !dir.y) ? dir : passearLivre(e), DT, w.W, w.H);
    const k = e.cortes[e.cortes.length - 1];
    k.ate = w.t; k.dur += DT;
  }
  if (e.parado > 0) e.pausas[e.pausas.length - 1].dur += DT;
  // Impasse: o tempo apagado só acaba se passar, e o tempo parado não deixa. Ninguém termina.
  if (impasse(e)) return;
  const apagando = e.real && solto.includes('jogador');
  if (e.parado > 0 && (e.parado -= DT) <= 1e-6) { e.parado = 1; soltarTempo(e); }
  if (apagando && (e.resta -= DT) <= 1e-6) devolverTempo(e);
}

if (typeof module !== 'undefined') module.exports = { DT, IDS, criarExperimento, avancar, apagarTempo, devolverTempo, prepararParar, pararTempo, soltarTempo, prepararVoltar, voltarNoTempo, alternarCeu, alternarZero, alternarBomba, explodir, atravessar, trazerVizinho, atirarUnha, atirarAct4, alternarCalamidade, alternarInfinito, lancarAzul, lancarVermelho, lancarRoxo, saltar, ligarTodos, stands, controlado, trocar, livres, prever, medir, massa, chocar, clonar, moveis, visaoAtiva };
