// Um único malhão com muitas peças: cada peça é uma faixa de quadriláteros e uma matriz. Uma chamada de desenho por lote
// (WEBGL_multi_draw), com corte por peça e do mais perto para o mais longe. Guarda e devolve espaço como uma reserva.
import * as T from 'three';
const fr = new T.Frustum(), mA = new T.Matrix4(), v = new T.Vector3(), esf = new T.Sphere(), olho = new T.Vector3();
export class Lote extends T.BatchedMesh {
  constructor(material, nPecas, quads) {
    super(nPecas, 4, 6, material); this.pecas = []; this.livres = []; this.nQuads = 0; this.geometry.dispose(); this.crescer(quads); this.frustumCulled = false; this.desenhadas = 0; this.quadsVistos = 0; this.maxPecas = nPecas; this.sombraAte = 48; this.ordem = [];
    this._matricesTexture.needsUpdate = true;
  }
  crescer(q) {
    const g = new T.BufferGeometry(), a = this.geometry.attributes, novo = (C, n, nome, norm) => { const r = new C(q * 4 * n); if (this.nQuads) r.set(a[nome].array); const b = new T.BufferAttribute(r, n, norm); b.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, b); };
    novo(Int16Array, 4, 'position', false); novo(Int8Array, 4, 'normal', true); novo(Uint8Array, 4, 'a1', false); novo(Uint8Array, 4, 'a2', false);
    const i = new Uint32Array(q * 6); for (let k = 0, p = 0; k < q; k++) { const b = k * 4; i[p++] = b; i[p++] = b + 1; i[p++] = b + 2; i[p++] = b; i[p++] = b + 2; i[p++] = b + 3; } g.setIndex(new T.BufferAttribute(i, 1));
    if (this.nQuads) this.geometry.dispose(); this.geometry = g; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); this.liberar(this.nQuads, q - this.nQuads); this.nQuads = q;
  }
  reservar(n) { for (let k = 0; k < this.livres.length; k++) { const l = this.livres[k]; if (l[1] >= n) { const s = l[0]; l[0] += n; l[1] -= n; if (!l[1]) this.livres.splice(k, 1); return s; } } this.crescer(Math.max(Math.ceil(this.nQuads * 1.5), this.nQuads + n)); return this.reservar(n); }
  liberar(s, n) { if (!n) return; const L = this.livres; let k = 0; while (k < L.length && L[k][0] < s) k++; L.splice(k, 0, [s, n]); if (L[k + 1] && s + n === L[k + 1][0]) { L[k][1] += L[k + 1][1]; L.splice(k + 1, 1); } if (k && L[k - 1][0] + L[k - 1][1] === s) { L[k - 1][1] += L[k][1]; L.splice(k, 1); } }
  // m: saída de malha.js. Devolve a peça, ou null se não há nada a desenhar.
  por(m, matriz, centro, raio) {
    if (!m.n) return null; const p = { q: this.reservar(m.n), n: m.n, i: 0, c: new T.Vector3(), r: raio, visivel: true, longe: 1e9 }; this.escrever(p, m); let i = this.pecas.indexOf(null); if (i < 0) { i = this.pecas.length; this.pecas.push(null); } if (i >= this.maxPecas) { this.liberar(p.q, p.n); this.pecas.length = i; return null; } this.pecas[i] = p; p.i = i; p.centro = centro; this.mover(p, matriz); return p;
  }
  escrever(p, m) { const a = this.geometry.attributes, n = m.n * 4; for (const [k, s] of [['position', m.pos], ['normal', m.nor], ['a1', m.a1], ['a2', m.a2]]) { const b = a[k]; b.array.set(s.subarray(0, n * 4), p.q * 16); b.addUpdateRange(p.q * 16, n * 4); b.needsUpdate = true; } }
  mover(p, matriz) { matriz.toArray(this._matricesTexture.image.data, p.i * 16); this._matricesTexture.needsUpdate = true; p.c.copy(p.centro).applyMatrix4(matriz); }
  tirar(p) { if (!p) return; this.pecas[p.i] = null; this.liberar(p.q, p.n); }
  onBeforeRender(r, cena, cam, geo, mat) { this.juntar(cam, mat?.transparent ? -1 : 1, 1e9); }
  onBeforeShadow(r, obj, cam, sombra) { olho.setFromMatrixPosition(cam.matrixWorld); this.juntar(sombra, 0, this.sombraAte); }
  juntar(cam, sinal, ate) {
    fr.setFromProjectionMatrix(mA.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (sinal) olho.setFromMatrixPosition(cam.matrixWorld); const O = this.ordem; O.length = 0; let q = 0;
    for (const p of this.pecas) { if (!p || !p.visivel) continue; esf.center.copy(p.c); esf.radius = p.r; if (!fr.intersectsSphere(esf)) continue; const d = v.subVectors(p.c, olho).length() - p.r; if (d > ate) continue; p.longe = d; O.push(p); q += p.n; }
    if (sinal) O.sort(sinal > 0 ? (a, b) => a.longe - b.longe : (a, b) => b.longe - a.longe); const S = this._multiDrawStarts, C = this._multiDrawCounts, I = this._indirectTexture.image.data; for (let k = 0; k < O.length; k++) { S[k] = O[k].q * 24; C[k] = O[k].n * 6; I[k] = O[k].i; }
    this._indirectTexture.needsUpdate = true; this._multiDrawCount = O.length; if (sinal) { this.desenhadas = O.length; this.quadsVistos = q; }
  }
  raycast() { /* a mira usa a simulação */ }
  dispose() { this.geometry.dispose(); this._matricesTexture.dispose(); this._indirectTexture.dispose(); }
}
