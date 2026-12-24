// A física. Quatro leis valem para tudo que existe, e os poderes só mexem nelas:
// 1. deslocar: todo movimento passa pelo espaço, que pode estar dividido, dobrado ou furado.
// 2. contato: todo choque conserva momento, e a energia é ½·μ·v².
// 3. ferir: todo dano vem dessa energia, seja soco, carro, entulho ou explosão.
// 4. ritmo: cada coisa tem o próprio tempo. Parada, ela guarda o impulso que recebe.
const LIMIAR = 2.5, DANO = 0.6;  // J que um corpo aguenta sem sentir, e vida perdida por J acima disso
const LUZ = 92, ALCANCE_AZUL = 420, ALCANCE_VAZIO = 330; // px
const VIDA = 100, VIDA_GENTE = 45, VIDA_CARRO = 130, RENASCE = 5;

// soco: [massa, velocidade, espera]; tiro: [tipo, massa, velocidade, espera, quantos]
const ARMAS = {
  jogador: { soco: [1.7, 760, 0.6], tiro: ['pedra', 0.55, 720, 1, 1] },
  dio: { soco: [0.3, 900, 0.14], tiro: ['faca', 0.16, 1000, 1.1, 3] },
  mandom: { soco: [0.8, 720, 0.5], tiro: ['bala', 0.17, 1500, 0.9, 1] },
  ceu: { soco: [0.45, 1000, 0.22], tiro: ['faca', 0.2, 1100, 0.6, 1] },
  ger: { soco: [0.32, 900, 0.15], tiro: ['raio', 0.2, 1350, 0.9, 1] },
  kq: { soco: [1, 740, 0.5], tiro: ['bomba', 0.5, 430, 1.8, 1] },
  d4c: { soco: [1.2, 760, 0.5], tiro: ['bala', 0.17, 1500, 0.9, 1] },
  tusk: { soco: [0.8, 740, 0.45], tiro: ['unha', 0.3, 900, 0.55, 1] },
  wou: { soco: [0.9, 740, 0.55], tiro: ['pedra', 0.5, 700, 1, 1] },
  gojo: { soco: [1.1, 860, 0.4], tiro: ['energia', 0.35, 950, 0.7, 1] },
  gente: { soco: [0.55, 640, 0.5], tiro: ['chinelo', 0.35, 640, 1, 1] },
};
const RAIO_TIRO = { faca: 6, bala: 5, pedra: 10, bomba: 11, energia: 11, chinelo: 9, raio: 6, unha: 7 };

const massa = o => o.m || 2 * (o.r / 20) ** 2;
const naVia = o => o.via !== undefined && !o.solto;
const passoDe = o => DT * (o.ritmo ?? 1);
// Velocidade como quem assiste vê: a própria vezes o ritmo do tempo daquela coisa.
const pressa = (w, o) => (o.ritmo ?? 1) * (w.n || 1);
const protegido = o => o.id === 'd4c' && o.trem && !o.longe;
const infinita = o => o.tipo === 'act4';

// ---------- lei 1: o espaço ----------
// Infinito: dg/ds = −g/D, então g = g₀·e^(−s/D). A distância encolhe para sempre e nunca acaba.
function zeno(G, o, rel) {
  if (!rel || o === G) return;
  const soma = G.r + o.r, d0 = Math.hypot(rel[0], rel[1]) || 1, g0 = d0 - soma, dx = o.x - G.x, dy = o.y - G.y, d = Math.hypot(dx, dy);
  if (g0 < 0) return;
  const mx = dx - rel[0], my = dy - rel[1], l2 = mx * mx + my * my;
  const u = l2 ? limitar(-(rel[0] * mx + rel[1] * my) / l2, 0, 1) : 0, perto = Math.hypot(rel[0] + mx * u, rel[1] + my * u);
  const pula = perto < soma && l2 > 0, g = pula ? g0 - Math.sqrt(l2) : d - soma; // passo que atravessaria o campo inteiro
  if (!pula && (g >= g0 || g >= CAMPO)) return;
  const novo = Math.max(1e-6, g0 > CAMPO ? CAMPO * Math.exp(-(CAMPO - g) / CAMPO) : g0 * Math.exp(-(g0 - g) / CAMPO));
  const nx = pula ? rel[0] / d0 : dx / d, ny = pula ? rel[1] / d0 : dy / d;
  o.x = G.x + nx * (soma + novo); o.y = G.y + ny * (soma + novo);
}

