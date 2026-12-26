// O que está no chão para pegar (flechas, curas, armas) e a cortina da área segura. Só lê o mundo.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, UNI, LEIS } from './efeitos/glsl.js';
import { ruidoCortina } from './itens-cortina.js';
const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
const pintar = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new T.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const mover = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))); return g; };
const caixa = (a, b, c, x, y, z, cor, r = [0, 0, 0]) => pintar(mover(new T.BoxGeometry(a, b, c), x, y, z, ...r), cor), cil = (r1, r2, h, x, y, z, cor, r = [0, 0, 0], n = 8) => pintar(mover(new T.CylinderGeometry(r1, r2, h, n), x, y, z, ...r), cor);
// A flecha da obra: ponta larga e recortada, com um besouro gravado no meio, e haste fina.
function flecha(metal, claro, haste) {
  const s = new T.Shape(); s.moveTo(0, .52); s.bezierCurveTo(.1, .36, .2, .2, .27, -.02); s.lineTo(.17, .03); s.bezierCurveTo(.2, -.08, .16, -.16, .09, -.2); s.lineTo(.05, -.1); s.lineTo(-.05, -.1); s.lineTo(-.09, -.2); s.bezierCurveTo(-.16, -.16, -.2, -.08, -.17, .03); s.lineTo(-.27, -.02); s.bezierCurveTo(-.2, .2, -.1, .36, 0, .52);
  const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 1, curveSegments: 5 }); g.translate(0, .32, -.025);
  const L = [pintar(g, metal), cil(.028, .028, .8, 0, -.18, 0, haste), cil(.05, .05, .07, 0, .18, 0, claro)];
  for (const z of [.056, -.056]) { L.push(pintar(mover(new T.SphereGeometry(.07, 7, 5).scale(1, 1.35, .45), 0, .42, z), claro)); for (const k of [-1, 1]) L.push(caixa(.12, .018, .02, k * .09, .45, z, claro, [0, 0, k * .5]), caixa(.12, .018, .02, k * .09, .39, z, claro, [0, 0, -k * .3])); }
  for (const k of [0, 1, 2]) L.push(caixa(.004, .17, .1, 0, -.5, 0, k ? '#efe6ff' : '#ff4f8a', [0, k * 1.047, 0])); return mergeGeometries(L);
}
const FORMAS = {
  flecha: () => flecha('#c9cfdf', '#7d5bd0', '#8a6246'), flechaDourada: () => flecha('#ffc62e', '#b3560f', '#d9a441'),
  cura: () => mergeGeometries([cil(.17, .2, .34, 0, 0, 0, '#36d98a', [0, 0, 0], 10), cil(.09, .13, .1, 0, .21, 0, '#dffbee', [0, 0, 0], 10), cil(.1, .1, .08, 0, .29, 0, '#8d5a3a'), caixa(.2, .065, .41, 0, 0, 0, '#ffffff'), caixa(.065, .2, .41, 0, 0, 0, '#ffffff')]),
  faca: () => mergeGeometries([-1, 0, 1].flatMap(k => [caixa(.075, .42, .016, k * .13, .13, 0, '#e6ecf7', [0, 0, -k * .22]), caixa(.13, .03, .05, k * .085, -.09, 0, '#c79a3a', [0, 0, -k * .22]), caixa(.05, .18, .04, k * .06, -.19, 0, '#3a2440', [0, 0, -k * .22])])),
  revolver: () => mergeGeometries([caixa(.42, .075, .07, .12, .12, 0, '#8e98b0'), cil(.085, .085, .15, -.08, .1, 0, '#5f6880', [0, 0, Math.PI / 2], 6), caixa(.11, .27, .075, -.22, -.05, 0, '#7a4428', [0, 0, -.35]), caixa(.09, .02, .03, -.1, -.03, 0, '#5f6880')]),
  bastao: () => mergeGeometries([cil(.075, .04, .62, 0, .12, 0, '#d99a55'), cil(.035, .035, .26, 0, -.3, 0, '#a1452f'), cil(.055, .055, .04, 0, -.44, 0, '#d99a55')]),
  granada: () => mergeGeometries([pintar(new T.SphereGeometry(.17, 9, 7).scale(1, 1.15, 1), '#4f7a4a'), cil(.06, .07, .09, 0, .21, 0, '#c9cfdf'), caixa(.05, .2, .03, .11, .14, 0, '#c9cfdf', [0, 0, .5])]),
};
const BRILHO = { flecha: ['#b99bff', 26], flechaDourada: ['#ffd23d', 70], cura: ['#4dffa6', 5], faca: ['#cfe3ff', 3.5], revolver: ['#cfe3ff', 3.5], bastao: ['#cfe3ff', 3.5], granada: ['#cfe3ff', 3.5] };
const MAX = 48;
export function criarItens(cena, tratar = m => m) {
  const tons = new T.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T.RedFormat); tons.needsUpdate = true; tons.minFilter = tons.magFilter = T.NearestFilter;
  const mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: tons, emissive: '#2a2238' }); tratar(mat, {}); const L = {};
  for (const k in FORMAS) { const m = L[k] = new T.InstancedMesh(FORMAS[k](), mat, MAX); m.frustumCulled = false; m.castShadow = false; m.count = 0; cena.add(m); }
  // feixe de luz: mostra a flecha de longe, some de perto
  const gf = new T.CylinderGeometry(1, 1, 1, 10, 1, true); gf.translate(0, .5, 0);
  const mf = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec3 w; varying float h; varying vec3 c; varying vec3 n; varying vec3 e; void main(){ h = uv.y; c = instanceColor; vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.), p = viewMatrix * q; w = q.xyz; n = normalize(mat3(modelViewMatrix) * vec3(normal.x, 0., normal.z)); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec3 w; varying float h; varying vec3 c; varying vec3 n; varying vec3 e; ${UNI}${LEIS} void main(){ float b = pow(abs(dot(normalize(n), normalize(vec3(e.x, 0., e.z)))), 2.); gl_FragColor = vec4(leis(c, w, 0.), (1. - h) * (1. - h) * b * .5 * (1. - uApaga * .85)); }` });
  const feixe = new T.InstancedMesh(gf, mf, 160); feixe.frustumCulled = false; feixe.count = 0; feixe.setColorAt(0, new T.Color('#fff')); feixe.renderOrder = 5; cena.add(feixe);
  const cor = {}; for (const k in BRILHO) cor[k] = new T.Color(BRILHO[k][0]);
  const cortina = ruidoCortina(); cena.add(cortina);
  const tudo = [...Object.values(L), feixe, cortina];
  return {
    mostrar(sim) { for (const m of tudo) m.visible = sim && (m !== cortina || m.visible); }, // some em lugares sem cidade
    // `t`: hora do mundo (as flechas giram com ele, e param com ele)
    atualizar(w, camera, t, tr) {
      const n = {}; for (const k in L) n[k] = 0; let f = 0; const o = camera.position, perto = w.itens.map(i => [Math.hypot(i.x - o.x, i.y - o.y, i.z - o.z), i]).filter(q => q[0] < 230).sort((a, b) => a[0] - b[0]);
      for (const [d, i] of perto) {
        const k = i.tipo === 'arma' ? i.dados.arma : i.tipo, m = L[k]; if (!m) continue; const fase = (i.x * 7 + i.z * 3) % 6.28;
        if (d < 90 && n[k] < MAX) { const esc = k.startsWith('flecha') ? 1.05 : .95; M.compose(P.set(i.x, i.y + .12 + Math.sin(t * 2 + fase) * .07, i.z), Q.setFromEuler(E.set(0, t * 1.4 + fase, k.startsWith('flecha') ? .18 : 0)), S.setScalar(esc)); m.setMatrixAt(n[k]++, M); }
        if (f < 160) { const alto = BRILHO[k][1] * Math.min(1, d / 14 + .12), r = .1 + d * .0035; M.compose(P.set(i.x, i.y - .45, i.z), Q.identity(), S.set(r, alto, r)); feixe.setMatrixAt(f, M); feixe.setColorAt(f++, cor[k]); }
      }
      for (const k in L) { L[k].count = n[k]; L[k].instanceMatrix.needsUpdate = true; } feixe.count = f; feixe.instanceMatrix.needsUpdate = true; if (feixe.instanceColor) feixe.instanceColor.needsUpdate = true;
      const z = w.zona; cortina.visible = !!z && z.r < w.lado && z.r > .05; if (cortina.visible) { cortina.position.set(z.x, 0, z.z); cortina.scale.set(z.r, 160, z.r); cortina.material.uniforms.t.value = tr; cortina.material.uniforms.r.value = z.r; }
    },
    descartar() { for (const k in L) { cena.remove(L[k]); L[k].geometry.dispose(); L[k].dispose(); } cena.remove(feixe, cortina); feixe.dispose(); gf.dispose(); mf.dispose(); mat.dispose(); cortina.geometry.dispose(); cortina.material.dispose(); },
  };
}
