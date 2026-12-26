// A cidade ao longe: enquanto um prédio não tem o desenho completo, umas poucas caixas com a cor, a altura e as janelas dele
// ficam no lugar. Um desenho só para a cidade inteira, pronto desde o primeiro quadro. Só lê o mundo.
import * as T from 'three';
import { VOX } from '../../sim/base.js';
import { corDe } from './paleta.js';
const CEL = 8, MAX = 5200, M = new T.Matrix4(), C = new T.Color(), nada = new T.Matrix4().makeScale(0, 0, 0); // célula de 4 m
const serve = e => !e.solta && e.ny * VOX >= 2 && e.nx * e.nz * VOX * VOX >= 12;
const moda = L => { let m = 0, q = 0; const n = new Map(); for (const v of L) { const k = (n.get(v) || 0) + 1; n.set(v, k); if (k > q) { q = k; m = v; } } return m; };
// Alturas por célula, juntadas em retângulos: um prédio reto vira uma caixa, um sobrado vira duas ou três.
function resumir(e) {
  const { nx, ny, nz, mat } = e, a = Math.ceil(nx / CEL), b = Math.ceil(nz / CEL), H = new Uint8Array(a * b), S2 = nx * nz, teto = [], lado = []; let vid = 0, tot = 0;
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const x = Math.min(nx - 1, i * CEL + (Math.min(CEL, nx - i * CEL) >> 1)), z = Math.min(nz - 1, j * CEL + (Math.min(CEL, nz - j * CEL) >> 1)); let y = ny - 1; while (y >= 0 && !mat[y * S2 + z * nx + x]) y--; if (y >= 0) teto.push(mat[y * S2 + z * nx + x]); H[j * a + i] = Math.min(255, Math.round((y + 1) / 4)); }
  const olha = (x, y, z, dx, dz) => { tot++; for (let k = 0; k < 4; k++) { const v = mat[y * S2 + (z + dz * k) * nx + x + dx * k]; if (v && (v & 15) === 1) { vid++; return; } if (v) return void lado.push(v); } };
  if (nx > 7 && nz > 7) for (let y = Math.min(3, ny - 1); y < ny; y += 3) { for (let x = 2; x < nx - 2; x += 5) { olha(x, y, 0, 0, 1); olha(x, y, nz - 1, 0, -1); } for (let z = 2; z < nz - 2; z += 5) { olha(0, y, z, 1, 0); olha(nx - 1, y, z, -1, 0); } }
  const caixas = [], feito = new Uint8Array(a * b);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const h = H[j * a + i]; if (!h || feito[j * a + i]) continue; let l = 1, p = 1; const vale = (x, z) => H[z * a + x] === h && !feito[z * a + x]; while (i + l < a && vale(i + l, j)) l++; f: while (j + p < b) { for (let k = 0; k < l; k++) if (!vale(i + k, j + p)) break f; p++; } for (let z = 0; z < p; z++) feito.fill(1, (j + z) * a + i, (j + z) * a + i + l); caixas.push([i * CEL, j * CEL, Math.min(nx, (i + l) * CEL), Math.min(nz, (j + p) * CEL), Math.min(ny, h * 4)]); }
  return { caixas, parede: corDe(moda(lado.length ? lado : teto)), teto: corDe(moda(teto)), vidro: tot ? vid / tot : 0 };
}
export function criarLonge(cena, un, tratar) {
  const g = new T.BoxGeometry(1, 1, 1); g.translate(.5, .5, .5); const topo = new T.InstancedBufferAttribute(new Uint8Array(MAX * 4), 4, true); g.setAttribute('aTeto', topo);
  const mat = new T.MeshLambertMaterial(); mat.onBeforeCompile = s => { Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTeto; varying vec4 lT; varying vec3 lP, lN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlT = aTeto; lN = normal; lP = position * vec3(instanceMatrix[0].x, instanceMatrix[1].y, instanceMatrix[2].z) + vec3(instanceMatrix[3].x, 0., instanceMatrix[3].z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 lT; varying vec3 lP, lN; uniform float cNoite; float lH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9371.7); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 acesa = vec3(0.); if (lN.y > .5) diffuseColor.rgb = lT.rgb * .84; else { vec2 q = vec2(abs(lN.x) > .5 ? lP.z : lP.x, lP.y) / vec2(3., 3.2), i = floor(q), f = fract(q); float nit = 1. - smoothstep(.10, .45, max(fwidth(q.x), fwidth(q.y))), tem = step(.01, lT.a), larga = smoothstep(.62, .85, lT.a), bx = mix(.20, .03, larga), by = mix(.30, .14, larga), jan = smoothstep(bx, bx + .04, f.x) * smoothstep(1. - bx, .96 - bx, f.x) * smoothstep(by, by + .04, f.y) * smoothstep(.84, .80, f.y) * tem, h = lH(i + floor(lP.xz / 40.) * 7.); jan = mix(mix(.26, .62, larga) * tem, jan, nit); diffuseColor.rgb *= .84 + .16 * smoothstep(0., 9., lP.y); diffuseColor.rgb *= 1. - .12 * nit * smoothstep(.10, .06, f.y) * tem;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.10, .24, .42), vec3(.34, .58, .80), f.y * nit + .5 * (1. - nit)) * (.8 + .35 * h), jan * .85); acesa = vec3(1., .66, .28) * jan * step(.52, h) * cNoite * 1.1; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += acesa;'); };
  mat.customProgramCacheKey = () => 'longe'; tratar?.(mat, {}); const malha = new T.InstancedMesh(g, mat, MAX); malha.count = 1; malha.setMatrixAt(0, nada); malha.setColorAt(0, C.set('#fff')); malha.frustumCulled = false; malha.name = 'longe'; cena.add(malha);
  const L = new Map(), livres = []; let fim = 1, mexeu = false, pintou = false, giro = 0;
  const tirar = r => { for (const i of r.vagas) { malha.setMatrixAt(i, nada); livres.push(i); } r.vagas = []; mexeu = true; };
  function refazer(r) { const e = r.e; tirar(r); r.ver = e.ver; const s = resumir(e), jan = e.ny * VOX >= 4 && e.tipo !== 'navio' && e.tipo !== 'guindaste' && e.tipo !== 'conteiner' ? 255 : 0; r.caixas = s.caixas; for (let k = 0; k < s.caixas.length; k++) { const i = livres.length ? livres.pop() : fim < MAX ? fim++ : -1; if (i < 0) break; r.vagas.push(i); malha.setColorAt(i, C.set(s.parede)); C.set(s.teto); topo.setXYZW(i, C.r, C.g, C.b, jan ? Math.min(1, .35 + s.vidro) : 0); } r.on = null; pintou = true; malha.count = fim; }
  function mostrar(r, sim) { r.on = sim; const e = r.e, f = .12; r.vagas.forEach((i, k) => { if (!sim) return malha.setMatrixAt(i, nada); const [x0, z0, x1, z1, h] = r.caixas[k]; M.makeScale((x1 - x0) * VOX - f * 2, h * VOX - f, (z1 - z0) * VOX - f * 2); M.setPosition(e.x + x0 * VOX + f, e.y, e.z + z0 * VOX + f); malha.setMatrixAt(i, M); }); mexeu = true; }
  return { malha, atualizar(w, desenhado, ms = 1) {
    const t0 = performance.now(); let cabe = true; giro++;
    for (const e of w.est.values()) { let r = L.get(e.id); if (r && r.e !== e) { tirar(r); L.delete(e.id); r = null; } if (!r) { if (!cabe || !serve(e)) continue; L.set(e.id, r = { e, ver: -1, vagas: [], caixas: [], on: null }); } r.giro = giro; const sim = !e.solta && !desenhado(e); if (sim && r.ver !== e.ver && cabe) { refazer(r); cabe = performance.now() - t0 < ms; } if (r.on !== sim) mostrar(r, sim); }
    for (const [id, r] of L) if (r.giro !== giro) { tirar(r); L.delete(id); }
    if (mexeu) { malha.instanceMatrix.needsUpdate = true; mexeu = false; } if (pintou) { malha.instanceColor.needsUpdate = topo.needsUpdate = true; pintou = false; } return cabe;
  }, get caixas() { return fim; }, descartar() { cena.remove(malha); g.dispose(); mat.dispose(); malha.dispose(); } };
}