// Love Train: a parede de luz é um vão entre dimensões. O que entra nela sai diante de outra pessoa,
// com a mesma velocidade. Uma em cada quatro vezes, essa pessoa está numa dimensão que não é esta.
function outraVitima(w, menos) {
  const l = vivos(w).filter(o => o !== menos && !protegido(o) && o.solido !== false);
  return l.length ? l[Math.floor(sorteio(w) * l.length)] : null;
}
function cairNoVao(w, D, o, x0, y0) {
  const R = LUZ + o.r * 0.5, d0 = Math.hypot(x0 - D.x, y0 - D.y), dx = o.x - x0, dy = o.y - y0, l2 = dx * dx + dy * dy;
  const u = l2 ? limitar(-((x0 - D.x) * dx + (y0 - D.y) * dy) / l2, 0, 1) : 0;
  if (Math.hypot(x0 + dx * u - D.x, y0 + dy * u - D.y) >= R) return false;
  const anda = o.hp !== undefined && !naVia(o) && o.via === undefined && !(o.tonto > 0);
  if (anda || d0 < R - 2 && o.via === undefined && o.hp !== undefined) { // quem só caminha escorrega pela luz
    const a = Math.atan2(o.y - D.y, o.x - D.x); o.x = D.x + Math.cos(a) * R; o.y = D.y + Math.sin(a) * R;
    return false;
  }
  w.desviados = (w.desviados || 0) + 1;
  if (naVia(o)) soltarDaVia(o);
  w.brilhos.push({ x: Math.round(o.x), y: Math.round(o.y), t: w.t, luz: true });
  fato(w, 'desviou', D);
  const v = Math.hypot(o.vx, o.vy) || 1, p = sorteio(w) < 0.25 && o.hp === undefined ? null : outraVitima(w, D);
  if (!p || p === o) { if (o.hp === undefined) o.some = true; else { o.x = x0; o.y = y0; o.vx *= -1; o.vy *= -1; } return true; }
  const a = sorteio(w) * 6.28, s = p.r + o.r + 60;
  o.x = p.x + Math.cos(a) * s; o.y = p.y + Math.sin(a) * s;
  o.vx = -Math.cos(a) * v; o.vy = -Math.sin(a) * v;
  if (o.tipo === 'unha') { o.resta = 90; o.tipo = 'bala'; o.vida = 0.4; }
  if (o.voa) { const s0 = Math.hypot(o.ax, o.ay) || 1; o.ax = o.vx / v * s0; o.ay = o.vy / v * s0; }
  w.brilhos.push({ x: Math.round(o.x), y: Math.round(o.y), t: w.t, luz: true });
  return true;
}

// O único jeito de sair do lugar. `ctx` tem quem está dobrando o espaço agora.
function deslocar(w, o, dx, dy, ctx) {
  const x0 = o.x, y0 = o.y;
  o.x += dx; o.y += dy;
  if (infinita(o)) return false; // rotação infinita não respeita distância nem dimensão
  let furou = false;
  if (ctx.D && o !== ctx.D && o.dono !== 'd4c' && o.solido !== false && !(o.tipo === 'unha' && !o.furou)) furou = cairNoVao(w, ctx.D, o, x0, y0);
  else if (ctx.D && o.tipo === 'unha' && !o.furou && Math.hypot(o.x - ctx.D.x, o.y - ctx.D.y) < LUZ) { o.furou = true; o.vx *= 0.55; o.vy *= 0.55; o.resta *= 0.55; } // o giro dourado passa, mas fraco
  if (ctx.G && o.dono !== 'gojo') { if (furou) ctx.antes.set(o, [o.x - ctx.G.x, o.y - ctx.G.y]); else zeno(ctx.G, o, ctx.antes.get(o)); }
  return furou;
}

