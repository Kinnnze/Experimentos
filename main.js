{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35, PARA = calmo ? 0 : 0.9, SOLTA = calmo ? 0 : 0.45, VOLTANDO = 0.9;
  const camada = document.createElement('canvas'), ck = camada.getContext('2d'); // a outra realidade
  const cam = { x: 0, y: 0, esc: 1 }, DUR = { zero: 1, bum: 1.1 };
  const teclas = new Set(), manche = { x: 0, y: 0 };
  // `rua`: a visão de quem mora na cidade. Para eles, tempo apagado ou parado não existe.
  let exp, dentro = false, rua = false, testemunha = null, balao = null, segura = 0, sobra = 0, antes = 0, cena = 0;
  let esfera = null, berro = null, recado = null, volta = null, clarao = 0, faseCeu = 0, contaQuadros = 0, estavaParado = false;
  let efeitos = [], ultimoBum = -9, tVis = 0, zoom = 1, vw = 1, vh = 1, visto = {};
  let quebra = null, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    exp = criarExperimento(3440, 1920); exp.fatias = 30; testemunha = balao = null; segura = 0;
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
    if (apagarTempo(exp, direcao(), num('duracao'))) { if (!rua) Som.tocar('apagar', { livre: true }); historico = {}; passos = 0; quebra = { ida: true, t: 0 }; }
  }
  function parar() {
    if (!dentro) return;
    if (exp.parado > 0) return soltarTempo(exp);
    prepararParar(exp, num('parada'));
  }
  const mudar = () => { if (dentro) trocar(exp); };
  const voltar = () => { if (dentro) prepararVoltar(exp); };
  const acelerar = () => { if (dentro) { alternarCeu(exp); if (exp.ceu.ativo) Som.tocar('acelerar'); } };
  const usar = f => () => { if (dentro) f(exp); };
  const olhar = () => { rua = !rua; quebra = esfera = berro = volta = balao = null; estava = !!exp.real; estavaParado = exp.parado > 0; $('visao').setAttribute('aria-pressed', rua); };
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
  const NOVOS = { atravessar, vizinho: trazerVizinho, unha: atirarUnha, act4: atirarAct4, calamidade: alternarCalamidade, infinito: alternarInfinito, azul: lancarAzul, vermelho: lancarVermelho, roxo: lancarRoxo };
  const TECLAS = Object.fromEntries([...'HJKLUIOPN'].map((k, i) => ['Key' + k, usar(Object.values(NOVOS)[i])]));
  addEventListener('keydown', e => {
    if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Arrow|Key[WASDQECRFTXGBHJKLUIOPNV]|Digit[0-9])/.test(e.code)) {
      if (e.code === 'Space' && e.target.closest('summary,#reiniciar')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') apagar();
      if (e.code === 'KeyQ') prever_();
      const f = { KeyE: parar, KeyC: mudar, KeyR: voltar, KeyF: acelerar, KeyT: todos, KeyX: contas, KeyG: zerar, KeyB: bomba, KeyV: olhar, ...TECLAS }[e.code];
      f?.();
      if (e.code.startsWith('Digit')) escolher(IDS[(+e.code[5] + 9) % 10]);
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
  function mudarZoom(z) { zoom = limitar(z, 0.4, 2); $('zoom').value = Math.round(zoom * 100); ajustes(); try { localStorage.setItem('exp-zoom', $('zoom').value); } catch {} }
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
        const perto = IDS.map(i => [Math.hypot(corpo(i).x - x, corpo(i).y - y), i]).sort((a, b) => a[0] - b[0])[0];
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
  botao('visao', olhar); for (const id in NOVOS) botao(id, usar(NOVOS[id]));
  for (const id of ['tempo', 'espaco']) botao('aba-' + id, () => { document.body.classList.toggle('espaco', id === 'espaco'); for (const q of ['tempo', 'espaco']) $('aba-' + q).setAttribute('aria-pressed', q === id); });
  botao('reiniciar', () => { novo(); $('ajustes').open = false; });
  botao('entrar', () => { $('entrada').hidden = true; novo(); dentro = true; Som.ligar(); });
  addEventListener('pointerdown', () => { if (dentro) Som.ligar(); }, { once: true });
  function ajustes() { $('duracaoV').textContent = num('duracao') + ' s'; $('paradaV').textContent = num('parada') + ' s'; $('alcanceV').textContent = num('alcance') + ' s'; $('zoomV').textContent = num('zoom') + '%'; $('volumeV').textContent = num('volume') ? num('volume') + '%' : 'mudo'; Som.mudarVolume(num('volume') / 100); }
  for (const id of ['duracao', 'parada', 'alcance', 'regra', 'zoom', 'volume']) {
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
  // Onde está cada um: o King Crimson fora do tempo e o D4C em outra dimensão não estão no mundo.
  const corpo = id => id === 'jogador' && exp.real ? exp.real : id === 'd4c' && exp.paralelo && !rua ? exp.paralelo.mundo.d4c : exp.mundo[id];
  const outraDimensao = () => !rua && exp.paralelo && controlado(exp) === 'd4c' ? exp.paralelo : null;
  function acharTestemunha() {
    const s = exp.mundo[controlado(exp)], d = p => Math.hypot(p.x - s.x, p.y - s.y), l = exp.mundo.pessoas.filter(p => !p.copia).sort((a, b) => d(a) - d(b)), atual = l.find(p => p.id === testemunha);
    if (!l.length) return testemunha = null;
    if (!atual || !segura && d(atual) > 420 && d(l[0]) < d(atual) - 90) testemunha = l[0].id;
    return l.find(p => p.id === testemunha);
  }
  // A câmera segue quem está sendo controlado. Na rua, fica entre ele e quem está vendo:
  // se ele some e aparece longe, o olhar demora um instante para achar.
  function filmar(dt) {
    const { W, H } = exp.mundo, id = controlado(exp); let s = corpo(id);
    if (rua) {
      const p = acharTestemunha(); segura = Math.max(0, segura - dt);
      if (p && (s.longe || Math.hypot(p.x - s.x, p.y - s.y) < 520)) { const f = s.longe ? 1 : 0.32; s = { x: s.x + (p.x - s.x) * f, y: s.y + (p.y - s.y) * f }; }
    }
    cam.esc = Math.max(limitar(Math.sqrt(vw * vh) / 1000, 0.6, 1.25) * zoom, Math.min((vw - 24) / W, (vh - 24) / H));
    const faixa = (v, T, tela, a, b) => { const m = tela / 2 / cam.esc, i = m - a / cam.esc, f = T - m + b / cam.esc; return i > f ? (i + f) / 2 : limitar(v, i, f); };
    const baixo = vh < 520 ? 24 : 185, x = faixa(s.x, W, vw, 24, 24), y = faixa(s.y + (baixo - 24) / 4 / cam.esc, H, vh, vh < 520 ? 24 : 135, baixo), k = segura > 0 ? 0 : dt ? 1 - Math.exp(-(rua ? 5 : 7) * dt) : 1;
    cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  }
  const vista = () => { const a = vw / 2 / cam.esc, b = vh / 2 / cam.esc; return [cam.x - a, cam.y - b, cam.x + a, cam.y + b]; };
  const ro = new ResizeObserver(ajeitar); ro.observe(document.documentElement);

  function minhaVisao(c, w) {
    const dim = outraDimensao();
    if (dim) {
      desenharMundo(c, dim.mundo, { ...jeito(), ritmo: 1, tv: dim.mundo.t }); outraLuz(c, dim.mundo, dim.mundo.cor);
      const d = dim.mundo.d4c; seta(c, d); return;
    }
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
    const e = esfera, d = w.dio;
    if (e) (e.ida ? esferaParando : esferaVoltando)(c, W, H, d.x, d.y, Math.min(1, e.t / (e.ida ? PARA : SOLTA)));
    else if (parado) { if (cs.length) emCacos(c, W, H, fase, 0.5, () => semCor(c, W, H)); else semCor(c, W, H); }
    for (const id of soltos) { desenharStand(c, w[id], cena, { ...jeito() }); if (id === 'dio') ameaca(c, d.x, d.y, cena, 'ド'); }
    if (kcLivre) kc();
    for (const [id, cor] of [['dio', '#ffb400'], ['mandom', '#8a6fd6'], ['kq', '#ff4d9d']]) if (exp.carga[id] > 0) anelDeCarga(c, w[id], 1 - exp.carga[id], cor);
    desenharPoderes(c, w, cena);
    if (cs.length) etiquetas(c, w);
    vulto(c, w); seta(c, corpo(controlado(exp)));
    if (exp.fratura > 0) rachaduras(c, W, H, exp.fratura);
    for (const f of efeitos) f.tipo === 'zero' ? voltarAoZero(c, w.ger.x, w.ger.y, f.t / DUR.zero) : explosao(c, f.x, f.y, f.t / DUR.bum);
  }
  function seta(c, s) { const y = s.y - s.r - 34 + (calmo ? 0 : Math.sin(cena * 5) * 3); c.fillStyle = TINTA; c.beginPath(); c.moveTo(s.x - 9, y); c.lineTo(s.x + 9, y); c.lineTo(s.x, y + 11); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fill(); }
  // Quem está atrás de um prédio aparece como um vulto.
  function vulto(c, w) {
    const id = controlado(exp), s = corpo(id);
    if (s.longe || !(temPredio(w, s.x, s.y + 40) || temPredio(w, s.x, s.y + 80))) return;
    c.globalAlpha = 0.45; desenharStand(c, { ...s, id }, cena); c.globalAlpha = 1;
  }
  // A cidade como quem mora nela vê: sem aura, sem contagem, sem aviso.
  function visaoDaRua(c, w) {
    desenharMundo(c, w, { ...jeito(), zero: false, armada: false });
    vulto(c, w); const s = w[controlado(exp)]; if (!s.longe) seta(c, s);
    const p = w.pessoas.find(q => q.id === (balao ? balao.id : testemunha));
    if (!p) return;
    const y = p.y - p.r - 30;
    if (balao) {
      const k = calmo ? 1 : Math.min(1, balao.t * 9); c.save(); c.translate(p.x, y - 8); c.scale(k, k); c.font = '22px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle';
      const l = c.measureText(balao.txt).width + 30; caixa(c, -l / 2 - 3, -25, l + 6, 44, 21, TINTA); caixa(c, -l / 2, -22, l, 38, 18, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-7, 14); c.lineTo(7, 14); c.lineTo(0, 25); c.fill(); c.fillStyle = '#d4123c'; c.fillText(balao.txt, 0, -2); c.restore();
    } else { c.fillStyle = TINTA; c.beginPath(); c.moveTo(p.x - 17, y); c.quadraticCurveTo(p.x, y - 19, p.x + 17, y); c.quadraticCurveTo(p.x, y + 19, p.x - 17, y); c.fill(); disco(c, p.x, y, 7, '#fff'); disco(c, p.x, y, 4, '#2563c9'); }
  }
  const jeito = () => ({ vista: vista(), poderes: !rua, ritmo: exp.ceu.ritmo, tv: tVis, zero: exp.ger.ativo, armada: !!exp.bomba });

  // O que fica por cima de tudo, em medidas de tela.
  function sobrepor(c) {
    if (acelerado(exp)) ceuCorrendo(c, vw, vh, exp.ceu.ritmo, faseCeu);
    if (volta) rebobinar(c, vw, vh, {}, volta.t / VOLTANDO);
    if (exp.fratura > 0 && !calmo) bugar(c, mapa, exp.fratura, cena);
    if (berro) grito(c, vw, vh, berro.txt, berro.t / 1.3);
    if (clarao > 0) { c.globalAlpha = clarao; c.fillStyle = '#fff'; c.fillRect(0, 0, vw, vh); c.globalAlpha = 1; }
  }
  // Do lado de fora do mapa: rosa, céu, vazio ou, com os séculos, escuro.
  function fundo(c, l, a, real) {
    if (real) return vazio(c, l, a, cena, true);
    const velho = desgaste(exp.mundo.t);
    c.fillStyle = acelerado(exp) ? '#9fd8ff' : '#bfe9d2'; c.fillRect(0, 0, l, a);
    if (!velho) return;
    c.globalAlpha = Math.min(1, velho * 3); c.fillStyle = '#160b2b'; c.fillRect(0, 0, l, a);
    for (const [x, y, r] of estrelas) disco(c, x * l, y * a, r, '#ffe9f2');
    c.globalAlpha = 1;
  }
  const naCamera = (c, cv) => { const k = cv.width / vw * cam.esc; c.setTransform(k, 0, 0, k, cv.width / 2 - cam.x * k, cv.height / 2 - cam.y * k); };
  const naTela = (c, cv) => c.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0);
  function pintarTudo() {
    const w = exp.mundo, { W, H } = w;
    naTela(cm, mapa); fundo(cm, vw, vh, !rua && exp.real && !outraDimensao()); naCamera(cm, mapa);
    if (rua) visaoDaRua(cm, w); else minhaVisao(cm, w);
    if (volta && !rua) rebobinar(cm, 0, 0, volta.trilha, volta.t / VOLTANDO);
    if (exp.outra && !rua) {
      const o = exp.outra, j = o.mundo.jogador;
      ck.setTransform(1, 0, 0, 1, 0, 0); ck.clearRect(0, 0, camada.width, camada.height); naCamera(ck, camada);
      desenharMundo(ck, { ...o.mundo, celulas: [], fixos: [] }, { soCoisas: true, vista: vista() });
      ck.strokeStyle = '#ffb400'; ck.lineWidth = 6; ck.setLineDash([10, 9]); ck.beginPath(); ck.arc(j.x, j.y, j.r + 14, 0, TAU); ck.stroke(); ck.setLineDash([]);
      ck.font = '19px ' + FONTE; ck.textAlign = 'center'; ck.textBaseline = 'middle'; caixa(ck, j.x - 86, j.y + 42, 172, 30, 14, TINTA); ck.fillStyle = '#ffcf3d'; ck.fillText('outra realidade', j.x, j.y + 58);
      cm.setTransform(1, 0, 0, 1, 0, 0); cm.globalAlpha = 0.5 * Math.min(1, o.resta * 1.5); cm.drawImage(camada, 0, 0); cm.globalAlpha = 1;
    }
    naTela(cm, mapa);
    if (!rua) sobrepor(cm); else if (acelerado(exp)) ceuCorrendo(cm, vw, vh, exp.ceu.ritmo, faseCeu);
    if (contaMini++ % 3 === 0) {
      // Na visão do Stand, o quadrinho mostra o que os outros lembram: enquanto o tempo não volta, nada mudou.
      const k = mini.width / W, dim = outraDimensao(); cn.setTransform(k, 0, 0, k, 0, 0);
      miniatura(cn, dim ? dim.mundo : !rua && exp.memoria || w, controlado(exp), dim ? dim.mundo.cor : undefined);
    }
  }
  let contaMini = 0;

  const expoente = n => [...String(n)].map(x => '⁰¹²³⁴⁵⁶⁷⁸⁹'[x] ?? '⁻').join('');
  const grandeza = (x, d = 1) => { if (Math.abs(x) < 1e6) return x.toFixed(d).replace('.', ',').replace('-', '−'); if (!Number.isFinite(x)) return '∞'; const e = Math.floor(Math.log10(Math.abs(x))); return (x / 10 ** e).toFixed(1).replace('.', ',') + '·10' + expoente(e); };
  const grandeza2 = x => { const e = Math.floor(Math.log10(x)); return (x / 10 ** e).toFixed(1).replace('.', ',') + '·10' + expoente(e); };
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
  const NOMES = { jogador: ['King Crimson', 'KC'], dio: ['The World', 'ZW'], mandom: ['Mandom', 'Mandom'], ceu: ['Made in Heaven', 'MiH'], ger: ['Requiem', 'GER'], kq: ['Killer Queen', 'KQ'], d4c: ['D4C', 'D4C'], tusk: ['Tusk ACT 4', 'Tusk'], wou: ['Wonder of U', 'WoU'], gojo: ['Gojo', 'Gojo'] };
  const MOTIVOS = { impasse: 'o tempo apagado parou', contra: 'parar contra acelerar', origem: 'o poder veio antes do início', buraco: 'este tempo já foi apagado', eterno: 'zero contra início', laco: 'o laço não cabe no tempo', giro: 'giro infinito contra zero' };

  const DONO = { atravessar: 'd4c', vizinho: 'd4c', unha: 'tusk', act4: 'tusk', calamidade: 'wou', infinito: 'gojo', azul: 'gojo', vermelho: 'gojo', roxo: 'gojo' };
  const ROTULO = { atravessar: 'Dimensão', vizinho: 'Outro eu', unha: 'Unha', act4: 'ACT 4', calamidade: 'Calamidade', infinito: 'Infinito', azul: 'Azul', vermelho: 'Vermelho', roxo: 'Roxo' };

  function avisar() {
    const cs = exp.conflitos, v = visaoAtiva(exp), parado = exp.parado > 0;
    if (recado) return recado.txt;
    if (rua) return acelerado(exp) ? 'As coisas estão rápidas demais' : '';
    if (outraDimensao()) return `Dimensão ${exp.dims}: aqui o tempo é outro`;
    if (cs.length) return `Paradoxo ${Math.round(exp.fratura * 100)}%: ${MOTIVOS[cs[Math.floor(cena / 1.5) % cs.length]]}`;
    if (parado) return exp.real && exp.regra !== 'dio' ? 'Tempo parado dentro do tempo apagado' : `Tempo parado, volta em ${virgula(exp.parado)} s`;
    if (exp.real) return `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    if ([...veiculos(exp.mundo), ...exp.mundo.bolas, ...exp.mundo.tiros].some(o => o.praga && o.alvo === controlado(exp))) return 'Calamidade a caminho';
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
      if (m.paredes < 1) l.push(['Dano no muro', 'Σ ½·m·(v·r)² / 2 MJ', n(m.paredes * 100, 0) + '%']);
      if (m.g) l.push(['Bonde na curva', 'a = (v·r)²/R, solta em 40 g', n(m.g) + ' g']);
      l.push(['Aceleração', 'r = 2^(t/1,6 s)', '×' + n(m.gama)]);
    }
    if (m.aniquilada) l.push(['Energia da aniquilação', 'E = (m₁ + m₂)·c²', n(m.aniquilada * 9e16) + ' J']);
    if (m.predios) l.push(['Pedaços de prédio no chão', 'caem com ½·m·v² > 90 J', String(m.predios)]);
    if (m.azar !== null) l.push(['Maior azar', '∫ v·cosθ·f(d) dt', n(m.azar * 100, 0) + '%']);
    if (m.zeno) l.push(['Metades já andadas', 'log₂(D/g), sem última', n(m.zeno.metades)], ['Falta para tocar', 'g = g₀·e^(−s/D), D = 1,7 m', m.zeno.g < 0.01 ? grandeza2(m.zeno.g) + ' m' : n(m.zeno.g, 2) + ' m']);
    if (m.unha) l.push(['Curva da unha', 'R = s·2·ln φ/π (espiral áurea)', n(m.unha.R, 2) + ' m']);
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
    const parado = exp.parado > 0, quem = controlado(exp), visto = !rua, L = livres(exp), k = exp.carga;
    por($('aviso'), avisar());
    const cl = document.body.classList;
    cl.toggle('apagado', visto && !!exp.real && L.includes('jogador'));
    cl.toggle('parado', visto && parado && !(exp.real && L.includes('jogador')));
    cl.toggle('acelerado', visto && !exp.real && !parado && acelerado(exp));
    cl.toggle('bug', !calmo && bug > 0.15);
    rotulo('trocar', NOMES[quem][1], false, L.length < 2); $('trocar').className = quem; $('trocar').title = NOMES[quem][0];
    for (const id in DONO) { const falta = exp.espera[id] || 0; rotulo(id, falta > 0.95 ? Math.ceil(falta) + ' s' : ROTULO[id], id === 'atravessar' && exp.paralelo || id === 'infinito' && exp.mundo.gojo.infinito || id === 'calamidade' && exp.mundo.wou.ativo, falta > 0 || !L.includes(DONO[id])); }
    if (exp.paralelo) rotulo('atravessar', 'Voltar', true);
    rotulo('zerar', exp.ger.ativo ? 'Soltar' : 'Zerar', exp.ger.ativo);
    rotulo('explodir', k.kq > 0 ? virgula(k.kq) + ' s' : exp.bomba ? 'Desarmar' : 'Explodir', exp.bomba);
    rotulo('prever', 'Prever', exp.prevendo);
    rotulo('apagar', exp.real ? 'Encerrar' : 'Apagar', exp.real, !exp.real && exp.recarga > 0);
    rotulo('parar', k.dio > 0 ? virgula(k.dio) + ' s' : parado ? 'Soltar' : 'Parar', parado, !parado && (exp.recargaParar > 0 || k.dio > 0));
    rotulo('voltar', k.mandom > 0 ? virgula(k.mandom) + ' s' : exp.recargaVoltar > 0 ? Math.ceil(exp.recargaVoltar) + ' s' : 'Voltar 6 s', false, k.mandom > 0 || exp.recargaVoltar > 0);
    rotulo('acelerar', exp.ceu.ativo ? 'Frear' : 'Acelerar', exp.ceu.ativo);
    por($('visaoT'), rua ? 'Ver como Stand' : 'Ver da rua');
    if (!$('contas').hidden && ++contaQuadros % 6 === 0) contar();
  }

  // O que aconteceu na simulação e merece efeito.
  function reagir() {
    const w = exp.mundo, marcos = { trem: [w.carrinho.solto, 'O bonde saiu do trilho'], cerca: [w.paredes.some(d => d >= 1), 'O muro da cidade não aguentou'], metade: [w.celulas.length && w.celulas.filter(q => q <= 0).length * 2 > w.celulas.length, 'Metade da cidade já caiu'], ruina: [!w.celulas.length, 'Um século passou: só restou ruína'], bolas: [!w.bolas.length, 'Tudo que se movia foi embora'], chao: [w.t > 3e14, 'O próprio chão está se desfazendo'] };
    for (const k in marcos) { if (marcos[k][0] && !visto[k]) recado = { txt: marcos[k][1], t: 2.6 }; visto[k] = marcos[k][0]; }
    if (efeitos.length > 4) efeitos.splice(0, efeitos.length - 4);
    ouvir(w);
    const SOM = { parou: 'parar', volta: 'voltar', zerou: 'zero', inalcancavel: 'zero', explosao: 'bomba', atravessou: 'dimensao', puxado: 'dimensao', colapso: 'calamidade', copia: 'vizinho' };
    for (const v of exp.eventos.splice(0)) {
      const dizer = (txt, t = 2) => { if (!rua) recado = { txt, t }; };
      if (SOM[v.tipo] && !rua) Som.tocar(SOM[v.tipo], { livre: true });
      if (rua) { if (v.tipo === 'volta') falar('De novo?!'); continue; }
      if (v.tipo === 'colapso') Som.tocar('apagar', { livre: true });
      if (v.tipo === 'preso') dizer(`${NOMES[v.id][0]} não consegue agir agora`, 1.6);
      if (v.tipo === 'puxado') dizer('O ACT 4 atravessou a dimensão');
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

  const falar = txt => { balao = { txt, t: 0, id: testemunha }; segura = 0.7; };
  // Fatos do mundo que fazem barulho: mais baixo de longe, no lado certo da tela.
  function ouvir(w) {
    const dim = outraDimensao(), lista = (dim ? dim.mundo : w).fatos.splice(0); w.fatos.length = 0;
    for (const f of lista.slice(-6)) {
      const dx = (f.x - cam.x) * cam.esc / vw, d = Math.hypot(f.x - cam.x, f.y - cam.y), forca = f.forca * limitar(1.15 - d / 1300, 0, 1);
      Som.tocar(f.tipo === 'girou' ? 'zero' : f.tipo, { forca: forca * (rua && f.tipo === 'infinito' ? 0 : 0.8), lado: dx * 1.6, vel: (0.92 + Math.random() * 0.16) * Math.min(1.8, exp.ceu.ritmo ** 0.12) });
      if (rua) continue;
      if (f.tipo === 'girou') recado = { txt: 'Rotação infinita: não para mais', t: 2 };
      if (f.tipo === 'aniquilar') recado = { txt: 'As duas versões se destruíram', t: 2 };
    }
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      filmar(0); pintarTudo();
      const c = $('retrato').getContext('2d'); c.clearRect(0, 0, 440, 300);
      for (let i = 0; i < 12; i++) { c.fillStyle = '#ffd05c'; c.beginPath(); c.moveTo(220, 160); c.arc(220, 160, 400, i * TAU / 12, i * TAU / 12 + 0.26); c.fill(); }
[[mandom, 48, 84, 28], [requiem, 130, 74, 29, { zero: true }], [wonderOfU, 220, 88, 30, { calamidade: true }], [madeInHeaven, 310, 78, 28, { ritmo: 9 }], [d4c, 394, 98, 28], [killerQueen, 46, 218, 31, { armada: true }], [tusk, 396, 222, 31], [kingCrimson, 130, 196, 46], [theWorld, 222, 212, 46], [gojo, 314, 196, 44, { infinito: true }]].forEach(([f, x, y, r, o]) => f(c, x, y, r, 0, 0, cena, o));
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
      const tinha = exp.real, dir = direcao(), antes = rua && IDS.map(i => [exp.mundo[i].x, exp.mundo[i].y, exp.mundo[i].longe]);
      avancar(exp, dir);
      if (rua) {
        saltar(exp, dir); // o tempo apagado ou parado inteiro cabe entre dois quadros
        const some = IDS.findIndex((i, k) => { const s = exp.mundo[i], [x, y, l] = antes[k]; return Math.hypot(cam.x - x, cam.y - y) < 700 && (s.longe && !l || Math.hypot(s.x - x, s.y - y) > 130); });
        if (some >= 0 && !exp.eventos.some(v => v.tipo === 'explosao')) { falar(['!?', 'Cadê?', 'Sumiu!'][Math.floor(cena) % 3]); Som.tocar('miau', { forca: 0.5 }); }
      }
      if (tinha && exp.real && (!(exp.parado > 0) || exp.conflitos.length) && passos++ % 6 === 0) for (const o of moveis(exp.mundo)) (historico[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y });
    }
    const apagado = !!exp.real;
    if (estava && !apagado) { quebra = { ida: false, t: 0 }; Som.tocar('devolver', { livre: true }); }
    estava = apagado;
    const parado = exp.parado > 0;
    if (estavaParado && !parado) { Som.tocar('soltar', { livre: true }); esfera = { ida: false, t: 0 }; berro = null; }
    estavaParado = parado;
    reagir();

    if (balao && (balao.t += dt) > 1.5) balao = null;
    Som.ambiente({ ritmo: exp.ceu.ritmo, apagado, parado: parado && !exp.conflitos.length }, dt);
    filmar(dt); pintarTudo();
    if (quebra && !rua) {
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
    if (d?.exp?.espera) { exp = d.exp; estava = !!exp.real; estavaParado = exp.parado > 0; dentro = true; $('entrada').hidden = true; ajeitar(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp: { ...exp, historia: [], passado: null, profecias: [], eventos: [], outra: null, eterno: null, sonho: null } } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
