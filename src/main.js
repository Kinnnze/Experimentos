// O laço do jogo: simulação em passos de 1/60 s, desenho uma vez por quadro. Aqui só se liga uma parte na outra.
import * as T from 'three';
import { DT } from './sim/base.js';
import { porId, avancarPara, fotografar, restaurar, criarLutador } from './sim/mundo.js';
import { alturaEm, lugarDe } from './sim/voxel.js';
import { ferir } from './sim/fisicaBase.js';
import { enxerga } from './sim/leis.js';
import './sim/fisica.js';
import * as C from './stands/index.js';
import './ia/index.js';
import { criarCidade, passarTransito } from './sim/cidade/index.js';
import { iniciarPartida } from './sim/partida.js';
import { lei } from './sim/leis.js';
import { criarCenaCidade } from './cena/cidade/index.js';
import { criarBonecos, criarBoneco, criarStand } from './cena/bonecos/index.js';
import { criarEfeitos, U } from './cena/efeitos/index.js';
import { criarLuz } from './cena/luz.js';
import { criarItens } from './cena/itens.js';
import { criarTela } from './tela/index.js';

lei('passo', (w, dt) => { if (w.cidade) passarTransito(w, dt); }, -80);

const palco = document.getElementById('palco');
const R = new T.WebGLRenderer({ canvas: palco, antialias: false, powerPreference: 'high-performance', stencil: false });
R.outputColorSpace = T.SRGBColorSpace;
const cam = new T.PerspectiveCamera(62, 1, 0.08, 900), cena = new T.Scene();
const luz = criarLuz(T, cena, R), ef = criarEfeitos(T, cena, R);
ef.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

let w = null, euId = null, cidade = null, bonecos = null, itens = null, carregando = null, semente = (Date.now() % 1e6) + 1;
let L = 0, A = 0, qual = 1, escala = 1; const movel = matchMedia('(pointer:coarse)').matches;

function desmontar() { cidade?.descartar(); bonecos?.descartar(); itens?.descartar(); cidade = bonecos = itens = w = null; euId = null; }
function comecar(op) {
  desmontar(); semente = (semente * 48271 + 11) % 2147483647;
  cobrir(true, 0); carregando = { op, fase: 0 };
}
// A montagem é feita aos pedaços, com a barra andando, para a página não congelar.
function carregar() {
  const c = carregando;
  if (c.fase === 0) { c.fase = 1; return; } // deixa a cobertura aparecer antes do trabalho pesado
  if (c.fase === 1) { w = criarCidade({ semente }); c.fase = 2; cobrir(true, .4); return; }
  if (c.fase === 2) {
    iniciarPartida(w, { bots: 29, dificuldade: c.op.dificuldade, eu: { nome: c.op.nome, visual: c.op.visual } }); euId = w.partida.eu;
    cidade = criarCenaCidade(T, cena, w); bonecos = criarBonecos(T, cena, { tratar: ef.tratar }); itens = criarItens(cena, ef.tratar); c.fase = 3; c.n = 0; c.ini = performance.now(); return;
  }
  const eu = porId(w, euId); cam.position.set(eu.x, eu.y + 3, eu.z - 5); cam.lookAt(eu.x, eu.y, eu.z); cam.updateMatrixWorld();
  const falta = cidade.preparar(w, cam, opCidade(), 40); c.n++; c.max = Math.max(c.max || 1, falta || 0); cobrir(true, .4 + .6 * (1 - (falta || 0) / c.max));
  if (c.n > 3 && !falta || performance.now() - c.ini > 9000) { carregando = null; cobrir(false); sobra = 0; }
}
let capa = null;
function cobrir(v, k = 0) {
  if (!capa) { capa = document.createElement('div'); capa.id = 'carga'; capa.setAttribute('role', 'status'); capa.innerHTML = '<p>Montando a cidade</p><i><b></b></i>'; document.body.append(capa); }
  capa.classList.toggle('visivel', v); if (v) capa.querySelector('b').style.transform = `scaleX(${k})`;
}
const vazio = () => U.uRaio.value > 1 || U.uApaga.value > .5;
const opCidade = () => ({ tratar: ef.tratar, noite: U.uNoite.value, tempo: w.tempo.relogio ?? w.t, hora: luz.hora(), brilho: vazio() ? 0 : 1, qualidade: qual, orcamento: qual ? 4 : 2.5 });

