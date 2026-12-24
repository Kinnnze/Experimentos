// Simulação pura: não desenha nada e não usa Math.random, então o mesmo
// estado sempre leva ao mesmo futuro. É isso que permite prever de verdade.
const DT = 1 / 60;
const RECARGA = 2;
const clonar = o => JSON.parse(JSON.stringify(o));
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function sorteio(w) {
  w.semente = (w.semente * 1664525 + 1013904223) >>> 0;
  return w.semente / 4294967296;
}

function criarMundo(W, H) {
  const m = 92;
  const w = {
    W, H, t: 0, semente: 1986, proximoId: 1,
    jogador: { id: 'jogador', x: W / 2, y: H / 2, vx: 0, vy: 0, r: 22, tonto: 0, solido: true, golpes: 0 },
    canhao: { x: m, y: m, r: 34, ang: 0.8, recarga: 3 },
    fixos: [
      { tipo: 'planta', x: W - m, y: m, r: 30 },
      { tipo: 'vela', x: m, y: H - m, r: 26 },
      { tipo: 'semaforo', x: W - m, y: H - m, r: 24 },
    ],
    trilho: { rx: W * 0.3, ry: H * 0.3 },
    carrinho: { id: 'carrinho', a: 2.4, v: 0, x: 0, y: 0, r: 24 },
    bolas: [], pessoas: [], tiros: [],
  };
  const cores = ['#12a594', '#7a3cff', '#ff5fa2', '#ffffff', '#12a594'];
  cores.forEach((cor, i) => {
    const a = sorteio(w) * 6.28, v = 110 + i * 14;
    w.bolas.push({
      id: 'bola' + i, cor, r: 13 + (i % 3) * 4, base: v, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      x: W * (0.2 + 0.15 * i), y: H * (i % 2 ? 0.24 : 0.78),
    });
  });
  for (let i = 0; i < 3; i++) {
    const p = { id: 'pessoa' + i, x: W * (0.3 + 0.2 * i), y: H * (i % 2 ? 0.68 : 0.36), r: 16, olhar: 0, confusa: 0 };
    novoDestino(w, p);
    w.pessoas.push(p);
  }
  posicionarCarrinho(w);
  return w;
}

function novoDestino(w, p) {
  p.dx = 150 + sorteio(w) * (w.W - 300);
  p.dy = 150 + sorteio(w) * (w.H - 300);
  p.prazo = 7;
  p.espera = 0.4 + sorteio(w);
}

function posicionarCarrinho(w) {
  const c = w.carrinho;
  c.x = w.W / 2 + Math.cos(c.a) * w.trilho.rx;
  c.y = w.H / 2 + Math.sin(c.a) * w.trilho.ry;
}

// 0 verde, 1 amarelo, 2 vermelho
const faseSemaforo = t => { const s = t % 11; return s < 5.5 ? 0 : s < 7 ? 1 : 2; };

function dentroDoMapa(w, o, quica) {
  if (o.x < o.r || o.x > w.W - o.r) { o.x = limitar(o.x, o.r, w.W - o.r); if (quica) o.vx = Math.abs(o.vx) * (o.x < w.W / 2 ? 1 : -1); }
  if (o.y < o.r || o.y > w.H - o.r) { o.y = limitar(o.y, o.r, w.H - o.r); if (quica) o.vy = Math.abs(o.vy) * (o.y < w.H / 2 ? 1 : -1); }
}

