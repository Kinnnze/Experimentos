// Simulação pura: não desenha nada e não usa Math.random, então o mesmo
// estado sempre leva ao mesmo futuro. É isso que permite prever de verdade.
const DT = 1 / 60;
const RECARGA = 2, ATIVACAO = 1, VOLTA = 6, ZERAR = 0.8, SUBPASSOS = 16, MAX_COPIAS = 22;
if (typeof module !== 'undefined') Object.assign(globalThis, require('./cidade.js'), require('./fisica.js'), { DT, METRO: 100, CAMPO: 170, B_OURO: 2 * Math.log((1 + Math.sqrt(5)) / 2) / Math.PI });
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
    paz: !grande, // no mapa pequeno, dos testes, ninguém briga sozinho
    paredes: [0, 0, 0, 0], // dano: esquerda, direita, cima, baixo; 1 quebra
    fixos: P.fixos.map(([tipo, x, y, r]) => ({ tipo, x, y, r, vida: tipo === 'arvore' ? 60 : 30 })),
    celulas: P.celulas.map(() => RESISTE), // energia que cada pedaço de prédio ainda aguenta
    carrinho: { id: 'carrinho', via: 0, a: 200, v: 0, base: 300, x: 0, y: 0, ang: 0, r: 24, m: 24, hp: 4 * VIDA_CARRO },
    carros: [], bolas: [], pessoas: [], tiros: [], fila: [], cacos: [], campos: [], ecos: [], brilhos: [], fatos: [],
  };
  // Dois círculos em volta do centro, com o King Crimson no meio.
  const lugar = grande
    ? [[0, 0], [250, 80], [-250, 80], [250, -80], [-250, -80], [0, 130], [-640, 0], [-120, -250], [640, 0], [120, -250]]
    : [[0, 0], [0.12 * W, 0.1 * H], [-0.12 * W, 0.1 * H], [0.12 * W, -0.1 * H], [-0.12 * W, -0.1 * H], [0, 0.18 * H], [-0.36 * W, 0], [-0.14 * W, -0.36 * H], [0.36 * W, 0.05 * H], [0.14 * W, -0.36 * H]];
  lugar.forEach(([x, y], i) => {
    w[IDS[i]] = { id: IDS[i], x: W / 2 + x, y: H / 2 + y, vx: 0, vy: 0, r: 22, tonto: 0, solido: true, golpes: 0, hp: VIDA };
  });
  const cores = ['#12a594', '#7a3cff', '#ff5fa2', '#ffffff', '#12a594', '#ff8a3c', '#7a3cff'];
  for (let i = 0; i < (grande ? 10 : 7); i++) {
    const a = sorteio(w) * 6.28, v = 110 + (i % 7) * 11;
    const b = {
      id: 'bola' + i, cor: cores[i % 7], r: 13 + (i % 3) * 4, base: v, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      x: W * (0.18 + 0.107 * (i % 7)), y: H * (i % 2 ? 0.24 : 0.76),
    };
    if (grande) { [b.x, b.y] = lugarLivre(w); b.z = 60 + i * 20; }
    w.bolas.push(b);
  }
  for (let i = 0; i < (grande ? 14 : 3); i++) {
    const p = { id: 'pessoa' + i, pelo: i % 3, x: W * (0.3 + 0.2 * (i % 3)), y: H * (i % 2 ? 0.68 : 0.36), vx: 0, vy: 0, r: 16, olhar: 0, confusa: 0, tonto: 0, hp: VIDA_GENTE };
    if (grande) [p.x, p.y] = i < 5 ? [W / 2 + Math.cos(i * 1.26 + 0.5) * 300, H / 2 + Math.sin(i * 1.26 + 0.5) * 210] : lugarLivre(w);
    novoDestino(w, p);
    w.pessoas.push(p);
  }
  for (let k = 1; k < P.vias.length; k++) for (let n = 0; n < (k === 1 ? 3 : 1); n++) {
    const c = { id: 'carro' + w.carros.length, via: k, a: P.vias[k].L * (n / 3 + 0.1 * k), v: 0, base: 190 + k * 8, x: 0, y: 0, ang: 0, r: 26, m: 14, cor: w.carros.length, hp: VIDA_CARRO };
    w.carros.push(c);
  }
  for (const c of [w.carrinho, ...w.carros]) posicionar(w, c);
  for (const s of stands(w)) novoDestino(w, s);
  return w;
}

const semEu = s => s && !s.longe; // quem está em outra dimensão não está neste mundo
const stands = w => [...IDS.map(i => w[i]).filter(s => semEu(s) && !(s.morto > 0)), ...w.ecos];
const gente = w => w.pessoas.filter(p => !(p.morto > 0));
const veiculos = w => w.carrinho.fora ? w.carros : [w.carrinho, ...w.carros];
const moveis = w => [...stands(w), w.carrinho, ...w.carros, ...w.bolas, ...gente(w), ...w.tiros];
const fato = (w, tipo, o, forca = 1, n, quem, por) => { if (w.fatos.length < 40) w.fatos.push({ tipo, x: Math.round(o.x), y: Math.round(o.y), z: Math.round(o.z || 0), forca, n, quem, por }); };
function lugarLivre(w) {
  let x = w.W / 2, y = w.H / 2 + 200;
  for (let i = 0; i < 8; i++) { x = 100 + sorteio(w) * (w.W - 200); y = 100 + sorteio(w) * (w.H - 200); if (![[-22, -22], [22, -22], [-22, 22], [22, 22]].some(([a, b]) => temPredio(w, x + a, y + b))) break; }
  return [x, y];
}
const vivos = w => [...stands(w), ...gente(w)];
function maisPerto(w, o, lista = stands(w)) {
  let melhor = lista[0], m = Infinity;
  for (const s of lista) { const dx = s.x - o.x, dy = s.y - o.y, d = dx * dx + dy * dy; if (d < m) { m = d; melhor = s; } }
  return melhor;
}

