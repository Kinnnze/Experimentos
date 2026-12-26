// Lê o estado do mundo e diz às leis visuais, às fitas, às esferas e às letras o que cada poder está fazendo agora.
// Nada aqui decide quando um efeito acontece: se o campo, o tempo ou a pose sumirem do mundo, o efeito some junto.
import { ritmoDe, consciente } from '../../sim/leis.js';
import { U } from './glsl.js';
import { V } from './pos.js';
import { P, ao, acaso, rgb } from './particulas.js';
import { ESF } from './energia.js';
const limitar = (v, a, b) => v < a ? a : v > b ? b : v, suave = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
export const PARAR = .95; // s para a onda do tempo parado tomar tudo
export function criarPoderes({ part, letras, fitas, esferas, cor }) {
  const po = { id: '_po', tipo: 'poeira', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .01, m: .001 }, R = { parado: null, apagado: null, volta: 9, ritmo: 1, risca: 0, foco: 0, corte: 0, clarao: 0, gritos: new Map(), trilha: new Map() };
  const quem = (w, id) => w.lutadores.find(l => l.id === id);
  // O tempo do mundo comum: pergunta às leis quanto anda um grão de poeira longe de todo mundo.
  const ritmoMundo = (w, eu) => { po.x = eu ? eu.x + 40 : w.lado / 2; po.y = 60; po.z = eu ? eu.z : w.lado / 2; try { return ritmoDe(w, po); } catch { return 1; } };
  function tempoParado(w, eu, dt, ritmo) {
    const parou = ritmo === 0; let r = 0;
    if (parou) {
      if (!R.parado) { const l = quem(w, Object.values(w.tempo.parado || {})[0]?.dono) || w.lutadores.find(q => !q.morto && q.ritmo > 0 && q.stand?.id === 'theworld') || w.lutadores.find(q => !q.morto && q.ritmo > 0) || eu; R.parado = { t: 0, x: l?.x ?? 0, y: l?.y ?? 0, z: l?.z ?? 0, quem: l?.id }; }
      const p = R.parado, resta = Object.values(w.tempo.parado || {}).reduce((a, b) => Math.max(a, b.resta ?? 9), 0) || 9; p.t += dt; const u = p.t / PARAR; r = u >= 1 ? 4000 : 3 + 40 * u + 230 * u * u * u; U.uGrosso.value = u >= 1 ? .01 : (U.uCalmo.value ? 3 : 7 + r * .75); U.uOnda.value.set(p.x, p.y, p.z); R.volta = 0;
      if (resta < .4 && u >= 1) { const q = resta / .4; r = 150 * q * q; U.uGrosso.value = U.uCalmo.value ? 2 : 5 + r * .3; R.volta = 9; const l = quem(w, p.quem); if (l) U.uOnda.value.set(l.x, l.y, l.z); } // a cor volta para dentro dele V.uAber.value += u < 1 ? .0035 : 0;
      if (u < 1) lente(p, r * .9, .035, 1);
    } else if (R.volta < .38) { R.volta += dt; const u = limitar(R.volta / .38, 0, 1); r = 150 * (1 - u) * (1 - u); U.uGrosso.value = U.uCalmo.value ? 2 : 5 + r * .3; if (u >= 1) r = 0; R.parado = null; }
    U.uRaio.value = r; if (parou && R.parado.t > .5) fiosNoAr(w, eu, R.parado.t);
  }
  // Fios brancos curvos que ficam suspensos no ar do tempo parado: presos ao lugar, não à câmera.
  function fiosNoAr(w, eu, t) {
    if (!eu) return; const a = limitar((t - .5) * 2, 0, 1), cx = Math.round(eu.x / 9), cz = Math.round(eu.z / 9);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = Math.sin((cx + i) * 127.1 + (cz + j) * 311.7) * 43758.5, h = s - Math.floor(s); if (h < .35) continue; const pts = [], x = (cx + i + h - .5) * 9, z = (cz + j + (h * 7 % 1) - .5) * 9, y = 1.2 + h * 4; for (let k = 0; k <= 14; k++) { const q = k / 14 - .5, b = h * 6.28; pts.push(x + Math.cos(b) * q * 9, y + Math.sin(q * 5 + h * 9) * .9, z + Math.sin(b) * q * 9 + Math.cos(q * 4) * 1.4); } fitas.por(pts, u => .018 * Math.sin(u * 3.14), '#eef4ff', { estilo: 0, livre: 1, a: a * .55 }); }
  }
  // Tempo apagado: só quem está fora dele vê. O resto do mundo é vulto, e cada um arrasta onde esteve e onde vai estar.
  function tempoApagado(w, eu, dt) {
    const A = w.tempo.apagado, meu = eu && A && (A[eu.id] || eu.foraDoTempo || eu.percebeApagado); const d = quem(w, A && Object.values(A)[0]?.dono) || eu;
    if (meu && !R.apagado) { R.apagado = { t: 0 }; R.risca = 1; } else if (!meu && R.apagado) { R.apagado = null; R.risca = .8; R.clarao = .0; }
    const alvo = meu ? 1 : 0; U.uApaga.value = alvo ? Math.min(1, U.uApaga.value + dt / .55) : Math.max(0, U.uApaga.value - dt / .22); if (d && (meu || U.uApaga.value > 0)) U.uApagaC.value.set(d.x, d.y, d.z); if (!meu) return; R.apagado.t += dt;
    for (const l of w.lutadores) {
      if (l.morto || l.id === eu.id || l.foraDoTempo || Math.hypot(l.x - eu.x, l.z - eu.z) > 40) continue; const T = R.trilha.get(l.id), v = Math.hypot(l.vx, l.vy, l.vz), gir = v > .5 ? Math.atan2(l.vx, l.vz) : l.olhar;
      if (T) for (let i = Math.max(0, T.length - 12); i < T.length - 1; i += 2) { const p = T[i], k = (i - T.length + 13) / 13; if (Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) > .25) esferas.por(ESF.rastro, p.x, p.y, p.z, l.r * .97, '#8a0f1c', .10 + .22 * k, { giro: gir }); }
      if (v > .5) for (let i = 1; i <= 7; i++) { const s = i * .13, y = Math.max(l.y - (l.chao ? 0 : -l.vy * s + 4.9 * s * s), l.y - 3); esferas.por(ESF.rastro, l.x + l.vx * s, y, l.z + l.vz * s, l.r, i > 5 ? '#ff8a4a' : '#ff4a34', .46 * (1 - i / 8.5), { giro: gir }); }
    }
    aura(eu, '#ff1f3d', 1.2); if (eu.s && eu.s.fora > .1) aura(eu.s, '#ff1f3d', 1.35, eu.s.fora);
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
  // Rajada: enquanto a pose existir, os braços deixam arcos e o grito se espalha em volta.
  function rajadas(w, eu, dt, ve) {
    for (const l of w.lutadores) {
      const s = l.s; if (!s || s.pose !== 'rajada' || !(s.fora > .3) || ve(s, l) !== true) { R.gritos.delete(l.id); continue; }
      const c = cor(l.stand.id), livre = l.ritmo > 0 && R.ritmo === 0, a = s.alvo, dx = a ? a.x - s.x : Math.sin(l.olhar), dy = a ? a.y - s.y : 0, dz = a ? a.z - s.z : Math.cos(l.olhar), D = Math.hypot(dx, dy, dz) || 1, fx = dx / D, fy = dy / D, fz = dz / D, rx = fz, rz = -fx;
      // o borrão dos punhos: fitas curtas entre o ombro e o alcance, em fases diferentes
      for (let i = 0; i < 10; i++) { const f = U.uT.value * 8 + i * .617, u = f % 1, n = Math.floor(f) * 7.3 + i * 13.1, h = q => { const k = Math.sin(n * q) * 43758.5; return k - Math.floor(k); }, ax = (h(1.1) < .5 ? -1 : 1) * (.35 + h(3.7) * .75), ay = (h(2.3) - .42) * 1.5, L = Math.min(D + .2, s.r * .6 + 1.25) * Math.sin(Math.min(1, u * 1.6) * 1.57), pts = [], ap = u < .6 ? 1 : (1 - u) / .4;
        for (let k = 0; k <= 6; k++) { const q = k / 6, b = Math.sin(q * 2.2) / .81; pts.push(s.x + rx * ax * b * .9 + fx * q * L, s.y + ay * b * .9 + fy * q * L, s.z + rz * ax * b * .9 + fz * q * L); }
        fitas.por(pts, q => .07 + .06 * q, q => [...rgb(c), q * .9], { estilo: 2, soma: 0, livre: 1, a: ap * .62 }); const j = pts.length - 3; esferas.por(ESF.punho, pts[j], pts[j + 1], pts[j + 2], s.r * .36, c, ap); }
      let g = R.gritos.get(l.id) || 0; g -= dt; if (g <= 0) { g = .13; const lado = acaso() < .5 ? -1 : 1, t = l.stand.grito || GRITO[l.stand.id]; if (t) letras.escrever(t, s.x + rx * lado * ao(.7, 1.5) + fx * ao(0, 1.6), s.y + ao(-.2, 1.5), s.z + rz * lado * ao(.7, 1.5) + fz * ao(0, 1.6), { tam: ao(.2, .36), cor: GRITOCOR[l.stand.id] || c, vida: .5, sobe: 1.1, real: livre, giro: lado * ao(0, .35) }); }
      R.gritos.set(l.id, g); if (eu && l.id === eu.id) R.foco = Math.max(R.foco, .22);
    }
  }
  return {
    get ritmo() { return R.ritmo; }, lente, aura, salto,
    ler(w, o, dt, fatos, ve) { // antes das partículas: tempo e tela
      cam = o.camera; nl = 0; for (const l of V.uLente.value) l.w = 0; V.uAber.value = 0; const eu = o.eu; R.ritmo = ritmoMundo(w, eu);
      if (w.linha !== R.linha) { R.linha = w.linha; R.trilha.clear(); }
      for (const l of w.lutadores) { let T = R.trilha.get(l.id); if (!T) R.trilha.set(l.id, T = []); const p = T[T.length - 1]; if (!p || w.t - p.t > .07) { T.push({ t: w.t, x: l.x, y: l.y, z: l.z }); if (T.length > 20) T.shift(); } }
      tempoParado(w, eu, dt, R.ritmo); tempoApagado(w, eu, dt); salto(o.pulados || 0);
      for (const e of fatos) {
        if (e.t === 'preparou' && ve(e) === true) { for (const q of [-1, 1]) letras.escrever('ゴゴゴ', e.x, e.y + 1.1, e.z, { dx: q * 1.25, tam: .34, cor: cor(e.stand), vida: 1.3, vertical: true, atraso: .1, treme: 1.6, giro: -q * .12 }); }
        if (e.t === 'dano' && eu && (e.alvo === eu.id && e.n > 8 || e.autor === eu.id && e.n > 25)) R.foco = 1;
        if (e.t === 'tempoParou' && R.ritmo === 0) letras.escrever('ザワールド！', e.x, e.y + 1.7, e.z, { tam: .5, cor: '#ffd21f', vida: 1.6, real: true, treme: .6 });
      }
      R.foco = Math.max(0, R.foco - dt * 4); V.uFoco.value.set(.5, .52, U.uCalmo.value ? 0 : R.foco * .5, 1); R.risca = Math.max(0, R.risca - dt * 2.4); V.uRiscos.value = Math.max(R.risca, R.apagado ? .12 : 0); if (R.risca > 0) V.uAber.value += .008 * R.risca; if (R.apagado) V.uAber.value += .0012;
      R.corte = Math.max(0, R.corte - dt * 9); V.uCorte.value = U.uCalmo.value ? 0 : R.corte; const p = R.parado; V.uBorda.value.set(0, 0, 0, R.apagado ? .55 : p && p.t > .6 ? .35 : 0);
    },
    desenhar(w, o, dt, ve) { rajadas(w, o.eu, dt, ve); if (R.parado) { const l = quem(w, R.parado.quem); if (l) { const k = R.parado.t < 1.2 ? 1.5 - R.parado.t * .3 : 1.12, a = R.parado.t < 1.2 ? 1 : .55; aura(l, '#ffc21f', k, a); if (l.s?.fora > .1) aura(l.s, '#ffc21f', k, a); } } },
    fora: l => l.foraDoTempo || R.ritmo === 0 && l.ritmo > 0,
  };
}
const GRITO = { theworld: '無駄', goldexperience: '無駄', tusk: 'オラ', madeinheaven: '' }, GRITOCOR = { theworld: '#ffd21f', goldexperience: '#ffe26a' };
