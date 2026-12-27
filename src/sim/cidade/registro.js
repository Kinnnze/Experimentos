// Registro do terreno: de quem é cada pedaço de 0,5 m da cidade. Ruas, trilho, pontes, água, portas e becos se anotam aqui
// e tudo o que é posto depois (casa, poste, árvore, carro) consulta antes de ocupar.
export const USO = { via: 1, faixa: 2, trilho: 4, ponte: 8, agua: 16, porta: 32, beco: 64, viela: 128, caminho: 256, objeto: 512, vaga: 1024 };
const U = USO, NUNCA = U.via | U.faixa | U.trilho | U.ponte | U.agua | U.porta | U.beco | U.caminho | U.objeto | U.vaga;
// O que cada objeto não pode tocar e a folga em volta (m), além do próprio raio. Sem linha própria vale NUNCA.
const PROPRIO = {
  semaforo: { evita: NUNCA & ~(U.faixa | U.objeto), folga: 0 }, cancela: { evita: U.via | U.porta | U.beco | U.agua | U.trilho, folga: 0 }, poste: { folga: .15 }, lanterna: { folga: .1 },
  arvore: { folga: .35 }, cerejeira: { folga: .35 }, pinheiro: { folga: .35 }, palmeira: { folga: .35 }, cipreste: { folga: .3 }, banco: { folga: .35 }, bicicleta: { folga: .3 }, mesa: { folga: .25 }, telefone: { folga: .15 },
  vaso: { folga: 0 }, guardaSol: { folga: .5 },
};
export const regraDe = tipo => { const p = PROPRIO[tipo]; return { evita: p?.evita ?? NUNCA, folga: p?.folga ?? .1 }; };
export const QUADRA = U.via | U.faixa | U.trilho | U.ponte | U.agua; // onde nenhum lote pode encostar
export function criarRegistro(lado) {
  const n = lado * 2, M = new Uint16Array(n * n), c = v => v < 0 ? 0 : v > n ? n : v;
  return {
    marca(uso, x0, z0, x1, z1) { const a = c(Math.floor(x0 * 2)), b = c(Math.ceil(x1 * 2)); for (let j = c(Math.floor(z0 * 2)); j < c(Math.ceil(z1 * 2)); j++) for (let i = a; i < b; i++) M[j * n + i] |= uso; },
    ret(uso, x0, z0, x1, z1) { const a = c(Math.floor(x0 * 2 + 1e-6)), b = c(Math.ceil(x1 * 2 - 1e-6)); for (let j = c(Math.floor(z0 * 2 + 1e-6)); j < c(Math.ceil(z1 * 2 - 1e-6)); j++) for (let i = a; i < b; i++) if (M[j * n + i] & uso) return true; return false; },
    tem(uso, x, z, r = 0) { return this.ret(uso, x - r, z - r, x + r + .01, z + r + .01); },
  };
}
