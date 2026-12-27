import { posFora } from './voxel.js';
// O alcance dos poderes grandes: um círculo largo na cidade, não mais o mapa inteiro. Vai do chão ao céu, então pular ou subir num prédio não tira ninguém dele.
// Quem cria um tempo parado, apagado, acelerado, uma volta ou uma lei de azar guarda { x, z, r } junto do estado. A tela, o som e a IA leem daí a borda.
export const RAIO_ESPECIAL = 90, RAIO_DOURADO = 115; // metros; o mapa tem 768 de lado
export const criarArea = (l, r = l.stand?.nivel ? RAIO_DOURADO : RAIO_ESPECIAL) => ({ x: l.x, z: l.z, r });
// Quem está noutra dimensão conta pelo lugar da cidade onde ela aparece por fora.
export const criarAreaEm = (w, l, r) => { const p = posFora(w, l); return criarArea({ x: p.x, z: p.z, stand: l.stand }, r); };
export const dentroDe = (w, a, e) => a.r === undefined || naArea(a, e.camada ? posFora(w, e) : e);
// Quanto `e` está para fora da borda (negativo: dentro). Sem r, é um poder sem limite.
export const alemDaArea = (a, e) => a.r === undefined ? -Infinity : Math.hypot(e.x - a.x, e.z - a.z) - a.r;
export const naArea = (a, e) => alemDaArea(a, e) <= 0;
// O círculo de `mapa` (w.tempo.parado, w.tempo.apagado...) em que a coisa está, ou null.
export function areaCom(w, mapa, e) { if (mapa) for (const k in mapa) if (dentroDe(w, mapa[k], e)) return mapa[k]; return null; }
export const paradoEm = (w, e) => areaCom(w, w.tempo.parado, e); // o tempo parado em que `e` está
export const apagadoEm = (w, e) => areaCom(w, w.tempo.apagado, e); // o tempo apagado em que `e` está
