// Lê o estado do mundo e diz às leis visuais, às fitas, às esferas e às letras o que cada poder está fazendo agora.
// Nada aqui decide quando um efeito acontece: se o campo, o tempo ou a pose sumirem do mundo, o efeito some junto.
import { ritmoDe } from '../../sim/leis.js';
import { paradoEm, dentroDe, alemDaArea } from '../../sim/area.js';
import { posFora } from '../../sim/voxel.js';
import { U } from './glsl.js';
import { V } from './pos.js';
import { P, ao, acaso, rgb } from './particulas.js';
import { ESF, PL } from './energia.js';
const limitar = (v, a, b) => v < a ? a : v > b ? b : v, suave = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
export const PARAR = .95; // s para a onda do tempo parado tomar tudo
export function criarPoderes({ part, letras, fitas, esferas, placas, cor, areas }) {
  const po = { id: '_po', tipo: 'poeira', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .01, m: .001 }, R = { parado: null, apagado: null, volta: 9, ritmo: 1, risca: 0, foco: 0, corte: 0, dParado: 0, dApagado: 0, reach: 0, trilha: new Map() };
  const quem = (w, id) => w.lutadores.find(l => l.id === id);
  // O tempo no lugar de quem olha: pergunta às leis quanto anda um grão de poeira bem acima dele, longe dos campos pequenos.
  const ritmoMundo = (w, eu) => { const q = eu ? eu.camada ? posFora(w, eu) : eu : null; po.x = q ? q.x : w.lado / 2; po.y = 60; po.z = q ? q.z : w.lado / 2; try { return ritmoDe(w, po); } catch { return 1; } };
  // Os círculos de `mapa`, do mais perto de quem olha para o mais longe (dentro vem primeiro)
  const porPerto = (w, mapa, eu) => { const L = Object.entries(mapa || {}); if (L.length > 1 && eu) { const p = eu.camada ? posFora(w, eu) : eu; L.sort((a, b) => alemDaArea(a[1], p) - alemDaArea(b[1], p)); } return L; };
  function tempoParado(w, eu, dt, ritmo) {
    const L = porPerto(w, w.tempo.parado, eu), parou = L.length > 0; let r = 0; const [id, A] = L[0] || [], dentro = parou && areas.por(w, 'parado', id, A, eu); if (L[1]) areas.por(w, 'outro', L[1][0], L[1][1], eu); R.dParado = suave(R.dParado, dentro ? 1 : 0, dt, 9);
    if (R.parado && parou && R.parado.id !== id) R.parado = null;
    if (parou) {
      if (!R.parado) { const l = quem(w, A.dono) || eu; R.parado = { id, t: Math.max(0, w.t - (A.desde ?? w.t)), x: A.x ?? l?.x ?? 0, y: l?.y ?? 0, z: A.z ?? l?.z ?? 0, quem: l?.id }; }
      const p = R.parado, resta = A.resta ?? 9; p.t += dt; const u = p.t / PARAR; r = u >= 1 ? 4000 : 3 + 40 * u + 230 * u * u * u; U.uGrosso.value = u >= 1 ? .01 : (U.uCalmo.value ? 3 : 7 + r * .75); U.uOnda.value.set(p.x, p.y, p.z); R.volta = 0;
      if (resta < .4 && u >= 1) { const q = resta / .4, l = quem(w, p.quem); r = alcance(p, l) * q * q; U.uGrosso.value = U.uCalmo.value ? 2 : 5 + r * .3; R.volta = 9; if (l) U.uOnda.value.set(l.x, l.y, l.z); } // a cor volta para dentro dele
      R.reach = alcance(p, quem(w, p.quem)); V.uAber.value += u < 1 && dentro ? .0035 : 0;
      if (u < 1) lente(p, r * .9, .035, 1);
    } else if (R.volta < .38) { R.volta += dt; const u = limitar(R.volta / .38, 0, 1); r = (R.reach || 150) * (1 - u) * (1 - u); U.uGrosso.value = U.uCalmo.value ? 2 : 5 + r * .3; if (u >= 1) r = 0; }
    if (!parou) R.parado = null; // acabou por qualquer motivo: a aura dourada e a borda escura vão junto, e a próxima parada começa do zero
    U.uRaio.value = r; if (dentro && R.parado.t > .5) fiosNoAr(w, eu, R.parado.t);
  }
  // até onde a onda precisa chegar para cobrir o círculo todo, mesmo com o dono longe do meio
  const alcance = (p, l) => 60 + U.uArea.value[0].z % 9e3 + (l ? Math.hypot(l.x - p.x, l.z - p.z) : 0);
  // Fios brancos curvos que ficam suspensos no ar do tempo parado: presos ao lugar, não à câmera.
  function fiosNoAr(w, eu, t) {
    if (!eu) return; const a = limitar((t - .5) * 2, 0, 1), cx = Math.round(eu.x / 9), cz = Math.round(eu.z / 9);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = Math.sin((cx + i) * 127.1 + (cz + j) * 311.7) * 43758.5, h = s - Math.floor(s); if (h < .35) continue; const pts = [], x = (cx + i + h - .5) * 9, z = (cz + j + (h * 7 % 1) - .5) * 9, y = 1.2 + h * 4; for (let k = 0; k <= 14; k++) { const q = k / 14 - .5, b = h * 6.28; pts.push(x + Math.cos(b) * q * 9, y + Math.sin(q * 5 + h * 9) * .9, z + Math.sin(b) * q * 9 + Math.cos(q * 4) * 1.4); } fitas.por(pts, u => .018 * Math.sin(u * 3.14), '#eef4ff', { estilo: 0, livre: 1, a: a * .55 }); }
  }
  // Tempo apagado: só quem está fora dele vê. O resto do mundo é vulto, e cada um arrasta onde esteve e onde vai estar.
  function tempoApagado(w, eu, dt) {
    const M = w.tempo.apagado, L = porPerto(w, M, eu), [id, A] = eu && M?.[eu.id] ? [eu.id, M[eu.id]] : L[0] || [], meu = !!(eu && A && (id === eu.id || eu.foraDoTempo || eu.percebeApagado)), d = quem(w, A?.dono) || eu;
    // quem não percebe e está dentro perde o trecho; quem está fora só nota a borda, se souber ver Stands
    const dentro = !!A && areas.por(w, 'apagado', id, A, eu, meu ? 1 : eu?.stand && !dentroDe(w, A, eu) ? .32 : 0); R.dApagado = suave(R.dApagado, meu && dentro ? 1 : 0, dt, 9);
    if (meu && !R.apagado) { R.apagado = { t: 0 }; R.risca = 1; } else if (!meu && R.apagado) { R.risca = .8 * R.dApagado; R.apagado = null; }
    const alvo = meu ? 1 : 0; U.uApaga.value = alvo ? Math.min(1, U.uApaga.value + dt / .55) : Math.max(0, U.uApaga.value - dt / .22); if (d && (meu || U.uApaga.value > 0)) U.uApagaC.value.set(d.x, d.y, d.z); if (!meu) return; R.apagado.t += dt; const La = A.r === undefined ? null : A;
    for (const l of w.lutadores) {
      if (l.morto || l.id === eu.id || l.foraDoTempo || Math.hypot(l.x - eu.x, l.z - eu.z) > 40 || La && !dentroDe(w, La, l)) continue; const T = R.trilha.get(l.id), v = Math.hypot(l.vx, l.vy, l.vz), gir = v > .5 ? Math.atan2(l.vx, l.vz) : l.olhar;
      if (T) for (let i = Math.max(0, T.length - 12); i < T.length - 1; i += 2) { const p = T[i], k = (i - T.length + 13) / 13; if (Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) > .25) esferas.por(ESF.rastro, p.x, p.y, p.z, l.r * .97, '#8a0f1c', .10 + .22 * k, { giro: gir }); }
      if (v > .5) for (let i = 1; i <= 7; i++) { const s = i * .13, y = Math.max(l.y - (l.chao ? 0 : -l.vy * s + 4.9 * s * s), l.y - 3); esferas.por(ESF.rastro, l.x + l.vx * s, y, l.z + l.vz * s, l.r, i > 5 ? '#ff8a4a' : '#ff4a34', .46 * (1 - i / 8.5), { giro: gir }); }
    }
    if (!eu.foraDoTempo && !dentro) return; // o dono saiu do próprio círculo: volta a ser visto como todo mundo
    placas.por(PL.halo, eu.x, eu.y + .1, eu.z, 1.9, { cor: '#ff5a4a', a: .55, livre: 1 }); placas.por(PL.anel, eu.x, eu.y - eu.r + .04, eu.z, .85, { cor: '#ffb0a0', n: [0, 1, 0], q: .5, livre: 1 }); aura(eu, '#ff3a3a', 1.16, .8); if (eu.s && eu.s.fora > .1) aura(eu.s, '#ff1f3d', 1.35, eu.s.fora);
  }
  const aura = (o, c, k = 1.25, a = 1) => esferas.por(ESF.aura, o.x, o.y, o.z, o.r * k, c, a, { semente: 1 });
  // O corte seco de quem sofreu o salto: a imagem escorrega por um instante, sem explicação.
  function salto(pulados) { if (pulados > 6) R.corte = 1; }
  let nl = 0; const pv = { x: 0, y: 0, z: 0 };
  function lente(p, raio, forca, tipo) { // ponto e raio no mundo → na tela
    if (nl >= V.uLente.value.length || !cam) return; const e = cam.matrixWorldInverse.elements, x = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], y = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], z = -(e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]); if (z < .3) return;
    const q = cam.projectionMatrix.elements, r = raio * q[5] / z * .5; V.uLenteT.value[nl] = tipo; V.uLente.value[nl++].set(x * q[0] / z * .5 + .5, y * q[5] / z * .5 + .5, Math.min(r, 3), forca * (U.uCalmo.value ? .4 : 1));
  }
  let cam = null;
  // Rajada: os braços são do boneco. Aqui só o ar cortado na frente dele, enquanto a pose existir.
  function rajadas(w, eu, dt, ve) {
    for (const l of w.lutadores) {
      const s = l.s; if (!s || s.pose !== 'rajada' || !(s.fora > .3) || ve(s, l) !== true) continue;
      const c = rgb(cor(l.stand.id)), a = s.alvo, dx = a ? a.x - s.x : Math.sin(l.olhar), dy = a ? a.y - s.y : 0, dz = a ? a.z - s.z : Math.cos(l.olhar), D = Math.hypot(dx, dy, dz) || 1, fx = dx / D, fy = dy / D, fz = dz / D, h = Math.hypot(fx, fz) || 1, rx = fz / h, rz = -fx / h;
      for (let i = 0; i < 7; i++) { const f = U.uT.value * 9 + i * .618, u = f % 1, n = Math.floor(f) * 7.3 + i * 13.1, q = v => { const k = Math.sin(n * v) * 43758.5; return k - Math.floor(k); }, an = q(1.1) * 6.28, R = s.r * (.55 + q(2.3) * .8), px = s.x + rx * Math.cos(an) * R, py = s.y + Math.sin(an) * R, pz = s.z + rz * Math.cos(an) * R, L = Math.min(D + .3, 1.9), b = L * u, e = Math.min(L, b + .7), pts = []; for (let k = 0; k <= 3; k++) { const m = b + (e - b) * k / 3; pts.push(px + fx * m, py + fy * m, pz + fz * m); } fitas.por(pts, v => .014 * Math.sin(v * 3.14), i % 3 ? [1, .97, .9] : c, { estilo: 0, soma: 1, livre: 1, a: .7 * Math.sin(u * 3.14) }); }
      if (eu && l.id === eu.id) R.foco = Math.max(R.foco, .22);
    }
  }
  return {
    get ritmo() { return R.ritmo; }, lente, aura, salto, cor,
    limpar() { R.trilha.clear(); areas.limpar(); Object.assign(R, { parado: null, apagado: null, volta: 9, ritmo: 1, risca: 0, foco: 0, corte: 0, dParado: 0, dApagado: 0, reach: 0 }); U.uRaio.value = U.uApaga.value = 0; V.uRiscos.value = V.uCorte.value = V.uAber.value = V.uBorda.value.w = V.uFoco.value.z = 0; },
    ler(w, o, dt, fatos, ve) { // antes das partículas: tempo e tela
      cam = o.camera; nl = 0; for (const l of V.uLente.value) l.w = 0; V.uAber.value = 0; const eu = o.eu; R.ritmo = ritmoMundo(w, eu);
      if (w.linha !== R.linha) { R.linha = w.linha; R.trilha.clear(); }
      for (const l of w.lutadores) { let T = R.trilha.get(l.id); if (!T) R.trilha.set(l.id, T = []); const p = T[T.length - 1]; if (!p || w.t - p.t > .07) { T.push({ t: w.t, x: l.x, y: l.y, z: l.z }); if (T.length > 20) T.shift(); } }
      tempoParado(w, eu, dt, R.ritmo); tempoApagado(w, eu, dt); areas.dentro = Math.max(R.dParado, R.dApagado); salto(o.pulados || 0);
      for (const e of fatos) {
        if (e.t === 'preparou' && ve(e) === true && (quem(w, e.quem)?.stand?.preparo?.total || 0) >= .9) { for (const q of [-1, 1]) letras.escrever('ゴゴゴ', e.x, e.y + 1.1, e.z, { dx: q * 1.25, tam: .34, cor: cor(e.stand), vida: 1.3, vertical: true, atraso: .1, treme: 1.6, giro: -q * .12 }); }
        if (e.t === 'dano' && eu && (e.alvo === eu.id && e.n > 8 || e.autor === eu.id && e.n > 25)) R.foco = 1;
        if (e.t === 'tempoParou' && w.tempo.parado?.[e.quem]) letras.escrever('ザワールド！', e.x, e.y + 1.7, e.z, { tam: .5, cor: '#ffd21f', vida: 1.6, real: true, treme: .6 });
      }
      R.foco = Math.max(0, R.foco - dt * 4); V.uFoco.value.set(.5, .52, U.uCalmo.value ? 0 : R.foco * .42, 1); R.risca = Math.max(0, R.risca - dt * 2.4); V.uRiscos.value = Math.max(R.risca, .28 * R.dApagado); if (R.risca > 0) V.uAber.value += .008 * R.risca; V.uAber.value += .0012 * R.dApagado;
      R.corte = Math.max(0, R.corte - dt * 9); V.uCorte.value = U.uCalmo.value ? 0 : R.corte; const p = R.parado; V.uBorda.value.set(0, 0, 0, Math.max(R.apagado ? .55 * R.dApagado : 0, p && p.t > .6 ? .35 * R.dParado : 0));
    },
    desenhar(w, o, dt, ve) { rajadas(w, o.eu, dt, ve); if (R.parado) { const l = quem(w, R.parado.quem); if (l) { const k = R.parado.t < 1.2 ? 1.5 - R.parado.t * .3 : 1.12, a = R.parado.t < 1.2 ? 1 : .55; aura(l, '#ffc21f', k, a); if (l.s?.fora > .1) aura(l.s, '#ffc21f', k, a); } } },
    fora: (l, w) => l.foraDoTempo || l.ritmo > 0 && !!w && !!paradoEm(w, l),
  };
}