// Passeio de quem não está sendo controlado.
function passear(w, s, dt, v = 0.45) {
  const dx = s.dx - s.x, dy = s.dy - s.y, d = Math.hypot(dx, dy);
  s.prazo -= dt;
  if (d < 12 || s.prazo < 0) { novoDestino(w, s); return { x: 0, y: 0 }; }
  return { x: dx / d * v, y: dy / d * v };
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
  if (o.z > ALTO[b.tipo]) return null; // passou por cima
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
// Choque elástico: J = 2·v_rel / (1/m1 + 1/m2). Conserva momento e energia.

function mover(w, o, dir, dt) {
  const { W, H } = w, z0 = o.z || 0;
  querer(o, dir, dt);
  if (dir.pulo && !o.ar) { o.vz = PULO; o.ar = true; }
  pesar(o, dt); o.z = z0 + o.vz * dt; pousar({ ...w, fatos: [] }, o, z0, dt);
  o.x = limitar(o.x + o.vx * dt, o.r, W - o.r);
  o.y = limitar(o.y + o.vy * dt, o.r, H - o.r);
}
// Os pés no chão: a velocidade tende à que se quer. No ar quase não dá para mudar de rumo.
// Atordoado, só o atrito age.
function querer(o, dir, dt) {
  const k = 1 - Math.exp(-(o.tonto > 0 ? o.ar ? 0.15 : 3 : o.ar ? 2.5 : 12) * dt), v = o.tonto > 0 ? 0 : o.pelo !== undefined ? 200 : 235;
  o.vx += (dir.x * v - o.vx) * k;
  o.vy += (dir.y * v - o.vy) * k;
}

// Aceleração na curva, em g: a = (v·r)² / R. Passando de 40 g, sai da via.
function centripeta(w, c = w.carrinho) {
  const R = plantaDe(w.W, w.H).vias[c.via].R / METRO;
  return c.solto ? 0 : (c.v * (w.visto || 1) / METRO) ** 2 / R / 9.8;
}

// ---------- cidade que quebra ----------
function quebrarCelula(w, i, E, vx = 0, vy = 0, quieto) {
  if (!(w.celulas[i] > 0)) return false;
  w.celulas[i] = Math.max(0, Math.round((w.celulas[i] - E) * 10) / 10);
  if (w.celulas[i] > 0) { if (E > 15 && !quieto) fato(w, 'baque', centroDe(w, i), 0.5); return false; }
  const o = centroDe(w, i);
  soltarCacos(w, o, 4, vx, vy, plantaDe(w.W, w.H).celulas[i].predio);
  fato(w, 'quebra', o);
  abalar(w, i);
  return true;
}
const abalar = (w, i) => { const p = plantaDe(w.W, w.H).celulas[i].predio; if (!(w.abalo ||= []).includes(p)) w.abalo.push(p); };
// O bloco se solta inteiro e vira um corpo como outro qualquer.
function soltarBloco(w, i, vx = 0, vy = 0, vz = 0) {
  if (!(w.celulas[i] > 0)) return;
  const o = centroDe(w, i), c = plantaDe(w.W, w.H).celulas[i];
  w.celulas[i] = 0; abalar(w, i);
  if (w.cacos.length > 85) return soltarCacos(w, o, 3, vx, vy, c.predio);
  w.cacos.push({ id: 'bloco' + w.proximoId++, bloco: true, x: o.x, y: o.y, z: c.z + 4, vx, vy, vz, ar: true, r: 34, m: 10, vida: 14, cor: c.predio });
}
// Cada bloco precisa de um caminho até o chão. Ele se segura no vizinho, mas só a um passo de
// uma coluna inteira. O resto desaba.
function desabar(w) {
  const P = plantaDe(w.W, w.H);
  for (const p of w.abalo) {
    const l = (P.predios[p] || []).filter(i => w.celulas[i] > 0), falta = new Map(l.map(i => [i, P.celulas[i].k ? 9 : 0]));
    for (let mudou = true; mudou;) {
      mudou = false;
      for (const i of l) { const c = P.celulas[i], v = Math.min(falta.get(i), c.k ? falta.get(i - 1) ?? 9 : 0, ...c.lados.map(q => (falta.get(q) ?? 9) + 1)); if (v < falta.get(i)) { falta.set(i, v); mudou = true; } }
    }
    for (const i of l) if (falta.get(i) > 1) soltarBloco(w, i, sorteio(w) * 60 - 30, sorteio(w) * 60 - 30);
  }
  w.abalo = [];
}
const centroDe = (w, i) => { const c = plantaDe(w.W, w.H).celulas[i]; return { x: c.x + LOTE / 2, y: c.y + LOTE / 2, z: c.z + ANDAR / 2 }; };
function soltarCacos(w, o, n, vx, vy, cor) {
  for (let i = 0; i < n && w.cacos.length < 90; i++) {
    const a = sorteio(w) * 6.28, v = 80 + sorteio(w) * 190;
    w.cacos.push({ x: o.x + Math.cos(a) * 20, y: o.y + Math.sin(a) * 20, z: (o.z || 0) + sorteio(w) * 30, vz: 120 + sorteio(w) * 220, ar: true, vx: Math.cos(a) * v * 0.7 + limitar(vx * 0.3, -300, 300), vy: Math.sin(a) * v + limitar(vy * 0.3, -300, 300), r: 7 + sorteio(w) * 9, vida: 5 + sorteio(w) * 4, cor });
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
    const q = P.grade[ty * P.nx + tx] - 1, z = o.z || 0;
    if (q >= 0) for (let k = Math.max(0, Math.floor((z + 10) / ANDAR)), fim = Math.min(P.celulas[q].n - 1, Math.floor((z + 2 * o.r - 4) / ANDAR)); k <= fim; k++) if (w.celulas[q + k] > 0 && baterBloco(w, o, volta, tx, ty, q + k, z + o.r)) break;
  }
}
function baterBloco(w, o, volta, tx, ty, i, alt) {
    const X = tx * LOTE, Y = ty * LOTE, dx = o.x - limitar(o.x, X, X + LOTE), dy = o.y - limitar(o.y, Y, Y + LOTE), l = Math.hypot(dx, dy);
    if (l >= o.r) return false;
    let n = { x: dx / l, y: dy / l }, fundo = o.r - l;
    if (l < 1e-6) { // centro dentro da parede: sai pelo lado livre mais perto
      const lados = [[-1, 0, o.x - X], [1, 0, X + LOTE - o.x], [0, -1, o.y - Y], [0, 1, Y + LOTE - o.y]];
      const [nx, ny, f] = lados.sort((p, q) => p[2] + (temPredio(w, X + 40 + p[0] * LOTE, Y + 40 + p[1] * LOTE, alt) ? 900 : 0) - q[2] - (temPredio(w, X + 40 + q[0] * LOTE, Y + 40 + q[1] * LOTE, alt) ? 900 : 0))[0];
      n = { x: nx, y: ny }; fundo = f + o.r;
    }
    const vn = (o.vx || 0) * n.x + (o.vy || 0) * n.y, E = vn < 0 ? massa(o) * (vn * (volta ? w.visto || 1 : 1) / METRO) ** 2 / 2 : 0;
    if (E > 12) { ferir(w, o, E / 2, o.agressor); if (quebrarCelula(w, i, E, o.vx, o.vy)) { o.vx *= 0.75; o.vy *= 0.75; return false; } }
    o.x += n.x * fundo; o.y += n.y * fundo;
    if (vn < 0) { o.vx -= (1 + volta) * vn * n.x; o.vy -= (1 + volta) * vn * n.y; }
    return true;
}
function desentalar(w, o) { for (let i = 0; i < 8 && temPredio(w, o.x, o.y, (o.z || 0) + 10); i++) baterCidade(w, o); baterCidade(w, o); }
// Carros e bonde na via: param no sinal vermelho, freiam para gente e para quem está na frente.
function andarNaVia(w, c, dt, ctx, povo) {
  const V = plantaDe(w.W, w.H).vias[c.via], s = ((c.a % V.L) + V.L) % V.L, falta = ((V.parada - s) % V.L + V.L) % V.L, fx = Math.cos(c.ang), fy = Math.sin(c.ang);
  const px = c.x + fx * 58, py = c.y + fy * 58, a0 = c.a;
  const freia = o => { const dx = px - o.x, dy = py - o.y, l = o.r + 26; return o !== c && dx * dx + dy * dy < l * l && (o.x - c.x) * fx + (o.y - c.y) * fy > 0; };
  const alguem = c.id !== 'carrinho' && povo.some(freia), alvo = (faseSemaforo(w.t) === 2 && falta < 90) || alguem || w.carros.some(freia) ? 0 : c.base;
  if (dt > 0) { if (alguem && c.v > c.base * 0.9) fato(w, 'buzina', c); c.v += limitar(alvo - c.v, -900 * dt, 260 * dt); }
  const ds = c.v * dt, x0 = c.x, y0 = c.y;
  c.a = (a0 + ds) % V.L;
  const p = posicionar(w, c), dx = c.x - x0, dy = c.y - y0, l = Math.hypot(dx, dy);
  if (l > 0.01) {
    c.x = x0; c.y = y0; c.vx = fx * c.v; c.vy = fy * c.v;
    if (deslocar(w, c, dx, dy, ctx)) return;
    const q = Math.min(1, Math.hypot(c.x - x0, c.y - y0) / l);
    if (q < 0.98) { c.a = a0 + ds * q; c.v *= 0.9 + 0.1 * q; posicionar(w, c); }
  }
  if ((p.curva || ds > V.q) && centripeta(w, c) > 40) { soltarDaVia(c); c.giro = 6; fato(w, 'batida', c); }
}
function andarSolto(w, c, dt, ctx) {
  const z0 = c.z || 0; pesar(c, dt);
  deslocar(w, c, c.vx * dt, c.vy * dt, ctx, c.vz * dt); c.ang += (c.giro || 0) * limitar(dt, -0.1, 0.1);
  pousar(w, c, z0, dt, 0.3);
  const k = Math.exp(-(c.ar ? 0.05 : 1.1) * Math.max(0, dt)); c.vx *= k; c.vy *= k; c.giro = (c.giro || 0) * k;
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
    if (o.golpes !== undefined || o.pelo !== undefined) o.hp = 0;
    else for (const k of ['bolas', 'carros']) w[k] = w[k].filter(x => x !== o);
    explodirEm(w, (o.x + c.x) / 2, (o.y + c.y) / 2, 260, 700, 170, undefined, o, o.z);
    w.massaPerdida = (w.massaPerdida || 0) + massa(o) + massa(c);
    fato(w, 'aniquilar', o);
  }
  w.brilhos = w.brilhos.filter(b => w.t - b.t < 0.6 && b.t <= w.t).slice(-30);
}