// Azul encolhe o espaço e Vermelho estica, com o dobro da força. Não é um empurrão: o próprio
// lugar escorre, então pena e ônibus são levados igual. O estrago vem do que bate no quê.
function fluxo(f, x, y) {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1, R = f.tipo === 'azul' ? ALCANCE_AZUL : 330;
  if (d >= R || f.voa > 0) return null;
  const u = (f.tipo === 'azul' ? -520 : 1040) * Math.min(1, d / 50) * (1 - d / R);
  return [dx / d * u, dy / d * u];
}
function dobrarEspaco(w, corpos, ctx) {
  const dt = DT * Math.max(0, w.ritmo ?? 1);
  if (!dt || !w.campos.length) return;
  const P = plantaDe(w.W, w.H);
  for (const f of w.campos) {
    if (f.atraso > 0) { f.atraso -= dt; continue; }
    if (f.voa > 0) {
      f.voa -= dt;
      ctx.antes.set(f, ctx.G && [f.x - ctx.G.x, f.y - ctx.G.y]);
      f.vx = f.ax; f.vy = f.ay; deslocar(w, f, f.ax * dt, f.ay * dt, ctx); f.ax = f.vx; f.ay = f.vy;
      if (f.some) { f.vida = 0; continue; }
      if (temPredio(w, f.x, f.y) || corpos.some(o => o.id !== f.dono && o.dono !== f.dono && Math.abs(o.x - f.x) + Math.abs(o.y - f.y) < o.r + 26)) f.voa = 0;
      if (!(f.voa > 0)) { f.voa = 0; fato(w, 'vermelho', f); w.brilhos.push({ x: Math.round(f.x), y: Math.round(f.y), t: w.t, vermelho: true }); }
      continue;
    }
    f.vida -= dt;
    if (f.tipo === 'vazio') { // informação sem fim: quem está dentro sabe de tudo e não consegue fazer nada
      for (const o of vivos(w)) if (o.id !== f.dono && o.solido !== false && !protegido(o) && !o.zero && Math.hypot(o.x - f.x, o.y - f.y) < ALCANCE_VAZIO) { o.tonto = Math.max(o.tonto || 0, 0.12); o.vazio = 0.3; }
      continue;
    }
    const k = 1 - Math.exp(-(f.tipo === 'azul' ? 5 : 16) * dt);
    for (const o of corpos) {
      if (o.id === f.dono || infinita(o) || o.tipo === 'roxo' || o.solido === false || protegido(o) || o.zero) continue;
      const u = fluxo(f, o.x, o.y);
      if (!u) continue;
      if (naVia(o)) { if (Math.hypot(u[0], u[1]) < 200) continue; soltarDaVia(o); }
      o.vx += (u[0] - o.vx) * k; o.vy += (u[1] - o.vy) * k;
      if (o.tonto !== undefined && Math.hypot(u[0], u[1]) > 260) o.tonto = Math.max(o.tonto, 0.2);
      if (o.hp !== undefined && f.dono) o.agressor = f.dono;
    }
    // O prédio não sai do lugar, então quem estica é a parede.
    P.celulas.forEach((c, i) => { if (w.celulas[i] > 0) { const u = fluxo(f, c.x + 40, c.y + 40); if (u) { const E = (u[0] * u[0] + u[1] * u[1]) / 1e4 * (f.tipo === 'azul' ? 3 : 14) * dt; if (E > 0.4) quebrarCelula(w, i, E, u[0], u[1], true); } } });
    for (const q of w.fixos) { const u = fluxo(f, q.x, q.y); if (u && (q.vida -= (u[0] * u[0] + u[1] * u[1]) / 1e4 * 5 * dt) <= 0) quebrarFixo(w, q, u[0], u[1]); }
  }
  // Convergência e divergência no mesmo ponto: nasce massa imaginária.
  const v = w.campos.find(f => f.tipo === 'vermelho' && !(f.atraso > 0) && w.campos.some(a => a.tipo === 'azul' && Math.hypot(a.x - f.x, a.y - f.y) < 80));
  if (v) {
    const a = w.campos.find(q => q.tipo === 'azul' && Math.hypot(q.x - v.x, q.y - v.y) < 80), l = Math.hypot(v.ax, v.ay) || 1;
    w.campos = w.campos.filter(f => f !== a && f !== v);
    w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'roxo', dono: v.dono, x: a.x, y: a.y, vx: v.ax / l * 760, vy: v.ay / l * 760, r: 62, vida: 2.6 });
    fato(w, 'roxo', a);
  }
  w.campos = w.campos.filter(f => f.vida > 0);
}

