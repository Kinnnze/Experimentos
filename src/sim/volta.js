// A volta no tempo de um pedaço da cidade. Só o que está no círculo volta a ser o que era na foto; o resto, e o relógio, seguem.
/* Quem volta (sempre uma decisão por coisa, a mesma nos dois lados da volta, para nada sobrar nem sumir):
   Pessoa: vale onde está AGORA (quem caiu, onde caiu). Dentro, volta inteira ao que era, mesmo que na hora da foto estivesse do lado de fora; fora, nada muda.
   Stand, coisas feitas por alguém, tiros e campos: com o dono. Arma largada e o que cai de quem foi derrubado: com essa pessoa.
   Prédio: inteiro, pelo centro (os maiores de 48 m, bloquinho por bloquinho); os pedaços vão com o prédio de onde saíram. Prop caído, com o lugar dele.
   Carro e corpo solto: onde está agora; se nasceu depois da foto, onde nasceu. Item já pego: volta se quem pegou volta.
   Suprimentos, área segura, relógio, ordem das quedas de fora e abates de fora não são tocados. */
import { VOX, clonar, limitar } from './base.js';
import { alturaEm, solidoEm, posFora, indexar, removerEstrutura } from './voxel.js';
import { dentroDe, naArea } from './area.js';

const GRANDE = 96; // bloquinhos
const FICA = ['cmd', 'antes', 'visual', 'nome', 'bot', 'participa', 'abates'];
// Marcas de hora guardadas nas coisas: ao voltar, andam para a frente o quanto o mundo de fora já viveu.
const HORAS = new Set(['mortoEm', 'escalou', 'soltou', 'inundado', 'azarT', 'aparar', 'socoFim', 'desde', 'em', 'doi', 'nasceu', 'viu', 'trazido', 'racha', 'crat', 'esfT', 'ate']), COM_T = new Set(['ultimo', 'pancada', 'golpes', 'achatar', 'toque', 'imagens', 'destino']), PULA = new Set(['ia', 'cmd', 'antes', 'visual', 'passeio', 'poses']);
function adiantar(o, D, comT = false) {
  if (!o || typeof o !== 'object' || Object.isFrozen(o)) return o; if (Array.isArray(o)) { for (const v of o) if (v && typeof v === 'object') adiantar(v, D, comT); return o; }
  for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (HORAS.has(k) || comT && k === 't') o[k] = v + D; } else if (v && typeof v === 'object' && !PULA.has(k)) adiantar(v, D, COM_T.has(k)); } return o;
}
// Procura pelo id. As listas não mudam durante a volta (são trocadas inteiras), então o índice de cada uma é feito uma vez só.
let indices = new WeakMap();
const indice = L => { let I = indices.get(L); if (!I) { I = new Map(); for (const o of L) I.set(o.id, o); indices.set(L, I); } return I; }, naLista = (L, id) => indice(L).get(id) || null;
// Até onde o diário precisa ser desfeito para um ponto chegar à foto: onde outra volta já mexeu, vale a foto dela.
const marcaEm = (f, x, z) => { for (let i = (f.areas?.length || 0) - 1; i >= 0; i--) if (naArea(f.areas[i], { x, z })) return marcaEm(f.areas[i].de, x, z); return f.marca; };
export const menorMarca = f => { let m = f.marca; for (const a of f.areas || []) m = Math.min(m, menorMarca(a.de)); return m; };

