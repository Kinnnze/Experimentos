// Qual molde cada Stand usa, conforme o nível e o estado.
import { A } from './stands-a.js';
export const STANDS_MOLDE = { ...A };
// Aceita { id, nivel, d }. Devolve o nome do molde, ou null (Gojo não tem Stand).
export function formaDe({ id, nivel = 0, d = {} }) {
  if (!id || id === 'gojo') return null;
  if (id === 'tusk') return 'tusk' + Math.min(4, Math.max(1, d?.act || nivel + 1));
  if (id === 'madeinheaven') return ['whitesnake', 'cmoon', 'madeinheaven'][Math.min(2, nivel)]; if (id === 'goldexperience') return nivel ? 'requiem' : 'goldexperience'; if (id === 'd4c') return nivel ? 'lovetrain' : 'd4c';
  return STANDS_MOLDE[id] ? id : null;
}
