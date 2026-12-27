// O laço do jogo: simulação em passos de 1/60 s, desenho uma vez por quadro. Aqui só se liga uma parte na outra.
import * as T from 'three';
import { DT } from './sim/base.js';
import { porId, avancarPara, fotografar, restaurar, criarLutador } from './sim/mundo.js';
import { alturaEm, lugarDe } from './sim/voxel.js';
import { ferir } from './sim/fisicaBase.js';
import { enxerga } from './sim/leis.js';
import './sim/fisica.js';
import * as C from './stands/index.js';
import { ceuDe } from './stands/madeinheaven.js';
import './ia/index.js';
import { criarCidade, passarTransito } from './sim/cidade/index.js';
import { iniciarPartida } from './sim/partida.js';
import { lei } from './sim/leis.js';
import { criarCenaCidade } from './cena/cidade/index.js';
import { criarBonecos, criarBoneco, criarStand, estudioAoVivo } from './cena/bonecos/index.js';
import { criarEfeitos, U } from './cena/efeitos/index.js';
import { criarLuz } from './cena/luz.js';
import { criarItens } from './cena/itens.js';
import { criarTela } from './tela/index.js';

lei('passo', (w, dt) => { if (w.cidade) passarTransito(w, dt); }, -80);

const palco = document.getElementById('palco');
// Alguns aparelhos recusam o pedido de alto desempenho: tenta o comum antes de desistir.
const ligar = () => { let e; for (const op of [{ powerPreference: 'high-performance' }, {}, { precision: 'mediump' }]) try { return new T.WebGLRenderer({ canvas: palco, antialias: false, stencil: false, ...op }); } catch (x) { e = x; } throw e; };
const R = ligar();
R.outputColorSpace = T.SRGBColorSpace; R.debug.checkShaderErrors = false; // perguntar por erro obriga a página a esperar a placa, um desenho por vez
const cam = new T.PerspectiveCamera(62, 1, 0.08, 900), cena = new T.Scene();
const luz = criarLuz(T, cena, R), ef = criarEfeitos(T, cena, R);
ef.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

let w = null, euId = null, cidade = null, bonecos = null, itens = null, carregando = null, semente = (Date.now() % 1e6) + 1;
let L = 0, A = 0, qual = 1, escala = 1; const movel = matchMedia('(pointer:coarse)').matches;

