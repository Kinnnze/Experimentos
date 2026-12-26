// As coisas que voam, rolam e rastejam e que nenhuma outra parte desenha: tiros, moeda, disco, bichos, rolo compressor.
// Cada modelo é uma geometria só, repetida. Posição, rumo e giro vêm do corpo ou do tiro que existe no mundo.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const TAU = Math.PI * 2, M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), Z = new T.Vector3(0, 0, 1), Y = new T.Vector3(0, 1, 0), D = new T.Vector3(), COR = new T.Color();
function pintar(g, cor) { g = g.index ? g.toNonIndexed() : g; const c = new T.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const por = (g, x, y, z, r = [0, 0, 0]) => g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(1, 1, 1)));
const cx = (a, b, c, x, y, z, cor, r) => pintar(por(new T.BoxGeometry(a, b, c), x, y, z, r), cor), cil = (r1, r2, h, x, y, z, cor, r, n = 10) => pintar(por(new T.CylinderGeometry(r1, r2, h, n), x, y, z, r), cor);
const bola = (r, x, y, z, cor, e = [1, 1, 1], n = 10) => pintar(por(new T.SphereGeometry(r, n, Math.max(6, n * .7 | 0)).scale(...e), x, y, z), cor), junta = (...L) => mergeGeometries(L.flat()), DEITA = [Math.PI / 2, 0, 0], RODA = [0, 0, Math.PI / 2];
// Disco do Whitesnake: reflexos de arco-íris em leque e o furo no meio
function disco() { const g = new T.RingGeometry(.045, .19, 40, 2).toNonIndexed(), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), an = Math.atan2(y, x) * 2; COR.setHSL(((an / TAU + r * 2.4) % 1 + 1) % 1, r < .06 ? 0 : .75, r < .06 ? .95 : .62 + .22 * Math.cos(an)); a.set([COR.r, COR.g, COR.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); const v = g.clone().rotateY(Math.PI); return mergeGeometries([g, v, pintar(new T.TorusGeometry(.19, .008, 4, 40), '#f4f6ff'), pintar(new T.TorusGeometry(.045, .008, 4, 20), '#9aa3c0')]); }
function rolo() { // rolo compressor: metade 1,1 × 1,2 × 2,2 m; frente em +z
  const A = '#f2b81c', E = '#c98a10', C = '#3a3d48', F = '#8d96a8', L = [cil(.72, .72, 1.75, 0, -.48, 1.42, F, RODA, 22), cil(.74, .74, .10, .86, -.48, 1.42, C, RODA, 22), cil(.74, .74, .10, -.86, -.48, 1.42, C, RODA, 22), cil(.16, .16, 2.0, 0, -.48, 1.42, E, RODA)];
  for (const s of [-1, 1]) { L.push(cil(.62, .62, .42, s * .78, -.58, -1.25, '#22242c', RODA, 18), cil(.28, .28, .46, s * .78, -.58, -1.25, A, RODA, 10), cx(.12, .34, 1.7, s * 1.0, -.1, 1.1, A), cx(.07, 1.05, .07, s * .82, .62, -.1, C), cx(.07, 1.05, .07, s * .82, .62, -1.5, C)); }
  L.push(cx(1.5, .62, 1.9, 0, .02, -.75, A), cx(1.3, .5, .9, 0, .08, .35, A, [.12, 0, 0]), cx(1.52, .10, 1.92, 0, -.24, -.75, C), cx(1.85, .12, 1.75, 0, 1.16, -.8, E), cx(.6, .5, .16, 0, .52, -1.2, C), cx(.6, .12, .5, 0, .34, -.95, C), cil(.03, .03, .5, 0, .5, -.25, C, [.6, 0, 0]), cil(.2, .2, .04, 0, .72, -.38, C, [.6, 0, 0], 12), cil(.06, .06, .5, .45, .55, .3, C));
  for (const s of [-1, 1]) L.push(cx(.03, .14, 1.5, s * .765, .08, -.75, '#1c1d24'), bola(.10, s * .45, .3, .84, '#fff6cf', [1, 1, .5], 8)); return junta(L); }
