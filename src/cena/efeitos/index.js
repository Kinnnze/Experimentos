// Tudo que se vê dos poderes e da física. Só lê o mundo.
import * as T from 'three';
import { enxerga as enxergaLei } from '../../sim/leis.js';
import { STANDS } from '../../stands/comum.js';
import { U } from './glsl.js';
import { tratar } from './leis.js';
import { criarParticulas, criarFragmentos, criarMarcas, FARTURA } from './particulas.js';
import { criarLetras } from './letras.js';
import { criarFitas, criarEsferas, criarPlacas } from './energia.js';
import { criarPos } from './pos.js';
import { criarCotidiano } from './cotidiano.js';
import { criarPoderes } from './poderes.js';
import { criarEspaco } from './espaco.js';
import { criarCoisas } from './coisas.js';
import { criarMundos } from './mundos.js';
import { criarTempo } from './tempo.js';
import { solidoEm, noLugar } from '../../sim/voxel.js';
export { U, tratar };
const COR = { kingcrimson: '#e0264f', theworld: '#ffc21f', mandom: '#ff8ac4', madeinheaven: '#b77bff', goldexperience: '#ffd75a', killerqueen: '#ff8fd0', d4c: '#8fe0ff', tusk: '#ff8aea', wonderofu: '#c23a4a', gojo: '#4aa8ff' };
/* tratar(material, { livre, fura, vulto }): faz o material obedecer às leis visuais.
   atualizar(w, { eu, camera, dt, t, fatos, pulados, enxerga }): `fatos` e `pulados` são os que `avancarPara` devolve.
   desenhar(cena, camera): desenha com o pós-efeito. ajustar(l, a, qualidade 0..2). calmo = true: menos movimento e sem clarões. */
