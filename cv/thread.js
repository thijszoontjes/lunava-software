/* The 3D world behind /cv: the same glowing thread as /journey, now running down the whole page.
   The camera follows the scroll; at depth 0 one world unit moves exactly with the text. */
import * as THREE from '../journey/vendor/three.min.js?v=20261223-v2';

const canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('plain');
}
if (renderer) start();

function start() {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const sections = [...document.querySelectorAll('main > section')];
  const themes = sections.map((s) => s.dataset.theme.split(',').map((c) => new THREE.Color(c)));
  const scene = new THREE.Scene();
  const FOV = 24, DIST = 34.25;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 110);
  const VIEW = 2 * DIST * Math.tan((FOV * Math.PI) / 360); // world height of the screen at depth 0
  const paper = new THREE.Color('#fbf8f2');
  const white = new THREE.Color('#ffffff');
  scene.add(new THREE.HemisphereLight('#ffffff', '#cbbfe8', 2.3));
  const sun = new THREE.DirectionalLight('#fff4e6', 1.5);
  sun.position.set(-4, 7, 8);
  scene.add(sun);

  /* soft aurora sky */
  const skyUniforms = { uA: { value: themes[0][0].clone() }, uB: { value: themes[0][1].clone() }, uT: { value: 0 }, uAspect: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyUniforms, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform vec3 uA,uB; uniform float uT,uAspect; varying vec2 v;
      float blob(vec2 c,float r){ vec2 d=v-c; d.x*=uAspect; return exp(-dot(d,d)/(r*r)); }
      void main(){
        vec3 base=mix(vec3(0.984,0.956,0.930),vec3(0.940,0.945,0.985),smoothstep(0.,1.,v.y))*0.985;
        float a=blob(vec2(0.82+0.06*sin(uT*.11),0.68+0.08*cos(uT*.13)),0.52);
        float b=blob(vec2(0.14+0.08*cos(uT*.09),0.18+0.07*sin(uT*.12)),0.55);
        vec3 col=mix(base,uA,0.05);
        col=mix(col,uA,a*0.5);
        col=mix(col,uB,b*0.42);
        col+=fract(sin(dot(v*913.1,vec2(12.9,78.2)))*43758.5)*0.012-0.006;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* shared pieces */
  const threadUniforms = { uT: { value: 0 }, uHead: { value: 0 }, uC1: { value: themes[0][0].clone() }, uC2: { value: themes[0][1].clone() }, uLen: { value: 1 }, uDim: { value: 1 } };
  const dot = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    stops.forEach(([at, alpha]) => g.addColorStop(at, `rgba(255,255,255,${alpha})`));
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot([[0, 1], [0.22, 0.9], [0.5, 0.4], [1, 0]]), transparent: true, depthWrite: false }));
  bead.add(halo);
  scene.add(bead);
  const SPARKS = 50;
  const sparkAt = new Float32Array(SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkAt, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.11, map: dot([[0, 1], [0.35, 1], [1, 0]]), transparent: true, depthWrite: false }));
  sparks.frustumCulled = false;
  sparks.visible = !reduced;
  scene.add(sparks);

  /* ---------- floating things: planets, dice, candy rings, gems and knots ---------- */
  // a soft studio for the glossy surfaces to reflect
  const studio = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, '#d9cdf5'); bg.addColorStop(0.62, '#f3c9bd'); bg.addColorStop(1, '#6f628f');
    x.fillStyle = bg; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#ffffff';
    for (const [px, py, pw, ph] of [[40, 40, 90, 46], [220, 18, 46, 90], [380, 56, 100, 26], [310, 112, 16, 60]]) {
      x.beginPath(); x.roundRect(px, py, pw, ph, 12); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  scene.environment = studio;
  scene.environmentIntensity = 0.55;

  // patterns are drawn in white and grey, the section colour is multiplied over them
  function pattern(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    draw(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return t;
  }
  const grey = (v) => `rgb(${v},${v},${v})`;
  const bands = pattern(512, 256, (x, w) => {
    for (const [y, h, v] of [[18, 10, 205], [40, 26, 232], [78, 6, 180], [96, 38, 214], [146, 8, 255], [158, 22, 188], [196, 12, 226], [222, 18, 200]]) {
      x.fillStyle = grey(v); x.beginPath(); x.moveTo(0, y);
      for (let i = 0; i <= w; i += 8) x.lineTo(i, y + Math.sin((i / w) * Math.PI * 4 + y) * 4);
      for (let i = w; i >= 0; i -= 8) x.lineTo(i, y + h + Math.sin((i / w) * Math.PI * 6 + y) * 3);
      x.fill();
    }
    for (let i = 0; i < 26; i++) { x.fillStyle = grey(i % 3 ? 170 : 255); x.beginPath(); x.ellipse((i * 137) % w, 30 + (i * 71) % 196, 3 + (i % 4) * 2, 2 + (i % 3) * 2, 0, 0, 7); x.fill(); }
  });
  const dice = pattern(256, 256, (x) => {
    x.strokeStyle = grey(190); x.lineWidth = 12; x.beginPath(); x.roundRect(42, 42, 172, 172, 40); x.stroke();
    x.strokeStyle = grey(225); x.lineWidth = 5; x.beginPath(); x.roundRect(68, 68, 120, 120, 26); x.stroke();
    x.fillStyle = grey(175); x.beginPath(); x.arc(128, 128, 24, 0, 7); x.fill();
  });
  const stripes = pattern(128, 64, (x) => {
    x.fillStyle = grey(190);
    x.beginPath(); x.moveTo(0, 0); x.lineTo(48, 0); x.lineTo(112, 64); x.lineTo(64, 64); x.fill();
    x.fillStyle = grey(225); x.fillRect(120, 0, 8, 64);
  }, 14, 1);

  const soft = (() => {
    // a soft cube: a box with its corners pushed towards a sphere
    const g = new THREE.BoxGeometry(1, 1, 1, 12, 12, 12), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(clamp(v.x, -0.32, 0.32), clamp(v.y, -0.32, 0.32), clamp(v.z, -0.32, 0.32));
      v.sub(c).normalize().multiplyScalar(0.18).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  })();
  const gemGeo = new THREE.IcosahedronGeometry(0.56, 0);
  const geos = {
    planet: new THREE.SphereGeometry(0.5, 40, 28),
    moon: new THREE.SphereGeometry(0.09, 16, 12),
    hoop: new THREE.TorusGeometry(0.78, 0.022, 8, 90),
    hoop2: new THREE.TorusGeometry(0.9, 0.009, 6, 90),
    dice: soft,
    candy: new THREE.TorusGeometry(0.45, 0.17, 20, 56),
    gem: gemGeo,
    edges: new THREE.EdgesGeometry(gemGeo),
    knot: new THREE.TorusKnotGeometry(0.34, 0.105, 120, 14),
  };
  const gloss = { roughness: 0.22, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.12 };
  const cache = new Map();
  function material(kind, hex) {
    const key = `${kind}${hex}`;
    if (cache.has(key)) return cache.get(key);
    let m;
    if (kind === 'edge') m = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
    else {
      const extra = { planet: { map: bands }, dice: { map: dice }, candy: { map: stripes }, gem: { flatShading: true, metalness: 0.35, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.6 }, knot: { metalness: 0.3 }, trim: {} }[kind];
      m = new THREE.MeshPhysicalMaterial({ ...gloss, ...extra, color: hex });
    }
    cache.set(key, m);
    return m;
  }
  function thing(kind, main, accent, rand) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geos[kind], material(kind, main)));
    if (kind === 'gem') g.add(new THREE.LineSegments(geos.edges, material('edge', '')));
    let moon = null;
    if (kind === 'planet') {
      const r = rand();
      if (r < 0.6) {
        for (const geo of [geos.hoop, geos.hoop2]) {
          const ring = new THREE.Mesh(geo, material('trim', accent));
          ring.rotation.x = Math.PI / 2 - 0.35;
          g.add(ring);
        }
      }
      if (r > 0.35) { moon = new THREE.Mesh(geos.moon, material('trim', accent)); g.add(moon); }
    }
    g.userData.moon = moon;
    return g;
  }
  // tiny four-point glints in between
  const glint = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.beginPath(); x.moveTo(32, 2);
    for (const [px, py] of [[62, 32], [32, 62], [2, 32], [32, 2]]) x.quadraticCurveTo(32, 32, px, py);
    x.fill();
    return new THREE.CanvasTexture(c);
  })();
  let things = [];

  /* ---------- the world, rebuilt when the page changes size ---------- */
  let world = null, curve = null, table = [], unit = 1, anchors = [], vw = 0, vh = 0, docH = 0;

  function threadMesh(group, path, radius, sides, { solid = true, alpha = 1, white: w = 0, segments }) {
    const geo = new THREE.TubeGeometry(path, segments, radius, sides, false);
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...threadUniforms, uAlpha: { value: alpha }, uWhite: { value: w } },
      transparent: true, depthWrite: solid,
      vertexShader: 'varying vec2 v; varying float face; void main(){ v=uv; vec4 mv=modelViewMatrix*vec4(position,1.); face=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }',
      fragmentShader: `
        uniform float uT,uHead,uAlpha,uWhite,uLen,uDim; uniform vec3 uC1,uC2; varying vec2 v; varying float face;
        void main(){
          float s=v.x*uLen;
          vec3 col=mix(uC1,uC2,0.5+0.5*sin(s*0.5-uT*2.2));
          float comet=pow(fract(s/6.-uT*1.0),7.);
          float lit=1.-smoothstep(uHead-0.005,uHead+0.012,v.x);   // behind the bead the thread glows, ahead it waits
          col=mix(col,vec3(1.),uWhite);
          ${solid ? `
          col=mix(col,vec3(1.),max(smoothstep(0.92,1.,face)*0.7,comet*0.85*lit));
          float a=uAlpha*mix(0.32,1.,lit);` : `
          col=mix(col,vec3(1.),comet*0.4);
          float a=uAlpha*pow(face,2.2)*(1.+comet*1.6)*mix(0.12,1.,lit);`}
          gl_FragColor=vec4(col,a*uDim);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.userData.own = true;
    group.add(m);
  }

  function build() {
    if (world) {
      // the shapes share their geometry and material and stay; the thread and glints are rebuilt
      world.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } });
      scene.remove(world);
    }
    world = new THREE.Group();
    scene.add(world);
    unit = VIEW / vh; // world units per CSS pixel
    const narrow = vw <= 860;
    const half = (vw * unit) / 2;
    const at = (px, py, z = 0) => {
      // place a point so that it appears at (px, py) on the page, whatever its depth
      const k = (DIST - z) / DIST;
      return new THREE.Vector3((px - vw / 2) * unit * k, -py * unit, z);
    };
    const bands_ = sections.map((s) => ({ top: s.offsetTop, h: s.offsetHeight }));
    const margin = Math.max(14, (vw - Math.min(1040, vw - 40)) / 2); // free space beside the text

    // the thread weaves: it crosses between sections and runs beside (or behind) the content
    const pts = [at(vw * 1.08, -vh * 0.1, 2)];
    if (narrow) pts.push(at(vw * 0.9, vh * 0.16, -1), at(vw * 0.1, vh * 0.52, -3));
    else pts.push(at(vw * 0.72, vh * 0.1, -5), at(vw * 0.49, vh * 0.5, -3), at(vw * 0.62, vh * 0.92, 1));
    bands_.slice(1).forEach((b, i) => {
      const left = i % 2 === 0;
      const edge = left ? margin * 0.5 : vw - margin * 0.5;
      const other = left ? vw - margin * 0.5 : margin * 0.5;
      pts.push(at(vw * (left ? 0.62 : 0.38), b.top + 20, -5));
      pts.push(at(edge, b.top + Math.min(b.h * 0.2, vh * 0.55), 0.5));
      const loops = Math.floor(b.h / (vh * 1.25));
      for (let k = 1; k <= loops; k++) {
        const y = b.top + (b.h * k) / (loops + 1);
        pts.push(at(vw / 2, y, -7), at(k % 2 ? other : edge, y + vh * 0.45, -0.5));
      }
    });
    const end = bands_[bands_.length - 1];
    pts.push(at(vw * 0.5, end.top + end.h * 0.86, -1), at(vw * 0.5, end.top + end.h + vh * 0.5, -4));
    pts.sort((a, b) => b.y - a.y);
    curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = pts.length * 60;
    const length = curve.getLength();
    threadUniforms.uLen.value = length;
    threadUniforms.uDim.value = narrow ? 0.8 : 1;
    const segments = Math.min(1800, Math.round(length * 7));
    const thick = narrow ? 0.62 : 1;
    threadMesh(world, curve, 0.07 * thick, 10, { segments });
    threadMesh(world, curve, 0.24 * thick, 12, { solid: false, alpha: 0.5, segments });
    threadMesh(world, curve, 0.62 * thick, 12, { solid: false, alpha: 0.2, segments });
    for (const phase of [0, Math.PI]) {
      const path = new THREE.Curve();
      const up = new THREE.Vector3(0, 0, 1), side = new THREE.Vector3(), other = new THREE.Vector3(), dir = new THREE.Vector3();
      path.getPointAt = path.getPoint = (u, out = new THREE.Vector3()) => {
        curve.getPointAt(u, out);
        curve.getTangentAt(u, dir);
        side.crossVectors(dir, up).normalize();
        other.crossVectors(dir, side);
        const turn = (u * length) / 3.6 * Math.PI * 2 + phase;
        return out.addScaledVector(side, Math.cos(turn) * 0.2 * thick).addScaledVector(other, Math.sin(turn) * 0.2 * thick);
      };
      path.computeFrenetFrames = (n) => curve.computeFrenetFrames(n);
      threadMesh(world, path, 0.018 * thick, 5, { white: phase ? 0.28 : 0, segments: segments * 2 });
    }
    table = Array.from({ length: 1400 }, (_, k) => ({ u: k / 1399, y: curve.getPointAt(k / 1399).y }));

    /* floating shapes along both sides, coloured by the section they pass */
    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const color = new THREE.Color();
    anchors = bands_.map((b) => (b.top + b.h / 2) * unit);
    const sectionAt = (py) => { let i = 0; while (i < bands_.length - 1 && py > bands_[i + 1].top) i++; return i; };
    const tone = (c, lift) => `#${color.copy(c).lerp(white, lift).getHexString()}`;
    const kinds = ['planet', 'dice', 'planet', 'candy', 'gem', 'planet', 'knot', 'dice', 'candy'];
    const count = Math.round((docH / vh) * (narrow ? 5 : 13));
    things = [];
    for (let i = 0; i < count; i++) {
      // spread evenly down the page with a little jitter, so they never clump
      const py = ((i + rand()) / count) * docH;
      const side = rand() < 0.5 ? -1 : 1;
      const z = -1 - rand() * 11;
      const k = (DIST - z) / DIST;
      const x = side * half * k * (narrow ? 0.84 + rand() * 0.26 : 0.64 + rand() * 0.38);
      const theme = themes[sectionAt(py)];
      const first = rand() < 0.6 ? 0 : 1;
      const o = thing(kinds[i % kinds.length], tone(theme[first], 0.12), tone(theme[1 - first], 0.3), rand);
      o.position.set(x, -py * unit, z);
      o.rotation.set(rand() * 1.2 - 0.6, rand() * 6, rand() * 1.2 - 0.6);
      o.scale.setScalar((narrow ? 0.42 : 0.68) + rand() * rand() * (narrow ? 0.5 : 0.95));
      Object.assign(o.userData, { rx: o.rotation.x, ry: o.rotation.y, spin: (0.12 + rand() * 0.28) * side, phase: rand() * 6 });
      pose(o, 0);
      things.push(o);
      world.add(o);
    }

    const n = count * 5;
    const at3 = new Float32Array(n * 3), tint3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const py = rand() * docH;
      const z = -2 - rand() * 12;
      at3.set([(rand() - 0.5) * 2 * half * ((DIST - z) / DIST), -py * unit, z], i * 3);
      color.copy(themes[sectionAt(py)][i % 2]).lerp(white, i % 3 ? 0 : 0.8);
      tint3.set([color.r, color.g, color.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(at3, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(tint3, 3));
    const glints = new THREE.Points(geo, new THREE.PointsMaterial({ size: narrow ? 0.14 : 0.19, map: glint, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
    glints.userData.own = true;
    world.add(glints);
  }

  function pose(o, time) {
    const u = o.userData;
    o.rotation.y = u.ry + time * u.spin;
    o.rotation.x = u.rx + Math.sin(time * 0.4 + u.phase) * 0.18;
    if (u.moon) {
      const a = time * 0.9 + u.phase;
      u.moon.position.set(Math.cos(a) * 0.98, Math.sin(a) * 0.3, Math.sin(a) * 0.9);
    }
  }

  /* the bead sits where the thread crosses the reading height */
  const uAt = (y) => {
    let lo = 0, hi = table.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (table[mid].y > y) lo = mid + 1; else hi = mid; }
    return table[lo].u;
  };

  const look = new THREE.Vector2(), mouse = new THREE.Vector2();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });

  const spot = new THREE.Vector3(), tint = new THREE.Color(), tint2 = new THREE.Color();
  const hsl = {};
  const neon = (c) => {
    c.getHSL(hsl, THREE.SRGBColorSpace);
    return c.setHSL(hsl.h, Math.max(hsl.s, 0.95), clamp(hsl.l, 0.52, 0.6), THREE.SRGBColorSpace);
  };

  let shownScroll = scrollY, t = 0, last = 0, head = 0;
  function frame(now = 0) {
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    if (!reduced) t += dt;
    shownScroll = reduced ? scrollY : shownScroll + (scrollY - shownScroll) * (1 - Math.exp(-dt * 9));
    const centre = (shownScroll + vh / 2) * unit;
    look.lerp(mouse, 0.04);
    camera.position.set(reduced ? 0 : look.x * 0.5, -centre - (reduced ? 0 : look.y * 0.35), DIST);

    // colours drift from one section theme into the next
    let i = 0;
    while (i < anchors.length - 1 && centre > anchors[i + 1]) i++;
    const j = Math.min(i + 1, anchors.length - 1);
    const f = j === i ? 0 : clamp((centre - anchors[i]) / (anchors[j] - anchors[i]));
    tint.copy(themes[i][0]).lerp(themes[j][0], f);
    tint2.copy(themes[i][1]).lerp(themes[j][1], f);
    skyUniforms.uA.value.copy(tint);
    skyUniforms.uB.value.copy(tint2);
    skyUniforms.uT.value = t;
    neon(threadUniforms.uC1.value.copy(tint));
    neon(threadUniforms.uC2.value.copy(tint2));
    threadUniforms.uT.value = t;

    const atEnd = scrollY + vh >= docH - 4;
    head = uAt(-(centre + VIEW * (atEnd ? 0.36 : 0.12)));
    threadUniforms.uHead.value = head;
    curve.getPointAt(head, bead.position);
    halo.scale.setScalar(1.5 + Math.sin(t * 6) * 0.2);
    halo.material.color.copy(threadUniforms.uC1.value).lerp(white, 0.12);
    sparks.material.color.copy(threadUniforms.uC2.value);
    if (sparks.visible) {
      const len = threadUniforms.uLen.value;
      for (let k = 0; k < SPARKS; k++) {
        const life = (t * (0.55 + (k % 7) * 0.06) + k * 0.618) % 1;
        curve.getPointAt(Math.max(0, head - (life * 3.6) / len), spot);
        const turn = k * 2.4 + t * 2, far = 0.1 + life * (0.3 + (k % 5) * 0.1);
        sparkAt[k * 3] = spot.x + Math.cos(turn) * far;
        sparkAt[k * 3 + 1] = spot.y + Math.sin(turn) * far;
        sparkAt[k * 3 + 2] = spot.z + Math.sin(turn * 1.7) * far;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    }
    if (!reduced) for (const o of things) if (Math.abs(o.position.y + centre) < VIEW * 1.2) pose(o, t);
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const d = document.querySelector('main').offsetHeight + document.querySelector('.foot').offsetHeight;
    // mobile address bars change the height a little: that needs no rebuild
    const changed = w !== vw || Math.abs(h - vh) > 120 || Math.abs(d - docH) > 60;
    if (!changed) return;
    vw = w; vh = h; docH = d;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w <= 860 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    skyUniforms.uAspect.value = camera.aspect;
    build();
    if (reduced) frame(performance.now());
  }

  let pending = 0;
  const later = () => { clearTimeout(pending); pending = setTimeout(resize, 180); };
  addEventListener('resize', later);
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(document.querySelector('main'));
  canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.add('plain'));

  resize();
  if (reduced) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  else renderer.setAnimationLoop(frame);
}
