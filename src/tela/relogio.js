// O relógio do universo é uma coisa do mundo como outra qualquer: anda no ritmo que as leis derem a ele.
// Os poderes de tempo valem só num círculo: parar, acelerar ou voltar um pedaço da cidade não mexe nele. Quem não viveu um trecho vê o número saltar.
// Mora em `w.tempo.relogio` (dado puro).
import { lei, ritmoDe } from '../sim/leis.js';
const SONDA = { id: 'relogio', tipo: 'relogio', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .1, m: 1 };
lei('passo', (w, dt) => { SONDA.x = SONDA.z = w.lado / 2; w.tempo.relogio = (w.tempo.relogio ?? w.t) + dt * ritmoDe(w, SONDA); }, 99);
export const horaDe = w => w.tempo.relogio ?? w.t;
export const formatar = t => { t = Math.max(0, t); const m = Math.floor(t / 60) % 100, s = Math.floor(t) % 60, d = Math.floor(t * 10) % 10; return [m < 10 ? '0' + m : '' + m, s < 10 ? '0' + s : '' + s, '' + d]; };