// Um projétil anda até bater em parede ou acabar. Bater em gente é com `contato`.
function passoTiro(w, s, dt, ctx) {
  s.px = s.x; s.py = s.y; s.pz = s.z || 0;
  if (s.vida !== undefined && (s.vida -= Math.abs(dt)) <= 0) { if (s.tipo === 'bomba') explodirEm(w, s.x, s.y, 150, 520, 70, s.dono, undefined, s.z); return false; }
  const v = Math.hypot(s.vx, s.vy) || 1, E = massa(s) * (v / METRO) ** 2 / 2;
  if (s.tipo === 'unha') {
    // Raio de curvatura = b vezes o caminho que falta. Vai em 8 pedacinhos: perto do centro ela gira rápido demais.
    for (let i = 0; i < 8; i++) {
      const ds = v * Math.abs(dt) / 8, a = s.lado * ds / (B_OURO * Math.max(20, s.resta - ds / 2)) * Math.sign(dt);
      girar(s, a / 2);
      if (deslocar(w, s, s.vx * dt / 8, s.vy * dt / 8, ctx, ((s.alvoZ ?? s.z) - s.z) * Math.min(1, ds / Math.max(20, s.resta)))) break;
      if (ctx.G) ctx.antes.set(s, vetor(s, ctx.G));
      girar(s, a / 2);
      s.resta -= ds;
    }
    if (s.resta < 30) { fato(w, 'baque', s, 0.4); return false; }
  } else {
    if (s.tipo === 'act4') {
      const p = vivos(w).find(j => j.id === s.alvo);
      s.idade = (s.idade || 0) + Math.abs(dt);
      if (p) { const dx = p.x - s.x, dy = p.y - s.y; girar(s, limitar(Math.atan2(s.vx * dy - s.vy * dx, s.vx * dx + s.vy * dy), -7 * dt, 7 * dt)); s.vz = limitar(((p.z || 0) + p.r - s.z - s.r) / Math.max(20, Math.hypot(dx, dy)) * v, -v, v); }
    } else if (PESADO[s.tipo]) pesar(s, dt);
    deslocar(w, s, s.vx * dt, s.vy * dt, ctx, (s.vz || 0) * dt);
  }
  if (s.some) return false;
  if (s.tipo === 'act4' || s.tipo === 'roxo' || s.tipo === 'punho' || s.tipo === 'unha') s.z = Math.max(0, s.z || 0);
  else if (s.z <= 0) { // no chão: o que é redondo quica, o resto para
    if (!PESADO[s.tipo] || s.tipo === 'bala' || s.tipo === 'faca') { if (s.vz < -20 || s.z < 0) { fato(w, 'baque', s, 0.12); return false; } }
    else { s.z = 0; s.vz = -s.vz * 0.45; s.vx *= 0.7; s.vy *= 0.7; if (s.vz < 60) s.vz = 0; }
  }
  if (Math.hypot(s.x - s.px, s.y - s.py) > v * Math.abs(dt) + 5) { s.px = s.x; s.py = s.y; s.pz = s.z; } // atravessou o vão
  const come = s.tipo === 'roxo' || s.tipo === 'act4';
  for (const f of w.fixos) if ((s.z || 0) < ALTO[f.tipo] && Math.hypot(f.x - s.x, f.y - s.y) < s.r + f.r * 0.6) {
    if (come || (f.vida -= E) <= 0) quebrarFixo(w, f, s.vx * 0.3, s.vy * 0.3);
    if (!come && s.tipo !== 'unha') { if (s.tipo === 'bomba') explodirEm(w, s.x, s.y, 150, 520, 70, s.dono, undefined, s.z); return false; }
  }
  if (s.tipo === 'roxo') w.cacos = w.cacos.filter(o => Math.hypot(o.x - s.x, o.y - s.y, desnivel(o, s)) > s.r);
  if (w.celulas.length) for (const i of blocosEm(w, s.x, s.y, (s.z || 0) + s.r, s.r)) {
    if (!(w.celulas[i] > 0)) continue;
    if (come) { quebrarCelula(w, i, 1e6, s.vx * 0.3, s.vy * 0.3); continue; }
    if (s.tipo === 'unha') { quebrarCelula(w, i, 50, s.vx, s.vy); s.resta -= 60; continue; } // broca: o giro gasta a parede
    if (s.tipo === 'bomba') explodirEm(w, s.x, s.y, 150, 520, 70, s.dono, undefined, s.z); else quebrarCelula(w, i, E, s.vx, s.vy);
    return false;
  }
  const m = s.r + 20;
  return s.x > -m && s.y > -m && s.x < w.W + m && s.y < w.H + m;
}
// Blocos em pé que uma esfera toca.
function blocosEm(w, x, y, z, r) {
  const P = plantaDe(w.W, w.H), l = [], fora = (v, a) => Math.max(a - v, 0, v - a - LOTE);
  if (!(Math.abs(x) < 1e6 && Math.abs(y) < 1e6)) return l;
  for (let ty = Math.max(0, Math.floor((y - r) / LOTE)); ty <= Math.min(P.ny - 1, Math.floor((y + r) / LOTE)); ty++) for (let tx = Math.max(0, Math.floor((x - r) / LOTE)); tx <= Math.min(P.nx - 1, Math.floor((x + r) / LOTE)); tx++) {
    const q = P.grade[ty * P.nx + tx] - 1;
    if (q >= 0) for (let k = Math.max(0, Math.floor((z - r) / ANDAR)); k <= Math.min(P.celulas[q].n - 1, Math.floor((z + r) / ANDAR)); k++) if (w.celulas[q + k] > 0 && Math.hypot(fora(x, tx * LOTE), fora(y, ty * LOTE), fora(z, k * ANDAR)) < r) l.push(q + k);
  }
  return l;
}
function girar(s, a) { const c = Math.cos(a), n = Math.sin(a), x = s.vx; s.vx = x * c - s.vy * n; s.vy = x * n + s.vy * c; }

