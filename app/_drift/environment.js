/* Scenery for the drift lot: dune desert, date palms, and a row of restaurants.
   Everything is generated procedurally (canvas textures, merged geometry) so nothing is downloaded. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tex = (c, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- value noise ---------- */
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

/* ---------- desert ---------- */
export function makeDesert({ lotR }) {
  const SIZE = 3200, SEG = 280;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const wind = 0.6, cw = Math.cos(wind), sw = Math.sin(wind);
  const lo = new THREE.Color('#b78c57'), mid = new THREE.Color('#d7b07a'), hi = new THREE.Color('#ecd0a2');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const u = x * cw + z * sw, v = -x * sw + z * cw;                 // dunes run across the wind
    const body = fbm(u * 0.0035, v * 0.0019);
    const ridge = 1 - Math.abs(2 * fbm(u * 0.0052 + 3.1, v * 0.0028 - 1.7, 4) - 1);
    const far = smooth(lotR + 120, lotR + 420, r);
    const near = smooth(lotR + 8, lotR + 60, r) * 0.6;                 // gentle hummocks just outside the lot
    const h = far * (body * 30 + ridge * ridge * 34 - 14) + near * (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 1.6;
    pos.setY(i, Math.max(h, 0) - 0.06);
    const k = clamp(0.5 + h / 40 + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 0.5, 0, 1);
    c.copy(k < 0.5 ? lo : mid).lerp(k < 0.5 ? mid : hi, k < 0.5 ? k * 2 : (k - 0.5) * 2);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();

  // fine grain (multiplied over the vertex colour) and wind ripples as a normal map
  const N = 512;
  const grainC = canvas(N, N), g = grainC.getContext('2d');
  const img = g.createImageData(N, N);
  const hmap = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const warp = fbm(x / 70, y / 70, 3) * 9;
    const rip = Math.sin(((x + warp * 6) / N) * Math.PI * 2 * 24 + Math.sin(y / N * Math.PI * 2 * 3) * 1.2);
    hmap[y * N + x] = rip * 0.5 + 0.5 + (Math.random() - 0.5) * 0.15;
    const grain = 232 + (Math.random() - 0.5) * 34 + rip * 6;
    const i = (y * N + x) * 4;
    img.data[i] = grain; img.data[i + 1] = grain - 3; img.data[i + 2] = grain - 8; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const nC = canvas(N, N), ng = nC.getContext('2d'), nImg = ng.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const hx = hmap[y * N + ((x + 1) % N)] - hmap[y * N + ((x - 1 + N) % N)];
    const hy = hmap[((y + 1) % N) * N + x] - hmap[((y - 1 + N) % N) * N + x];
    const n = new THREE.Vector3(-hx * 2.2, -hy * 2.2, 1).normalize();
    const i = (y * N + x) * 4;
    nImg.data[i] = (n.x * 0.5 + 0.5) * 255; nImg.data[i + 1] = (n.y * 0.5 + 0.5) * 255; nImg.data[i + 2] = (n.z * 0.5 + 0.5) * 255; nImg.data[i + 3] = 255;
  }
  ng.putImageData(nImg, 0, 0);
  const grainT = tex(grainC), normalT = tex(nC, false);
  for (const t of [grainT, normalT]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(560, 560); }
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, map: grainT, normalMap: normalT, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.96,
  }));
  mesh.receiveShadow = true;
  return mesh;
}

/* ---------- date palms ---------- */
function barkTexture() {
  const c = canvas(128, 256), g = c.getContext('2d');
  g.fillStyle = '#6d5236'; g.fillRect(0, 0, 128, 256);
  // criss-cross of old leaf bases
  for (let row = 0; row < 16; row++) for (let k = 0; k < 5; k++) {
    const x = k * 32 + (row % 2) * 16, y = row * 16;
    const shade = 90 + Math.random() * 40;
    g.fillStyle = `rgb(${shade + 30},${shade + 6},${shade - 30})`;
    g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 15, y + 10); g.lineTo(x + 30, y + 2); g.lineTo(x + 15, y + 17); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,28,16,0.6)'; g.lineWidth = 1.5; g.stroke();
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function frondTexture() {
  const c = canvas(128, 512), g = c.getContext('2d');
  g.clearRect(0, 0, 128, 512);
  g.lineCap = 'round';
  for (let y = 40; y < 505; y += 7) {                 // leaflets angled toward the tip, shorter near the end
    const s = y / 512, len = 58 * (1 - Math.pow(s, 2.2)) + 8;
    const shade = 105 + Math.random() * 40;
    g.strokeStyle = `rgb(${shade - 40},${shade + 10},${shade - 55})`;
    g.lineWidth = 3.2;
    for (const dir of [-1, 1]) { g.beginPath(); g.moveTo(64, 512 - y); g.lineTo(64 + dir * len, 512 - y - len * 0.55); g.stroke(); }
  }
  g.strokeStyle = '#6b6a32'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 0); g.stroke();
  const t = tex(c);
  return t;
}
function frondGeometry(len, width, droop) {
  const geo = new THREE.PlaneGeometry(width, len, 4, 12);
  geo.translate(0, len / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), s = y / len;
    p.setXYZ(i, x, y, droop * s * s * len - Math.abs(x) * 0.45);   // arch and droop, leaflets folded into a V
  }
  geo.computeVertexNormals();
  return geo;
}

