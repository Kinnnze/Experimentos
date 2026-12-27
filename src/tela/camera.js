// Câmera livre em terceira pessoa. Não usa three: guarda a pose e `aplicar(cam)` a copia para a câmera da cena.
// giro: 0 olha para +z (igual a `olhar`); inclina: + para cima, − para baixo.
import { limitar, mistura, girarPara } from '../sim/base.js';
import { raio, solidoEm, alturaEm, noLugar } from '../sim/voxel.js';
import { enxerga } from '../sim/leis.js';
import { marcavel } from './pontaria.js';
const CIMA = .92, BAIXO = -1.45, FOLGA = .2, MIN = .75, ALTURA = .55;
const cheio = (w, x, y, z) => y <= alturaEm(w, x, z) || solidoEm(w, x, y, z);
// O raio do mundo anda em passos de 20 cm; aqui o ponto de batida é refinado, senão a câmera treme ao girar.
export function raioFino(w, o, dx, dy, dz, max) {
  const r = raio(w, o.x, o.y, o.z, dx, dy, dz, max); if (!r) return max;
  let a = Math.max(0, r.d - .2), b = r.d; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (cheio(w, o.x + dx * m, o.y + dy * m, o.z + dz * m)) b = m; else a = m; } return a;
}
export function criarCamera({ ajustes }) {
  const c = {
    x: 0, y: 5, z: -8, giro: 0, inclina: -.22, fov: 62, rolo: 0, dist: 5, primeira: false, mira: null, miraCrua: null, miraFundo: null, alvo: null, puxa: 0, apontar: false, ap: 0, largura: 640, altura: 360,
    seguindo: null, f: { x: 0, y: 0, z: 1 }, dir: { x: -1, y: 0, z: 0 }, cima: { x: 0, y: 1, z: 0 },
  };
  let px = 0, py = 0, pz = 0, vAlt = 0, ey = 0, sobe = 0, tem = false, zoom = ajustes.v.zoom, zoomA = zoom, segura = 0, trauma = 0, tt = 0, abre = 0, ult = null, rumo = null, tSalvar = 0, ombroLado = 1;
  function eixos() {
    const cp = Math.cos(c.inclina), sp = Math.sin(c.inclina), sg = Math.sin(c.giro), cg = Math.cos(c.giro);
    c.f.x = sg * cp; c.f.y = sp; c.f.z = cg * cp; c.dir.x = -cg; c.dir.z = sg; c.cima.x = -sg * sp; c.cima.y = cp; c.cima.z = -cg * sp;
  }
  c.girar = (dx, dy) => { c.giro -= dx; c.inclina = limitar(c.inclina - dy, BAIXO, CIMA); };
  c.olharPara = (x, y, z) => { c.giro = Math.atan2(x - px, z - pz); c.inclina = limitar(Math.atan2(y - py, Math.hypot(x - px, z - pz)), BAIXO, CIMA); };
  c.aproximar = k => { zoom = limitar(zoom < MIN && k > 1 ? MIN * 1.3 : zoom * k, .5, 14); if (zoom < MIN) zoom = .5; tSalvar = 1; };
  c.trocarOmbro = () => { ombroLado *= -1; };
  c.tremer = v => { trauma = Math.min(1, trauma + v * ajustes.v.tremor / 100); };
  c.saltar = () => { tem = false; c.apontar = false; c.ap = 0; M.id = null; };
  // `e`: quem é seguido. ajuda: { toque, olhando } liga a leve ajuda de mira.
  c.atualizar = (w, e, dt, op) => noLugar(w, e, () => seguir(w, e, dt, op)); // quem está num lugar sem cidade não bate a câmera em prédios
  const seguir = (w, e, dt, { correndo = false, ajuda = null, livre = false } = {}) => {
    if (!e) { eixos(); return c; } dt = Math.min(dt, .1);
    if (!tem || Math.hypot(e.x - px, e.y + ALTURA - py, e.z - pz) > 9) { px = e.x; py = e.y + ALTURA; pz = e.z; ey = e.y; vAlt = sobe = 0; tem = true; c.dist = Math.min(c.dist, 3); }
    if (c.seguindo !== e.id) { c.seguindo = e.id; rumo = null; }
    // o ponto seguido corre atrás com um atraso de poucos centímetros, nunca mais que 0,7 m
    const k = 1 - Math.exp(-dt * 24); // a altura segue por mola sem sobra, que já conta com a subida média: degrau, meio-fio e escalada não dão tranco
    px += (e.x - px) * k; pz += (e.z - pz) * k; { const n = Math.ceil(dt * 90), W = 13; if (dt) sobe += (limitar((e.y - ey) / dt, -14, 14) - sobe) * (1 - Math.exp(-dt * 9)); const quer = sobe * .8; ey = e.y; for (let i = 0, h = dt / n; i < n; i++) { vAlt += ((e.y + ALTURA - py) * W * W - 2 * W * (vAlt - quer)) * h; py += vAlt * h; } }
    const ax = px - e.x, ay = py - e.y - ALTURA, az = pz - e.z, atraso = Math.hypot(ax, ay, az); if (atraso > .7) { const q = .7 / atraso; px = e.x + ax * q; py = e.y + ALTURA + ay * q; pz = e.z + az * q; }
    if (ajuda) ajudar(w, e, dt, ajuda); else ult = null;
    eixos();
    c.ap += ((c.apontar && !livre ? 1 : 0) - c.ap) * (1 - Math.exp(-dt * (c.apontar ? 13 : 9))); if (c.ap < .002) c.ap = 0;
    zoomA += (zoom - zoomA) * (1 - Math.exp(-dt * 12)); c.primeira = zoom < MIN && !livre; if (c.primeira) zoomA = Math.min(zoomA, zoom);
    // pivô: cabeça + ombro, achado por um raio que sai do corpo (nunca atravessa parede fina)
    const om = ajustes.v.ombro && !c.primeira ? ombroLado * (ajustes.v.canhoto ? -1 : 1) * .62 * limitar((zoomA - .8) / 2, 0, 1) * limitar((13 - zoomA) / 5, .3, 1) * (1 + c.ap * .4) : 0;
    const o = { x: e.x, y: e.y, z: e.z }; let vx = px + c.dir.x * om - e.x, vy = py - e.y, vz = pz + c.dir.z * om - e.z; const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    const pv = Math.max(0, Math.min(vl, raioFino(w, o, vx, vy, vz, vl + FOLGA) - FOLGA)), P = { x: e.x + vx * pv, y: e.y + vy * pv, z: e.z + vz * pv };
    if (c.primeira) { const q = Math.min(.15, Math.max(0, raioFino(w, P, c.f.x, c.f.y, c.f.z, .5) - .25)); c.x = P.x + c.f.x * q; c.y = P.y + c.f.y * q; c.z = P.z + c.f.z * q; c.dist = 0; }
    else {
      const alc = (ox, oy, max) => { // raio do pivô até um canto da câmera
        let x = -c.f.x * max + c.dir.x * ox + c.cima.x * oy, y = -c.f.y * max + c.cima.y * oy, z = -c.f.z * max + c.dir.z * ox + c.cima.z * oy; const l = Math.hypot(x, y, z) || 1, q = raioFino(w, P, x / l, y / l, z / l, l + FOLGA); return q >= l + FOLGA ? max : Math.max(0, (q - FOLGA) * max / l);
      };
      const D = Math.max(MIN, mistura(zoomA, Math.min(zoomA, 2.9), c.ap)); let duro = alc(0, 0, D); for (const [a, b] of [[FOLGA, FOLGA], [-FOLGA, FOLGA], [FOLGA, -FOLGA], [-FOLGA, -FOLGA]]) duro = Math.min(duro, alc(a, b, D));
      // bigodes: sentem a parede antes, e a câmera já vem chegando macio em vez de pular
      let quer = duro; for (const a of [-.3, .3]) quer = Math.min(quer, mistura(alc(a * D, 0, D), D, .55));
      if (quer < c.dist - .05) segura = .25; else segura -= dt;
      if (quer < c.dist) c.dist += (quer - c.dist) * (1 - Math.exp(-dt * 11)); else if (segura <= 0) c.dist += (quer - c.dist) * (1 - Math.exp(-dt * 5));
      c.dist = Math.min(c.dist, duro);
      for (let i = 0; i < 12; i++) { c.x = P.x - c.f.x * c.dist; c.y = P.y - c.f.y * c.dist; c.z = P.z - c.f.z * c.dist; if (c.dist < .05 || !cheio(w, c.x, c.y - .08, c.z) && !cheio(w, c.x, c.y + .08, c.z)) break; c.dist = Math.max(0, c.dist - .12); }
    }
    c.pivo = P; c.esconderCorpo = c.dist < .7;
    // campo de visão: abre ao correr; em pé, garante largura suficiente
    const vel = Math.hypot(e.vx || 0, e.vz || 0); abre += (limitar((vel - 5) / 14, 0, 1) * .75 + (correndo && vel > 2 ? .25 : 0) - abre) * (1 - Math.exp(-dt * 5));
    const asp = c.largura / c.altura, base = (ajustes.v.campo + abre * 11) * (1 - .2 * c.ap), h = 2 * Math.atan(Math.tan(base * .5 * Math.PI / 180) * Math.max(asp, Math.min(1, asp * 1.75))); c.fov = limitar(2 * Math.atan(Math.tan(h / 2) / asp) * 180 / Math.PI, 40, 116);
    // tremor: desloca só o quadro desenhado, nunca o ponto da mira
    trauma = Math.max(0, trauma - dt * 1.5); tt += dt * 34; const q = trauma * trauma; c.tx = Math.sin(tt * 1.13) * q * .028; c.ty = Math.sin(tt * 1.71 + 2) * q * .028; c.rolo = Math.sin(tt * .9 + 4) * q * .03;
    if (tSalvar > 0 && (tSalvar -= dt) <= 0) ajustes.guardar({ zoom });
    mirar(w, e, dt); return c;
  };
  // ---- alvo marcado
  // Quanto a mira pode estar longe da pessoa (rad, já descontado o corpo dela) e ainda assim valer: largo de perto, mais justo de longe.
  const FORCA = { nao: 0, fraca: .55, normal: 1, forte: 1.55 }, forca = () => c.toque ? FORCA[ajustes.v.ajudaMira] ?? (ajustes.v.ajudaMira ? 1 : 0) : 0;
  const cone = d => Math.max(limitar(.24 - d * .026, 0, .19), limitar(.142 - d * .0021, .045, .135)) * forca(), GUARDA = 1.3, ATE = 60; // GUARDA: até onde um alvo já marcado continua marcado
  const angulo = l => { const x = l.x - c.x, y = l.y - c.y, z = l.z - c.z, d = Math.hypot(x, y, z) || 1, frente = x * c.f.x + y * c.f.y + z * c.f.z; return { l, x, y, z, d, a: Math.max(0, Math.acos(limitar(frente / d, -1, 1)) - Math.atan(l.r / d) * .8) }; };
  const aVista = (w, q) => { for (const h of [0, .35]) { const y = q.l.y + h - c.y, d = Math.hypot(q.x, y, q.z); if (!raio(w, c.x, c.y, c.z, q.x / d, y / d, q.z / d, d - .5)) return true; } return false; };
  const M = { id: null, some: 0, novo: null, quer: 0 };
  function marcar(w, e, dt, exato) { // exato: quem está bem no centro
    const f = forca(); if (!f) { M.id = exato || null; c.puxa = 0; return exato ? w.lutadores.find(l => l.id === exato) : null; }
    const L = []; let atual = null; for (const l of w.lutadores) { if (!marcavel(w, e, l)) continue; const de = Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z); if (de > ATE) continue; const q = angulo(l); q.k = q.a / cone(de); q.de = de; if (l.id === M.id) atual = q; else if (q.k < 1) L.push(q); }
    if (atual) { if (atual.k > GUARDA) atual = null; else { M.some = aVista(w, atual) ? 0 : M.some + dt; if (M.some > .45) atual = null; } }
    L.sort((a, b) => a.k + a.de * .004 - b.k - b.de * .004); let melhor = null; for (let i = 0; i < Math.min(L.length, 4); i++) if (aVista(w, L[i])) { melhor = L[i]; break; }
    // só troca de pessoa quando a mira foi mesmo para cima da outra
    if (atual && melhor && (melhor.l.id === exato && atual.k > .25 || melhor.k + .35 < atual.k)) { M.quer = M.novo === melhor.l.id ? M.quer + dt : 0; M.novo = melhor.l.id; if (M.quer > .1) atual = null; } else M.novo = null;
    const r = atual || melhor; if (!r) { M.id = null; M.some = 0; c.puxa = 0; return null; } if (r.l.id !== M.id) { M.id = r.l.id; M.some = M.quer = 0; M.novo = null; }
    c.puxa = limitar((GUARDA - r.k) / (GUARDA - 1), 0, 1) * mistura(1, mistura(1, .5, limitar((r.de - 5) / 6, 0, 1)), limitar((r.k - .3) / .7, 0, 1)); M.k = r.k; return r.l;
  }
  c.freio = 1; // multiplica o giro do toque: menor quando a mira passa por cima de alguém
  // Com alguém marcado, a câmera acompanha parte do andar dela. O resto é da mão.
  function ajudar(w, e, dt, { olhando }) {
    eixos(); const l = M.id && w.lutadores.find(q => q.id === M.id && !q.morto); c.freio = 1; if (!l) { ult = null; return; } const m = angulo(l), k = M.k ?? 1;
    c.freio = mistura(.5, 1, limitar(k, 0, 1));
    const g = Math.atan2(m.x, m.z), i = Math.atan2(m.y, Math.hypot(m.x, m.z));
    if (ult?.id === l.id && olhando) { const dg = Math.atan2(Math.sin(g - ult.g), Math.cos(g - ult.g)), f = Math.min(.8, (c.apontar ? .6 : .4) * Math.sqrt(forca())) * limitar(1.3 - k, 0, 1); if (Math.abs(dg) < .12) { c.giro += dg * f; c.inclina = limitar(c.inclina + (i - ult.i) * f, BAIXO, CIMA); } }
    ult = { id: l.id, g, i }; c.ajudaEm = l.id;
  }
  // Ponto do mundo no centro da tela (`miraCrua`), quem está marcado (`alvo`) e o ponto que vale (`mira`).
  function mirar(w, e, dt) {
    const P = c.pivo, ini = Math.max(0, (P.x - c.x) * c.f.x + (P.y - c.y) * c.f.y + (P.z - c.z) * c.f.z), ox = c.x + c.f.x * ini, oy = c.y + c.f.y * ini, oz = c.z + c.f.z * ini, MAX = 90;
    const r = raio(w, ox, oy, oz, c.f.x, c.f.y, c.f.z, MAX); let d = r ? r.d : MAX, quem = null;
    const testa = o => { const x = o.x - ox, y = o.y - oy, z = o.z - oz, t = x * c.f.x + y * c.f.y + z * c.f.z; if (t < .2 || t > d + o.r) return; const h2 = x * x + y * y + z * z - t * t; if (h2 > o.r * o.r) return; const q = t - Math.sqrt(o.r * o.r - h2); if (q < d) { d = Math.max(.2, q); quem = o; } };
    for (const b of w.corpos) if (b.r > .25 && enxerga(w, e, b)) testa(b);
    for (const l of w.lutadores) if (marcavel(w, e, l)) testa(l);
    c.miraCrua = { x: ox + c.f.x * d, y: oy + c.f.y * d, z: oz + c.f.z * d }; c.alcance = d;
    const m = marcar(w, e, dt, quem?.tipo === 'lutador' ? quem.id : null), k = m ? c.puxa : 0; c.alvo = m ? m.id : null;
    if (!k) { c.mira = { ...c.miraCrua }; c.miraFundo = null; return; }
    // o centro da tela na profundidade da pessoa: é entre ele e ela que a ajuda puxa
    const D = Math.hypot(m.x - ox, m.y - oy, m.z - oz), p = c.miraFundo = { x: ox + c.f.x * D, y: oy + c.f.y * D, z: oz + c.f.z * D }; c.mira = { x: mistura(p.x, m.x, k), y: mistura(p.y, m.y, k), z: mistura(p.z, m.z, k) };
  }
  // Direção do mundo para um comando na tela: x direita, y frente.
  c.rumo = (x, y) => { const s = Math.sin(c.giro), k = Math.cos(c.giro); return { mx: s * y - k * x, mz: k * y + s * x }; };
  // Ponto do mundo em pixels: { x, y, frente }
  c.projetar = (x, y, z) => {
    const dx = x - c.x, dy = y - c.y, dz = z - c.z, p = dx * c.f.x + dy * c.f.y + dz * c.f.z, h = c.altura / 2 / Math.tan(c.fov * Math.PI / 360), q = Math.max(.05, Math.abs(p));
    return { x: c.largura / 2 + (dx * c.dir.x + dz * c.dir.z) / q * h, y: c.altura / 2 - (dx * c.cima.x + dy * c.cima.y + dz * c.cima.z) / q * h, frente: p > 0, d: Math.hypot(dx, dy, dz) };
  };
  c.tamanho = (l, a) => { c.largura = l; c.altura = a; };
  // Quanto um fato sacode a câmera
  c.fatos = lista => { for (const f of lista) { if (f.x === undefined) continue; const d = Math.hypot(f.x - c.x, f.y - c.y, f.z - c.z); if (f.t === 'explosao') c.tremer(limitar(Math.sqrt((f.E || 1e4) / 2e5) * 9 / (d + 6), 0, .8)); else if (f.t === 'desabou') c.tremer(limitar(8 / (d + 8), 0, .5)); else if (f.t === 'quebrou' && d < 12) c.tremer(.035); else if (f.t === 'dano' && f.alvo === c.seguindo) c.tremer(limitar((f.n || 0) / 45, .04, .5)); } };
  c.aplicar = cam => { // PerspectiveCamera do three
    cam.position.set(c.x, c.y, c.z); cam.up.set(0, 1, 0); const g = c.giro + (c.tx || 0), i = c.inclina + (c.ty || 0), q = Math.cos(i);
    cam.lookAt(c.x + Math.sin(g) * q, c.y + Math.sin(i), c.z + Math.cos(g) * q); if (c.rolo) cam.rotateZ(c.rolo);
    const a = c.largura / c.altura; if (Math.abs(cam.fov - c.fov) > .01 || cam.aspect !== a) { cam.fov = c.fov; cam.aspect = a; cam.updateProjectionMatrix(); }
  };
  // Espectador: segue outro lutador devagar, de frente para onde ele olha, até a pessoa girar por conta própria.
  c.assistir = (e, dt) => { rumo ??= 0; if (e) c.giro = girarPara(c.giro, e.olhar || 0, 1 - Math.exp(-dt * .5)); };
  c.voltarA = (e, giro) => { tem = false; zoom = zoomA = ajustes.v.zoom < MIN ? .5 : ajustes.v.zoom; c.dist = 2; c.giro = giro ?? e?.olhar ?? 0; c.inclina = -.18; trauma = 0; };
  return c;
}