// ---------- lei 3: dano ----------
// Vida perdida = 0,6 × (energia − 2,5 J). Devolve quanto doeu.
function ferir(w, o, E, autor, direto) {
  if (o.hp === undefined || o.morto > 0 || o.nasceu > 0 || o.solido === false || !(E > LIMIAR)) return 0;
  if (protegido(o) && !direto) { // o azar do D4C cai em outra pessoa
    const v = outraVitima(w, o); w.desviados = (w.desviados || 0) + 1; fato(w, 'desviou', o);
    return v ? ferir(w, v, E, autor, true) : 0;
  }
  if (o.zero) return 0; // Requiem: o golpe nunca chega a acontecer
  const d = Math.min(400, (E - LIMIAR) * DANO), gente = o.via === undefined;
  o.hp -= d;
  if (autor && autor !== o.id) o.agressor = autor;
  if (gente) {
    if (o.golpes !== undefined && d > 1) o.golpes++;
    if (d > 7) o.tonto = Math.max(o.tonto || 0, Math.min(0.55, 0.1 + d / 90));
    if (o.pelo !== undefined) { o.medo = 3; o.confusa = Math.max(o.confusa, 0.3); }
    if (d >= 1) fato(w, 'dano', o, Math.min(1, 0.25 + d / 40), Math.round(d));
  }
  return d;
}
// Muda a velocidade de uma vez. Quanto mais seco o tranco, mais dói.
function tranco(w, o, dvx, dvy, autor) {
  if (o.zero || protegido(o)) { if (protegido(o)) ferir(w, o, massa(o) * (dvx * dvx + dvy * dvy) / METRO ** 2 / 2, autor); return; }
  empurrar(o, dvx, dvy);
  const v = Math.hypot(dvx, dvy);
  if (o.tonto !== undefined && v > 160) o.tonto = Math.max(o.tonto, limitar(v / 1100, 0.15, 0.6));
  ferir(w, o, massa(o) * (v / METRO) ** 2 / 2, autor);
}
function soltarDaVia(c) { if (!naVia(c)) return; c.solto = true; c.vx = Math.cos(c.ang) * c.v; c.vy = Math.sin(c.ang) * c.v; c.giro ||= 0; }
function empurrar(o, dvx, dvy) {
  if (naVia(o)) { if (Math.hypot(dvx, dvy) < 60) { o.v = Math.max(0, o.v + dvx * Math.cos(o.ang) + dvy * Math.sin(o.ang)); return; } soltarDaVia(o); o.giro = (dvx * Math.sin(o.ang) - dvy * Math.cos(o.ang)) / 90; }
  o.vx += dvx; o.vy += dvy;
}
// Onda de choque: o impulso cai com a distância e depende do tamanho exposto e da massa.
function explodirEm(w, x, y, raio, forca, E, autor, menos) {
  for (const o of [...stands(w), ...veiculos(w), ...w.bolas, ...gente(w), ...w.tiros, ...w.cacos]) {
    if (o === menos || infinita(o) || o.tipo === 'roxo' || o.solido === false || o.id === 'gojo' && o.infinito) continue;
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, k = 1 - d / raio;
    if (k > 0) { const v = forca * k * Math.min(1.6, o.r / 22 * 2.42 / massa(o)); tranco(w, o, dx / d * v, dy / d * v, autor); }
  }
  P_estrondo(w, x, y, raio * 0.8, E);
  fato(w, 'bomba', { x, y });
}
function P_estrondo(w, x, y, raio, E) {
  plantaDe(w.W, w.H).celulas.forEach((c, i) => { const d = Math.hypot(c.x + LOTE / 2 - x, c.y + LOTE / 2 - y); if (d < raio && w.celulas[i] > 0) quebrarCelula(w, i, E * (1 - d / raio), (c.x - x) * 2, (c.y - y) * 2); });
  for (const f of w.fixos) if (Math.hypot(f.x - x, f.y - y) < raio * 0.8) quebrarFixo(w, f, (f.x - x) * 2, (f.y - y) * 2);
}

