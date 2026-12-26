// A cidade em 3D. Lê o mundo e nunca altera nada nele. 1 unidade aqui é 1 metro, ou 100 px da simulação;
// o x e o y do mundo viram x e z, e a altura vira y.
const Cena = (() => {
  const T = THREE, B = Bonecos, { U, G, colar, tratar, desenhado } = B, E = 0.01, V = (x, y, z) => new T.Vector3(x, y, z);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P1 = V(0, 0, 0), P2 = V(0, 0, 0), ES = V(1, 1, 1), COR = new T.Color(), ALTO3 = V(0, 1, 0), FRENTE = V(1, 0, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  let ren, cena, cam, sol, ceu, chao, gramado, muros, espaco, ponteiros, praca, W = 0, H = 0, vw = 1, vh = 1, qualidade = 1, lento = 0, base = 1, plano;
  const olho = { giro: 0, sobe: 0.72, dist: 8, x: 0, y: 0, z: 0 };
  const I = {}; // malhas repetidas
  const estados = new Map(), elenco = new Map(), reserva = {}, tiros = {}, campos = [];

  // ---------- malhas repetidas ----------
  function repetir(nome, geo, mat, n, o = {}) {
    const m = I[nome] = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = !!o.sombra; m.receiveShadow = !!o.recebe;
    if (o.cores !== false) { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(T.DynamicDrawUsage); }
    m.instanceMatrix.setUsage(T.DynamicDrawUsage); cena.add(m); return m;
  }
  const comecar = nome => { I[nome].count = 0; };
  function por(nome, x, y, z, q, sx = 1, sy = sx, sz = sx, cor) {
    const m = I[nome], i = m.count; if (i >= m.instanceMatrix.count) return;
    m.setMatrixAt(i, M.compose(P1.set(x, y, z), q || Q.identity(), ES.set(sx, sy, sz))); if (cor && m.instanceColor) m.setColorAt(i, COR.set(cor)); m.count++;
  }
  const fechar = nome => { const m = I[nome]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };

  // Um bloco de prédio: parede, telhado, janelas e faixa, tudo numa malha. `parte` diz a cor de cada face.
  function geoBloco() {
    const p = [], n = [], q = [], h = 0.4;
    const face = (c, u, v, k, parte) => { const N = P2.crossVectors(u, v).normalize().clone(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const w = c.clone().addScaledVector(u, a).addScaledVector(v, b).addScaledVector(N, k); p.push(w.x, w.y, w.z); n.push(N.x, N.y, N.z); q.push(parte); } };
    face(V(0, h, 0), V(h, 0, 0), V(0, 0, -h), 0, 1); face(V(0, -h, 0), V(h, 0, 0), V(0, 0, h), 0, 3);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, N = V(Math.sin(a), 0, Math.cos(a)), L = V(Math.cos(a), 0, -Math.sin(a)), Y = V(0, 1, 0), em = (l, y) => N.clone().multiplyScalar(h).addScaledVector(L, l).addScaledVector(Y, y);
      face(em(0, 0), L.clone().multiplyScalar(h), Y.clone().multiplyScalar(h), 0, 0);
      face(em(0, -h + 0.035), L.clone().multiplyScalar(h), Y.clone().multiplyScalar(0.035), 0.006, 3);
      for (const s of [-1, 1]) { face(em(s * 0.2, 0.05), L.clone().multiplyScalar(0.135), Y.clone().multiplyScalar(0.165), 0.008, 4); face(em(s * 0.2, 0.05), L.clone().multiplyScalar(0.105), Y.clone().multiplyScalar(0.135), 0.014, 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('parte', new T.Float32BufferAttribute(q, 1)); return g;
  }
  const pintarBloco = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float parte, aSorte; attribute vec3 aTeto; uniform float uNoite;')
      .replace('#include <color_vertex>', `vColor = parte < 0.5 ? instanceColor : parte < 1.5 ? aTeto : parte < 2.5 ? (fract(aSorte * 7.31 + position.x * 3.1 + position.z * 5.7) < uNoite * 0.75 ? vec3(2.4, 1.75, 0.6) : vec3(0.24, 0.5, 0.85)) : parte < 3.5 ? aTeto * 0.62 : vec3(1.0);`);
  };
  pintarBloco.nome = 'bloco';
  function blocos(nome, n) {
    const g = geoBloco(); g.setAttribute('aTeto', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSorte', new T.InstancedBufferAttribute(new Float32Array(n), 1));
    return repetir(nome, g, desenhado({}, { fura: 1, extra: pintarBloco }), n, { sombra: true, recebe: true });
  }
  function porBloco(nome, x, y, z, q, e, predio, sorte, escuro = 0) {
    const m = I[nome], i = m.count, g = m.geometry; por(nome, x, y, z, q, e);
    COR.set(PREDIOS[predio % 6][1]).multiplyScalar(1 - escuro).toArray(m.instanceColor.array, i * 3); COR.set(PREDIOS[predio % 6][0]).multiplyScalar(1 - escuro).toArray(g.attributes.aTeto.array, i * 3); g.attributes.aSorte.array[i] = sorte;
  }

  // Brilho de borda, para esferas de energia.
  const halo = (cor, forca = 1, op = 1) => new T.ShaderMaterial({ uniforms: { cor: { value: new T.Color(cor) }, f: { value: forca }, op: { value: op } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying float b; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); b = 1.0 - abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 cor; uniform float f, op; varying float b; void main(){ gl_FragColor = vec4(cor * op * pow(b, f), 1.0); }' });
  const liso = (cor, o = {}) => new T.MeshBasicMaterial({ color: cor, ...o });
  const luzinha = (cor, op) => liso(cor, { transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false });
  const malha = (g, m, p, r, e) => { const q = new T.Mesh(g, m); if (p) q.position.set(...p); if (r) q.rotation.set(...r); if (e) q.scale.set(...[].concat(e, e, e).slice(0, 3)); return q; };
  const grupo = (...l) => { const g = new T.Group(); g.add(...l); return g; };

  // ---------- montagem ----------
  function iniciar(canvas) {
    ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
    cena = new T.Scene(); cena.background = new T.Color('#bfe6ff'); cena.fog = new T.Fog('#bfe6ff', 16, 48);
    cam = new T.PerspectiveCamera(46, 1, 0.1, 140);
    ceu = new T.HemisphereLight('#fff', '#d9c4ee', 1.9); sol = new T.DirectionalLight('#fff3dd', 2.1); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
    Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); cena.add(ceu, sol, sol.target);
    gramado = malha(new T.PlaneGeometry(260, 260), tratar(new T.MeshLambertMaterial({ color: '#a9dfb9' }), { some: 0.97 }), [17, -0.03, 10], [-Math.PI / 2, 0, 0]); cena.add(gramado);
    const morro = colar(Array.from({ length: 34 }, (_, i) => { const a = i * 6.283 / 34, r = 30 + (i % 5) * 4; return [G.bola(1, 14), i % 2 ? '#8fd3a6' : '#a9dfb9', [17 + Math.cos(a) * r * 1.25, -1.5, 9.6 + Math.sin(a) * r], , [6 + i % 4, 4 + (i * 7) % 5, 6]]; }));
    cena.add(malha(morro, tratar(new T.MeshLambertMaterial({ vertexColors: true }), { some: 0.97 })));
    const pt = new Float32Array(2400); for (let i = 0; i < 800; i++) { const u = acaso(i) * 2 - 1, a = acaso(i + 900) * 6.283, r = 45 + acaso(i + 70) * 30, k = Math.sqrt(1 - u * u); pt.set([17 + Math.cos(a) * k * r, u * r, 10 + Math.sin(a) * k * r], i * 3); }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(pt, 3)); espaco = new T.Points(ge, new T.PointsMaterial({ color: '#ffd9e6', size: 0.38, fog: false })); espaco.visible = false; cena.add(espaco);

    blocos('predios', 420); blocos('soltos', 100);
    const toon = o => desenhado({ vertexColors: true, ...o }, { fura: o?.fura ? 1 : 0 }), pt3 = (...l) => colar(l);
    repetir('porta', pt3([G.caixa(0.27, 0.5, 0.05), '#8a5a86', [0, 0.25, 0.42]], [G.caixa(0.21, 0.43, 0.03), '#ffe9f2', [0, 0.23, 0.45]], [G.bola(0.025, 8), '#d4123c', [0.07, 0.23, 0.48]], [G.caixa(0.46, 0.05, 0.2), '#ff6d90', [0, 0.56, 0.48]]), desenhado({ vertexColors: true }, { fura: 1 }), 60, { sombra: true, cores: false });
    const cv = B.papel(128, 128), c = cv.getContext('2d'); c.translate(64, 60); rosto(c, 78, 0, 0, 1);
    repetir('carinha', new T.PlaneGeometry(0.5, 0.5), tratar(liso('#fff', { map: B.textura(cv), transparent: true, depthWrite: false }), { fura: 1 }), 100, { cores: false });
    const folha = new T.IcosahedronGeometry(1, 2);
    repetir('arvore', pt3([G.cilindro(0.06, 0.1, 0.5, 8), '#a8704c', [0, 0.25, 0]], [folha, '#5cbf82', [-0.2, 0.62, 0.02], , 0.29], [folha, '#5cbf82', [0.21, 0.6, -0.04], , 0.28], [folha, '#6fcb90', [0.02, 0.62, 0.2], , 0.26], [folha, '#7ed39a', [0, 0.92, 0], , 0.33], ...Array.from({ length: 7 }, (_, i) => [G.bola(0.045, 6), '#ff9ec4', [Math.sin(i * 2.4) * 0.34, 0.6 + (i % 4) * 0.14, Math.cos(i * 2.4) * 0.34]])), desenhado({ vertexColors: true }, { fura: 1 }), 60, { sombra: true, cores: false });
    repetir('poste', pt3([G.cilindro(0.035, 0.05, 1.3, 8), '#5a4a86', [0, 0.65, 0]], [G.cilindro(0.14, 0.07, 0.1, 10), '#5a4a86', [0, 1.47, 0]], [G.bola(0.09, 8), '#5a4a86', [0, 0.04, 0]]), desenhado({ vertexColors: true }, { fura: 1 }), 40, { sombra: true, cores: false });
    repetir('lampada', G.bola(0.09, 10), liso('#fff'), 40);
    repetir('semaforo', pt3([G.cilindro(0.035, 0.045, 0.7, 8), '#5a4a86', [0, 0.35, 0]], [G.pilula(0.13, 0.34), '#5a4a86', [0, 0.92, 0]]), desenhado({ vertexColors: true }, { fura: 1 }), 12, { sombra: true, cores: false });
    repetir('farol', G.bola(0.075, 10), liso('#fff'), 40);
    const roda = (x, z) => [[G.cilindro(0.09, 0.09, 0.07, 14), '#3a2f5c', [x, 0.09, z], [Math.PI / 2, 0, 0]], [G.cilindro(0.045, 0.045, 0.08, 10), '#fff', [x, 0.09, z], [Math.PI / 2, 0, 0]]];
    const lata = (l, a, f) => { const s = new T.Shape(), r = 0.09; s.moveTo(-l + r, 0); s.lineTo(l - r, 0); s.quadraticCurveTo(l, 0, l, r); s.lineTo(l, a - r); s.quadraticCurveTo(l, a, l - r, a); s.lineTo(-l + r, a); s.quadraticCurveTo(-l, a, -l, a - r); s.lineTo(-l, r); s.quadraticCurveTo(-l, 0, -l + r, 0); const g = new T.ExtrudeGeometry(s, { depth: f, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -f / 2); return g; };
    repetir('carro', pt3([lata(0.36, 0.2, 0.34), '#fff', [0, 0.1, 0]], [lata(0.2, 0.2, 0.28), '#fff', [-0.04, 0.29, 0]], [G.caixa(0.3, 0.12, 0.37), '#6fa4dd', [-0.04, 0.4, 0]], [G.caixa(0.44, 0.12, 0.24), '#6fa4dd', [-0.04, 0.4, 0]], ...[-1, 1].flatMap(s => [[G.bola(0.045, 8), '#ffe98a', [0.38, 0.22, s * 0.12]], [G.bola(0.035, 8), '#ff3b5c', [-0.39, 0.22, s * 0.13]], ...roda(0.22, s * 0.18), ...roda(-0.22, s * 0.18)])), toon(), 24, { sombra: true });
    repetir('bonde', pt3([lata(0.42, 0.44, 0.38), '#ff6d90', [0, 0.12, 0]], [G.caixa(0.88, 0.1, 0.5), '#fff', [0, 0.27, 0]], [lata(0.38, 0.07, 0.34), '#fff6fa', [0, 0.57, 0]], [G.cilindro(0.012, 0.012, 0.3, 6), '#5a4a86', [0, 0.76, 0]], ...[-0.27, 0, 0.27].map(x => [G.caixa(0.18, 0.16, 0.46), '#6fa4dd', [x, 0.44, 0]]), [G.caixa(0.93, 0.15, 0.3), '#6fa4dd', [0, 0.44, 0]], [G.bola(0.05, 8), '#ffe98a', [0.47, 0.25, 0]], ...[-1, 1].flatMap(s => [...roda(0.26, s * 0.2), ...roda(-0.26, s * 0.2)])), toon(), 1, { sombra: true, cores: false });
    const cb = B.papel(256, 128), d = cb.getContext('2d'); d.fillStyle = '#fff'; d.fillRect(0, 0, 256, 128); d.fillStyle = '#ffffff'; d.save(); d.translate(64, 64); rosto(d, 46, 0, 0, 1); d.restore(); d.fillStyle = '#0002'; d.fillRect(170, 0, 14, 128); d.fillRect(208, 0, 14, 128);
    repetir('bola', G.bola(1, 18), desenhado({ map: B.textura(cb) }), 50, { sombra: true });
    repetir('caco', G.caixa(1.7, 1.1, 1.5), desenhado(), 100, { sombra: true });
    for (const [n, l] of [['membro', 0], ['membroLivre', 1]]) { const v = { value: l }; repetir(n, B.membroG, desenhado({}, { livre: v }), 260, { sombra: true }); const b = new T.InstancedMesh(B.membroG, B.contorno({ livre: v }, 0.17), 260); b.instanceMatrix = I[n].instanceMatrix; b.frustumCulled = false; I[n].borda = b; cena.add(b); }
    repetir('fagulha', G.bola(1, 12), liso('#fff'), 420); repetir('brilho', G.bola(1, 8), liso('#fff', { transparent: true, opacity: 0.85, depthWrite: false }), 400);

    // relógio da praça
    const cr = B.papel(512, 512), r = cr.getContext('2d'); r.scale(512 / 284, 512 / 284); disco(r, 142, 142, 142, '#c9a2f5'); disco(r, 142, 142, 128, '#fff'); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; coracao(r, 142 + Math.cos(a) * 105, 142 + Math.sin(a) * 105, i % 3 ? 5 : 9, i % 3 ? '#c9a2f5' : '#ff5fa2'); }
    praca = malha(G.cilindro(1.42, 1.42, 0.02, 48), tratar(new T.MeshLambertMaterial({ map: B.textura(cr) }), { some: 0.6 }), [0, 0.012, 0]); praca.receiveShadow = true;
    ponteiros = [[0.62, 0.09, '#4a1d4f'], [0.88, 0.05, '#d4123c']].map(([l, e, k]) => grupo(malha(G.caixa(l, 0.02, e), desenhado({ color: k }), [l / 2, 0.035, 0]))); cena.add(praca, ...ponteiros);

    // poderes que acompanham alguém
    I.inf = grupo(...Array.from({ length: 5 }, (_, i) => malha(G.bola(1, 32), halo('#49c8ff', 3.2, 0.75 - i * 0.05), 0, 0, 0.22 + CAMPO * E / 2 ** i))); 
    const trem = new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; varying vec2 u; void main(){ float a = u.x * 44.0, i = floor(a), s = fract(sin(i * 78.2) * 4375.5); float alto = 0.3 + 0.55 * s + 0.15 * sin(t * 3.0 + i * 1.7);
        float f = smoothstep(0.5, 0.08, abs(fract(a) - 0.5)) * smoothstep(alto, alto * 0.25, u.y) * (0.65 + 0.35 * sin(t * 5.0 + i * 2.3)); vec3 c = mix(mix(vec3(1.0, 0.98, 0.9), vec3(1.0, 0.62, 0.85), step(0.33, s)), vec3(0.55, 0.8, 1.0), step(0.66, s));
        gl_FragColor = vec4(c, f * 0.78 + 0.1 * smoothstep(0.6, 0.0, u.y)); }` });
    I.trem = grupo(malha(new T.CylinderGeometry(LUZ * E, LUZ * E, 3.4, 48, 1, true), trem, [0, 1.7, 0]), malha(new T.CylinderGeometry(LUZ * E * 0.93, LUZ * E * 0.93, 2.6, 48, 1, true), trem, [0, 1.3, 0], [0, 2, 0]), malha(new T.CircleGeometry(LUZ * E, 40), luzinha('#ffd98a', 0.22), [0, 0.03, 0], [-Math.PI / 2, 0, 0]));
    I.azar = grupo(malha(G.bola(1, 24), halo('#8a5cff', 2.2, 0.9), 0, 0, 0.5), malha(new T.RingGeometry(0.42, 0.5, 40), liso('#3a2566', { transparent: true, opacity: 0.8, side: T.DoubleSide }), [0, -0.19, 0], [-Math.PI / 2, 0, 0]));
    I.zero = grupo(malha(G.bola(1, 24), halo('#ffcf3d', 2.4, 1), 0, 0, 0.42)); I.pavio = grupo(malha(G.bola(1, 14), desenhado({ color: '#4a1d4f' }), [0, 0, 0], 0, 0.1), malha(G.cilindro(0.012, 0.012, 0.1, 6), liso('#fff'), [0, 0.12, 0]), malha(G.bola(1, 8), liso('#ffcf3d'), [0, 0.18, 0], 0, 0.035));
    I.choque = [0, 1, 2, 3, 4, 5].map(() => malha(new T.TorusGeometry(1, 0.05, 8, 48), luzinha('#fff', 1), 0, [Math.PI / 2, 0, 0]));
    I.onda = malha(G.bola(1, 40), halo('#fff', 2.5, 1)); I.bum = grupo(...[['#ff6a2e', 1], ['#ffb400', 0.8], ['#fff3c4', 0.55]].map(([k, e]) => malha(G.bola(1, 26), liso(k, { transparent: true, opacity: 0.8, fog: false }), 0, 0, e)));
    for (const k of ['inf', 'trem', 'azar', 'zero', 'pavio', 'onda', 'bum']) { I[k].visible = false; cena.add(I[k]); } cena.add(...I.choque);
    I.pinga = Array.from({ length: 14 }, () => malha(new T.CylinderGeometry(0.05, 0.16, 2.6, 10, 1, true), luzinha('#ffe9f8', 0.8))); cena.add(...I.pinga);
  }
  function terreno(w) {
    if (chao && W === w.W && H === w.H) return;
    W = w.W; H = w.H; plano = plantaDe(W, H); if (chao) { cena.remove(chao, ...muros); }
    const grande = piso(W, H), k = Math.min(1, 2752 / W), cv = B.papel(W * k, H * k); cv.getContext('2d').drawImage(grande, 0, 0, cv.width, cv.height); const tx = B.textura(cv); tx.anisotropy = 8;
    chao = malha(new T.PlaneGeometry(W * E, H * E), tratar(new T.MeshLambertMaterial({ map: tx }), { some: 0.72 }), [W * E / 2, 0, H * E / 2], [-Math.PI / 2, 0, 0]); chao.receiveShadow = true; cena.add(chao);
    const sebe = desenhado({ color: '#6fcb90' }, { some: 0.6 });
    muros = [[-0.12, H / 200, 0.28, H * E + 0.5], [W * E + 0.12, H / 200, 0.28, H * E + 0.5], [W / 200, -0.12, W * E + 0.5, 0.28], [W / 200, H * E + 0.12, W * E + 0.5, 0.28]].map(([x, z, a, b]) => { const m = malha(new T.BoxGeometry(a, 0.5, b), sebe.clone(), [x, 0.25, z]); tratar(m.material, { some: 0.6 }); m.castShadow = true; return m; }); cena.add(...muros);
    praca.position.set(W * E / 2, 0.012, H * E / 2); ponteiros.forEach((p, i) => p.position.set(W * E / 2, i * 0.012, H * E / 2));
    U.uAlvo.value.set(W * E / 2, 0, H * E / 2);
  }
  function ajustar(a, b, q) {
    vw = a; vh = b; base = q; if (!ren) return;
    ren.setPixelRatio(q * qualidade); ren.setSize(a, b, false); cam.aspect = a / b; const desce = b > 520 ? Math.min(130, b * 0.12) : 0; cam.setViewOffset(a, b, 0, desce, a, b); cam.updateProjectionMatrix();
  }
  // Se o aparelho não acompanha, a imagem perde definição antes de perder ritmo.
  function folego(dt) {
    lento = lento * 0.97 + dt * 0.03;
    if (lento > 0.03 && qualidade > 0.5) { qualidade = Math.max(0.5, qualidade * 0.85); lento = 0.018; ajustar(vw, vh, base); if (qualidade < 0.62 && sol.shadow.mapSize.x > 1024) { sol.shadow.mapSize.set(768, 768); sol.shadow.map?.dispose(); sol.shadow.map = null; } }
  }

  // ---------- quem se mexe ----------
  const estado = o => { const k = o.id || o; let s = estados.get(k); if (!s) estados.set(k, s = { q: new T.Quaternion().setFromAxisAngle(ALTO3, acaso(estados.size) * 6), x: o.x, y: o.y, z: o.z || 0, ang: 0, tomba: 0 }); return s; };
  // Rola conforme anda: o giro é a distância dividida pelo raio.
  function rolar(s, o, r, k = 1) {
    const dx = (o.x - s.x) * E, dz = (o.y - s.y) * E, dy = ((o.z || 0) - s.z) * E, d = Math.hypot(dx, dz); s.x = o.x; s.y = o.y; s.z = o.z || 0;
    if (d > 1e-5 && d < 1.2) s.q.premultiply(Q.setFromAxisAngle(P2.set(dz / d, 0, -dx / d), Math.min(1.2, d / r * k + Math.abs(dy) * k)));
    return s.q;
  }
  const local = (g, x, y, z, e) => M.makeTranslation(x, y, z).scale(ES.set(e, e, e)).premultiply(g.matrixWorld);
  function boneco(s, tipo, o, dt, solto) {
    let b = elenco.get(s.id); if (b && b.tipo !== tipo) { devolver(s.id); b = null; }
    if (!b) { b = (reserva[tipo] ||= []).pop() || B.criar(tipo); elenco.set(s.id, b); cena.add(b.g); b.ang = Math.atan2(s.vx, s.vy) || 0; b.tomba = 0; }
    b.vivo = true; b.livre.value = solto ? 1 : 0;
    const v = Math.hypot(s.vx, s.vy), k = calmo ? 0 : Math.min(1.3, v / 235), t = (solto ? o.t : o.tv) + b.fase, ar = s.ar && s.z > 2, tonto = s.tonto > 0;
    const quer = s.gs > 0.05 || s.gt > 0.3 ? Math.PI / 2 - (s.olhar || 0) : v > 25 && !tonto ? Math.atan2(s.vx, s.vy) : b.ang; b.ang += Math.atan2(Math.sin(quer - b.ang), Math.cos(quer - b.ang)) * Math.min(1, dt * 14);
    if (tonto && ar && !calmo) b.tomba += dt * 11; else { b.tomba = Math.atan2(Math.sin(b.tomba), Math.cos(b.tomba)); b.tomba *= Math.exp(-dt * 9); }
    const passo = ar ? 0 : k > 0.1 ? Math.abs(Math.sin(t * 11)) * 0.16 * k : calmo ? 0 : Math.sin(t * 2.6) * 0.025, estica = ar ? limitar((s.vz || 0) / 2600, -0.14, 0.2) : 0;
    const gr = s.roda > 0 && !calmo ? t * 18 : 0;
    b.g.position.set(s.x * E, ((s.z || 0) + s.r) * E, s.y * E); b.g.rotation.set(0, b.ang + gr, 0); b.g.scale.setScalar(s.r * E * (s.morto > 0 ? 0 : 1));
    b.corpo.position.y = passo + (b.molde.semPe ? 0.06 : 0.1); b.corpo.rotation.set(b.tomba + (ar || tonto ? 0 : k * 0.14), 0, ar ? 0 : Math.sin(t * 11) * 0.05 * k); b.corpo.scale.set(1 - estica * 0.5 + k * 0.02, 1 + estica - (k > 0.1 ? 0 : 0), 1 - estica * 0.5);
    b.rosto.map = b.molde.rosto[tonto || s.confusa > 0.3 || s.vazio > 0 ? 2 : t % 3.4 < 0.13 ? 1 : 0];
    b.g.updateMatrixWorld(true);
    const n = solto ? 'membroLivre' : 'membro', m = I[n], pe = Math.sin(t * 11) * 0.5 * k, bate = s.gs > 0 ? Math.max(0, s.gs * 6 - 0.4) : 0, sobe = ar ? 0.55 : 0;
    const membro = (g, x, y, z, e, cor) => { if (m.count < 260) { m.setMatrixAt(m.count, local(g, x, y, z, e)); m.setColorAt(m.count++, COR.set(cor)); } };
    for (const l of [-1, 1]) { membro(b.corpo, l * (1.1 + sobe * 0.15), -0.2 + sobe + (l > 0 ? Math.min(0.3, bate) : 0), 0.3 + pe * l * 0.6 + (l > 0 ? Math.min(0.7, bate) : 0), 0.25, b.molde.mao); if (!b.molde.semPe) membro(b.g, l * 0.42, -0.86 - (ar ? 0.12 : 0) + Math.max(0, pe * l) * 0.35, 0.12 - pe * l * 0.8, 0.27, b.molde.pe); }
    return b;
  }
  function devolver(id) { const b = elenco.get(id); cena.remove(b.g); (reserva[b.tipo] ||= []).push(b); elenco.delete(id); }

  // ---------- tiros ----------
  const vc = (...l) => malha(colar(l), desenhado({ vertexColors: true }));
  const rabo = (cor, l, e) => malha(new T.ConeGeometry(e, l, 8), luzinha(cor, 0.6), [-l / 2, 0, 0], [0, 0, Math.PI / 2]);
  const FEITIO = {
    punho: () => vc([G.bola(1, 14), '#fff', , , [0.14, 0.12, 0.12]], [G.bola(1, 10), '#fff', [0.03, 0.07, 0.07], , 0.06], [G.cilindro(0.09, 0.08, 0.08, 14), '#4a1d4f', [-0.13, 0, 0], [0, 0, Math.PI / 2]]),
    faca: () => vc([G.cone(0.05, 0.32, 4), '#eef4ff', [0.12, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.35]], [G.caixa(0.03, 0.12, 0.05), '#ffb400', [-0.05, 0, 0]], [G.cilindro(0.025, 0.025, 0.12, 8), '#4a1d4f', [-0.12, 0, 0], [0, 0, Math.PI / 2]]),
    bala: () => grupo(vc([G.pilula(0.04, 0.09), '#ffcf3d', , [0, 0, Math.PI / 2]]), rabo('#ffe37a', 0.55, 0.035)),
    raio: () => grupo(malha(G.joia(0.13), liso('#ffe98a'), 0, 0, [1.6, 0.8, 0.8]), rabo('#ffcf3d', 0.8, 0.07)),
    pedra: () => malha(new T.IcosahedronGeometry(0.11, 0), desenhado({ color: '#b9a9d6' })),
    chinelo: () => vc([G.pilula(0.075, 0.15), '#3fbfae', , [0, 0, Math.PI / 2], [1, 1, 0.4]], [G.aro(0.06, 0.016, Math.PI), '#ffe37a', [0.04, 0, 0.01], [Math.PI / 2, Math.PI / 2, 0]]),
    bomba: () => vc([G.bola(0.12, 14), '#ff7abf'], [G.cilindro(0.035, 0.035, 0.05, 8), '#4a1d4f', [0, 0.13, 0]], [G.bola(0.035, 8), '#ffcf3d', [0, 0.19, 0]]),
    energia: () => grupo(malha(G.bola(0.1, 14), liso('#2f7bff')), malha(G.bola(0.2, 16), halo('#3f8fff', 1.4, 1.4)), rabo('#6fb8ff', 0.5, 0.09)),
    unha: () => grupo(vc([G.cone(0.05, 0.2, 6), '#ff9fd0', , [0, 0, -Math.PI / 2], [1, 1, 0.5]]), malha(G.aro(0.1, 0.014), liso('#ffcf3d'), 0, [0, Math.PI / 2, 0]), malha(G.aro(0.15, 0.01), liso('#ff4fb0'), 0, [0, Math.PI / 2, 0]), rabo('#ff7abf', 0.5, 0.05)),
    act4: () => grupo(malha(G.bola(0.15, 16), liso('#fff6d6')), malha(G.bola(0.36, 20), halo('#ffcf3d', 1.3, 1.5)), ...[0.26, 0.36, 0.46].map((r, i) => malha(G.aro(r, 0.018), liso(i % 2 ? '#ff4fb0' : '#ffcf3d'), 0, [i, Math.PI / 2, 0])), rabo('#ffcf3d', 1.2, 0.16)),
    roxo: () => grupo(malha(G.bola(0.46, 26), liso('#5a14c8')), malha(G.bola(0.63, 30), halo('#b44dff', 1.1, 1.6)), malha(G.bola(0.8, 26), halo('#ff6bff', 3, 1)), malha(G.bola(0.2, 14), liso('#f4e2ff'))),
  };
  function pintarTiros(w, t) {
    const conta = {};
    for (const s of w.tiros) {
      const f = FEITIO[s.tipo]; if (!f) continue;
      const i = conta[s.tipo] = (conta[s.tipo] ?? -1) + 1, l = tiros[s.tipo] ||= []; let m = l[i]; if (!m) { l.push(m = f()); cena.add(m); m.traverse(q => { if (q.isMesh && !q.material.transparent) q.castShadow = true; }); }
      m.visible = true; m.position.set(s.x * E, ((s.z || 0) + s.r) * E, s.y * E);
      const a = calmo ? 0 : s.x * 0.03 + s.y * 0.03;
      m.quaternion.setFromUnitVectors(FRENTE, P2.set(s.vx, s.vz || 0, s.vy).normalize());
      if (s.tipo === 'pedra' || s.tipo === 'chinelo' || s.tipo === 'bomba') m.quaternion.copy(rolar(estado(s), s, 0.1));
      if (s.tipo === 'punho') m.material.color.set(COR_DE[s.dono] || '#ffb066');
      if (s.tipo === 'act4' || s.tipo === 'unha') m.children.forEach((q, k) => { if (q.geometry.type === 'TorusGeometry') q.rotation.x = a * (k % 2 ? 3 : -4) + k; });
      if (s.tipo === 'roxo' && !calmo) { m.children[1].scale.setScalar(1 + Math.sin(t * 22) * 0.06); for (let q = 0; q < 14; q++) { const b = acaso(q + Math.floor(t * 20)) * 6.28, r = 0.6 + acaso(q * 3 + Math.floor(t * 20)) * 0.5; por('brilho', m.position.x + Math.cos(b) * r, m.position.y + Math.sin(b * 1.7) * r, m.position.z + Math.sin(b) * r, null, 0.04, 0.04, 0.04, q % 2 ? '#ff6bff' : '#7a4dff'); } }
    }
    for (const k in tiros) tiros[k].forEach((m, i) => { if (i > (conta[k] ?? -1)) m.visible = false; });
  }
  const CAMPOS = {
    azul: () => grupo(malha(G.bola(0.13, 16), liso('#eaf6ff')), malha(G.bola(0.24, 20), liso('#2f7bff', { transparent: true, opacity: 0.75 })), malha(G.bola(0.6, 26), halo('#4aa8ff', 1.6, 1.5)), malha(G.bola(1, 30), halo('#4aa8ff', 4.5, 0.7))),
    vermelho: () => grupo(malha(G.bola(0.1, 16), liso('#fff')), malha(G.bola(0.18, 20), liso('#ff1f45', { transparent: true, opacity: 0.8 })), malha(G.bola(0.42, 26), halo('#ff3b5c', 1.4, 1.6))),
    vazio: () => grupo(malha(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 p; uniform float t; float a(vec3 q){ return fract(sin(dot(q, vec3(12.9, 78.2, 37.7))) * 43758.5); } void main(){ vec3 q = p * 22.0, c = floor(q); float s = a(c), d = length(fract(q) - 0.5); float e = smoothstep(0.34, 0.05, d) * step(0.82, s) * (0.6 + 0.4 * sin(t * 3.0 + s * 60.0));
        float n = 0.5 + 0.5 * sin(p.x * 7.0 + sin(p.y * 9.0 + t * 0.4) * 1.6 + p.z * 5.0); gl_FragColor = vec4(mix(vec3(0.02, 0.01, 0.07), vec3(0.16, 0.08, 0.36), n * n) + e * mix(vec3(0.6, 0.9, 1.0), vec3(1.0, 0.75, 1.0), a(c + 3.0)), 1.0); }` })),
      malha(new T.SphereGeometry(1, 40, 26), halo('#7fe3ff', 4, 0.8)), malha(new T.CircleGeometry(0.995, 48), liso('#0b0820'), [0, 0.012, 0], [-Math.PI / 2, 0, 0]), ...[0.2, 0.32, 0.46].map(r => malha(new T.RingGeometry(r, r + 0.012, 48), liso('#bfefff', { side: T.DoubleSide }), [0, 0.018, 0], [-Math.PI / 2, 0, 0]))),
  };
  const poolC = {};
  function pintarCampos(w, t) {
    const conta = {};
    for (const f of w.campos) {
      if (f.atraso > 0) continue;
      const i = conta[f.tipo] = (conta[f.tipo] ?? -1) + 1, l = poolC[f.tipo] ||= []; let m = l[i]; if (!m) { l.push(m = CAMPOS[f.tipo]()); cena.add(m); }
      const k = Math.min(1, f.vida * 2.5), x = f.x * E, y = (f.z || 0) * E, z = f.y * E; m.visible = true; m.position.set(x, y, z);
      if (f.tipo === 'vazio') { m.scale.setScalar(Math.max(0.01, ALCANCE_VAZIO * E * Math.min(1, (4 - f.vida) * 3 + 0.02) * Math.min(1, f.vida * 5))); m.children[0].material.uniforms.t.value = calmo ? 0 : t; continue; }
      m.scale.setScalar(k * (f.tipo === 'azul' ? 1 + Math.sin(t * 9) * 0.05 : 1));
      if (f.tipo === 'azul') for (let j = 0; j < 90; j++) { // o espaço escorrendo para o ponto
        const q = 1 - ((acaso(j) + (calmo ? 0 : t * (0.5 + acaso(j + 40) * 0.4))) % 1), r = ALCANCE_AZUL * E * q * q, a = acaso(j + 80) * 6.28 + (1 - q) * 7, u = (acaso(j + 120) - 0.35) * 1.5, h = Math.max(0.03, y + Math.sin(u) * r), e = 0.012 + 0.03 * (1 - q);
        por('brilho', x + Math.cos(a) * Math.cos(u) * r, h, z + Math.sin(a) * Math.cos(u) * r, null, e, e, e, j % 3 ? '#4aa8ff' : '#dff2ff');
      }
      else if (!(f.voa > 0)) { const q = 1 - f.vida / 0.32; for (let j = 0; j < 110; j++) { const a = acaso(j) * 6.28, u = acaso(j + 50) * 1.6 - 0.4, r = 3.3 * q * (0.55 + acaso(j + 99) * 0.45); por('brilho', x + Math.cos(a) * Math.cos(u) * r, Math.max(0.03, y + Math.sin(u) * r), z + Math.sin(a) * Math.cos(u) * r, null, 0.07 * (1 - q) + 0.01, undefined, undefined, j % 3 ? '#ff2f4f' : '#ffb0be'); } }
    }
    for (const k in poolC) poolC[k].forEach((m, i) => { if (i > (conta[k] ?? -1)) m.visible = false; });
  }
  function pintarBrilhos(w) {
    let aro = 0, pinga = 0;
    for (const b of w.brilhos) {
      const k = limitar((w.t - b.t) / 0.6, 0, 1), x = b.x * E, y = ((b.z || 0) + 25) * E, z = b.y * E;
      if (b.luz) { const m = I.pinga[pinga++]; if (m) { m.visible = true; m.position.set(x, 1.3, z); m.scale.set(1 - k * 0.8, 1, 1 - k * 0.8); m.material.opacity = 1 - k; } continue; }
      const m = I.choque[aro++], R = b.fogo ? b.fogo * E : b.vermelho ? 3.3 : 0.6;
      if (m) { m.visible = true; m.position.set(x, b.fogo ? 0.08 : y, z); m.scale.set(0.1 + R * Math.sqrt(k), 0.1 + R * Math.sqrt(k), b.fogo ? 2 : 1); m.material.opacity = 1 - k; m.material.color.set(b.vermelho ? '#ff2f4f' : b.fogo ? '#ffd9a0' : '#fff'); }
      const n = b.fogo ? 26 : 8;
      for (let i = 0; i < n; i++) {
        const a = acaso(i + b.x) * 6.28, u = acaso(i + b.y) * 1.5, r = R * (b.fogo ? 0.62 : 0.9) * Math.sqrt(k) * (0.4 + acaso(i * 3 + 7) * 0.6), e = b.fogo ? R * 0.17 * (1 - k) * (0.5 + acaso(i + 5)) + 0.01 : 0.035 * (1 - k) + 0.004;
        por('fagulha', x + Math.cos(a) * Math.cos(u) * r, y + Math.sin(u) * r + (b.fogo ? k * 0.3 : 0), z + Math.sin(a) * Math.cos(u) * r, null, e, e, e, b.fogo ? k < 0.25 ? '#fff3c4' : k < 0.5 ? i % 2 ? '#ffb400' : '#ff7a2e' : i % 3 ? '#8a6a9c' : '#ff7a2e' : i % 2 ? '#ff5fa2' : '#ffd52e');
      }
    }
    for (let i = aro; i < 6; i++) I.choque[i].visible = false; for (let i = pinga; i < 14; i++) I.pinga[i].visible = false;
  }

  // ---------- cidade ----------
  let vistas = null;
  function pintarCidade(w, noite) {
    const l = w.celulas; let igual = vistas && vistas.length === l.length; if (igual) for (let i = 0; i < l.length; i++) if (vistas[i] !== l[i]) { igual = false; break; }
    if (!igual) {
      vistas = l.slice(); for (const n of ['predios', 'porta', 'carinha']) comecar(n);
      const G3 = new T.Euler(), g = new T.Quaternion();
      for (let i = 0; i < l.length; i++) {
        if (!(l[i] > 0)) continue;
        const c = plano.celulas[i], x = c.x * E + 0.4, z = c.y * E + 0.4, dano = 1 - l[i] / RESISTE;
        porBloco('predios', x, c.z * E + 0.4, z, dano > 0.05 ? g.setFromEuler(G3.set((acaso(i) - 0.5) * dano * 0.14, (acaso(i + 7) - 0.5) * dano * 0.14, (acaso(i + 3) - 0.5) * dano * 0.14)) : null, 1, c.predio, acaso(i), dano * 0.3);
        if (c.porta) { por('porta', x, 0, z); if (l[i + 1] > 0 && c.n > 1) por('carinha', x, 1.42, z + 0.425); }
      }
      for (const n of ['predios', 'porta', 'carinha']) fechar(n); for (const a of ['aTeto', 'aSorte']) I.predios.geometry.attributes[a].needsUpdate = true;
    }
    for (const n of ['arvore', 'poste', 'lampada', 'semaforo', 'farol']) comecar(n);
    const fase = faseSemaforo(w.t);
    for (const f of w.fixos) {
      const x = f.x * E, z = f.y * E;
      if (f.tipo === 'arvore') por('arvore', x, 0, z, Q.setFromEuler(new T.Euler(0, f.x, calmo ? 0 : Math.sin(w.t * 1.4 + f.x) * 0.025)), f.r / 20);
      else if (f.tipo === 'poste') { por('poste', x, 0, z); por('lampada', x, 1.38, z, null, 1, 1, 1, noite > 0.15 ? '#ffe37a' : '#efe9ff'); }
      else if (f.tipo === 'semaforo') { por('semaforo', x, 0, z); [['#ff3b5c', 2], ['#ffcf3d', 1], ['#35d07f', 0]].forEach(([k, q], i) => { for (const s of [-1, 1]) por('farol', x, 1.06 - i * 0.15, z + s * 0.085, null, 1, 1, 1, fase === q ? k : '#4b3c70'); }); }
    }
    for (const n of ['arvore', 'poste', 'lampada', 'semaforo', 'farol']) fechar(n);
  }
  function pintarCoisas(w, dt) {
    for (const n of ['carro', 'bonde', 'bola', 'caco', 'soltos', 'membro', 'membroLivre', 'fagulha', 'brilho']) comecar(n);
    const g = new T.Quaternion();
    for (const c of veiculos(w)) {
      const s = estado(c); if (s.novo === undefined) { s.novo = 1; s.q.identity(); }
      if (c.solto && (c.ar || Math.abs(c.giro || 0) > 3)) rolar(s, c, 0.45, c.ar ? 0.9 : 0.12); else { s.q.slerp(Q.identity(), Math.min(1, dt * 8)); s.x = c.x; s.y = c.y; s.z = c.z || 0; }
      g.setFromAxisAngle(ALTO3, -c.ang).premultiply(s.q);
      P2.set(0, -0.28, 0).applyQuaternion(s.q); // gira pelo meio, não pelas rodas
      por(c.id === 'carrinho' ? 'bonde' : 'carro', c.x * E + P2.x, (c.z || 0) * E + 0.28 + P2.y, c.y * E + P2.z, g, 1, 1, 1, CARROS[(c.cor || 0) % 7]);
    }
    w.bolas.forEach(b => por('bola', b.x * E, ((b.z || 0) + b.r) * E, b.y * E, rolar(estado(b), b, b.r * E), b.r * E, undefined, undefined, U.uBrasa.value > 0.02 ? COR.set(b.cor).lerp(new T.Color('#ff5a1f'), U.uBrasa.value).getStyle() : b.cor));
    for (const o of w.cacos) {
      const q = rolar(estado(o), o, o.r * E * 1.3), e = Math.min(1, o.vida * 1.5);
      if (o.bloco) porBloco('soltos', o.x * E, ((o.z || 0) + o.r) * E, o.y * E, q, 0.85 * e, o.cor, 0.99);
      else por('caco', o.x * E, ((o.z || 0) + o.r * 0.7) * E, o.y * E, q, o.r * E * e * 0.95, undefined, undefined, typeof o.cor === 'number' ? PREDIOS[o.cor % 6][Math.floor(o.r) % 3] : o.cor === 'arvore' ? '#5cbf82' : '#5a4a86');
    }
    for (const a of ['aTeto', 'aSorte']) I.soltos.geometry.attributes[a].needsUpdate = true;
  }

  const dia = new T.Color('#bfe6ff'), breu = new T.Color('#2b2a63'), rubro = new T.Color('#2a0413'), cinza = new T.Color('#aeb6dc'), fundo = new T.Color();
  // ---------- o quadro ----------
  // o: { tv, t, dt, ritmo, apagado, soltos, real, onda, racha, tinta, zero, armada, poderes, bum }
  function pintar(w, o) {
    if (!ren) return;
    terreno(w); if (estados.size > 900) estados.clear();
    const noite = noiteDe(o.tv), velho = desgaste(w.t), { dt } = o, apaga = o.apagado ? 1 : 0;
    U.uApaga.value += (apaga - U.uApaga.value) * Math.min(1, dt * 14); if (Math.abs(apaga - U.uApaga.value) < 0.02) U.uApaga.value = apaga;
    U.uRaio.value = o.onda ? o.onda.r * E : 0; if (o.onda) U.uOnda.value.set(o.onda.x * E, (o.onda.z || 0) * E, o.onda.y * E);
    U.uRacha.value = o.racha || 0; U.uFase.value = o.t * (calmo ? 0.5 : 2.5); U.uTinta.value.set(o.tinta || '#fff'); U.uNoite.value = noite; U.uBrasa.value = o.brasa || 0;
    fundo.copy(dia).lerp(breu, Math.max(noite * 0.85, velho)).lerp(rubro, U.uApaga.value); if (o.onda && o.onda.r > 3000) fundo.lerp(cinza, 0.85); cena.background.copy(fundo); cena.fog.color.copy(fundo);
    espaco.visible = U.uApaga.value > 0.1 || velho > 0.3; if (espaco.visible && !calmo) espaco.rotation.y = 0;
    ceu.intensity = 1.55 - noite * 0.7; sol.intensity = 1.75 - noite * 1.2; sol.color.set(noite > 0.5 ? '#b9c4ff' : '#fff3dd');
    const a = o.tv * TAU / 90 + 0.9; P1.set(Math.cos(a) * 0.62, 1, 0.45 + Math.sin(a) * 0.4).normalize().multiplyScalar(24);
    const px = Math.round(olho.x * E * 8) / 8, pz = Math.round(olho.y * E * 8) / 8; sol.target.position.set(px, 0, pz); sol.position.copy(sol.target.position).add(P1);
    muros.forEach((m, k) => { m.visible = w.paredes[k] < 1; m.material.color.set('#6fcb90').lerp(COR.set('#ff5a1f'), Math.min(1, w.paredes[k] * 1.2)); });
    praca.visible = velho < 0.6; ponteiros.forEach((p, i) => { p.visible = praca.visible; p.rotation.y = -(w.t / [60, 6][i] * TAU - Math.PI / 2); });
    pintarCidade(w, noite); pintarCoisas(w, dt);

    for (const b of elenco.values()) b.vivo = false;
    const soltos = o.soltos || [];
    for (const s of stands(w)) if (!(o.real && s.id === 'jogador')) boneco(s, s.copia || s.id, o, dt, soltos.includes(s.id));
    for (const p of gente(w)) boneco(p, 'gato' + p.pelo, o, dt);
    if (o.real) boneco({ ...o.real, id: 'real', tonto: 0 }, 'jogador', o, dt, true);
    for (const [id, b] of elenco) if (!b.vivo) devolver(id);
    for (const n of ['membro', 'membroLivre']) I[n].borda.count = I[n].count;

    const seguir = (k, s, liga, dy = 0) => { I[k].visible = !!liga && semEu(s) && !(s.morto > 0); if (I[k].visible) I[k].position.set(s.x * E, ((s.z || 0) + s.r) * E + dy, s.y * E); return I[k].visible; };
    if (seguir('inf', w.gojo, w.gojo.infinito && o.poderes) && !calmo) I.inf.children.forEach((m, i) => m.scale.setScalar(0.22 + CAMPO * E / 2 ** (i + (o.t * 0.5) % 1)));
    if (seguir('trem', w.d4c, w.d4c.trem)) { I.trem.position.y = (w.d4c.z || 0) * E; I.trem.children[0].material.uniforms.t.value = calmo ? 0 : o.t; I.trem.rotation.y = calmo ? 0 : o.t * 0.25; }
    if (seguir('azar', w.wou, w.wou.ativo && o.poderes)) I.azar.children[1].scale.setScalar(1 + (calmo ? 0 : Math.sin(o.t * 4) * 0.12));
    seguir('zero', w.ger, o.zero && o.poderes); if (seguir('pavio', w.kq, o.armada && o.poderes, 0.55)) I.pavio.children[2].scale.setScalar(0.035 + Math.sin(o.t * 30) * 0.012);
    for (const s of vivos(w)) if (s.azar > 0.15 && w.wou.ativo && o.poderes) for (let i = 0; i < 16; i++) { const q = (acaso(i) + o.t * 0.9) % 1, b = i * 2.4; por('fagulha', (s.x + Math.cos(b) * (s.r + 14)) * E, ((s.z || 0) + s.r * 2 + 60 - q * 70) * E, (s.y + Math.sin(b) * (s.r + 14)) * E, null, 0.022 * s.azar, 0.05 * s.azar, 0.022 * s.azar, i % 3 ? '#3a2566' : '#ff3b5c'); }
    pintarTiros(w, o.t); pintarCampos(w, o.t); pintarBrilhos(w);
    I.onda.visible = !!o.onda && o.onda.r < 3000; if (I.onda.visible) { I.onda.position.copy(U.uOnda.value); I.onda.scale.setScalar(U.uRaio.value); }
    I.bum.visible = !!o.bum; if (o.bum) { I.bum.position.set(o.bum.x * E, 0.2, o.bum.y * E); I.bum.scale.setScalar(Math.max(0.01, 20 * Math.sin(Math.min(1, o.bum.k * 1.15) * Math.PI))); I.bum.children.forEach(m => { m.material.opacity = 0.85 * (1 - o.bum.k * 0.6); }); }
    for (const n of ['carro', 'bonde', 'bola', 'caco', 'soltos', 'membro', 'membroLivre', 'fagulha', 'brilho']) fechar(n);
    ren.render(cena, cam);
  }

  // A câmera gira em volta de quem é seguido. O que ficar no meio abre um buraco.
  function filmar(x, y, z, zoom) {
    olho.x = x; olho.y = y; olho.z = z;
    const d = olho.dist = 6.3 / zoom * (vw < vh ? 1.3 : 1), c = Math.cos(olho.sobe);
    U.uAlvo.value.set(x * E, z * E + 0.25, y * E); if (!cam) return;
    cam.position.set(x * E + Math.sin(olho.giro) * c * d, z * E + 0.3 + Math.sin(olho.sobe) * d, y * E + Math.cos(olho.giro) * c * d); cam.lookAt(U.uAlvo.value); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  // Onde um ponto do mundo cai na tela, e quantos pixels vale cada px do mundo ali.
  const pj = V(0, 0, 0);
  function projetar(x, y, z = 0) {
    if (!cam) return null;
    pj.set(x * E, z * E, y * E).applyMatrix4(cam.matrixWorldInverse); const f = -pj.z; if (!(f > 0.4 && f < 60)) return null;
    pj.applyMatrix4(cam.projectionMatrix); return { x: (pj.x + 1) / 2 * vw, y: (1 - pj.y) / 2 * vh, k: vh / 2 / Math.tan(cam.fov * Math.PI / 360) / f * E, f };
  }

  // Foto do grupo, para a entrada.
  let palco;
  function retrato(cv, t) {
    if (!ren) return;
    const c = cv.getContext('2d');
    if (!palco) {
      const s = new T.Scene(), rs = B.papel(440, 300), k = rs.getContext('2d'); k.fillStyle = '#ffc93c'; k.fillRect(0, 0, 440, 300); for (let i = 0; i < 12; i++) { k.fillStyle = '#ffd96b'; k.beginPath(); k.moveTo(220, 170); k.arc(220, 170, 420, i * TAU / 12, i * TAU / 12 + 0.26); k.fill(); }
      s.background = B.textura(rs); const l = new T.DirectionalLight('#fff3dd', 2.1); l.position.set(3, 7, 9); s.add(new T.HemisphereLight('#fff', '#e8d0f0', 2), l);
      const cm = new T.PerspectiveCamera(24, 440 / 300, 0.1, 60); cm.position.set(0, 2.6, 21); cm.lookAt(0, 1.75, 0);
      const l1 = ['mandom', 'ger', 'wou', 'ceu', 'd4c'], l2 = ['kq', 'jogador', 'dio', 'gojo', 'tusk'], g = [...l1.map((q, i) => [q, (i - 2) * 2.55, 3.1, -2.2]), ...l2.map((q, i) => [q, (i - 2) * 2.5, 0.55, 1.2])].map(([q, x, y, z], i) => { const b = B.criar(q); b.livre.value = 1; b.g.position.set(x, y, z); b.y = y; b.g.rotation.y = -x * 0.035; s.add(b.g); for (const d of [-1, 1]) for (const [px, py, pz, e, kq] of [[1.1, -0.2, 0.3, 0.25, b.molde.mao], ...(b.molde.semPe ? [] : [[0.42, -0.9, 0.12, 0.27, b.molde.pe]])]) b.g.add(malha(B.membroG, desenhado({ color: kq }, { livre: b.livre }), [d * px, py, pz], 0, e), malha(B.membroG, B.contorno({ livre: b.livre }, 0.17), [d * px, py, pz], 0, e)); b.i = i; return b; });
      palco = { s, cm, g };
    }
    for (const b of palco.g) { const q = t + b.i * 1.3; b.g.position.y = b.y + (calmo ? 0 : Math.abs(Math.sin(q * 2.2)) * 0.16); b.rosto.map = b.molde.rosto[q % 3.4 < 0.13 ? 1 : 0]; }
    const l = Math.min(vw, 640), a = Math.min(vh, l * 300 / 440), la = a * 440 / 300, r = ren.getPixelRatio(); ren.setViewport(0, 0, la, a); ren.setScissor(0, 0, la, a); ren.setScissorTest(true); const u = U.uRaio.value; ren.render(palco.s, palco.cm); U.uRaio.value = u; ren.setScissorTest(false); ren.setViewport(0, 0, vw, vh);
    c.clearRect(0, 0, cv.width, cv.height); c.drawImage(ren.domElement, 0, ren.domElement.height - a * r, la * r, a * r, 0, 0, cv.width, cv.height);
  }
  return { iniciar, ajustar, pintar, filmar, projetar, retrato, folego, olho, get tela() { return ren?.domElement; }, get pronta() { return !!ren; }, info: () => ren.info.render };
})();
