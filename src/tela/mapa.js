// Mapa: pintura do chão e das construções feita aos poucos num quadro próprio; mini-mapa e mapa grande só recortam.
import { VOX, limitar } from '../sim/base.js';
import { enxerga } from '../sim/leis.js';
import { ve } from '../sim/voxel.js';
import { naArea } from '../sim/area.js';
const COR = ['#7fd18b', '#77709c', '#b9b3cf', '#b98d6a', '#f0d79a', '#46b4ee', '#d9d4ee', '#d9d4ee', '#a9a4bd', '#8d7a86', '#c08a5c', '#5a4a55', '#e6c9d8'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const cheias = (e, i, k) => { let n = 0; for (let y = 0; y < e.ny; y += 2) if (e.mat[(y * e.nz + k) * e.nx + i] || y + 1 < e.ny && e.mat[((y + 1) * e.nz + k) * e.nx + i]) n = y + 1; return n * VOX; };
// Alcance dos especiais em curso: só o que esta pessoa teria como perceber.
function circulos(w, eu) {
  const L = [], T = w.tempo; for (const k in T.parado || {}) if (T.parado[k].r) L.push([T.parado[k], '#ffcf3f', false, true]); for (const k in T.acelerado || {}) if (T.acelerado[k].ligado && T.acelerado[k].r) L.push([T.acelerado[k], '#c58bff', false, true]);
  for (const k in T.apagado || {}) { const a = T.apagado[k]; if (!a.r) continue; const sente = k === eu.id || eu.percebeApagado; if (sente || eu.stand && !naArea(a, eu)) L.push([a, sente ? '#ff1f3d' : '#ff1f3d80', false, sente]); }
  for (const q of w.campos) if (q.tipo === 'calamidade' && q.dono === eu.id && q.r) L.push([q, '#e0a83a', true]); const p = eu.stand?.d?.poeira; if (p?.r) L.push([p, '#ff6fbd', true]); return L;
}
export function criarMapa() {
  const T = document.createElement('canvas'), g = T.getContext('2d'); let w = null, passo = 1, lin = 0, ver = -1, versoes = new Map(), fila = [], olha = 0, verificar = 0;
  const vistas = new Map(); // itens que já apareceram diante de quem joga
  function comecar(novo) { w = novo; passo = Math.max(1, Math.ceil(w.lado / 1024)); T.width = T.height = Math.ceil(w.lado / passo); lin = 0; ver = -1; versoes = new Map(); fila = []; vistas.clear(); }
  function chao(z0, z1) {
    const W = T.width, im = g.createImageData(W, z1 - z0), d = im.data, S = w.terreno.sup; let k = 0;
    for (let z = z0; z < z1; z++) for (let x = 0; x < W; x++) { const c = COR[S[z * passo * w.lado + x * passo]] || COR[0]; d[k++] = c[0]; d[k++] = c[1]; d[k++] = c[2]; d[k++] = 255; } g.putImageData(im, 0, z0);
  }
  function casa(e) {
    versoes.set(e.id, e.ver); if (e.solta) return; const q = 2 * passo; const p = 1 / passo;
    for (let k = 0; k < e.nz; k += q) for (let i = 0; i < e.nx; i += q) { let h = 0; for (let a = 0; a < q && k + a < e.nz; a++) for (let b = 0; b < q && i + b < e.nx; b++) h = Math.max(h, cheias(e, i + b, k + a)); if (h < 1) continue; const l = limitar(34 + h * 1.5, 34, 82); g.fillStyle = `hsl(268 30% ${l}%)`; g.fillRect((e.x + i * VOX) * p, (e.z + k * VOX) * p, 1, 1); }
  }
  // Um pouquinho por quadro, para não pesar
  function trabalhar(novo) {
    if (novo !== w) comecar(novo); const H = T.height;
    if (lin < H) { const a = Math.min(H, lin + Math.max(8, 60000 / H | 0)); chao(lin, a); lin = a; if (lin >= H) { ver = w.terreno.ver; fila = [...w.est.values()]; } return; }
    let n = 0; while (fila.length && n < 6000) { const e = fila.pop(); casa(e); n += e.nx * e.nz * Math.max(1, e.ny / 4); }
    if (!fila.length && ++verificar > 150) { verificar = 0; if (w.terreno.ver !== ver) { lin = 0; return; } let mudou = false; for (const e of w.est.values()) if (versoes.get(e.id) !== e.ver) { mudou = true; g.fillStyle = '#8d7a86'; g.fillRect(e.x / passo, e.z / passo, e.nx * VOX / passo, e.nz * VOX / passo); fila.push(e); } if (mudou && w.est.size > 0) fila = fila.slice(0, 400); }
  }
  function notar(eu, cam) { // um item por vez: está na tela, perto e sem parede na frente?
    const I = w.itens; if (!I.length || !eu) return; for (let n = 0; n < 4; n++) {
      const it = I[olha++ % I.length], d = Math.hypot(it.x - eu.x, it.z - eu.z); if (vistas.has(it.id) || d > 55 || !enxerga(w, eu, it)) continue; const p = cam.projetar(it.x, it.y, it.z);
      if (d < 4 || p.frente && p.x > 0 && p.x < cam.largura && p.y > 0 && p.y < cam.altura && ve(w, cam, it)) vistas.set(it.id, { id: it.id, tipo: it.tipo, x: it.x, y: it.y, z: it.z });
    }
    if (olha % 12 === 0) for (const v of vistas.values()) if (!I.some(i => i.id === v.id) && Math.hypot(v.x - eu.x, v.z - eu.z) < 40) vistas.delete(v.id);
  }
  const seta = (c, x, y, a, t, cor) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -t); c.lineTo(t * .78, t * .8); c.lineTo(0, t * .4); c.lineTo(-t * .78, t * .8); c.closePath(); c.lineWidth = 2.5; c.strokeStyle = '#1b0f33'; c.stroke(); c.fillStyle = cor; c.fill(); c.restore(); };
  const itemC = (c, v, x, y, t) => { const o = v.tipo === 'flechaDourada'; if (/flecha/.test(v.tipo)) { c.save(); c.translate(x, y); c.rotate(.785); c.beginPath(); c.moveTo(0, -t * 1.5); c.lineTo(t, 0); c.lineTo(t * .35, 0); c.lineTo(t * .35, t * 1.4); c.lineTo(-t * .35, t * 1.4); c.lineTo(-t * .35, 0); c.lineTo(-t, 0); c.closePath(); c.lineWidth = 2.5; c.strokeStyle = '#1b0f33'; c.stroke(); c.fillStyle = o ? '#ffd91a' : '#fff'; c.fill(); c.restore(); } else { c.beginPath(); c.arc(x, y, t * .7, 0, 7); c.fillStyle = v.tipo === 'cura' ? '#4be38a' : '#ff9a3d'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1b0f33'; c.stroke(); } };
  // Desenha com o centro em (cx,cz), `m` metros de largura. giro: gira o mapa junto com a câmera.
  // No mundo, olhando para +z, a direita é −x: por isso o mapa é virado de lado para o norte (+z) ficar em cima.
  function desenhar(cv, eu, cam, { m = 130, cx = eu.x, cz = eu.z, giro = cam.giro, grande = false, nomes = [] } = {}) {
    const c = cv.getContext('2d'), R = cv.width, s = R / m, pt = (x, z) => { const dx = cx - x, dz = z - cz, a = giro, co = Math.cos(a), se = Math.sin(a); return [R / 2 + (dx * co + dz * se) * s, R / 2 - (dz * co - dx * se) * s]; };
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#46b4ee'; c.fillRect(0, 0, R, R);
    c.save(); { const co = Math.cos(giro), se = Math.sin(giro), k = passo * s; c.setTransform(-co * k, -se * k, se * k, -co * k, R / 2 + (cx * co - cz * se) * s, R / 2 + (cx * se + cz * co) * s); c.imageSmoothingEnabled = k < 1.2; c.drawImage(T, 0, 0); } c.restore();
    const z = w.zona; if (z?.r) {
      const [x, y] = pt(z.x, z.z); c.beginPath(); c.rect(0, 0, R, R); c.moveTo(x + Math.max(0, z.r * s), y); c.arc(x, y, Math.max(0, z.r * s), 0, Math.PI * 2, true); c.fillStyle = '#c4147a66'; c.fill('evenodd'); c.beginPath(); c.arc(x, y, Math.max(0, z.r * s), 0, 7); c.lineWidth = R / 55; c.strokeStyle = '#ff2e7e'; c.stroke();
      if (z.alvo?.r !== undefined) { const [a, b] = pt(z.alvo.x, z.alvo.z); c.beginPath(); c.arc(a, b, z.alvo.r * s, 0, 7); c.lineWidth = R / 70; c.strokeStyle = '#fff'; c.stroke(); }
    }
    for (const [a, cor, traco, cheio] of circulos(w, eu)) { const [x, y] = pt(a.x, a.z); c.beginPath(); c.arc(x, y, a.r * s, 0, 7); if (cheio) { c.fillStyle = cor + '20'; c.fill(); } c.lineWidth = R / 70; c.strokeStyle = cor; c.setLineDash(traco ? [R / 28, R / 40] : []); c.stroke(); c.setLineDash([]); }
    const t = grande ? R / 60 : R / 24; for (const v of vistas.values()) { const [x, y] = pt(v.x, v.z), dx = x - R / 2, dy = y - R / 2, d = Math.hypot(dx, dy), lim = R / 2 - t * 1.6; if (d > lim) { if (grande || d > lim * 1.7) continue; itemC(c, v, R / 2 + dx / d * lim, R / 2 + dy / d * lim, t * .75); } else itemC(c, v, x, y, t); }
    for (const q of w.campos) if (q.tipo === 'lugar' && q.soDe === eu.id) { let [x, y] = pt(q.x, q.z); const dx = x - R / 2, dy = y - R / 2, d = Math.hypot(dx, dy), lim = R / 2 - t * 1.4; if (d > lim) { x = R / 2 + dx / d * lim; y = R / 2 + dy / d * lim; } c.beginPath(); c.arc(x, y, t * .8, 0, 7); c.fillStyle = '#4be38a'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#1b0f33'; c.stroke(); }
    if (grande) { // bairros primeiro; um nome que cairia em cima de outro não aparece
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const postos = [], [ex, ey] = pt(eu.x, eu.z); postos.push([ex - t, ey - t, ex + t, ey + t]);
      for (const b of [...nomes].sort((p, q) => (q.tipo === 'bairro') - (p.tipo === 'bairro'))) {
        const f = R / (b.tipo === 'bairro' ? 29 : 36); c.font = `${f}px "Dela Gothic One",sans-serif`; let [x, y] = pt(b.x, b.z); const l = c.measureText(b.nome).width / 2 + f * .3; x = limitar(x, l + f * .4, R - l - f * .4); y = limitar(y, f * 1.1, R - f * 1.1);
        const livre = [0, f * 1.25, -f * 1.25].find(d => !postos.some(q => x - l < q[2] && x + l > q[0] && y + d - f * .55 < q[3] && y + d + f * .55 > q[1])); if (livre === undefined) continue; y += livre;
        postos.push([x - l, y - f * .55, x + l, y + f * .55]); c.lineWidth = f / 3.6; c.strokeStyle = '#1b0f33'; c.strokeText(b.nome, x, y); c.fillStyle = b.tipo === 'bairro' ? '#fff' : '#ffe98a'; c.fillText(b.nome, x, y);
      }
    }
    const [x, y] = pt(eu.x, eu.z); seta(c, x, y, (grande ? -cam.giro : giro - cam.giro), t * 1.15, '#ffd91a');
  }
  return { trabalhar, notar, desenhar, vistas, marcar(i) { vistas.set(i.id, { id: i.id, tipo: i.tipo, x: i.x, y: i.y, z: i.z }); }, get pronto() { return lin >= T.height && !fila.length; }, esquecer() { vistas.clear(); } };
}
// Nome do lugar: um marco bem perto ganha do bairro.
const lugares = w => w.cidade?.lugares || w.bairros || [];
export function bairroEm(w, x, z) { let m = null, md = 1e9; for (const b of lugares(w)) { const d = Math.hypot(x - b.x, z - b.z); if (b.tipo !== 'bairro' && d > (b.r || 30)) continue; const q = b.tipo === 'bairro' ? d : d * .3; if (q < md) { md = q; m = b; } } return m?.nome || ''; }
export const bairrosDe = lugares;