// Tira `o` de dentro de `b`; devolve a direção do contato, ou null.
function separar(o, b) {
  let dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
  if (d >= o.r + b.r) return null;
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

function mover(o, dir, dt, W, H) {
  const k = 1 - Math.exp(-(o.tonto > 0 ? 3 : 12) * dt), v = o.tonto > 0 ? 0 : 235;
  o.vx += (dir.x * v - o.vx) * k;
  o.vy += (dir.y * v - o.vy) * k;
  o.x = limitar(o.x + o.vx * dt, o.r, W - o.r);
  o.y = limitar(o.y + o.vy * dt, o.r, H - o.r);
}

function golpear(w, nx, ny) {
  const j = w.jogador;
  if (j.tonto > 0) return;
  j.vx = nx * 520; j.vy = ny * 520; j.tonto = 0.5; j.golpes++;
}

// Avança o mundo um passo. `dir` é a direção do corpo da bolinha neste mundo.
function passo(w, dir, dt = DT) {
  w.t += dt;
  const j = w.jogador;
  j.tonto = Math.max(0, j.tonto - dt);
  mover(j, dir, dt, w.W, w.H);
  const obstaculos = [...w.fixos, w.canhao];
  if (j.solido) for (const f of obstaculos) separar(j, f);

  const c = w.carrinho, parada = Math.atan2(w.trilho.rx, w.trilho.ry);
  const falta = ((parada - c.a) % 6.2832 + 6.2832) % 6.2832;
  const alvo = faseSemaforo(w.t) === 2 && falta < 0.3 ? 0 : 0.75;
  c.v += limitar(alvo - c.v, -3 * dt, 1.2 * dt);
  c.a = (c.a + c.v * dt) % 6.2832;
  posicionarCarrinho(w);

  for (const b of w.bolas) {
    const v = Math.hypot(b.vx, b.vy) || 1, nv = v + (b.base - v) * dt;
    b.vx *= nv / v; b.vy *= nv / v;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const f of [...obstaculos, c]) { const n = separar(b, f); if (n) rebater(b, n); }
    if (j.solido) { const n = separar(b, j); if (n) rebater(b, n, j.vx, j.vy); }
    dentroDoMapa(w, b, true);
  }
  for (let i = 0; i < w.bolas.length; i++) for (let k = i + 1; k < w.bolas.length; k++) {
    const a = w.bolas[i], b = w.bolas[k], n = separar(a, b);
    if (!n) continue;
    const rel = (a.vx - b.vx) * n.x + (a.vy - b.vy) * n.y;
    if (rel < 0) { a.vx -= rel * n.x; a.vy -= rel * n.y; b.vx += rel * n.x; b.vy += rel * n.y; }
  }

  for (const p of w.pessoas) {
    p.confusa = Math.max(0, p.confusa - dt);
    p.prazo -= dt;
    const dx = p.dx - p.x, dy = p.dy - p.y, d = Math.hypot(dx, dy);
    if (d < 6 || p.prazo < 0) { p.espera -= dt; if (p.espera < 0) novoDestino(w, p); }
    else if (!p.confusa) { p.x += dx / d * 62 * dt; p.y += dy / d * 62 * dt; }
    const perto = Math.hypot(j.x - p.x, j.y - p.y) < 270;
    p.olhar = perto ? Math.atan2(j.y - p.y, j.x - p.x) : Math.atan2(dy, dx);
    for (const f of [...obstaculos, c]) separar(p, f);
    if (j.solido) separar(p, j);
    dentroDoMapa(w, p);
  }

  const k = w.canhao, quer = Math.atan2(j.y - k.y, j.x - k.x);
  const dif = Math.atan2(Math.sin(quer - k.ang), Math.cos(quer - k.ang));
  k.ang += limitar(dif, -2.6 * dt, 2.6 * dt);
  k.recarga -= dt;
  if (k.recarga <= 0) {
    k.recarga += 2.6;
    const cx = Math.cos(k.ang), cy = Math.sin(k.ang);
    w.tiros.push({ id: 'tiro' + w.proximoId++, x: k.x + cx * 46, y: k.y + cy * 46, vx: cx * 330, vy: cy * 330, r: 8 });
  }
  w.tiros = w.tiros.filter(s => {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (j.solido && Math.hypot(s.x - j.x, s.y - j.y) < s.r + j.r) { golpear(w, s.vx / 330, s.vy / 330); return false; }
    if (w.fixos.some(f => Math.hypot(s.x - f.x, s.y - f.y) < s.r + f.r)) return false;
    return s.x > -20 && s.y > -20 && s.x < w.W + 20 && s.y < w.H + 20;
  });

  if (j.solido) {
    const n = separar(j, c);
    if (n) golpear(w, n.x, n.y);
    dentroDoMapa(w, j);
  }
}

const moveis = w => [w.jogador, w.carrinho, ...w.bolas, ...w.pessoas, ...w.tiros];

// Previsão: copia o mundo e deixa a cópia correr na frente.
function prever(w, dir, segundos) {
  const f = clonar(w), rastros = {}, golpes = f.jogador.golpes, n = Math.round(segundos / DT);
  let impacto = null;
  for (let i = 0; i <= n; i++) {
    if (i) passo(f, dir);
    if (!impacto && f.jogador.golpes > golpes) impacto = { x: f.jogador.x, y: f.jogador.y, em: i * DT };
    if (i % 6 === 0 || i === n) for (const o of moveis(f)) (rastros[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y, i });
  }
  return { rastros, impacto, fim: f, passos: n };
}

function criarExperimento(W, H) {
  return { mundo: criarMundo(W, H), real: null, memoria: null, resta: 0, total: 0, destino: null, recarga: 0, apagado: 0, cortes: [] };
}

// No tempo apagado, o corpo "destinado" segue no mundo com o último movimento,
// e a bolinha de verdade (`real`) sai da simulação: nada a toca, ela não toca em nada.
function apagarTempo(e, dir, segundos) {
  if (e.real || e.recarga > 0) return false;
  const j = e.mundo.jogador;
  e.memoria = clonar(e.mundo);
  e.real = { x: j.x, y: j.y, vx: j.vx, vy: j.vy, r: j.r, tonto: 0 };
  e.destino = { x: dir.x, y: dir.y };
  j.solido = false;
  e.resta = e.total = segundos;
  e.cortes.push({ de: e.mundo.t, ate: e.mundo.t });
  return true;
}

function devolverTempo(e) {
  if (!e.real) return;
  const j = e.mundo.jogador;
  Object.assign(j, { x: e.real.x, y: e.real.y, vx: e.real.vx, vy: e.real.vy, tonto: 0, solido: true });
  for (const p of e.mundo.pessoas) p.confusa = 1.8;
  e.real = e.memoria = e.destino = null;
  e.resta = 0;
  e.recarga = RECARGA;
}

function avancar(e, dir) {
  if (!e.real) {
    e.recarga = Math.max(0, e.recarga - DT);
    passo(e.mundo, dir);
    return;
  }
  passo(e.mundo, e.destino);
  mover(e.real, dir, DT, e.mundo.W, e.mundo.H);
  e.resta -= DT;
  e.apagado += DT;
  e.cortes[e.cortes.length - 1].ate = e.mundo.t;
  if (e.resta <= 1e-6) devolverTempo(e);
}

if (typeof module !== 'undefined') module.exports = { DT, RECARGA, criarExperimento, avancar, apagarTempo, devolverTempo, prever, clonar, moveis };