// Decide uma vez por coisa. Quem não existe mais conta pelo último lugar em que uma foto a viu.
function juizo(w, f, area) {
  const horaDe = id => f.tempos?.[id] ?? f.t, dentro = (o, onde = f) => o.camada && onde.camadas?.[o.camada]?.porFora ? dentroDe({ camadas: onde.camadas }, area, o) : naArea(area, o), feito = new Map(), uma = (k, g) => { let v = feito.get(k); if (v === undefined) feito.set(k, v = g()); return v; };
  const visto = (lista, id) => { for (let i = w.fotos.length - 1; i >= 0 && w.fotos[i].tick > f.tick; i--) { const o = naLista(w.fotos[i][lista], id); if (o) return dentro(o, w.fotos[i]); } const o = naLista(f[lista], id); return !!o && dentro(o); };
  const pessoa = id => uma(id, () => {
    const a = naLista(w.lutadores, id), b = naLista(f.lutadores, id), c = (a || b)?.copia; if (!a && !b) return false; if (c) return pessoa(c.dono); if (!b) return false; // quem não é cópia nunca nasce no meio da partida
    if (a?.morto && b.morto) return false; return a ? dentro(a, w) : visto('lutadores', id);
  });
  const existe = id => id !== undefined && id !== null && (naLista(w.lutadores, id) || naLista(f.lutadores, id));
  const meio = e => ({ x: e.x + e.nx * VOX / 2, z: e.z + e.nz * VOX / 2 }), grande = e => Math.max(e.nx, e.nz) > GRANDE;
  const predio = e => uma('e' + e.id, () => grande(e) ? 'partes' : naArea(area, meio(e)));
  const prop = i => uma('p' + i, () => { const p = w.props[i], e = p.est !== undefined && w.est.get(p.est); return e && !grande(e) ? predio(e) : naArea(area, p); });
  let nomes = null; const propDe = id => { if (!nomes) { nomes = new Map(); w.props.forEach((p, i) => nomes.set(p.id, i)); } return nomes.get(id); };
  const corpo = o => uma(o.id, () => {
    const a = naLista(w.corpos, o.id), b = naLista(f.corpos, o.id), c = a || b || o; if (typeof c.origem === 'string' && c.trazido !== undefined && !b) return existe(c.autor) ? pessoa(c.autor) : dentro(c, w);
    const e = c.origemEst !== undefined && w.est.get(c.origemEst); if (e && !grande(e)) return predio(e); if (c.idProp !== undefined && propDe(c.idProp) !== undefined) return prop(propDe(c.idProp)); if (existe(c.dono)) return pessoa(c.dono);
    if (!b) return naArea(area, c.onde ? { x: c.onde[0], z: c.onde[1] } : c); return a ? dentro(a, w) : visto('corpos', o.id);
  });
  const tiro = o => uma(o.id, () => { if (existe(o.dono)) return pessoa(o.dono); const a = naLista(w.tiros, o.id); return a ? dentro(a, w) : visto('tiros', o.id); });
  const campo = o => existe(o.dono) ? pessoa(o.dono) : dentro(o, w);
  const pegos = new Map((w.partida.pegos || []).map(p => [p.id, p.quem])), item = (o, eram) => uma(o.id, () => { if (!eram.has(o.id)) return o.por !== undefined && pessoa(o.por); if (naLista(w.itens, o.id)) return naArea(area, o); return pegos.has(o.id) && existe(pegos.get(o.id)) ? pessoa(pegos.get(o.id)) : naArea(area, o); });
  return { horaDe, pessoa, predio, prop, corpo, tiro, campo, item };
}

// Troca numa lista tudo que volta pelo que era; o que não existia sai, o que tinha sumido entra no fim.
function trocar(agora, foto, vai, novo) {
  const eram = indice(foto), r = [], ja = indice(agora); for (const o of agora) { if (!vai(o)) r.push(o); else if (eram.has(o.id)) r.push(novo(eram.get(o.id), o)); }
  for (const o of foto) if (!ja.has(o.id) && vai(o)) r.push(novo(o, null)); return r;
}