// Os desenhos já preparados na placa ficam guardados: a segunda partida entra bem mais rápido.
function desmontar() { const d = T.Material.prototype.dispose; T.Material.prototype.dispose = function () {}; try { cidade?.descartar(); bonecos?.descartar(); itens?.descartar(); } finally { T.Material.prototype.dispose = d; } cidade = bonecos = itens = w = null; euId = null; }
function comecar(op) {
  desmontar(); { const g = tela.ajustes.v.autoQ; if (tela.ajustes.v.qualidade === 'auto' && g?.length === 2 && (g[0] !== qual || g[1] !== escala)) { [qual, escala] = g; ajustar(); } } semente = (semente * 48271 + 11) % 2147483647;
  cobrir(true, 0); medido.piorQuadro = 0; carregando = { op, fase: 0, t0: performance.now() };
}
// A montagem é feita aos pedaços, com a barra andando, para a página não congelar.
function carregar() {
  const c = carregando;
  if (c.fase === 0) { c.fase = 1; return; } // deixa a cobertura aparecer antes do trabalho pesado
  if (c.fase === 1) { w = criarCidade({ semente }); c.fase = 2; cobrir(true, .3); return; }
  if (c.fase === 2) {
    iniciarPartida(w, { bots: 29, dificuldade: c.op.dificuldade, eu: { nome: c.op.nome, visual: c.op.visual } }); euId = w.partida.eu;
    cidade = criarCenaCidade(T, cena, w); bonecos = criarBonecos(T, cena, { tratar: ef.tratar }); itens = criarItens(cena, ef.tratar); c.fase = 3; c.n = 0; c.ini = performance.now(); return;
  }
  const eu = porId(w, euId); cam.position.set(eu.x, eu.y + 3, eu.z - 5); cam.lookAt(eu.x, eu.y, eu.z); cam.updateMatrixWorld();
  if (c.fase >= 4) { if (c.pronto || performance.now() - c.ini > 15000 && !c.abrindo) { c.pronto = false; c.abrindo = true; abrir(c).catch(e => console.error(e)).then(() => { if (carregando !== c) return; carregando = null; cobrir(false); (medido.cargas ||= []).push(Math.round(performance.now() - c.t0) / 1000); medido.abriu = performance.now(); sobra = 0; antes = performance.now(); media = 16; }); } return; }
  const falta = cidade.preparar(w, cam, opCidade(), 80); c.n++; c.max = Math.max(c.max || 1, falta || 0); cobrir(true, .3 + .45 * (1 - (falta || 0) / c.max));
  if (c.fase === 3 && (c.n > 3 && !falta || performance.now() - c.ini > 6000)) { c.fase = 4; c.ini = performance.now(); 
    bonecos.atualizar(w, { eu, camera: cam, dt: DT, enxerga, soltos: () => 0, oculto: null }); itens.atualizar(w, cam, 0, 0); const mod = criarStand('theworld', 0, { tratar: ef.tratar }); mod.malha.frustumCulled = false; cena.add(mod.malha); // ninguém tem Stand ainda: um de modelo adianta o desenho deles
    ef.aquecer(cena, cam, k => { if (carregando !== c || c.abrindo) return false; cobrir(true, .75 + .25 * k); }).catch(() => {}).then(() => { cena.remove(mod.malha); c.pronto = true; }); }
}
// Os primeiros quadros saem atrás da cobertura. Se já ali o aparelho sofre, a partida começa na qualidade baixa, em vez de trocar no meio da luta.
async function abrir(c) {
  const um = async () => { const t = performance.now(); luz.atualizar({ foco: porId(w, euId), tu: 0, dt: DT, apagado: 0 }); ef.desenhar(cena, cam); await ef.acabou(); return performance.now() - t; };
  const t0 = performance.now(); let m = 1e9; for (let i = 0; i < 5; i++) { const d = await um(); if (i > 1 || d > 1500) m = Math.min(m, d); if (performance.now() - t0 > 3500) break; } // no máximo uns 4 s de espera a mais
  if (m > 34 && qual > 0 && tela.ajustes.v.qualidade === 'auto' && carregando === c) { qual = 0; escala = m > 60 ? .7 : .85; luz.ajustar(0); tamanho(true); guardarQual(); await um(); if (performance.now() - t0 < 4500) await um(); }
}
let capa = null;
function cobrir(v, k = 0) {
  if (!capa) { capa = document.createElement('div'); capa.id = 'carga'; capa.setAttribute('role', 'status'); capa.innerHTML = '<p>Montando a cidade</p><i><b></b></i>'; document.body.append(capa); }
  capa.classList.toggle('visivel', v); if (v) capa.querySelector('b').style.transform = `scaleX(${k})`;
}
const vazio = () => ef.preso > .5; // quem olha está num tempo parado ou apagado: os halos dos postes se calam
const opCidade = () => ({ tratar: ef.tratar, noite: U.uNoite.value, tempo: w.tempo.relogio ?? w.t, hora: luz.hora(), brilho: vazio() ? 0 : 1, qualidade: qual, orcamento: qual ? 4 : 2.5 });

// ---------- qualidade ----------
let refaz = false, tentou = false, mudar = false, lento = 0, folga = 0, media = 16;
function ajustar() {
  const q = tela?.ajustes.v.qualidade ?? 'auto', fixo = { baixa: 0, media: 1, alta: 2, 0: 0, 1: 1, 2: 2 }[q];
  if (fixo !== undefined) { qual = fixo; escala = [.75, 1, 1][qual]; } luz.ajustar(qual); tamanho(true);
}
function tamanho(forca) {
  const l = innerWidth, a = innerHeight; if (!forca && l === L && a === A) return; L = l; A = a; refaz = true;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, [1.25, 1.6, 2][qual]) * escala); R.setSize(l, a, false); cam.aspect = l / a; cam.updateProjectionMatrix(); ef.ajustar(l, a, qual);
}
// No automático, desce rápido quando engasga e sobe devagar quando sobra.
const guardarQual = () => { media = 20; tela.ajustes.guardar({ autoQ: [qual, escala] }); }; // a próxima partida já começa no ponto certo
function medirQuadro(ms) {
  { const t = performance.now(), d = t - medido.ult; medido.ult = t; if (t - medido.abriu > 1000 && d > 0 && d < 4000) { medido.soma += d; medido.n++; medido.piorQuadro = Math.max(medido.piorQuadro, d); } }
  media += (Math.min(ms, 120) - media) * .04; if (tela.ajustes.v.qualidade !== 'auto') return;
  if (media > 24) { // conta em tempo, não em quadros: quanto mais lento o aparelho, mais cedo desce
    folga = 0; lento += ms; if (lento < (media > 45 ? 900 : 1600)) return; lento = 0;
    if (escala > .72 && media < 45) escala -= .15; else if (qual > 0) { qual--; escala = media > 45 ? .85 : 1; } else if (escala > .72) escala -= .15; else return; mudar = true; guardarQual();
  } else { lento = 0; if (media < 17.4 && ++folga > 900 && escala < 1) { folga = 0; escala = Math.min(1, escala + .15); mudar = true; guardarQual(); }
    else if (media < 17.4 && folga > 1800 && escala >= 1 && qual < 1 && !tentou) { tentou = true; folga = 0; tela.ajustes.guardar({ autoQ: [1, .85] }); } } // sobrando muito, a próxima partida começa um degrau acima
}

