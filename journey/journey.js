import * as THREE from './vendor/three.min.js?v=20261223-v2';

const APPS = window.LUNAVA_APPS;
const SITE = 'https://lunavasoftware.nl/';
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = (n) => String(n).padStart(2, '0');

// the list behind the "All apps" button
const GROUPS = { health: 'Health & sport', tools: 'Everyday tools', learn: 'Writing & learning', games: 'Games' };
// the apps the tour stops at, in this order
const HIGHLIGHTS = ['sunrise-alarm', 'impostrich', 'duellama', 'torchmoth', 'geowimble', 'visdag'].map((slug) => APPS.find((a) => a.slug === slug));

/* ---------- Stops along the thread ---------- */
const stops = [{ type: 'hero', theme: ['#ff7a59', '#9d6bff'] }];
HIGHLIGHTS.forEach((app, k) => stops.push({ type: 'app', app, no: k + 1, theme: app.theme }));
stops.push({ type: 'outro', theme: ['#8b6cff', '#ff9a6b'] });
for (const s of stops) s.color = s.theme[0];
const LAST = stops.length - 1;
const stopOf = (slug) => stops.findIndex((s) => s.app && s.app.slug === slug);
// the single-file preview swaps paths for embedded images
const asset = (path) => window.LUNAVA_IMG?.[path] || path;
const iconUrl = (a) => asset(`img/${a.slug}/icon.webp`);

// Where the icons float on the first screen: [x, y] as a share of half the screen,
// loosely scattered around the title. One entry per app, so all of them are in view.
const SCATTER_WIDE = [
  [-.87, .50], [-.66, .62], [-.47, .53], [-.27, .68], [-.07, .57], [.13, .67], [.33, .54], [.52, .65], [.73, .56], [.88, .55],
  [-.74, .27], [.71, .25], [-.88, -.04], [.86, -.08], [-.67, -.24], [.68, -.33],
  [-.85, -.55], [-.55, -.53], [-.33, -.70], [-.12, -.51], [.10, -.71], [.30, -.52], [.52, -.68], [.84, -.57],
];
const SCATTER_NARROW = [
  [-.74, .74], [-.25, .78], [.24, .72], [.73, .76], [-.71, .57], [-.21, .60], [.28, .55], [.74, .58], [-.76, .40], [-.26, .42], [.23, .38], [.72, .41],
  [-.74, -.37], [-.26, -.40], [.25, -.36], [.73, -.39], [-.70, -.55], [-.23, -.58], [.27, -.54], [.75, -.57], [-.79, -.72], [-.47, -.77], [.22, -.72], [.71, -.75],
];

/* ---------- DOM that needs no 3D ---------- */
$('count-all').textContent = HIGHLIGHTS.length;
document.querySelectorAll('.app-total').forEach((el) => { el.textContent = APPS.length; });

// every app has its own page on the site; without one we link to Google Play
const pageOf = (app) => (app.noPage ? app.play : `${SITE}${app.slug}/`);
const openApp = (app) => { location.href = pageOf(app); };

const index = $('index');
index.addEventListener('click', (e) => { if (e.target === index) index.close(); });
$('i-close').onclick = () => index.close();
$('index-btn').onclick = () => index.showModal();

function iconButton(app, withName, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<img src="${iconUrl(app)}" alt="" loading="lazy">${withName ? `<span>${app.name}</span>` : ''}`;
  if (!withName) b.setAttribute('aria-label', app.name);
  b.title = app.name;
  b.onclick = onClick;
  return b;
}
for (const [cat, title] of Object.entries(GROUPS)) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<h4>${title}</h4><ul></ul>`;
  for (const app of APPS.filter((a) => a.cat === cat)) {
    const li = document.createElement('li');
    li.append(iconButton(app, true, () => {
      index.close();
      const i = stopOf(app.slug);
      if (i < 0) openApp(app); else jump(i);
    }));
    wrap.querySelector('ul').append(li);
  }
  $('i-list').append(wrap);
}
for (const app of APPS) $('hero-grid').append(iconButton(app, false, () => openApp(app)));

let jump = (i) => { if (stops[i].app) openApp(stops[i].app); };