const FORMA = {
  // faca de arremesso: lâmina larga de dois gumes, guarda dourada e cabo escuro
  faca: () => junta(cx(.050, .010, .17, 0, 0, .06, '#eef3ff'), pintar(por(new T.ConeGeometry(.0354, .10, 4).rotateY(Math.PI / 4).scale(1, 1, .2), 0, 0, .195, DEITA), '#ffffff'), cx(.012, .016, .2, 0, 0, .07, '#aab6d2'), cx(.095, .022, .02, 0, 0, -.03, '#d9a83c'), cx(.026, .022, .11, 0, 0, -.09, '#3a2440'), bola(.02, 0, 0, -.15, '#d9a83c', [1, 1, 1], 6)),
  bala: () => junta(cil(.030, .030, .07, 0, 0, 0, '#c98a3c', DEITA, 10), bola(.030, 0, 0, .035, '#e8b469', [1, 1, 1.9], 10), cil(.032, .032, .012, 0, 0, -.02, '#8a5a24', DEITA, 10)),
  pedra: () => { const g = new T.IcosahedronGeometry(.075, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * Math.sin(x * 71 + y * 53) * Math.cos(z * 61 + y * 31); p.setXYZ(i, x * k * 1.15, y * k * .8, z * k); } g.computeVertexNormals(); return pintar(g, '#ffffff'); },
  gosma: () => junta(bola(.15, 0, 0, 0, '#ffffff', [1, 1, 1.25], 14), bola(.07, .02, .05, -.2, '#ffffff', [1, 1, 1.3], 8), bola(.04, -.03, .02, -.33, '#ffffff', [1, 1, 1], 6)),
  estilhaco: () => junta(pintar(por(new T.ConeGeometry(.045, .26, 4), 0, 0, .10, DEITA), '#ff2a48'), pintar(por(new T.ConeGeometry(.045, .12, 4), 0, 0, -.09, [-Math.PI / 2, 0, 0]), '#8e0a22')),
  granada: () => junta(bola(.085, 0, 0, 0, '#4f7a4a', [1, 1.2, 1], 12), cil(.03, .035, .05, 0, .11, 0, '#c9cfdf'), cx(.026, .11, .016, .055, .075, 0, '#c9cfdf', [0, 0, .5]), cil(.088, .088, .016, 0, 0, 0, '#3c5e39', undefined, 12)),
  moeda: () => junta(cil(.11, .11, .018, 0, 0, 0, '#d6dbe8', undefined, 26), cil(.092, .092, .022, 0, 0, 0, '#aeb6c8', undefined, 26), cil(.05, .05, .026, 0, 0, 0, '#eef1fa', undefined, 14)),
  disco, rolo,
  mosca: () => junta(bola(.07, 0, 0, -.05, '#4a3a5e', [1, .9, 1.4], 10), bola(.05, 0, .01, .07, '#5d4a78', [1, 1, 1], 8), [-1, 1].flatMap(s => [bola(.028, s * .034, .025, .1, '#e0264f', [1, 1.1, 1], 7), cx(.02, .06, .008, s * .05, -.06, 0, '#2a2036', [0, 0, s * .6])])),
  asa: () => pintar(new T.CircleGeometry(.09, 10).scale(.55, 1, 1).translate(0, .085, 0), '#e6f6ff'),
  gomo: () => junta(bola(.11, 0, 0, 0, '#5fae4a', [1, .85, 1.35], 10), bola(.08, 0, -.045, 0, '#efe6a8', [1, .7, 1.4], 8), cx(.09, .03, .09, 0, .085, 0, '#d9a63a', [0, .78, 0])),
  cobra: () => junta(bola(.13, 0, 0, .04, '#5fae4a', [1.05, .7, 1.3], 12), bola(.10, 0, -.03, .05, '#efe6a8', [1, .6, 1.3], 10), cx(.022, .008, .16, 0, -.02, .26, '#e0264f'), [-1, 1].flatMap(s => [bola(.036, s * .075, .055, .10, '#ffe14a', [1, 1, 1], 8), bola(.018, s * .092, .062, .125, '#161018', [.7, 1.4, 1], 6)])),
  sapo: () => junta(bola(.19, 0, 0, 0, '#69c04f', [1.05, .82, 1.1], 14), bola(.16, 0, -.05, .05, '#f3ecc0', [1, .75, 1], 12), [-1, 1].flatMap(s => [bola(.062, s * .10, .13, .09, '#69c04f', [1, 1, 1], 8), bola(.048, s * .112, .15, .115, '#fff7d8', [1, 1, 1], 8), bola(.024, s * .122, .155, .15, '#161018', [1.4, .8, .8], 6), bola(.085, s * .18, -.08, -.08, '#4f9d3b', [.7, .8, 1.4], 8), bola(.045, s * .13, -.14, .15, '#4f9d3b', [1, .5, 1.5], 6), cx(.07, .03, .05, s * .17, -.155, -.02, '#4f9d3b')]), cx(.16, .012, .02, 0, -.005, .205, '#2d5e22')),
  escorpiao: () => junta(bola(.12, 0, 0, 0, '#c8622a', [1, .6, 1.4], 10), [-1, 1].flatMap(s => [cil(.02, .028, .16, s * .12, .0, .16, '#a84a1c', [1.2, 0, s * .5], 6), bola(.05, s * .16, .01, .26, '#e07a36', [.8, .7, 1.5], 8), bola(.018, s * .045, .06, .13, '#161018', [1, 1, 1], 6), ...[-.08, .0, .08].map(z => cx(.16, .016, .018, s * .16, -.045, z, '#8c3c16', [0, s * z * 4, -s * .5]))]), [0, 1, 2, 3].map(i => bola(.055 - i * .007, 0, .06 + Math.sin(i * .55 + .2) * .17, -.17 - Math.sin(i * .8) * .08 + (i === 3 ? .06 : 0), '#d56d2e', [1, 1, 1], 8)), pintar(por(new T.ConeGeometry(.028, .11, 6), 0, .27, -.10, [1.9, 0, 0]), '#2c1410')),
  inseto: () => junta(bola(.12, 0, 0, 0, '#8e1f33', [1, .7, 1.25], 12), bola(.065, 0, 0, .15, '#1a1016', [1, .8, .8], 8), cx(.008, .06, .26, 0, .06, 0, '#1a1016'), [-1, 1].flatMap(s => [bola(.028, s * .055, .06, .03, '#1a1016', [1, .6, 1], 6), bola(.028, s * .05, .055, -.07, '#1a1016', [1, .6, 1], 6), ...[-.08, 0, .08].map(z => cx(.12, .012, .016, s * .13, -.05, z, '#1a1016', [0, 0, -s * .5]))])),
  cabo: () => junta(cil(.035, .035, .9, 0, 0, 0, '#22242c', DEITA, 8), cil(.018, .018, .1, .012, 0, .49, '#e08a3c', DEITA, 6), cil(.012, .012, .1, -.014, .01, .48, '#ffd27a', DEITA, 6)),
  // o diretor do hospital visto de costas: sobretudo claro, chapéu de aba larga e bengala
  doutor: () => junta(bola(.45, 0, 0, 0, '#e9e2d3', [1, 1, 1], 20), bola(.455, 0, -.10, 0, '#d8cdb8', [1, .72, 1], 20), cx(.018, .52, .02, 0, -.10, -.452, '#a3957c'), cil(.62, .62, .035, 0, .33, 0, '#f4eee0', [-.12, 0, 0], 26), cil(.30, .36, .26, 0, .46, .01, '#f4eee0', [-.12, 0, 0], 20), cil(.365, .37, .07, 0, .375, 0, '#4a3a2c', [-.12, 0, 0], 20), bola(.40, 0, .10, .02, '#6a5a4a', [1, .72, .98], 16), [-1, 1].flatMap(s => [bola(.12, s * .20, -.44, 0, '#3a2f28', [1, .6, 1.4], 10), bola(.10, s * .50, -.10, .05, '#f0d2b8', [1, 1, 1], 10)]), cil(.018, .018, .62, .56, -.22, .10, '#2a2230', undefined, 8), cil(.035, .02, .06, .56, .10, .10, '#d9a83c', undefined, 8)),
  parte: () => junta(bola(.12, 0, 0, 0, '#f3c9a8', [1, .9, 1.1], 12), bola(.10, 0, 0, -.05, '#c3122e', [.95, .85, .8], 10)),
  bandeira: () => { const g = new T.PlaneGeometry(1.7, 1.05, 34, 13).toNonIndexed(), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 + .85, y = .525 - (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, canto = x < .68 && y < .565, li = Math.floor(y / 1.05 * 13); const est = canto && (Math.floor(x / .05) + Math.floor(y / .08)) % 3 === 0; COR.set(canto ? est ? '#ffffff' : '#25346e' : li % 2 ? '#fbf6ee' : '#c0203a'); for (let k = 0; k < 3; k++) a.set([COR.r, COR.g, COR.b], (i + k) * 3); } for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5.2) * .05 + Math.sin(p.getY(i) * 7) * .025); g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; },
};
const TIRO = { estilhaco: ['estilhaco', 1.2], bala: ['bala', 1.5], faca: ['faca', 1.5], pedra: ['pedra', 1], granada: ['granada', 1.1], sangue: ['gosma', .75, '#d3122e'], acido: ['gosma', 1.15, '#c9f27a'] };
export const semModelo = t => !TIRO[t];
export function criarCoisas(cena, tratar) {
  const tons = new T.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T.RedFormat); tons.needsUpdate = true; tons.minFilter = tons.magFilter = T.NearestFilter;
  const mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: tons, emissive: '#1c1622', side: T.DoubleSide }); tratar(mat, { livre: { value: 0 } }); const L = {}, n = {}; let olho = null;
  function mais(k, x, y, z, q, e = 1, cor = '#ffffff') { // o modelo só nasce quando a primeira coisa daquele tipo aparece
    let m = L[k]; if (!m) { m = L[k] = new T.InstancedMesh(FORMA[k](), mat, k === 'gomo' ? 48 : 24); m.frustumCulled = false; m.castShadow = k !== 'asa'; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, COR.set('#fff')); cena.add(m); n[k] = 0; } if (n[k] >= m.instanceMatrix.count) return;
    M.compose(P.set(x, y, z), q, typeof e === 'number' ? S.setScalar(e) : S.set(...e)); m.setMatrixAt(n[k], M); m.setColorAt(n[k]++, COR.set(cor)); }
  const rumo = (x, y, z) => Q.setFromUnitVectors(Z, D.set(x, y, z).normalize()), deitado = (vx, vz, g = 0) => Q.setFromAxisAngle(Y, Math.hypot(vx, vz) > .2 ? Math.atan2(vx, vz) : g);
  function bicho(c, t) {
    const o = +String(c.id).slice(1) || 0, v = Math.hypot(c.vx, c.vz); if (v > .2) c = { ...c, giro: Math.atan2(c.vx, c.vz) }; const g = c.giro || 0;
    if (c.especie === 'mosca') { deitado(0, 0, g); mais('mosca', c.x, c.y, c.z, Q, 1.25); const b = Math.sin(t * 70 + o) * .7; for (const s of [-1, 1]) { Q2.setFromEuler(new T.Euler(-.5, g, s * (1.15 + b))); mais('asa', c.x, c.y + .05, c.z, Q2, 1.6); } }
    else if (c.especie === 'cobra') { const N = 8, fx = Math.sin(g), fz = Math.cos(g); let px, py, pz; for (let i = 0; i <= N; i++) { const s = i * .17, k = Math.sin(t * 7 * Math.min(1.4, .35 + v * .25) - s * 5 + o) * .13 * Math.min(1, i * .35 + .15), x = c.x - fx * s + fz * k, z = c.z - fz * s - fx * k, y = c.y + (i ? 0 : .10 + Math.sin(t * 3) * .02); if (i) { rumo(px - x, py - y, pz - z); mais('gomo', x, y, z, Q, 1.15 * (1 - i / N * .62)); } else { deitado(0, 0, g); mais('cobra', x, y, z, Q, 1.15); } px = x; py = y; pz = z; } }
    else if (c.especie === 'sapo') { deitado(0, 0, g); const a = Math.min(.5, Math.abs(c.vy) * .08); mais('sapo', c.x, c.y, c.z, Q, [1 - a * .35, 1 + a * .6, 1 + a * .25]); }
    else { deitado(0, 0, g + Math.sin(t * 22) * .06 * Math.min(1, v)); mais('escorpiao', c.x, c.y, c.z, Q, 1.25); }
  }
  const girado = (g, tomba = 0) => Q.setFromEuler(new T.Euler(0, g, tomba, 'YXZ'));
  return {
    mais, rumo, girado,
    atualizar(w, { camera }, ve) {
      for (const k in n) n[k] = 0; olho = camera.position; const longe = c => (c.x - olho.x) ** 2 + (c.y - olho.y) ** 2 + (c.z - olho.z) ** 2 > 110 * 110, t = w.t;
      for (const s of w.tiros) { const f = TIRO[s.tipo]; if (!f || longe(s) || ve({ ...s, quem: s.dono }) !== true) continue; rumo(s.vx, s.vy, s.vz); if (s.tipo === 'granada' || s.tipo === 'pedra') Q.multiply(Q2.setFromAxisAngle(D.set(.8, .5, .3).normalize(), t * 13)); else if (s.tipo === 'faca') Q.multiply(Q2.setFromAxisAngle(Z, (+String(s.id).slice(1) || 0) * 1.7)); mais(f[0], s.x, s.y, s.z, Q, f[1], f[2] || (s.tipo === 'pedra' ? '#a39c98' : '#ffffff')); }
      for (const c of w.corpos) {
        if (c.est || longe(c)) continue; const k = c.tipo; if (k === 'carro' || k === 'prop' || k === 'sheer' || k === 'caco' && c.mat !== undefined || ve(c) !== true) continue; if (c.q) Q.set(c.q[0], c.q[1], c.q[2], c.q[3]); else Q.identity();
        if (k === 'bicho') bicho(c, t); else if (k === 'moeda') { if (Math.hypot(c.vx, c.vy, c.vz) > .8) Q.setFromAxisAngle(D.set(1, 0, .3).normalize(), t * 17); mais('moeda', c.x, c.y - c.r + .02, c.z, Q, 1.15); }
        else if (k === 'rolo') mais('rolo', c.x, c.y, c.z, Q); else if (k === 'granada') mais('granada', c.x, c.y, c.z, Q, 1.1); else if (k === 'cabo') { rumo(c.vx, c.vy, c.vz); mais('cabo', c.x, c.y, c.z, Q); }
        else if (k === 'inseto') { deitado(c.vx, c.vz); mais('inseto', c.x, c.y, c.z, Q, 1.1); } else if (k === 'parte') mais('parte', c.x, c.y, c.z, Q, (c.r || .16) / .13); else if (k === 'bandeira') { Q.setFromUnitVectors(Z, D.set(c.nx, c.ny, c.nz)); mais('bandeira', c.x, c.y, c.z, Q, [1, 1, 1 + 2 * Math.abs(Math.sin(t * 9))]); }
        else if (k === 'bolha' || k === 'explosao') continue; else mais('pedra', c.x, c.y, c.z, Q, (c.r || .15) / .08, '#a89f9b');
      }
      for (const i of w.itens) if (i.tipo === 'disco' && !longe(i) && ve(i) === true) { Q.setFromEuler(new T.Euler(.25, t * 1.6 + i.x, 0)); mais('disco', i.x, i.y + .22 + Math.sin(t * 2 + i.z) * .06, i.z, Q, 1.35); }
    },
    enviar() { for (const k in L) { const m = L[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } },
    descartar() { for (const k in L) { cena.remove(L[k]); L[k].geometry.dispose(); L[k].dispose(); } mat.dispose(); tons.dispose(); },
  };
}
