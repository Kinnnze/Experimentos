// Simulação pura: não desenha nada e não usa Math.random, então o mesmo
// estado sempre leva ao mesmo futuro. É isso que permite prever de verdade.
const DT = 1 / 60;
const RECARGA = 2, ATIVACAO = 1, VOLTA = 6, ZERAR = 0.8, SUBPASSOS = 48, MAX_COPIAS = 14;
const IDS = ['jogador', 'dio', 'mandom', 'ceu', 'ger', 'kq'];
const SECULO = 3.156e9;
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
    canhoes: [{ x: m, y: m, r: 34, ang: 0.8, recarga: 3 }, { x: W - m, y: H / 2, r: 34, ang: 3.1, recarga: 4.3 }],
    paredes: [0, 0, 0, 0], // dano: esquerda, direita, cima, baixo; 1 quebra
    fixos: [
      { tipo: 'planta', x: W - m, y: m, r: 30 },
      { tipo: 'vela', x: m, y: H - m, r: 26 },
      { tipo: 'semaforo', x: W - m, y: H - m, r: 24 },
    ],
    trilho: { rx: W * 0.3, ry: H * 0.3 },
    carrinho: { id: 'carrinho', a: 2.4, v: 0, x: 0, y: 0, r: 24 },
    bolas: [], pessoas: [], tiros: [], ecos: [], brilhos: [],
  };
  const grande = W > 1500;
  if (grande) w.fixos.push(
    { tipo: 'planta', x: W * 0.36, y: H * 0.07, r: 30 }, { tipo: 'vela', x: W * 0.68, y: H * 0.07, r: 26 },
    { tipo: 'planta', x: W * 0.06, y: H * 0.45, r: 30 }, { tipo: 'vela', x: W * 0.74, y: H * 0.93, r: 26 },
    { tipo: 'planta', x: W * 0.28, y: H * 0.93, r: 30 });
  [[0.5, 0.5], [0.62, 0.6], [0.38, 0.6], [0.62, 0.4], [0.38, 0.4], [0.5, 0.68]].forEach(([x, y], i) => {
    w[IDS[i]] = { id: IDS[i], x: W * x, y: H * y, vx: 0, vy: 0, r: 22, tonto: 0, solido: true, golpes: 0 };
  });
  const cores = ['#12a594', '#7a3cff', '#ff5fa2', '#ffffff', '#12a594', '#ff8a3c', '#7a3cff'];
  (grande ? [...cores, ...cores] : cores).forEach((cor, i) => {
    const a = sorteio(w) * 6.28, v = 110 + (i % 7) * 11;
    w.bolas.push({
      id: 'bola' + i, cor, r: 13 + (i % 3) * 4, base: v, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      x: W * (0.18 + 0.107 * (i % 7)), y: H * (i % 2 ? 0.24 : 0.76) + (i > 6 ? 130 : 0),
    });
  });
  for (let i = 0; i < (grande ? 7 : 3); i++) {
    const p = { id: 'pessoa' + i, pelo: i % 3, x: W * (i < 3 ? 0.3 + 0.2 * i : 0.1 * i - 0.05), y: H * (i % 2 ? 0.68 : 0.36), r: 16, olhar: 0, confusa: 0 };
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

// Aceleração do trem na curva, em g: a = (v·r)² / R. Passando de 40 g, descarrila.
function centripeta(w) {
  const c = w.carrinho, R = (w.trilho.rx + w.trilho.ry) / 2 / METRO;
  return c.solto ? 0 : (c.v * R * (w.visto || 1)) ** 2 / R / 9.8;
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
  if (w.t > SECULO && w.fixos.length) { w.fixos = []; w.canhoes = []; } // nada resiste a um século
  const obstaculos = [...w.fixos, ...w.canhoes], todos = stands(w);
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
  if (c.solto) {
    c.x += c.vx * dc; c.y += c.vy * dc;
    if (!c.fora) dentroDoMapa(w, c, true);
    if (c.x < -300 || c.y < -300 || c.x > w.W + 300 || c.y > w.H + 300) { c.fora = true; c.x = c.y = -9999; c.vx = c.vy = 0; }
  } else {
    if (dc > 0) c.v += limitar(alvo - c.v, -3 * dc, 1.2 * dc);
    c.a = (c.a + c.v * dc) % 6.2832;
    posicionarCarrinho(w);
    if (centripeta(w) > 40) { c.solto = true; c.vx = -Math.sin(c.a) * w.trilho.rx * c.v; c.vy = Math.cos(c.a) * w.trilho.ry * c.v; }
  }

  for (const b of w.bolas) {
    const dt = dtDe(b), v = Math.hypot(b.vx, b.vy) || 1, nv = v + (b.base - v) * Math.min(1, Math.abs(dt));
    b.vx *= nv / v; b.vy *= nv / v;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const f of [...obstaculos, c]) { const n = separar(b, f); if (n) rebater(b, n); }
    for (const j of solidos) { const n = separar(b, j); if (n) rebater(b, n, j.vx, j.vy); }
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

  for (const k of w.canhoes) {
  const dk = Math.max(0, dtDe(k)), mira = maisPerto(w, k), quer = Math.atan2(mira.y - k.y, mira.x - k.x);
  const dif = Math.atan2(Math.sin(quer - k.ang), Math.cos(quer - k.ang));
  k.ang += limitar(dif, -2.6 * dk, 2.6 * dk);
  k.recarga -= dk;
  if (k.recarga <= 0) {
    k.recarga = Math.max(0, k.recarga + 2.6);
    const cx = Math.cos(k.ang), cy = Math.sin(k.ang);
    w.tiros.push({ id: 'tiro' + w.proximoId++, x: k.x + cx * 46, y: k.y + cy * 46, vx: cx * 330, vy: cy * 330, r: 8 });
  }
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
  for (const f of [...w.fixos, ...w.canhoes, w.carrinho]) separar(d, f);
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
  delete f.visto;
  for (const o of [f, ...f.canhoes, ...moveis(f)]) { delete o.ritmo; delete o.mult; }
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
    memoria: null, vivido: { jogador: 0, dio: 0, mandom: 0, ceu: 0, ger: 0, kq: 0, outros: 0 },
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
  if (e.ger.ativo) l.push('ger');
  return l;
}
const controlado = e => { const l = livres(e); return l.includes(e.escolhido) ? e.escolhido : l[0]; };
function trocar(e) { const l = livres(e); e.escolhido = l[(l.indexOf(controlado(e)) + 1) % l.length]; }

function direcoes(e, dir) {
  const d = { ...Object.fromEntries(IDS.map(i => [i, null])), ...(e.real ? e.destino : {}) }, c = controlado(e);
  for (const id of livres(e)) if (!(e.real && id === 'jogador')) d[id] = id === c ? { x: dir.x, y: dir.y } : null;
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
  m.brilhos = [];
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
    m.brilhos = [];
    e.mundo = m;
    e.historia = e.passado || [];
    if (e.real) { e.cortes.pop(); e.recarga = RECARGA; }
    if (e.parado > 0) { e.pausas.pop(); e.recargaParar = RECARGA; }
    e.real = e.destino = null; e.resta = e.parado = 0;
    esquecer(e);
  } else e.ceu.ativo = false;
  e.zeros++;
  e.eventos.push({ tipo: 'zerou' });
}
function agirZero(e) {
  if (!e.ger.ativo || e.eterno) return;
  if (!e.real && !(e.parado > 0) && !e.ceu.ativo) { e.ger.prazo = ZERAR; return; }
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

function ligarTodos(e, dir, apagado, parado) {
  e.prevendo = true;
  apagarTempo(e, dir, apagado);
  prepararParar(e, parado);
  prepararVoltar(e);
  e.ceu.ativo = true;
  if (!e.ger.ativo) alternarZero(e);
  if (!e.bomba && !e.carga.kq) alternarBomba(e);
}

// ---------- medidas ----------
// A velocidade que se vê é v·ritmo: por isso a energia deixa de se conservar num paradoxo.
const corpos = w => [...w.bolas, ...w.tiros, ...stands(w)];
const energia = w => corpos(w).reduce((s, o) => s + massa(o) * ((o.vx * (o.ritmo ?? 1)) ** 2 + (o.vy * (o.ritmo ?? 1)) ** 2) / 2 / METRO ** 2, 0);
const passosPor = e => e.parado > 0 ? 1 : Math.min(SUBPASSOS, e.ceu.ritmo); // passos por quadro
const taxaFratura = e => Math.min(0.3, e.conflitos.length * 0.21);

function medir(e) {
  const w = e.mundo, cs = corpos(w), parouTudo = e.parado > 0 && !e.conflitos.length;
  const soma = k => cs.reduce((s, o) => s + massa(o) * o[k] * (o.ritmo ?? 1), 0) / METRO;
  const tau = moveis(w).filter(o => !o.id.startsWith('tiro') && !o.copia).map(o => o.tau || 0), med = tau.reduce((a, b) => a + b, 0) / tau.length;
  const p = visaoAtiva(e), q = p?.rastros.jogador, i = p ? Math.min(p.n, Math.round((w.t - p.de) / DT)) : 0, r = q?.pontos[i];
  return {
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
  for (const o of [w, ...w.canhoes, ...moveis(w)]) {
    // Acima de 48 passos por quadro o passo cresce, e as coisas começam a atravessar umas às outras.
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
    if (e.prevendo && !e.conflitos.length && !visaoAtiva(e) && c.ritmo < 60) {
      e.profecias = e.profecias.slice(-5);
      const p = prever(w, dirs, e.alcance);
      e.profecias.push(p);
    }
    ajustarRitmos(e);
    e.passos += passosPor(e);
    for (; e.passos >= 1 - 1e-9; e.passos--) {
      passo(w, dirs); cumprirDestino(e);
      if (w.ritmo * DT < 1 || e.passos < 2) gravar(e); // com passos enormes, um registro por quadro basta
      if (e.bomba && w.t >= e.bomba.t && !e.eterno) {
        if (!e.real) { e.passos = 0; return explodir(e); }
        e.bomba = null; // a hora da explosão foi apagada
        e.eventos.push({ tipo: 'bombaApagada' });
      }
    }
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

if (typeof module !== 'undefined') module.exports = { DT, IDS, criarExperimento, avancar, apagarTempo, devolverTempo, prepararParar, pararTempo, soltarTempo, prepararVoltar, voltarNoTempo, alternarCeu, alternarZero, alternarBomba, explodir, ligarTodos, controlado, trocar, livres, prever, medir, massa, chocar, clonar, moveis, visaoAtiva };