// Avança o mundo um passo. `dirs` diz o que cada um quer; null deixa decidir sozinho.
// Cada coisa pode ter o próprio `ritmo`: 0 parada, 1 normal, negativo ao contrário.
function passo(w, dirs) {
  const dtW = passoDe(w);
  w.t += dtW;
  for (const o of moveis(w)) o.tau = (o.tau || 0) + passoDe(o); // tempo próprio de cada coisa
  if (dtW) gastarCopias(w, DT);
  if (w.t > SECULO && (w.fixos.length || w.celulas.length)) { w.fixos = []; w.celulas = []; } // nada resiste a um século
  const G = semEu(w.gojo) && w.gojo.infinito && !(w.gojo.morto > 0) ? w.gojo : null, D = protegido(w.d4c) && !(w.d4c.morto > 0) ? w.d4c : null;
  const ctx = { G, D, antes: new Map(), tocados: new Set() };
  const todos = stands(w), povo = gente(w), rodas = veiculos(w);
  if (G) for (const o of [...todos, ...povo, ...rodas, ...w.bolas, ...w.tiros, ...w.cacos]) ctx.antes.set(o, vetor(o, G));

  // Vontade: quem é vivo escolhe para onde ir e se ataca.
  for (const j of [...todos, ...povo]) {
    const dt = passoDe(j);
    if (!dt) continue;
    j.tonto = Math.max(0, j.tonto - dt); if (j.vazio) j.vazio = Math.max(0, j.vazio - dt); if (j.nasceu) j.nasceu = Math.max(0, j.nasceu - dt);
    if (j.confusa !== undefined) j.confusa = Math.max(0, j.confusa - dt);
    if (j.roda > 0) { j.roda = Math.max(0, j.roda - Math.abs(dt)); j.tonto = Math.max(j.tonto, 0.1); if (j.roda > 0.9) j.hp -= 14 * Math.abs(dt); }
    const quer = dirs[j.id] || pensar(w, j, dt);
    querer(j, quer, dt); agir(w, j, quer, dt);
    if (j.pelo !== undefined) { if (Math.abs(j.vx) + Math.abs(j.vy) > 20) j.olhar = Math.atan2(j.vy, j.vx); }
  }
  // Forças que valem para tudo que está solto.
  const cacos = w.cacos.filter(o => o.bloco || o.vx * o.vx + o.vy * o.vy + (o.vz || 0) ** 2 > 16e3), soltas = [...rodas, ...w.bolas, ...w.tiros, ...cacos];
  dobrarEspaco(w, [...todos, ...povo, ...soltas], ctx);
  calamidade(w, soltas);

  if (G) for (const o of [...w.tiros, ...w.cacos]) if (!ctx.antes.has(o)) ctx.antes.set(o, vetor(o, G));
  // Movimento. O Gojo vai antes: a distância até ele é medida depois que ele andou.
  for (const j of [...todos, ...povo].sort((a, b) => (b === G) - (a === G) || (b === D) - (a === D))) { const dt = passoDe(j); if (dt) { const z0 = j.z || 0; pesar(j, dt); deslocar(w, j, j.vx * dt, j.vy * dt, ctx, j.vz * dt); pousar(w, j, z0, dt); } else if (G) zeno(G, j, ctx.antes.get(j)); }
  for (const c of rodas) {
    const dt = passoDe(c);
    if (!dt) continue;
    if (naVia(c)) { andarNaVia(w, c, dt, ctx, povo); continue; }
    const fica = andarSolto(w, c, dt, ctx);
    for (const f of w.fixos) { const n = separar(c, f), E = massa(c) * (Math.hypot(c.vx, c.vy) / METRO) ** 2 / 2; if (n) { if (E > f.vida) quebrarFixo(w, f, c.vx, c.vy); else { f.vida -= E; rebater(c, n); } } }
    baterCidade(w, c, 0.35); dentroDoMapa(w, c, true);
    if (!fica) { c.fora = true; c.x = c.y = -9999; c.vx = c.vy = 0; }
  }
  for (const b of w.bolas) {
    const dt = passoDe(b), v = Math.hypot(b.vx, b.vy) || 1, nv = v + (b.base - v) * Math.min(1, Math.abs(dt) * 0.8);
    b.vx *= nv / v; b.vy *= nv / v;
    const z0 = b.z || 0; pesar(b, dt); deslocar(w, b, b.vx * dt, b.vy * dt, ctx, b.vz * dt); pousar(w, b, z0, dt, 0.8);
    for (const f of w.fixos) { const n = separar(b, f); if (n) { const E = massa(b) * (v * Math.abs(pressa(w, b)) / METRO) ** 2 / 2; if (E > f.vida) quebrarFixo(w, f, b.vx, b.vy); else rebater(b, n); } }
    baterCidade(w, b, 1); dentroDoMapa(w, b, true);
  }
  for (const o of w.cacos) {
    const dt = passoDe(o), k = Math.exp(-(o.ar ? 0.1 : 5) * Math.max(0, dt)), z0 = o.z || 0;
    if (!dt) continue;
    pesar(o, dt); deslocar(w, o, o.vx * dt, o.vy * dt, ctx, o.vz * dt); pousar(w, o, z0, dt, 0.35);
    if (o.bloco) baterCidade(w, o, 0.2);
    o.vx *= k; o.vy *= k; o.vida -= Math.max(0, dt);
  }
  w.tiros = w.tiros.filter(s => !passoDe(s) || passoTiro(w, s, passoDe(s), ctx));

  if (G) for (const o of [...w.bolas, ...w.tiros, ...w.cacos, ...rodas]) if (!passoDe(o) && !infinita(o) && o.dono !== 'gojo') zeno(G, o, ctx.antes.get(o)); // parado também é empurrado se ele chega perto
  choques(w, [...todos.filter(j => j.solido), ...povo, ...veiculos(w), ...w.bolas, ...w.tiros, ...cacos], ctx);
  if (G) for (const o of ctx.antes.keys()) if (o !== G && !infinita(o) && o.dono !== 'gojo' && o.solido !== false && !o.some) { const [dx, dy, dz] = vetor(o, G), d = Math.hypot(dx, dy) || 1, s = G.r + o.r, m = Math.abs(dz) < s ? Math.sqrt(s * s - dz * dz) : 0; if (d < m) { o.x = G.x + dx / d * (m + 1e-6); o.y = G.y + dy / d * (m + 1e-6); } }

  for (const j of [...todos, ...povo]) {
    if (j.solido !== false) { for (const f of w.fixos) separar(j, f); baterCidade(w, j); }
    dentroDoMapa(w, j);
    if (j.hp <= 0 && passoDe(j) && j.solido !== false && !(j.morto > 0)) { if (j.copia) j.vida = 0; else morrer(w, j); } // parado no tempo, ninguém morre ainda
  }
  // Carro que não aguenta explode e outro aparece depois.
  for (const c of veiculos(w)) if (c.hp <= 0 && passoDe(c)) { explodirEm(w, c.x, c.y, 210, 620, 90, c.agressor, c, c.z); soltarCacos(w, c, 6, c.vx, c.vy, 3); c.fora = true; if (c.id === 'carrinho') { c.solto = true; c.x = c.y = -9999; c.vx = c.vy = 0; } }
  for (const c of w.carros) if ((c.fora || c.some) && !c.copia) w.fila.push({ t: 10, c: { ...c, hp: VIDA_CARRO, solto: false, fora: false, some: false, v: 0, giro: 0, praga: null, z: 0, vz: 0, ar: false } });
  w.carros = w.carros.filter(c => !c.fora && !c.some);
  if (w.carrinho.some) { Object.assign(w.carrinho, { some: false, solto: true, fora: true, x: -9999, y: -9999, vx: 0, vy: 0 }); }
  for (const f of w.fila) if ((f.t -= Math.max(0, dtW)) <= 0 && w.celulas.length) { delete f.c.sorte; w.carros.push(f.c); posicionar(w, f.c); f.feito = true; }
  if (w.fila.length) w.fila = w.fila.filter(f => !f.feito).slice(-10);
  w.bolas = w.bolas.filter(b => !b.some && b.x > -300 && b.y > -300 && b.x < w.W + 300 && b.y < w.H + 300);
  w.tiros = w.tiros.filter(s => !s.some);
  w.cacos = w.cacos.filter(o => o.vida > 0 && !o.some);
  if (dtW > 0 && w.abalo?.length) desabar(w);
  for (const o of [...IDS.map(i => w[i]), ...w.pessoas]) if (o.morto > 0 && !o.longe && (o.morto -= Math.abs(dtW) / (w.visto || 1)) <= 0) renascer(w, o);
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
  delete f.visto; delete f.n;
  f.fatos = [];
  for (const o of [f, ...f.cacos, ...moveis(f)]) { delete o.ritmo; delete o.mult; }
  const p = { de: w.t, T: w.t + n * DT, n, rastros, impacto: null, fim: f }, v = { p, i: 0 };
  v.avancar = quantos => {
    for (; quantos-- && v.i <= n; v.i++) {
      if (v.i) passo(f, dirs);
      if (!p.impacto && f.jogador.golpes > golpes) p.impacto = { x: f.jogador.x, y: f.jogador.y, z: f.jogador.z || 0, vx: f.jogador.vx, vy: f.jogador.vy, t: p.de + v.i * DT };
      for (const o of moveis(f)) { const r = rastros[o.id] ||= { r: o.r, i0: v.i, pontos: [] }; if (r.pontos.length === v.i - r.i0) r.pontos.push([o.x, o.y, o.z || 0]); } // quem morre na visão para ali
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
        else { const d = Math.hypot(q.vx, q.vy) || 1; j.nasceu = 0; empurrar(j, q.vx / d * 400, q.vy / d * 400); ferir(w, j, 14); j.tonto = Math.max(j.tonto, 0.2); w.brilhos.push({ x: j.x, y: j.y, t: w.t }); }
      }
    }
    if (!p.refeita || fim) for (const o of moveis(w)) {
      const r = p.rastros[o.id], q = r?.pontos[i - r.i0];
      if (!q || o.solto) continue;
      const dx = q[0] - o.x, dy = q[1] - o.y, d = Math.hypot(dx, dy);
      if (d < 0.01) continue;
      if (!p.refeita) { const k = fim ? 1 : u ** 6 * 0.3; o.x += dx * k; o.y += dy * k; if (q[2] || o.z) o.z = (o.z || 0) + (q[2] - (o.z || 0)) * k; }
      else if (d > 60 && o.solido !== false && copiar(w, o, q[0], q[1])) {
        e.fratura = Math.min(0.95, e.fratura + 0.08);
        e.eventos.push({ tipo: 'copia' });
      }
    }
    if (fim) {
      p.cumprida = true;
      if (!p.refeita) for (const o of vivos(w)) if ((p.fim[o.id] || p.fim.pessoas.find(q => q.id === o.id))?.morto > 0 && o.solido !== false) o.hp = 0; // a morte vista também acontece
    }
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
    sonho: null, fatias: 0, paralelo: null, dims: 0, espera: {}, salto: false, npc: null, vontade: 4, agenda: [],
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
  const d = { ...Object.fromEntries(IDS.map(i => [i, null])), ...(e.real ? e.destino : {}) }, c = e.npc ? null : controlado(e);
  if (e.npc) d[e.npc] = dir;
  for (const id of livres(e)) if (!(e.real && id === 'jogador')) d[id] = id === c && !(e.salto && !dir.x && !dir.y) ? dir : null;
  return d;
}
const lembrar = e => { if (!e.memoria) { e.memoria = clonar(e.mundo); e.passado = e.historia.slice(); } };
function esquecer(e) {
  if (e.real || e.parado > 0) return;
  e.memoria = e.passado = null;
  e.semOrigem = false;
  for (const p of e.mundo.pessoas) p.confusa = 1.8;
}

