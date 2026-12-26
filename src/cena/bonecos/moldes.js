// Qual molde cada Stand usa, conforme o nível e o estado. Nunca devolve um nome sem molde.
import { A } from './stands-a.js';
import { Bs } from './stands-b.js';
export const STANDS_MOLDE = { ...A, ...Bs };
const NIVEIS = { madeinheaven: ['whitesnake', 'cmoon', 'madeinheaven'], goldexperience: ['goldexperience', 'requiem'], d4c: ['d4c', 'lovetrain'] };
const LUTA = new Set(['bengala', 'golpe', 'rajada', 'proteger', 'vencer']); // aqui o doutor deixa de fingir
// Aceita { id, nivel, d } e o corpo do Stand (para o disfarce). Devolve o nome do molde, ou null (Gojo não tem Stand).
export function formaDe({ id, nivel = 0, d }, s = null) {
  if (!id || id === 'gojo') return null; d ||= {};
  if (id === 'tusk') return 'tusk' + (d.ato4 > 0 ? 4 : Math.min(4, Math.max(1, Math.round(d.ato || d.act || nivel + 1))));
  if (id === 'wonderofu') return s?.disfarce && !(LUTA.has(s.pose) && s.chamado > 0) ? 'medico' : 'wonderofu';
  const f = NIVEIS[id] ? NIVEIS[id][Math.min(NIVEIS[id].length - 1, Math.max(0, nivel))] : id; return STANDS_MOLDE[f] ? f : 'reserva';
}
