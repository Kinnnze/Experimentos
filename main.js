{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35;
  const teclas = new Set(), manche = { x: 0, y: 0 };
  let exp, dentro = false, prevendo = false, trocada = false, sobra = 0, antes = 0, cena = 0;
  let quebra = null, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    const r = $('palco').getBoundingClientRect();
    exp = r.width >= r.height ? criarExperimento(1000, 600) : criarExperimento(560, 800);
    historico = {}; quebra = null; ultimaLinha = -1;
    medir();
  }
  const num = id => Number($(id).value);
  function direcao() {
    let x = manche.x, y = manche.y;
    const t = (...k) => k.some(c => teclas.has(c)) ? 1 : 0;
    x += t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft');
    y += t('KeyS', 'ArrowDown') - t('KeyW', 'ArrowUp');
    const n = Math.max(1, Math.hypot(x, y));
    return { x: x / n, y: y / n };
  }
  function fotografar() {
    foto.width = mapa.width; foto.height = mapa.height; cf.drawImage(mapa, 0, 0);
  }
  function apagar() {
    if (!dentro) return;
    if (exp.real) return devolverTempo(exp);
    fotografar();
    if (apagarTempo(exp, direcao(), num('duracao'))) { historico = {}; passos = 0; quebra = { ida: true, t: 0 }; }
  }
  function prever_() { if (!dentro) return; prevendo = !prevendo; $('prever').setAttribute('aria-pressed', prevendo); }

  // ---------- entrada ----------
  addEventListener('keydown', e => {
    if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Arrow|Key[WASDQ])/.test(e.code)) {
      if (e.code === 'Space' && e.target.closest('summary,#reiniciar')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') apagar();
      if (e.code === 'KeyQ') prever_();
    }
  });
  addEventListener('keyup', e => teclas.delete(e.code));
  addEventListener('blur', () => { teclas.clear(); soltar(); });

  const pino = $('direcional').firstElementChild;
  let dedo = null, ox = 0, oy = 0;
  function soltar() { dedo = null; manche.x = manche.y = 0; pino.style.transform = ''; }
  function arrastar(e) {
    if (e.pointerId !== dedo) return;
    const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = d > 42 ? 42 / d : 1;
    manche.x = d < 6 ? 0 : dx * k / 42; manche.y = d < 6 ? 0 : dy * k / 42;
    pino.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  }
  for (const el of [$('direcional'), mapa]) {
    el.addEventListener('pointerdown', e => {
      if (dedo !== null || !dentro) return;
      e.preventDefault(); dedo = e.pointerId; el.setPointerCapture(dedo);
      const r = el.getBoundingClientRect(), centro = el !== mapa;
      ox = centro ? r.x + r.width / 2 : e.clientX; oy = centro ? r.y + r.height / 2 : e.clientY;
      arrastar(e);
    });
    el.addEventListener('pointermove', arrastar);
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, e => { if (e.pointerId === dedo) soltar(); });
  }
  const botao = (id, f) => $(id).addEventListener('click', () => { f(); if ($(id).matches(':not(:focus-visible)')) $(id).blur(); });
  botao('prever', prever_); botao('apagar', apagar);
  botao('visao', () => { trocada = !trocada; quebra = null; });
  botao('reiniciar', () => { novo(); $('ajustes').open = false; });
  botao('entrar', () => { $('entrada').hidden = true; novo(); dentro = true; });
  function ajustes() { $('duracaoV').textContent = num('duracao') + ' s'; $('alcanceV').textContent = num('alcance') + ' s'; }
  for (const id of ['duracao', 'alcance']) {
    try { $(id).value = localStorage.getItem('exp-' + id) ?? $(id).value; } catch {}
    $(id).addEventListener('input', () => { ajustes(); try { localStorage.setItem('exp-' + id, $(id).value); } catch {} });
  }
  ajustes();

  // ---------- tela ----------
  function medir() {
    if (!exp) return;
    const { W, H } = exp.mundo, r = $('palco').getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2);
    const k = Math.max(0.1, Math.min((r.width - 14) / W, (r.height - 18) / H));
    const aplicar = (cv, s) => { cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; cv.width = Math.round(W * s * q); cv.height = Math.round(H * s * q); };
    aplicar(mapa, k);
    aplicar(mini, Math.min(innerWidth < 600 || innerHeight < 520 ? 88 / H : 104 / H, 112 / W));
  }
  const ro = new ResizeObserver(medir); ro.observe($('palco'));

  function minhaVisao(c, w) {
    if (!exp.real) {
      desenharMundo(c, w, { noChao: () => prevendo && desenharPrevisao(c, previsao, cena) });
      return;
    }
    vazio(c, w.W, w.H, cena, true);
    desenharMundo(c, w, { apagado: true, semJogador: true, noChao() {
      desenharRastros(c, historico);
      if (prevendo) desenharPrevisao(c, previsao, cena, true);
    } });
    desenharDestino(c, w.jogador, w.t, w.W, w.H);
    kingCrimson(c, exp.real.x, exp.real.y, exp.real.r, exp.real.vx, exp.real.vy, w.t);
    ameaca(c, exp.real.x, exp.real.y, cena);
  }
  // Os outros nunca veem o tempo apagado: ficam no último instante que lembram.
  const visaoDosOutros = c => desenharMundo(c, exp.memoria || exp.mundo);

  function pintar(cv, c, f) {
    const { W, H } = exp.mundo;
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    c.clearRect(0, 0, W, H); f(c, exp.mundo);
  }

  let previsao = null;
  const hora = t => { const d = Math.floor(t * 10 + 1e-6), s = Math.floor(d / 10); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')},${d % 10}`; };
  const virgula = n => n.toFixed(1).replace('.', ',');
  const por = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };

  function painel() {
    const t = exp.mundo.t, h = hora(t), d = Math.floor(t * 10);
    if (d !== ultimaLinha) {
      ultimaLinha = d;
      $('relogio').innerHTML = [...h].map(x => `<span${/\d/.test(x) ? '' : ' class="p"'}>${x}</span>`).join('');
      const ini = Math.max(0, t - 60), pc = v => limitar((v - ini) / 60 * 100, 0, 100).toFixed(2) + '%';
      const cor = getComputedStyle(document.body).getPropertyValue('--papel');
      let g = `linear-gradient(90deg,${cor} 0`;
      for (const { de, ate } of exp.cortes) if (ate > ini) g += `,${cor} ${pc(de)},#d4123c ${pc(de)},#d4123c ${pc(ate)},${cor} ${pc(ate)}`;
      $('linha').style.background = g + `,${cor} ${pc(t)},#0002 ${pc(t)})`;
    }
    por($('relogio2'), hora(t - exp.apagado));
    let aviso = '';
    if (exp.real) aviso = trocada ? 'Os outros não percebem nada' : `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    else if (prevendo && previsao?.impacto) aviso = `Golpe previsto em ${virgula(previsao.impacto.em)} s`;
    else if (exp.recarga > 0 && exp.cortes.length) { const c = exp.cortes[exp.cortes.length - 1]; aviso = `${virgula(c.ate - c.de)} s sumiram para todo mundo`; }
    por($('aviso'), aviso);
    document.body.classList.toggle('apagado', !!exp.real && !trocada);
    $('apagar').disabled = !exp.real && exp.recarga > 0;
    $('apagar').setAttribute('aria-pressed', !!exp.real);
    const rot = exp.real ? 'Voltar' : 'Apagar', nó = $('apagarT').firstChild;
    if (nó.data !== rot + ' ') nó.data = rot + ' ';
    por($('visaoT'), trocada ? 'Visão da bolinha' : 'Visão dos outros');
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      pintar(mapa, cm, visaoDosOutros);
      const c = $('retrato').getContext('2d'); c.clearRect(0, 0, 440, 300);
      for (let i = 0; i < 12; i++) { c.fillStyle = '#ffd05c'; c.beginPath(); c.moveTo(220, 160); c.arc(220, 160, 400, i * TAU / 12, i * TAU / 12 + 0.26); c.fill(); }
      kingCrimson(c, 220, 165, 88, 0, 0, cena); ameaca(c, 220, 110, cena);
      return;
    }
    sobra += dt;
    while (sobra >= DT) {
      sobra -= DT;
      const tinha = exp.real;
      avancar(exp, direcao());
      if (tinha && exp.real && passos++ % 6 === 0) for (const o of moveis(exp.mundo)) (historico[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });
    }
    const apagado = !!exp.real;
    if (estava && !apagado) quebra = { ida: false, t: 0 };
    estava = apagado;
    previsao = prevendo ? prever(exp.mundo, exp.real ? exp.destino : direcao(), exp.real ? exp.resta : num('alcance')) : null;

    pintar(mapa, cm, trocada ? visaoDosOutros : minhaVisao);
    if (quebra && !trocada) {
      quebra.t += dt;
      const k = quebra.t / (quebra.ida ? QUEBRA : REMONTA), { W, H } = exp.mundo;
      if (!(k < 1)) quebra = null;
      else {
        if (!quebra.ida) { fotografar(); vazio(cm, W, H, cena); }
        estilhacar(cm, foto, W, H, quebra.ida ? k : 1 - k);
      }
    }
    pintar(mini, cn, trocada ? minhaVisao : visaoDosOutros);
    painel();
  }
  let estava = false;

  // Se a página for atualizada com alguém dentro, o experimento continua de onde estava.
  function iniciar(d) {
    novo();
    if (d?.exp) { exp = d.exp; estava = !!exp.real; dentro = true; $('entrada').hidden = true; medir(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