const morreu = (e, id) => { if (!(e.mundo[id].morto > 0)) return false; e.eventos.push({ tipo: 'preso', id }); return true; };
// Poder que depende de alguém cai com ele.
function semDono(e) {
  const w = e.mundo, m = id => w[id].morto > 0;
  if (m('dio')) { e.carga.dio = 0; if (e.parado > 0 && !impasse(e)) soltarTempo(e); }
  if (m('mandom')) e.carga.mandom = 0;
  if (m('kq')) { e.carga.kq = 0; if (e.bomba) { e.bomba = e.eterno = null; e.laco = false; } }
  if (m('ceu')) e.ceu.ativo = false;
  if (m('ger')) { e.ger.ativo = false; e.eterno = null; }
  w.ger.zero = e.ger.ativo;
  if (e.paralelo) {
    const p = e.paralelo.mundo.d4c;
    if (p.morto > 0) { const { morto, hp, mortes } = p; voltarDaDimensao(e); Object.assign(w.d4c, { morto, hp, mortes }); }
  }
}

// King Crimson. O corpo "destinado" segue no mundo com o último movimento, e a
// bolinha de verdade (`real`) sai da simulação: nada a toca, ela não toca em nada.
function apagarTempo(e, dir, segundos) {
  if (e.real || e.recarga > 0 || morreu(e, 'jogador')) return false;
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
  const { x, y, z, vx, vy, vz, ar } = e.real;
  Object.assign(e.mundo.jogador, { x, y, z, vx, vy, vz, ar, tonto: 0, solido: true });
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
  if (e.parado > 0 || e.recargaParar > 0 || e.carga.dio > 0 || morreu(e, 'dio')) return false;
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
  if (e.recargaVoltar > 0 || e.carga.mandom > 0 || morreu(e, 'mandom')) return false;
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
  for (let k = h.length - 1; k >= i; k -= 8) for (const o of moveis(JSON.parse(h[k].s))) (trilha[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y, z: o.z || 0 });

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
function alternarCeu(e) { if (!e.ceu.ativo && morreu(e, 'ceu')) return; e.ceu.ativo = !e.ceu.ativo; }

// Gold Experience Requiem: enquanto ativo, leva a zero uma ação de cada vez.
function alternarZero(e) { if (!e.ger.ativo && morreu(e, 'ger')) return; e.ger.ativo = !e.ger.ativo; e.ger.prazo = ZERAR; if (!e.ger.ativo) e.eterno = null; }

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
  else if (e.mundo.d4c.trem) e.mundo.d4c.trem = false;
  else e.mundo.wou.ativo = false;
  e.zeros++;
  e.eventos.push({ tipo: 'zerou' });
}
function agirZero(e) {
  if (!e.ger.ativo || e.eterno) return;
  if (!e.real && !(e.parado > 0) && !e.ceu.ativo && !e.paralelo && !e.mundo.gojo.infinito && !e.mundo.wou.ativo && !e.mundo.d4c.trem) { e.ger.prazo = ZERAR; return; }
  if ((e.ger.prazo -= DT) <= 0) { e.ger.prazo = ZERAR; zerarAcao(e); }
}

