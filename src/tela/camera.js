// Câmera livre em terceira pessoa. Não usa three: guarda a pose e `aplicar(cam)` a copia para a câmera da cena.
// giro: 0 olha para +z (igual a `olhar`); inclina: + para cima, − para baixo.
import { limitar, mistura, girarPara } from '../sim/base.js';
import { raio, solidoEm, alturaEm, noLugar } from '../sim/voxel.js';
import { enxerga } from '../sim/leis.js';
const CIMA = .92, BAIXO = -1.45, FOLGA = .2, MIN = .75, ALTURA = .55;
const cheio = (w, x, y, z) => y <= alturaEm(w, x, z) || solidoEm(w, x, y, z);
// O raio do mundo anda em passos de 20 cm; aqui o ponto de batida é refinado, senão a câmera treme ao girar.
export function raioFino(w, o, dx, dy, dz, max) {
  const r = raio(w, o.x, o.y, o.z, dx, dy, dz, max); if (!r) return max;
  let a = Math.max(0, r.d - .2), b = r.d; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (cheio(w, o.x + dx * m, o.y + dy * m, o.z + dz * m)) b = m; else a = m; } return a;
}
export function criarCamera({ ajustes }) {
  const c = {
    x: 0, y: 5, z: -8, giro: 0, inclina: -.22, fov: 62, rolo: 0, dist: 5, primeira: false, mira: null, alvo: null, largura: 640, altura: 360,
    seguindo: null, f: { x: 0, y: 0, z: 1 }, dir: { x: -1, y: 0, z: 0 }, cima: { x: 0, y: 1, z: 0 },
  };
  let px = 0, py = 0, pz = 0, tem = false, zoom = ajustes.v.zoom, zoomA = zoom, segura = 0, trauma = 0, tt = 0, abre = 0, ult = null, rumo = null, tSalvar = 0, ombroLado = 1;
  function eixos() {
    const cp = Math.cos(c.inclina), sp = Math.sin(c.inclina), sg = Math.sin(c.giro), cg = Math.cos(c.giro);
    c.f.x = sg * cp; c.f.y = sp; c.f.z = cg * cp; c.dir.x = -cg; c.dir.z = sg; c.cima.x = -sg * sp; c.cima.y = cp; c.cima.z = -cg * sp;
  }
  c.girar = (dx, dy) => { c.giro -= dx; c.inclina = limitar(c.inclina - dy, BAIXO, CIMA); };
  c.olharPara = (x, y, z) => { c.giro = Math.atan2(x - px, z - pz); c.inclina = limitar(Math.atan2(y - py, Math.hypot(x - px, z - pz)), BAIXO, CIMA); };
  c.aproximar = k => { zoom = limitar(zoom < MIN && k > 1 ? MIN * 1.3 : zoom * k, .5, 14); if (zoom < MIN) zoom = .5; tSalvar = 1; };
  c.trocarOmbro = () => { ombroLado *= -1; };
  c.tremer = v => { trauma = Math.min(1, trauma + v * ajustes.v.tremor / 100); };
  c.saltar = () => { tem = false; };
  // `e`: quem é seguido. ajuda: { toque, olhando } liga a leve ajuda de mira.
  c.atualizar = (w, e, dt, op) => noLugar(w, e, () => seguir(w, e, dt, op)); // quem está num lugar sem cidade não bate a câmera em prédios
  const seguir = (w, e, dt, { correndo = false, ajuda = null, livre = false } = {}) => {
    if (!e) { eixos(); return c; } dt = Math.min(dt, .1);
    if (!tem || Math.hypot(e.x - px, e.y + ALTURA - py, e.z - pz) > 9) { px = e.x; py = e.y + ALTURA; pz = e.z; tem = true; c.dist = Math.min(c.dist, 3); }
    if (c.seguindo !== e.id) { c.seguindo = e.id; rumo = null; }
    // o ponto seguido corre atrás com um atraso de poucos centímetros, nunca mais que 0,7 m
    const k = 1 - Math.exp(-dt * 24), ky = 1 - Math.exp(-dt * 16);
    px += (e.x - px) * k; pz += (e.z - pz) * k; py += (e.y + ALTURA - py) * ky;
    const ax = px - e.x, ay = py - e.y - ALTURA, az = pz - e.z, atraso = Math.hypot(ax, ay, az); if (atraso > .7) { const q = .7 / atraso; px = e.x + ax * q; py = e.y + ALTURA + ay * q; pz = e.z + az * q; }
    if (ajuda) ajudar(w, e, dt, ajuda); else ult = null;
    eixos();
    zoomA += (zoom - zoomA) * (1 - Math.exp(-dt * 12)); c.primeira = zoom < MIN && !livre; if (c.primeira) zoomA = Math.min(zoomA, zoom);
    // pivô: cabeça + ombro, achado por um raio que sai do corpo (nunca atravessa parede fina)
    const om = ajustes.v.ombro && !c.primeira ? ombroLado * (ajustes.v.canhoto ? -1 : 1) * .62 * limitar((zoomA - .8) / 2, 0, 1) * limitar((13 - zoomA) / 5, .3, 1) : 0;
    const o = { x: e.x, y: e.y, z: e.z }; let vx = px + c.dir.x * om - e.x, vy = py - e.y, vz = pz + c.dir.z * om - e.z; const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    const pv = Math.max(0, Math.min(vl, raioFino(w, o, vx, vy, vz, vl + FOLGA) - FOLGA)), P = { x: e.x + vx * pv, y: e.y + vy * pv, z: e.z + vz * pv };
    if (c.primeira) { const q = Math.min(.15, Math.max(0, raioFino(w, P, c.f.x, c.f.y, c.f.z, .5) - .25)); c.x = P.x + c.f.x * q; c.y = P.y + c.f.y * q; c.z = P.z + c.f.z * q; c.dist = 0; }
    else {
      const alc = (ox, oy, max) => { // raio do pivô até um canto da câmera
        let x = -c.f.x * max + c.dir.x * ox + c.cima.x * oy, y = -c.f.y * max + c.cima.y * oy, z = -c.f.z * max + c.dir.z * ox + c.cima.z * oy; const l = Math.hypot(x, y, z) || 1, q = raioFino(w, P, x / l, y / l, z / l, l + FOLGA); return q >= l + FOLGA ? max : Math.max(0, (q - FOLGA) * max / l);
      };
      const D = Math.max(MIN, zoomA); let duro = alc(0, 0, D); for (const [a, b] of [[FOLGA, FOLGA], [-FOLGA, FOLGA], [FOLGA, -FOLGA], [-FOLGA, -FOLGA]]) duro = Math.min(duro, alc(a, b, D));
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
    const asp = c.largura / c.altura, base = ajustes.v.campo + abre * 11, h = 2 * Math.atan(Math.tan(base * .5 * Math.PI / 180) * Math.max(asp, Math.min(1, asp * 1.75))); c.fov = limitar(2 * Math.atan(Math.tan(h / 2) / asp) * 180 / Math.PI, 40, 116);
    // tremor: desloca só o quadro desenhado, nunca o ponto da mira
    trauma = Math.max(0, trauma - dt * 1.5); tt += dt * 34; const q = trauma * trauma; c.tx = Math.sin(tt * 1.13) * q * .028; c.ty = Math.sin(tt * 1.71 + 2) * q * .028; c.rolo = Math.sin(tt * .9 + 4) * q * .03;
    if (tSalvar > 0 && (tSalvar -= dt) <= 0) ajustes.guardar({ zoom });
    mirar(w, e); return c;
  };
  const IMA = d => limitar(.24 - d * .026, .03, .19); // folga em rad: larga de perto, quase nada de longe
  // Alvo mais perto do centro da tela, à vista.
  function perto(w, e, maxAng, maxD) { // maxAng: número, ou função da distância até a pessoa
    let m = null; for (const l of w.lutadores) {
      if (l === e || l.id === e.id || l.morto || !enxerga(w, e, l)) continue; const x = l.x - c.x, y = l.y - c.y, z = l.z - c.z, d = Math.hypot(x, y, z); if (d > maxD || d < 1) continue;
      const a = Math.acos(limitar((x * c.f.x + y * c.f.y + z * c.f.z) / d, -1, 1)) - Math.atan(l.r / d) * .8; if (a < (maxAng.call ? maxAng(Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z)) : maxAng) && (!m || a < m.a)) m = { l, a: Math.max(0, a), d, x, y, z };
    }
    if (m && raio(w, c.x, c.y, c.z, m.x / m.d, m.y / m.d, m.z / m.d, m.d - .5)) return null; return m;
  }
  c.freio = 1; // multiplica o giro do toque: menor quando a mira passa por cima de alguém
  function ajudar(w, e, dt, { olhando }) {
    eixos(); const m = perto(w, e, .11, 45); c.freio = 1; if (!m) { ult = null; return; }
    c.freio = mistura(.55, 1, limitar(m.a / .09, 0, 1));
    const g = Math.atan2(m.x, m.z), i = Math.atan2(m.y, Math.hypot(m.x, m.z));
    if (ult?.id === m.l.id && olhando) { const dg = Math.atan2(Math.sin(g - ult.g), Math.cos(g - ult.g)), f = .38 * (1 - m.a / .11); if (Math.abs(dg) < .12) { c.giro += dg * f; c.inclina = limitar(c.inclina + (i - ult.i) * f, BAIXO, CIMA); } }
    ult = { id: m.l.id, g, i }; c.ajudaEm = m.l.id;
  }
  // Ponto do mundo no centro da tela.
  function mirar(w, e) {
    const P = c.pivo, ini = Math.max(0, (P.x - c.x) * c.f.x + (P.y - c.y) * c.f.y + (P.z - c.z) * c.f.z), ox = c.x + c.f.x * ini, oy = c.y + c.f.y * ini, oz = c.z + c.f.z * ini, MAX = 90;
    const r = raio(w, ox, oy, oz, c.f.x, c.f.y, c.f.z, MAX); let d = r ? r.d : MAX, quem = null, exato = null;
    const testa = (o, folga) => { const x = o.x - ox, y = o.y - oy, z = o.z - oz, t = x * c.f.x + y * c.f.y + z * c.f.z; if (t < .2 || t > d + o.r) return; const h2 = x * x + y * y + z * z - t * t, R = o.r + folga * t; if (h2 > R * R) return; const q = t - Math.sqrt(Math.max(0, o.r * o.r - h2)); if (q < d || folga && t < d) { d = Math.min(d, Math.max(.2, q)); quem = o; exato = h2 > o.r * o.r ? { x: o.x, y: o.y, z: o.z } : null; } };
    for (const b of w.corpos) if (b.r > .25 && enxerga(w, e, b)) testa(b, 0);
    for (const l of w.lutadores) if (l.id !== e.id && !l.morto && enxerga(w, e, l)) testa(l, ajustes.v.ajudaMira && c.toque ? .022 : 0);
    // No toque, golpe de perto procura a pessoa: a câmera fica no ombro, e sem isso o soco passa ao lado de quem parece estar na mira.
    if (quem?.tipo !== 'lutador' && ajustes.v.ajudaMira && c.toque) { const m = perto(w, e, IMA, 40); if (m) { quem = m.l; d = m.d; exato = { x: m.l.x, y: m.l.y, z: m.l.z }; } }
    c.alvo = quem?.tipo === 'lutador' ? quem.id : null; c.alcance = d; c.mira = exato || { x: ox + c.f.x * d, y: oy + c.f.y * d, z: oz + c.f.z * d };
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