// ---------- lei 2: contato ----------
const QUIQUE = o => o.tipo ? 0.15 : o.via !== undefined ? 0.35 : o.hp !== undefined ? 0.1 : o.base ? 1 : 0.4;
function contato(w, a, b, ctx) {
  if (a.dono && (a.dono === b.id || a.dono === b.dono) || b.dono === a.id && b.dono) return;
  if (ctx.G && (ctx.G === a && !infinita(b) || ctx.G === b && !infinita(a))) return; // não existe encostar no fim de um caminho sem fim
  const ra = a.ritmo ?? 1, rb = b.ritmo ?? 1;
  if (ra === 0 && rb === 0) return;
  const soma = a.r + b.r;
  let dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d >= soma) { // tiros correm mais que o próprio tamanho: confere o caminho, não só o fim
    const s = a.tipo ? a : b.tipo ? b : null;
    if (!s || s.px === undefined) return;
    const o = s === a ? b : a, mx = s.x - s.px, my = s.y - s.py, l2 = mx * mx + my * my, u = l2 ? limitar(((o.x - s.px) * mx + (o.y - s.py) * my) / l2, 0, 1) : 0;
    if (Math.hypot(s.px + mx * u - o.x, s.py + my * u - o.y) >= soma) return;
    s.x = s.px + mx * u; s.y = s.py + my * u; dx = a.x - b.x; dy = a.y - b.y; d = Math.sqrt(dx * dx + dy * dy);
  }
  if (d < 0.001) { dx = 1; dy = 0; d = 1; }
  const nx = dx / d, ny = dy / d;
  if (a.tipo && b.tipo && a.tipo !== 'punho' && b.tipo !== 'punho' && a.tipo !== 'roxo' && b.tipo !== 'roxo') return;
  for (const [s, o] of [[a, b], [b, a]]) {
    if (s.tipo === 'roxo') { // massa imaginária: o pedaço que ela cobre deixa de existir
      if (infinita(o) || o.tipo === 'roxo') return;
      if (o.hp !== undefined && o.via === undefined) { if (!o.zero && !(o.nasceu > 0) && o.solido !== false) { o.hp -= 1100 * Math.abs(passoDe(s)); o.agressor = s.dono; o.golpes !== undefined && o.golpes++; } } else o.some = true;
      return;
    }
    if (infinita(s)) {
      if (o.hp === undefined || o.via !== undefined) { empurrar(o, s.vx * 0.3, s.vy * 0.3); return; }
      o.roda = 6; o.agressor = s.dono; o.infinito = false; if (o.id === 'wou') o.ativo = false; if (o.id === 'd4c') o.trem = false;
      if (o.golpes !== undefined) o.golpes++;
      s.some = true; fato(w, 'girou', o); return;
    }
  }
  for (const [s, o] of [[a, b], [b, a]]) if (s.tipo && o.zero) { s.vx = s.vy = 0; s.some = true; fato(w, 'zero', o, 0.5); return; }
  const viaA = naVia(a), viaB = naVia(b), ma = massa(a), mb = massa(b), junto = (a.id === 'ceu' || b.id === 'ceu') && w.visto > 1 ? 1 / w.visto : 1, pa = pressa(w, a) * junto, pb = pressa(w, b) * junto; // o Made in Heaven acompanha o tempo que acelera
  // Afasta os dois, o mais leve mais; quem está no trilho ou parado no tempo só cede se for empurrado.
  if (!a.tipo && !b.tipo) {
    const fa = viaA ? 0 : viaB ? 1 : mb / (ma + mb), s = Math.max(0, soma - d);
    a.x += nx * s * fa; a.y += ny * s * fa; b.x -= nx * s * (1 - fa); b.y -= ny * s * (1 - fa);
    ctx.tocados.add(a); ctx.tocados.add(b);
  }
  const avx = (viaA ? Math.cos(a.ang) * a.v : a.vx) * pa, avy = (viaA ? Math.sin(a.ang) * a.v : a.vy) * pa, bvx = (viaB ? Math.cos(b.ang) * b.v : b.vx) * pb, bvy = (viaB ? Math.sin(b.ang) * b.v : b.vy) * pb;
  let ex = nx, ey = ny, vn = (avx - bvx) * nx + (avy - bvy) * ny;
  const tiro = a.tipo || b.tipo;
  if (tiro) { const v = Math.hypot(avx - bvx, avy - bvy) || 1; ex = -(avx - bvx) / v; ey = -(avy - bvy) / v; vn = -v; } // projétil entrega tudo na direção em que vai
  if (vn >= 0) return;
  const mu = ma * mb / (ma + mb), E = mu * (vn / METRO) ** 2 / 2 + (a.tipo === 'unha' || b.tipo === 'unha' ? 8 : 0), J = -(1 + Math.min(QUIQUE(a), QUIQUE(b))) * mu * vn;
  const da = J / ma / (Math.abs(pa) > 0.05 ? pa : 1), db = J / mb / (Math.abs(pb) > 0.05 ? pb : 1);
  if (ra === 0 || rb === 0) w.guardado = (w.guardado || 0) + J / METRO;
  if (a.zero) { b.vx = b.vy = 0; } else if (b.zero) { a.vx = a.vy = 0; } else { empurrar(a, limitar(da * ex, -4e3, 4e3), limitar(da * ey, -4e3, 4e3)); empurrar(b, limitar(-db * ex, -4e3, 4e3), limitar(-db * ey, -4e3, 4e3)); }
  // Dois que só andam se esbarram. Se um foi arremessado, dói nos dois.
  const andando = o => o.hp !== undefined && o.via === undefined && !(o.tonto > 0);
  if (!(andando(a) && andando(b))) {
    const antesA = a.hp, antesB = b.hp;
    ferir(w, a, E, b.dono || (b.hp !== undefined && b.via === undefined ? b.agressor : b.autor)); ferir(w, b, E, a.dono || (a.hp !== undefined && a.via === undefined ? a.agressor : a.autor));
    for (const [o, q, h] of [[a, b, antesA], [b, a, antesB]]) if (o.azar && o.hp < h && !q.dono) o.azar *= 0.35; // o azar se gasta quando acontece
    if (E > 6) fato(w, tiro ? 'baque' : 'batida', a, limitar(E / 40, 0.15, 1));
  }
  for (const [s, o] of [[a, b], [b, a]]) if (s.tipo) {
    if (s.tipo === 'unha' && o.via === undefined && o.hp !== undefined) o.roda = Math.max(o.roda || 0, 0.9);
    if (s.tipo === 'bomba') { s.some = true; explodirEm(w, s.x, s.y, 150, 520, 70, s.dono); return; }
    if (o.tipo) { if (s.tipo !== 'punho') { s.dono = o.dono; s.vida = Math.max(s.vida || 0, 0.8); } } else s.some = true; // soco rebate projétil
  }
}
// Só compara quem está perto: ordena pela borda esquerda e varre.
function choques(w, corpos, ctx) {
  const l = corpos.map(o => { const tp = o.tipo && o.px !== undefined; return [Math.min(o.x, tp ? o.px : o.x) - o.r, Math.max(o.x, tp ? o.px : o.x) + o.r, Math.min(o.y, tp ? o.py : o.y) - o.r, Math.max(o.y, tp ? o.py : o.y) + o.r, o]; }).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length && l[k][0] < l[i][1]; k++) {
    if (l[k][2] >= l[i][3] || l[k][3] <= l[i][2]) continue;
    const a = l[i][4], b = l[k][4];
    if (!a.some && !b.some) contato(w, a, b, ctx);
  }
}