// Prédios, chão e props: percorre o diário de trás para a frente, acha o valor mais antigo e o escreve como uma mudança nova.
function voltarCenario(w, f, area, J) {
  const D = w.diario, T = w.terreno, base = w.diarioBase || 0, ini = Math.max(0, menorMarca(f) - base), fora = new Map(), novas = new Map(), nasceu = new Set(), tirada = new Set(), alt = new Map(), sup = new Map(), props = new Map(), n = T.n;
  const corpoDe = new Map(); for (const L of [f.corpos, w.corpos]) for (const c of L) if (c.est) corpoDe.set(c.est, c); // qual corpo carrega cada grade solta
  const quer = new Map(), querer = e => { let q = quer.get(e.id); if (q) return q; let v, m = 0; const c = corpoDe.get(e.id); if (e.solta) { v = !!c && J.corpo(c); const B = c && w.est.get(c.origemEst); m = B ? marcaEm(f, B.x + B.nx * VOX / 2, B.z + B.nz * VOX / 2) : c ? marcaEm(f, c.x, c.z) : 0; } else { v = J.predio(e); m = v === true ? marcaEm(f, e.x + e.nx * VOX / 2, e.z + e.nz * VOX / 2) : 0; } quer.set(e.id, q = { v, m }); return q; };
  const copia = e => { let c = novas.get(e.id); if (!c) novas.set(e.id, c = { e, val: new Uint32Array(e.mat.length), L: [] }); return c; }; // só as células tocadas entram na lista
  const por = (e, abs, i, v, d) => { const q = querer(e); if (!q.v) return; if (q.v === 'partes') { const x = e.x + (i % e.nx + .5) * VOX, z = e.z + ((i / e.nx | 0) % e.nz + .5) * VOX; if (!naArea(area, { x, z }) || abs < marcaEm(f, x, z)) return; } else if (abs < q.m) return; const c = copia(e); if (!c.val[i]) c.L.push(i); c.val[i] = 65536 | d << 8 | v; };
  for (let k = D.length - 1; k >= ini; k--) {
    const R = D[k], t = R[0], abs = base + k;
    if (t === 0) { const e = w.est.get(R[1]) || fora.get(R[1]); if (e) por(e, abs, R[2], R[3], R[4]); }
    else if (t === 6) { const e = w.est.get(R[1]) || fora.get(R[1]); if (!e) continue; const q = querer(e); if (!q.v || q.v === true && abs < q.m) continue; const L = R[2]; for (let j = 0; j < L.length; j++) por(e, abs, L[j], R[3][j], R[4] ? R[4][j] : 0); }
    else if (t === 1) { const x = R[2] % n, z = R[2] / n | 0; if (naArea(area, { x, z }) && abs >= marcaEm(f, x, z)) alt.set(R[2], R[3]); }
    else if (t === 2) { const x = R[2] % w.lado + .5, z = (R[2] / w.lado | 0) + .5; if (naArea(area, { x, z }) && abs >= marcaEm(f, x, z)) sup.set(R[2], R[3]); }
    else if (t === 3) { const p = w.props[R[2]]; if (J.prop(R[2]) && abs >= marcaEm(f, p.x, p.z)) props.set(R[2], R[3]); }
    else if (t === 5) { const e = R[1]; if (!w.est.has(e.id)) fora.set(e.id, e); const q = querer(e); if (q.v && abs >= q.m) tirada.add(e.id); }
    else if (t === 4 || t === 7) { const e = w.est.get(R[1]) || fora.get(R[1]); if (!e) continue; const q = querer(e); if (q.v && abs >= q.m) { if (t === 4) nasceu.add(e.id); else tirada.delete(e.id); } }
  }
  for (const id of nasceu) { tirada.delete(id); novas.delete(id); const e = w.est.get(id); if (e) removerEstrutura(w, e); if (w.abalados) delete w.abalados[id]; }
  for (const id of tirada) { const e = fora.get(id); if (!e || w.est.has(id)) continue; w.est.set(id, e); if (!e.solta) indexar(w, e); D.push([7, id, 0, 0, 0]); e.ver++; }
  for (const { e, val, L: T0 } of novas.values()) {
    if (!w.est.has(e.id)) continue; const L = T0.filter(i => (val[i] & 255) !== e.mat[i] || e.dano && (val[i] >> 8 & 255) !== e.dano[i]); if (!L.length) continue; const I = Int32Array.from(L), v = new Uint8Array(L.length), d = e.dano ? new Uint8Array(L.length) : null;
    for (let k = 0; k < I.length; k++) { const i = I[k]; v[k] = e.mat[i]; e.mat[i] = val[i] & 255; if (d) { d[k] = e.dano[i]; e.dano[i] = val[i] >> 8 & 255; } } D.push([6, e.id, I, v, d]); e.ver++;
  }
  for (const [i, v] of alt) if (T.alt[i] !== v) { D.push([1, 0, i, T.alt[i], 0]); T.alt[i] = v; T.sujo.add(((i / n | 0) >> 5) * 4096 + ((i % n) >> 5)); T.ver++; }
  for (const [i, v] of sup) if (T.sup[i] !== v) { D.push([2, 0, i, T.sup[i], 0]); T.sup[i] = v; T.sujo.add(((i / w.lado | 0) >> 5) * 4096 + ((i % w.lado) >> 5)); T.ver++; }
  for (const [i, v] of props) if (w.props[i].vivo !== v) { D.push([3, 0, i, w.props[i].vivo, 0]); w.props[i].vivo = v; w.propsVer = (w.propsVer || 0) + 1; }
  // a conferência que estava em curso numa construção volta com ela
  const A = w.abalados ||= {}; for (const [id, q] of quer) if (q.v === true) { delete A[id]; if (f.abalados?.[id] && w.est.has(id)) A[id] = { ...clonar(f.abalados[id]), t: w.tick }; } else if (q.v === 'partes' && novas.has(id)) A[id] = { t: w.tick, a: undefined, b: null, p: 0, y: 0, s: null, n: false };
}