// Killer Queen: Bites the Dust. Explode o tempo e tudo volta ao início. A bomba
// continua armada: quando chega a mesma hora, explode de novo.
function alternarBomba(e) {
  if (e.bomba || e.carga.kq > 0) { e.bomba = null; e.carga.kq = 0; e.laco = false; e.eterno = null; return; }
  if (!morreu(e, 'kq')) e.carga.kq = ATIVACAO;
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
// Só age quem está solto no tempo e com o golpe pronto.
function podeUsar(e, id, golpe, espera) {
  if (!livres(e).includes(id) || !semEu(e.mundo[id]) && id !== 'd4c' || e.mundo[id].roda > 0 || e.mundo[id].morto > 0 || e.mundo[id].vazio > 0) { e.eventos.push({ tipo: 'preso', id }); return false; }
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
  for (const o of [m, ...moveis(m)]) { delete o.ritmo; delete o.mult; delete o.praga; }
  delete m.visto; delete m.n;
  m.gojo.infinito = m.wou.ativo = m.ger.zero = false; m.jogador.solido = true;
  m.abalo = plantaDe(m.W, m.H).predios.map((_, i) => i);
  m.celulas = m.celulas.map(c => { const q = sorteio(m); return q < 0.1 ? 0 : q < 0.5 ? RESISTE : c; });
  for (const o of [...m.pessoas, ...m.bolas, ...stands(m)]) if (o.id !== 'd4c') { if (sorteio(m) < 0.7) { [o.x, o.y] = lugarLivre(m); o.z = 0; } novoDestino(m, o); }
  e.paralelo = { mundo: m, ox: w.d4c.x, oy: w.d4c.y };
  w.d4c.longe = true; w.d4c.solido = false;
  desentalar(m, m.d4c);
  e.eventos.push({ tipo: 'atravessou' });
  return true;
}
function voltarDaDimensao(e) {
  const { x, y, z, vx, vy, vz, hp } = e.paralelo.mundo.d4c, d = e.mundo.d4c;
  Object.assign(d, { x, y, z, vx, vy, vz, hp: hp || VIDA, longe: false, solido: true, morto: 0 });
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
  const o = [...w.bolas, ...gente(w), ...w.carros, ...stands(w)].filter(q => q !== d && !q.copia && q.solido !== false).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
  if (!o) return false;
  const l = Math.hypot(d.x - o.x, d.y - o.y) || 1, s = Math.max(150, l + 60), x = limitar(o.x + (d.x - o.x) / l * s, 40, w.W - 40), y = limitar(o.y + (d.y - o.y) / l * s, 40, w.H - 40);
  if (!copiar(w, o, x, y)) return false;
  const c = moveis(w).find(q => q.id === 'copia' + (w.proximoId - 1));
  c.paralela = true; if (c.hp !== undefined) c.hp = o.hp;
  desentalar(w, c);
  fato(w, 'vizinho', c);
  return true;
}

function atirarUnha(e) {
  const w = e.mundo, s = w.tusk;
  if (!podeUsar(e, 'tusk', 'unha', 0.45)) return false;
  atirar(w, s, ARMAS.tusk.tiro, mirar(w, s));
  return true;
}
// Love Train: o vão de luz que acompanha o D4C.
function alternarTrem(e) {
  const d = e.mundo.d4c;
  if (!d.trem && (e.paralelo || !podeUsar(e, 'd4c'))) return;
  d.trem = !d.trem;
  if (d.trem) fato(e.mundo, 'trem', d);
}
// ACT 4: rotação infinita. Atravessa prédio, Infinito, tempo parado e dimensão.
function atirarAct4(e) {
  const w = e.mundo, s = w.tusk;
  if (!podeUsar(e, 'tusk', 'act4', 6)) return false;
  const m = mirar(w, s, 1e9);
  w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'act4', dono: 'tusk', alvo: m.alvo?.id, x: s.x + m.x * 34, y: s.y + m.y * 34, z: (s.z || 0) + s.r - 16, vz: 0, vx: m.x * 560, vy: m.y * 560, r: 16, vida: 7 });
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
  w.campos.push({ tipo: 'azul', dono: 'gojo', x: limitar(G.x + m.x * 300, 40, w.W - 40), y: limitar(G.y + m.y * 300, 40, w.H - 40), z: Math.max(90, m.alvo ? (m.alvo.z || 0) + 70 : (G.z || 0) + 90), r: 10, vida: 3 });
  fato(w, 'azul', G);
  return true;
}
function lancarVermelho(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'vermelho', 3)) return false;
  // Se há um Azul aberto, o Vermelho vai nele, e os dois viram Roxo.
  const azul = w.campos.find(f => f.tipo === 'azul'), m = mirar(w, G), p = azul || m.alvo, a = azul ? Math.atan2(azul.y - G.y, azul.x - G.x) : m.a, x = Math.cos(a), y = Math.sin(a), z = (G.z || 0) + G.r, az = p ? limitar((azul ? azul.z : (p.z || 0) + p.r) - z, -400, 400) / Math.max(40, Math.hypot(p.x - G.x, p.y - G.y) - 40) * 900 : 0;
  w.campos.push({ tipo: 'vermelho', dono: 'gojo', x: G.x + x * 40, y: G.y + y * 40, z, r: 10, ax: x * 900, ay: y * 900, az: limitar(az, -900, 900), voa: 0.7, vida: 0.32 });
  fato(w, 'unha', G);
  return true;
}
// Vazio Ilimitado: a expansão de domínio.
function abrirVazio(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'vazio', 14)) return false;
  w.campos.push({ tipo: 'vazio', dono: 'gojo', x: G.x, y: G.y, z: G.z || 0, r: 10, vida: 4 });
  fato(w, 'vazio', G);
  return true;
}
// Roxo: Azul e Vermelho no mesmo ponto. O que toca é apagado.
function lancarRoxo(e) {
  const w = e.mundo, G = w.gojo;
  if (!podeUsar(e, 'gojo', 'roxo', 8)) return false;
  const m = mirar(w, G), x = G.x + m.x * 95, y = G.y + m.y * 95, z = (G.z || 0) + 70, az = m.alvo ? limitar((m.alvo.z || 0) - (G.z || 0), -300, 300) / Math.max(95, Math.hypot(m.alvo.x - G.x, m.alvo.y - G.y)) * 300 : 0;
  w.campos.push({ tipo: 'azul', dono: 'gojo', x, y, z, r: 10, vida: 0.8 }, { tipo: 'vermelho', dono: 'gojo', x: x - m.x * 40, y: y - m.y * 40, z, r: 10, ax: m.x * 300, ay: m.y * 300, az, atraso: 0.45, voa: 0.5, vida: 0.3 });
  fato(w, 'azul', G);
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

// Sem ninguém mandando, os Stands usam os poderes por conta própria.
function usarSozinhos(e) {
  for (const a of e.agenda) if (e.relogio >= a.em) { a.feito = true; if (a.f === 'ceu' && e.ceu.ativo) alternarCeu(e); if (a.f === 'ger' && e.ger.ativo) alternarZero(e); if (a.f === 'trem' && e.mundo.d4c.trem) alternarTrem(e); if (a.f === 'd4c' && e.paralelo) atravessar(e); if (a.f === 'kq' && e.bomba) alternarBomba(e); if (a.f === 'infinito' && e.mundo.gojo.infinito) alternarInfinito(e); }
  e.agenda = e.agenda.filter(a => !a.feito);
  if ((e.vontade -= DT) > 0 || e.real || e.parado > 0 || e.conflitos.length) return;
  e.vontade = 2.2 + sorteio(e) * 3;
  provocar(e);
}
function provocar(e, quem) {
  const w = e.mundo, dep = (f, s) => e.agenda.push({ f, em: e.relogio + s }), vai = {
    jogador: () => apagarTempo(e, { x: 0, y: 0 }, 3 + Math.floor(sorteio(e) * 3)), dio: () => !acelerado(e) && prepararParar(e, 4), mandom: () => e.relogio > 9 && prepararVoltar(e),
    ceu: () => { if (!e.ceu.ativo) { alternarCeu(e); dep('ceu', 5); } }, ger: () => { if (!e.ger.ativo) { alternarZero(e); dep('ger', 4); } }, kq: () => { if (!e.bomba && !e.carga.kq) { alternarBomba(e); dep('kq', 1.6); } },
    d4c: () => { const q = sorteio(e); if (q < 0.35) { if (!e.paralelo) { atravessar(e); dep('d4c', 2 + sorteio(e) * 3); } } else if (q < 0.75) { if (!w.d4c.trem) { alternarTrem(e); dep('trem', 9); } } else trazerVizinho(e); },
    tusk: () => atirarAct4(e), wou: () => { if (!w.wou.ativo) alternarCalamidade(e); },
    gojo: () => { const q = sorteio(e); if (!w.gojo.infinito && q < 0.5) { alternarInfinito(e); dep('infinito', 14); } else [lancarAzul, lancarVermelho, lancarRoxo, abrirVazio][Math.floor(sorteio(e) * 4)](e); },
  };
  const l = livres(e).filter(i => !(w[i].morto > 0) && (i !== 'kq' || quem || sorteio(e) < 0.25));
  const id = quem || l[Math.floor(sorteio(e) * l.length)];
  if (id && vai[id]) vai[id]();
}

function ligarTodos(e, dir, apagado, parado) {
  e.prevendo = true;
  if (!e.mundo.gojo.infinito) alternarInfinito(e);
  if (!e.mundo.wou.ativo) alternarCalamidade(e);
  atirarAct4(e); lancarAzul(e); if (!e.mundo.d4c.trem) alternarTrem(e);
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
const corpos = w => [...w.bolas, ...w.tiros, ...stands(w), ...veiculos(w).filter(c => c.solto), ...gente(w)];
const energia = w => corpos(w).reduce((s, o) => s + massa(o) * ((o.vx * (o.ritmo ?? 1)) ** 2 + (o.vy * (o.ritmo ?? 1)) ** 2 + ((o.vz || 0) * (o.ritmo ?? 1)) ** 2) / 2 / METRO ** 2, 0);
const passosPor = e => e.parado > 0 ? 1 : e.salto ? Math.min(6, e.ceu.ritmo / 3) : Math.min(SUBPASSOS, e.ceu.ritmo); // passos por quadro
const taxaFratura = e => Math.min(0.3, e.conflitos.length * 0.21);

function medir(e) {
  const w = e.mundo, cs = corpos(w), parouTudo = e.parado > 0 && !e.conflitos.length;
  const soma = k => cs.reduce((s, o) => s + massa(o) * o[k] * (o.ritmo ?? 1), 0) / METRO;
  const tau = moveis(w).filter(o => !o.id.startsWith('tiro') && !o.copia).map(o => o.tau || 0), med = tau.reduce((a, b) => a + b, 0) / tau.length;
  const p = visaoAtiva(e), q = p?.rastros.jogador, i = p ? Math.min(p.n, Math.round((w.t - p.de) / DT)) : 0, r = q?.pontos[i];
  const G = w.gojo, perto = G.infinito && semEu(G) ? [...moveis(w), ...w.cacos].filter(o => o !== G && o.solido !== false && !o.fora).map(o => Math.hypot(...vetor(o, G)) - o.r - G.r).filter(g => g > 0 && g < CAMPO).sort((a, b) => a - b) : [];
  const unha = w.tiros.find(s => s.tipo === 'unha');
  return {
    zeno: perto.length ? { n: perto.length, g: perto[0] / METRO, fator: perto[0] / CAMPO, metades: Math.log2(CAMPO / perto[0]) } : null,
    unha: unha ? { R: B_OURO * unha.resta / METRO, w: 9 / (B_OURO * unha.resta / METRO) } : null,
    azar: w.wou.ativo ? Math.max(0, ...vivos(w).map(p => p.azar || 0)) : null,
    desviados: w.desviados || 0, predios: w.celulas.filter(c => c <= 0).length, aniquilada: w.massaPerdida || 0,
    calor: 293 + Math.max(0, ...w.bolas.map(b => Math.hypot(b.vx, b.vy) * (b.ritmo ?? 1) * passosPor(e) / METRO)) ** 2 / 2000,
    veloz: Math.max(0, ...w.bolas.map(b => Math.hypot(b.vx, b.vy))) * e.ceu.ritmo / METRO,
    g: centripeta(w), paredes: Math.max(...w.paredes),
    U: [...cs, ...w.cacos].reduce((s, o) => s + massa(o) * 9.8 * (o.z || 0) / METRO, 0), alto: Math.max(0, ...cs.map(o => o.z || 0)) / METRO,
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
  w.visto = R; w.n = N;
  for (const s of w.tiros) if (s.tipo === 'punho') vivo.add(s); // braço é parte do corpo
  for (const o of [w, ...w.cacos, ...moveis(w)]) {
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
  w.gojo.infinito = w.wou.ativo = w.d4c.trem = false; w.campos = []; w.tiros = w.tiros.filter(s => s.tipo !== 'act4');
  e.ger.ativo = false; e.bomba = e.eterno = e.outra = null; e.laco = false;
  e.semOrigem = false; e.conflitos = [];
  for (const c of e.cortes) c.gasto = true;
  for (const o of [...w.bolas, ...gente(w), ...stands(w)]) {
    if (o.id === dono || o.copia || !h.length) continue;
    const antigo = JSON.parse(h[Math.floor(sorteio(e) * h.length)].s), a = moveis(antigo).find(m => m.id === o.id), q = sorteio(e);
    if (!a) continue;
    if (q < 0.4) copiar(w, o, a.x, a.y);
    else if (q < 0.75) { o.x = a.x; o.y = a.y; o.z = a.z || 0; }
  }
  for (const s of w.tiros) if (sorteio(e) < 0.5) { s.vx *= -1; s.vy *= -1; }
  e.fratura = 0.6;
  e.eventos.push({ tipo: 'colapso' });
}

// Tempo parado é só ritmo zero para quase tudo. As leis são as mesmas: um soco dado agora
// entra na velocidade do outro, e só aparece quando o tempo dele volta a andar.
function pararRitmos(e) {
  const w = e.mundo, solto = livres(e);
  w.n = 1; w.ritmo = 0;
  for (const o of [...moveis(w), ...w.cacos]) {
    if (o.tipo && !infinita(o)) { // o que sai da mão anda um pouco e congela no ar
      const meu = solto.includes(o.dono) || o.dono === 'dio';
      if (o.tipo !== 'punho') o.embalo = (o.embalo ?? (meu ? 0.2 : 0)) - DT;
      o.ritmo = meu && (o.tipo === 'punho' || o.embalo > 0) ? 1 : 0;
    } else o.ritmo = infinita(o) || o.id === 'dio' || solto.includes(o.id) && o.id !== 'jogador' ? 1 : 0;
  }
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
  semDono(e);
  if (e.npc) usarSozinhos(e);
  agirZero(e);
  oscilar(e);
  for (const k in e.espera) e.espera[k] = Math.max(0, e.espera[k] - DT);
  if (e.mundo.fatos.length > 30) e.mundo.fatos.splice(0, 20);
  if (e.paralelo) {
    passo(e.paralelo.mundo, { d4c: !e.npc && controlado(e) === 'd4c' ? dir : null });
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

  if (parouPuro()) { pararRitmos(e); passo(w, dirs); }
  else {
    // Acima de ×60 o futuro chega antes de dar tempo de olhar.
    if (!e.prevendo || e.npc || e.conflitos.length || visaoAtiva(e) || c.ritmo >= 60 || e.salto || e.sonho && w.t < e.sonho.p.de) e.sonho = null;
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
    mover(w, e.real, !e.npc && controlado(e) === 'jogador' && !(e.salto && !dir.x && !dir.y) ? dir : passearLivre(e), DT);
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

if (typeof module !== 'undefined') Object.assign(globalThis, { limitar, sorteio, stands, gente, vivos, veiculos, semEu, fato, lugarLivre, novoDestino, passear, quebrarCelula, quebrarFixo, soltarCacos, soltarBloco, controlado });
if (typeof module !== 'undefined') module.exports = { DT, IDS, criarExperimento, avancar, apagarTempo, devolverTempo, prepararParar, pararTempo, soltarTempo, prepararVoltar, voltarNoTempo, alternarCeu, alternarZero, alternarBomba, explodir, atravessar, trazerVizinho, atirarUnha, atirarAct4, alternarCalamidade, alternarInfinito, lancarAzul, lancarVermelho, lancarRoxo, alternarTrem, abrirVazio, provocar, usarSozinhos, saltar, vivos, ligarTodos, stands, controlado, trocar, livres, prever, medir, massa, contato, ferir, explodirEm, quebrarCelula, clonar, moveis, visaoAtiva };
