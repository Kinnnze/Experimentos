{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35, PARA = calmo ? 0 : 0.9, SOLTA = calmo ? 0 : 0.45;
  const teclas = new Set(), manche = { x: 0, y: 0 };
  let exp, dentro = false, prevendo = false, trocada = false, sobra = 0, antes = 0, cena = 0;
  let esfera = null, berro = null, recado = null, estavaParado = false;
  let quebra = null, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    const r = $('palco').getBoundingClientRect();
    exp = r.width >= r.height ? criarExperimento(1000, 600) : criarExperimento(560, 800);
    exp.regra = $('regra').value;
    historico = {}; quebra = esfera = berro = recado = null; estava = estavaParado = false; ultimaLinha = -1;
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
    if (exp.parado > 0 && exp.regra !== 'jogador') { recado = { txt: 'King Crimson está parado no tempo', t: 1.6 }; return; }
    fotografar();
    if (apagarTempo(exp, direcao(), num('duracao'))) { historico = {}; passos = 0; quebra = { ida: true, t: 0 }; }
  }
  function parar() {
    if (!dentro) return;
    if (exp.parado > 0) return soltarTempo(exp);
    if (pararTempo(exp, num('parada'))) { esfera = { ida: true, t: 0 }; berro = 0; }
  }
  function trocar() {
    if (!dentro || exp.real || exp.parado > 0) return;
    exp.escolhido = exp.escolhido === 'dio' ? 'jogador' : 'dio';
  }
  function prever_() { if (!dentro) return; prevendo = !prevendo; $('prever').setAttribute('aria-pressed', prevendo); }

  // ---------- entrada ----------
  addEventListener('keydown', e => {
    if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Arrow|Key[WASDQEC])/.test(e.code)) {
      if (e.code === 'Space' && e.target.closest('summary,#reiniciar')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') apagar();
      if (e.code === 'KeyQ') prever_();
      if (e.code === 'KeyE') parar();
      if (e.code === 'KeyC') trocar();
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
  botao('prever', prever_); botao('apagar', apagar); botao('parar', parar); botao('trocar', trocar);
  botao('visao', () => { trocada = !trocada; quebra = null; });
  botao('reiniciar', () => { novo(); $('ajustes').open = false; });
  botao('entrar', () => { $('entrada').hidden = true; novo(); dentro = true; });
  function ajustes() { $('duracaoV').textContent = num('duracao') + ' s'; $('paradaV').textContent = num('parada') + ' s'; $('alcanceV').textContent = num('alcance') + ' s'; }
  for (const id of ['duracao', 'parada', 'alcance', 'regra']) {
    try { $(id).value = localStorage.getItem('exp-' + id) ?? $(id).value; } catch {}
    $(id).addEventListener('input', () => { ajustes(); exp.regra = $('regra').value; try { localStorage.setItem('exp-' + id, $(id).value); } catch {} });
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

  // `c === cm` só na tela grande: os efeitos de passagem não aparecem na miniatura.
  function minhaVisao(c, w) {
    const { W, H, dio: d } = w, real = exp.real, parado = exp.parado > 0, livre = parado && controlado(exp) === 'dio';
    if (real) vazio(c, W, H, cena, true);
    desenharMundo(c, w, { apagado: !!real, semJogador: !!real, semDio: parado, noChao() {
      if (real) desenharRastros(c, historico);
      if (previsao) desenharPrevisao(c, previsao, cena, !!real);
    } });
    if (real) desenharDestino(c, w.jogador, w.t, W, H);
    const kc = () => { if (real) { kingCrimson(c, real.x, real.y, real.r, real.vx, real.vy, livre ? w.t : cena); if (!livre) ameaca(c, real.x, real.y, cena); } };
    if (livre) kc(); // King Crimson também parou
    const e = c === cm ? esfera : null;
    if (e) (e.ida ? esferaParando : esferaVoltando)(c, W, H, d.x, d.y, Math.min(1, e.t / (e.ida ? PARA : SOLTA)));
    else if (parado) semCor(c, W, H);
    if (parado) { theWorld(c, d.x, d.y, d.r, d.vx, d.vy, cena, { tonto: d.tonto > 0 }); if (livre) ameaca(c, d.x, d.y, cena, 'ド'); }
    if (!livre) kc();
    if (!real && !parado) { const s = w[exp.escolhido], y = s.y - s.r - 26 + (calmo ? 0 : Math.sin(cena * 5) * 3); c.fillStyle = TINTA; c.beginPath(); c.moveTo(s.x - 9, y); c.lineTo(s.x + 9, y); c.lineTo(s.x, y + 11); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fill(); }
    if (c === cm && berro !== null) grito(c, W, H, 'ザ・ワールド！', berro / 1.3);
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
    if (d + '|' + exp.pausas.length !== ultimaLinha) {
      ultimaLinha = d + '|' + exp.pausas.length;
      $('relogio').innerHTML = [...h].map(x => `<span${/\d/.test(x) ? '' : ' class="p"'}>${x}</span>`).join('');
      const ini = Math.max(0, t - 60), pc = v => limitar((v - ini) / 60 * 100, 0, 100).toFixed(2) + '%';
      const cor = getComputedStyle(document.body).getPropertyValue('--papel');
      let g = `linear-gradient(90deg,${cor} 0`;
      for (const { de, ate } of exp.cortes) if (ate > ini) g += `,${cor} ${pc(de)},#d4123c ${pc(de)},#d4123c ${pc(ate)},${cor} ${pc(ate)}`;
      const riscos = exp.pausas.filter(p => p.em > ini).map(p => `linear-gradient(#ffb400,#ffb400) ${pc(p.em)} 0/5px 100% no-repeat,`).join('');
      $('linha').style.background = riscos + g + `,${cor} ${pc(t)},#0002 ${pc(t)})`;
    }
    for (const k of ['jogador', 'dio', 'outros']) por($('v-' + k), hora(exp.vivido[k]));
    let aviso = '';
    const parado = exp.parado > 0, livre = parado && controlado(exp) === 'dio';
    if (recado) aviso = recado.txt;
    else if ((exp.real || parado) && trocada) aviso = 'Os outros não percebem nada';
    else if (livre) aviso = `Tempo parado, volta em ${virgula(exp.parado)} s`;
    else if (parado) aviso = 'Tempo parado dentro do tempo apagado';
    else if (exp.real) aviso = `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    else if (prevendo && previsao?.impacto) aviso = `Golpe previsto em ${virgula(previsao.impacto.em)} s`;
    else if (exp.recarga > 0 && exp.cortes.length) { const c = exp.cortes[exp.cortes.length - 1]; aviso = `${virgula(c.dur)} s sumiram para todo mundo`; }
    else if (exp.recargaParar > 0 && exp.pausas.length) aviso = `${virgula(exp.pausas[exp.pausas.length - 1].dur)} s que só o The World viveu`;
    por($('aviso'), aviso);
    document.body.classList.toggle('apagado', !!exp.real && !livre && !trocada);
    document.body.classList.toggle('parado', livre && !trocada);
    const quem = controlado(exp);
    por($('quem'), quem === 'dio' ? 'The World' : 'King Crimson');
    $('trocar').className = quem; $('trocar').disabled = !!exp.real || parado;
    $('parar').disabled = !parado && exp.recargaParar > 0;
    $('parar').setAttribute('aria-pressed', parado);
    const rp = (parado ? 'Voltar' : 'Parar') + ' ', np = $('pararT').firstChild;
    if (np.data !== rp) np.data = rp;
    $('apagar').disabled = !exp.real && exp.recarga > 0;
    $('apagar').setAttribute('aria-pressed', !!exp.real);
    const rot = exp.real ? 'Voltar' : 'Apagar', nó = $('apagarT').firstChild;
    if (nó.data !== rot + ' ') nó.data = rot + ' ';
    por($('visaoT'), trocada ? 'Visão do Stand' : 'Visão dos outros');
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      pintar(mapa, cm, visaoDosOutros);
      const c = $('retrato').getContext('2d'); c.clearRect(0, 0, 440, 300);
      for (let i = 0; i < 12; i++) { c.fillStyle = '#ffd05c'; c.beginPath(); c.moveTo(220, 160); c.arc(220, 160, 400, i * TAU / 12, i * TAU / 12 + 0.26); c.fill(); }
      kingCrimson(c, 128, 172, 70, 0, 0, cena); theWorld(c, 312, 172, 70, 0, 0, cena); ameaca(c, 220, 92, cena);
      return;
    }
    if (berro !== null && (berro += dt) > 1.3) berro = null;
    if (recado && (recado.t -= dt) < 0) recado = null;
    if (esfera && (esfera.t += dt) >= (esfera.ida ? PARA : SOLTA)) esfera = null;
    sobra += dt;
    while (sobra >= DT) {
      sobra -= DT;
      const tinha = exp.real;
      avancar(exp, direcao());
      if (tinha && exp.real && !(exp.parado > 0) && passos++ % 6 === 0) for (const o of moveis(exp.mundo)) (historico[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });
    }
    const apagado = !!exp.real;
    if (estava && !apagado) quebra = { ida: false, t: 0 };
    estava = apagado;
    const parado = exp.parado > 0;
    if (estavaParado && !parado) { esfera = { ida: false, t: 0 }; berro = recado = null; }
    estavaParado = parado;
    const livre = controlado(exp) === 'dio' && parado, futuro = exp.real && !livre ? exp.parado : 0;
    // Parado, ninguém pode mudar de rumo: a aura mostra o que vem quando o tempo voltar.
    const rumo = exp.real ? exp.destino : direcoes(exp, livre ? { x: 0, y: 0 } : direcao());
    previsao = prevendo ? prever(exp.mundo, rumo, exp.real ? Math.max(0, exp.resta - futuro) : num('alcance'), Math.min(futuro, exp.resta || 0)) : null;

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
    if (d?.exp?.vivido) { exp = d.exp; estava = !!exp.real; estavaParado = exp.parado > 0; dentro = true; $('entrada').hidden = true; medir(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
