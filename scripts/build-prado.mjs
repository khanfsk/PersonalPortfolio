// Builds a web-ready Prado from the Sketchfab GLB:
// drops hidden/duplicate/badge parts, replaces materials with metal-rough PBR,
// places four rims at the hubs, grounds the car at y=0, simplifies and compresses.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { clearNodeParent, prune, dedup, weld, simplify, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const [, , SRC, OUT] = process.argv;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(SRC);
const root = doc.getRoot();
const scene = root.listScenes()[0];
const group = scene.listChildren()[0].listChildren()[0];

const DROP = [
  /^etk_/, /^150_engbaycrap/, /^150_strutbrace/, /^150_radiator/, /^150_radsupport/,   // engine bay, hidden under the bonnet
  /_tune$/, /_dmg$/, /^150_bumper_F_plast$/, /^150_bumper_R_plast$/, /\.00\d$/,          // alternate / damaged / duplicate parts
  /_sport$/, /^150_windshield_prodam$/, /^150_tailgateglass_arab$/, /^Plane\.00\d$/,      // sport brakes, "for sale" glass, decals
  /^150_logo_F$/, /^150_lettering_tailgate/, /^primera_hubcap/, /^150_needle_/, /pedal$/,  // badges, tiny interior bits
];
const CHASSIS = /lowerarm|upperarm|halfshaft|hub_|strut_F|tierod|steeringbox|driveshaft|diff|swaybar|bumperbar|transfercase|caliper/;

const mat = (name, color, { metal = 0, rough = 0.5, alpha = 1, emissive = null, ei = 1 } = {}) => {
  const m = doc.createMaterial(name).setBaseColorFactor([...color, alpha]).setMetallicFactor(metal).setRoughnessFactor(rough);
  if (alpha < 1) m.setAlphaMode('BLEND');
  if (emissive) m.setEmissiveFactor(emissive.map((x) => x * ei));
  return m;
};
const lin = (hex) => { const c = parseInt(hex.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };
const M = {
  paint: mat('paint', lin('#f1efe9'), { rough: 0.32 }),
  trim: mat('trim', lin('#1c1c1c'), { rough: 0.65 }),
  chrome: mat('chrome', lin('#e6e6e6'), { metal: 1, rough: 0.12 }),
  chassis: mat('chassis', lin('#262626'), { metal: 0.5, rough: 0.6 }),
  disc: mat('disc', lin('#8a8a8a'), { metal: 0.9, rough: 0.35 }),
  window: mat('window', lin('#141b20'), { rough: 0.04, alpha: 0.72 }),
  lampGlass: mat('lampGlass', lin('#ffffff'), { rough: 0.02, alpha: 0.18 }),
  reflector: mat('reflector', lin('#d9d9d9'), { metal: 1, rough: 0.2, emissive: lin('#fff4dc'), ei: 0.15 }),
  red: mat('tailRed', lin('#a3120d'), { rough: 0.25, emissive: lin('#7a0a06'), ei: 0.6 }),
  amber: mat('amber', lin('#e07a10'), { rough: 0.25, emissive: lin('#9a4a00'), ei: 0.4 }),
  wood: mat('wood', lin('#5a3a22'), { rough: 0.5 }),
  fabric: mat('fabric', lin('#3a3632'), { rough: 0.9 }),
  interior: mat('interior', lin('#2c2a28'), { rough: 0.8 }),
  rim: mat('rim', lin('#dcdcdc'), { metal: 0.85, rough: 0.22 }),
};
function pick(nodeName, matName) {
  const n = nodeName, m = (matName || '').toLowerCase();
  if (/glass/.test(n) || /glass/.test(m)) return /light/.test(n) ? M.lampGlass : M.window;
  if (/brakedisc/.test(n)) return M.disc;
  if (CHASSIS.test(n)) return M.chassis;
  if (/wheel|hubcap/.test(n)) return m.includes('mirror') ? M.chrome : M.rim;
  if (/taillight/.test(m)) return M.red;
  if (/signal/.test(m)) return M.amber;
  if (/headlight|foglight|_lights|reverselight/.test(m)) return M.reflector;
  if (m.startsWith('etk800_interior') || m.startsWith('etk800_gauges') || m.startsWith('sveno') || m.startsWith('svet')) return M.interior;
  if (m.startsWith('etk800')) return M.paint;
  if (m.startsWith('mirror')) return M.chrome;
  if (m.startsWith('derevo')) return M.wood;
  if (m.startsWith('siduxa')) return M.fabric;
  if (m.startsWith('fary')) return M.trim;
  return M.trim;  // plastic and anything else
}


// Remove badge triangles: small triangles (all edges under maxEdge) whose centroid falls in a box, in world space.
function removeBadge(group, nodeName, matPrefixes, box, maxEdge, repaint = null) {
  const n = group.listChildren().find((c) => c.getName() === nodeName);
  let removed = 0;
  n.traverse((c) => {
    const mesh = c.getMesh(); if (!mesh) return;
    const wm = c.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      const mname = (p.getMaterial()?.getName() || '').toLowerCase();
      if (!matPrefixes.some((m) => mname.startsWith(m))) continue;
      const pos = p.getAttribute('POSITION'), idx = p.getIndices();
      const v = (i) => { const a = pos.getElement(i, []); return [0, 1, 2].map((r) => wm[r] * a[0] + wm[4 + r] * a[1] + wm[8 + r] * a[2] + wm[12 + r]); };
      const keep = [], moved = [];
      for (let t = 0; t < idx.getCount() / 3; t++) {
        const ids = [0, 1, 2].map((k) => idx.getScalar(t * 3 + k));
        const [a, b, c2] = ids.map(v);
        const cen = [0, 1, 2].map((k) => (a[k] + b[k] + c2[k]) / 3);
        const edge = Math.max(Math.hypot(...a.map((x, k) => x - b[k])), Math.hypot(...b.map((x, k) => x - c2[k])), Math.hypot(...c2.map((x, k) => x - a[k])));
        const inBox = cen.every((x, k) => x >= box.min[k] && x <= box.max[k]);
        if (inBox && edge < maxEdge) { removed++; moved.push(...ids); continue; }
        keep.push(...ids);
      }
      const arr = pos.getCount() > 65535 ? new Uint32Array(keep) : new Uint16Array(keep);
      idx.setArray(arr);
      if (repaint && moved.length) {   // keep the shape, but in body paint instead of a badge
        const q = doc.createPrimitive().setMaterial(repaint)
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(pos.getCount() > 65535 ? new Uint32Array(moved) : new Uint16Array(moved)).setBuffer(idx.getBuffer()));
        for (const sem of p.listSemantics()) q.setAttribute(sem, p.getAttribute(sem));
        mesh.addPrimitive(q);
      }
    }
  });
  console.log(`badge removed from ${nodeName}: ${removed} triangles`);
}

