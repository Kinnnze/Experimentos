// As bolinhas em 3D. Cada uma é feita de peças simples coladas numa malha só, com contorno.
// Medidas em raios do corpo: 1 é o raio. A frente é +z e o alto é +y.
const Bonecos = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
  const cor3 = c => new T.Color(c);
  const degraus = new T.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, T.RedFormat); degraus.minFilter = degraus.magFilter = T.NearestFilter; degraus.needsUpdate = true;

  // ---------- leis da luz ----------
  // Todo material passa por aqui: tempo parado tira a cor até onde a onda chegou, tempo apagado
  // troca as cores, e o que fica entre a câmera e quem é seguido abre um buraco.
  const U = { uOnda: { value: V(0, 0, 0) }, uRaio: { value: 0 }, uApaga: { value: 0 }, uTinta: { value: cor3('#fff') }, uRacha: { value: 0 }, uFase: { value: 0 }, uAlvo: { value: V(0, 0, 0) }, uNoite: { value: 0 }, uBrasa: { value: 0 } };
  function tratar(mat, { livre = { value: 0 }, fura = 0, some = fura ? 0.45 : 0, extra } = {}) {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uLivre: livre });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 mundoP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mundoP = instanceMatrix * mundoP;
        #endif
        vMundo = (modelMatrix * mundoP).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMundo; uniform vec3 uOnda, uTinta, uAlvo; uniform float uRaio, uApaga, uRacha, uFase, uLivre, uNoite, uBrasa;
        float pontilhado(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${fura ? `{ vec3 ate = uAlvo - cameraPosition; float l = length(ate); ate /= l; vec3 q = vMundo - cameraPosition; float f = dot(q, ate);
          if (f < l - 0.35 && smoothstep(0.5, 1.25, length(q - ate * f)) < pontilhado(gl_FragCoord.xy) || f < 0.9) discard; }
` : ''}
        ${some ? `if (pontilhado(gl_FragCoord.xy + 7.0) < uApaga * ${some.toFixed(2)}) discard;` : ''}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { vec3 c = gl_FragColor.rgb * uTinta; float l = dot(c, vec3(0.3, 0.55, 0.15));
          float racha = step(fract(sin(dot(floor(vMundo.xz * 0.9) + floor(uFase), vec2(12.98, 78.23))) * 43758.5), uRacha);
          float g = (1.0 - uLivre) * step(distance(vMundo, uOnda), uRaio) * (1.0 - racha);
          c = mix(c, l * vec3(0.72, 0.78, 1.04) + 0.03, g * 0.92);
          c = mix(c, mix(vec3(0.16, 0.01, 0.07), vec3(1.0, 0.52, 0.66), smoothstep(0.05, 0.95, l)), uApaga * (1.0 - uLivre) * 0.85);
          gl_FragColor.rgb = c; }`);
      extra?.(s);
    };
    mat.customProgramCacheKey = () => 'exp' + fura + '_' + some + (extra ? extra.nome || 'x' : '');
    return mat;
  }
  const desenhado = (o = {}, t) => tratar(new T.MeshToonMaterial({ gradientMap: degraus, ...o }), t);
  const contorno = (t, grossura = 0.055) => {
    const m = new T.MeshBasicMaterial({ color: '#4a1d4f', side: T.BackSide });
    const extra = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${grossura.toFixed(4)};`); };
    extra.nome = 'c' + grossura;
    return tratar(m, { ...t, extra });
  };

  // ---------- peças ----------
  const G = {
    bola: (r = 1, d = 16) => new T.SphereGeometry(r, d, Math.ceil(d * 0.7)),
    cone: (r, h, d = 12) => new T.ConeGeometry(r, h, d),
    cilindro: (a, b, h, d = 20) => new T.CylinderGeometry(a, b, h, d),
    aro: (R, r, arco = TAU) => new T.TorusGeometry(R, r, 8, 36, arco),
    pilula: (r, h) => new T.CapsuleGeometry(r, h, 4, 10),
    caixa: (x, y, z) => new T.BoxGeometry(x, y, z),
    joia: r => new T.OctahedronGeometry(r),
    recorte(forma, z = 0.1) { return new T.ExtrudeGeometry(forma, { depth: z, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 8 }); },
  };
  const coracao3 = r => { const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * 0.2, -r * 0.8, r * 1.3, 0, r * 0.4); s.bezierCurveTo(r * 0.8, r * 1.3, r * 1.7, r * 0.2, 0, -r); return s; };
  const estrela3 = r => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.55 : r, a = Math.PI / 2 + i * TAU / 10; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
  // Peça pintada, já no lugar: [geometria, cor, posição, giro, escala, sem contorno]
  function colar(lista, soContorno) {
    const l = lista.filter(p => !soContorno || !p[5]).map(([g, c, p = [0, 0, 0], r = [0, 0, 0], e = 1]) => {
      let q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv');
      const s = Array.isArray(e) ? V(...e) : V(e, e, e); q.applyMatrix4(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), s));
      const n = q.attributes.position.count, k = cor3(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3);
      q.setAttribute('color', new T.BufferAttribute(a, 3)); return q;
    });
    return T.mergeGeometries(l);
  }
  const papel = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const textura = cv => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  // Pinta a esfera inteira. No papel, a frente fica em x = 128 e o equador em y = 128.
  function pele(base, f) { const cv = papel(512, 256), c = cv.getContext('2d'); c.fillStyle = base; c.fillRect(0, 0, 512, 256); f?.(c); return textura(cv); }
  // O rosto fica numa calota na frente, com três expressões.
  function rostos(o, antes, depois) {
    return ['normal', 'pisca', 'susto'].map(q => {
      const cv = papel(256, 256), c = cv.getContext('2d'); c.translate(128, 128); antes?.(c);
      rosto(c, 150, 0, 0, q === 'pisca' ? 0 : 1, { ...o, fase: 0, surpresa: q === 'susto', bravo: o.bravo && q !== 'susto' }); if (q !== 'susto') depois?.(c);
      return textura(cv);
    });
  }
  const mancha = (cor, rx = 116, ry = 88, dy = 6) => c => oval(c, 0, dy, rx, ry, cor);
  const orelha = (s, cor, dentro) => [[G.cone(0.34, 0.95, 5), cor, [s * 0.58, 0.98, 0], [0, 0, -s * 0.38], [1, 1, 0.6]], [G.cone(0.2, 0.62, 5), dentro, [s * 0.585, 0.95, 0.13], [0, 0, -s * 0.38], [1, 1, 0.4], 1]];
  const caveira3 = (p, r) => [[G.bola(r, 12), '#fff', p], [G.caixa(r * 1.1, r * 0.7, r), '#fff', [p[0], p[1] - r * 0.85, p[2]]], ...[-1, 1].map(s => [G.bola(r * 0.27, 8), TINTA, [p[0] + s * r * 0.4, p[1], p[2] + r * 0.85], , , 1])];
  const relogio = (p, r, giro, ponteiro) => [[G.cilindro(r * 1.18, r * 1.18, 0.1), TINTA, p, giro, , 1], [G.cilindro(r, r, 0.14), '#fff', p, giro], [G.caixa(0.05, r * 0.8, 0.05), '#d4123c', [p[0] + r * 0.18, p[1] + r * 0.28, p[2] + 0.12], [0, 0, ponteiro], , 1]];

  const RECEITAS = {
    jogador: () => ({ pele: pele('#d4123c', c => { c.strokeStyle = '#ffe3ec'; c.lineWidth = 7; c.beginPath(); for (let i = -6; i < 14; i++) { c.moveTo(i * 42.7, 0); c.lineTo(i * 42.7 + 256, 256); c.moveTo(i * 42.7 + 256, 0); c.lineTo(i * 42.7, 256); } c.stroke(); }),
      rosto: rostos({ olho: '#087d4e', bochecha: '#e8265f88' }, mancha('#ff86a6')), mao: '#d4123c', pe: '#8f0c2c',
      pecas: [[G.bola(0.3), '#ff5fa2', [0, 0.72, 0.7]], ...[-1, 1].map(s => [G.bola(0.06, 8), TINTA, [s * 0.11, 0.76, 0.98], , , 1])] }),
    dio: () => ({ pele: pele('#ffb400', c => { c.fillStyle = '#ffe56b'; c.fillRect(0, 0, 512, 62); }), rosto: rostos({ olho: '#c4102f', bochecha: '#ff8a4c99', bravo: true }, mancha('#fff0b3', 118, 84, 14), c => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4, 44); c.lineTo(18, 44); c.lineTo(11, 62); c.fill(); }), mao: '#ffcf3d', pe: '#1fb573',
      pecas: [[G.aro(0.96, 0.13), '#1fb573', [0, 0.38, 0], [Math.PI / 2 - 0.12, 0, 0]], [G.recorte(coracao3(0.24)), '#35e08f', [0, 0.52, 0.92], [-0.35, 0, 0]], ...[-1, 1].flatMap(s => [[G.pilula(0.27, 0.8), '#fff', [s * 0.5, 0.3, -0.92]], [G.cilindro(0.285, 0.285, 0.14), '#1fb573', [s * 0.5, 0.42, -0.92], , , 1]])] }),
    mandom: () => ({ pele: pele('#b9a5f2', c => { for (let i = 0; i < 26; i++) disco(c, acaso(i) * 512, 30 + acaso(i + 50) * 150, 5 + acaso(i + 90) * 9, '#8a6fd6'); }), rosto: rostos({ olho: '#3a2566' }, mancha('#e9e0ff', 112, 78, 12)), mao: '#a993e6', semPe: true,
      pecas: [...Array.from({ length: 7 }, (_, i) => { const a = i * TAU / 7 + 0.45; return [G.pilula(0.19, 0.62), '#a993e6', [Math.sin(a) * 0.72, -0.74, Math.cos(a) * 0.72], [-Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75]]; }), [G.aro(0.86, 0.09), '#7a4a2b', [0, 0.52, 0], [Math.PI / 2, 0, 0]], ...relogio([0, 0.58, 0.86], 0.3, [Math.PI / 2 - 0.5, 0, 0], -0.7)] }),
    ceu: () => ({ pele: pele('#fff'), rosto: rostos({ olho: '#2563c9' }, mancha('#ffe6ee', 104, 74, 14)), mao: '#fff', pe: '#ffc93c',
      pecas: [...orelha(-1, '#fff', '#ffc9da'), ...orelha(1, '#fff', '#ffc9da'), ...Array.from({ length: 6 }, (_, i) => [G.bola(0.36 - i * 0.025, 12), i % 2 ? '#8fd3ff' : '#c9ecff', [Math.sin(i * 2.2) * 0.16, 0.92 - i * 0.33, -0.72 - Math.sin(i / 5 * Math.PI) * 0.42], , [1, 0.8, 1.2]]), [G.cilindro(0.34, 0.34, 0.12, 24), '#ffc93c', [0, 0.62, 0.8], [Math.PI / 2 - 0.55, 0, 0]], [G.caixa(0.06, 0.28, 0.05), '#d4123c', [-0.08, 0.7, 0.9], [-0.55, 0, 0.8], , 1], ...Array.from({ length: 3 }, (_, i) => [G.bola(0.24, 10), i % 2 ? '#c9ecff' : '#8fd3ff', [0, -0.35 - i * 0.2, -1.05 - i * 0.14]])] }),
    ger: () => ({ pele: pele('#f1dcff', c => { c.fillStyle = '#ffcf3d'; c.fillRect(0, 0, 512, 70); c.fillStyle = '#ffe58a'; c.fillRect(0, 62, 512, 8); }), rosto: rostos({ olho: '#7a2bc4' }), mao: '#ffcf3d', pe: '#b97be0',
      pecas: [...[-1, 0, 1].map(s => [G.cone(0.26, 0.75, 6), '#ffcf3d', [s * 0.62, 1.05 - Math.abs(s) * 0.12, 0.12 - Math.abs(s) * 0.2], [0, 0, -s * 0.45]]), [G.joia(0.24), '#ff5fa2', [0, 0.62, 0.86], [-0.4, 0, 0], [0.8, 1.25, 0.6]], ...[-1, 1].flatMap(s => [[G.bola(0.2, 12), '#d4123c', [s * 0.92, -0.1, 0.4]], [G.bola(0.06, 6), TINTA, [s * 1.09, -0.04, 0.47], , , 1], [G.bola(0.06, 6), TINTA, [s * 1.05, -0.17, 0.51], , , 1]])] }),
    kq: () => ({ pele: pele('#ff9fd0'), rosto: rostos({ olho: '#0a8f5a' }, mancha('#ffd6ea', 104, 78, 14)), mao: '#ff9fd0', pe: '#6a3fa0',
      pecas: [...orelha(-1, '#ff9fd0', '#ffd6ea'), ...orelha(1, '#ff9fd0', '#ffd6ea'), ...caveira3([0, 0.68, 0.76], 0.19), [G.aro(0.84, 0.15), '#6a3fa0', [0, -0.56, 0], [Math.PI / 2, 0, 0]], ...caveira3([0, -0.5, 0.92], 0.14)] }),
    d4c: () => ({ pele: pele('#bfe2ff', c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 78); c.fillStyle = '#ff9ec4'; for (let i = 0; i < 12; i++) c.fillRect(i * 42.7, 0, 21, 78); c.fillStyle = '#4a6fc0'; c.fillRect(0, 75, 512, 6); for (let i = 0; i < 26; i++) c.fillRect(i * 19.7, 68, 4, 20); }), rosto: rostos({ olho: '#2a4fa8' }), mao: '#bfe2ff', pe: '#ff9ec4',
      pecas: [...[-1, 1].flatMap(s => [[G.pilula(0.21, 0.85), '#bfe2ff', [s * 0.42, 1.42, -0.08], [-0.12, 0, -s * 0.2]], [G.pilula(0.1, 0.62), '#ff9ec4', [s * 0.42, 1.42, 0.1], [-0.12, 0, -s * 0.2], , 1]]), [G.recorte(estrela3(0.24), 0.08), '#ffcf3d', [0, 0.72, 0.68], [-0.75, 0, 0]], [G.bola(0.24, 12), '#fff', [0, -0.45, -1]]] }),
    tusk: () => ({ pele: pele('#ffa3d2', c => { c.fillStyle = '#8f6fe0'; c.fillRect(0, 0, 512, 92); c.fillStyle = TINTA; c.fillRect(0, 90, 512, 7); }), rosto: rostos({ olho: '#7a1f5c' }, mancha('#ffe3f1', 96, 66, 26)), mao: '#ff4fb0', pe: '#8f6fe0',
      pecas: [...[-1, 1].flatMap(s => [[G.cone(0.24, 0.62, 8), '#ffcf3d', [s * 0.55, 0.98, 0.1], [0, 0, -s * 0.42]], [G.cilindro(0.36, 0.36, 0.2, 20), '#fff', [s * 1.06, 0, 0], [0, 0, Math.PI / 2]], [G.aro(0.24, 0.045), '#ff4fb0', [s * 1.17, 0, 0], [0, Math.PI / 2, 0], , 1], [G.aro(0.11, 0.045), '#ff4fb0', [s * 1.17, 0, 0], [0, Math.PI / 2, 0], , 1]]), [G.recorte(estrela3(0.27), 0.08), '#fff', [0, 0.62, 0.78], [-0.6, 0, 0]]] }),
    wou: () => ({ pele: pele('#e8d8f2'), rosto: rostos({ olho: '#5a2f9c' }, null, c => { c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(-42, 40); c.quadraticCurveTo(-16, 16, 0, 28); c.quadraticCurveTo(16, 16, 42, 40); c.stroke(); }), mao: '#fff', pe: '#3a2566',
      pecas: [[G.cilindro(0.98, 0.98, 0.12, 28), '#4a2f6b', [0, 0.62, 0]], [G.cilindro(0.66, 0.6, 0.95, 24), '#4a2f6b', [0, 1.12, 0]], [G.cilindro(0.635, 0.625, 0.2, 24), '#c9a2f5', [0, 0.8, 0], , , 1], ...[-1, 1].map(s => [G.bola(0.3, 12), '#fff', [s * 0.92, 0.08, -0.02], , [0.7, 1.15, 1]]), [G.bola(0.93, 18), '#5a4a86', [0, -0.42, -0.06], , [1.02, 0.66, 1.02]], [G.cilindro(0.05, 0.05, 1.5, 8), '#7a4a2b', [1.32, -0.25, 0.35]], [G.aro(0.14, 0.05, Math.PI), '#7a4a2b', [1.32, 0.5, 0.21], [0, Math.PI / 2, 0]]] }),
    gojo: () => ({ pele: pele('#ffe6d6', c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 84); c.fillRect(215, 0, 210, 170); }), rosto: rostos({ olho: '#0000', bochecha: '#ff7aa899' }, null, c => { c.clearRect(-90, -45, 180, 62); }), mao: '#ffe6d6', pe: '#1f2347',
      pecas: [[G.cilindro(1.03, 1.03, 0.42, 30), '#1f2347', [0, 0.16, 0]], [G.bola(0.95, 18), '#2b2f5c', [0, -0.5, -0.04], , [1.02, 0.6, 1.02]], ...Array.from({ length: 22 }, (_, i) => { const n = i < 9 ? 9 : i < 16 ? 7 : 6, j = i < 9 ? i : i < 16 ? i - 9 : i - 16, a = j / n * TAU + (i < 9 ? 0 : 0.4), q = i < 9 ? 1.05 : i < 16 ? 0.62 : 0.25; const d = V(Math.sin(a) * Math.sin(q), Math.cos(q), Math.cos(a) * Math.sin(q)), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); return [G.cone(0.32, 0.85, 6), i % 3 ? '#fff' : '#e4ecff', d.multiplyScalar(1.08).toArray(), [e.x, e.y, e.z]]; })] }),
  };
  const GATOS = ['#fff', '#ffb066', '#6b5a7d'];
  for (let i = 0; i < 3; i++) RECEITAS['gato' + i] = () => ({ pele: pele(GATOS[i], c => { if (i === 1) { c.fillStyle = '#ff9340'; for (const x of [95, 122, 149]) c.fillRect(x, 20, 12, 46); } }), rosto: rostos({ olho: i === 2 ? '#ffe37a' : TINTA, boca: i === 2 ? '#ffd9e6' : TINTA }), mao: GATOS[i], pe: GATOS[i],
    pecas: [...orelha(-1, GATOS[i], '#ff9ec4'), ...orelha(1, GATOS[i], '#ff9ec4'), [G.aro(0.42, 0.12, 3.6), GATOS[i], [0, 0.05, -1.32], [0, Math.PI / 2, 1]]] });

  // Moldes ficam prontos uma vez; cada bolinha em cena usa os mesmos.
  const moldes = {}, corpoG = G.bola(1, 28), calota = new T.SphereGeometry(1.012, 20, 16, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.85, 1.7);
  function molde(tipo) {
    if (moldes[tipo]) return moldes[tipo];
    const m = RECEITAS[tipo](); m.acessorios = colar(m.pecas); m.borda = colar([[G.bola(1, 20), TINTA], ...m.pecas], true);
    return moldes[tipo] = m;
  }
  const membroG = G.bola(1, 12);
  function criar(tipo) {
    const m = molde(tipo), g = new T.Group(), livre = { value: 0 }, corpo = new T.Group(), t = { livre };
    const c = new T.Mesh(corpoG, desenhado({ map: m.pele }, t)); c.castShadow = true;
    const r = new T.Mesh(calota, desenhado({ map: m.rosto[0], transparent: true }, t)), a = new T.Mesh(m.acessorios, desenhado({ vertexColors: true }, t)); a.castShadow = true;
    corpo.add(c, r, a, new T.Mesh(m.borda, contorno(t))); g.add(corpo);
    return { tipo, g, corpo, rosto: r.material, molde: m, livre, fase: Math.random() * 9 };
  }
  return { criar, tratar, desenhado, contorno, colar, G, U, molde, membroG, degraus, textura, papel, estrela3, coracao3 };
})();
