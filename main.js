{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35, PARA = calmo ? 0 : 0.9, SOLTA = calmo ? 0 : 0.45, VOLTANDO = 0.9;
  const teclas = new Set(), manche = { x: 0, y: 0 };
  let exp, dentro = false, trocada = false, sobra = 0, antes = 0, cena = 0;
  let esfera = null, berro = null, recado = null, volta = null, clarao = 0, faseCeu = 0, contaQuadros = 0, estavaParado = false;
  let quebra = null, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    const r = $('area').getBoundingClientRect();
    exp = r.width >= r.height ? criarExperimento(1200, 720) : criarExperimento(660, 940);
    exp.regra = $('regra').value; exp.alcance = num('alcance');
    historico = {}; quebra = esfera = berro = recado = volta = null; clarao = 0; estava = estavaParado = false; ultimaLinha = -1;
    ajeitar();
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
    if (exp.parado > 0 && (exp.regra === 'primeiro' || exp.regra === 'dio')) { recado = { txt: 'King Crimson está parado no tempo', t: 1.6 }; return; }
    fotografar();
    if (apagarTempo(exp, direcao(), num('duracao'))) { historico = {}; passos = 0; quebra = { ida: true, t: 0 }; }
  }
  function parar() {
    if (!dentro) return;
    if (exp.parado > 0) return soltarTempo(exp);
    prepararParar(exp, num('parada'));
  }
  const mudar = () => { if (dentro) trocar(exp); };
  const voltar = () => { if (dentro) prepararVoltar(exp); };
  const acelerar = () => { if (dentro) alternarCeu(exp); };
  function todos() {
    if (!dentro) return;
    const antes = exp.real;
    fotografar();
    ligarTodos(exp, direcao(), num('duracao'), num('parada'));
    if (!antes && exp.real) { historico = {}; passos = 0; quebra = { ida: true, t: 0 }; }
  }
  const prever_ = () => { if (dentro) exp.prevendo = !exp.prevendo; };
  function contas() { $('contas').hidden = !$('contas').hidden; $('fx').setAttribute('aria-pressed', !$('contas').hidden); contar(); }

  // ---------- entrada ----------
  addEventListener('keydown', e => {
    if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Arrow|Key[WASDQECRFTX])/.test(e.code)) {
      if (e.code === 'Space' && e.target.closest('summary,#reiniciar')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') apagar();
      if (e.code === 'KeyQ') prever_();
      const f = { KeyE: parar, KeyC: mudar, KeyR: voltar, KeyF: acelerar, KeyT: todos, KeyX: contas }[e.code];
      f?.();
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
  botao('prever', prever_); botao('apagar', apagar); botao('parar', parar); botao('trocar', mudar);
  botao('voltar', voltar); botao('acelerar', acelerar); botao('todos', todos); botao('fx', contas);
  botao('visao', () => { trocada = !trocada; quebra = null; });
  botao('reiniciar', () => { novo(); $('ajustes').open = false; });
  botao('entrar', () => { $('entrada').hidden = true; novo(); dentro = true; });
  function ajustes() { $('duracaoV').textContent = num('duracao') + ' s'; $('paradaV').textContent = num('parada') + ' s'; $('alcanceV').textContent = num('alcance') + ' s'; }
  for (const id of ['duracao', 'parada', 'alcance', 'regra']) {
    try { $(id).value = localStorage.getItem('exp-' + id) ?? $(id).value; } catch {}
    $(id).addEventListener('input', () => { ajustes(); exp.regra = $('regra').value; exp.alcance = num('alcance'); try { localStorage.setItem('exp-' + id, $(id).value); } catch {} });
  }
  ajustes();

  // ---------- tela ----------
  function ajeitar() {
    if (!exp) return;
    const { W, H } = exp.mundo, r = $('area').getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2);
    const k = Math.max(0.1, Math.min((r.width - 14) / W, (r.height - 18) / H));
    const aplicar = (cv, s) => { cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; cv.width = Math.round(W * s * q); cv.height = Math.round(H * s * q); };
    aplicar(mapa, k);
    aplicar(mini, Math.min(innerWidth < 600 || innerHeight < 520 ? 92 / H : 104 / H, (innerWidth < 600 ? 70 : 112) / W));
  }
  const ro = new ResizeObserver(ajeitar); ro.observe($('area'));

  // `grande`: os efeitos de passagem não aparecem na miniatura.
  function minhaVisao(c, w) {
    const { W, H } = w, grande = c === cm, real = exp.real, parado = exp.parado > 0, L = livres(exp), cs = exp.conflitos, visao = visaoAtiva(exp);
    const soltos = parado ? L.filter(i => i !== 'jogador') : [], fase = Math.floor(cena * (calmo ? 0.5 : 2.5));
    if (real) vazio(c, W, H, cena, true);
    desenharMundo(c, w, { apagado: !!real, ritmo: exp.ceu.ritmo, fora: real ? ['jogador', ...soltos] : soltos, noChao() {
      if (real && parado && cs.length) emCacos(c, W, H, fase + 5, 0.4, () => c.drawImage(piso(W, H), 0, 0, W, H));
      if (real) desenharRastros(c, historico);
      if (visao) { desenharPrevisao(c, visao, w.t, cena, !!real); fioDoDestino(c, w, visao); }
    } });
    if (real) desenharDestino(c, w.jogador, w.t, W, H);
    const kcLivre = L.includes('jogador');
    const kc = () => { if (real) { kingCrimson(c, real.x, real.y, real.r, real.vx, real.vy, kcLivre ? cena : w.t); if (kcLivre) ameaca(c, real.x, real.y, cena); } };
    if (!kcLivre) kc();
    const e = grande ? esfera : null, d = w.dio;
    if (e) (e.ida ? esferaParando : esferaVoltando)(c, W, H, d.x, d.y, Math.min(1, e.t / (e.ida ? PARA : SOLTA)));
    else if (parado) { if (cs.length) emCacos(c, W, H, fase, 0.5, () => semCor(c, W, H)); else semCor(c, W, H); }
    for (const id of soltos) { desenharStand(c, w[id], cena, { ritmo: exp.ceu.ritmo }); if (id === 'dio') ameaca(c, d.x, d.y, cena, 'ド'); }
    if (kcLivre) kc();
    for (const [id, cor] of [['dio', '#ffb400'], ['mandom', '#8a6fd6']]) if (exp.carga[id] > 0) anelDeCarga(c, w[id], 1 - exp.carga[id], cor);
    if (acelerado(exp)) ceuCorrendo(c, W, H, exp.ceu.ritmo, faseCeu);
    if (cs.length) etiquetas(c, w);
    { const id = controlado(exp), s = id === 'jogador' && real ? real : w[id], y = s.y - s.r - 30 + (calmo ? 0 : Math.sin(cena * 5) * 3); c.fillStyle = TINTA; c.beginPath(); c.moveTo(s.x - 9, y); c.lineTo(s.x + 9, y); c.lineTo(s.x, y + 11); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fill(); }
    if (exp.fratura > 0) rachaduras(c, W, H, exp.fratura);
    if (!grande) return;
    if (volta) rebobinar(c, W, H, volta.trilha, volta.t / VOLTANDO);
    if (exp.fratura > 0 && !calmo) bugar(c, mapa, exp.fratura, cena);
    if (berro) grito(c, W, H, berro.txt, berro.t / 1.3);
    if (clarao > 0) { c.globalAlpha = clarao; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  // Os outros nunca veem o tempo apagado nem o parado: ficam no último instante que lembram.
  const visaoDosOutros = c => desenharMundo(c, exp.memoria || exp.mundo, { ritmo: exp.ceu.ritmo });

  function pintar(cv, c, f) {
    const { W, H } = exp.mundo;
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    c.clearRect(0, 0, W, H); f(c, exp.mundo);
  }

  const hora = t => { const d = Math.floor(t * 10 + 1e-6), s = Math.floor(d / 10); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')},${d % 10}`; };
  const virgula = n => n.toFixed(1).replace('.', ',');
  const por = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };

  const rotulo = (id, txt, ligado, preso) => { const b = $(id); por(b.querySelector('span'), txt); b.setAttribute('aria-pressed', !!ligado); b.disabled = !!preso; };
  const NOMES = { jogador: ['King Crimson', 'KC'], dio: ['The World', 'ZW'], mandom: ['Mandom', 'Mandom'], ceu: ['Made in Heaven', 'MiH'] };
  const MOTIVOS = { impasse: 'o tempo apagado parou', contra: 'parar contra acelerar', origem: 'o poder veio antes do início', buraco: 'este tempo já foi apagado' };

  function avisar() {
    const cs = exp.conflitos, v = visaoAtiva(exp), parado = exp.parado > 0;
    if (recado) return recado.txt;
    if ((exp.real || parado) && trocada) return 'Os outros não percebem nada';
    if (cs.length) return `Paradoxo ${Math.round(exp.fratura * 100)}%: ${MOTIVOS[cs[Math.floor(cena / 1.5) % cs.length]]}`;
    if (parado) return exp.real && exp.regra !== 'dio' ? 'Tempo parado dentro do tempo apagado' : `Tempo parado, volta em ${virgula(exp.parado)} s`;
    if (exp.real) return `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    if (acelerado(exp)) return `O mundo corre a ×${virgula(exp.ceu.ritmo)}`;
    if (v?.refeita) return 'Visão de um passado desfeito: vai acontecer';
    if (v?.impacto && !v.impacto.feito) return `Golpe certo em ${virgula(Math.max(0, v.impacto.t - exp.mundo.t))} s`;
    if (v) return `A visão se cumpre em ${virgula(Math.max(0, v.T - exp.mundo.t))} s`;
    if (exp.fratura > 0) return `Realidade se recompondo: ${Math.round((1 - exp.fratura) * 100)}%`;
    return '';
  }

  function contar() {
    const m = medir(exp), n = (x, d = 1) => x.toFixed(d).replace('.', ',').replace('-', '−'), l = [], base = [
      ['Energia cinética', 'K = Σ ½·m·v²', n(m.K) + ' J'],
      ['Momento', 'p = |Σ m·v|', n(m.p) + ' kg·m/s'],
      ['Dessincronia dos relógios', 'σ(τ), τ = ∫ ritmo dt', n(m.sigma, 2) + ' s'],
    ];
    const v = visaoAtiva(exp);
    if (v && !v.refeita) l.push(['Puxão do destino', 'Δx·0,3·u⁶ por passo, u = ' + n(m.u, 2), n(m.desvio * 0.3 * m.u ** 6 * 100, 1) + ' cm']);
    if (exp.real) l.push(['Apagar, visto por fora', `v = Δx/Δt = ${n(m.desloc)} m / 0 s`, m.desloc > 0.05 ? '∞' : '0/0']);
    if (exp.parado > 0) l.push(['Impulso guardado no tempo parado', 'J = Σ m·|Δv|', n(m.guardado) + ' kg·m/s']);
    if (acelerado(exp)) l.push(['Aceleração', 'r = 2^(t/1,6 s)', '×' + n(m.gama)], ['Igual a viajar a', 'v = c·√(1 − 1/r²)', n(m.beta, 4) + ' c']);
    if (exp.recargaVoltar > 0) l.push(['Energia surgida ao voltar', 'ΔK = K(t−6) − K(t)', n(m.deltaK) + ' J']);
    if (m.taxa) l.push(['Rachadura', `dF/dt = mín(0,3; 0,21·${exp.conflitos.length})`, n(m.taxa, 2) + ' /s'], ['Colapso em', '(1 − F) / (dF/dt)', n((1 - exp.fratura) / m.taxa) + ' s']);
    // O que está acontecendo vem primeiro; no celular só cabem as 5 primeiras.
    l.reverse().push(...base); if (innerWidth < 1000) l.length = Math.min(l.length, 5);
    const dl = $('lista');
    while (dl.children.length < l.length) dl.append(Object.assign(document.createElement('div'), { innerHTML: '<dt></dt><dd></dd><i></i>' }));
    while (dl.children.length > l.length) dl.lastChild.remove();
    l.forEach(([a, f, r], i) => { const [x, y, z] = dl.children[i].children; por(x, a); por(z, f); por(y, r); });
  }

  function painel() {
    const t = exp.mundo.t, d = Math.floor(t * 10), bug = exp.conflitos.length ? exp.fratura : 0;
    const chave = d + '|' + exp.pausas.length + '|' + exp.cortes.length + (bug ? '|' + Math.floor(cena * 8) : '');
    if (chave !== ultimaLinha) {
      ultimaLinha = chave;
      // Num paradoxo nem o relógio sabe que horas são.
      const h = [...hora(t)].map((x, i) => /\d/.test(x) && acaso(Math.floor(cena * 8) * 11 + i) < bug * 0.8 ? '0123456789?∞'[Math.floor(acaso(cena + i) * 12)] : x);
      $('relogio').innerHTML = h.map(x => `<span${/[:,]/.test(x) ? ' class="p"' : ''}>${x}</span>`).join('');
      const ini = Math.max(0, t - 60), pc = v => limitar((v - ini) / 60 * 100, 0, 100).toFixed(2) + '%';
      const caixaDe = (a, b, cor) => `linear-gradient(${cor},${cor}) 0 0/0 0,`.replace('0 0/0 0', `${(+pc(a).slice(0, -1) / Math.max(0.01, 100 - Math.max(0.5, parseFloat(pc(b)) - parseFloat(pc(a)))) * 100).toFixed(2)}% 0/${Math.max(0.5, parseFloat(pc(b)) - parseFloat(pc(a))).toFixed(2)}% 100% no-repeat`);
      const cor = getComputedStyle(document.body).getPropertyValue('--papel');
      $('linha').style.background = exp.pausas.filter(p => p.em > ini).slice(-12).map(p => caixaDe(p.em, p.em, '#ffb400')).join('')
        + exp.cortes.filter(c => c.ate > ini).slice(-12).map(c => caixaDe(c.de, c.ate, '#d4123c')).join('') + `linear-gradient(90deg,${cor} ${pc(t)},#0002 ${pc(t)})`;
    }
    for (const k in exp.vivido) por($('v-' + k), hora(exp.vivido[k]));
    const parado = exp.parado > 0, quem = controlado(exp), visto = !trocada, L = livres(exp), k = exp.carga;
    por($('aviso'), avisar());
    const cl = document.body.classList;
    cl.toggle('apagado', visto && !!exp.real && L.includes('jogador'));
    cl.toggle('parado', visto && parado && !(exp.real && L.includes('jogador')));
    cl.toggle('acelerado', visto && !exp.real && !parado && acelerado(exp));
    cl.toggle('bug', !calmo && bug > 0.15);
    por($('quem'), NOMES[quem][0]); por($('quemC'), NOMES[quem][1]);
    $('trocar').className = quem; $('trocar').disabled = L.length < 2;
    rotulo('prever', 'Prever', exp.prevendo);
    rotulo('apagar', exp.real ? 'Encerrar' : 'Apagar', exp.real, !exp.real && exp.recarga > 0);
    rotulo('parar', k.dio > 0 ? virgula(k.dio) + ' s' : parado ? 'Soltar' : 'Parar', parado, !parado && (exp.recargaParar > 0 || k.dio > 0));
    rotulo('voltar', k.mandom > 0 ? virgula(k.mandom) + ' s' : exp.recargaVoltar > 0 ? Math.ceil(exp.recargaVoltar) + ' s' : 'Voltar 6 s', false, k.mandom > 0 || exp.recargaVoltar > 0);
    rotulo('acelerar', exp.ceu.ativo ? 'Frear' : 'Acelerar', exp.ceu.ativo);
    por($('visaoT'), trocada ? 'Visão do Stand' : 'Visão dos outros');
    if (!$('contas').hidden && ++contaQuadros % 6 === 0) contar();
  }

  // O que aconteceu na simulação e merece efeito.
  function reagir() {
    for (const v of exp.eventos.splice(0)) {
      const dizer = (txt, t = 2) => { recado = { txt, t }; };
      if (v.tipo === 'parou') { esfera = { ida: true, t: 0 }; berro = { txt: 'ザ・ワールド！', t: 0 }; }
      if (v.tipo === 'volta') { volta = calmo ? null : { t: 0, trilha: v.trilha }; historico = {}; dizer('6 segundos desfeitos, mas todos lembram'); }
      if (v.tipo === 'cedo') dizer('Ainda não há 6 segundos para voltar');
      if (v.tipo === 'copia') dizer('A visão se cumpriu com uma cópia');
      if (v.tipo === 'driblado') dizer('O golpe acertou só o destino');
      if (v.tipo === 'universo') { clarao = 1; quebra = null; dizer(`Universo ${exp.universo}: tudo recomeça`, 3); }
      if (v.tipo === 'colapso') { fotografar(); quebra = { ida: true, t: 0 }; esfera = null; estava = estavaParado = false; berro = { txt: 'バキッ！', t: 0 }; dizer('A realidade quebrou e misturou os tempos', 3.5); }
    }
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      pintar(mapa, cm, visaoDosOutros);
      const c = $('retrato').getContext('2d'); c.clearRect(0, 0, 440, 300);
      for (let i = 0; i < 12; i++) { c.fillStyle = '#ffd05c'; c.beginPath(); c.moveTo(220, 160); c.arc(220, 160, 400, i * TAU / 12, i * TAU / 12 + 0.26); c.fill(); }
      mandom(c, 78, 118, 40, 0, 0, cena); madeInHeaven(c, 362, 118, 40, 0, 0, cena, { ritmo: 1 + 20 * (0.5 - 0.5 * Math.cos(cena)) }); kingCrimson(c, 152, 190, 58, 0, 0, cena); theWorld(c, 290, 190, 58, 0, 0, cena); ameaca(c, 220, 88, cena);
      return;
    }
    if (berro && (berro.t += dt) > 1.3) berro = null;
    if (volta && (volta.t += dt) >= VOLTANDO) volta = null;
    clarao = Math.max(0, clarao - dt * 1.1);
    faseCeu += dt * Math.min(8, exp.ceu.ritmo * 0.5); // o céu pisca no máximo 1,3 vez por segundo
    if (recado && (recado.t -= dt) < 0) recado = null;
    if (esfera && (esfera.t += dt) >= (esfera.ida ? PARA : SOLTA)) esfera = null;
    sobra += dt;
    while (sobra >= DT) {
      sobra -= DT;
      const tinha = exp.real;
      avancar(exp, direcao());
      if (tinha && exp.real && (!(exp.parado > 0) || exp.conflitos.length) && passos++ % 6 === 0) for (const o of moveis(exp.mundo)) (historico[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });
    }
    const apagado = !!exp.real;
    if (estava && !apagado) quebra = { ida: false, t: 0 };
    estava = apagado;
    const parado = exp.parado > 0;
    if (estavaParado && !parado) { esfera = { ida: false, t: 0 }; berro = null; }
    estavaParado = parado;
    reagir();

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
    if (d?.exp?.ceu) { exp = d.exp; estava = !!exp.real; estavaParado = exp.parado > 0; dentro = true; $('entrada').hidden = true; ajeitar(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp: { ...exp, historia: [], profecias: [], eventos: [] } } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