let palmShared = null;
function palmMaterials() {
  if (palmShared) return palmShared;
  const frond = frondTexture();
  palmShared = {
    bark: new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 0.95 }),
    green: new THREE.MeshStandardMaterial({ map: frond, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, color: '#c9d8a0' }),
    dead: new THREE.MeshStandardMaterial({ map: frond, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, color: '#b48a52' }),
    dates: new THREE.MeshStandardMaterial({ color: '#b5651d', roughness: 0.6 }),
  };
  return palmShared;
}

export function makeDatePalm(rng) {
  const M = palmMaterials();
  const group = new THREE.Group();
  const h = 7.5 + rng() * 5;
  const lean = (rng() - 0.5) * 1.6, leanDir = rng() * Math.PI * 2;
  const top = new THREE.Vector3(Math.cos(leanDir) * lean, h, Math.sin(leanDir) * lean);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(top.x * 0.2, h * 0.35, top.z * 0.2),
    new THREE.Vector3(top.x * 0.6, h * 0.7, top.z * 0.6),
    top,
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 20, 0.3, 10, false);
  const uv = trunkGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i) * h / 1.3);
  const trunk = new THREE.Mesh(trunkGeo, M.bark);
  trunk.castShadow = true;
  group.add(trunk);
  // a thicker boot of old leaf bases just under the crown
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.1, 10), M.bark);
  boot.position.copy(top).add(new THREE.Vector3(0, -0.45, 0));
  boot.castShadow = true;
  group.add(boot);

  const place = (geo, azimuth, elev) => {
    const g = geo.clone();
    g.rotateX(Math.PI / 2 - elev);   // +y (frond length) -> outward and up by elev
    g.rotateY(azimuth);
    g.translate(top.x, top.y, top.z);
    return g;
  };
  const greens = [], deads = [];
  const rings = [[10, 0.75, 0.32], [8, 0.35, 0.42], [6, 1.05, 0.22]];   // [count, elevation, droop]
  rings.forEach(([n, elev, droop], ri) => {
    for (let i = 0; i < n; i++) {
      const len = 3.6 + rng() * 1.4 - ri * 0.3;
      greens.push(place(frondGeometry(len, 1.15, droop + rng() * 0.12), (i / n) * Math.PI * 2 + ri * 0.4 + rng() * 0.2, elev + (rng() - 0.5) * 0.2));
    }
  });
  for (let i = 0; i < 9; i++) {
    const g = place(frondGeometry(2.8 + rng(), 0.9, 0.05), (i / 9) * Math.PI * 2 + rng() * 0.3, -1.25 - rng() * 0.2);
    g.translate(0, -0.3, 0);
    deads.push(g);
  }
  const crown = new THREE.Mesh(mergeGeometries(greens), M.green);
  crown.castShadow = true;
  const skirt = new THREE.Mesh(mergeGeometries(deads), M.dead);
  skirt.castShadow = true;
  group.add(crown, skirt);

  // date clusters hanging under the crown
  const dateGeos = [];
  for (let k = 0; k < 3; k++) {
    const a = rng() * Math.PI * 2;
    for (let j = 0; j < 14; j++) {
      const s = new THREE.SphereGeometry(0.07, 5, 4);
      s.translate(top.x + Math.cos(a) * (0.45 + rng() * 0.2), top.y - 0.6 - rng() * 0.6, top.z + Math.sin(a) * (0.45 + rng() * 0.2));
      dateGeos.push(s);
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(dateGeos), M.dates));
  return group;
}

