// Quem está perto de quem: os corpos separados em casas de 16 m, para ninguém precisar olhar a cidade inteira. Refeito quando se usa, nunca guarda estado do jogo.
const CASA = 16, N = 64, MIUDO = 4; // m; casas por lado; maior raio que cabe numa casa (os gigantes ficam numa lista à parte)
const casa = v => { const i = Math.floor(v / CASA); return i < 0 ? 0 : i >= N ? N - 1 : i; };
export class Mapa {
  constructor() { this.topo = new Int16Array(N * N).fill(-1); this.prox = new Int16Array(512); this.usadas = []; this.coisas = []; this.grandes = []; }
  limpar() { for (const c of this.usadas) this.topo[c] = -1; this.usadas.length = this.coisas.length = this.grandes.length = 0; }
  por(o) {
    if ((o.rb || o.r) > MIUDO) { this.grandes.push(o); return; } const i = this.coisas.length, c = casa(o.z) * N + casa(o.x); if (i >= this.prox.length) { const p = new Int16Array(i * 2); p.set(this.prox); this.prox = p; }
    if (this.topo[c] < 0) this.usadas.push(c); this.prox[i] = this.topo[c]; this.topo[c] = i; this.coisas.push(o);
  }
  // Junta em `sai` tudo que pode tocar o quadrado de meio lado r em volta de (x, z). Sobra gente: quem pede confere a distância.
  perto(x, z, r, sai) {
    sai.length = 0; const i0 = casa(x - r - MIUDO), i1 = casa(x + r + MIUDO), j0 = casa(z - r - MIUDO), j1 = casa(z + r + MIUDO);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let k = this.topo[j * N + i]; k >= 0; k = this.prox[k]) sai.push(this.coisas[k]);
    for (const o of this.grandes) if (Math.abs(o.x - x) < r + (o.rb || o.r) && Math.abs(o.z - z) < r + (o.rb || o.r)) sai.push(o); return sai;
  }
}
