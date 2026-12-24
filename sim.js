// Simulação pura: não desenha nada e não usa Math.random, então o mesmo
// estado sempre leva ao mesmo futuro. É isso que permite prever de verdade.
const DT = 1 / 60;
const RECARGA = 2, ATIVACAO = 1, VOLTA = 6, RITMO_MAX = 48, MAX_COPIAS = 9;
const IDS = ['jogador', 'dio', 'mandom', 'ceu'];
const clonar = o => JSON.parse(JSON.stringify(o));
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function sorteio(w) {
  w.semente = (w.semente * 1664525 + 1013904223) >>> 0;
  return w.semente / 4294967296;
}

// ---------- mundo ----------
function criarMundo(W, H) {
  const m = 92;
  const w = {
    W, H, t: 0, semente: 1986, proximoId: 1,
    canhao: { x: m, y: m, r: 34, ang: 0.8, recarga: 3 },
    fixos: [
      { tipo: 'planta', x: W - m, y: m, r: 30 },
      { tipo: 'vela', x: m, y: H - m, r: 26 },
      { tipo: 'semaforo', x: W - m, y: H - m, r: 24 },
    ],
    trilho: { rx: W * 0.3, ry: H * 0.3 },
    carrinho: { id: 'carrinho', a: 2.4, v: 0, x: 0, y: 0, r: 24 },
    bolas: [], pessoas: [], tiros: [], ecos: [], brilhos: [],
  };
  [[0.5, 0.5], [0.66, 0.87], [0.34, 0.87], [0.5, 0.1]].forEach(([x, y], i) => {
    w[IDS[i]] = { id: IDS[i], x: W * x, y: H * y, vx: 0, vy: 0, r: 22, tonto: 0, solido: true, golpes: 0 };
  });
  ['#12a594', '#7a3cff', '#ff5fa2', '#ffffff', '#12a594', '#ff8a3c', '#7a3cff'].forEach((cor, i) => {
    const a = sorteio(w) * 6.28, v = 110 + i * 11;
    w.bolas.push({
      id: 'bola' + i, cor, r: 13 + (i % 3) * 4, base: v, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      x: W * (0.18 + 0.107 * i), y: H * (i % 2 ? 0.24 : 0.76),
    });
  });
  for (let i = 0; i < 3; i++) {
    const p = { id: 'pessoa' + i, pelo: i, x: W * (0.3 + 0.2 * i), y: H * (i % 2 ? 0.68 : 0.36), r: 16, olhar: 0, confusa: 0 };
    novoDestino(w, p);
    w.pessoas.push(p);
  }
  for (const s of stands(w)) novoDestino(w, s);
  posicionarCarrinho(w);
  return w;
}

const stands = w => [...IDS.map(i => w[i]), ...w.ecos];
const moveis = w => [...stands(w), w.carrinho, ...w.bolas, ...w.pessoas, ...w.tiros];
const vivos = w => [...stands(w), ...w.pessoas];
const maisPerto = (w, o) => stands(w).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];

