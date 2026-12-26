// Jeitos de jogar e nomes. Mudam o estilo, nunca a competência.
import { sorteio, limitar } from '../sim/base.js';
/* cora: aceita briga em desvantagem · agro: procura briga · cobica: corre atrás de item · honra: não ataca quem foge ou está de costas sem motivo
   paciente: embosca e espera · leal: respeita trégua · astucia: aproveita briga alheia e engana · ousa: gosta de altura e de caminho arriscado */
const TIPOS = {
  impetuoso: { cora: .9, agro: .9, cobica: .4, honra: .4, paciente: .1, leal: .4, astucia: .3, ousa: .7 },
  calculista: { cora: .5, agro: .5, cobica: .6, honra: .3, paciente: .7, leal: .4, astucia: .9, ousa: .4 },
  honrado: { cora: .8, agro: .55, cobica: .3, honra: .95, paciente: .4, leal: .9, astucia: .2, ousa: .5 },
  ganancioso: { cora: .5, agro: .6, cobica: .95, honra: .2, paciente: .4, leal: .15, astucia: .7, ousa: .5 },
  desconfiado: { cora: .4, agro: .35, cobica: .6, honra: .4, paciente: .85, leal: .5, astucia: .6, ousa: .3 },
  amigavel: { cora: .55, agro: .3, cobica: .5, honra: .8, paciente: .5, leal: .85, astucia: .3, ousa: .5 },
  traicoeiro: { cora: .5, agro: .6, cobica: .7, honra: .05, paciente: .6, leal: .5, astucia: 1, ousa: .5 },
  impiedoso: { cora: .85, agro: .85, cobica: .5, honra: .05, paciente: .3, leal: .1, astucia: .6, ousa: .6 },
  aventureiro: { cora: .7, agro: .5, cobica: .8, honra: .6, paciente: .2, leal: .6, astucia: .4, ousa: 1 },
  rancoroso: { cora: .75, agro: .55, cobica: .4, honra: .5, paciente: .5, leal: .5, astucia: .5, ousa: .5, rancor: 2.5 },
};
const NOMES = 'Amélia Baltazar Celeste Dante Elvira Faustino Gina Heitor Iolanda Jacó Kira Leopoldo Madalena Nero Olívia Pascoal Quitéria Rufino Serena Tobias Ursula Valério Wanda Xisto Yara Zeno Aurora Bento Cora Damião Estela Firmino Greta Horácio Inês Jasmim Kaleb Lola Matias Nina Otto Pérola Quincas Rosa Sancho Tina Ulisses Vera Waldo Yuri Zélia Ambrósio Bianca Caetano Dora Eliseu Flora Gaspar Hilda Ivo'.split(' ');
const APELIDOS = 'da Ponte|Sete Vidas|do Farol|Mãos Frias|Risada|o Quieto|da Lua|Trovão|do Cais|Pavão|Vento Sul|Meia-Noite|Navalha|do Relógio|Sem Chapéu|Coringa|da Serra|Pólvora|Olho Vivo|Raposa'.split('|');
export function batizar(w, n, fora) {
  const l = NOMES.filter(x => x !== fora), r = []; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio(w) * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; }
  for (let i = 0; i < n; i++) { const base = l[i % l.length], feminino = /[aã]$|Inês|Jasmim/.test(base); let ap = ''; if (sorteio(w) < .3) { ap = APELIDOS[Math.floor(sorteio(w) * APELIDOS.length)]; if (feminino && ap === 'o Quieto') ap = 'a Quieta'; } r.push({ nome: ap ? base + ' ' + ap : base, persona: novaPersona(w) }); }
  return r;
}
export function novaPersona(w, tipo) {
  const k = Object.keys(TIPOS); tipo = TIPOS[tipo] ? tipo : k[Math.floor(sorteio(w) * k.length)]; const p = { tipo, rancor: 1 }, T = TIPOS[tipo];
  for (const c in T) p[c] = c === 'rancor' ? T[c] : Math.round(limitar(T[c] + (sorteio(w) - .5) * .24, 0, 1) * 100) / 100; return p;
}
export { TIPOS };