// Uma linha para quem joga poder mandar por foto: sem isto, só dá para adivinhar como está em cada aparelho.
const medido = { cargas: null, abriu: 1e12, soma: 0, n: 0, ult: 0, piorQuadro: 0 };
const relato = () => { const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), placa = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).replace(/^ANGLE \(|\)$/g, '').replace(/[<>&]/g, '').slice(0, 60); return `Desempenho: ${medido.cargas ? 'carga ' + medido.cargas.slice(-3).map(v => v.toFixed(1).replace('.', ',') + ' s').join(', ') : 'nenhuma partida ainda'}${medido.n > 20 ? ` · ${Math.round(1000 * medido.n / medido.soma)} quadros/s · pior parada ${Math.round(medido.piorQuadro)} ms` : ''} · qualidade ${['baixa', 'média', 'alta'][qual]} ${Math.round(escala * 100)}% · ${placa}`; };
let est = null, menuEm = Infinity; // o boneco de verdade na capa e na tela de criação
const retrato = (cv, visual, t, dt, op) => { if (est === false || performance.now() < menuEm) return false; try { return (est ||= estudioAoVivo())(cv, visual, t, dt, op); } catch (e) { console.warn(e); est = false; return false; } }; // falhou uma vez, fica o desenho em 2D
const tela = criarTela({ retrato, relato, aoComecar: comecar, aoReiniciar: comecar, aoSair: desmontar, aoAjustar: ajustar });
if (tela.ajustes.v.qualidade === 'auto') { const g = tela.ajustes.v.autoQ; if (g?.length === 2 && [0, 1, 2].includes(g[0]) && g[1] >= .5 && g[1] <= 1) [qual, escala] = g; else if (movel) { qual = 1; escala = .85; } } ajustar(); addEventListener('resize', () => tamanho());

// ---------- laço ----------
let antes = performance.now(), sobra = 0, extra = [];
function quadro(agora) {
  requestAnimationFrame(quadro); const dt = Math.min(.1, (agora - antes) / 1000); antes = agora;
  if (carregando) { try { carregar(); } catch (e) { console.error(e); carregando = null; cobrir(false); } return; }
  if (!w || !tela.jogando || tela.pausado) { if (w && tela.pausado && refaz) { refaz = false; ef.desenhar(cena, cam); } tela.parada(dt); medido.ult = 1e12; return; }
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
  luz.atualizar({ foco: visto, tu: w.tempo.relogio ?? w.t, ceu: ceuDe(w, visto), dt: dn });
  cidade.atualizar(w, cam, dn, opCidade());
  itens.atualizar(w, cam, w.tempo.relogio ?? w.t, agora / 1000); itens.mostrar(!lugarDe(w, visto));
  bonecos.atualizar(w, { eu: visto, camera: cam, dt: dn, enxerga, soltos: id => { const l = porId(w, id); return l && l.cmd ? ef.livre(l) : 0; }, oculto: tela.camera.esconderCorpo ? visto : null, mira: tela.camera.ap });
  ef.atualizar(w, { eu: visto, camera: cam, dt: dn, fatos, pulados });
  ef.desenhar(cena, cam); medirQuadro(dt * 1000);
}
requestAnimationFrame(quadro);
// As letras vêm depois do menu: enquanto não chegam, vale a do aparelho.
let aberta = false; const abertura = () => { if (aberta) return; aberta = true; window.__abriu?.(); menuEm = performance.now() + 500; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=M+PLUS+Rounded+1c:wght@700;800&display=swap'; document.head.append(l); };
requestAnimationFrame(() => setTimeout(abertura, 0)); setTimeout(abertura, 1200);
Object.defineProperty(window, '__jogo', { value: { get w() { return w; }, get eu() { return porId(w, euId); }, adiantar(n, cada) { const fs = []; for (let i = 0; i < n && w; i++) { const e = porId(w, euId); cada?.(e, i); const r = avancarPara(w, e, 1e9); fs.push(...r.fatos); } extra = fs; }, get media() { return media; }, get qual() { return [qual, escala]; }, tela, R, U, ef, cam, cena, C, F: { fotografar, restaurar, ferir }, alt: alturaEm, lut: criarLutador, retrato } });
