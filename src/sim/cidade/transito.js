// Carros parados e trânsito simples nas avenidas. Os carros são corpos da Física: aqui só se pisa no acelerador e no freio.
import { sorteio } from '../base.js';
import { alturaEm, solidoEm } from '../voxel.js';
import { criarCarro as corpoCarro, acordar } from '../fisicaBase.js';
import { derrubarProp } from '../fisicaQuebra.js';
import { passagemFechada } from './trem.js';
// h: meias medidas [lado, alto, comprido] em m
export const MODELOS = { seda: { h: [.88, .68, 2.15], m: 1150 }, compacto: { h: [.8, .76, 1.7], m: 850 }, van: { h: [.92, .95, 2.2], m: 1500 }, taxi: { h: [.88, .74, 2.15], m: 1200 }, picape: { h: [.9, .8, 2.3], m: 1450 } };
export const CORES_CARRO = 10;
export function criarCarro(w, { x, y, z, giro = 0, modelo, cor, ...o }) {
  const k = Object.keys(MODELOS); modelo ||= k[Math.floor(sorteio(w) * k.length)]; const M = MODELOS[modelo]; return corpoCarro(w, { x, z, y: y + M.h[1] + .02, giro, m: M.m, h: [...M.h], modelo, cor: cor ?? Math.floor(sorteio(w) * CORES_CARRO), parado: true, ...o });
}
const PARA = 8, CICLO = 20, amarelo = 2; // semáforo: verde no eixo x, depois no z
export function sinal(w, c, eixo) { const t = (w.t + (c.i * 5 + c.j * 7)) % CICLO, v = eixo === 'x' ? t : (t + CICLO / 2) % CICLO; return v < CICLO / 2 - amarelo ? 'verde' : v < CICLO / 2 ? 'amarelo' : 'vermelho'; }
const MAX = 12, PERTO = 150, LONGE = 210;
const faixas = w => w.cidade.faixas ||= w.cidade.ruas.filter(r => r.tipo === 'avenida' && !(r.eixo === 'z' && r.i === 4)).flatMap(r => [-1, 1].map(s => ({ r, s })));
let indice = new WeakMap();
// Placa cujo bloquinho sumiu despenca (o corpo nasce pela Física).
function soltarPresos(w) {
  // ronda: um trinta avos por passo. Pega a placa cujo prédio sumiu sem aviso e o poste que ficou com o pé fora da terra.
  for (let i = w.tick % 30; i < w.props.length; i += 30) { const p = w.props[i]; if (p.vivo === false) continue; const e = p.est !== undefined ? w.est.get(p.est) : null; if (p.est !== undefined ? !e || !e.mat[p.bloco] : p.y - alturaEm(w, p.x, p.z) > .3 && !solidoEm(w, p.x, p.y - .15, p.z)) derrubarProp(w, i); }
  if (!w.abalados) return; let I = indice.get(w.props); if (!I) { I = new Map(); w.props.forEach((p, i) => { if (p.est !== undefined) (I.get(p.est) || I.set(p.est, []).get(p.est)).push(i); }); indice.set(w.props, I); }
  for (const id in w.abalados) { const l = I.get(+id), e = w.est.get(+id); if (l) for (const i of l) { const p = w.props[i]; if (p.vivo !== false && (!e || !e.mat[p.bloco])) derrubarProp(w, i); } }
}
export function passarTransito(w, dt) {
  if (!w.cidade?.ruas) return; soltarPresos(w); const C = []; for (const c of w.corpos) if (c.dirige) C.push(c);
  if (w.tick % 30 === 7) {
    const V = w.lutadores.filter(l => !l.morto); for (const c of C) { let p = 1e9; for (const l of V) p = Math.min(p, Math.hypot(l.x - c.x, l.z - c.z)); if (p > LONGE) { w.corpos.splice(w.corpos.indexOf(c), 1); c.dirige = null; } }
    if (V.length && C.length < MAX) for (let k = 0; k < 4; k++) { const l = V[Math.floor(sorteio(w) * V.length)], f = faixas(w), q = f[Math.floor(sorteio(w) * f.length)], { r, s } = q, ex = r.eixo === 'x', m = ex ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, t = (ex ? r.x0 : r.z0) + 20 + sorteio(w) * ((ex ? r.x1 - r.x0 : r.z1 - r.z0) - 40), off = s * 2.3, x = ex ? t : m - off, z = ex ? m + off : t, d = Math.hypot(l.x - x, l.z - z); // direita de quem vai para +x é +z
      if (d < PERTO && V.every(l2 => Math.hypot(l2.x - x, l2.z - z) > 70) && !w.cidade.cruzes.some(c => Math.hypot(c.x - x, c.z - z) < 14) && !w.corpos.some(c => Math.hypot(c.x - x, c.z - z) < 9)) criarCarro(w, { x, z, y: alturaEm(w, x, z), giro: ex ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI), dirige: { rua: w.cidade.ruas.indexOf(r), s, v: 8 + sorteio(w) * 4 }, parado: false, freio: false }); else continue; break; }
  }
  for (const c of C) {
    const D = c.dirige; if (!D || c.fim) continue; const h = dt * c.ritmo; if (!h) continue; const r = w.cidade.ruas[D.rua], ex = r.eixo === 'x', m = ex ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, [qx, qy, qz, qw] = c.q, up = 1 - 2 * (qx * qx + qz * qz), y0 = alturaEm(w, c.x, c.z);
    if (up < .75 || c.y - y0 > c.h[1] + 1.1 || (c.casco || 0) > 9000) { D.fora = (D.fora || 0) + h; if (D.fora > 1.2 || c.casco > 9000) { c.dirige = null; c.freio = true; } continue; } D.fora = 0;
    const fx = 2 * (qx * qz + qw * qy), fz = 1 - 2 * (qx * qx + qy * qy), rumo = Math.atan2(fx, fz), dx = ex ? D.s : 0, dz = ex ? 0 : D.s, falta = ex ? m + D.s * 2.3 - c.z : m - D.s * 2.3 - c.x; let alvo = D.v; if (Math.abs(falta) > 6) { c.dirige = null; c.freio = true; continue; }
    // o que há adiante: gente, carro, sinal, fim da rua
    const freia = d => { alvo = Math.min(alvo, Math.sqrt(Math.max(0, 2 * 5 * (d - 4.2)))); };
    for (const o of w.lutadores) if (!o.morto) { const a = (o.x - c.x) * dx + (o.z - c.z) * dz, b = Math.abs((o.x - c.x) * dz - (o.z - c.z) * dx); if (a > 0 && a < 16 && b < 1.7 && Math.abs(o.y - c.y) < 2) freia(a); }
    for (const o of w.corpos) if (o !== c && o.r > .35) { const a = (o.x - c.x) * dx + (o.z - c.z) * dz, b = Math.abs((o.x - c.x) * dz - (o.z - c.z) * dx); if (a > 0 && a < 18 && b < 1.6 && Math.abs(o.y - c.y) < 2) freia(a - 1.6); }
    let virar = null, espera = false; const parar = d => { freia(d); if (d < 9) espera = true; };
    const P = ex ? null : w.cidade.passagens?.find(p => c.x > p.x0 && c.x < p.x1), bar = P ? (D.s > 0 ? P.z0 - c.z : c.z - P.z1) : -1, fechada = !!P && bar < 90 && passagemFechada(w, P);
    for (const k of w.cidade.cruzes) { const a = (k.x - c.x) * dx + (k.z - c.z) * dz, b = Math.abs((k.x - c.x) * dz - (k.z - c.z) * dx); if (b > 5) continue;
      const alem = P && a > bar && a - bar < 30; // o cruzamento fica logo depois do trilho: ninguém espera o sinal em cima dele
      if (k.sinal && a > PARA + 1 && a < 34 && (sinal(w, k, ex ? 'x' : 'z') !== 'verde' || fechada && D.s < 0 && bar > 0 && a < bar)) { if (alem && bar > .5) parar(bar + .8); else if (!alem || a > 12) parar(a - PARA + 1); } if (Math.abs(a) < .8 && D.ult !== w.cidade.cruzes.indexOf(k)) virar = k; }
    if (P && bar > .5 && bar < 30 && (fechada || C.some(o => o !== c && Math.abs(o.x - c.x) < 1.7 && (o.z - c.z) * D.s > bar && (o.z - c.z) * D.s < bar + 21 && Math.hypot(o.vx, o.vz) < 1.5))) parar(bar + .8); // só entra se dá para sair do outro lado
    const fimRua = ex ? (D.s > 0 ? r.x1 - c.x : c.x - r.x0) : (D.s > 0 ? r.z1 - c.z : c.z - r.z0); if (fimRua < 22) freia(fimRua);
    if (virar) { D.ult = w.cidade.cruzes.indexOf(virar); const ops = w.cidade.ruas.map((q, i) => [q, i]).filter(([q]) => q.tipo === 'avenida' && q !== r && q.eixo !== r.eixo && Math.abs((q.eixo === 'x' ? (q.z0 + q.z1) / 2 - virar.z : (q.x0 + q.x1) / 2 - virar.x)) < 2 && !(q.eixo === 'z' && q.i === 4)); if (ops.length && (sorteio(w) < .4 || fimRua < 30)) { const [q, i] = ops[0], ex2 = q.eixo === 'x', p = ex2 ? c.x : c.z, s = p < 60 || p < q[ex2 ? 'x0' : 'z0'] + 30 ? 1 : p > q[ex2 ? 'x1' : 'z1'] - 30 ? -1 : sorteio(w) < .5 ? 1 : -1; D.rua = i; D.s = s; } }
    // parado sem ser por sinal, cancela ou fila de quem espera: caminho fechado. Dá meia-volta; se nem assim sai, dá ré; se continua, larga o carro ali
    for (const o of C) if (o !== c && o.dirige?.espera && o.dirige.rua === D.rua && o.dirige.s === D.s) { const a = (o.x - c.x) * dx + (o.z - c.z) * dz; if (a > 0 && a < 9) espera = true; } D.espera = espera;
    if (D.re > 0) { D.re -= h; acordar(c); c.freio = false; const v = c.vx * fx + c.vz * fz, a = Math.max(-4 * h, Math.min(4 * h, -3 - v)); c.vx += fx * a; c.vz += fz * a; continue; }
    if (Math.hypot(c.vx, c.vz) > 2.5) D.tenta = 0; D.preso = Math.hypot(c.vx, c.vz) < .3 && !espera ? (D.preso || 0) + h : 0; if (D.preso > 2.5) { D.preso = 0; D.tenta = (D.tenta || 0) + 1; if (D.tenta === 1) { D.s = -D.s; D.ult = undefined; } else if (D.tenta === 2) D.re = 1.2; else { c.dirige = null; c.freio = true; } continue; }
    // volante: aponta para um ponto à frente na faixa
    const ql = Math.atan2(ex ? dx * 7 : falta, ex ? falta : dz * 7), dif = Math.atan2(Math.sin(ql - rumo), Math.cos(ql - rumo)), v = c.vx * fx + c.vz * fz; if (Math.abs(dif) > .5) alvo = Math.min(alvo, 4.5);
    const a = Math.max(-8, Math.min(3.2, (alvo - v) * 2.5)); if (Math.abs(alvo) > .3 && c.parado) acordar(c); c.freio = alvo < .3; if (c.parado) continue; if (!c.freio) c.sono = 0; // arrancando anda tão pouco que a Física o poria para dormir
    const nv = v + a * h, gx = Math.cos(rumo), gz = -Math.sin(rumo), lat = c.vx * gx + c.vz * gz, k = Math.max(0, 1 - 8 * h); c.vx = fx * nv + gx * lat * k; c.vz = fz * nv + gz * lat * k; c.wy += (Math.max(-1.6, Math.min(1.6, dif * 2.4)) * Math.min(1, Math.abs(nv) / 3) - c.wy) * Math.min(1, 10 * h);
  }
}
