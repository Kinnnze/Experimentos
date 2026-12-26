// O dia a dia da física: poeira, cacos, fogo, faíscas, tinta, sangue, marcas e letras, tudo a partir dos fatos do mundo.
import { MAT } from '../../sim/materiais.js';
import { alturaEm, solidoEm, superficieEm, SUP } from '../../sim/voxel.js';
import { P, MARCA, ao, acaso } from './particulas.js';
export const CORES = { vidro: ['#d8f3ff', '#9fd6ee'], madeira: ['#b98552', '#8a5a34'], telha: ['#c2583a', '#8d3c2a'], reboco: ['#eadfce', '#b3a698'], tijolo: ['#b9553f', '#7f3a30'], concreto: ['#bdb8b4', '#857f82'], aco: ['#9aa3b5', '#5d6476'], terra: ['#9b7146', '#5f4430'], tecido: ['#d86a7c', '#94405a'], marmore: ['#f3eee8', '#bdb3b6'] };
const PO = { tijolo: ['#e3c3b2', '#b48a80'], telha: ['#e0b9a5', '#ad8073'], madeira: ['#e2cba8', '#ae9076'], terra: ['#cdb18a', '#957a5d'] }, PADRAO = ['#efe8df', '#b3a9ac'], SANGUE = '#d3122e', limitar = (v, a, b) => v < a ? a : v > b ? b : v;
const PISO = { [SUP.grama]: ['#cfe0a6', '#94ad74'], [SUP.terra]: PO.terra, [SUP.areia]: ['#f3e2b5', '#cbb283'], [SUP.agua]: ['#e6f7ff', '#8fc4ea'] };
export function criarCotidiano({ part, frag, marcas, letras, cor }) {
  let olho = { x: 0, y: 0, z: 0 }, resta = 0; const longe = e => Math.hypot(e.x - olho.x, e.y - olho.y, e.z - olho.z), passos = new Map();
  // Piso embaixo de um ponto: laje ou chão, para onde os cacos vão parar.
  const chaoDe = (w, x, y, z) => { const c = alturaEm(w, x, z); for (let q = y - .4; q > c && q > y - 9; q -= .5) if (solidoEm(w, x, q, z)) return Math.floor(q * 2 + 1) / 2; return c; };
  const poeira = (x, y, z, n, forca, tam, [a, b] = PADRAO, op = .85, vida = 1.5) => { for (let i = 0; i < n; i++) { const g = acaso() * 6.28, v = forca * ao(.35, 1); part.por(P.fumaca, x, y, z, { v: [Math.cos(g) * v, ao(.1, .7) * forca * .6 + .3, Math.sin(g) * v], vida: vida * ao(.7, 1.3), tam: tam * .35, fim: tam * ao(.9, 1.5), freio: 2.6, peso: -.25, cor: a, cor2: b, op }); } };
  const faiscas = (x, y, z, n, v, c = '#ffb648', vida = .5, d = [0, 0, 0]) => { for (let i = 0; i < n; i++) part.por(P.faisca, x, y, z, { v: [ao(-1, 1) * v + d[0], ao(-.3, 1) * v + d[1], ao(-1, 1) * v + d[2]], vida: vida * ao(.5, 1.3), tam: .035, freio: 1.2, peso: 9.8, cor: c, chao: olho.piso }); };
  const F = {
    quebrou(w, e, d) {
      const m = MAT[e.mat & 15]?.nome || 'concreto', k = CORES[m] || CORES.concreto, n = Math.min(4, e.n || 1), piso = chaoDe(w, e.x + (e.vx || 0) * .4, e.y, e.z + (e.vz || 0) * .4), q = d > 45 ? 1 : m === 'vidro' ? 7 : 4;
      for (let i = 0; i < q; i++) { const v = m === 'vidro' ? 2.6 : 2; frag.por(e.x + ao(-.22, .22), e.y + ao(-.22, .22), e.z + ao(-.22, .22), (e.vx || 0) * ao(.4, 1.1) + ao(-v, v), (e.vy || 0) * ao(.4, 1.1) + ao(0, v * 1.3), (e.vz || 0) * ao(.4, 1.1) + ao(-v, v), ao(.07, m === 'vidro' ? .16 : .24) * (d > 45 ? 1.6 : 1), ao(2.2, 5), piso, k[i & 1]); }
      if (m === 'vidro') { if (d < 40) { part.por(P.estrela, e.x, e.y, e.z, { vida: .3, tam: .35, cor: '#dff6ff' }); for (let i = 0; i < 2; i++) part.por(P.estrela, e.x + ao(-.2, .2), e.y, e.z + ao(-.2, .2), { v: [(e.vx || 0) * .5 + ao(-2, 2), ao(0, 2), (e.vz || 0) * .5 + ao(-2, 2)], vida: ao(.4, 1), tam: ao(.05, .11), peso: 9.8, cor: '#f2fcff', chao: piso + .02 }); } } else if (acaso() < .75) poeira(e.x, e.y, e.z, d > 45 ? 1 : 2, 1.3, .75 * Math.sqrt(n), PO[m] || PADRAO, .8, 1.7);
      if (m === 'aco') faiscas(e.x, e.y, e.z, 4, 4);
    },
    explosao(w, e, d) {
      if (e.tipo === 'aniquilacao') return; // duas cópias que se tocam somem em cubos e luz, sem fogo (mundos.js)
      const R = limitar(Math.cbrt((e.E || 2e4) / 2e4), .3, 4), n = d > 60 ? 6 : 15; part.por(P.brilho, e.x, e.y, e.z, { vida: .28, tam: R * 4.6, cor: '#ffd27a' });
      for (let i = 0; i < n; i++) { const a = acaso() * 6.28, u = ao(-.25, 1), c = Math.sqrt(1 - u * u), v = R * ao(3, 9); part.por(P.fogo, e.x, e.y, e.z, { v: [Math.cos(a) * c * v, u * v * .8, Math.sin(a) * c * v], vida: ao(.35, .7), tam: R * .4, fim: R * ao(.7, 1.15), freio: 4.5, peso: -2.5 }); }
      // a fumaça sobe num pé e abre em coroa; em menos de um segundo já se vê através dela
      for (let i = 0; i < n; i++) { const a = acaso() * 6.28, pe = i % 3 === 0, v = R * (pe ? ao(.2, 1.2) : ao(3.5, 7.5)); part.por(P.fumaca, e.x, e.y + .2, e.z, { v: [Math.cos(a) * v, (pe ? ao(5, 9) : ao(.6, 3)) * R, Math.sin(a) * v], vida: ao(.5, .95), tam: R * .26, fim: R * ao(.5, .85), freio: 3.4, peso: -1.6, cor: '#e9dfd4', cor2: '#8d7f93', op: .86, soma: 2 }); }
      faiscas(e.x, e.y, e.z, n, 11 * Math.sqrt(R), '#ffcf66', .9); part.por(P.anel, e.x, alturaEm(w, e.x, e.z) + .12, e.z, { v: [0, 1, 0], vida: .5, tam: .4, fim: R * 5.5, cor: '#ffe6c0' }); const h = alturaEm(w, e.x, e.z); if (e.y - h < R * 1.5) marcas.por(MARCA.queima, e.x, h, e.z, 0, 1, 0, R * 1.5);
      if (R > 1.4) letras.escrever('ドゴオオン', e.x, e.y + R * 1.5 + .4, e.z, { tam: limitar(R * .34, .28, .95), cor: '#ffcf33', vida: 1, sobe: .8 });
    },
    // Soco: riscos do punho, clarão de tinta onde pegou, poeira empurrada.
    soco(w, e, d) {
      const k = limitar(Math.cbrt((e.E || 400) / 1000), .5, 2.2), c = e.stand ? cor(e.stand) : '#fff4dc', dx = e.dx || 0, dy = e.dy || 0, dz = e.dz || 0, real = e.livre, sx = ao(-.35, .35), sy = ao(-.3, .4); e.k = k;
      if (e.stand) part.por(P.risco, e.x + dz * sx - dx * .3, e.y + sy, e.z - dx * sx - dz * .3, { v: [dx * 9, dy * 9, dz * 9], vida: .13, tam: .075 * k, fim: .95 * k, cor: c, real });
      if (e.pegou) {
        // o contato é dentro do corpo de quem apanhou: vem para perto do olho, senão ninguém vê. Golpe avulso é maior; na rajada vêm muitos, e cada um fica pequeno
        const so = !e.stand || e.E > 1800, g = so ? 1.35 : 1; let x = e.x + dz * sx, y = e.y + sy, z = e.z - dx * sx; { const D = longe({ x, y, z }) || 1, q = Math.min(.75, D * .3) / D; x += (olho.x - x) * q; y += (olho.y - y) * q; z += (olho.z - z) * q; }
        part.por(P.estouro, x, y, z, { vida: so ? .2 : .15, tam: .34 * k * g, fim: .62 * k * g, cor: c, real }); part.por(P.fios, x, y, z, { vida: .17, tam: .7 * k * g, fim: 1.5 * k, cor: '#ffffff', real }); part.por(P.brilho, x, y, z, { vida: .16, tam: .9 * k, cor: c, real, op: 1 });
        for (let i = 0; i < 3; i++) part.por(P.faisca, x, y, z, { v: [ao(-6, 6) + dx * 7, ao(-2, 6), ao(-6, 6) + dz * 7], vida: ao(.18, .4), tam: .03 * k, freio: 2, peso: 6, cor: '#fff0c4', real }); if (k > 1.3) part.por(P.anel, x, y, z, { v: [dx, dy, dz], vida: .32, tam: .3, fim: 1.9 * k, cor: '#ffffff', real });
      }
      const h = alturaEm(w, e.x, e.z); if (e.y - h < 1.2 && acaso() < .35) poeira(e.x, h + .1, e.z, 1, 1.4, .5 * k, PISO[superficieEm(w, e.x, e.z)] || PADRAO, .6, .8);
      if (solidoEm(w, e.x + dx * .55, e.y, e.z + dz * .55)) { const eixo = Math.abs(dx) > Math.abs(dz), nx = eixo ? -Math.sign(dx) : 0, nz = eixo ? 0 : -Math.sign(dz); let q = 0; while (q < 1.2 && !solidoEm(w, e.x + dx * q, e.y, e.z + dz * q)) q += .06; const px = e.x + dx * q, pz = e.z + dz * q; marcas.por(MARCA.racha, eixo ? Math.round(px * 2) / 2 : px, e.y, eixo ? pz : Math.round(pz * 2) / 2, nx, 0, nz, .32 * k + .12); }
    },
    dano(w, e, d) {
      const k = limitar(Math.sqrt((e.n || 1) / 12), .3, 2.2), n = d > 45 ? 1 : Math.ceil(k * 2.5); if (e.tipo !== 'zona') for (let i = 0; i < n; i++) part.por(P.gota, e.x, e.y + .1, e.z, { v: [ao(-3, 3) * k, ao(.5, 4) * k, ao(-3, 3) * k], vida: ao(.4, .8), tam: ao(.05, .12) * Math.sqrt(k), peso: 9.8, cor: SANGUE, chao: chaoDe(w, e.x, e.y, e.z) + .03 });
      if (k > .7) { const c = chaoDe(w, e.x, e.y, e.z); if (e.y - c < 2) marcas.por(MARCA.sangue, e.x + ao(-.7, .7), c, e.z + ao(-.7, .7), 0, 1, 0, ao(.18, .4) * k, { cor: '#d3122e', vida: 25, op: 1 }); if (k > 1.7) letras.escrever('ドグシャッ', e.x, e.y + .9, e.z, { tam: .26 + k * .14, cor: '#ffffff', vida: .6, sobe: .6, dx: ao(-.6, .6) }); }
    },
    morreu(w, e) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; part.por(P.estrela, e.x, e.y + .3, e.z, { v: [Math.cos(a) * 3.4, ao(1, 4), Math.sin(a) * 3.4], vida: ao(.6, 1.1), tam: .18, freio: 2, peso: 2, cor: '#fff3c4' }); } poeira(e.x, e.y, e.z, 7, 2.6, 1, ['#ffffff', '#c9b8d6'], .9, 1.2); letras.escrever('ドジャアッ', e.x, e.y + 1.3, e.z, { tam: .42, cor: '#e01838', vida: 1.1, sobe: .5 }); },
    cravou(w, e, d) { if (e.alvo || d > 60) return; faiscas(e.x, e.y, e.z, 4, 4); const v = Math.hypot(e.vx, e.vy, e.vz) || 1, nx = -e.vx / v, ny = -e.vy / v, nz = -e.vz / v, m = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)), E = q => Math.abs(q) === m ? Math.sign(q) : 0; marcas.por(MARCA.bala, e.x, e.y, e.z, E(nx), E(ny), E(nz), .09, { vida: 30 }); poeira(e.x, e.y, e.z, 1, .8, .35, PADRAO, .7, .6); },
    ricochete(w, e, d) { if (d < 60) faiscas(e.x, e.y, e.z, 7, 6); }, furou(w, e, d) { if (d < 60) poeira(e.x, e.y, e.z, 2, 1.4, .35, PADRAO, .8, .6); },
    baque(w, e, d) { const k = limitar(Math.cbrt((e.E || 3000) / 6000), .4, 3); poeira(e.x, e.y, e.z, Math.ceil(3 * k), 2 * k, .8 * k); if (k > 2.4 && d < 80) letras.escrever('ドスン', e.x, e.y + 1, e.z, { tam: .35 * k, cor: '#ffffff', vida: .8, sobe: .3 }); },
    // Antes de ceder, o prédio avisa: poeira escorrendo da linha que está sendo esmagada, lascas pulando
    estalo(w, e, d) { const s = w.est?.get(e.est); if (!s || d > 90) return; const L = s.nx / 2, C = s.nz / 2; for (let i = 0; i < 9; i++) { const a = i & 1, p = acaso(), q = acaso() < .5 ? -.1 : 1.1, x = s.x + L * (a ? p : q), z = s.z + C * (a ? q : p), y = e.y + ao(.3, 2.4); part.por(P.fumaca, x, y, z, { v: [ao(-.2, .2), -ao(.8, 2), ao(-.2, .2)], vida: ao(.9, 1.5), tam: .10, fim: ao(.35, .6), freio: 1, peso: .5, cor: PADRAO[0], cor2: PADRAO[1], op: .7 }); frag.por(x, y, z, ao(-1.5, 1.5), ao(-1, 1), ao(-1.5, 1.5), ao(.04, .10), 2, s.y, '#bdb5ae'); } },
    desabou(w, e, d) { if (d > 110) return; const k = limitar(Math.cbrt(e.m / 2e4), .5, 3); for (let i = 0; i < 6 * k; i++) poeira(e.x + ao(-2, 2) * k, e.y + ao(-1.5, 1.5) * k, e.z + ao(-2, 2) * k, 1, 1.6, 1.1 * k, PADRAO, .75, 1.1); if (k > 1.4 && d < 90) letras.escrever('ゴゴゴゴ', e.x, e.y + 1.5 * k, e.z, { tam: .30 * k, cor: '#e9dfd2', vida: 1.1, treme: 1 }); },
    // Pedaço que bate no chão: a poeira sai rasteira em roda, baixa, e deixa ver por cima
    rachou(w, e, d) { if (d > 110) return; const k = limitar(Math.cbrt((e.E || 1e4) / 6e4), .35, 3), n = Math.ceil(5 + 5 * k), y = chaoDe(w, e.x, e.y + .3, e.z) + .15; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + acaso(), v = ao(4, 7) * Math.sqrt(k); part.por(P.fumaca, e.x + Math.cos(a) * k * .5, y, e.z + Math.sin(a) * k * .5, { v: [Math.cos(a) * v, ao(.2, .8), Math.sin(a) * v], vida: ao(.8, 1.4), tam: .3 * k, fim: ao(.55, .9) * k, freio: 2.2, peso: -.12, cor: PADRAO[0], cor2: PADRAO[1], op: .8 }); }
      for (let i = 0; i < 5 * k; i++) frag.por(e.x + ao(-.5, .5) * k, y + .1, e.z + ao(-.5, .5) * k, ao(-4, 4), ao(2, 6), ao(-4, 4), ao(.06, .2), ao(2, 4), y - .15, i & 1 ? '#bdb8b4' : '#8f8780'); if (k > 1 && d < 60) marcas.por(MARCA.racha, e.x, y - .15, e.z, 0, 1, 0, .8 * k); if (k > 2.2) letras.escrever('ドゴゴ', e.x, e.y + 2 * k, e.z, { tam: .32 * k, cor: '#ffffff', vida: .9 }); },
    cratera(w, e) { poeira(e.x, e.y + .2, e.z, 7, 3.4, e.R * .6, PO.terra, .85, .95); }, bloqueou(w, e) { part.por(P.anel, e.x, e.y, e.z, { v: [0, .3, 1], vida: .25, tam: .2, fim: 1.1, cor: '#ffffff' }); faiscas(e.x, e.y, e.z, 5, 4, '#fff3cf', .3); },
    curou(w, e) { if (w.lutadores.find(l => l.id === e.alvo)?.stand?.id === 'goldexperience') return; // a cura dele tem desenho próprio (tempo.js)
      for (let i = 0; i < 10; i++) part.por(P.estrela, e.x + ao(-.5, .5), e.y + ao(-.4, .3), e.z + ao(-.5, .5), { v: [0, ao(.6, 1.8), 0], vida: ao(.6, 1.2), tam: .13, cor: '#9dffb8' }); },
    pegou(w, e) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; part.por(P.estrela, e.x, e.y + .3, e.z, { v: [Math.cos(a) * 2, ao(1, 3), Math.sin(a) * 2], vida: .7, tam: .15, freio: 2, cor: e.tipo === 'flechaDourada' ? '#ffd24a' : '#fff7d9' }); } },
  };
  return {
    poeira, faiscas, chaoDe,
    fatos(w, lista, camera, nome) { olho = camera; olho.piso = -1e4; resta = 90; for (const e of lista) { const f = F[e.t]; if (!f || e.x === undefined) continue; const d = longe(e); if (d > 130 || e.t === 'quebrou' && --resta < 0) continue; f(w, e, d); } },
    // Pedaço de prédio caindo larga poeira pelas bordas, tanto mais quanto mais depressa cai
    desabando(w, dt, camera, ritmo = 1) { if (!ritmo) return; let n = 0; for (const c of w.corpos) { if (c.tipo !== 'pedaco' || c.parado || c.m < 300) continue; const v = Math.hypot(c.vx, c.vy, c.vz); if (v < 2.5 || Math.hypot(c.x - camera.x, c.z - camera.z) > 80 || ++n > 10) continue; const R = Math.min(c.rb || 1, 7); if (acaso() < dt * Math.min(16, 2 + v) * Math.min(2, R * .5)) { const a = acaso() * 6.28; part.por(P.fumaca, c.x + Math.cos(a) * R * .6, c.y + ao(-.2, .5) * R, c.z + Math.sin(a) * R * .6, { v: [c.vx * .25, c.vy * .2 + .4, c.vz * .25], vida: ao(.7, 1.2), tam: R * .12, fim: R * ao(.22, .38), freio: 1.6, peso: -.1, cor: PADRAO[0], cor2: PADRAO[1], op: .72 }); } } },
    // Quem corre levanta poeira do chão que pisa; rodar no ar não levanta nada.
    pisadas(w, dt, camera, ritmoDe) {
      for (const l of w.lutadores) { if (l.morto || !l.chao || !l.ritmo) continue; const v = Math.hypot(l.vx, l.vz); if (v < 4 || Math.hypot(l.x - camera.x, l.z - camera.z) > 45) continue; const s = (passos.get(l.id) || 0) + v * dt * l.ritmo; if (s > 1.5) { passos.set(l.id, 0); const p = PISO[superficieEm(w, l.x, l.z)] || PADRAO; part.por(P.fumaca, l.x - l.vx * .04, l.y - l.r + .08, l.z - l.vz * .04, { v: [-l.vx * .12, .5, -l.vz * .12], vida: .55, tam: .12, fim: .34 + v * .02, freio: 3, cor: p[0], cor2: p[1], op: .7 }); } else passos.set(l.id, s); }
      for (const c of w.corpos) if (c.tipo === 'carro' && !c.parado && c.ritmo && acaso() < dt * 14 * c.ritmo) { const v = Math.hypot(c.vx, c.vz); if (v > 5 && Math.hypot(c.x - camera.x, c.z - camera.z) < 45) part.por(P.fumaca, c.x, c.y - .4, c.z, { v: [0, .6, 0], vida: .8, tam: .2, fim: .8, cor: PADRAO[0], cor2: PADRAO[1], op: .5 }); }
    },
  };
}