// ---------- calamidade ----------
// Perseguir o Wonder of U junta azar, seja andando até ele, seja mandando um tiro. O azar é um
// campo: puxa o que estiver solto por perto na direção do azarado. Nada tem alvo marcado; as
// coisas só passam a ter azar de cair nele, e quem machuca é a batida.
function calamidade(w, soltas) {
  const u = w.wou, dt = DT * Math.max(0, w.ritmo ?? 1);
  const gentes = vivos(w), ligado = semEu(u) && u.ativo && !(u.morto > 0) && u.solido;
  if (ligado) for (const o of [...gentes, ...w.tiros]) {
    if (o === u || o.dono === 'wou' || o.copia === 'wou' || o.solido === false) continue;
    let p = o.dono ? gentes.find(q => q.id === o.dono) : o;
    if (!p) continue;
    const dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy) || 1, va = (o.vx * dx + o.vy * dy) / d, meu = Math.abs(passoDe(o));
    if (!(va > 55) || va < 0.85 * Math.hypot(o.vx, o.vy) || d > 1000 || o.tonto > 0) continue; // só conta quem vai mesmo na direção dele
    if (protegido(p)) p = gentes[Math.floor(w.t) * 7 % gentes.length]; // o azar dele é de outra pessoa
    if (p === u) continue;
    p.azar = Math.min(1, (p.azar || 0) + meu * Math.min(3, va / 235) * (0.3 + 230 / (d + 100)) * (o.dono ? 1.2 : 1)); p.perseguiu = 0.5;
  }
  for (const p of gentes) {
    if (!p.azar) continue;
    if (p.perseguiu > 0) p.perseguiu -= dt; else p.azar = Math.max(0, p.azar - dt * 0.12);
    if (!ligado) p.azar = Math.max(0, p.azar - dt * 0.6);
    if (p.azar < 0.15 || !dt) continue;
    const forca = p.azar * p.azar * 1900 * dt;
    const l = soltas.filter(o => o !== p && o.dono !== 'wou' && o.tipo !== 'punho' && !infinita(o) && o.tipo !== 'roxo').map(o => [Math.hypot(o.x - p.x, o.y - p.y), o]).filter(q => q[0] < 620 && q[0] > 20).sort((a, b) => a[0] - b[0]).slice(0, 3);
    for (const [d, o] of l) {
      if (naVia(o)) { o.sorte = (o.sorte || 0) + forca; if (o.sorte < 160) continue; o.sorte = 0; soltarDaVia(o); o.giro = 5; fato(w, 'calamidade', o); }
      const dx = (p.x - o.x) / d, dy = (p.y - o.y) / d, vl = o.vx * -dy + o.vy * dx; // some com o desvio lateral e puxa para ele
      o.vx += dx * forca - -dy * vl * Math.min(1, 5 * dt * p.azar); o.vy += dy * forca - dx * vl * Math.min(1, 5 * dt * p.azar);
      if (o.dono === p.id && o.tipo) o.dono = 'wou';
      o.praga = p.id;
    }
    if (p.azar > 0.55 && sorteio(w) < p.azar * dt * 0.9) { // parafuso que solta, galho que quebra, reboco que cai
      const f = w.fixos.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 300)[0];
      if (f) { quebrarFixo(w, f, (p.x - f.x) * 2, (p.y - f.y) * 2); fato(w, 'calamidade', f); }
      else { const P = plantaDe(w.W, w.H), i = P.celulas.findIndex((c, k) => w.celulas[k] > 0 && Math.hypot(c.x + 40 - p.x, c.y + 40 - p.y) < 150); if (i >= 0) { quebrarCelula(w, i, 1e3, (p.x - P.celulas[i].x) * 2, (p.y - P.celulas[i].y) * 2); fato(w, 'calamidade', p); } }
    }
  }
}