// Passeio de quem não está sendo controlado.
function passear(w, s, dt) {
  const dx = s.dx - s.x, dy = s.dy - s.y, d = Math.hypot(dx, dy);
  s.prazo -= dt;
  if (d < 12 || s.prazo < 0) { novoDestino(w, s); return { x: 0, y: 0 }; }
  return { x: dx / d * 0.45, y: dy / d * 0.45 };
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

// Unidades: 100 px = 1 m; a massa cresce com a área (2 kg para raio de 20 px).
const METRO = 100;
const massa = o => 2 * (o.r / 20) ** 2;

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

function golpear(j, nx, ny) {
  if (j.tonto > 0) return;
  j.vx = nx * 520; j.vy = ny * 520; j.tonto = 0.5; j.golpes++;
}

// Duas versões da mesma coisa. Quando se encostam, a cópia some.
function copiar(w, o, x, y) {
  const n = [...w.bolas, ...w.pessoas, ...w.ecos].filter(c => c.copia).length;
  if (o.copia || n >= MAX_COPIAS) return false;
  const c = { ...o, id: 'copia' + w.proximoId++, copia: o.id, vida: 11, x, y };
  if (IDS.includes(o.id)) { c.solido = true; c.tonto = 0; w.ecos.push(c); }
  else if (w.bolas.includes(o)) w.bolas.push(c);
  else if (w.pessoas.includes(o)) w.pessoas.push(c);
  else return false;
  w.brilhos.push({ x, y, t: w.t });
  return true;
}
function gastarCopias(w, dt) {
  const vive = c => {
    if (!c.copia) return true;
    c.vida -= dt;
    const o = moveis(w).find(m => m.id === c.copia);
    const encostou = o && o.solido !== false && Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + 3;
    if (c.vida > 0 && !encostou) return true;
    w.brilhos.push({ x: c.x, y: c.y, t: w.t });
    return false;
  };
  w.bolas = w.bolas.filter(vive); w.pessoas = w.pessoas.filter(vive); w.ecos = w.ecos.filter(vive);
  w.brilhos = w.brilhos.filter(b => w.t - b.t < 0.6 && b.t <= w.t);
}

// Avança o mundo um passo. `dirs` tem a direção de cada Stand; null deixa passear.
// Cada coisa pode ter o próprio `ritmo`: 0 parada, 1 normal, negativo ao contrário.
function passo(w, dirs) {
  const dtDe = o => DT * (o.ritmo ?? 1);
  w.t += dtDe(w);
  for (const o of moveis(w)) o.tau = (o.tau || 0) + dtDe(o); // tempo próprio de cada coisa
  gastarCopias(w, DT);
  const obstaculos = [...w.fixos, w.canhao], todos = stands(w);
  for (const j of todos) {
    const dt = dtDe(j);
    j.tonto = Math.max(0, j.tonto - dt);
    mover(j, dirs[j.id] || passear(w, j, dt), dt, w.W, w.H);
    if (j.solido) for (const f of obstaculos) separar(j, f);
  }
  const solidos = todos.filter(j => j.solido);
  for (let i = 0; i < solidos.length; i++) for (let k = i + 1; k < solidos.length; k++) separar(solidos[k], solidos[i]);

  const c = w.carrinho, parada = Math.atan2(w.trilho.rx, w.trilho.ry), dc = dtDe(c);
  const falta = ((parada - c.a) % 6.2832 + 6.2832) % 6.2832;
  const alvo = faseSemaforo(w.t) === 2 && falta < 0.3 ? 0 : 0.75;
  if (dc > 0) c.v += limitar(alvo - c.v, -3 * dc, 1.2 * dc);
  c.a = (c.a + c.v * dc) % 6.2832;
  posicionarCarrinho(w);

  for (const b of w.bolas) {
    const dt = dtDe(b), v = Math.hypot(b.vx, b.vy) || 1, nv = v + (b.base - v) * Math.min(1, Math.abs(dt));
    b.vx *= nv / v; b.vy *= nv / v;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const f of [...obstaculos, c]) { const n = separar(b, f); if (n) rebater(b, n); }
    for (const j of solidos) { const n = separar(b, j); if (n) rebater(b, n, j.vx, j.vy); }
    dentroDoMapa(w, b, true);
  }
  for (let i = 0; i < w.bolas.length; i++) for (let k = i + 1; k < w.bolas.length; k++) {
    const a = w.bolas[i], b = w.bolas[k], n = separar(a, b);
    if (!n) continue;
    chocar(a, b, n);
    dentroDoMapa(w, a);
  }

  for (const p of w.pessoas) {
    const dt = dtDe(p);
    p.confusa = Math.max(0, p.confusa - dt);
    p.prazo -= dt;
    const dx = p.dx - p.x, dy = p.dy - p.y, d = Math.hypot(dx, dy);
    if (d < 6 || p.prazo < 0) { p.espera -= dt; if (p.espera < 0) novoDestino(w, p); }
    else if (!p.confusa) { p.x += dx / d * 62 * dt; p.y += dy / d * 62 * dt; }
    const j = maisPerto(w, p), perto = Math.hypot(j.x - p.x, j.y - p.y) < 270;
    if (dt) p.olhar = perto ? Math.atan2(j.y - p.y, j.x - p.x) : Math.atan2(dy, dx);
    for (const f of [...obstaculos, c]) separar(p, f);
    for (const s of solidos) separar(p, s);
    dentroDoMapa(w, p);
  }

  const k = w.canhao, dk = Math.max(0, dtDe(k)), mira = maisPerto(w, k), quer = Math.atan2(mira.y - k.y, mira.x - k.x);
  const dif = Math.atan2(Math.sin(quer - k.ang), Math.cos(quer - k.ang));
  k.ang += limitar(dif, -2.6 * dk, 2.6 * dk);
  k.recarga -= dk;
  if (k.recarga <= 0) {
    k.recarga += 2.6;
    const cx = Math.cos(k.ang), cy = Math.sin(k.ang);
    w.tiros.push({ id: 'tiro' + w.proximoId++, x: k.x + cx * 46, y: k.y + cy * 46, vx: cx * 330, vy: cy * 330, r: 8 });
  }
  w.tiros = w.tiros.filter(s => {
    const dt = dtDe(s);
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const j of solidos) if (Math.hypot(s.x - j.x, s.y - j.y) < s.r + j.r) { golpear(j, s.vx / 330, s.vy / 330); return false; }
    if (w.fixos.some(f => Math.hypot(s.x - f.x, s.y - f.y) < s.r + f.r)) return false;
    return s.x > -20 && s.y > -20 && s.x < w.W + 20 && s.y < w.H + 20;
  });

  for (const j of solidos) {
    const n = separar(j, c);
    if (n) golpear(j, n.x, n.y);
    dentroDoMapa(w, j);
  }
}