// Toyota emblems on the grille and tailgate
removeBadge(group, '150_grille', ['mirror', 'plastic'], { min: [-0.1, 0.9, 2.235], max: [0.1, 1.04, 2.3] }, 0.035);
removeBadge(group, '150_tailgate', ['mirror', 'plastic'], { min: [-0.12, 1.1, -2.52], max: [0.12, 1.31, -2.38] }, 0.2, M.paint);

const kept = [];
let wheelNode, hubcapNode;
for (const n of group.listChildren()) {
  const name = n.getName();
  if (DROP.some((r) => r.test(name))) { n.traverse((c) => c.dispose()); continue; }
  n.traverse((c) => { const mesh = c.getMesh(); if (mesh) for (const p of mesh.listPrimitives()) if (!Object.values(M).includes(p.getMaterial())) p.setMaterial(pick(name, p.getMaterial()?.getName())); });
  if (name === 'prado_wheel') wheelNode = n; else if (name === 'prado_hubcap') hubcapNode = n; else kept.push(n);
}

// new hierarchy: prado > body (all panels) + wheel_FL/FR/RL/RR
const prado = doc.createNode('prado');
const body = doc.createNode('body');
prado.addChild(body);
scene.addChild(prado);
for (const n of [...kept, wheelNode, hubcapNode]) clearNodeParent(n);
for (const n of kept) body.addChild(n);

const HUB = { x: 0.83, y: 0.33, zf: 1.405, zr: -1.41 };
const TYRE_R = 0.39;
const wheelMeshes = [];
for (const src of [wheelNode, hubcapNode]) src.traverse((c) => { if (c.getMesh()) wheelMeshes.push({ mesh: c.getMesh(), rot: src.getRotation() }); });
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const flipY = [0, 1, 0, 0];  // 180 degrees about Y: mirrors the rim to face outward on the right side
for (const [id, side, z] of [['FL', 1, HUB.zf], ['FR', -1, HUB.zf], ['RL', 1, HUB.zr], ['RR', -1, HUB.zr]]) {
  const w = doc.createNode(`wheel_${id}`).setTranslation([side * HUB.x, HUB.y, z]);
  for (const { mesh, rot } of wheelMeshes) {
    const c = doc.createNode(`wheel_${id}_part`).setMesh(mesh).setRotation(side > 0 ? rot : qmul(flipY, rot));
    w.addChild(c);
  }
  prado.addChild(w);
}
wheelNode.dispose(); hubcapNode.dispose();
scene.listChildren().filter((n) => n !== prado).forEach((n) => n.traverse((c) => c.dispose()));
prado.setTranslation([0, TYRE_R - HUB.y, 0]);   // tyres touch y = 0

// drop the old spec-gloss materials and anything now unused
for (const m of root.listMaterials()) if (!Object.values(M).includes(m)) m.dispose();
root.listExtensionsUsed().filter((e) => e.extensionName === 'KHR_materials_pbrSpecularGlossiness').forEach((e) => e.dispose());
await doc.transform(
  prune(), dedup(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.75, error: 0.0003 }),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);
await io.write(OUT, doc);

let tris = 0;
root.listMeshes().forEach((m) => m.listPrimitives().forEach((p) => { tris += (p.getIndices()?.getCount() ?? 0) / 3; }));
const b = getBounds(scene);
console.log('triangles (unique meshes):', Math.round(tris), ' bounds', b.min.map((x) => x.toFixed(2)), b.max.map((x) => x.toFixed(2)));