/* ---------- WebGL ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.body.classList.add('plain');
  document.body.classList.remove('is-loading');
}
if (renderer) start();

function start() {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  const fog = new THREE.Fog('#fbf8f2', 17, 44);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight('#ffffff', '#cbbfe8', 2.3));
  const sun = new THREE.DirectionalLight('#fff4e6', 1.5);
  sun.position.set(-4, 7, 8);
  scene.add(sun);

  const paper = new THREE.Color('#fbf8f2');
  const tint = new THREE.Color();
  const colors = stops.map((s) => new THREE.Color(s.theme[0]));
  const seconds = stops.map((s) => new THREE.Color(s.theme[1]));
  // dark brand colours are lifted for the sky so the page always stays light
  const white = new THREE.Color('#ffffff');
  const pastel = (c) => {
    const lum = c.r * 0.21 + c.g * 0.72 + c.b * 0.07;
    return lum < 0.34 ? c.clone().lerp(white, (0.34 - lum) / (1 - lum)) : c.clone();
  };
  const skyA = colors.map(pastel), skyB = seconds.map(pastel);
  const tint2 = new THREE.Color();

  /* soft aurora sky, drawn behind everything */
  const skyUniforms = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uT: { value: 0 }, uAspect: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyUniforms, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform vec3 uA,uB; uniform float uT,uAspect; varying vec2 v;
      float blob(vec2 c,float r){ vec2 d=v-c; d.x*=uAspect; return exp(-dot(d,d)/(r*r)); }
      void main(){
        vec3 base=vec3(0.965,0.939,0.888);
        base=mix(vec3(0.984,0.956,0.930),vec3(0.940,0.945,0.985),smoothstep(0.,1.,v.y))*0.985;
        float a=blob(vec2(0.78+0.06*sin(uT*.11),0.62+0.08*cos(uT*.13)),0.52);
        float b=blob(vec2(0.18+0.08*cos(uT*.09),0.20+0.07*sin(uT*.12)),0.58);
        float c=blob(vec2(0.45+0.2*sin(uT*.05),1.02),0.5);
        vec3 col=mix(base,uA,0.09);
        col=mix(col,uA,a*0.68);
        col=mix(col,uB,b*0.54);
        col=mix(col,mix(uA,vec3(1.),0.4),c*0.35);
        col+=fract(sin(dot(v*913.1,vec2(12.9,78.2)))*43758.5)*0.012-0.006;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* ---------- layout ---------- */
  const GAP = 24;
  let narrow = false, camDist = 11.5;
  const anchors = stops.map((s, i) => new THREE.Vector3(i === 0 ? 0 : Math.sin(i * 1.7) * 3.2, i === 0 ? 0 : Math.sin(i * 0.9) * 1.3, -i * GAP));

  /* ---------- textures ---------- */
  let pending = 0, done = 0;
  const manager = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  function load(url, onDone) {
    const t = manager.load(url, (tx) => onDone && onDone(tx), undefined, () => onDone && onDone(null));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  }
  const icons = new Map();
  for (const app of APPS) {
    pending++;
    icons.set(app.slug, load(iconUrl(app), () => { done++; }));
  }

  /* ---------- shapes ---------- */
  function roundedShape(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function face(w, h, r) {
    const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 8);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
  }
  function slab(w, h, r, depth, bevel) {
    const g = new THREE.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, Math.max(0.02, r - bevel)), {
      depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10,
    });
    g.translate(0, 0, -depth - bevel);
    return g;
  }
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(52,34,92,.55)');
    gr.addColorStop(0.55, 'rgba(52,34,92,.18)');
    gr.addColorStop(1, 'rgba(52,34,92,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  function shadow(w, h, o = 0.55) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: o, depthWrite: false }));
    return m;
  }

  const clickable = [];

  function iconTile(app, size) {
    const g = new THREE.Group();
    const r = size * 0.24;
    const body = new THREE.Mesh(slab(size, size, r, size * 0.16, size * 0.025), new THREE.MeshStandardMaterial({ color: new THREE.Color(app.ac).lerp(new THREE.Color('#ffffff'), 0.28), roughness: 0.32, metalness: 0.05 }));
    const top = new THREE.Mesh(face(size * 0.955, size * 0.955, r * 0.93), new THREE.MeshBasicMaterial({ map: icons.get(app.slug), transparent: true }));
    top.position.z = 0.004;
    g.add(body, top);
    g.userData.app = app;
    clickable.push(body, top);
    body.userData.app = top.userData.app = app;
    return g;
  }

  /* a phone (or a framed picture for store art) with a lazy screenshot */
  function device(app, i, width) {
    const [w, h] = app.shots[i];
    const height = width * (h / w);
    const g = new THREE.Group();
    const bezel = app.art ? 0 : width * (app.land ? 0.022 : 0.04);
    const radius = Math.min(width, height) * (app.art ? 0.07 : 0.14);
    const body = new THREE.Mesh(
      slab(width + bezel * 2, height + bezel * 2, radius + bezel, 0.14, 0.04),
      new THREE.MeshStandardMaterial({ color: app.art ? '#ffffff' : '#23202e', roughness: 0.28, metalness: app.art ? 0 : 0.45 }),
    );
    const screenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(app.ac).lerp(paper, 0.75) });
    const screen = new THREE.Mesh(face(width, height, radius), screenMat);
    screen.position.z = 0.006;
    const sh = shadow(width * 2.1, height * 1.5, 0.42);
    sh.position.set(0.15, -0.35, -0.55);
    g.add(sh, body, screen);
    body.userData.app = screen.userData.app = app;
    clickable.push(body, screen);
    g.userData = { screenMat, url: asset(`img/${app.slug}/${i + 1}.webp`), base: screenMat.color.clone(), h: height };
    return g;
  }

  /* ---------- stations ---------- */
  const stations = stops.map((stop, i) => {
    const g = new THREE.Group();
    g.position.copy(anchors[i]);
    scene.add(g);
    const st = { g, stop, devices: [], parts: {}, loaded: false };

    if (stop.type === 'app') {
      const app = stop.app;
      const n = 3;
      for (let k = 0; k < n; k++) {
        const d = device(app, k, app.land ? (k === 0 ? 5.1 : 3.5) : (k === 0 ? 2.35 : 1.95));
        g.add(d);
        st.devices.push(d);
      }
      const tile = iconTile(app, 1.55);
      g.add(tile);
      st.parts.tile = tile;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.022, 8, 120), new THREE.MeshBasicMaterial({ color: stop.color, transparent: true, opacity: 0.45 }));
      ring.position.z = -2.4;
      g.add(ring);
      st.parts.ring = ring;
    } else {
      const swirl = new THREE.Group();
      APPS.forEach((app, k) => {
        const t = iconTile(app, 0.95);
        const a = (k / APPS.length) * Math.PI * 2;
        t.userData.a = a;
        t.userData.k = k;
        swirl.add(t);
      });
      g.add(swirl);
      st.parts.orbit = swirl;
    }
    return st;
  });

  function place() {
    for (const st of stations) {
      const { stop, parts, devices } = st;
      if (stop.type === 'app') {
        const app = stop.app;
        let layout;
        if (!app.land) {
          layout = narrow
            ? { d: [[0, 0.45, 0.2, 0], [-1.85, 0.25, -1.1, 0.34], [1.85, 0.25, -1.1, -0.34]], s: 0.99, tile: [-1.45, 2.95, 1.5], ring: [0, 0.45] }
            : { d: [[2.75, 0, 0.2, -0.1], [0.5, -0.25, -1.3, 0.22], [5.0, -0.15, -1.3, -0.36]], s: 1, tile: [0.15, 2.05, 1.5], ring: [2.75, 0] };
        } else {
          layout = narrow
            ? { d: [[0, 1.55, 0.4, 0], [0.45, 3.75, -1.4, -0.12], [-0.45, -0.45, -1.2, 0.14]], s: 0.9, tile: [-1.75, 0.15, 1.8], ring: [0, 1.55] }
            : { d: [[2.6, 0.15, 0.3, -0.14], [3.7, 2.55, -1.6, -0.24], [3.3, -2.3, -1.2, -0.2]], s: 1, tile: [0.15, -1.25, 1.9], ring: [2.6, 0.1] };
        }
        devices.forEach((d, k) => {
          const [x, y, z, ry] = layout.d[k];
          d.position.set(x, y, z);
          d.rotation.set(0, ry, app.land ? 0 : [0, 0.045, -0.045][k]);
          d.scale.setScalar(layout.s);
          d.userData.home = { x, y, z };
        });
        parts.tile.position.set(...layout.tile);
        parts.tile.rotation.set(0.05, 0.22, -0.07);
        parts.tile.scale.setScalar(narrow ? 0.82 : 1);
        parts.ring.position.set(layout.ring[0], layout.ring[1], -2.4);
        parts.ring.scale.setScalar(narrow ? 0.72 : 1);
      } else if (stop.type === 'hero') {
        // placed in screen space, so every icon stays visible at any window size
        const spots = narrow ? SCATTER_NARROW : SCATTER_WIDE;
        const tan = Math.tan((camera.fov * Math.PI) / 360);
        parts.orbit.children.forEach((t, k) => {
          const [x, y] = spots[k % spots.length];
          const z = ((k * 7) % 5) * -0.3;
          const half = tan * (camDist - z);
          t.position.set(x * half * camera.aspect, y * half, z);
          t.rotation.set(Math.sin(k * 2.1) * 0.18, Math.cos(k * 1.3) * 0.3, Math.sin(k * 5.3) * 0.24);
          // about the same size on screen as before on phones, and never crowding a small window
          const size = narrow ? Math.min(0.9, half * camera.aspect * 0.28) : Math.min(1.1, half * 0.21);
          t.scale.setScalar(size * (narrow ? 0.9 + ((k * 3) % 4) * 0.04 : 0.86 + ((k * 3) % 4) * 0.09) / 0.95);
          t.userData.home = t.position.clone();
        });
      } else {
        parts.orbit.children.forEach((t) => {
          const a = t.userData.a;
          const rx = narrow ? 2.7 : 6.6;
          const ry = narrow ? 5.1 : 3.35;
          const depth = t.userData.k !== undefined ? ((t.userData.k * 7) % 5) * -0.55 : (Math.sin(a * 3) * 0.6);
          t.position.set(Math.cos(a) * rx, Math.sin(a) * ry, depth);
          t.rotation.set(Math.sin(a * 2) * 0.18, Math.cos(a) * -0.35, Math.sin(a * 5) * 0.16);
          t.scale.setScalar(narrow ? 0.72 : 1);
          t.userData.home = t.position.clone();
        });
      }
    }
  }

  /* ---------- the thread ---------- */
  const pts = [new THREE.Vector3(-9, -6, 9)];
  anchors.forEach((a, i) => {
    pts.push(new THREE.Vector3(a.x + (i % 2 ? -1.2 : 1.2), a.y - 3.3, a.z - 1.5));
    if (i < LAST) pts.push(new THREE.Vector3((a.x + anchors[i + 1].x) / 2 + Math.sin(i * 2.3) * 3.4, (a.y + anchors[i + 1].y) / 2 - 2 + Math.cos(i * 1.9) * 1.6, a.z - GAP / 2));
  });
  pts.push(new THREE.Vector3(0, 0, -(LAST * GAP) - 30));
  const curve = new THREE.CatmullRomCurve3(pts);
  const SEG = stops.length * 90;
  const threadUniforms = { uT: { value: 0 }, uC1: { value: colors[0].clone() }, uC2: { value: seconds[0].clone() }, fogColor: { value: fog.color }, fogNear: { value: fog.near }, fogFar: { value: fog.far } };
  const LENGTH = curve.getLength();
  // neon version of an app colour: same hue, always bright and saturated
  const hsl = {};
  function neon(c) {
    c.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.s < 0.15) return c.set('#8a5cff'); // greys have no hue of their own
    return c.setHSL(hsl.h, Math.max(hsl.s, 0.95), Math.min(0.6, Math.max(hsl.l, 0.52)), THREE.SRGBColorSpace);
  }
  // one layer of the line: 'solid' is the crisp neon core and strands, otherwise a soft glow
  function threadMesh(path, radius, sides, { solid = true, alpha = 1, white = 0, segments = SEG } = {}) {
    const geo = new THREE.TubeGeometry(path, segments, radius, sides, false);
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...threadUniforms, uR: { value: radius }, uAlpha: { value: alpha }, uWhite: { value: white }, uLen: { value: LENGTH } },
      transparent: !solid, depthWrite: solid, fog: false,
      // thinner right in front of the lens, so it never turns into a fat beam
      vertexShader: `uniform float uR; varying vec2 v; varying float d; varying float face; void main(){ v=uv; float close=1.-smoothstep(3.,11.,-(modelViewMatrix*vec4(position,1.)).z); vec4 mv=modelViewMatrix*vec4(position-normal*uR*0.6*close,1.); d=-mv.z; face=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `
        uniform float uT,uAlpha,uWhite,uLen,fogNear,fogFar; uniform vec3 fogColor,uC1,uC2; varying vec2 v; varying float d; varying float face;
        void main(){
          float s=v.x*uLen;                                   // distance along the line
          vec3 col=mix(uC1,uC2,0.5+0.5*sin(s*0.55-uT*2.4));
          float comet=pow(fract(s/6.-uT*1.15),7.);            // bright heads with a tail, racing ahead
          col=mix(col,vec3(1.),uWhite);
          ${solid ? `
          col=mix(col,vec3(1.),max(smoothstep(0.92,1.,face)*0.75,comet*0.9));
          float a=uAlpha;` : `
          col=mix(col,vec3(1.),comet*0.45);
          float a=uAlpha*pow(face,2.2)*(1.+comet*1.8);`}
          float f=smoothstep(fogNear,fogFar,d);
          gl_FragColor=vec4(mix(col,fogColor,f*0.65),a*(1.-f*0.55));
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  }
  // two thin strands that twist around the core
  function strand(phase) {
    const path = new THREE.Curve();
    const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), other = new THREE.Vector3(), dir = new THREE.Vector3();
    path.getUtoTmapping = (u) => u;
    path.getPoint = (u, out = new THREE.Vector3()) => {
      curve.getPointAt(u, out);
      curve.getTangentAt(u, dir);
      side.crossVectors(dir, up).normalize();
      other.crossVectors(dir, side);
      const turn = (u * LENGTH) / 4.2 * Math.PI * 2 + phase;
      return out.addScaledVector(side, Math.cos(turn) * 0.27).addScaledVector(other, Math.sin(turn) * 0.27);
    };
    threadMesh(path, 0.028, 6, { white: phase ? 0.28 : 0, segments: SEG * 2 });
  }
  threadMesh(curve, 0.1, 14);
  threadMesh(curve, 0.34, 16, { solid: false, alpha: 0.55 });
  threadMesh(curve, 0.85, 16, { solid: false, alpha: 0.22 });
  strand(0);
  strand(Math.PI);

  /* a bright bead that rides the thread just ahead of the camera */
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const dot = (stops_) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    stops_.forEach(([at, alpha]) => g.addColorStop(at, `rgba(255,255,255,${alpha})`));
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot([[0, 1], [0.22, 0.95], [0.5, 0.45], [1, 0]]), transparent: true, depthWrite: false }));
  bead.add(halo);
  scene.add(bead);
  // sparks that fly off the bead
  const SPARKS = 70;
  const sparkAt = new Float32Array(SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkAt, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.14, map: dot([[0, 1], [0.35, 1], [1, 0]]), transparent: true, depthWrite: false }));
  sparks.frustumCulled = false;
  sparks.visible = !reduced;
  scene.add(sparks);
  const spot = new THREE.Vector3();
  function spark(u, time) {
    for (let k = 0; k < SPARKS; k++) {
      const life = (time * (0.55 + (k % 7) * 0.06) + k * 0.618) % 1; // 0 = just born at the bead
      curve.getPointAt(Math.max(0, u - (life * 5) / LENGTH), spot);
      const turn = k * 2.4 + time * 2, far = 0.12 + life * (0.45 + (k % 5) * 0.14);
      sparkAt[k * 3] = spot.x + Math.cos(turn) * far;
      sparkAt[k * 3 + 1] = spot.y + Math.sin(turn) * far;
      sparkAt[k * 3 + 2] = spot.z + Math.sin(turn * 1.7) * far;
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }
  // map depth (z) to curve parameter so the bead stays near the camera
  const table = Array.from({ length: 1200 }, (_, k) => ({ u: k / 1199, z: curve.getPointAt(k / 1199).z }));
  const uAt = (z) => (table.find((e) => e.z <= z) || table[table.length - 1]).u;
  /* ---------- floating pebbles and dust ---------- */
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const dummy = new THREE.Object3D();
  const length = LAST * GAP + 40;
  function scatter(geo, count, sMin, sMax, rough) {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0.05 }), count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const z = 14 - rand() * length;
      const si = clamp(Math.round(-z / GAP), 0, LAST);
      const side = rand() < 0.5 ? -1 : 1;
      dummy.position.set(anchors[si].x + side * (6.2 + rand() * 13), (rand() - 0.5) * 19, z);
      dummy.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      dummy.scale.setScalar(sMin + rand() * rand() * (sMax - sMin));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      c.set(stops[si].theme[rand() < 0.65 ? 0 : 1]).lerp(white, 0.25 + rand() * 0.45);
      mesh.setColorAt(i, c);
    }
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  const cube = slab(1, 1, 0.3, 0.5, 0.18); cube.translate(0, 0, 0.34);
  scatter(cube, 260, 0.14, 1.05, 0.45);
  scatter(new THREE.SphereGeometry(0.5, 20, 14), 260, 0.1, 1.1, 0.25);
  scatter(new THREE.TorusGeometry(0.5, 0.17, 12, 32), 90, 0.25, 1.0, 0.35);

  const dustCount = 1600;
  const dp = new Float32Array(dustCount * 3), dc = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const z = 14 - rand() * length;
    const c = colors[clamp(Math.round(-z / GAP), 0, LAST)];
    dp.set([(rand() - 0.5) * 30, (rand() - 0.5) * 18, z], i * 3);
    dc.set([c.r, c.g, c.b], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false })));

  /* ---------- lazy screenshots ---------- */
  function setLoaded(st, on) {
    if (st.loaded === on || !st.devices.length) return;
    st.loaded = on;
    for (const d of st.devices) {
      const { screenMat, url, base } = d.userData;
      if (on) {
        const t = load(url, (tx) => {
          if (!tx || !st.loaded || screenMat.userData.pending !== t) return;
          screenMat.map = t; screenMat.color.set('#ffffff'); screenMat.needsUpdate = true;
        });
        screenMat.userData.pending = t;
      } else {
        screenMat.userData.pending?.dispose();
        screenMat.userData.pending = null;
        screenMat.map = null; screenMat.color.copy(base); screenMat.needsUpdate = true;
      }
    }
  }

  /* ---------- paged scrolling: one gesture moves one stop ---------- */
  let goal = 0, cur = 0, vel = 0, drag = null;
  document.body.classList.add('paged');
  const busy = () => index.open;
  function resize() {
    const w = innerWidth, h = $('scene').clientHeight || innerHeight;
    narrow = w <= 820 || w / h < 0.8;
    renderer.setPixelRatio(Math.min(devicePixelRatio, narrow ? 1.6 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = narrow ? 52 : 42;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // far enough that the whole arrangement fits the width
    camDist = narrow ? Math.max(12, 5.9 / (2 * tan * camera.aspect)) : Math.max(11.2, 13.6 / (2 * tan * camera.aspect));
    fog.near = camDist + 5; fog.far = camDist + 32;
    threadUniforms.fogNear.value = fog.near; threadUniforms.fogFar.value = fog.far;
    skyUniforms.uAspect.value = camera.aspect;
    camera.updateProjectionMatrix();
    place();
  }
  addEventListener('resize', resize);

  jump = (i) => {
    goal = clamp(i, 0, LAST);
    // long jumps start close to the target so they stay calm
    if (Math.abs(goal - cur) > 2.5) { cur = goal - Math.sign(goal - cur) * 1.2; vel = 0; }
  };
  const move = (dir) => jump(Math.round(goal) + dir);
  // hard limit for scrolling and swiping: no new step while still flying towards the last one
  const arriving = (dir) => (goal - cur) * dir > 0.3;
  $('again').onclick = () => jump(0);
  addEventListener('keydown', (e) => {
    if (busy()) return;
    const onControl = e.target.closest?.('button, a');
    const next = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !onControl);
    const prev = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey && !onControl);
    if (e.key === 'Home') jump(0);
    else if (e.key === 'End') jump(LAST);
    else if (next || prev) { if (!e.repeat) move(next ? 1 : -1); }
    else return;
    e.preventDefault();
  });

  // Wheel and trackpad: a burst of events (including momentum) counts as one step.
  // Only if you keep scrolling does it move on, at most once every HOLD ms.
  const HOLD = 1700;
  let lastWheel = 0, lastStep = 0, lastDir = 0, total = 0;
  addEventListener('wheel', (e) => {
    if (busy() || e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
    const now = e.timeStamp;
    const fresh = now - lastWheel > 220;
    lastWheel = now;
    const turned = Math.sign(d) !== lastDir && Math.abs(d) > 30 && now - lastStep > 300;
    if (fresh || turned) total = 0;
    else if (now - lastStep < HOLD || Math.abs(d) < 24) return;
    total += d;
    if (Math.abs(total) < 24 || arriving(Math.sign(total))) return;
    lastDir = Math.sign(total);
    lastStep = now;
    total = 0;
    move(lastDir);
  }, { passive: false });

  // Touch: the page follows your finger a little, then settles on the next stop.
  addEventListener('touchstart', (e) => {
    drag = busy() || e.touches.length > 1 ? null : { y: e.touches[0].clientY, base: Math.round(goal), moved: 0 };
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (busy()) return;
    e.preventDefault();
    if (!drag) return;
    drag.moved = clamp((drag.y - e.touches[0].clientY) / (innerHeight * 0.5), -1, 1);
    goal = clamp(drag.base + drag.moved * 0.5, 0, LAST);
  }, { passive: false });
  const release = () => {
    if (!drag) return;
    const { base, moved } = drag;
    drag = null;
    goal = base;
    const dir = Math.sign(moved);
    if (Math.abs(moved) > 0.08 && Math.abs(base + dir - cur) < 1.6) jump(base + dir);
  };
  addEventListener('touchend', release);
  addEventListener('touchcancel', release);

  /* ---------- rail ---------- */
  const rail = $('rail');
  const ticks = stops.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const label = s.type === 'hero' ? 'Start' : s.type === 'outro' ? 'All apps' : s.app.name;
    b.innerHTML = `<span>${label}</span><i></i>`;
    b.setAttribute('aria-label', label);
    if (s.type !== 'app') b.className = 'ch';
    b.onclick = () => jump(i);
    rail.append(b);
    return b;
  });

  /* ---------- overlay text ---------- */
  const layers = { hero: $('hero'), app: $('card'), outro: $('outro') };
  let current = -1;
  function fill(i) {
    const s = stops[i];
    document.documentElement.style.setProperty('--ac', s.color);
    // remember the app in the address, so "back" from its page returns here
    try { history.replaceState(null, '', s.app ? `#${s.app.slug}` : location.pathname); } catch (e) { /* not allowed in previews */ }
    ticks.forEach((t, k) => t.classList.toggle('on', k === i));
    ticks.forEach((t, k) => t.classList.toggle('cur', k === i && s.type !== 'app'));
    let no = 0;
    for (let k = i; k >= 0; k--) if (stops[k].type === 'app') { no = stops[k].no; break; }
    $('count-now').textContent = pad(s.type === 'outro' ? HIGHLIGHTS.length : no);
    $('hint').classList.toggle('off', i > 0);
    if (s.type === 'app') {
      const a = s.app;
      $('c-num').textContent = pad(s.no);
      $('c-kind').textContent = a.kind;
      $('c-icon').src = iconUrl(a);
      $('c-name').textContent = a.name;
      $('c-line').textContent = a.line;
      $('c-chips').replaceChildren(...[...a.chips, a.price].filter(Boolean).map((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        if (t === a.price) li.className = 'price';
        return li;
      }));
      $('c-sub').textContent = a.kind;
      $('c-play').href = a.play;
      $('c-more').href = pageOf(a);
      $('c-more').hidden = !!a.noPage;
      $('c-more').setAttribute('aria-label', `View the ${a.name} page`);
    }
  }

  function overlay(p) {
    const i = Math.round(p);
    if (i !== current) {
      current = i;
      fill(i);
      for (const [type, el] of Object.entries(layers)) {
        const live = stops[i].type === type;
        el.classList.toggle('live', live);
        if (!live) el.style.opacity = 0;
      }
    }
    const d = p - i;
    const o = 1 - clamp((Math.abs(d) - 0.14) / 0.3);
    const type = stops[i].type;
    const el = layers[type];
    el.style.opacity = o;
    const y = reduced ? 0 : -d * 110;
    el.style.transform = type === 'app' ? `translate3d(0, ${y}px, 0)` : `translate3d(-50%, calc(-50% + ${y}px), 0)`;
  }

  /* ---------- clicking the 3D objects ---------- */
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2(), look = new THREE.Vector2();
  let down = null;
  function pick(e) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / $('scene').clientHeight) * 2 + 1), camera);
    const st = stations[Math.round(cur)];
    const hit = ray.intersectObjects(clickable.filter((o) => { let p = o; while (p.parent && p !== st.g) p = p.parent; return p === st.g; }), false)[0];
    return hit?.object.userData.app;
  }
  addEventListener('pointermove', (e) => {
    mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    if (e.pointerType === 'mouse') $('scene').style.cursor = pick(e) ? 'pointer' : '';
  }, { passive: true });
  $('scene').addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  $('scene').addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const app = pick(e);
    if (app) openApp(app);
  });

  /* ---------- loop ---------- */
  const clock = new THREE.Timer();
  let t = 0;
  const camPos = new THREE.Vector3();
  function frame() {
    clock.update();
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduced) t += dt;
    // critically damped spring: eases out of one stop and into the next in about two seconds
    if (reduced) cur = goal;
    else {
      const w = drag ? 8 : 2.5, x = cur - goal, k = vel + w * x, decay = Math.exp(-w * dt);
      cur = goal + (x + k * dt) * decay;
      vel = (vel - w * k * dt) * decay;
      if (Math.abs(goal - cur) < 0.0004 && Math.abs(vel) < 0.002) { cur = goal; vel = 0; }
    }

    const a = Math.floor(clamp(cur, 0, LAST - 0.0001)), f = cur - a;
    const e = clamp(f);
    camPos.lerpVectors(anchors[a], anchors[a + 1], e);
    camPos.z = anchors[a].z + (anchors[a + 1].z - anchors[a].z) * e + camDist;
    const sway = Math.sin(e * Math.PI);
    look.lerp(mouse, 0.05);
    camera.position.set(camPos.x + look.x * 0.7, camPos.y - look.y * 0.45 + sway * 0.5, camPos.z);
    camera.rotation.set(-look.y * 0.03 - sway * 0.02, -look.x * 0.045, sway * (a % 2 ? 0.035 : -0.035));

    const mixing = smooth(e);
    tint.copy(skyA[a]).lerp(skyA[a + 1], mixing);
    tint2.copy(skyB[a]).lerp(skyB[a + 1], mixing);
    skyUniforms.uA.value.copy(tint);
    skyUniforms.uB.value.copy(tint2);
    threadUniforms.uC1.value.copy(colors[a]).lerp(colors[a + 1], mixing);
    threadUniforms.uC2.value.copy(seconds[a]).lerp(seconds[a + 1], mixing);
    neon(threadUniforms.uC1.value);
    neon(threadUniforms.uC2.value);
    halo.material.color.copy(threadUniforms.uC1.value).lerp(white, 0.12);
    sparks.material.color.copy(threadUniforms.uC2.value);
    skyUniforms.uT.value = t;
    threadUniforms.uT.value = t;
    fog.color.copy(paper).lerp(tint, 0.18);

    stations.forEach((st, i) => {
      const off = i - cur;
      // hide what is already well behind, so nothing clips into the lens
      // shrink away before the camera flies through, so nothing looms into the lens
      const passed = smooth(clamp((camera.position.z - st.g.position.z - 3.5) / (camDist - 5)));
      st.g.visible = passed > 0.01 && off < 1.5;
      st.g.scale.setScalar(passed);
      if (Math.abs(off) < 1.8) setLoaded(st, true);
      else if (Math.abs(off) > 3.5) setLoaded(st, false);
      if (!st.g.visible) return;
      const near = clamp(1 - Math.abs(off));
      if (st.stop.type === 'app') {
        // side screens fan out as the station arrives
        st.devices.forEach((d, k) => {
          if (!k) return;
          const h = d.userData.home, c = st.devices[0].userData.home, m = 0.35 + 0.65 * smooth(near);
          d.position.x = c.x + (h.x - c.x) * m;
        });
        st.parts.ring.rotation.z = t * 0.1;
        st.parts.ring.material.opacity = 0.45 * clamp(1 + off * 4);
      } else if (st.parts.orbit) {
        const orbit = st.parts.orbit;
        orbit.visible = !(narrow && st.stop.type === 'outro'); // no room next to the buttons on a phone
        orbit.children.forEach((tile, k) => {
          const home = tile.userData.home;
          tile.position.x = home.x + Math.sin(t * 0.5 + k) * 0.12;
          tile.position.y = home.y + Math.cos(t * 0.6 + k * 1.7) * 0.16;
          tile.rotation.y = Math.sin(t * 0.4 + k) * 0.3;
          if (st.stop.type === 'hero') tile.rotation.z = Math.sin(k * 5.3) * 0.24 + Math.sin(t * 0.45 + k * 2.3) * 0.08;
        });
      }
    });
    // gentle floating for the app arrangements
    for (const st of stations) {
      if (!st.g.visible || st.stop.type !== 'app') continue;
      st.devices.forEach((d, k) => { d.position.y = d.userData.home.y + Math.sin(t * 0.8 + k * 2.1) * 0.09; });
      const tile = st.parts.tile;
      tile.rotation.y = 0.22 + Math.sin(t * 0.7) * 0.16 + (st.g.position.z / GAP + cur) * 2.2;
      tile.rotation.x = 0.05 + Math.cos(t * 0.6) * 0.05;
    }

    const u = uAt(camera.position.z - camDist + 1.5 - sway * 4);
    curve.getPointAt(u, bead.position);
    halo.scale.setScalar(2.3 + Math.sin(t * 6) * 0.3);
    if (sparks.visible) spark(u, t);

    overlay(cur);
    renderer.render(scene, camera);
  }

  /* ---------- go ---------- */
  resize();
  const fromHash = stopOf(location.hash.slice(1));
  if (fromHash > 0) { cur = goal = fromHash; }

  const began = performance.now();
  let shownPct = 0;
  const loading = setInterval(() => {
    const real = done / pending;
    const elapsed = performance.now() - began;
    shownPct = Math.max(shownPct, Math.min(real, elapsed / 900));
    $('loader-fill').style.transform = `scaleX(${shownPct})`;
    $('loader-num').textContent = String(Math.round(shownPct * 100)).padStart(3, '0');
    if (shownPct >= 1 || elapsed > 7000) {
      clearInterval(loading);
      document.body.classList.remove('is-loading');
    }
  }, 60);
  renderer.setAnimationLoop(frame);
  window.journey = { jump, stops: stops.length, get at() { return cur; }, get goal() { return goal; } };
}