// ---------- qualidade ----------
let tentou = false, mudar = false, lento = 0, folga = 0, media = 16;
function ajustar() {
  const q = tela?.ajustes.v.qualidade ?? 'auto', fixo = { baixa: 0, media: 1, alta: 2, 0: 0, 1: 1, 2: 2 }[q];
  if (fixo !== undefined) { qual = fixo; escala = [.75, 1, 1][qual]; } luz.ajustar(qual); tamanho(true);
}
function tamanho(forca) {
  const l = innerWidth, a = innerHeight; if (!forca && l === L && a === A) return; L = l; A = a;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, [1.25, 1.6, 2][qual]) * escala); R.setSize(l, a, false); cam.aspect = l / a; cam.updateProjectionMatrix(); ef.ajustar(l, a, qual);
}
// No automático, desce rápido quando engasga e sobe devagar quando sobra.
const guardarQual = () => { media = 20; tela.ajustes.guardar({ autoQ: [qual, escala] }); }; // a próxima partida já começa no ponto certo
function medirQuadro(ms) {
  media += (Math.min(ms, 120) - media) * .04; if (tela.ajustes.v.qualidade !== 'auto') return;
  if (media > 24) { // conta em tempo, não em quadros: quanto mais lento o aparelho, mais cedo desce
    folga = 0; lento += ms; if (lento < (media > 45 ? 900 : 1600)) return; lento = 0;
    if (escala > .72 && media < 45) escala -= .15; else if (qual > 0) { qual--; escala = media > 45 ? .85 : 1; } else if (escala > .72) escala -= .15; else return; mudar = true; guardarQual();
  } else { lento = 0; if (media < 17.4 && ++folga > 900 && escala < 1) { folga = 0; escala = Math.min(1, escala + .15); mudar = true; guardarQual(); }
    else if (media < 17.4 && folga > 1800 && escala >= 1 && qual < 1 && !tentou) { tentou = true; folga = 0; qual++; escala = .85; mudar = true; guardarQual(); } } // sobrando muito, tenta subir uma vez por visita
}

const tela = criarTela({ aoComecar: comecar, aoReiniciar: comecar, aoSair: desmontar, aoAjustar: ajustar });
if (tela.ajustes.v.qualidade === 'auto') { const g = tela.ajustes.v.autoQ; if (g?.length === 2 && [0, 1, 2].includes(g[0]) && g[1] >= .5 && g[1] <= 1) [qual, escala] = g; else if (movel) { qual = 1; escala = .85; } } ajustar(); addEventListener('resize', () => tamanho());

// ---------- laço ----------
let antes = performance.now(), sobra = 0, extra = [];
function quadro(agora) {
  requestAnimationFrame(quadro); const dt = Math.min(.1, (agora - antes) / 1000); antes = agora;
  if (carregando) { try { carregar(); } catch (e) { console.error(e); carregando = null; cobrir(false); } return; }
  if (!w || !tela.jogando || tela.pausado) { tela.parada(dt); return; }
  sobra = Math.min(sobra + dt, DT * 3.5); if (sobra < DT * .9) return; // tela de 90 ou 120 Hz: espera o próximo instante
  let eu = porId(w, euId); tela.lerComando(eu, tela.camera, dt);
  const fatos = extra; extra = []; let pulados = 0, falta = false, n = 0;
  while (sobra >= DT * .9 && n < 3) {
    const r = avancarPara(w, eu, 10); for (const f of r.fatos) fatos.push(f); pulados += r.pulados; sobra = Math.max(0, sobra - DT); n++;
    const novo = porId(w, euId); if (novo !== eu) { if (novo && eu) novo.cmd = eu.cmd; eu = novo; } if (r.falta) { falta = true; sobra = 0; break; }
  }
  if (mudar) { mudar = false; luz.ajustar(qual); tamanho(true); } // só antes de desenhar: mudar o tamanho apaga o quadro
  const dn = Math.max(n * DT, dt); w.eventos = fatos;
  tela.atualizar(w, eu, { fatos, pulados, falta }, dn); tela.camera.aplicar(cam);
  const visto = tela.observado() === euId ? eu : porId(w, tela.observado()) || eu;
  luz.atualizar({ foco: visto, tu: (w.tempo.relogio ?? w.t) + (w.tempo.cosmico || 0), dt: dn, apagado: U.uApaga.value });
  cidade.atualizar(w, cam, dn, opCidade());
  itens.atualizar(w, cam, w.tempo.relogio ?? w.t, agora / 1000); itens.mostrar(!lugarDe(w, visto));
  bonecos.atualizar(w, { eu: visto, camera: cam, dt: dn, enxerga, soltos: id => { const l = porId(w, id); return l && l.cmd ? ef.livre(l) : 0; }, oculto: tela.camera.esconderCorpo ? visto : null });
  ef.atualizar(w, { eu: visto, camera: cam, dt: dn, fatos, pulados });
  ef.desenhar(cena, cam); medirQuadro(dt * 1000);
}
requestAnimationFrame(quadro);
Object.defineProperty(window, '__jogo', { value: { get w() { return w; }, get eu() { return porId(w, euId); }, adiantar(n, cada) { const fs = []; for (let i = 0; i < n && w; i++) { const e = porId(w, euId); cada?.(e, i); const r = avancarPara(w, e, 1e9); fs.push(...r.fatos); } extra = fs; }, get media() { return media; }, get qual() { return [qual, escala]; }, tela, R, U, ef, cam, cena, C, F: { fotografar, restaurar, ferir }, alt: alturaEm, lut: criarLutador } });
