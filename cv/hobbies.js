/* The things floating behind /cv: what I do away from the keyboard, as soft glossy toys.
   Every model is about one unit across and centred, thread.js scatters them. */
import { EUROPE } from './europe.js?v=20261224-1';

// copied from my own travel map (December 2026), names as in europe.js
const VISITED = [
  'Iceland', 'Norway', 'Sweden', 'Denmark', 'United Kingdom', 'Ireland', 'Netherlands', 'Belgium', 'Germany', 'France',
  'Spain', 'Portugal', 'Switzerland', 'Italy', 'Austria', 'Czechia', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia',
  'Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Albania', 'Macedonia', 'Greece', 'Bulgaria', 'Romania',
  'Turkey', 'Cyprus', 'N. Cyprus',
];

export function hobbies(THREE, glow) {
  const gloss = { roughness: 0.26, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.15 };
  // copies share their paint and pictures
  const paints = new Map(), textures = new Map();
  const paint = (color, extra = {}) => {
    const key = color + JSON.stringify(extra, (k, v) => (v && v.isTexture ? v.uuid : v));
    if (!paints.has(key)) paints.set(key, new THREE.MeshPhysicalMaterial({ ...gloss, color, ...extra }));
    return paints.get(key);
  };
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  // one family of purples, so the toys stay part of the background
  const C = { violet: '#7a52d6', lilac: '#a98ee8', mist: '#ddd2fb', coral: '#9560dd', peach: '#bd97ee', blue: '#6f5ed0', sky: '#e4defc', teal: '#8b74da', mint: '#b7a5ea', wood: '#6f579f', cream: '#efe9ff', ink: '#4f3f86', sun: '#c98bff' };

  function add(group, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const ball = (r) => new THREE.SphereGeometry(r, 40, 28);
  const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  // a cylinder with rounded rims
  const drum = (r, h, e = Math.min(r, h / 2) * 0.35) => {
    const pts = [[0, -h / 2]];
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI / 2; pts.push([r - e + Math.cos(a) * e, -h / 2 + e + Math.sin(a) * e]); }
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pts.push([r - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e]); }
    pts.push([0, h / 2]);
    return lathe(pts);
  };
  const rod = (from, to, r0, r1, mat, group) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
    const m = add(group, new THREE.CylinderGeometry(r1, r0, d.length(), 18), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  const roundRect = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const block = (shape, depth, bevel = 0.02) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const canvasTexture = (w, h, draw) => {
    const known = textures.get(String(draw));
    if (known) return known;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(String(draw), t);
    return t;
  };

  // each maker returns the model and, when something on it moves, a function of time
  const make = {
    dumbbell() {
      const g = new THREE.Group(), body = new THREE.Group();
      const bar = add(body, drum(0.045, 0.96), paint(C.mist, { metalness: 0.55 }));
      bar.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        for (const [x, r, w, c] of [[0.24, 0.23, 0.1, C.violet], [0.345, 0.18, 0.085, C.coral], [0.43, 0.085, 0.05, C.lilac]]) {
          add(body, drum(r, w), paint(c), x * side).rotation.z = Math.PI / 2;
        }
      }
      body.rotation.set(0.15, -0.5, 0.42);
      g.add(body);
      return { g };
    },
    golf() {
      const g = new THREE.Group();
      const dimples = canvasTexture(512, 256, (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#8c8c8c';
        for (let row = 0; row < 11; row++) for (let i = 0; i < 24; i++) { x.beginPath(); x.arc((i + (row % 2) / 2) * (w / 24), 18 + row * 22, 6.5, 0, 7); x.fill(); }
      });
      add(g, ball(0.25), paint('#ffffff', { bumpMap: dimples, bumpScale: 3, roughness: 0.35 }), 0, 0.21);
      add(g, lathe([[0, -0.36], [0.03, -0.34], [0.045, -0.2], [0.05, -0.1], [0.12, -0.035], [0.12, -0.015], [0, -0.03]]), paint(C.coral));
      add(g, drum(0.34, 0.09), paint(C.mint, { roughness: 0.6 }), 0, -0.36);
      for (const [x, z, h] of [[-0.22, 0.14, 0.11], [-0.17, 0.2, 0.08], [0.2, 0.12, 0.09], [0.26, 0.05, 0.12]]) add(g, new THREE.ConeGeometry(0.025, h, 8), paint(C.teal), x, -0.31 + h / 2, z);
      g.rotation.x = 0.22;
      return { g };
    },
    campfire() {
      const g = new THREE.Group();
      const bark = paint(C.wood, { roughness: 0.55, clearcoat: 0.4 }), cut = paint('#ddd0f7', { roughness: 0.6 });
      for (let i = 0; i < 3; i++) {
        const log = new THREE.Group();
        add(log, drum(0.072, 0.66, 0.018), bark);
        for (const s of [-1, 1]) add(log, drum(0.052, 0.012, 0.003), cut, 0, s * 0.331);
        log.rotation.set(0, (i / 3) * Math.PI, Math.PI / 2, 'YXZ');
        log.position.y = -0.27 + i * 0.035;
        g.add(log);
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        add(g, ball(0.075), paint(i % 2 ? C.lilac : C.mist), Math.cos(a) * 0.4, -0.34, Math.sin(a) * 0.34).scale.set(1.15, 0.75, 1);
      }
      const drop = lathe([[0, 0], [0.11, 0.035], [0.16, 0.11], [0.14, 0.21], [0.085, 0.33], [0.035, 0.44], [0, 0.54]], 28);
      const flames = [['#8b5cf0', 1, 0, 0], ['#9a6cf5', 0.7, -0.12, 0.03], ['#a477f5', 0.62, 0.12, 0.02], ['#c59bff', 0.72, 0.01, 0.09], ['#f1e4ff', 0.42, 0, 0.15]].map(([c, s, x, z]) => {
        const f = add(g, drop, flat(c), x, -0.24, z);
        f.userData = { s, x };
        f.scale.setScalar(s);
        return f;
      });
      const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#a877ff', transparent: true, opacity: 0.3, depthWrite: false }));
      light.position.set(0, -0.02, -0.2);
      light.scale.setScalar(1.25);
      g.add(light);
      const embers = [0, 1, 2, 3, 4].map(() => add(g, ball(0.014), flat(C.sun)));
      g.rotation.x = 0.3;
      const flicker = (t) => {
        flames.forEach((f, i) => {
          const { s, x } = f.userData, w = Math.sin(t * 9 + i * 2.1) * 0.5 + Math.sin(t * 14.3 + i) * 0.5;
          f.scale.set(s * (1 - w * 0.06), s * (1 + w * 0.14), s * (1 - w * 0.06));
          f.rotation.z = Math.sin(t * 5 + i * 1.7) * 0.09 - x * 0.9;
        });
        light.material.opacity = 0.28 + Math.sin(t * 11) * 0.05;
        embers.forEach((e, i) => {
          const life = (t * 0.45 + i * 0.21) % 1;
          e.position.set(Math.sin(i * 2.4 + t * 2) * 0.12 * (0.4 + life), 0.08 + life * 0.55, 0.05);
          e.scale.setScalar(1 - life);
        });
      };
      flicker(0);
      return { g, move: flicker };
    },
    float() {
      const g = new THREE.Group(), bob = new THREE.Group();
      add(bob, lathe([[0, -0.2], [0.09, -0.17], [0.155, -0.08], [0.175, 0.02], [0, 0.02]]), paint('#ffffff'));
      add(bob, lathe([[0, 0.02], [0.175, 0.02], [0.155, 0.12], [0.09, 0.2], [0.03, 0.24], [0, 0.25]]), paint(C.coral));
      add(bob, drum(0.179, 0.03, 0.01), paint(C.ink), 0, 0.02);
      add(bob, drum(0.018, 0.26), paint('#ffffff'), 0, 0.36);
      add(bob, ball(0.04), paint(C.sun), 0, 0.5);
      add(bob, drum(0.014, 0.14), paint(C.ink), 0, -0.25);
      g.add(bob);
      add(g, drum(0.44, 0.04), paint(C.sky, { transparent: true, opacity: 0.75, depthWrite: false }), 0, -0.06);
      const ripples = [0, 1, 2].map(() => {
        const r = add(g, new THREE.TorusGeometry(1, 0.035, 8, 60), flat(C.blue, 0.6), 0, -0.035);
        r.rotation.x = Math.PI / 2;
        return r;
      });
      g.rotation.x = 0.42;
      const move = (t) => {
        bob.position.y = Math.sin(t * 2.1) * 0.045 - Math.max(0, Math.sin(t * 0.55)) ** 24 * 0.11; // now and then a bite
        bob.rotation.z = Math.sin(t * 1.3) * 0.1;
        ripples.forEach((r, i) => {
          const life = (t * 0.28 + i / 3) % 1, size = 0.19 + life * 0.3;
          r.scale.set(size, size, size * 0.3);
          r.material.opacity = 0.7 * (1 - life);
        });
      };
      move(0);
      return { g, move };
    },
    pool() {
      const g = new THREE.Group();
      const eight = canvasTexture(512, 256, (x, w, h) => {
        x.fillStyle = '#6a5a9e'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w * 0.25, h / 2, 46, 0, 7); x.fill();
        x.fillStyle = '#1d1a2b'; x.font = '700 66px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8', w * 0.25, h / 2 + 3);
      });
      // on a sphere u = 0.25 faces the camera
      add(g, ball(0.2), paint('#ffffff', { map: eight, roughness: 0.12 }), 0.17, -0.13).rotation.set(0.25, -0.15, 0);
      add(g, ball(0.13), paint(C.coral), 0.36, 0.2, -0.2);
      const cue = new THREE.Group();
      const dir = new THREE.Vector3(0.64, 0.2, 0).normalize();
      const along = (d) => new THREE.Vector3(0.17, -0.13, 0.02).addScaledVector(dir, -d).toArray();
      rod(along(0.25), along(0.285), 0.017, 0.017, paint(C.blue), cue);
      rod(along(0.285), along(0.32), 0.019, 0.019, paint('#ffffff'), cue);
      rod(along(0.32), along(0.68), 0.027, 0.019, paint('#ded2fb'), cue);
      rod(along(0.68), along(0.94), 0.033, 0.027, paint(C.violet), cue);
      g.add(cue);
      g.position.x = 0.04;
      const move = (t) => {
        const s = (t * 0.33) % 1; // draw back, strike, rest
        const back = s < 0.6 ? (s / 0.6) ** 2 : s < 0.68 ? 1 - ((s - 0.6) / 0.08) * 1.25 : -0.25 * Math.max(0, 1 - (s - 0.68) / 0.25);
        cue.position.copy(dir).multiplyScalar(-back * 0.09);
      };
      move(0);
      return { g, move };
    },
    plane() {
      const g = new THREE.Group(), body = new THREE.Group();
      add(body, lathe([[0, -0.46], [0.035, -0.43], [0.075, -0.28], [0.11, -0.05], [0.115, 0.2], [0.095, 0.34], [0.05, 0.42], [0, 0.44]]), paint('#ffffff')).rotation.z = -Math.PI / 2;
      const wing = (pts, depth, color) => {
        const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
        return new THREE.Mesh(block(s, depth, 0.012), paint(color));
      };
      for (const side of [-1, 1]) {
        const main = wing([[0.14, 0], [-0.14, 0.44], [-0.23, 0.44], [-0.1, 0]], 0.012, C.violet);
        main.rotation.x = (Math.PI / 2) * side;
        const tail = wing([[-0.29, 0], [-0.43, 0.18], [-0.47, 0.18], [-0.42, 0]], 0.008, C.coral);
        tail.rotation.x = (Math.PI / 2) * side;
        body.add(main, tail);
        const engine = add(body, drum(0.035, 0.14), paint(C.blue), 0.02, -0.06, side * 0.17);
        engine.rotation.z = Math.PI / 2;
        for (let i = 0; i < 5; i++) add(body, ball(0.017), paint(C.blue), 0.2 - i * 0.085, 0.035, side * 0.108);
      }
      body.add(wing([[-0.28, 0.06], [-0.43, 0.26], [-0.49, 0.26], [-0.43, 0.05]], 0.012, C.coral));
      body.rotation.set(0.55, -0.35, 0.2);
      g.add(body);
      const puffs = [0, 1, 2, 3].map((i) => add(g, ball(0.035 - i * 0.005), flat('#ffffff', 0.9 - i * 0.18), -0.54 - i * 0.11, -0.13 - i * 0.035));
      const move = (t) => {
        body.rotation.z = 0.2 + Math.sin(t * 1.1) * 0.07;
        puffs.forEach((p, i) => p.scale.setScalar(1 + Math.sin(t * 4 - i) * 0.2));
      };
      g.position.x = 0.14; // the trail counts too
      return { g, move };
    },
    suitcase() {
      const g = new THREE.Group();
      add(g, block(roundRect(0.66, 0.5, 0.11), 0.2, 0.035), paint(C.teal), 0, -0.06);
      for (const x of [-0.17, 0.17]) add(g, block(roundRect(0.065, 0.58, 0.02), 0.28, 0.008), paint(C.cream), x, -0.06);
      add(g, new THREE.TorusGeometry(0.12, 0.028, 14, 40, Math.PI), paint(C.ink), 0, 0.22);
      for (const x of [-0.22, 0.22]) add(g, ball(0.05), paint(C.ink), x, -0.36);
      add(g, drum(0.075, 0.012), paint(C.coral), 0.01, 0.03, 0.14).rotation.x = Math.PI / 2;
      add(g, block(roundRect(0.13, 0.09, 0.02), 0.012, 0.004), paint(C.sun), -0.01, -0.17, 0.14).rotation.z = -0.2;
      g.rotation.set(0.18, -0.45, -0.06);
      return { g };
    },
    europe() {
      const g = new THREE.Group();
      add(g, block(roundRect(1.12, 1.08, 0.12), 0.05, 0.02), paint(C.sky, { roughness: 0.45, clearcoat: 0.5 }), 0, 0, -0.05);
      const been = paint('#5b34c4', { roughness: 0.7, clearcoat: 0.1 }), rest = paint('#c9bdee', { roughness: 0.75, clearcoat: 0.05 });
      for (const [name, rings] of Object.entries(EUROPE)) {
        const visited = VISITED.includes(name);
        for (const flatRing of rings) {
          const pts = [];
          for (let i = 0; i < flatRing.length; i += 2) pts.push(new THREE.Vector2(flatRing[i] / 1000, flatRing[i + 1] / 1000));
          const depth = visited ? 0.055 : 0.028;
          const geo = block(new THREE.Shape(pts), depth, 0);
          add(g, geo, visited ? been : rest, 0, 0, depth / 2 - 0.005);
          // a thin border keeps neighbours apart
          const edge = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, depth - 0.003)));
          g.add(new THREE.LineLoop(edge, new THREE.LineBasicMaterial({ color: '#ffffff' })));
        }
      }
      g.rotation.x = -0.3;
      return { g };
    },
  };

  // every floating copy is its own model, kept for when the world is rebuilt
  const made = new Map();
  return (name, copy) => {
    const key = `${name}${copy}`;
    if (!made.has(key)) made.set(key, make[name]());
    return made.get(key);
  };
}