// Tempo parado: só o The World anda, e o relógio do mundo não avança. Ele pode
// empurrar as coisas; o impulso fica guardado nelas até o tempo voltar.
function passoParado(w, dir) {
  const d = w.dio;
  d.tonto = Math.max(0, d.tonto - DT);
  mover(d, dir || passear(w, d, DT), DT, w.W, w.H);
  for (const f of [...w.fixos, w.canhao, w.carrinho]) separar(d, f);
  const tocar = (o, forca) => {
    const n = separar(o, d);
    if (!n) return null;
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
  for (const s of w.tiros) tocar(s, 330);
  for (const p of w.pessoas) tocar(p);
  for (const j of stands(w)) if (j !== d && j.solido) { const n = tocar(j); if (n) golpear(j, n.x, n.y); }
  dentroDoMapa(w, d);
}

// ---------- previsão ----------
// Copia o mundo e deixa a cópia correr na frente. rastros[id].pontos[k] é a
// posição no passo i0 + k.
function prever(w, dirs, segundos) {
  const f = clonar(w), rastros = {}, golpes = f.jogador.golpes, n = Math.round(segundos / DT);
  for (const o of [f, f.canhao, ...moveis(f)]) { delete o.ritmo; delete o.mult; }
  let impacto = null;
  for (let i = 0; i <= n; i++) {
    if (i) passo(f, dirs);
    if (!impacto && f.jogador.golpes > golpes) impacto = { x: f.jogador.x, y: f.jogador.y, vx: f.jogador.vx, vy: f.jogador.vy, t: w.t + i * DT };
    for (const o of moveis(f)) (rastros[o.id] ||= { r: o.r, i0: i, pontos: [] }).pontos.push([o.x, o.y]);
  }
  return { de: w.t, T: w.t + n * DT, n, rastros, impacto, fim: f };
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
      if (!q) continue;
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
    carga: { dio: 0, mandom: 0 }, duracaoParar: 5,
    recargaVoltar: 0, voltas: 0, semOrigem: false, historia: [],
    ceu: { ativo: false, ritmo: 1 }, passos: 0, universo: 1,
    fratura: 0, conflitos: [], eventos: [],
    memoria: null, vivido: { jogador: 0, dio: 0, mandom: 0, ceu: 0, outros: 0 },
  };
  gravar(e);
  return e;
}

const acelerado = e => e.ceu.ritmo > 1.05;
const impasse = e => !!e.real && e.parado > 0 && e.regra === 'paradoxo';

// Quem consegue agir por vontade própria agora.
function livres(e) {
  if (e.parado > 0) {
    const l = impasse(e) ? ['jogador', 'dio'] : e.real && e.regra !== 'dio' ? ['jogador'] : ['dio'];
    if (acelerado(e)) l.push('ceu');
    return l;
  }
  return e.real ? ['jogador'] : IDS;
}
const controlado = e => { const l = livres(e); return l.includes(e.escolhido) ? e.escolhido : l[0]; };
function trocar(e) { const l = livres(e); e.escolhido = l[(l.indexOf(controlado(e)) + 1) % l.length]; }

function direcoes(e, dir) {
  const d = { jogador: null, dio: null, mandom: null, ceu: null, ...(e.real ? e.destino : {}) }, c = controlado(e);
  for (const id of livres(e)) if (!(e.real && id === 'jogador')) d[id] = id === c ? { x: dir.x, y: dir.y } : null;
  return d;
}
const lembrar = e => { e.memoria ||= clonar(e.mundo); };
function esquecer(e) {
  if (e.real || e.parado > 0) return;
  e.memoria = null;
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
  e.cortes.push({ de: e.mundo.t, ate: e.mundo.t, dur: 0 });
  if (e.parado > 0 && e.regra === 'jogador') soltarTempo(e); // o tempo parado é apagado junto
  return true;
}