/* ---------- restaurant row ---------- */
// Logos supplied by the site owner (public/brands); they appear only on the storefront signs.
const SHOPS = [
  { name: 'KFC', logo: '/brands/kfc.png', bg: '#e4002b', accent: '#c8102e', stripes: '#ffffff' },
  { name: 'ALBAIK', logo: '/brands/albaik.png', bg: '#ffffff', accent: '#d71920' },
  { name: 'RAIQ', logo: '/brands/raiq.png', bg: '#ffffff', accent: '#d0161b', stripes: '#f0d400' },
  { name: 'MAMA NOURA', logo: '/brands/mamanoura.png', bg: '#1a72b2', accent: '#1a72b2', stripes: '#ffffff' },
];

// Load a logo and crop away its margin: transparent, or the same colour as its top-left corner.
const logoCache = {};
function loadLogo(url) {
  if (logoCache[url]) return logoCache[url];
  logoCache[url] = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = canvas(img.width, img.height), g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const [br, bgc, bb, ba] = [d[0], d[1], d[2], d[3]];
      const isBg = (i) => d[i + 3] <= 24 || (ba > 24 && Math.abs(d[i] - br) + Math.abs(d[i + 1] - bgc) + Math.abs(d[i + 2] - bb) < 60);
      let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4;
        if (!isBg(i)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 <= x0) { resolve(c); return; }
      const out = canvas(x1 - x0 + 1, y1 - y0 + 1);
      out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      resolve(out);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
  return logoCache[url];
}

