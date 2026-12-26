{
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), mini = $('mini'), cm = mapa.getContext('2d'), cn = mini.getContext('2d');
  const foto = document.createElement('canvas'), cf = foto.getContext('2d');
  const QUEBRA = calmo ? 0 : 0.8, REMONTA = calmo ? 0 : 0.35, PARA = calmo ? 0 : 0.9, SOLTA = calmo ? 0 : 0.45, VOLTANDO = 0.9;
  const camada = document.createElement('canvas'), ck = camada.getContext('2d');
  const cam = { x: 0, y: 0, z: 0, tremor: 0, mexeu: -9 }, DUR = { zero: 1, bum: 1.1 };
  const teclas = new Set(), manche = { x: 0, y: 0 };
  // `rua`: controlar alguém que mora na cidade. Para essa pessoa, tempo apagado ou parado não existe.
  let exp, dentro = false, rua = false, numeros = [], dicas = {}, balao = null, segura = 0, sobra = 0, antes = 0, cena = 0;
  let esfera = null, berro = null, recado = null, volta = null, clarao = 0, faseCeu = 0, contaQuadros = 0, estavaParado = false;
  let efeitos = [], ultimoBum = -9, tVis = 0, zoom = 1, vw = 1, vh = 1, visto = {};
  try { Cena.iniciar($('palco')); } catch { $('teclas').textContent = $('toque').textContent = 'Este navegador não conseguiu abrir o 3D. Vale tentar em outro navegador ou aparelho.'; $('teclas').style.display = 'block'; $('toque').style.display = 'none'; $('entrar').hidden = true; }
  let quebra = null, pulaAte = 0, historico = {}, passos = 0, ultimaLinha = -1;

  // ---------- estado ----------
  function novo() {
    exp = criarExperimento(3440, 1920); exp.fatias = 30; balao = null; segura = 0; numeros = [];
    if (rua) virarGente();
    cam.x = exp.mundo.jogador.x; cam.y = exp.mundo.jogador.y; cam.z = 0;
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
    // Para a frente é para onde a câmera olha.
    const a = Cena.olho.giro, c = Math.cos(a), s = Math.sin(a); x /= n; y /= n;
    return { x: x * c + y * s, y: y * c - x * s, soco: teclas.has('KeyJ'), tiro: teclas.has('KeyK'), pulo: teclas.has('Space') || performance.now() < pulaAte };
  }
  // `pronta`: o quadro acabou de ser pintado, então a imagem ainda está lá.
  function fotografar(pronta) {
    if (!pronta) pintarTudo();
    foto.width = mapa.width; foto.height = mapa.height; if (Cena.tela) cf.drawImage(Cena.tela, 0, 0, foto.width, foto.height); cf.drawImage(mapa, 0, 0);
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
  // Pessoa mais perto de um ponto; `menos` deixa pular a atual.
  function virarGente(x = corpo(controlado(exp)).x, y = corpo(controlado(exp)).y, menos) {
    const l = gente(exp.mundo).filter(p => !p.copia && p.id !== menos).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    exp.npc = l[0]?.id || null;
  }
  const eu = () => exp.mundo.pessoas.find(p => p.id === exp.npc);
  let vez = 0;
  const mudar = () => { if (!dentro) return; if (!rua) return trocar(exp); const l = gente(exp.mundo).filter(p => !p.copia); if (l.length) exp.npc = l[(l.findIndex(p => p.id === exp.npc) + 1) % l.length].id; };
  const provocarAlgum = () => {
    if (!dentro) return;
    const p = rua ? eu() : corpo(controlado(exp)), l = IDS.filter(i => !(exp.mundo[i].morto > 0) && livres(exp).includes(i)).sort((a, b) => Math.hypot(exp.mundo[a].x - p.x, exp.mundo[a].y - p.y) - Math.hypot(exp.mundo[b].x - p.x, exp.mundo[b].y - p.y));
    if (l.length) provocar(exp, l[vez++ % Math.min(5, l.length)]);
  };
  const voltar = () => { if (dentro) prepararVoltar(exp); };
  const acelerar = () => { if (dentro) { alternarCeu(exp); if (exp.ceu.ativo) Som.tocar('acelerar'); } };
  const usar = (f, id) => () => { if (dentro) { f(exp); dica(id); } };
  // Na primeira vez, o poder se explica.
  const dica = id => { if (DICAS[id] && !dicas[id]) { dicas[id] = 1; recado = { txt: DICAS[id], t: 4.5 }; } };
  const olhar = () => { if (!dentro) return; rua = !rua; if (rua) virarGente(); else exp.npc = null; document.body.classList.toggle('npc', rua); numeros = []; recado = null; quebra = esfera = berro = volta = balao = null; estava = !!exp.real; estavaParado = exp.parado > 0; $('visao').setAttribute('aria-pressed', rua); };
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
  const NOVOS = { atravessar, vizinho: trazerVizinho, trem: alternarTrem, act4: atirarAct4, calamidade: alternarCalamidade, infinito: alternarInfinito, azul: lancarAzul, vermelho: lancarVermelho, roxo: lancarRoxo, vazio: abrirVazio };
  const TECLAS = Object.fromEntries([...'HMYLUIOPNZ'].map((k, i) => ['Key' + k, usar(Object.values(NOVOS)[i], Object.keys(NOVOS)[i])]));
  addEventListener('keydown', e => {
    if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || !dentro) return;
    if (/^(Space|Enter|Arrow|Key[WASDQECRFTXGBHJKLUIOPNVMYZ]|Digit[0-9])/.test(e.code)) {
      if (/Space|Enter/.test(e.code) && e.target.closest('summary,button')) return;
      e.preventDefault();
      teclas.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') pulaAte = performance.now() + 120;
      if (rua && !/Key[WASDJKVCXT]|Arrow|Space/.test(e.code)) return;
      if (rua && e.code === 'KeyT') return provocarAlgum();
      if (e.code === 'Enter') apagar();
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
  $('direcional').addEventListener('pointerdown', e => {
    if (!dentro || dedo !== null) return;
    const el = $('direcional'), q = el.getBoundingClientRect(); e.preventDefault(); el.setPointerCapture(e.pointerId);
    dedo = e.pointerId; ox = q.x + q.width / 2; oy = q.y + q.height / 2; arrastar(e);
  });
  $('direcional').addEventListener('pointermove', arrastar);
  for (const ev of ['pointerup', 'pointercancel']) $('direcional').addEventListener(ev, e => { if (e.pointerId === dedo) soltar(); });
  // Na cena: arrastar gira a câmera, tocar num Stand troca para ele, dois dedos dão zoom.
  const dedos = new Map(); let pinca = 0, inicio = 0, andou = 0;
  const abertura = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function mudarZoom(z) { zoom = limitar(z, 0.4, 2); $('zoom').value = Math.round(zoom * 100); ajustes(); try { localStorage.setItem('exp-zoom', $('zoom').value); } catch {} }
  mapa.addEventListener('pointerdown', e => {
    if (!dentro) return;
    e.preventDefault(); mapa.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); inicio = performance.now(); andou = 0;
    if (dedos.size === 2) { pinca = abertura() / zoom; andou = 99; }
  });
  mapa.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); andou += Math.hypot(dx, dy);
    if (dedos.size === 2 && pinca) return mudarZoom(abertura() / pinca);
    if (dedos.size > 1) return;
    Cena.olho.giro -= dx * 0.0065; Cena.olho.sobe = limitar(Cena.olho.sobe + dy * 0.005, 0.12, 1.45); cam.mexeu = cena;
  });
  for (const ev of ['pointerup', 'pointercancel']) mapa.addEventListener(ev, e => {
    if (!dedos.delete(e.pointerId)) return; if (dedos.size < 2) pinca = 0;
    if (ev !== 'pointerup' || performance.now() - inicio > 280 || andou > 9) return;
    const longe = o => { const p = Cena.projetar(o.x, o.y, (o.z || 0) + o.r); return p ? Math.hypot(p.x - e.clientX, p.y - e.clientY) : 1e9; };
    if (rua) { const p = gente(exp.mundo).filter(q => !q.copia).map(q => [longe(q), q.id]).sort((a, b) => a[0] - b[0])[0]; if (p && p[0] < 45) exp.npc = p[1]; return; }
    const perto = IDS.filter(i => i !== controlado(exp)).map(i => [longe(corpo(i)), i]).sort((a, b) => a[0] - b[0])[0];
    if (perto[0] < 50) escolher(perto[1]);
  });
  mapa.addEventListener('wheel', e => { e.preventDefault(); mudarZoom(zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });

  const botao = (id, f) => $(id).addEventListener('click', () => { f(); if ($(id).matches(':not(:focus-visible)')) $(id).blur(); });
  botao('prever', prever_); botao('apagar', apagar); botao('parar', parar); botao('trocar', mudar);
  botao('voltar', voltar); botao('acelerar', acelerar); botao('todos', todos); botao('fx', contas); botao('zerar', zerar); botao('explodir', bomba); botao('tela', telaCheia);
  if (!document.fullscreenEnabled) $('tela').hidden = true;
  botao('visao', olhar); for (const id in NOVOS) botao(id, usar(NOVOS[id], id));
  botao('provocar', provocarAlgum);
  for (const [id, tecla] of [['soco', 'KeyJ'], ['tiro', 'KeyK'], ['pular', 'Space']]) { // segurar repete
    const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); teclas.add(tecla); if (tecla === 'Space') pulaAte = performance.now() + 120; });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => teclas.delete(tecla));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const guia = () => { $('guia').hidden = !$('guia').hidden; $('ajustes').open = false; };
  for (const id of ['ajuda', 'ajuda2', 'fecharGuia']) botao(id, guia);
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
    const q = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (vw * vh)));
    Cena.ajustar(vw, vh, q);
    for (const cv of [mapa, camada]) { cv.width = Math.round(vw * q); cv.height = Math.round(vh * q); }
    const l = vw < 600 || vh < 520 ? 84 : 132, k = Math.min(devicePixelRatio || 1, 2);
    mini.style.width = l + 'px'; mini.style.height = l * H / W + 'px'; mini.width = l * k; mini.height = Math.round(l * H / W * k);
  }
  // Onde está cada um: o King Crimson fora do tempo e o D4C em outra dimensão não estão no mundo.
  const corpo = id => id === 'jogador' && exp.real ? exp.real : id === 'd4c' && exp.paralelo && !rua ? exp.paralelo.mundo.d4c : exp.mundo[id];
  const outraDimensao = () => !rua && exp.paralelo && controlado(exp) === 'd4c' ? exp.paralelo : null;
  // A câmera segue quem está sendo controlado. Ela nunca congela: se a pessoa pulou de lugar, a câmera pula junto.
  function filmar(dt) {
    const s = rua && eu() || corpo(controlado(exp)), k = dt ? 1 - Math.exp(-(rua ? 6 : 9) * dt) : 1, o = Cena.olho;
    const longe = Math.hypot(s.x - cam.x, s.y - cam.y), q = longe > 900 ? Math.max(k, 0.2) : k;
    cam.x += (s.x - cam.x) * q; cam.y += (s.y - cam.y) * q; cam.z += ((s.z || 0) - cam.z) * (1 - Math.exp(-6 * dt) || 1);
    // Sem ninguém mexendo nela, vira devagar para onde se anda.
    const v = Math.hypot(s.vx, s.vy);
    if (dentro && v > 90 && !(s.tonto > 0) && cena - cam.mexeu > 1.6 && (manche.x || manche.y || teclas.size)) { const a = Math.atan2(-s.vx, -s.vy) - o.giro; o.giro += Math.sin(a) * Math.max(0, 0.6 + 0.4 * Math.cos(a)) * 0.7 * dt; }
    if (!dentro) { o.giro = Math.sin(cena * 0.12) * 0.7; o.sobe = 0.6; }
    cam.tremor = Math.max(0, cam.tremor - dt * 2.2); const t = calmo ? 0 : cam.tremor * cam.tremor * 26;
    Cena.filmar(cam.x + Math.sin(cena * 61) * t, cam.y + Math.sin(cena * 73) * t, cam.z, zoom);
  }
  const ro = new ResizeObserver(ajeitar); ro.observe(document.documentElement);

  // Desenha por cima da cena, no lugar da tela onde o ponto do mundo aparece.
  const em = (o, alto, f, min = 0.5, max = 1.5) => { const p = Cena.projetar(o.x, o.y, (o.z || 0) + alto); if (!p || p.x < -200 || p.y < -200 || p.x > vw + 200 || p.y > vh + 200) return; cm.save(); cm.translate(p.x, p.y); const k = limitar(p.k, min, max); cm.scale(k, k); f(cm, k / p.k); cm.restore(); };
  const pontoDe = q => Array.isArray(q) ? Cena.projetar(q[0], q[1], (q[2] || 0) + 20) : Cena.projetar(q.x, q.y, (q.z || 0) + 20);
  const linhaDe = l => { let nova = true; cm.beginPath(); for (const q of l) { const p = pontoDe(q); if (!p) { nova = true; continue; } cm[nova ? 'moveTo' : 'lineTo'](p.x, p.y); nova = false; } cm.stroke(); };
  const etiqueta = (o, alto, txt, fundo, cor = '#fff') => em(o, alto, c => { c.font = '15px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = c.measureText(txt).width + 16; caixa(c, -l / 2, -12, l, 24, 10, fundo); c.fillStyle = cor; c.fillText(txt, 0, 1); }, 0.75, 1.2);

  // Aura do Epitaph: a visão selada, do instante atual até a hora dela. Azul se o passado dela foi desfeito.
  function aura(c, p, w) {
    c.lineCap = c.lineJoin = 'round'; const i = Math.max(0, Math.round((w.t - p.de) / DT));
    for (const [id, { r, i0, pontos }] of Object.entries(p.rastros)) {
      const a = Math.max(0, i - i0), n = pontos.length - 1; if (a >= n) continue;
      const u = pontos[n]; if (Math.hypot(u[0] - cam.x, u[1] - cam.y) > 1500) continue;
      const meu = id === 'jogador', cor = p.refeita ? '#0092c7' : meu ? '#ff2f7e' : id.startsWith('tiro') ? '#ff3b1f' : exp.real ? '#ffd9e6' : IDS.includes(id) ? '#d98200' : '#8a3cff', l = [];
      for (let k = a; k < n; k += 6) l.push(pontos[k]); l.push(u);
      c.strokeStyle = cor; c.globalAlpha = meu ? 0.85 : 0.55; c.lineWidth = meu ? 5 : 3; c.setLineDash([2, 9]); c.lineDashOffset = calmo ? 0 : -cena * 30; linhaDe(l); c.setLineDash([]);
      const bola = (q, alfa, fim) => { const s = Cena.projetar(q[0], q[1], (q[2] || 0) + r); if (!s) return; c.globalAlpha = alfa; disco(c, s.x, s.y, r * s.k * (fim ? 1.12 : 1), cor); if (fim) { c.globalAlpha = 0.95; c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, r * s.k * 1.12, 0, TAU); c.stroke(); } };
      for (let k = Math.ceil((a + i0) / 45) * 45 - i0; k < n; k += 45) if (k >= 0) bola(pontos[k], 0.16);
      if (n + i0 >= p.n) bola(u, 0.22, true);
    }
    c.globalAlpha = 1;
    if (p.impacto && !p.impacto.feito) em(p.impacto, 22, c => { estrela(c, 0, 0, 25, '#fff', 0.2); estrela(c, 0, 0, 18, '#ff2f1f', 0.2); c.fillStyle = '#fff'; c.font = '20px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, 1); });
    const j = w.jogador, q = p.rastros.jogador?.pontos[i - (p.rastros.jogador?.i0 || 0)]; // fio até onde o destino a quer
    if (q && !p.refeita && j.solido && Math.hypot(q[0] - j.x, q[1] - j.y) > 14) { c.strokeStyle = '#ff2f7e'; c.lineWidth = 4; linhaDe([j, ...Array.from({ length: 8 }, (_, k) => { const u = (k + 1) / 9, s = k % 2 ? 7 : -7; return [j.x + (q[0] - j.x) * u + s, j.y + (q[1] - j.y) * u - s, (j.z || 0) * (1 - u) + (q[2] || 0) * u]; }), q]); }
  }
  function rastros(c, hist, cor, corte = 1) {
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = cor;
    for (const [id, { r, pontos }] of Object.entries(hist)) {
      if (id === 'jogador' && corte === 1) continue;
      const l = corte === 1 ? pontos : pontos.slice(0, Math.max(1, Math.floor(corte * pontos.length)));
      c.lineWidth = 4; linhaDe(l); const f = l[l.length - 1], s = f && Cena.projetar(f.x, f.y, (f.z || 0) + r); if (s) disco(c, s.x, s.y, r * s.k * 0.8, cor + '55');
    }
  }
  function seta(o) { em(o, o.r * 2 + 40 + (calmo ? 0 : Math.sin(cena * 5) * 3), c => { c.fillStyle = TINTA; c.beginPath(); c.moveTo(-9, -6); c.lineTo(9, -6); c.lineTo(0, 6); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fill(); }, 0.8); }

  const TINTAS = ['#ffb8dc', '#a9f0da', '#b8c6ff'];
  function porCima(c, w) {
    const dim = outraDimensao(), real = !dim && exp.real, parado = exp.parado > 0, L = livres(exp), cs = exp.conflitos, meu = rua ? exp.npc : controlado(exp), visao = !rua && !dim && visaoAtiva(exp);
    if (!rua && real) { c.globalAlpha = 0.55; rastros(c, historico, '#ff8fb0'); c.globalAlpha = 1; }
    if (visao) aura(c, visao, w);
    for (const s of [...IDS.map(i => w[i]), ...w.pessoas]) if (s.morto > 0 && !s.longe) em(s, s.r, c => alma(c, { ...s, x: 0, y: 0 }, cena), 0.7);
    for (const s of vivos(w)) if ((s.hp < (s.pelo !== undefined ? VIDA_GENTE : VIDA) || s.id === meu) && !(real && s.id === 'jogador')) em(s, s.r * 2 + 16, c => barra(c, { ...s, x: 0, y: -s.r - 11 }, s.id === meu), 0.55, 1.1);
    for (const s of [...stands(w), ...w.pessoas, ...w.bolas]) if (s.copia) em(s, s.r, c => { c.strokeStyle = s.paralela ? '#ff4fb0' : '#00b4e6'; c.lineWidth = 3; c.setLineDash([4, 6]); c.beginPath(); c.arc(0, 0, s.r + 9, 0, TAU); c.stroke(); c.setLineDash([]); }, 0.3, 3);
    if (!rua) {
      const u = w.wou;
      for (const p of vivos(w)) if (p.azar > 0.08) {
        if (u.ativo && p.azar > 0.15) {
          c.strokeStyle = '#3a2566'; c.lineWidth = 3; c.setLineDash([3, 9]); c.globalAlpha = p.azar * 0.8; linhaDe([p, u]); c.setLineDash([]);
          c.strokeStyle = '#ff2f4f'; c.lineWidth = 5; for (const o of [...veiculos(w), ...w.bolas, ...w.tiros, ...w.cacos]) if (o.praga === p.id && Math.hypot(o.vx, o.vy) > 130) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d > 620 || d < 60) continue; const k = 70 / d; linhaDe([o, [o.x + (p.x - o.x) * k, o.y + (p.y - o.y) * k, (o.z || 0) + ((p.z || 0) - (o.z || 0)) * k]]); } c.globalAlpha = 1;
        }
        em(p, p.r * 2 + 44, c => { disco(c, 0, 0, 15, '#3a2566'); c.strokeStyle = '#ff3b5c'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 15, -1.57, -1.57 + TAU * p.azar); c.stroke(); c.fillStyle = '#fff'; c.font = '16px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('厄', 0, 1); }, 0.7);
      }
      if (real) { em(w.jogador, w.jogador.r, c => { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 7]); c.beginPath(); c.arc(0, 0, 29, 0, TAU); c.stroke(); c.setLineDash([]); }, 0.3, 3); etiqueta(w.jogador, -14, 'destino', '#4a0a20'); if (L.includes('jogador')) em(exp.real, 30, c => ameaca(c, 0, 0, cena)); }
      if (parado && L.includes('dio') && !(w.dio.morto > 0)) em(w.dio, 30, c => ameaca(c, 0, 0, cena, 'ド'));
      if (!dim) for (const [id, cor] of [['dio', '#ffb400'], ['mandom', '#8a6fd6'], ['kq', '#ff4d9d']]) if (exp.carga[id] > 0) em(w[id], 22, c => anelDeCarga(c, { x: 0, y: 0, r: 22 }, 1 - exp.carga[id], cor), 0.6, 2);
      if (cs.length) for (const o of moveis(w)) if (o.mult !== undefined && !o.id.startsWith('tiro')) etiqueta(o, o.r * 2 + 24, '×' + String(Math.round(o.mult * 10) / 10).replace('.', ',').replace('-', '−'), o.mult === 0 ? '#5a66b8' : o.mult < 0 ? '#0092c7' : o.mult > 1 ? '#d9660b' : '#d4123c');
      if (exp.outra) { const o = exp.outra.mundo; c.globalAlpha = 0.7 * Math.min(1, exp.outra.resta * 1.5); for (const s of stands(o)) em(s, s.r, c => { disco(c, 0, 0, s.r, COR_DE[s.copia || s.id] + '99'); c.strokeStyle = '#ffb400'; c.lineWidth = 4; c.setLineDash([8, 7]); c.beginPath(); c.arc(0, 0, s.r + 7, 0, TAU); c.stroke(); c.setLineDash([]); }, 0.3, 3); etiqueta(o.jogador, -20, 'outra realidade', TINTA, '#ffcf3d'); c.globalAlpha = 1; }
      for (const f of efeitos) if (f.tipo === 'zero') em(w.ger, 22, c => voltarAoZero(c, 0, 0, f.t / DUR.zero), 0.6);
      if (volta) { c.globalAlpha = 0.8 * (1 - volta.t / VOLTANDO); rastros(c, volta.trilha, '#ffffff', Math.min(0.999, volta.t / VOLTANDO * 1.5)); c.globalAlpha = 1; }
    }
    const s = rua ? eu() : corpo(controlado(exp)); if (s && !(s.morto > 0) && !balao) seta(s);
    if (rua && balao && s) em(s, s.r * 2 + 40, c => {
      const k = calmo ? 1 : Math.min(1, balao.t * 9); c.scale(k, k); c.font = '22px ' + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle';
      const l = c.measureText(balao.txt).width + 30; caixa(c, -l / 2 - 3, -25, l + 6, 44, 21, TINTA); caixa(c, -l / 2, -22, l, 38, 18, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-7, 14); c.lineTo(7, 14); c.lineTo(0, 25); c.fill(); c.fillStyle = '#d4123c'; c.fillText(balao.txt, 0, -2);
    }, 0.8, 1.3);
    for (const q of numeros) { const k = q.t / 0.8; em(q, 62 + (calmo ? 10 : k * 40), c => { c.globalAlpha = 1 - k * k; c.font = `${q.n > 15 ? 30 : 21}px ` + FONTE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText(q.n, 0, 0); c.fillStyle = '#d4123c'; c.fillText(q.n, 0, 0); }, 0.7, 1.4); }
  }

  // O que fica por cima de tudo, em medidas de tela.
  function sobrepor(c) {
    if (acelerado(exp)) ceuCorrendo(c, vw, vh, exp.ceu.ritmo, faseCeu);
    if (volta) rebobinar(c, vw, vh, {}, volta.t / VOLTANDO);
    if (exp.fratura > 0 && !calmo) { ck.setTransform(1, 0, 0, 1, 0, 0); if (Cena.tela) ck.drawImage(Cena.tela, 0, 0, camada.width, camada.height); bugar(c, camada, exp.fratura, cena); }
    if (exp.fratura > 0) rachaduras(c, vw, vh, exp.fratura);
    if (berro) grito(c, vw, vh, berro.txt, berro.t / 1.3);
    if (clarao > 0) { c.globalAlpha = clarao; c.fillStyle = '#fff'; c.fillRect(0, 0, vw, vh); c.globalAlpha = 1; }
  }
  const naTela = (c, cv) => c.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0);
  let ultimaCena = 0;
  function pintarTudo() {
    const dim = outraDimensao(), w = dim ? dim.mundo : exp.mundo, { W } = w, parado = !rua && !dim && exp.parado > 0, d = exp.mundo.dio, e = !rua && !dim && esfera;
    const k = e ? Math.min(1, e.t / (e.ida ? PARA : SOLTA)) : 0, r = e ? 4600 * (e.ida ? k * k : 1 - k) : 1e7, bum = !rua && efeitos.find(f => f.tipo === 'bum'), dt = Math.min(0.1, Math.max(0, cena - ultimaCena)); ultimaCena = cena;
    const calor = acelerado(exp) && w.bolas.length ? limitar((Math.hypot(w.bolas[0].vx, w.bolas[0].vy) * exp.ceu.ritmo / 100 - 60) / 1200, 0, 1) : 0;
    Cena.pintar(w, { tv: dim ? w.t : tVis, t: cena, dt, apagado: !rua && !dim && !!exp.real, real: !rua && !dim && exp.real, soltos: parado || e ? [...livres(exp).filter(i => i !== 'jogador' && parado), 'dio'] : [],
      onda: parado || e ? { x: d.x, y: d.y, z: d.z, r } : null, racha: exp.conflitos.length && !rua ? 0.5 : 0, tinta: dim ? TINTAS[w.cor] : '#fff', poderes: !rua, zero: exp.ger.ativo, armada: !!exp.bomba, brasa: calor, bum: bum && { x: bum.x, y: bum.y, k: bum.t / DUR.bum } });
    naTela(cm, mapa); cm.clearRect(0, 0, vw, vh);
    if (dentro) porCima(cm, w);
    if (!rua) sobrepor(cm); else if (acelerado(exp)) ceuCorrendo(cm, vw, vh, exp.ceu.ritmo, faseCeu);
    if (contaMini++ % 3 === 0) {
      // Na visão do Stand, o quadrinho mostra o que os outros lembram: enquanto o tempo não volta, nada mudou.
      const k = mini.width / W; cn.setTransform(k, 0, 0, k, 0, 0);
      miniatura(cn, dim ? w : !rua && exp.memoria || w, rua ? exp.npc : controlado(exp), dim ? w.cor : undefined);
      const s = rua ? eu() : corpo(controlado(exp)), g = Cena.olho.giro; if (s) { cn.fillStyle = '#4a1d4f55'; cn.beginPath(); cn.moveTo(s.x, s.y); cn.arc(s.x, s.y, 520, -Math.PI / 2 - g - 0.42, -Math.PI / 2 - g + 0.42); cn.fill(); }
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

  const DONO = { atravessar: 'd4c', vizinho: 'd4c', trem: 'd4c', act4: 'tusk', calamidade: 'wou', infinito: 'gojo', azul: 'gojo', vermelho: 'gojo', roxo: 'gojo', vazio: 'gojo' };
  const ROTULO = { atravessar: 'Dimensão', vizinho: 'Outro eu', trem: 'Love Train', act4: 'ACT 4', calamidade: 'Calamidade', infinito: 'Infinito', azul: 'Azul', vermelho: 'Vermelho', roxo: 'Roxo', vazio: 'Vazio' };
  const TIRO = { jogador: 'Pedra', dio: 'Facas', mandom: 'Revólver', ceu: 'Faca', ger: 'Raio', kq: 'Bomba', d4c: 'Revólver', tusk: 'Unha', wou: 'Pedra', gojo: 'Energia' };
  const DICAS = {
    calamidade: 'Quem andar ou atirar na direção do Wonder of U junta azar, e o que estiver solto cai em cima',
    trem: 'Tudo que entra na luz sai na frente de outra pessoa', infinito: 'O caminho até o Gojo se divide sem fim: nada chega',
    azul: 'O espaço encolhe para este ponto. Vermelho em cima dele vira Roxo', vermelho: 'O espaço estica para longe, com o dobro da força do Azul',
    roxo: 'Azul e Vermelho no mesmo ponto: o que toca deixa de existir', vazio: 'Quem está dentro recebe informação sem fim e não consegue agir',
    act4: 'Rotação infinita: atravessa parede, luz, Infinito e tempo parado', vizinho: 'Se os dois iguais se tocarem, somem juntos',
  };
  const nomeDe = id => NOMES[id]?.[0] || (id === exp.npc ? 'Você' : 'Um morador');

  function avisar() {
    const cs = exp.conflitos, v = visaoAtiva(exp), parado = exp.parado > 0;
    if (recado) return recado.txt;
    const quem = rua ? eu() : corpo(controlado(exp));
    if (quem?.morto > 0) return `Renasce em ${virgula(quem.morto)} s`;
    if (rua) return acelerado(exp) ? 'As coisas estão rápidas demais' : '';
    if (outraDimensao()) return `Dimensão ${exp.dims}: aqui o tempo é outro`;
    if (cs.length) return `Paradoxo ${Math.round(exp.fratura * 100)}%: ${MOTIVOS[cs[Math.floor(cena / 1.5) % cs.length]]}`;
    if (parado) return exp.real && exp.regra !== 'dio' ? 'Tempo parado dentro do tempo apagado' : `Tempo parado, volta em ${virgula(exp.parado)} s`;
    if (exp.real) return `Tempo apagado, volta em ${virgula(exp.resta)} s`;
    if (quem?.vazio > 0) return 'Informação sem fim: impossível agir';
    if (quem?.azar > 0.35) return `Azar em ${Math.round(quem.azar * 100)}%: pare de perseguir o Wonder of U`;
    if (acelerado(exp)) return `O mundo corre a ×${grandeza(exp.ceu.ritmo)}`;
    if (v && exp.ger.ativo) return 'O futuro existe, mas nunca chega';
    if (exp.bomba) return `Explode de novo em ${virgula(Math.max(0, exp.bomba.t - exp.mundo.t))} s (volta ${exp.loops})`;
    if (v?.refeita) return 'Visão de um passado desfeito: vai acontecer';
    if (v?.impacto && !v.impacto.feito) return `Golpe certo em ${virgula(Math.max(0, v.impacto.t - exp.mundo.t))} s`;
    if (v) return `A visão se cumpre em ${virgula(Math.max(0, v.T - exp.mundo.t))} s`;
    if (exp.fratura > 0) return `Realidade se recompondo: ${Math.round((1 - exp.fratura) * 100)}%`;
    return '';
  }

  let golpe = null;
  function contar() {
    const m = medir(exp), n = grandeza, l = [], base = [
      ['Energia cinética', 'K = Σ ½·m·v²', n(m.K) + ' J'],
      ['Energia da altura', 'U = Σ m·g·h, g = 9,8 m/s²', n(m.U) + ' J'],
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
    if (m.desviados) l.push(['Golpes que o Love Train desviou', 'saem com a mesma velocidade', String(m.desviados)]);
    if (exp.mundo.campos.some(f => f.tipo === 'azul')) l.push(['Azul: o espaço corre a', 'u = −5,2·(1 − d/4,2) m/s', '−5,2 m/s']);
    if (exp.mundo.campos.some(f => f.tipo === 'vermelho')) l.push(['Vermelho: o espaço corre a', 'u = +10,4·(1 − d/3,3) m/s', '+10,4 m/s']);
    if (golpe) l.push([`Último golpe: ${golpe.quem}`, 'dano = 0,6·(½·μ·v² − 2,5 J)', golpe.n + ' = ' + n(golpe.n / 0.6 + 2.5) + ' J']);
    const eu3 = rua ? eu() : corpo(controlado(exp)); if (eu3?.ar && eu3.z > 5) l.push(['Altura', 'z = z₀ + v·t − g·t²/2', n(eu3.z / 100, 2) + ' m']);
    if (m.predios) l.push(['Blocos que saíram do lugar', 'quebram com ½·m·v² > 90 J', String(m.predios)]);
    if (m.azar !== null) l.push(['Maior azar', '∫ v·cosθ·f(d) dt, puxa com a = 19·azar² m/s²', n(m.azar * 100, 0) + '%']);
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
    rotulo('trocar', rua ? 'Morador' : NOMES[quem][1], false, !rua && L.length < 2); $('trocar').className = rua ? 'morador' : quem; $('trocar').title = rua ? 'Trocar de morador' : NOMES[quem][0];
    rotulo('tiro', rua ? 'Chinelo' : TIRO[quem]);
    for (const id in DONO) { const falta = exp.espera[id] || 0; rotulo(id, falta > 0.95 ? Math.ceil(falta) + ' s' : ROTULO[id], id === 'atravessar' && exp.paralelo || id === 'infinito' && exp.mundo.gojo.infinito || id === 'calamidade' && exp.mundo.wou.ativo || id === 'trem' && exp.mundo.d4c.trem, falta > 0 || !L.includes(DONO[id])); }
    if (exp.paralelo) rotulo('atravessar', 'Voltar', true);
    rotulo('zerar', exp.ger.ativo ? 'Soltar' : 'Zerar', exp.ger.ativo);
    rotulo('explodir', k.kq > 0 ? virgula(k.kq) + ' s' : exp.bomba ? 'Desarmar' : 'Explodir', exp.bomba);
    rotulo('prever', 'Prever', exp.prevendo);
    rotulo('apagar', exp.real ? 'Encerrar' : 'Apagar', exp.real, !exp.real && exp.recarga > 0);
    rotulo('parar', k.dio > 0 ? virgula(k.dio) + ' s' : parado ? 'Soltar' : 'Parar', parado, !parado && (exp.recargaParar > 0 || k.dio > 0));
    rotulo('voltar', k.mandom > 0 ? virgula(k.mandom) + ' s' : exp.recargaVoltar > 0 ? Math.ceil(exp.recargaVoltar) + ' s' : 'Voltar 6 s', false, k.mandom > 0 || exp.recargaVoltar > 0);
    rotulo('acelerar', exp.ceu.ativo ? 'Frear' : 'Acelerar', exp.ceu.ativo);
    por($('visaoT'), rua ? 'Virar Stand' : 'Virar NPC');
    if (!$('contas').hidden && ++contaQuadros % 6 === 0) contar();
  }

  // O que aconteceu na simulação e merece efeito.
  function reagir() {
    const w = exp.mundo, marcos = { trem: [w.carrinho.solto, 'O bonde saiu do trilho'], cerca: [w.paredes.some(d => d >= 1), 'O muro da cidade não aguentou'], metade: [w.celulas.length && w.celulas.filter(q => q <= 0).length * 2 > w.celulas.length, 'Metade da cidade já caiu'], ruina: [!w.celulas.length, 'Um século passou: só restou ruína'], bolas: [!w.bolas.length, 'Tudo que se movia foi embora'], chao: [w.t > 3e14, 'O próprio chão está se desfazendo'] };
    for (const k in marcos) { if (marcos[k][0] && !visto[k] && !recado) recado = { txt: marcos[k][1], t: 2.6 }; visto[k] = marcos[k][0]; }
    if (efeitos.length > 4) efeitos.splice(0, efeitos.length - 4);
    ouvir(w);
    const SOM = { parou: 'parar', volta: 'voltar', zerou: 'zero', inalcancavel: 'zero', explosao: 'bomba', atravessou: 'dimensao', puxado: 'dimensao', colapso: 'calamidade', copia: 'vizinho' };
    for (const v of exp.eventos.splice(0)) {
      const dizer = (txt, t = 2) => { if (!rua) recado = { txt, t }; };
      if (SOM[v.tipo] && !rua) Som.tocar(SOM[v.tipo], { livre: true });
      if (rua) { if (v.tipo === 'volta') falar('De novo?!');  continue; }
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

  const falar = txt => { balao = { txt, t: 0 }; };
  // Fatos do mundo que fazem barulho: mais baixo de longe, no lado certo da tela.
  function ouvir(w) {
    const dim = outraDimensao(), lista = (dim ? dim.mundo : w).fatos.splice(0); w.fatos.length = 0;
    for (const f of lista) {
      if (f.tipo === 'bomba' || f.tipo === 'aniquilar' || f.tipo === 'vermelho') cam.tremor = Math.max(cam.tremor, limitar(1.1 - Math.hypot(f.x - cam.x, f.y - cam.y) / 700, 0, 1));
      if (f.tipo === 'dano' && numeros.length < 24) { numeros.push({ x: f.x + (Math.random() - 0.5) * 22, y: f.y, z: f.z, n: f.n, t: 0 }); golpe = { n: f.n, quem: nomeDe(f.quem) }; }
      if (f.tipo === 'morreu') { const meu = rua ? exp.npc : controlado(exp); if (f.quem === meu || f.por === meu || !recado && NOMES[f.quem]) recado = { txt: f.por && f.por !== f.quem ? `${nomeDe(f.por)} derrotou ${f.quem === exp.npc ? 'você' : nomeDe(f.quem).replace('Um', 'um')}` : `${nomeDe(f.quem)} caiu`, t: 2 }; }
    }
    for (const f of lista.filter(f => f.tipo !== 'dano').slice(-6)) {
      const g = Cena.olho.giro, dx = ((f.x - cam.x) * Math.cos(g) - (f.y - cam.y) * Math.sin(g)) / 900, d = Math.hypot(f.x - cam.x, f.y - cam.y), forca = f.forca * limitar(1.15 - d / 1300, 0, 1);
      Som.tocar(f.tipo === 'girou' ? 'zero' : f.tipo, { forca: forca * (rua && f.tipo === 'infinito' ? 0 : 0.7), lado: dx * 1.6, vel: (0.92 + Math.random() * 0.16) * Math.min(1.8, exp.ceu.ritmo ** 0.12) });
      if (rua) continue;
      if (f.tipo === 'girou') recado = { txt: 'Rotação infinita: não para mais', t: 2 };
      if (f.tipo === 'aniquilar') recado = { txt: 'As duas versões se destruíram', t: 2 };
    }
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1); antes = agora; cena += dt;
    if (!dentro) {
      // Atrás da entrada a cidade quase não se vê: um quadro a cada quatro basta.
      if (espera++ % 4 === 0) { filmar(0); pintarTudo(); } else if (espera % 2) Cena.retrato($('retrato'), cena);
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
      if (rua && !eu()) virarGente(cam.x, cam.y);
      const tinha = exp.real, dir = direcao(), antes = rua && IDS.map(i => [exp.mundo[i].x, exp.mundo[i].y, exp.mundo[i].longe, exp.mundo[i].morto]), p0 = rua && { ...eu() };
      avancar(exp, dir);
      if (rua) {
        const n = saltar(exp, dir), p1 = eu(); // o tempo apagado ou parado inteiro cabe entre dois quadros
        const pulou = p1 && p0 && !(p0.morto > 0) && Math.hypot(p1.x - p0.x, p1.y - p0.y) > 70;
        if (pulou) { cam.x += p1.x - p0.x; cam.y += p1.y - p0.y; }
        const some = IDS.findIndex((i, k) => { const s = exp.mundo[i], [x, y, l, mt] = antes[k]; return !(mt > 0) && Math.hypot(cam.x - x, cam.y - y) < 700 && (s.longe && !l || Math.hypot(s.x - x, s.y - y) > 130); });
        if (pulou && n) falar('Como vim parar aqui?!');
        else if (some >= 0 && !exp.eventos.some(v => v.tipo === 'explosao')) { falar(['!?', 'Cadê?', 'Sumiu!'][Math.floor(cena) % 3]); Som.tocar('miau', { forca: 0.5 }); }
      }
      if (tinha && exp.real && (!(exp.parado > 0) || exp.conflitos.length) && passos++ % 6 === 0) for (const o of moveis(exp.mundo)) (historico[o.id] ||= { r: o.r, pontos: [] }).pontos.push({ x: o.x, y: o.y, z: o.z || 0 });
    }
    const apagado = !!exp.real;
    if (estava && !apagado) { quebra = { ida: false, t: 0 }; Som.tocar('devolver', { livre: true }); }
    estava = apagado;
    const parado = exp.parado > 0;
    if (estavaParado && !parado) { Som.tocar('soltar', { livre: true }); esfera = { ida: false, t: 0 }; berro = null; }
    estavaParado = parado;
    reagir();

    numeros = numeros.filter(q => (q.t += dt) < 0.8);
    if (balao && (balao.t += dt) > 1.5) balao = null;
    Som.ambiente({ ritmo: exp.ceu.ritmo, apagado, parado: parado && !exp.conflitos.length }, dt);
    filmar(dt); pintarTudo(); Cena.folego(dt);
    if (quebra && !rua) {
      quebra.t += dt;
      const k = quebra.t / (quebra.ida ? QUEBRA : REMONTA), W = vw, H = vh;
      naTela(cm, mapa);
      if (!(k < 1)) quebra = null;
      else {
        if (!quebra.ida) { fotografar(true); vazio(cm, W, H, cena); }
        estilhacar(cm, foto, W, H, quebra.ida ? k : 1 - k);
      }
    }
    painel();
  }
  let estava = false, espera = 0;

  // Se a página for atualizada com alguém dentro, o experimento continua de onde estava.
  function iniciar(d) {
    novo();
    if (d?.exp?.agenda && d.exp.mundo.celulas.length === 370) { exp = d.exp; rua = !!exp.npc; document.body.classList.toggle('npc', rua); estava = !!exp.real; estavaParado = exp.parado > 0; dentro = true; $('entrada').hidden = true; ajeitar(); }
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => dentro ? { exp: { ...exp, historia: [], passado: null, profecias: [], eventos: [], outra: null, eterno: null, sonho: null } } : {});
  if (hot?.ready) hot.ready(iniciar); else iniciar(hot?.data);
}
