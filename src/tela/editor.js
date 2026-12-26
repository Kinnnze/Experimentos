// "Arrumar a tela": arrastar qualquer peça, mudar tamanho e opacidade de cada uma, esconder e restaurar.
// Guardado separado para deitado e em pé, em ajustes.v.pos[lado][peça].
import { PECAS, limpo } from './hud.js';

export function criarEditor(raiz, painel, { ajustes, hud }) {
  let sel = null, arr = null, px = null, py = null; // px, py: lugar do painel quando a pessoa o arrasta
  const ids = Object.keys(PECAS), copia = () => JSON.parse(JSON.stringify(ajustes.v.pos)), $ = s => painel.querySelector(s);
  function guardar(id, rec) { const p = copia(), l = hud.lado(); if (rec && Object.keys(rec).length) p[l][id] = rec; else delete p[l][id]; ajustes.mudar({ pos: p }); }
  const faixa = (d, n, a, b, v) => `<label class="faixa"><span>${n}</span><input type="range" min="${a}" max="${b}" step="5" value="${Math.round(v)}" ${d}><output>${Math.round(v)}%</output></label>`;
  const chave = (d, n, v) => `<label class="chave"><span>${n}</span><input type="checkbox" role="switch" ${d} ${v ? 'checked' : ''}><i></i></label>`;
  const bt = (a, n, c = '', x = '') => `<button type="button" data-e="${a}" class="${c}" ${x}><span>${n}</span></button>`;
  function escolher(id) {
    sel = id; hud.destacar(id); const v = ajustes.v, p = id && hud.mexida(id), P = PECAS[id], botao = id && !!hud.caixas[id]?.r && id !== 'direcional';
    painel.innerHTML = `<div class="puxa"><span class="alca" aria-hidden="true"></span>${bt('antes', '‹', 'seta', 'aria-label="Peça anterior"')}<strong>${id ? limpo(P.nome) : 'Tudo'}</strong>${bt('depois', '›', 'seta', 'aria-label="Próxima peça"')}<button type="button" data-a="pronto" class="forte"><span>Pronto</span></button></div>
      ${id ? `<div class="reguas">${faixa('data-p="k"', 'Tamanho', 50, 200, (p.k ?? 1) * 100)}${faixa('data-p="o"', 'Opacidade', 20, 100, p.o ?? (botao ? v.opacidade : 100))}</div>${id === 'direcional' ? chave('data-k="fixo"', 'Parado no lugar', v.fixo) : ''}<div class="par">${P.some ? bt('some', p.off ? 'Mostrar' : 'Esconder') : ''}${bt('volta', 'Restaurar', 'fraco')}</div>`
        : `<div class="reguas">${faixa('data-k="hud"', 'HUD', 60, 160, v.hud)}${faixa('data-k="tamanho"', 'Botões', 70, 150, v.tamanho)}</div><div class="par"><p>Tocar escolhe a peça, arrastar move.</p>${bt('tudo', 'Restaurar tudo', 'fraco')}</div>`}`;
    por();
  }
  function por() { // painel no meio livre da tela, sem sair dela
    const r = raiz.getBoundingClientRect(), w = painel.offsetWidth, a = painel.offsetHeight, x = px ?? r.width / 2, y = py ?? r.height * (hud.empe() ? .4 : .53);
    painel.style.left = Math.max(w / 2 + 6, Math.min(r.width - w / 2 - 6, x)) + 'px'; painel.style.top = Math.max(a / 2 + 6, Math.min(r.height - a / 2 - 6, y)) + 'px';
  }
  painel.addEventListener('click', e => {
    const a = e.target.closest('[data-e]')?.dataset.e; if (!a) return;
    if (a === 'antes' || a === 'depois') { const l = [null, ...ids], i = l.indexOf(sel); escolher(l[(i + (a === 'depois' ? 1 : l.length - 1)) % l.length]); $(`[data-e=${a}]`)?.focus({ preventScroll: true }); return; }
    if (a === 'volta') guardar(sel, null); else if (a === 'some') { const p = { ...hud.mexida(sel) }; if (p.off) delete p.off; else p.off = true; guardar(sel, p); }
    else if (a === 'tudo') { const p = copia(); p[hud.lado()] = {}; ajustes.mudar({ pos: p, hud: 100, tamanho: 100 }); }
    escolher(sel);
  });
  painel.addEventListener('input', e => {
    const i = e.target, v = +i.value, o = i.parentElement.querySelector('output'); if (o) o.textContent = v + '%';
    if (i.dataset.k) ajustes.mudar({ [i.dataset.k]: i.type === 'checkbox' ? i.checked : v }); else if (i.dataset.p) guardar(sel, { ...hud.mexida(sel), [i.dataset.p]: i.dataset.p === 'k' ? v / 100 : v }); hud.destacar(sel);
    e.stopPropagation();
  });
  // ---- arrastar. A peça já escolhida ganha das que estiverem por cima; depois, a menor.
  function achar(x, y) {
    let m = null, mv = 1e9; for (const id of ids) { const c = hud.caixas[id]; if (!c || !c.w || !c.h) continue; const d = c.r ? Math.hypot(x - c.x, y - c.y) < Math.max(c.r, 22) + 4 : Math.abs(x - c.x) < Math.max(c.w, 36) / 2 + 5 && Math.abs(y - c.y) < Math.max(c.h, 36) / 2 + 5; if (!d) continue; const v = id === sel ? -1 : c.w * c.h; if (v < mv) { mv = v; m = id; } }
    return m;
  }
  const ponto = e => { const r = raiz.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  raiz.addEventListener('pointerdown', e => {
    if (!hud.arrumando || arr) return; const [x, y] = ponto(e);
    if (painel.contains(e.target)) { if (e.target.closest('.puxa') && !e.target.closest('button')) { arr = { id: e.pointerId, painel: 1, dx: painel.offsetLeft - x, dy: painel.offsetTop - y }; e.preventDefault(); } return; }
    e.preventDefault(); const id = achar(x, y); if (id !== sel) escolher(id); if (!id) return; const c = hud.caixas[id]; arr = { id: e.pointerId, peca: id, x0: x, y0: y, dx: c.x - x, dy: c.y - y };
  }, true);
  addEventListener('pointermove', e => {
    if (arr?.id !== e.pointerId) return; const [x, y] = ponto(e); if (arr.painel) { px = x + arr.dx; py = y + arr.dy; por(); return; }
    if (!arr.andou && Math.hypot(x - arr.x0, y - arr.y0) < 5) return; arr.andou = true; painel.classList.add('longe'); hud.rascunhar(arr.peca, hud.registro(arr.peca, x + arr.dx, y + arr.dy));
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {
    if (arr?.id !== e.pointerId) return; const a = arr; arr = null; painel.classList.remove('longe'); if (!a.andou) return;
    const c = hud.caixas[a.peca], rec = hud.registro(a.peca, c.x, c.y); hud.rascunhar(null); if (n === 'pointerup') guardar(a.peca, rec); hud.destacar(a.peca); // guarda onde ela ficou, já dentro da tela
  });
  addEventListener('keydown', e => { // setas movem a peça escolhida
    const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.code]; if (!d || !hud.arrumando || !sel || e.target.matches?.('input')) return; e.preventDefault(); const c = hud.caixas[sel]; guardar(sel, hud.registro(sel, c.x + d[0], c.y + d[1])); hud.destacar(sel);
  });
  return { abrir() { px = py = null; if (arr) { arr = null; painel.classList.remove('longe'); hud.rascunhar(null); } escolher(null); }, por };
}