function devolverTempo(e) {
  if (!e.real) return;
  const { x, y, vx, vy } = e.real;
  Object.assign(e.mundo.jogador, { x, y, vx, vy, tonto: 0, solido: true });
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
  e.pausas.push({ em: e.mundo.t, dur: 0 });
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
function voltarNoTempo(e) {
  const w = e.mundo, h = e.historia, alvo = w.t - VOLTA + 1e-6;
  let i = h.length - 1;
  while (i >= 0 && h[i].t > alvo) i--;
  if (i < 0) { e.eventos.push({ tipo: 'cedo' }); return false; }
  const trilha = {};
  for (let k = h.length - 1; k >= i; k -= 8) for (const o of moveis(JSON.parse(h[k].s))) (trilha[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });

  const m = JSON.parse(h[i].s);
  // Quem está usando um poder agora está fora do tempo e não volta junto.
  if (e.parado > 0) m.dio = w.dio;
  if (e.ceu.ativo) m.ceu = w.ceu;
  m.jogador.solido = !e.real;
  m.brilhos = [];
  const antes = energia(w);
  // Todo mundo lembra dos 6 segundos, então quem é vivo muda de ideia. Objetos repetem tudo.
  m.semente = (m.semente + ++e.voltas * 7919) >>> 0;
  for (const p of vivos(m)) novoDestino(m, p);
  for (const p of m.pessoas) p.confusa = 1.2;
  e.mundo = m;
  e.deltaK = energia(m) - antes;
  e.historia = h.slice(0, i + 1);
  if (e.real) { const c = e.cortes[e.cortes.length - 1]; if (m.t < c.de) { c.de = m.t; e.semOrigem = true; } }
  if (e.parado > 0) e.semOrigem = true;
  // As visões não são desfeitas: o que foi visto ainda precisa acontecer.
  for (const p of e.profecias) if (p.T > m.t) { p.refeita = true; p.cumprida = false; if (p.impacto) p.impacto.feito = false; }
  e.recargaVoltar = VOLTA;
  e.eventos.push({ tipo: 'volta', trilha });
  return true;
}

// Made in Heaven: o ritmo dobra a cada 1,6 s. Objetos aceleram, seres vivos não.
function alternarCeu(e) { e.ceu.ativo = !e.ceu.ativo; }

function novoUniverso(e) {
  const m = criarMundo(e.mundo.W, e.mundo.H), w = e.mundo;
  for (const id of IDS) m[id] = w[id];
  m.pessoas = w.pessoas.filter(p => !p.copia);
  Object.assign(e, { mundo: m, historia: [], cortes: [], pausas: [], profecias: [], fratura: 0, semOrigem: false, passos: 0 });
  if (e.real) e.cortes.push({ de: 0, ate: 0, dur: 0 });
  if (e.parado > 0) e.pausas.push({ em: 0, dur: 0 });
  if (e.memoria) e.memoria = clonar(m);
  e.ceu = { ativo: false, ritmo: 1 };
  e.universo++;
  gravar(e);
  e.eventos.push({ tipo: 'universo' });
}

function ligarTodos(e, dir, apagado, parado) {
  e.prevendo = true;
  apagarTempo(e, dir, apagado);
  prepararParar(e, parado);
  prepararVoltar(e);
  e.ceu.ativo = true;
}

// ---------- medidas ----------
// A velocidade que se vê é v·ritmo: por isso a energia deixa de se conservar num paradoxo.
const corpos = w => [...w.bolas, ...w.tiros, ...stands(w)];
const energia = w => corpos(w).reduce((s, o) => s + massa(o) * ((o.vx * (o.ritmo ?? 1)) ** 2 + (o.vy * (o.ritmo ?? 1)) ** 2) / 2 / METRO ** 2, 0);
const taxaFratura = e => Math.min(0.3, e.conflitos.length * 0.21);

function medir(e) {
  const w = e.mundo, cs = corpos(w), parouTudo = e.parado > 0 && !e.conflitos.length;
  const soma = k => cs.reduce((s, o) => s + massa(o) * o[k] * (o.ritmo ?? 1), 0) / METRO;
  const tau = moveis(w).filter(o => !o.id.startsWith('tiro') && !o.copia).map(o => o.tau || 0), med = tau.reduce((a, b) => a + b, 0) / tau.length;
  const p = visaoAtiva(e), q = p?.rastros.jogador, i = p ? Math.min(p.n, Math.round((w.t - p.de) / DT)) : 0, r = q?.pontos[i];
  return {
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
  if (!e.real && e.cortes.some(c => !c.gasto && t > c.de + 1e-6 && t < c.ate - 1e-6)) l.push('buraco');
  return l;
}

// Num paradoxo, o tempo deixa de ser um só: cada coisa ganha o próprio ritmo.
function ajustarRitmos(e) {
  const w = e.mundo, R = e.parado > 0 ? 1 : e.ceu.ritmo, cs = e.conflitos, dono = controlado(e), solto = livres(e), op = [];
  if (cs.includes('impasse')) op.push(0, 0, 1, 1);
  if (cs.includes('contra')) op.push(0, 1, Math.min(8, e.ceu.ritmo));
  if (cs.includes('origem') || cs.includes('buraco')) op.push(-1, -1, 0, 1, 1);
  const vivo = new Set(vivos(w));
  for (const o of [w, w.canhao, ...moveis(w)]) {
    let base = vivo.has(o) ? 1 / R : 1;
    if (o === w.ceu) base = Math.min(1, Math.min(R, 3) / R);
    const livre = o.id === dono || (solto.length < 4 && solto.includes(o.id));
    if (op.length && !livre) {
      o.prazoR = (o.prazoR || 0) - DT;
      if (o.prazoR <= 0 || o.mult === undefined) { o.prazoR = 0.2 + sorteio(e) * 0.6; o.mult = op[Math.floor(sorteio(e) * op.length)]; }
      if (vivo.has(o) || o === w) o.mult = Math.max(0, o.mult);
      base *= o.mult;
    } else delete o.mult;
    o.ritmo = base;
  }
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
  e.carga = { dio: 0, mandom: 0 };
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

  // Ativações. O segundo do Mandom não passa se o tempo estiver parado para ele.
  const prontos = [];
  for (const id of ['mandom', 'dio']) if (e.carga[id] > 0 && !(id === 'mandom' && parouPuro())) {
    e.carga[id] -= DT;
    if (e.carga[id] <= 1e-6) { e.carga[id] = 0; prontos.push(id); }
  }
  if (prontos.includes('dio')) pararTempo(e, e.duracaoParar);
  if (prontos.includes('mandom')) voltarNoTempo(e);

  const c = e.ceu;
  if (c.ativo) c.ritmo = Math.min(RITMO_MAX, c.ritmo * 2 ** (DT / 1.6));
  else c.ritmo = c.ritmo < 1.02 ? 1 : c.ritmo + (1 - c.ritmo) * DT * 2.5;
  if (c.ritmo >= RITMO_MAX) return novoUniverso(e);

  e.conflitos = acharConflitos(e);
  e.fratura = e.conflitos.length ? e.fratura + taxaFratura(e) * DT : Math.max(0, e.fratura - 0.1 * DT);
  if (e.fratura >= 1) return colapsar(e);

  const w = e.mundo, solto = livres(e), todos = solto.length === 4, dirs = direcoes(e, dir);
  for (const k in e.vivido) if (todos || solto.includes(k)) e.vivido[k] += DT;
  if (!parouPuro()) {
    if (!e.real) e.recarga = Math.max(0, e.recarga - DT);
    if (!(e.parado > 0)) e.recargaParar = Math.max(0, e.recargaParar - DT);
    e.recargaVoltar = Math.max(0, e.recargaVoltar - DT);
  }

  if (parouPuro()) passoParado(w, solto.includes('dio') ? dirs.dio : e.destino.dio);
  else {
    if (e.prevendo && !e.conflitos.length && !visaoAtiva(e)) {
      e.profecias = e.profecias.filter(p => p.T > w.t - VOLTA - 1);
      const p = prever(w, dirs, e.alcance);
      delete p.fim;
      e.profecias.push(p);
    }
    ajustarRitmos(e);
    e.passos += e.parado > 0 ? 1 : c.ritmo;
    for (; e.passos >= 1 - 1e-9; e.passos--) { passo(w, dirs); cumprirDestino(e); gravar(e); }
  }

  if (e.real && solto.includes('jogador')) {
    mover(e.real, controlado(e) === 'jogador' ? dir : passearLivre(e), DT, w.W, w.H);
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

if (typeof module !== 'undefined') module.exports = { DT, IDS, criarExperimento, avancar, apagarTempo, devolverTempo, prepararParar, pararTempo, soltarTempo, prepararVoltar, voltarNoTempo, alternarCeu, ligarTodos, controlado, trocar, livres, prever, medir, massa, chocar, clonar, moveis, visaoAtiva };
