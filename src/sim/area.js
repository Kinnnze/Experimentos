// O alcance dos poderes grandes: um círculo largo na cidade, não mais o mapa inteiro. Vai do chão ao céu, então pular ou subir num prédio não tira ninguém dele.
// Quem cria um tempo parado, apagado, acelerado, uma volta ou uma lei de azar guarda { x, z, r } junto do estado. A tela, o som e a IA leem daí a borda.
export const RAIO_ESPECIAL = 90, RAIO_DOURADO = 115; // metros; o mapa tem 768 de lado
export const criarArea = (l, r = l.stand?.nivel ? RAIO_DOURADO : RAIO_ESPECIAL) => ({ x: l.x, z: l.z, r });
// Quanto `e` está para fora da borda (negativo: dentro). Sem r, é um poder sem limite.
export const alemDaArea = (a, e) => a.r === undefined ? -Infinity : Math.hypot(e.x - a.x, e.z - a.z) - a.r;
export const naArea = (a, e) => alemDaArea(a, e) <= 0;
