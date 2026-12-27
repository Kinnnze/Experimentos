// Toque, teclado, mouse e controle. Cada dedo tem dono próprio, achado pelo pointerId: nenhum interfere no outro.
//   mover  — nasce onde o polegar toca, no lado do direcional
//   botao  — aperta o botão E gira a câmera quando arrasta (nos de mira, a simulação age ao soltar)
//   olhar  — qualquer outro lugar gira a câmera; dois desses juntos fazem pinça
// O miolo não usa DOM (`desce`, `move`, `sobe`, `ler`), para poder ser testado sem navegador.
import { limitar } from '../sim/base.js';

const MIN_MS = 45;         // um toque rápido dura pelo menos isso, para a simulação sempre enxergar
export const R_DIRECIONAL = 52, ANDA = .5, CORRE = .7, SEGUE = .48, TRAVA = 2.1; // em raios do direcional: passo inteiro, começa a correr, continua correndo até aqui, trava a corrida
const TECLAS = { KeyQ: 1, KeyE: 2, KeyR: 3, KeyC: 4, KeyV: 5, KeyJ: 0, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
export const NOME_TECLA = ['Clique', 'Q', 'E', 'R', 'C', 'V'];

export function criarControles({ ajustes, agora = () => performance.now() }) {
  const dedos = new Map(), teclas = new Set();
  let L = 640, A = 360, zonas = [], botoes = [], dir = null; // zonas: { id, x, y, r, modo }; botoes: ids do Stand, na ordem
  let giroX = 0, giroY = 0, zoom = 1, pincaBase = 0, pincou = false, trava = false, inerciaX = 0, inerciaY = 0, girando = 0;
  let ativo = false, semTrava = false, ultimoMeio = 'toque', pinoAnt = {}, tAnt = 0;
  const est = {};   // por botão: { fontes:Set, desde, leu, fila }
  const avisos = []; // pedidos de interface: 'pausa', 'mapa', 'trocar'...
  const modoDe = id => zonas.find(z => z.id === id)?.modo || 'toque';
  const E = id => est[id] ||= { fontes: new Set(), desde: -1e9, leu: true, fila: 0, ligado: false, nega: false };

  // ---- estado de cada botão. Várias fontes (dedos, tecla, mouse) podem segurar o mesmo ao mesmo tempo.
  function apertar(id, fonte) {
    const b = E(id); if (b.fontes.has(fonte)) return; const novo = !b.fontes.size; b.fontes.add(fonte); if (!novo) return;
    b.nega = false;
    if (b.ligado) b.fila = 1;                   // toque duplo mais rápido que a leitura: solta e aperta de novo
    else { b.ligado = true; b.desde = agora(); b.leu = false; }
  }
  function largar(id, fonte, cancela) { const b = E(id); if (b.fontes.delete(fonte) && !b.fontes.size && cancela && modoDe(id) === 'mira') b.nega = true; }
  function valor(id) {
    const b = est[id]; if (!b) return false; const t = agora();
    if (b.ligado) { if ((!b.fontes.size || b.fila) && b.leu && t - b.desde >= MIN_MS) { b.ligado = false; b.desde = t; return false; } b.leu = true; return true; }
    if (b.fila && t - b.desde >= MIN_MS * .7) { b.fila = 0; b.ligado = true; b.desde = t; b.leu = true; return true; }
    return false;
  }

  // ---- dedos
  const noLadoDoDirecional = (x, y) => dir?.fixo ? Math.hypot(x - dir.x, y - dir.y) < dir.r * 1.9 : (dir ? dir.x > L / 2 : ajustes.v.canhoto) ? x > L / 2 : x < L / 2;
  const tem = papel => { for (const d of dedos.values()) if (d.papel === papel) return d; return null; };
  function zonaEm(x, y) { let m = null, md = 1; for (const z of zonas) { if (z.id === 'cancelar') continue; const d = Math.hypot(x - z.x, y - z.y) / (z.r + 7); if (d < md) { md = d; m = z; } } return m; }
  function desce(id, x, y) {
    if (dedos.has(id)) sobe(id, true);
    const z = zonaEm(x, y), d = { id, x, y, x0: x, y0: y, t0: agora(), papel: 'olhar', botao: null, andou: 0 };
    if (z) { d.papel = 'botao'; d.botao = z.id; apertar(z.id, 'd' + id); }
    else if (noLadoDoDirecional(x, y) && !tem('mover')) { d.papel = 'mover'; trava = false; const r = raioDir(); if (dir?.fixo) { d.x0 = dir.x; d.y0 = dir.y; } else { d.x0 = limitar(x, r + 4, L - r - 4); d.y0 = limitar(y, r + 4, A - r - 4); } passada(d); }
    else { inerciaX = inerciaY = 0; }
    dedos.set(id, d); pincaBase = 0; pincou = false; return d;
  }
  const raioDir = () => dir ? dir.r : R_DIRECIONAL * ajustes.v.tamanho / 100;
  function move(id, x, y) {
    const d = dedos.get(id); if (!d) return; const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y; d.andou += Math.hypot(dx, dy);
    if (d.papel === 'mover') { // a base vem atrás do polegar quando ele escapa muito para os lados
      const r = raioDir(), ex = x - d.x0, ey = y - d.y0, m = Math.hypot(ex, ey), lim = r * (ey < 0 && Math.abs(ex) < r * 1.2 ? TRAVA + .8 : 1.35);
      if (m > lim && !dir?.fixo) { d.x0 += ex / m * (m - lim); d.y0 += ey / m * (m - lim); }
      passada(d); return;
    }
    const olhos = []; for (const q of dedos.values()) if (q.papel === 'olhar') olhos.push(q);
    let k = d.papel === 'botao' ? .85 : 1;
    if (d.papel === 'botao' && d.andou < 5) return; // o tremor natural do dedo ao apertar não mexe a mira
    if (d.papel === 'botao' && modoDe(d.botao) === 'mira') { // ir até o X não pode levar a câmera junto: o caminho até ele é desfeito
      const c = zonas.find(z => z.id === 'cancelar'), t = agora(), v = d.volta ||= []; if (c && Math.hypot(x - c.x, y - c.y) < c.r + 10) { let sx = 0, sy = 0; for (const q of v) if (t - q.t < 450) { sx += q.x; sy += q.y; } if (sx || sy) girar(-sx, -sy); v.length = 0; return; }
      while (v.length && t - v[0].t > 450) v.shift(); v.push({ t, x: dx * k, y: dy * k });
    }
    if (d.papel === 'olhar' && olhos.length >= 2) {
      const [a, b] = olhos, q = Math.hypot(a.x - b.x, a.y - b.y); if (!pincaBase) pincaBase = q;
      if (!pincou && Math.abs(q - pincaBase) > 26) { pincou = true; pincaBase = q; }
      if (pincou) { zoom *= limitar(pincaBase / Math.max(20, q), .8, 1.25); pincaBase = q; return; }
      k = .5;
    }
    girar(dx * k, dy * k);
  }
  function girar(dx, dy) { giroX += dx; giroY += dy; }
  function sobe(id, cancela = false) {
    const d = dedos.get(id); if (!d) return; dedos.delete(id); pincaBase = 0; pincou = false;
    if (d.papel === 'mover') { const p = polegar(d); trava = !cancela && p.travaPronta; }
    if (d.papel === 'botao') { const c = zonas.find(z => z.id === 'cancelar'); largar(d.botao, 'd' + id, cancela || (modoDe(d.botao) === 'mira' && c && Math.hypot(d.x - c.x, d.y - c.y) < c.r + 10)); }
  }
  // Corre a partir de 70 % do direcional e segue correndo até o polegar voltar para a metade: dá para relaxar o dedo e tremer sem perder a corrida.
  function passada(d) { const m = Math.hypot(d.x - d.x0, d.y - d.y0) / raioDir(); d.corre = m >= (d.corre ? SEGUE : CORRE); }
  function polegar(d) {
    const r = raioDir(), ex = d.x - d.x0, ey = d.y - d.y0, m = Math.hypot(ex, ey) / r, morto = .12, v = limitar((m - morto) / (ANDA - morto), 0, 1), c = m > .001 ? 1 / (m * r) : 0;
    return { x: ex * c * v, y: -ey * c * v, corre: !!d.corre, travaPronta: -ey / r > TRAVA && Math.abs(ex) / r < 1.2, m };
  }
  function soltaTudo() {
    for (const id of [...dedos.keys()]) sobe(id, true); teclas.clear(); trava = false; giroX = giroY = inerciaX = inerciaY = 0; zoom = 1;
    for (const [k, b] of Object.entries(est)) { if (b.fontes.size && modoDe(k) === 'mira') b.nega = true; b.fontes.clear(); b.ligado = false; b.fila = 0; b.leu = true; }
    pinoAnt = {};
  }

  // ---- controle (gamepad)
  function lerPino(dt) {
    let g = null; try { g = [...(globalThis.navigator?.getGamepads?.() || [])].find(q => q && q.connected); } catch { /* sem permissão */ }
    if (!g) { if (pinoAnt.vivo) { for (const id in est) largar(id, 'pino', true); pinoAnt = {}; } return null; }
    const z = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, ap = i => (g.buttons[i]?.value || 0) > .4;
    const mapa = { pular: 0, pegar: 1, arma: 12, [botoes[0]]: 7, [botoes[1]]: 6, [botoes[2]]: 2, [botoes[3]]: 3, [botoes[4]]: 5, [botoes[5]]: 4 };
    for (const id in mapa) if (id !== 'undefined') ap(mapa[id]) ? apertar(id, 'pino') : largar(id, 'pino');
    for (const [i, n] of [[9, 'pausa'], [8, 'mapa']]) { if (ap(i) && !pinoAnt[i]) avisos.push(n); pinoAnt[i] = ap(i); }
    if (ap(10) && !pinoAnt[10]) trava = !trava; pinoAnt[10] = ap(10); pinoAnt.vivo = true;
    const rx = z(g.axes[2] || 0), ry = z(g.axes[3] || 0), e = v => v * Math.abs(v);
    girar(e(rx) * 620 * dt, e(ry) * 420 * dt);
    const x = z(g.axes[0] || 0), y = -z(g.axes[1] || 0); if (x || y || rx || ry) ultimoMeio = 'pino';
    if (!x && !y) pinoAnt.andava && (trava = false); pinoAnt.andava = !!(x || y);
    return { x, y };
  }

  // Lido uma vez por quadro. Direção na tela (x: direita, y: frente), giro da câmera em radianos.
  function ler(dt = 1 / 60) {
    const pino = lerPino(dt), d = tem('mover'); let x = 0, y = 0, corre = false;
    if (d) { const p = polegar(d); x = p.x; y = p.y; corre = p.corre; }
    else if (trava && !pino?.x && !pino?.y) { y = 1; corre = true; }
    const T = c => teclas.has(c) ? 1 : 0; let kx = T('KeyD') - T('KeyA'), ky = T('KeyW') - T('KeyS');
    if (kx || ky) { const m = Math.hypot(kx, ky); x = kx / m; y = ky / m; corre = !!(T('ShiftLeft') || T('ShiftRight')); if (!d) trava = false; }
    else if (pino && (pino.x || pino.y)) { x = pino.x; y = pino.y; corre = trava || Math.hypot(x, y) > .97; }
    girar((T('ArrowRight') - T('ArrowLeft')) * 420 * dt, (T('ArrowDown') - T('ArrowUp')) * 300 * dt);
    // inércia leve: só depois que o último dedo de olhar levanta
    const olhando = !!tem('olhar') || [...dedos.values()].some(q => q.papel === 'botao' && q.andou > 5);
    const vx = giroX, vy = giroY;
    if (olhando) { const k = Math.min(1, dt * 18); inerciaX += (giroX - inerciaX) * k; inerciaY += (giroY - inerciaY) * k; }
    else if (ultimoMeio === 'toque') { const k = Math.exp(-dt * 13); inerciaX *= k; inerciaY *= k; if (Math.abs(inerciaX) + Math.abs(inerciaY) > .15) { giroX += inerciaX; giroY += inerciaY; } }
    const mira = botoes.some(id => modoDe(id) === 'mira' && est[id]?.fontes.size), s = .0056 * ajustes.v.sens / 100 * (mira ? ajustes.v.sensMira / 100 : 1), r = { // a sensibilidade na mira vale para dedo, mouse, setas e controle
      x, y, corre, pulo: valor('pular'), pegar: valor('pegar'), b: {}, giroX: giroX * s, giroY: giroY * s * (ajustes.v.inverterY ? -1 : 1), zoom,
      mirando: null, cancelando: false, meio: ultimoMeio, olhando: olhando || Math.abs(vx) + Math.abs(vy) > 0, trava,
    };
    for (const id of botoes) { if (valor(id)) r.b[id] = true; if (est[id]?.nega) r.b['nao_' + id] = true; } // `nao_x`: a mira foi cancelada, soltar não usa
    for (const id of botoes) if (modoDe(id) === 'mira' && est[id]?.fontes.size) r.mirando = id;
    if (r.mirando) { const c = zonas.find(z => z.id === 'cancelar'); for (const q of dedos.values()) if (q.botao === r.mirando && c && Math.hypot(q.x - c.x, q.y - c.y) < c.r + 10) r.cancelando = true; }
    giroX = giroY = 0; zoom = 1; return r;
  }

  // ---- ligação com o navegador
  function ligar(el) {
    const pos = e => { const q = el.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    const interativo = e => e.target.closest?.('[data-ui]');
    const travado = () => document.pointerLockElement === el;
    el.addEventListener('pointerdown', e => {
      if (!ativo || interativo(e) || e.pointerType === 'mouse') return; e.preventDefault(); ultimoToque = agora(); ultimoMeio = 'toque'; desce(e.pointerId, ...pos(e));
      try { el.setPointerCapture(e.pointerId); } catch { /* o dedo já saiu */ } // na camada, que nunca some: o botão pode ser refeito sem perder o dedo
    });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') return; const l = e.getCoalescedEvents?.(); if (dedos.has(e.pointerId)) for (const q of l?.length ? l : [e]) move(e.pointerId, ...pos(q));
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType !== 'mouse') { if (n === 'pointerup' && dedos.has(e.pointerId)) move(e.pointerId, ...pos(e)); sobe(e.pointerId, n === 'pointercancel'); } });
    // Rede de segurança: se o sistema engoliu um "levantou", a lista de toques vazia denuncia o dedo fantasma.
    const conferir = e => { if (!e.touches.length) for (const [id, d] of [...dedos]) if (id !== 'rato' && agora() - d.t0 > 30) sobe(id, true); };
    addEventListener('touchend', conferir, { passive: true }); addEventListener('touchcancel', conferir, { passive: true });
    for (const n of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(n, e => { if (ativo && !interativo(e) && e.cancelable) e.preventDefault(); }, { passive: false });
    for (const n of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart']) el.addEventListener(n, e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); });

    // mouse: preso no centro quando o navegador deixa; senão, arrastar gira
    let ultimoToque = -1e9; // `mousedown` e não `pointerdown`: com um botão preso, o segundo só chega por aqui
    el.addEventListener('mousedown', e => { if (ativo && !interativo(e) && agora() - ultimoToque > 900) ratoDesce(e, pos(e)); });
    const id1 = b => b === 0 ? botoes[0] : b === 2 ? botoes[1] : null;
    function ratoDesce(e, [x, y]) {
      ultimoMeio = 'rato';
      if (travado()) { const m = botoes.find(q => modoDe(q) === 'mira' && est[q]?.fontes.size); if (e.button === 2 && m) return largar(m, 'tecla', true); const id = id1(e.button); if (id) apertar(id, 'rato' + e.button); return; }
      if (!semTrava && !zonaEm(x, y)) return prender();
      if (zonaEm(x, y)) desce('rato', x, y); else { dedos.set('rato', { id: 'rato', x, y, x0: x, y0: y, t0: agora(), papel: 'olhar', andou: 0 }); if (e.button === 0 && botoes[0]) apertar(botoes[0], 'rato0'); }
    }
    function prender() { try { const p = el.requestPointerLock?.({ unadjustedMovement: false }); if (!el.requestPointerLock) semTrava = true; p?.catch?.(() => { semTrava = true; }); } catch { semTrava = true; } }
    document.addEventListener('pointerlockerror', () => { semTrava = true; });
    document.addEventListener('pointerlockchange', () => { if (!travado() && ativo) { for (const id in est) for (const f of ['rato0', 'rato2']) largar(id, f, true); avisos.push('soltouRato'); } });
    addEventListener('mousemove', e => { if (!ativo) return; if (travado()) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { girar(e.movementX * .42, e.movementY * .42); ultimoMeio = 'rato'; } } else if (dedos.has('rato')) move('rato', ...pos(e)); });
    addEventListener('mouseup', e => { const id = id1(e.button); if (id) largar(id, 'rato' + e.button); sobe('rato'); });
    el.addEventListener('wheel', e => { if (!ativo || interativo(e)) return; e.preventDefault(); zoom *= Math.exp(limitar(e.deltaY, -120, 120) * .0016); }, { passive: false });
    addEventListener('keydown', e => {
      if (!ativo || e.target.matches?.('input,textarea,select')) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; ultimoMeio = 'rato'; teclas.add(e.code);
      if (e.code === 'Space') apertar('pular', 'tecla'); if (e.code === 'KeyF') apertar('pegar', 'tecla'); if (e.code === 'KeyT') apertar('arma', 'tecla');
      const i = TECLAS[e.code]; if (i !== undefined && botoes[i]) apertar(botoes[i], 'tecla');
      if (e.code === 'KeyX') for (const q of botoes) if (modoDe(q) === 'mira') largar(q, 'tecla', true);
      if (e.code === 'Escape' || e.code === 'KeyP') avisos.push('pausa'); if (e.code === 'KeyM' || e.code === 'Tab') avisos.push('mapa'); if (e.code === 'KeyG') avisos.push('manter'); if (e.code === 'KeyB') avisos.push('ombro');
    });
    addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Space') largar('pular', 'tecla'); if (e.code === 'KeyF') largar('pegar', 'tecla'); if (e.code === 'KeyT') largar('arma', 'tecla'); const i = TECLAS[e.code]; if (i !== undefined && botoes[i]) largar(botoes[i], 'tecla'); });
    addEventListener('blur', soltaTudo); addEventListener('pagehide', soltaTudo); document.addEventListener('visibilitychange', () => { if (document.hidden) soltaTudo(); });
    api.prender = () => { if (!semTrava && ultimoMeio === 'rato') prender(); };
    api.libertar = () => { try { if (travado()) document.exitPointerLock(); } catch { /* nada */ } };
  }

  const api = {
    desce, move, sobe, ler, soltaTudo, ligar, apertar, largar, prender() {}, libertar() {},
    tamanho(l, a) { if ((l > a) !== (L > A)) soltaTudo(); L = l; A = a; },
    definirZonas(z) { zonas = z; },
    definirDirecional(d) { dir = d; }, // { x, y, r, fixo }: lugar de descanso; fixo prende o centro ali
    definirBotoes(ids) { for (const id of botoes) if (!ids.includes(id) && est[id]) { est[id].fontes.clear(); est[id].ligado = false; est[id].fila = 0; } botoes = ids; },
    ativar(v) { if (ativo !== v) soltaTudo(); ativo = v; },
    avisos: () => avisos.splice(0),
    segurando: id => !!est[id]?.fontes.size,
    // para desenhar o direcional
    get direcional() { const d = tem('mover'); if (!d) return trava ? { trava: true } : null; return { x0: d.x0, y0: d.y0, x: d.x, y: d.y, r: raioDir(), ...((p) => ({ corre: p.corre, pronta: p.travaPronta }))(polegar(d)) }; },
    get dedos() { return dedos; }, get meio() { return ultimoMeio; }, get semTrava() { return semTrava; }, get ativo() { return ativo; },
  };
  return api;
}