export function criarEfeitos(THREE, cena, renderer) {
  renderer.info.autoReset = false; const cor = id => COR[id] || STANDS[id]?.cor || '#ffffff', part = criarParticulas(cena), frag = criarFragmentos(cena, tratar), marcas = criarMarcas(cena), letras = criarLetras(cena), fitas = criarFitas(cena), esferas = criarEsferas(cena), placas = criarPlacas(cena), pos = criarPos(renderer);
  const kit = { part, frag, marcas, letras, fitas, esferas, placas, cor }, dia = criarCotidiano(kit), pod = criarPoderes({ ...kit, dia }), esp = criarEspaco({ ...kit, dia, pod }), coisas = criarCoisas(cena, tratar), tmp = criarTempo({ ...kit, dia, pod, esp, coisas }), mun = criarMundos({ ...kit, dia, pod, esp, coisas }); let camAnt = 0, tEntrou = null, tAnt = null, linha = null, volta = 0, resta = 0; // volta: s de poeira que ainda faltam desfazer
  // Só uma onomatopeia por vez: a maior ganha, senão o ar vira uma sopa de letras.
  const escreve = letras.escrever, fila = []; let ult = -9, tamU = 0; letras.escrever = (txt, x, y, z, o = {}) => { fila.push([txt, x, y, z, o]); };
  // Letra nunca em cima da mira: se cairia no meio da tela, sobe até passar dela
  const PV = new T.Vector3(); function subir(f, cam) { const g = (f[4].tam || .3) * letras.escala, n = [...f[0]].length, larg = f[4].vertical ? g : n * g * .86, alt = f[4].vertical ? n * g * .86 : g; PV.set(f[1], f[2], f[3]).applyMatrix4(cam.matrixWorldInverse); const z = -PV.z, P = cam.projectionMatrix.elements; if (z < .5) return; const kx = P[0] / z, ky = P[5] / z, x = Math.abs(PV.x * kx) - larg * kx, y = PV.y * ky; if (x < .10 && y - alt * ky < .20 && y + alt * ky > -.30) f[2] += Math.min(3.5, (.24 + alt * ky - y) / ky); }
  const falar = cam => { let m = null; for (const f of fila) if (!m || (f[4].tam || .3) > (m[4].tam || .3)) m = f; const t = U.uT.value, g = m?.[4].tam || .3; if (m) for (const f of fila) if (f[0] === m[0]) subir(f, cam); if (m && !(t >= ult && t - ult < 1 && g <= tamU)) { ult = t; tamU = g; for (const f of fila) if (f[0] === m[0] && (f === m || f[4].vertical)) escreve(...f); } fila.length = 0; };
  // Partida nova: nada da anterior (tempo parado, Vazio aberto, marcas em paredes que não existem mais, caminho de quem voltou) vem junto.
  let mundo = null; const zerar = w => { mundo = w; U.uT.value = U.uTp.value = 0; part.limpar(); for (const k of [frag, marcas, letras]) k.esquecer(-1e9); pod.limpar(); esp.limpar(); tmp.limpar(true); mun.limpar(true); fila.length = 0; ult = -9; camAnt = resta = 0; tEntrou = tAnt = linha = null; };
  const ef = {
    U, tratar, ritmo: 1, lente: pod.lente,
    // Quem está fora das leis do tempo agora (para o `livre` dos bonecos).
    livre: l => pod.fora(l) ? 1 : 0,
    // gosto: { letras: 0..1.5 (tamanho das onomatopeias, 0 = sem), vivo: [dourado, vermelho, azul] no tempo parado, vulto: 0..0.6 }
    gostar(o) { if (o.letras !== undefined) letras.escala = o.letras; if (o.vivo) U.uVivo.value.fromArray(o.vivo); if (o.vulto !== undefined) U.uVultoC.value = o.vulto; },
    get calmo() { return !!U.uCalmo.value; }, set calmo(v) { U.uCalmo.value = v ? 1 : 0; U.calmo = !!v; },
    atualizar(w, { eu = null, camera, dt = 1 / 60, fatos = w.eventos, pulados = 0, enxerga = null }) {
      if (w !== mundo) zerar(w); camera.updateMatrixWorld(); dt = Math.min(dt, .1); U.uT.value = (U.uT.value + dt) % 3600; const ve = (c, dono) => enxerga ? enxerga(c, dono) : enxergaLei(w, eu, dono ? { ...c, deStand: true, quem: dono.id } : c), olho = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
      if (eu) U.uAlvo.value.set(eu.x, eu.y + .15, eu.z); U.uFura.value = eu && !eu.esconder ? 1 : 0;
      // Mudou de lugar (entrou ou saiu do Vazio): o que flutuava no outro fica lá. As marcas da cidade esperam a volta; as de dentro somem com ele.
      const cam = eu?.camada || 0, fechado = !!w.camadas?.[cam]?.semCenario; if (cam !== camAnt) { for (const k of [part, frag, letras]) k.esquecer(-1e9); tmp.limpar(); mun.limpar(); if (fechado) tEntrou = U.uTp.value; else if (tEntrou !== null) { marcas.esquecer(tEntrou); tEntrou = null; } camAnt = cam; } marcas.ver(!fechado);
      fitas.comecar(camera); esferas.comecar(); placas.comecar(); pod.ler(w, { eu, camera, pulados }, dt, fatos, ve); ef.ritmo = pod.ritmo;
      // O relógio da poeira anda com o mundo; quando o mundo volta no tempo, ele volta junto.
      // Ela refaz o caminho depressa e, no fim, o que nasceu no futuro desfeito deixa de existir.
      const linhaNova = linha !== null && w.linha !== linha && tAnt !== null && w.t < tAnt ? tAnt - w.t : 0; if (tAnt !== null && w.linha !== linha && w.t < tAnt) { volta = Math.min(tAnt - w.t, 6); resta = 1; U.uTp.value -= tAnt - w.t - volta; }
      if (resta > 0) { const a = resta; resta = Math.max(0, resta - dt / .4); U.uTp.value -= volta * (a * a - resta * resta); if (!resta) for (const k of [part, frag, marcas, letras]) k.esquecer(U.uTp.value); } else U.uTp.value += dt * Math.min(pod.ritmo, 8); tAnt = w.t; linha = w.linha;
      // um soco só tem clarão de impacto se algo de fato sofreu com ele neste instante
      const lista = []; for (let e of fatos) { const v = ve(e); if (v === false || v === 'vulto' && e.t === 'soco') continue; if (e.t === 'soco') { e = { ...e, livre: ef.ritmo === 0 }; e.pegou = fatos.some(q => q.tick === e.tick && (q.t === 'dano' && q.autor === e.quem || q.t === 'quebrou') && Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) < 2.4) || w.lutadores.some(l => l.id !== e.quem && !l.morto && Math.hypot(l.x - e.x, l.y - e.y, l.z - e.z) < l.r + .7); } lista.push(e); }
      noLugar(w, eu, () => { dia.fatos(w, lista, olho); dia.pisadas(w, dt, olho); dia.desabando(w, dt, olho, pod.ritmo); }); marcas.conferir((x, y, z) => solidoEm(w, x, y, z));
      pod.desenhar(w, { eu, camera }, dt, ve); esp.passo(w, { eu, camera }, dt, lista, ve, () => { coisas.atualizar(w, { eu, camera }, ve); tmp.passo(w, { eu, camera, linhaNova }, dt, lista, ve); mun.passo(w, { eu, camera }, dt, lista, ve); }); falar(camera); coisas.enviar(); part.enviar(); frag.enviar(); marcas.enviar(); letras.enviar(); fitas.enviar(); esferas.enviar(camera); placas.enviar(camera);
    },
    acabou: () => pos.acabou(),
    aquecer(c, camera, anda) { zerar(null); return pos.aquecer(c || cena, camera, anda); },
    desenhar(c, camera) { renderer.info.reset(); pos.desenhar(c || cena, camera); },
    ajustar(l, a, qualidade = 1) { FARTURA.n = [.45, .75, 1][qualidade] ?? 1; pos.ajustar(qualidade); },
    kit, dia, descartar() { for (const k of [part, frag, marcas, letras, fitas, esferas, placas, pos, coisas]) k.descartar(); },
  };
  return ef;
}