// ---------- a volta ----------
// lembra(l): a pessoa guarda a memória (l.ia) de agora. Devolve { pessoas: [ids], segundos }.
export function voltarArea(w, f, area, lembra = () => true) {
  indices = new WeakMap(); const J = juizo(w, f, area), S = w.t - f.t, antes = w.lutadores, id0 = new Set(f.itens.map(i => i.id)), D = id => w.t - J.horaDe(id), voltou = new Set(); for (const L of [w.lutadores, f.lutadores]) for (const l of L) if (J.pessoa(l.id)) voltou.add(l.id);
  const vaiItem = o => J.item(o, id0), corposF = trocar(w.corpos, f.corpos, J.corpo, (v, a) => (a && (a.fim = true), adiantar(clonar(v), D(v.id)))); // decide tudo antes de mexer no cenário
  voltarCenario(w, f, area, J);
  const pessoas = trocar(antes, f.lutadores, l => voltou.has(l.id), (v, a) => {
    const l = adiantar(clonar(v), D(v.id)); if (a) for (const k of FICA) if (a[k] !== undefined || k in l) l[k] = a[k]; if (a) l.abates = v.abates; if (!v.ia || lembra(a || v)) l.ia = a?.ia || {}; else l.ia = clonar(v.ia); if (l.ia.mem) l.ia.voltou = true; if (l.stand?.d.epitaph) l.stand.d.pausa = 0; return l;
  });
  // abates: o que se fez a quem voltou não aconteceu; o que se fez a quem ficou, sim
  for (const v of antes) if (v.morto && v.mortoPor) { const k = naLista(pessoas, v.mortoPor); if (!k) continue; if (voltou.has(v.id)) { if (!voltou.has(k.id)) k.abates = Math.max(0, k.abates - 1); } else if (voltou.has(k.id) && v.mortoEm > J.horaDe(k.id)) k.abates++; }
  const tirosF = trocar(w.tiros, f.tiros, J.tiro, v => adiantar(clonar(v), D(v.id))), itensF = trocar(w.itens, f.itens, vaiItem, v => adiantar(clonar(v), D(v.id)));
  // campos seguem o dono; o azar de cada um segue a pessoa azarada
  const alvos = new Map(); for (const c of f.campos) if (c.alvos) alvos.set(c.id, c.alvos); const idos = w.campos.filter(J.campo), camposF = trocar(w.campos, f.campos, J.campo, v => { const c = adiantar(clonar(v), D(v.id)); if (c.tipo === 'epitaph') { c.imagens = []; c.trilhas = {}; } return c; });
  for (const c of camposF) if (c.alvos) { const eu = naLista(w.campos, c.id)?.alvos || {}, era = alvos.get(c.id) || {}, r = {}; for (const id of new Set([...Object.keys(era), ...Object.keys(eu)])) { const v = voltou.has(id) ? era[id] && adiantar(clonar(era[id]), S) : eu[id]; if (v) r[id] = v; } c.alvos = r; }
  for (const c of idos) if (c.camada && c.tipo === 'vazio') delete w.camadas[c.camada]; for (const c of f.campos) if (c.tipo === 'vazio' && J.campo(c) && f.camadas?.[c.camada]) w.camadas[c.camada] = clonar(f.camadas[c.camada]);
  // leis de tempo em vigor: cada uma é do seu dono
  for (const k of new Set([...Object.keys(w.tempo), ...Object.keys(f.tempo)])) { const A = w.tempo[k], B = f.tempo[k]; if (k === 'destino') { const L = (A || []).filter(q => !voltou.has(q.quem)); for (const q of B || []) if (voltou.has(q.quem)) L.push(...adiantar([clonar(q)], S, true)); w.tempo.destino = L; } else if ((A ?? B) && typeof (A ?? B) === 'object') for (const id of voltou) { if (B?.[id]) (w.tempo[k] ||= {})[id] = adiantar(clonar(B[id]), S); else if (A) delete A[id]; } }
  w.lutadores = pessoas; w.corpos = corposF.filter(c => !c.est || w.est.has(c.est)); w.tiros = tirosF; w.itens = itensF; w.campos = camposF;
  if (w.partida.pegos) w.partida.pegos = w.partida.pegos.filter(p => !naLista(itensF, p.id));
  refazerFotos(w, f, area, voltou, J, vaiItem); arrumar(w, area, voltou); reordenar(w); w.linha++;
  w.eventos = w.eventos.filter(e => e.x === undefined || e.t === 'girouPonteiro' || !naArea(area, e)); return { pessoas: [...voltou], segundos: S };
}
// O que foi desfeito some também do histórico: outra volta logo depois não pode trazê-lo de novo.
function refazerFotos(w, f, area, voltou, J, vaiItem) {
  const vai = { lutadores: l => voltou.has(l.id) || !!l.copia && voltou.has(l.copia.dono), corpos: J.corpo, tiros: J.tiro, campos: J.campo, itens: vaiItem }, T = {}; for (const k in vai) for (const o of f[k]) if (vai[k](o)) T[o.id] = J.horaDe(o.id);
  for (const q of [...w.fotos, ...Object.values(w.ancoras || {}).map(a => a.foto)]) {
    if (q === f || q.tick <= f.tick) continue; for (const k in vai) q[k] = trocar(q[k], f[k], vai[k], v => k === 'lutadores' && !q.leve !== !f.leve ? { ...v, ia: f.leve ? null : v.ia } : v);
    const t = {}; for (const k in { ...q.tempo, ...f.tempo }) { const A = q.tempo[k], B = f.tempo[k]; if (k === 'destino') t[k] = (A || []).filter(p => !voltou.has(p.quem)); else if ((A ?? B) && typeof (A ?? B) === 'object') { t[k] = { ...A }; for (const id of voltou) if (B?.[id]) t[k][id] = B[id]; else delete t[k][id]; } else t[k] = A; } q.tempo = t;
    const c = { ...q.camadas }; for (const o of q.campos) if (o.tipo === 'vazio' && f.camadas?.[o.camada] && J.campo(o)) c[o.camada] = f.camadas[o.camada]; for (const k in c) if (k.startsWith('vazio:') && !q.campos.some(o => o.camada === k)) delete c[k]; q.camadas = c;
    q.tempos = { ...q.tempos, ...T }; (q.areas = [...(q.areas || [])]).push({ x: area.x, z: area.z, r: area.r, de: { marca: f.marca, areas: f.areas } });
  }
}
// Pontas soltas: gente dentro de parede, mãos que seguravam o que não existe, lugares que acabaram.
const LADOS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
export function preso(w, x, y, z, r) { const q = r * .75; for (const a of [-q, 0, q]) for (const b of [-q, 0, q]) if (solidoEm(w, x + a, y, z + b)) return true; return !!solidoEm(w, x, y + r * .8, z) || !!solidoEm(w, x, y - r * .55, z) || y < alturaEm(w, x, z) + r * .4; }
function desprender(w, o, r) {
  if (o.camada || !preso(w, o.x, o.y, o.z, r)) return false; const lim = v => limitar(v, r, w.lado - r);
  for (let s = 0; s < 80; s++) for (const d of s < 14 ? [0, .7, 1.4, 2.2, 3.2] : [0, 2]) for (const [a, b] of LADOS) { if (!d && (a || b)) continue; const x = lim(o.x + a * d), z = lim(o.z + b * d), y = Math.max(o.y + s * .5, alturaEm(w, x, z) + r); if (!preso(w, x, y, z, r)) { o.x = x; o.y = y; o.z = z; o.chao = false; if (o.s) { o.s.x = x; o.s.y = y; o.s.z = z; } return true; } } return false;
}
function arrumar(w, area, voltou) {
  for (const L of [w.lutadores, w.corpos, w.tiros]) for (const o of L) if (o.camada) {
    if (/^vazio:/.test(o.camada)) { if (w.camadas[o.camada] || o.tipo === 'lutador') continue; delete o.camada; o.x = limitar(o.x, 1, w.lado - 1); o.z = limitar(o.z, 1, w.lado - 1); o.y = Math.max(o.y, alturaEm(w, o.x, o.z) + (o.rb || o.r)); } // de pessoa cuida quem criou o lugar
    else { const d = naLista(w.lutadores, String(o.camada).split(':')[1]); if (d !== o && d?.camada !== o.camada) delete o.camada; }
  }
  for (const c of w.corpos) { if (c.seguradoPor) { const l = naLista(w.lutadores, c.seguradoPor); if (l?.stand?.d.carga !== c.id) delete c.seguradoPor; } const dorme = c.parado; if (dorme && c.tipo !== 'caco' && naArea(area, c)) { c.parado = false; c.sono = 0; } if (!dorme && !c.est && !c.camada && naArea(area, c) && c.tipo !== 'caco') desprender(w, c, Math.min(.6, c.r)); }
  const perto = { ...area, r: area.r + 60 }; for (const l of w.lutadores) if (!l.morto && naArea(perto, posFora(w, l))) desprender(w, l, l.r);
  for (const k in w.ancoras) { const l = naLista(w.lutadores, k); if (voltou.has(k) && !l?.stand?.d.poeira) delete w.ancoras[k]; }
}
function reordenar(w) { // colocações: quem voltou sai da fila, e os outros andam
  const P = w.partida; if (!P?.ordem) return; P.ordem = P.ordem.filter(id => naLista(w.lutadores, id)?.morto); const n = w.lutadores.filter(l => l.participa).length; for (const l of w.lutadores) if (l.participa && !l.morto) delete l.colocacao; P.ordem.forEach((id, i) => { naLista(w.lutadores, id).colocacao = n - i; });
}