// A sign face: brand background with the logo fitted inside a margin.
function logoSign({ logo, bg, w = 1024, h = 220, pad = 0.12, fallback }) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const t = tex(c);
  if (fallback) { g.fillStyle = '#1c1510'; g.font = `800 ${h * 0.5}px ui-sans-serif, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fallback, w / 2, h / 2); }
  loadLogo(logo).then((img) => {
    if (!img) return;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const s = Math.min((w * (1 - pad * 2)) / img.width, (h * (1 - pad * 2)) / img.height);
    g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
    t.needsUpdate = true;
  });
  return t;
}

function interiorTexture() {
  const c = canvas(256, 128), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#ffe9bf'); gr.addColorStop(0.55, '#d9a45c'); gr.addColorStop(1, '#5b3d22');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(60,35,20,0.55)'; g.fillRect(0, 80, 256, 48);                 // counter
  g.fillStyle = 'rgba(255,255,255,0.65)'; for (let x = 12; x < 256; x += 46) g.fillRect(x, 10, 30, 8);   // ceiling lights
  return tex(c);
}
function awningTexture(shop) {
  const c = canvas(256, 64), g = c.getContext('2d');
  g.fillStyle = shop.accent; g.fillRect(0, 0, 256, 64);
  if (shop.stripes) { g.fillStyle = shop.stripes; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 16, 64); }
  return tex(c);
}
function plasterTexture() {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = Math.random(); g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(120,95,60,0.12)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}

/* A row of three shops on a paved apron, facing the lot. Returns the scene group, box obstacles
   for collisions, the paved rectangle (driving there is asphalt, not sand), and a sign redraw hook. */
export function makeRestaurantRow({ angle, distance }) {
  const group = new THREE.Group();
  const cx = Math.sin(angle) * distance, cz = Math.cos(angle) * distance;
  group.position.set(cx, 0, cz);
  group.rotation.y = angle + Math.PI;            // local +z faces the lot centre
  const W = 15, D = 13, H = 6.2, GAP = 0.6, total = SHOPS.length * W + (SHOPS.length - 1) * GAP;

  const plaster = new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.95 });
  const trim = new THREE.MeshStandardMaterial({ color: '#cbb894', roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1a1f24', roughness: 0.05, metalness: 0.6, emissive: '#ffffff', emissiveMap: interiorTexture(), emissiveIntensity: 0.55 });
  const concrete = new THREE.MeshStandardMaterial({ color: '#cfc6b6', roughness: 0.95 });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#6f6a63', roughness: 0.92 });
  const metal = new THREE.MeshStandardMaterial({ color: '#9a978f', roughness: 0.5, metalness: 0.6 });
  const add = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };

  // paved apron with parking lines, and a raised pavement in front of the shops
  const APRON_D = 18;
  add(new THREE.BoxGeometry(total + 16, 0.06, APRON_D), apronMat, 0, 0.0, D / 2 + 3 + APRON_D / 2, false);
  const lineMat = new THREE.MeshBasicMaterial({ color: '#e9e4d8' });
  for (let x = -total / 2; x <= total / 2 + 0.01; x += 3) add(new THREE.BoxGeometry(0.12, 0.02, 5), lineMat, x, 0.045, D / 2 + 3 + 2.5, false);
  add(new THREE.BoxGeometry(total + 4, 0.22, 3), concrete, 0, 0.11, D / 2 + 1.5);

  SHOPS.forEach((shop, i) => {
    const x = -total / 2 + W / 2 + i * (W + GAP);
    add(new THREE.BoxGeometry(W, H, D), plaster, x, H / 2, 0);
    add(new THREE.BoxGeometry(W + 0.3, 0.9, D + 0.3), trim, x, H + 0.45, 0);                  // parapet
    add(new THREE.BoxGeometry(W - 2, 2.7, 0.12), glass, x, 1.55, D / 2 + 0.02, false);        // shop window
    add(new THREE.BoxGeometry(W - 1.6, 0.18, 0.2), trim, x, 2.98, D / 2 + 0.08);
    const sign = logoSign({ logo: shop.logo, bg: shop.bg, w: 1024, h: 198, pad: 0.07, fallback: shop.name });
    add(new THREE.BoxGeometry(W - 1, 2.7, 0.35), [trim, trim, trim, trim, new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.3, roughness: 0.5 }), trim], x, 4.78, D / 2 + 0.2);
    const awning = add(new THREE.BoxGeometry(W - 2, 0.08, 1.8), new THREE.MeshStandardMaterial({ map: awningTexture(shop), roughness: 0.8 }), x, 3.22, D / 2 + 0.9);
    awning.rotation.x = 0.22;
    for (const ax of [-3, 2.5]) add(new THREE.BoxGeometry(1.4, 0.8, 1.1), metal, x + ax, H + 1.3, -2);   // rooftop AC units
    // big rooftop sign: the logo at roughly 2.5x the fascia size, on legs above the parapet
    const roofSign = logoSign({ logo: shop.logo, bg: shop.bg, w: 1024, h: 512, pad: 0.05, fallback: shop.name });
    add(new THREE.BoxGeometry(11.5, 5.75, 0.3), [trim, trim, trim, trim, new THREE.MeshStandardMaterial({ map: roofSign, emissive: '#ffffff', emissiveMap: roofSign, emissiveIntensity: 0.3, roughness: 0.5 }), trim], x, H + 0.9 + 1.3 + 2.875, D / 2 - 1.2);
    for (const lx of [-4, 4]) add(new THREE.BoxGeometry(0.3, 1.5, 0.3), metal, x + lx, H + 0.9 + 0.75, D / 2 - 1.2);
  });

  const obstacles = [{ box: true, cx, cz, hw: total / 2, hd: D / 2 + 0.2, rot: group.rotation.y }];
  const paved = { cx, cz, rot: group.rotation.y, hw: total / 2 + 8, z0: D / 2 + 0.2, z1: D / 2 + 3 + APRON_D };
  return { group, obstacles, paved };
}

/* ---------- LuLu Hypermarket ---------- */
export function makeHypermarket({ angle, distance }) {
  const group = new THREE.Group();
  const cx = Math.sin(angle) * distance, cz = Math.cos(angle) * distance;
  group.position.set(cx, 0, cz);
  group.rotation.y = angle + Math.PI;            // local +z faces the lot
  const W = 95, D = 58, H = 15;
  const add = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const wall = new THREE.MeshStandardMaterial({ map: plasterTexture(), color: '#f4efe6', roughness: 0.9 });
  const green = new THREE.MeshStandardMaterial({ color: '#00843d', roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1a2228', roughness: 0.05, metalness: 0.6, emissive: '#ffffff', emissiveMap: interiorTexture(), emissiveIntensity: 0.5 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c9c6bf', roughness: 0.4, metalness: 0.7 });
  const apron = new THREE.MeshStandardMaterial({ color: '#6f6a63', roughness: 0.92 });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#e9e4d8' });

  add(new THREE.BoxGeometry(W, H, D), wall, 0, H / 2, 0);                                  // main hall
  add(new THREE.BoxGeometry(W + 0.6, 3.2, 0.6), green, 0, H - 1.2, D / 2 + 0.3);           // green fascia band
  add(new THREE.BoxGeometry(W + 0.6, 0.5, 0.7), white, 0, H - 3.0, D / 2 + 0.35);
  // tall entrance block with the logo
  const EW = 34, EH = H + 7;
  add(new THREE.BoxGeometry(EW, EH, 6), white, 0, EH / 2, D / 2 + 3);
  const logo = logoSign({ logo: '/brands/lulu.png', bg: '#ffffff', w: 1024, h: 600, pad: 0.06, fallback: 'LuLu' });
  add(new THREE.PlaneGeometry(20, 11.7), new THREE.MeshStandardMaterial({ map: logo, emissive: '#ffffff', emissiveMap: logo, emissiveIntensity: 0.25, roughness: 0.6 }), 0, 16, D / 2 + 6.02, false);
  const hyper = canvas(1024, 128), hg = hyper.getContext('2d');
  hg.fillStyle = '#00843d'; hg.fillRect(0, 0, 1024, 128);
  hg.fillStyle = '#ffffff'; hg.font = '800 84px ui-sans-serif, "Helvetica Neue", Arial, sans-serif'; hg.textAlign = 'center'; hg.textBaseline = 'middle';
  hg.fillText('HYPERMARKET', 512, 68);
  const hyperT = tex(hyper);
  add(new THREE.PlaneGeometry(26, 3.25), new THREE.MeshStandardMaterial({ map: hyperT, roughness: 0.6 }), 0, 8.3, D / 2 + 6.03, false);
  add(new THREE.BoxGeometry(22, 5, 0.2), glass, 0, 2.5, D / 2 + 6.05, false);              // glass entrance
  // canopy on columns
  add(new THREE.BoxGeometry(40, 0.6, 9), green, 0, 6.3, D / 2 + 10);
  for (const x of [-18, -6, 6, 18]) add(new THREE.CylinderGeometry(0.35, 0.35, 6, 12), steel, x, 3, D / 2 + 14);
  // shop windows along the frontage
  for (const x of [-34, -24, 24, 34]) add(new THREE.BoxGeometry(8, 4, 0.2), glass, x, 2.4, D / 2 + 0.1, false);
  // rooftop plant
  for (const [x, z] of [[-30, -10], [-10, -18], [15, -8], [32, -16]]) add(new THREE.BoxGeometry(7, 2.2, 5), steel, x, H + 1.1, z);

  // big parking lot with bays and light poles
  const PD = 62;
  add(new THREE.BoxGeometry(W + 30, 0.06, PD), apron, 0, 0, D / 2 + 6 + PD / 2, false);
  for (const row of [D / 2 + 22, D / 2 + 42]) {
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 3) add(new THREE.BoxGeometry(0.12, 0.02, 5), lineMat, x, 0.045, row, false);
    add(new THREE.BoxGeometry(W, 0.02, 0.12), lineMat, 0, 0.045, row - 2.5, false);
  }
  for (const x of [-40, -13, 13, 40]) for (const z of [D / 2 + 30, D / 2 + 52]) {
    add(new THREE.CylinderGeometry(0.15, 0.2, 11, 8), steel, x, 5.5, z);
    add(new THREE.BoxGeometry(1.6, 0.25, 0.6), white, x, 11, z);
  }

  const obstacles = [
    { box: true, cx, cz, hw: W / 2, hd: D / 2, rot: group.rotation.y },
    ...[-18, -6, 6, 18].map((x) => {           // canopy columns
      const c = Math.cos(group.rotation.y), s = Math.sin(group.rotation.y), lz = D / 2 + 14;
      return { x: cx + x * c + lz * s, z: cz - x * s + lz * c, r: 0.4 };
    }),
  ];
  const ec = Math.cos(group.rotation.y), es = Math.sin(group.rotation.y), elz = D / 2 + 3;
  obstacles.push({ box: true, cx: cx + elz * es, cz: cz + elz * ec, hw: EW / 2, hd: 3, rot: group.rotation.y });   // entrance block
  const paved = { cx, cz, rot: group.rotation.y, hw: (W + 30) / 2, z0: D / 2, z1: D / 2 + 6 + PD };
  return { group, obstacles, paved };
}

/* is (x, z) on any paved area? Each area is a rectangle in its building's local frame. */
export function onPaved(areas, x, z) {
  return areas.some((p) => {
    const dx = x - p.cx, dz = z - p.cz, c = Math.cos(-p.rot), s = Math.sin(-p.rot);
    const lx = dx * c + dz * s, lz = -dx * s + dz * c;
    return Math.abs(lx) <= p.hw && lz >= p.z0 - 1 && lz <= p.z1;
  });
}