// ---------- luta ----------
// Para onde alguém aponta: o próprio movimento ou, parado, o rival mais perto.
function mirar(w, s, longe = 900) {
  const v = Math.hypot(s.vx, s.vy), l = vivos(w).filter(o => o !== s && o.solido !== false && o.copia !== s.id).map(o => [Math.hypot(o.x - s.x, o.y - s.y) || 1, o]).filter(q => q[0] < longe).sort((a, b) => a[0] - b[0]);
  const alvo = (v > 40 ? l.filter(([d, o]) => ((o.x - s.x) * s.vx + (o.y - s.y) * s.vy) / d / v > 0.55) : l.filter(q => q[1].pelo === undefined).concat(l))[0]?.[1];
  const a = alvo ? Math.atan2(alvo.y - s.y, alvo.x - s.x) : v > 40 ? Math.atan2(s.vy, s.vx) : s.olhar || 0;
  return { alvo, a, x: Math.cos(a), y: Math.sin(a) };
}
function atirar(w, s, [tipo, m, v, , n], mira) {
  if (w.tiros.length > 70) return;
  if (tipo === 'unha') {
    // A unha sai de lado e entra em espiral áurea até o alvo. Numa espiral r = a·e^(bθ), o caminho
    // até o centro é r·√(1+b²)/b, e o ângulo com o raio é atan(1/b).
    const d = mira.alvo ? Math.hypot(mira.alvo.x - s.x, mira.alvo.y - s.y) : 420, lado = w.proximoId % 2 ? 1 : -1, a = mira.a - lado * Math.atan(1 / B_OURO);
    w.tiros.push({ id: 'tiro' + w.proximoId++, tipo, dono: s.id, x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, m, lado, resta: d * Math.sqrt(1 + B_OURO ** 2) / B_OURO });
    fato(w, 'unha', s);
    return;
  }
  for (let i = 0; i < n; i++) {
    const a = mira.a + (i - (n - 1) / 2) * 0.08, x = Math.cos(a), y = Math.sin(a), r = RAIO_TIRO[tipo];
    w.tiros.push({ id: 'tiro' + w.proximoId++, tipo, dono: s.id, x: s.x + x * (s.r - r), y: s.y + y * (s.r - r), vx: x * v, vy: y * v, r, m, vida: 1.4 });
  }
  fato(w, tipo === 'bala' ? 'tiro' : 'arremesso', s, 0.7);
}
function agir(w, s, quer, dt) {
  s.gs = Math.max(0, (s.gs || 0) - dt); s.gt = Math.max(0, (s.gt || 0) - dt);
  if (s.tonto > 0 || s.solido === false || !(quer.soco || quer.tiro)) return;
  const A = ARMAS[s.copia || s.id] || ARMAS.gente;
  if (quer.soco && !s.gs) {
    const [m, v, espera] = A.soco, q = mirar(w, s, 150);
    s.gs = espera; s.olhar = q.a;
    w.tiros.push({ id: 'tiro' + w.proximoId++, tipo: 'punho', dono: s.id, x: s.x + q.x * 5, y: s.y + q.y * 5, vx: q.x * v, vy: q.y * v, r: 11, m, vida: 66 / v });
    fato(w, 'soco', s, 0.4);
  } else if (quer.tiro && !s.gt) { const q = mirar(w, s); s.gt = A.tiro[3]; s.olhar = q.a; atirar(w, s, A.tiro, q); }
}
// Decide sozinho o que fazer: passear, brigar ou fugir.
function pensar(w, s, dt) {
  const povo = s.pelo !== undefined;
  s.pensa = (s.pensa || 0) - dt; s.medo = Math.max(0, (s.medo || 0) - dt);
  if (s.pensa <= 0) {
    s.pensa = 0.5 + sorteio(w) * 0.7; s.lado = sorteio(w) < 0.5 ? -1 : 1; s.gatilho = sorteio(w) < 0.45; s.rival = null;
    if (!w.paz) {
      if (povo) s.rival = s.medo > 0 && s.agressor || null;
      else { const l = stands(w).filter(o => o !== s && o.solido && o.copia !== s.id && Math.hypot(o.x - s.x, o.y - s.y) < 430); if (l.length && sorteio(w) < 0.7) s.rival = l[Math.floor(sorteio(w) * l.length)].id; else if (s.agressor && sorteio(w) < 0.3) s.rival = s.agressor; }
    }
  }
  if (povo && s.confusa > 0 && !s.medo) return { x: 0, y: 0 };
  const r = s.rival && vivos(w).find(o => o.id === s.rival && o.solido !== false);
  if (!r) return passear(w, s, dt, povo ? 0.27 : 0.45);
  const dx = r.x - s.x, dy = r.y - s.y, d = Math.hypot(dx, dy) || 1, x = dx / d, y = dy / d;
  if (povo || s.hp < 22) return { x: -x * (povo ? 0.6 : 0.8), y: -y * (povo ? 0.6 : 0.8), tiro: povo && s.gatilho && d < 260 };
  if (d < s.r + r.r + 36) return { x: -y * 0.3 * s.lado, y: x * 0.3 * s.lado, soco: true };
  return { x: x * 0.6 - y * 0.2 * s.lado, y: y * 0.6 + x * 0.2 * s.lado, tiro: s.gatilho && d > 110 && d < 520 };
}
function morrer(w, o) {
  o.hp = 0; o.morto = RENASCE; o.vx = o.vy = 0; o.tonto = o.roda = 0; o.azar = 0; o.vazio = 0;
  if (o.golpes !== undefined) { o.mortes = (o.mortes || 0) + 1; o.infinito = false; o.trem = false; if (o.id === 'wou') o.ativo = false; }
  const a = w[o.agressor] || w.pessoas.find(p => p.id === o.agressor);
  if (a && a !== o) a.abates = (a.abates || 0) + 1;
  fato(w, 'morreu', o, 1, 0, o.id, o.agressor);
  delete o.agressor; delete o.rival;
}
function renascer(w, o) {
  [o.x, o.y] = lugarLivre(w);
  Object.assign(o, { morto: 0, hp: o.pelo !== undefined ? VIDA_GENTE : VIDA, vx: 0, vy: 0, tonto: 0, nasceu: 1.5 });
  novoDestino(w, o);
  w.brilhos.push({ x: Math.round(o.x), y: Math.round(o.y), t: w.t });
}

if (typeof module !== 'undefined') module.exports = { LIMIAR, DANO, LUZ, ALCANCE_AZUL, ALCANCE_VAZIO, VIDA, VIDA_GENTE, VIDA_CARRO, RENASCE, ARMAS, massa, naVia, passoDe, pressa, protegido, infinita, zeno, deslocar, fluxo, dobrarEspaco, ferir, tranco, soltarDaVia, empurrar, explodirEm, contato, choques, calamidade, mirar, atirar, agir, pensar, morrer, renascer };
