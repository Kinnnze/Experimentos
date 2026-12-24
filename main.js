{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35, PARA = calmo ? 0 : 0.9, SOLTA = calmo ? 0 : 0.45, VOLTANDO = 0.9;
  const camada = document.createElement('canvas'), ck = camada.getContext('2d'); // a outra realidade
  const cam = { x: 0, y: 0, esc: 1 }, DUR = { zero: 1, bum: 1.1 };
  const teclas = new Set(), manche = { x: 0, y: 0 };
  let exp, dentro = false, trocada = false, sobra = 0, antes = 0, cena = 0;
  let esfera = null, berro = null, recado = null, volta = null, clarao = 0, faseCeu = 0, contaQuadros = 0, estavaParado = false;
  let efeitos = [], ultimoBum = -9, tVis = 0, zoom = 1, vw = 1, vh = 1, visto = {};
  let quebra = null, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    exp = criarExperimento(2400, 1600);
    cam.x = exp.mundo.jogador.x; cam.y = exp.mundo.jogador.y;
    efeitos = []; visto = {}; tVis = 0;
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
  const zerar = () => { if (dentro) alternarZero(exp); };
  const bomba = () => { if (dentro) alternarBomba(exp); };
  const escolher = id => { if (dentro && livres(exp).includes(id)) exp.escolhido = id; };
  function telaCheia() { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(() => { recado = { txt: 'Tela cheia não disponível aqui', t: 2 }; }); }
  const prever_ = () => { if (dentro) exp.prevendo = !exp.prevendo; };
  function contas() { $('contas').hidden = !$('contas').hidden; $('fx').setAttribute('aria-pressed', !$('contas').hidden); contar(); }

  // ---------- entrada ----------
  addEventListener('keydown', e => {
    if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Arrow|Key[WASDQECRFTXGB]|Digit[1-6])/.test(e.code)) {
      if (e.code === 'Space' && e.target.closest('summary,#reiniciar')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') apagar();
      if (e.code === 'KeyQ') prever_();
      const f = { KeyE: parar, KeyC: mudar, KeyR: voltar, KeyF: acelerar, KeyT: todos, KeyX: contas, KeyG: zerar, KeyB: bomba }[e.code];
      f?.();
      if (e.code.startsWith('Digit')) escolher(IDS[e.code[5] - 1]);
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
  // No mapa: arrastar move, tocar num Stand troca para ele, dois dedos dão zoom.
  const dedos = new Map(); let pinca = 0, inicio = 0;
  const abertura = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function mudarZoom(z) { zoom = limitar(z, 0.3, 2); $('zoom').value = Math.round(zoom * 100); ajustes(); try { localStorage.setItem('exp-zoom', $('zoom').value); } catch {} }
  for (const el of [$('direcional'), mapa]) {
    const centro = el !== mapa;
    el.addEventListener('pointerdown', e => {
      if (!dentro) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      if (!centro) { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) { if (dedos.has(dedo)) soltar(); pinca = abertura() / zoom; return; } }
      if (dedo !== null) return;
      dedo = e.pointerId; inicio = performance.now();
      const r = el.getBoundingClientRect();
      ox = centro ? r.x + r.width / 2 : e.clientX; oy = centro ? r.y + r.height / 2 : e.clientY;
      arrastar(e);
    });
    el.addEventListener('pointermove', e => {
      if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 2 && pinca) mudarZoom(abertura() / pinca); else arrastar(e);
    });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, e => {
      dedos.delete(e.pointerId); if (dedos.size < 2) pinca = 0;
      if (e.pointerId !== dedo) return;
      if (!centro && ev === 'pointerup' && performance.now() - inicio < 280 && Math.hypot(e.clientX - ox, e.clientY - oy) < 9) {
        const x = (e.clientX - vw / 2) / cam.esc + cam.x, y = (e.clientY - vh / 2) / cam.esc + cam.y;
        const perto = IDS.map(i => [Math.hypot(exp.mundo[i].x - x, exp.mundo[i].y - y), i]).sort((a, b) => a[0] - b[0])[0];
        if (perto[0] < 60) escolher(perto[1]);
      }
      soltar();
    });
  }
  mapa.addEventListener('wheel', e => { e.preventDefault(); mudarZoom(zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });

  const botao = (id, f) => $(id).addEventListener('click', () => { f(); if ($(id).matches(':not(:focus-visible)')) $(id).blur(); });
  botao('prever', prever_); botao('apagar', apagar); botao('parar', parar); botao('trocar', mudar);
  botao('voltar', voltar); botao('acelerar', acelerar); botao('todos', todos); botao('fx', contas); botao('zerar', zerar); botao('explodir', bomba); botao('tela', telaCheia);
  if (!document.fullscreenEnabled) $('tela').hidden = true;
  botao('visao', () => { trocada = !trocada; quebra = null; });
  botao('reiniciar', () => { novo(); $('ajustes').open = false; });
  botao('entrar', () => { $('entrada').hidden = true; novo(); dentro = true; });
  function ajustes() { $('duracaoV').textContent = num('duracao') + ' s'; $('paradaV').textContent = num('parada') + ' s'; $('alcanceV').textContent = num('alcance') + ' s'; $('zoomV').textContent = num('zoom') + '%'; }
  for (const id of ['duracao', 'parada', 'alcance', 'regra', 'zoom']) {
    try { $(id).value = localStorage.getItem('exp-' + id) ?? $(id).value; } catch {}
    $(id).addEventListener('input', () => { ajustes(); exp.regra = $('regra').value; exp.alcance = num('alcance'); zoom = num('zoom') / 100; try { localStorage.setItem('exp-' + id, $(id).value); } catch {} });
  }
  ajustes(); zoom = num('zoom') / 100;

  // ---------- tela ----------
  function ajeitar() {
    if (!exp) return;
    const { W, H } = exp.mundo, r = document.documentElement;
    vw = r.clientWidth; vh = r.clientHeight;
    const q = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3e6 / (vw * vh)));
    for (const cv of [mapa, camada]) { cv.width = Math.round(vw * q); cv.height = Math.round(vh * q); }
    const l = vw < 600 || vh < 520 ? 84 : 132, k = Math.min(devicePixelRatio || 1, 2);
    mini.style.width = l + 'px'; mini.style.height = l * H / W + 'px'; mini.width = l * k; mini.height = Math.round(l * H / W * k);
  }
  // A câmera segue quem está sendo controlado, sem sair muito do mapa.
  function filmar(dt) {
    const { W, H } = exp.mundo, id = controlado(exp), s = id === 'jogador' && exp.real ? exp.real : exp.mundo[id];
    cam.esc = Math.max(limitar(Math.sqrt(vw * vh) / 1000, 0.55, 1.3) * zoom, Math.min((vw - 24) / W, (vh - 24) / H));
    const faixa = (v, T, tela, a, b) => { const m = tela / 2 / cam.esc, i = m - a / cam.esc, f = T - m + b / cam.esc; return i > f ? (i + f) / 2 : limitar(v, i, f); };
    const baixo = vh < 520 ? 24 : 185, x = faixa(s.x, W, vw, 24, 24), y = faixa(s.y + (baixo - 24) / 4 / cam.esc, H, vh, vh < 520 ? 24 : 135, baixo), k = dt ? 1 - Math.exp(-7 * dt) : 1;
    cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  }
  const ro = new ResizeObserver(ajeitar); ro.observe(document.documentElement);

  // `grande`: os efeitos de passagem não aparecem na miniatura.
  function minhaVisao(c, w, grande) {
    const { W, H } = w, real = exp.real, parado = exp.parado > 0, L = livres(exp), cs = exp.conflitos, visao = visaoAtiva(exp);
    const soltos = parado ? L.filter(i => i !== 'jogador') : [], fase = Math.floor(cena * (calmo ? 0.5 : 2.5));
    desenharMundo(c, w, { ...jeito(), apagado: !!real, fora: real ? ['jogador', ...soltos] : soltos, noChao() {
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
    for (const id of soltos) { desenharStand(c, w[id], cena, { ...jeito() }); if (id === 'dio') ameaca(c, d.x, d.y, cena, 'ド'); }
    if (kcLivre) kc();
    for (const [id, cor] of [['dio', '#ffb400'], ['mandom', '#8a6fd6'], ['kq', '#ff4d9d']]) if (exp.carga[id] > 0) anelDeCarga(c, w[id], 1 - exp.carga[id], cor);
    if (cs.length) etiquetas(c, w);
    { const id = controlado(exp), s = id === 'jogador' && real ? real : w[id], y = s.y - s.r - 30 + (calmo ? 0 : Math.sin(cena * 5) * 3); c.fillStyle = TINTA; c.beginPath(); c.moveTo(s.x - 9, y); c.lineTo(s.x + 9, y); c.lineTo(s.x, y + 11); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fill(); }
    if (exp.fratura > 0) rachaduras(c, W, H, exp.fratura);
    if (grande) for (const f of efeitos) f.tipo === 'zero' ? voltarAoZero(c, w.ger.x, w.ger.y, f.t / DUR.zero) : explosao(c, f.x, f.y, f.t / DUR.bum);
  }
  const jeito = () => ({ ritmo: exp.ceu.ritmo, tv: tVis, zero: exp.ger.ativo, armada: !!exp.bomba });

  // O que fica por cima de tudo, em medidas de tela.
  function sobrepor(c) {
    if (acelerado(exp)) ceuCorrendo(c, vw, vh, exp.ceu.ritmo, faseCeu);
    if (volta) rebobinar(c, vw, vh, {}, volta.t / VOLTANDO);
    if (exp.fratura > 0 && !calmo) bugar(c, mapa, exp.fratura, cena);
    if (berro) grito(c, vw, vh, berro.txt, berro.t / 1.3);
    if (clarao > 0) { c.globalAlpha = clarao; c.fillStyle = '#fff'; c.fillRect(0, 0, vw, vh); c.globalAlpha = 1; }
  }
  // Os outros nunca veem o tempo apagado nem o parado: ficam no último instante que lembram.
  const visaoDosOutros = c => desenharMundo(c, exp.memoria || exp.mundo, exp.memoria ? {} : jeito());

  // Do lado de fora do mapa: rosa, céu, vazio ou, com os séculos, escuro.
  function fundo(c, l, a, real) {
    if (real) return vazio(c, l, a, cena, true);
    const velho = desgaste(exp.mundo.t);
    c.fillStyle = acelerado(exp) ? '#9fd8ff' : '#ff9ec4'; c.fillRect(0, 0, l, a);
    if (!velho) return;
    c.globalAlpha = Math.min(1, velho * 3); c.fillStyle = '#160b2b'; c.fillRect(0, 0, l, a);
    for (const [x, y, r] of estrelas) disco(c, x * l, y * a, r, '#ffe9f2');
    c.globalAlpha = 1;
  }
  const naCamera = (c, cv) => { const k = cv.width / vw * cam.esc; c.setTransform(k, 0, 0, k, cv.width / 2 - cam.x * k, cv.height / 2 - cam.y * k); };
  const naTela = (c, cv) => c.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0);
  function pintarTudo() {
    const w = exp.mundo, { W, H } = w;
    naTela(cm, mapa); fundo(cm, vw, vh, !trocada && exp.real); naCamera(cm, mapa);
    if (trocada) visaoDosOutros(cm); else minhaVisao(cm, w, true);
    if (volta && !trocada) rebobinar(cm, 0, 0, volta.trilha, volta.t / VOLTANDO);
    if (exp.outra && !trocada) {
      const o = exp.outra, j = o.mundo.jogador;
      ck.setTransform(1, 0, 0, 1, 0, 0); ck.clearRect(0, 0, camada.width, camada.height); naCamera(ck, camada);
      desenharMundo(ck, o.mundo, { soCoisas: true });
      ck.strokeStyle = '#ffb400'; ck.lineWidth = 6; ck.setLineDash([10, 9]); ck.beginPath(); ck.arc(j.x, j.y, j.r + 14, 0, TAU); ck.stroke(); ck.setLineDash([]);
      ck.font = '19px ' + FONTE; ck.textAlign = 'center'; ck.textBaseline = 'middle'; caixa(ck, j.x - 86, j.y + 42, 172, 30, 14, TINTA); ck.fillStyle = '#ffcf3d'; ck.fillText('outra realidade', j.x, j.y + 58);
      cm.setTransform(1, 0, 0, 1, 0, 0); cm.globalAlpha = 0.5 * Math.min(1, o.resta * 1.5); cm.drawImage(camada, 0, 0); cm.globalAlpha = 1;
    }
    naTela(cm, mapa);
    if (!trocada) sobrepor(cm);
    const k = mini.width / W; cn.setTransform(k, 0, 0, k, 0, 0); cn.fillStyle = '#ff9ec4'; cn.fillRect(0, 0, W, H);
    if (trocada) { if (exp.real) vazio(cn, W, H, cena, true); minhaVisao(cn, w, false); } else visaoDosOutros(cn);
  }

  const expoente = n => [...String(n)].map(x => '⁰¹²³⁴⁵⁶⁷⁸⁹'[x] ?? '⁻').join('');
  const grandeza = (x, d = 1) => { if (Math.abs(x) < 1e6) return x.toFixed(d).replace('.', ',').replace('-', '−'); if (!Number.isFinite(x)) return '∞'; const e = Math.floor(Math.log10(Math.abs(x))); return (x / 10 ** e).toFixed(1).replace('.', ',') + '·10' + expoente(e); };
  const dois = n => String(n).padStart(2, '0');
  function hora(t) {
    const d = Math.floor(t * 10 + 1e-6), s = Math.floor(d / 10);
    if (t < 3600) return `${dois(Math.floor(s / 60))}:${dois(s % 60)},${d % 10}`;
    if (t < 86400) return `${dois(Math.floor(s / 3600))}:${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`;
    if (t < 31557600) return Math.floor(t / 86400) + (t < 172800 ? ' dia' : ' dias');
    const a = t / 31557600; return a < 1e6 ? Math.floor(a).toLocaleString('pt-BR') + (a < 2 ? ' ano' : ' anos') : grandeza(a) + ' anos';
  }
  const virgula = n => n.toFixed(1).replace('.', ',');
  const por = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };

  const rotulo = (id, txt, ligado, preso) => { const b = $(id); por(b.querySelector('span'), txt); b.setAttribute('aria-pressed', !!ligado); b.disabled = !!preso; };
  const NOMES = { jogador: ['King Crimson', 'KC'], dio: ['The World', 'ZW'], mandom: ['Mandom', 'Mandom'], ceu: ['Made in Heaven', 'MiH'], ger: ['Requiem', 'GER'], kq: ['Killer Queen', 'KQ'] };
  const MOTIVOS = { impasse: 'o tempo apagado parou', contra: 'parar contra acelerar', origem: 'o poder veio antes do início', buraco: 'este tempo já foi apagado', eterno: 'zero contra início', laco: 'o laço não cabe no tempo' };

  function avisar() {
    const cs = exp.conflitos, v = visaoAtiva(exp), parado = exp.parado > 0;
    if (recado) return recado.txt;
    if ((exp.real || parado) && trocada) return 'Os outros não percebem nada';
    if (cs.length) return `Paradoxo ${Math.round(exp.fratura * 100)}%: ${MOTIVOS[cs[Math.floor(cena / 1.5) % cs.length]]}`;
    if (parado) return exp.real && exp.regra !== 'dio' ? 'Tempo parado dentro do tempo apagado' : `Tempo parado, volta em ${virgula(exp.parado)} s`;
    if (exp.real) return `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    if (acelerado(exp)) return `O mundo corre a ×${grandeza(exp.ceu.ritmo)}`;
    if (v && exp.ger.ativo) return 'O futuro existe, mas nunca chega';
    if (exp.bomba) return `Explode de novo em ${virgula(Math.max(0, exp.bomba.t - exp.mundo.t))} s (volta ${exp.loops})`;
    if (v?.refeita) return 'Visão de um passado desfeito: vai acontecer';
    if (v?.impacto && !v.impacto.feito) return `Golpe certo em ${virgula(Math.max(0, v.impacto.t - exp.mundo.t))} s`;
    if (v) return `A visão se cumpre em ${virgula(Math.max(0, v.T - exp.mundo.t))} s`;
    if (exp.fratura > 0) return `Realidade se recompondo: ${Math.round((1 - exp.fratura) * 100)}%`;
    return '';
  }

  function contar() {
    const m = medir(exp), n = grandeza, l = [], base = [
      ['Energia cinética', 'K = Σ ½·m·v²', n(m.K) + ' J'],
      ['Momento', 'p = |Σ m·v|', n(m.p) + ' kg·m/s'],
      ['Dessincronia dos relógios', 'σ(τ), τ = ∫ ritmo dt', n(m.sigma, 2) + ' s'],
    ];
    const v = visaoAtiva(exp);
    if (v && !v.refeita) l.push(['Puxão do destino', 'Δx·0,3·u⁶ por passo, u = ' + n(m.u, 2), n(m.desvio * 0.3 * m.u ** 6 * 100, 1) + ' cm']);
    if (exp.real) l.push(['Apagar, visto por fora', `v = Δx/Δt = ${n(m.desloc)} m / 0 s`, m.desloc > 0.05 ? '∞' : '0/0']);
    if (exp.parado > 0) l.push(['Impulso guardado no tempo parado', 'J = Σ m·|Δv|', n(m.guardado) + ' kg·m/s']);
    if (acelerado(exp)) {
      l.push(['Igual a viajar a', 'v = c·√(1 − 1/r²)', m.beta > 0.99999 ? '≈ 1 c' : n(m.beta, 5) + ' c']);
      if (exp.mundo.bolas.length) l.push(['Bola mais rápida', m.veloz > 3e8 ? 'v·r passou da luz (3·10⁸)' : 'v·r', n(m.veloz) + ' m/s'], ['Calor da bola', 'T = 293 + v²/(2·1000)', n(m.calor, 0) + ' K']);
      if (m.paredes < 1) l.push(['Dano na cerca', 'Σ ½·m·(v·r)² / 2 MJ', n(m.paredes * 100, 0) + '%']);
      if (m.g) l.push(['Trem na curva', 'a = (v·r)²/R, solta em 40 g', n(m.g) + ' g']);
      l.push(['Aceleração', 'r = 2^(t/1,6 s)', '×' + n(m.gama)]);
    }
    if (exp.ger.ativo && v) l.push(['Passo rumo ao futuro', 'ritmo do KC = 1 − u', '×' + n(1 - m.u, 2)]);
    if (exp.bomba) l.push(['Laço da bomba', 'período = hora da explosão', n(exp.bomba.t) + ' s']);
    if (exp.eterno) l.push(['Vaivém', 'período × 0,8 a cada volta', n(exp.eterno.periodo, 2) + ' s']);
    if (exp.recargaVoltar > 0) l.push(['Energia surgida ao voltar', 'ΔK = K(t−6) − K(t)', n(m.deltaK) + ' J']);
    if (m.taxa) l.push(['Rachadura', `dF/dt = mín(0,3; 0,21·${exp.conflitos.length})`, n(m.taxa, 2) + ' /s'], ['Colapso em', '(1 − F) / (dF/dt)', n((1 - exp.fratura) / m.taxa) + ' s']);
    // O que está acontecendo vem primeiro; no celular só cabem as 5 primeiras.
    l.reverse().push(...base); if (innerWidth < 1000 || innerHeight < 640) l.length = Math.min(l.length, 5);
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
      const txt = hora(t), h = [...txt].map((x, i) => /\d/.test(x) && acaso(Math.floor(cena * 8) * 11 + i) < bug * 0.8 ? '0123456789?∞'[Math.floor(acaso(cena + i) * 12)] : x);
      if (/[a·∞]/.test(txt)) $('relogio').textContent = h.join(''); else $('relogio').innerHTML = h.map(x => `<span${/[:,]/.test(x) ? ' class="p"' : ''}>${x}</span>`).join('');
      $('relogio').classList.toggle('longo', txt.length > 8);
      const ini = Math.max(0, t - 60), pc = v => limitar((v - ini) / 60 * 100, 0, 100).toFixed(2) + '%';
      const caixaDe = (a, b, cor) => `linear-gradient(${cor},${cor}) 0 0/0 0,`.replace('0 0/0 0', `${(+pc(a).slice(0, -1) / Math.max(0.01, 100 - Math.max(0.5, parseFloat(pc(b)) - parseFloat(pc(a)))) * 100).toFixed(2)}% 0/${Math.max(0.5, parseFloat(pc(b)) - parseFloat(pc(a))).toFixed(2)}% 100% no-repeat`);
      const cor = getComputedStyle(document.body).getPropertyValue('--papel');
      $('linha').style.background = exp.pausas.filter(p => p.em > ini).slice(-12).map(p => caixaDe(p.em, p.em, '#ffb400')).join('')
        + exp.cortes.filter(c => c.ate > ini).slice(-12).map(c => caixaDe(c.de, c.ate, '#d4123c')).join('') + `linear-gradient(90deg,${cor} ${pc(t)},#0002 ${pc(t)})`;
    }
    // Só aparece quem viveu um tempo diferente do dos outros.
    for (const k in exp.vivido) { por($('v-' + k), hora(exp.vivido[k])); if (k !== 'outros') $('v-' + k).parentNode.hidden = Math.abs(exp.vivido[k] - exp.vivido.outros) < 0.15; }
    const parado = exp.parado > 0, quem = controlado(exp), visto = !trocada, L = livres(exp), k = exp.carga;
    por($('aviso'), avisar());
    const cl = document.body.classList;
    cl.toggle('apagado', visto && !!exp.real && L.includes('jogador'));
    cl.toggle('parado', visto && parado && !(exp.real && L.includes('jogador')));
    cl.toggle('acelerado', visto && !exp.real && !parado && acelerado(exp));
    cl.toggle('bug', !calmo && bug > 0.15);
    rotulo('trocar', NOMES[quem][1], false, L.length < 2); $('trocar').className = quem; $('trocar').title = NOMES[quem][0];
    rotulo('zerar', exp.ger.ativo ? 'Soltar' : 'Zerar', exp.ger.ativo);
    rotulo('explodir', k.kq > 0 ? virgula(k.kq) + ' s' : exp.bomba ? 'Desarmar' : 'Explodir', exp.bomba);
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
    const w = exp.mundo, marcos = { trem: [w.carrinho.solto, 'O trem descarrilou: passou de 40 g'], cerca: [w.paredes.some(d => d >= 1), 'A cerca não aguentou os impactos'], ruina: [!w.fixos.length, 'Um século passou: só restou ruína'], bolas: [!w.bolas.length, 'Tudo que se movia foi embora'], chao: [w.t > 3e14, 'O próprio chão está se desfazendo'] };
    for (const k in marcos) { if (marcos[k][0] && !visto[k]) recado = { txt: marcos[k][1], t: 2.6 }; visto[k] = marcos[k][0]; }
    if (efeitos.length > 4) efeitos.splice(0, efeitos.length - 4);
    for (const v of exp.eventos.splice(0)) {
      const dizer = (txt, t = 2) => { recado = { txt, t }; };
      if (v.tipo === 'parou') { esfera = { ida: true, t: 0 }; berro = { txt: 'ザ・ワールド！', t: 0 }; }
      if (v.tipo === 'volta') { volta = calmo ? null : { t: 0, trilha: v.trilha }; historico = {}; dizer('6 segundos desfeitos, mas todos lembram'); }
      if (v.tipo === 'cedo') dizer('Ainda não há 6 segundos para voltar');
      if (v.tipo === 'copia') dizer('A visão se cumpriu com uma cópia');
      if (v.tipo === 'driblado') dizer('O golpe acertou só o destino');
      if (v.tipo === 'inutil') dizer('6 segundos já não fazem diferença');
      if (v.tipo === 'inalcancavel') { efeitos.push({ tipo: 'zero', t: 0 }); dizer('Aconteceu, mas em outra realidade'); }
      if (v.tipo === 'zerou') { efeitos.push({ tipo: 'zero', t: 0 }); historico = {}; quebra = esfera = null; dizer('A ação voltou ao zero'); }
      if (v.tipo === 'bombaApagada') dizer('A hora da explosão foi apagada', 3);
      if (v.tipo === 'explosao' && cena - ultimoBum > 1) { ultimoBum = cena; historico = {}; visto = {}; efeitos.push({ tipo: 'bum', t: 0, x: v.x, y: v.y }); berro = { txt: 'バイツァ・ダスト', t: 0 }; dizer('Tudo voltou ao início'); }
      if (v.tipo === 'colapso') { fotografar(); quebra = { ida: true, t: 0 }; efeitos = []; esfera = null; estava = estavaParado = false; berro = { txt: 'バキッ！', t: 0 }; dizer('A realidade quebrou e misturou os tempos', 3.5); }
    }
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      filmar(0); pintarTudo();
      const c = $('retrato').getContext('2d'); c.clearRect(0, 0, 440, 300);
      for (let i = 0; i < 12; i++) { c.fillStyle = '#ffd05c'; c.beginPath(); c.moveTo(220, 160); c.arc(220, 160, 400, i * TAU / 12, i * TAU / 12 + 0.26); c.fill(); }
      requiem(c, 220, 108, 38, 0, 0, cena, { zero: true }); mandom(c, 70, 112, 36, 0, 0, cena); killerQueen(c, 60, 214, 38, 0, 0, cena, { armada: true }); madeInHeaven(c, 372, 112, 36, 0, 0, cena, { ritmo: 1 + 20 * (0.5 - 0.5 * Math.cos(cena)) }); kingCrimson(c, 152, 190, 58, 0, 0, cena); theWorld(c, 290, 190, 58, 0, 0, cena); ameaca(c, 350, 226, cena);
      return;
    }
    if (berro && (berro.t += dt) > 1.3) berro = null;
    if (volta && (volta.t += dt) >= VOLTANDO) volta = null;
    efeitos = efeitos.filter(f => (f.t += dt) < DUR[f.tipo]);
    // Acima de ×24 as chamas e plantas passam a ser um borrão: o desenho não acompanha.
    tVis = exp.ceu.ritmo > 24 ? tVis + dt * 24 : exp.mundo.t;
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

    filmar(dt); pintarTudo();
    if (quebra && !trocada) {
      quebra.t += dt;
      const k = quebra.t / (quebra.ida ? QUEBRA : REMONTA), W = vw, H = vh;
      naTela(cm, mapa);
      if (!(k < 1)) quebra = null;
      else {
        if (!quebra.ida) { fotografar(); vazio(cm, W, H, cena); }
        estilhacar(cm, foto, W, H, quebra.ida ? k : 1 - k);
      }
    }
    painel();
  }
  let estava = false;

  // Se a página for atualizada com alguém dentro, o experimento continua de onde estava.
  function iniciar(d) {
    novo();
    if (d?.exp?.ger) { exp = d.exp; estava = !!exp.real; estavaParado = exp.parado > 0; dentro = true; $('entrada').hidden = true; ajeitar(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp: { ...exp, historia: [], passado: null, profecias: [], eventos: [], outra: null, eterno: null } } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
