'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/* Real car model: "Toyota Land Cruiser Prado 5-Door J150 2009" by szymonpasterczyk (CC BY 4.0),
   cleaned up and compressed by scripts/build-prado.mjs. The built-in car is the fallback. */
const CAR_MODEL = { url: '/models/prado.glb' };
import { experiences, projects, skills } from '../data';
import { createAudio } from './audio';
import { makeDesert, makeDatePalm, makeRestaurantRow, makeHypermarket, onPaved } from './environment';

/* ---------------- world layout (metres) ---------------- */
const LOT_R = 120;          // asphalt lot radius
const ZONE_D = 92;          // distance of each section's bay from the centre
const BAY_R = 9;            // bay radius
const BOARD_D = 110;        // billboard distance
const WORLD_R = 235;        // drivable radius (sand beyond the lot)

/* chase camera: closer and lower so the car fills more of the screen */
const CAM = { dist: 6.6, height: 2.7, ahead: 4, lookY: 1.2, fov: 52, fovKick: 0.18 };

const ZONES = [
  { id: 'experience', en: 'Experience', ar: 'الخبرات', a: 0 },
  { id: 'projects', en: 'Projects', ar: 'المشاريع', a: Math.PI / 2 },
  { id: 'toolkit', en: 'Toolkit', ar: 'الأدوات', a: Math.PI },
  { id: 'contact', en: 'Contact', ar: 'تواصل', a: -Math.PI / 2 },
].map((z) => ({ ...z, x: Math.sin(z.a) * ZONE_D, z: Math.cos(z.a) * ZONE_D }));

const PAL = {
  ivory: '#f2e6cc', ink: '#1c1510', red: '#a3301c', ochre: '#d9982a',
  green: '#0f6b3f', asphalt: '#77716a', sand: '#d9b47a',
};

/* ---------------- small helpers ---------------- */
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};
function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- the car: 2015 Land Cruiser Prado TX-L (J150), white, no badges ---------------- */
const WHEEL_R = 0.39;
const WHEEL_X = 0.83;
const AXLE_F = 1.405, AXLE_R = -1.41;

function extrudeProfile(points, depth, bevel) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 3, curveSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);      // shape x -> car forward (z); extrusion -> car width (x)
  geo.computeVertexNormals();
  return geo;
}

function makeCar() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const white = new THREE.MeshPhysicalMaterial({ color: '#f1efe9', roughness: 0.38, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07 });
  const trim = new THREE.MeshStandardMaterial({ color: '#2b2926', roughness: 0.75 });
  const glass = new THREE.MeshStandardMaterial({ color: '#16202a', roughness: 0.08, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d4d1ca', roughness: 0.18, metalness: 0.95 });
  const silver = new THREE.MeshStandardMaterial({ color: '#a9a69f', roughness: 0.35, metalness: 0.7 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#f7f3e6', emissive: '#fff0c4', emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.4 });
  const tail = new THREE.MeshStandardMaterial({ color: '#a51d16', emissive: '#6e0f0a', emissiveIntensity: 0.7, roughness: 0.2 });
  const add = (m) => { m.castShadow = true; body.add(m); return m; };

  // Body shell from the J150 side profile: sloped bonnet, raked windscreen, near-vertical tailgate
  add(new THREE.Mesh(extrudeProfile([
    [-2.33, 0.47], [-2.34, 1.22], [-2.25, 1.78], [0.42, 1.82], [1.22, 1.33],
    [2.12, 1.22], [2.31, 1.1], [2.37, 0.56], [2.25, 0.44], [-2.22, 0.44],
  ], 1.76, 0.07), white));

  // Side glass (greenhouse), slightly proud of the body sides
  add(new THREE.Mesh(extrudeProfile([[-2.13, 1.3], [-2.07, 1.7], [0.38, 1.75], [1.08, 1.34]], 1.9, 0.03), glass));
  // C-pillar and B-pillar
  add(box(2.0, 0.46, 0.2, white, 0, 1.51, -1.5));
  add(box(1.99, 0.44, 0.1, trim, 0, 1.52, -0.2));

  // Windscreen on the raked line
  const slope = Math.atan2(1.82 - 1.33, 1.22 - 0.42);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.6, Math.hypot(0.8, 0.49) * 0.84), glass);
  ws.rotation.x = -(Math.PI / 2 - slope);
  ws.position.set(0, (1.33 + 1.82) / 2 + Math.cos(slope) * 0.06, (1.22 + 0.42) / 2 + Math.sin(slope) * 0.06);
  add(ws);
  // Rear window
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.44), glass);
  rw.rotation.y = Math.PI;
  rw.position.set(0, 1.52, -2.39);
  add(rw);

  // Front: chrome vertical-bar grille, swept headlights, bumper, skid plate
  const grille = new THREE.Group();
  grille.position.set(0, 0.92, 2.42);
  grille.rotation.x = -0.08;
  grille.add(box(1.1, 0.4, 0.05, chrome, 0, 0, 0));
  grille.add(box(1.02, 0.33, 0.06, trim, 0, 0, 0.005));
  for (let i = 0; i < 7; i++) grille.add(box(0.035, 0.33, 0.07, chrome, -0.42 + i * 0.14, 0, 0.01));
  body.add(grille);
  for (const s of [-1, 1]) {
    const hl = box(0.44, 0.18, 0.08, lamp, s * 0.72, 1.02, 2.34);
    hl.rotation.y = s * 0.38;
    hl.rotation.x = -0.1;
    add(hl);
    add(box(0.12, 0.08, 0.04, lamp, s * 0.74, 0.62, 2.41));     // fog lamps
    add(box(0.08, 0.13, 0.08, white, s * 1.0, 1.47, 0.98));      // mirror arm
    add(box(0.1, 0.17, 0.24, white, s * 1.05, 1.5, 0.92));      // mirror
    for (const z of [0.38, -0.78]) add(box(0.03, 0.04, 0.16, chrome, s * 0.955, 1.17, z)); // door handles
    add(box(0.18, 0.05, 2.1, trim, s * 0.98, 0.47, 0.03));      // side step
    add(box(0.16, 0.012, 2.08, silver, s * 0.98, 0.5, 0.03));
    add(box(0.05, 0.05, 2.35, silver, s * 0.7, 1.95, -0.85));   // roof rails
    for (const z of [0.25, -1.95]) add(box(0.07, 0.09, 0.14, trim, s * 0.7, 1.89, z));
    add(box(0.17, 0.32, 0.07, tail, s * 0.85, 1.12, -2.38));     // tail lamps
    add(box(0.06, 0.32, 0.22, tail, s * 0.93, 1.12, -2.28));     // wrap-around
  }
  add(box(1.0, 0.11, 0.06, silver, 0, 0.5, 2.39));               // skid plate
  add(box(1.9, 0.2, 0.12, trim, 0, 0.52, -2.36));                // rear bumper
  add(box(0.5, 0.11, 0.03, silver, 0, 1.0, -2.41));              // tailgate garnish

  // Wheel arches: dark wells with body-colour lips
  for (const z of [AXLE_F, AXLE_R]) for (const s of [-1, 1]) {
    const well = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI), trim);
    well.rotation.y = s * Math.PI / 2;
    well.position.set(s * 0.952, WHEEL_R, z);
    body.add(well);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 6, 24, Math.PI), white);
    lip.rotation.y = s * Math.PI / 2;
    lip.position.set(s * 0.95, WHEEL_R, z);
    add(lip);
  }

  // Wheels: tyre, six-spoke alloy
  const tyre = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: 0.95 });
  const wheels = [];
  for (const [x, z, front] of [[WHEEL_X, AXLE_F, true], [-WHEEL_X, AXLE_F, true], [WHEEL_X, AXLE_R, false], [-WHEEL_X, AXLE_R, false]]) {
    const s = Math.sign(x);
    const pivot = new THREE.Group();
    pivot.position.set(x, WHEEL_R, z);
    const spin = new THREE.Group();
    pivot.add(spin);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.27, 24), tyre);
    t.rotation.z = Math.PI / 2;
    t.castShadow = true;
    spin.add(t);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.275, 24), silver);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    for (let i = 0; i < 6; i++) {           // dark pockets between the six spokes
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.075, 0.13), tyre);
      pocket.position.set(s * 0.14, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
      pocket.rotation.x = -a;
      spin.add(pocket);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.29, 12), chrome);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    root.add(pivot);
    wheels.push({ pivot, spin, front });
  }
  return { root, body, wheels };
}

/* Swap the built-in car for the real model if it is present.
   The model is prepared offline (see scripts/build-prado.mjs): metres, +Z forward, +X left,
   tyres touching y = 0, and four rims named wheel_FL / wheel_FR / wheel_RL / wheel_RR. */
function makeTyre() {
  const pts = [[0.245, -0.128], [0.33, -0.134], [0.372, -0.126], [0.388, -0.1], [0.39, 0], [0.388, 0.1], [0.372, 0.126], [0.33, 0.134], [0.245, 0.128]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 48);
  g.rotateZ(Math.PI / 2);   // lathe axis Y -> wheel axle X
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#191817', roughness: 0.92, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}

async function loadCarModel(car, isDisposed) {
  try {
    const head = await fetch(CAR_MODEL.url, { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') || '').match(/gltf|octet|model/)) return;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(CAR_MODEL.url);
    if (isDisposed()) return;
    const model = gltf.scene;

    const paint = new THREE.MeshPhysicalMaterial({ color: '#f1efe9', roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.material?.name === 'paint') o.material = paint;
      else if (o.material?.transparent) o.material.depthWrite = false;
    });

    while (car.body.children.length) car.body.remove(car.body.children[0]);
    car.wheels.forEach((w) => car.root.remove(w.pivot));
    car.wheels.length = 0;
    car.body.add(model);
    model.updateMatrixWorld(true);

    for (const id of ['FL', 'FR', 'RL', 'RR']) {
      const node = model.getObjectByName(`wheel_${id}`);
      if (!node) continue;
      const pivot = new THREE.Group();
      pivot.position.copy(car.root.worldToLocal(node.getWorldPosition(new THREE.Vector3())));
      const spin = new THREE.Group();
      pivot.add(spin);
      car.root.add(pivot);
      spin.attach(node);
      const tyre = makeTyre();
      tyre.position.x = id.endsWith('L') ? 0.022 : -0.022;
      spin.add(tyre);
      car.wheels.push({ pivot, spin, front: id[0] === 'F' });
    }
    if (process.env.NODE_ENV !== 'production' && window.__drift) window.__drift.model = model;
  } catch (e) {
    console.warn('Car model not loaded, using the built-in car:', e?.message || e);
  }
}

/* ---------------- the component ---------------- */
export default function DriftGame({ arabicFamily = 'serif', arabicClass = '' }) {
  const mountRef = useRef(null);
  const hud = useRef({});
  const keys = useRef({ up: false, down: false, left: false, right: false, hb: false });
  const [zone, setZone] = useState(null);
  const [started, setStarted] = useState(false);
  const [reader, setReader] = useState(false);
  const [touch, setTouch] = useState(false);
  const [compact, setCompact] = useState(false);   // phone-sized screen: smaller HUD, radio starts closed
  const [infoOpen, setInfoOpen] = useState(false);
  const pausedRef = useRef(true);
  const startedRef = useRef(false);
  const lastZoneRef = useRef(null);
  const audioRef = useRef(null);
  const [muted, setMuted] = useState(false);
  const [radioOn, setRadioOn] = useState(false);
  const [engineTest, setEngineTest] = useState(null);   // /drift?enginetest: { rpm, throttle }
  useEffect(() => { if (new URLSearchParams(window.location.search).has('enginetest')) setEngineTest({ rpm: 600, throttle: false }); }, []);
  useEffect(() => { audioRef.current?.setOverride(engineTest); }, [engineTest, started]);
  const begin = () => { setStarted(true); audioRef.current?.start(); setRadioOn(!window.matchMedia('(max-width: 640px), (max-height: 500px)').matches); };

  useEffect(() => {
    pausedRef.current = !started || !!zone || reader;
    startedRef.current = started;
  }, [started, zone, reader]);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    const mq = window.matchMedia('(max-width: 640px), (max-height: 500px)');
    const onMq = () => setCompact(mq.matches);
    onMq(); mq.addEventListener('change', onMq);
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const audio = createAudio();
    audioRef.current = audio;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#efc999', 160, 820);
    const camera = new THREE.PerspectiveCamera(58, mount.clientWidth / mount.clientHeight, 0.1, 3000);

    /* sky */
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          top: { value: new THREE.Color('#5d80b0') },
          mid: { value: new THREE.Color('#f0b77e') },
          low: { value: new THREE.Color('#f6d5a4') },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;
          void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.5, h)) : low;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`,
      })
    );
    scene.add(sky);

    /* image-based lighting from the desert sky, for paint, glass and chrome reflections */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(sky.clone());
    const envSun = new THREE.Mesh(new THREE.SphereGeometry(60, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d0').multiplyScalar(6) }));
    envSun.position.set(-0.75, 0.22, -0.62).multiplyScalar(1200);
    envScene.add(envSun);
    const envGround = new THREE.Mesh(new THREE.CircleGeometry(1400, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8a6a45' }));
    envGround.position.y = -2;
    envScene.add(envGround);
    const envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.7;
    const sunDir = new THREE.Vector3(-0.75, 0.22, -0.62).normalize();
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(38, 40), new THREE.MeshBasicMaterial({ color: '#fff0cf', fog: false }));
    scene.add(sunDisc);

    /* lights */
    scene.add(new THREE.HemisphereLight('#f6dcb4', '#a07a4c', 1.5));
    const sun = new THREE.DirectionalLight('#ffd7a0', 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 });
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);

    /* ground: dune desert with wind ripples (environment.js) */
    const rng = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    scene.add(makeDesert({ lotR: LOT_R }));

    /* asphalt lot with painted bays; skid marks are drawn into the same canvas */
    const S = 1024;
    const lotC = document.createElement('canvas');
    lotC.width = lotC.height = S;
    const lc = lotC.getContext('2d');
    const m2p = S / (2 * LOT_R);
    const toP = (x, z) => [(x / LOT_R + 1) / 2 * S, (z / LOT_R + 1) / 2 * S];
    lc.fillStyle = PAL.asphalt; lc.fillRect(0, 0, S, S);
    for (let i = 0; i < 70000; i++) {
      const v = 100 + rng() * 45 | 0;
      lc.fillStyle = `rgba(${v},${v - 3},${v - 7},0.45)`;
      lc.fillRect(rng() * S, rng() * S, 1, 1);
    }
    lc.strokeStyle = 'rgba(242,234,216,0.85)';
    lc.lineWidth = 0.5 * m2p;
    lc.beginPath(); lc.arc(S / 2, S / 2, (LOT_R - 3) * m2p, 0, Math.PI * 2); lc.stroke();
    lc.setLineDash([3 * m2p, 2.2 * m2p]);
    lc.beginPath(); lc.arc(S / 2, S / 2, 24 * m2p, 0, Math.PI * 2); lc.stroke();
    lc.setLineDash([]);
    for (const zn of ZONES) {
      const [px, py] = toP(zn.x, zn.z);
      lc.fillStyle = 'rgba(217,152,42,0.22)';
      lc.beginPath(); lc.arc(px, py, BAY_R * m2p, 0, Math.PI * 2); lc.fill();
      lc.strokeStyle = PAL.ochre; lc.lineWidth = 0.7 * m2p;
      lc.beginPath(); lc.arc(px, py, BAY_R * m2p, 0, Math.PI * 2); lc.stroke();
      lc.save();
      lc.translate(px, py);
      lc.rotate(Math.PI - zn.a);
      lc.fillStyle = 'rgba(242,234,216,0.9)';
      lc.font = `600 ${2.2 * m2p}px ui-sans-serif, system-ui, sans-serif`;
      lc.textAlign = 'center';
      lc.fillText(zn.en.toUpperCase(), 0, 1 * m2p);
      lc.restore();
    }
    const lotTex = canvasTex(lotC);
    const lotGeo = new THREE.CircleGeometry(LOT_R, 128);
    lotGeo.rotateX(-Math.PI / 2);
    const lot = new THREE.Mesh(lotGeo, new THREE.MeshStandardMaterial({ map: lotTex, roughness: 0.92 }));
    lot.position.y = 0.02;
    lot.receiveShadow = true;
    scene.add(lot);
    const curb = new THREE.Mesh(
      new THREE.RingGeometry(LOT_R, LOT_R + 1.2, 128).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#cfc3ab', roughness: 0.9 })
    );
    curb.position.y = 0.06;
    curb.receiveShadow = true;
    scene.add(curb);

    /* billboards */
    const obstacles = [];
    const boards = [];
    const postMat = new THREE.MeshStandardMaterial({ color: '#3a3632', roughness: 0.7, metalness: 0.4 });
    function drawBoard(c, zn) {
      const g = c.getContext('2d');
      g.fillStyle = PAL.ivory; g.fillRect(0, 0, 1024, 512);
      g.strokeStyle = PAL.ink; g.lineWidth = 22; g.strokeRect(11, 11, 1002, 490);
      g.fillStyle = PAL.red; g.fillRect(34, 34, 956, 10);
      g.textAlign = 'center';
      g.fillStyle = PAL.green;
      g.font = `700 150px ${arabicFamily}, "Geeza Pro", "Noto Kufi Arabic", sans-serif`;
      g.direction = 'rtl';
      g.fillText(zn.ar, 512, 232);
      g.direction = 'ltr';
      g.fillStyle = PAL.ink;
      g.font = '700 96px ui-sans-serif, "Helvetica Neue", Arial, sans-serif';
      g.fillText(zn.en.toUpperCase(), 512, 368);
      g.fillStyle = '#6b5e4c';
      g.font = '500 34px ui-monospace, Menlo, monospace';
      g.fillText('drive into the circle below', 512, 448);
    }
    for (const zn of ZONES) {
      const grp = new THREE.Group();
      const bx = Math.sin(zn.a) * BOARD_D, bz = Math.cos(zn.a) * BOARD_D;
      grp.position.set(bx, 0, bz);
      grp.rotation.y = zn.a + Math.PI;
      const c = document.createElement('canvas');
      c.width = 1024; c.height = 512;
      drawBoard(c, zn);
      const tex = canvasTex(c);
      const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
      const backM = new THREE.MeshStandardMaterial({ color: '#cfc3ab', roughness: 0.9 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(13, 6.5, 0.4), [backM, backM, backM, backM, front, backM]);
      board.position.y = 9.2;
      board.castShadow = true;
      grp.add(board);
      for (const px of [-4.5, 4.5]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9, 10), postMat);
        post.position.set(px, 4.5, -0.3);
        post.castShadow = true;
        grp.add(post);
        // post positions in world for collisions
        const wx = bx + Math.cos(grp.rotation.y) * px, wz = bz - Math.sin(grp.rotation.y) * px;
        obstacles.push({ x: wx, z: wz, r: 0.35 });
      }
      scene.add(grp);
      boards.push({ c, tex, zn });
      // bay marker ring that brightens when the car is inside
      const ringMat = new THREE.MeshBasicMaterial({ color: PAL.ochre, transparent: true, opacity: 0.0 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(BAY_R - 0.8, BAY_R, 64).rotateX(-Math.PI / 2), ringMat);
      ring.position.set(zn.x, 0.05, zn.z);
      scene.add(ring);
      zn.ring = ringMat;
    }
    // redraw boards once the Arabic web font has loaded
    document.fonts?.load(`700 150px ${arabicFamily}`).then(() => {
      boards.forEach((b) => { drawBoard(b.c, b.zn); b.tex.needsUpdate = true; });
    }).catch(() => {});

    /* restaurants beside the lot, between the Experience and Projects billboards */
    const SHOPS_A = Math.PI / 4;
    const shops = makeRestaurantRow({ angle: SHOPS_A, distance: 160 });
    scene.add(shops.group);
    obstacles.push(...shops.obstacles);
    /* LuLu Hypermarket between the Toolkit and Contact billboards */
    const LULU_A = -3 * Math.PI / 4;
    const lulu = makeHypermarket({ angle: LULU_A, distance: 195 });
    scene.add(lulu.group);
    obstacles.push(...lulu.obstacles);
    const pavedAreas = [shops.paved, lulu.paved];

    /* date palms around the lot */
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + rng() * 0.1;
      const angDist = (b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      if (ZONES.some((zn) => angDist(zn.a) < 0.12) || angDist(SHOPS_A) < 0.28 || angDist(LULU_A) < 0.42) continue;
      const d = LOT_R + 8 + rng() * 26;
      const palm = makeDatePalm(rng);
      palm.position.set(Math.sin(a) * d, 0, Math.cos(a) * d);
      palm.rotation.y = rng() * Math.PI * 2;
      scene.add(palm);
      obstacles.push({ x: palm.position.x, z: palm.position.z, r: 0.4 });
    }
    // a few palms framing the shops
    for (const off of [-1, 1]) {
      const a = SHOPS_A + off * 0.25, d = 152;
      const palm = makeDatePalm(rng);
      palm.position.set(Math.sin(a) * d, 0, Math.cos(a) * d);
      scene.add(palm);
      obstacles.push({ x: palm.position.x, z: palm.position.z, r: 0.4 });
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: 0.6, metalness: 0.5 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffd98a', emissiveIntensity: 0.8 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
      const d = LOT_R + 3;
      const g = new THREE.Group();
      g.position.set(Math.sin(a) * d, 0, Math.cos(a) * d);
      g.rotation.y = a + Math.PI;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 10, 8), lampMat);
      pole.position.y = 5;
      pole.castShadow = true;
      const arm = box(0.12, 0.12, 2.2, lampMat, 0, 9.9, 1.0);
      const head = box(0.5, 0.18, 0.9, bulbMat, 0, 9.8, 2.0);
      g.add(pole, arm, head);
      scene.add(g);
      obstacles.push({ x: g.position.x, z: g.position.z, r: 0.25 });
    }

    /* the car */
    const car = makeCar();
    scene.add(car.root);
    let disposed = false;
    loadCarModel(car, () => disposed);
    const st = { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, yaw: 0, roll: 0, pitch: 0, lastVf: 0, prevW: null };

    /* smoke / dust particles */
    const smokeC = document.createElement('canvas');
    smokeC.width = smokeC.height = 64;
    const smc = smokeC.getContext('2d');
    const grd = smc.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    smc.fillStyle = grd; smc.fillRect(0, 0, 64, 64);
    const smokeTex = canvasTex(smokeC);
    const parts = Array.from({ length: 140 }, () => {
      const m = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 });
      const s = new THREE.Sprite(m);
      s.visible = false;
      scene.add(s);
      return { s, m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1 };
    });
    let pIdx = 0;
    function emit(x, z, color, speed) {
      const p = parts[pIdx++ % parts.length];
      p.s.visible = true;
      p.s.position.set(x + (Math.random() - 0.5) * 0.4, 0.4, z + (Math.random() - 0.5) * 0.4);
      p.m.color.set(color);
      p.life = 0; p.max = 1.4 + Math.random() * 0.8;
      p.vx = (Math.random() - 0.5) * 1.2; p.vz = (Math.random() - 0.5) * 1.2; p.vy = 0.8 + Math.random() * 0.8;
      p.grow = 2 + speed * 0.08;
      p.s.scale.setScalar(1.2);
    }

    /* drift scoring */
    const drift = { cur: 0, idle: 0, total: 0, best: Number(localStorage.getItem('driftBest') || 0) };
    const fmt = (n) => Math.round(n).toLocaleString('en-US');
    const setText = (k, v) => { if (hud.current[k]) hud.current[k].textContent = v; };
    setText('best', fmt(drift.best));

    /* input */
    const keyMap = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'hb', shift: 'hb' };
    const onKey = (down) => (e) => {
      const k = keyMap[e.key.toLowerCase()];
      if (!k) return;
      if (pausedRef.current) return;
      e.preventDefault();
      keys.current[k] = down;
    };
    const kd = onKey(true), ku = onKey(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    /* physics step */
    function physics(dt) {
      const k = keys.current;
      const fx = Math.sin(st.h), fz = Math.cos(st.h);       // forward
      const lx = Math.cos(st.h), lz = -Math.sin(st.h);      // lateral
      let vf = st.vx * fx + st.vz * fz;
      let vl = st.vx * lx + st.vz * lz;
      const r = Math.hypot(st.x, st.z);
      const onSand = r > LOT_R && !onPaved(pavedAreas, st.x, st.z);
      const max = onSand ? 26 : 44, eng = onSand ? 11 : 18;

      st.steer += (((k.left ? 1 : 0) - (k.right ? 1 : 0)) - st.steer) * Math.min(1, dt * 7);
      if (k.up) vf += eng * (1 - Math.max(vf, 0) / max) * dt;
      if (k.down) vf = vf > 1 ? vf - 30 * dt : Math.max(vf - 10 * dt, -12);
      vf -= vf * (onSand ? 0.4 : 0.1) * dt;
      if (!k.up && !k.down) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 2.2 * dt);
      if (k.hb) vf -= vf * 0.6 * dt;

      const sliding = Math.abs(vl) > 3;
      const powerOver = k.up && Math.abs(vf) > 18 && Math.abs(st.steer) > 0.6;
      let grip = k.hb ? 0.9 : sliding ? (k.up ? 1.5 : 2.6) : powerOver ? 6 : 14;
      if (onSand) grip *= 0.7;
      vl *= Math.exp(-grip * dt);

      const speedF = Math.min(Math.abs(vf) / 5, 1);
      let yaw = st.steer * 1.9 * speedF * (1 / (1 + Math.abs(vf) / 45)) * Math.sign(vf || 1);
      if (k.hb && Math.abs(vf) > 4) yaw *= 1.7;
      const slipSigned = Math.atan2(vl, Math.abs(vf) + 0.001);
      yaw += slipSigned * (k.up ? 0.8 : 1.3) * Math.min(Math.hypot(vf, vl) / 8, 1);  // tail follows the travel direction
      st.h += yaw * dt;
      st.yaw = yaw;

      st.vx = fx * vf + lx * vl;
      st.vz = fz * vf + lz * vl;
      st.x += st.vx * dt;
      st.z += st.vz * dt;

      // world edge and obstacles
      const rr = Math.hypot(st.x, st.z);
      if (rr > WORLD_R) {
        const nx = st.x / rr, nz = st.z / rr;
        st.x = nx * WORLD_R; st.z = nz * WORLD_R;
        const vn = st.vx * nx + st.vz * nz;
        if (vn > 0) { st.vx -= 1.4 * vn * nx; st.vz -= 1.4 * vn * nz; if (vn > 4) audio?.event('hit', vn); }
      }
      for (const o of obstacles) {
        let nx, nz, pen;
        if (o.box) {
          // oriented box: closest point in the box's frame, then push the car's 1.3 m circle out
          const c = Math.cos(-o.rot), sn = Math.sin(-o.rot);
          const dx = st.x - o.cx, dz = st.z - o.cz;
          const lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
          const qx = clamp(lx, -o.hw, o.hw), qz = clamp(lz, -o.hd, o.hd);
          let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
          if (d >= 1.3) continue;
          if (d < 1e-6) { ex = 0; ez = 1; d = 0; } else { ex /= d; ez /= d; }
          const c2 = Math.cos(o.rot), s2 = Math.sin(o.rot);
          nx = ex * c2 + ez * s2; nz = -ex * s2 + ez * c2; pen = 1.3 - d;
        } else {
          const dx = st.x - o.x, dz = st.z - o.z, d = Math.hypot(dx, dz), min = o.r + 1.3;
          if (d >= min || d === 0) continue;
          nx = dx / d; nz = dz / d; pen = min - d;
        }
        st.x += nx * pen; st.z += nz * pen;
        const vn = st.vx * nx + st.vz * nz;
        if (vn < 0) { st.vx -= 1.4 * vn * nx; st.vz -= 1.4 * vn * nz; st.vx *= 0.7; st.vz *= 0.7; if (vn < -3) audio?.event('hit', -vn); }
      }

      // wheels, body lean
      const accel = (vf - st.lastVf) / dt;
      st.lastVf = vf;
      st.roll += (clamp(yaw * vf * 0.009, -0.11, 0.11) - st.roll) * Math.min(1, dt * 6);
      st.pitch += (clamp(-accel * 0.004, -0.06, 0.06) - st.pitch) * Math.min(1, dt * 5);
      car.wheels.forEach((w) => {
        w.spin.rotation.x += (vf * dt) / WHEEL_R;
        if (w.front) w.pivot.rotation.y = st.steer * 0.5;
      });

      // drift detection and scoring
      const speed = Math.hypot(st.vx, st.vz);
      const slip = Math.abs(slipSigned);
      const drifting = speed > 8 && slip > 0.22 && slip < 1.5;
      const wp = (ox, oz) => [st.x + lx * ox + fx * oz, st.z + lz * ox + fz * oz];
      const rl = wp(WHEEL_X, AXLE_R), rrw = wp(-WHEEL_X, AXLE_R);
      if (drifting) {
        drift.cur += slip * speed * dt * 9;
        drift.idle = 0;
        if (Math.random() < 0.9) { emit(...rl, onSand ? '#d8b27a' : '#ece6dc', speed); emit(...rrw, onSand ? '#d8b27a' : '#ece6dc', speed); }
      } else if (drift.cur > 0) {
        drift.idle += dt;
        if (drift.idle > 0.9) {
          drift.total += drift.cur;
          if (drift.cur > drift.best) { drift.best = drift.cur; localStorage.setItem('driftBest', String(Math.round(drift.best))); }
          const el = hud.current.flash;
          if (el) { el.textContent = `+${fmt(drift.cur)}`; el.style.opacity = '1'; setTimeout(() => { el.style.opacity = '0'; }, 1100); }
          drift.cur = 0;
          audio?.event('bank');
          setText('total', fmt(drift.total));
          setText('best', fmt(drift.best));
        }
      }
      if (onSand && speed > 9 && Math.random() < 0.5) emit(...rl, '#d8b27a', speed);

      // skid marks on the asphalt
      const marking = !onSand && ((drifting && slip > 0.28) || (k.hb && speed > 5));
      if (marking && st.prevW) {
        lc.strokeStyle = `rgba(20,17,14,${clamp(0.12 + slip * 0.25, 0.12, 0.42)})`;
        lc.lineWidth = 0.32 * m2p + 0.6;
        lc.lineCap = 'round';
        for (const [a, b] of [[st.prevW[0], rl], [st.prevW[1], rrw]]) {
          const [x1, y1] = toP(...a), [x2, y2] = toP(...b);
          lc.beginPath(); lc.moveTo(x1, y1); lc.lineTo(x2, y2); lc.stroke();
        }
        st.skidDirty = true;
      }
      st.prevW = [rl, rrw];

      // bays
      let inside = null;
      for (const zn of ZONES) {
        const d = Math.hypot(st.x - zn.x, st.z - zn.z);
        zn.ring.opacity += ((d < BAY_R ? 0.95 : 0) - zn.ring.opacity) * Math.min(1, dt * 8);
        if (d < BAY_R) inside = zn.id;
      }
      if (inside && lastZoneRef.current !== inside) {
        lastZoneRef.current = inside;
        audio?.event('bay');
        st.vx *= 0.15; st.vz *= 0.15;
        for (const key in keys.current) keys.current[key] = false;
        setZone(inside);
      }
      if (!inside) lastZoneRef.current = null;

      st.speed = speed; st.slip = slip; st.onSand = onSand;
      setText('speed', String(Math.round(speed * 3.6)));
      setText('speedC', String(Math.round(speed * 3.6)));
      setText('cur', fmt(drift.cur));
      if (hud.current.curWrap) hud.current.curWrap.style.opacity = drift.cur > 30 ? '1' : '0';
    }

    /* loop */
    let raf = 0, last = performance.now(), frame = 0, idleT = 0;
    const camPos = new THREE.Vector3(0, 6, -14);
    const tmp = new THREE.Vector3(), look = new THREE.Vector3();
    function tick(now) {
      const dt = Math.max(0, Math.min((now - last) / 1000, 1 / 30));   // rAF time can precede `last` on the first frame
      last = now;
      frame++;
      if (!pausedRef.current) {
        const n = 2;
        for (let i = 0; i < n; i++) physics(dt / n);
      } else {
        idleT += dt;
      }

      audio?.update({ speed: st.speed || 0, throttle: keys.current.up, slip: st.slip || 0, onSand: !!st.onSand, paused: pausedRef.current, dt });
      if (audio && frame % 6 === 0) setText('rpm', `D${audio.gear} · ${fmt(Math.round(audio.rpm / 50) * 50)} rpm`);
      car.root.position.set(st.x, 0, st.z);
      car.root.rotation.y = st.h;
      car.body.rotation.z = st.roll;
      car.body.rotation.x = st.pitch;

      for (const p of parts) {
        if (!p.s.visible) continue;
        p.life += dt;
        const t = p.life / p.max;
        if (t >= 1) { p.s.visible = false; continue; }
        p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
        p.s.scale.setScalar(1.2 + t * p.grow * 2);
        p.m.opacity = 0.5 * (1 - t);
      }

      if (st.skidDirty && frame % 3 === 0) { lotTex.needsUpdate = true; st.skidDirty = false; }

      // chase camera that swings toward the travel direction while drifting
      const speed = Math.hypot(st.vx, st.vz);
      const fx = Math.sin(st.h), fz = Math.cos(st.h);
      let dx = fx, dz = fz;
      if (speed > 3) {
        const vx = st.vx / speed, vz = st.vz / speed;
        const sgn = st.vx * fx + st.vz * fz >= 0 ? 1 : -1;
        dx = fx * 0.55 + vx * sgn * 0.45; dz = fz * 0.55 + vz * sgn * 0.45;
        const m = Math.hypot(dx, dz); dx /= m; dz /= m;
      }
      if (!startedRef.current) {
        // slow orbit on the title screen
        const a = idleT * 0.12;
        tmp.set(Math.sin(a) * 14, 4.2, Math.cos(a) * 14);
        camPos.lerp(tmp, 0.05);
        look.set(0, 1.2, 0);
      } else {
        const tall = clamp((1 - camera.aspect) / 0.55, 0, 1);   // portrait phones: pull back so you can see ahead
        tmp.set(st.x - dx * (CAM.dist + 3.2 * tall), CAM.height + 1.3 * tall, st.z - dz * (CAM.dist + 3.2 * tall));
        camPos.lerp(tmp, 1 - Math.exp(-4.5 * dt));
        look.set(st.x + fx * CAM.ahead, CAM.lookY, st.z + fz * CAM.ahead);
      }
      const ov = window.__drift?.cam;   // dev-only camera override for screenshots
      if (ov) { camPos.set(...ov.pos); look.set(...ov.look); }
      camera.position.copy(camPos);
      camera.lookAt(look);
      const tallF = clamp((1 - camera.aspect) / 0.55, 0, 1);
      camera.fov += (CAM.fov + 18 * tallF + Math.min(speed, 45) * CAM.fovKick - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();

      sky.position.copy(camera.position);
      sunDisc.position.copy(camera.position).addScaledVector(sunDir, 1300);
      sunDisc.lookAt(camera.position);
      sun.position.set(st.x + sunDir.x * 120, sunDir.y * 120, st.z + sunDir.z * 120);
      sun.target.position.set(st.x, 0, st.z);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(mount);

    if (process.env.NODE_ENV !== 'production') window.__drift = { st, drift, keys: keys.current, cam: null, sun, renderer, scene, audio };

    return () => {
      disposed = true;
      audio?.dispose();
      audioRef.current = null;
      envRT.dispose();
      pmrem.dispose();
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [arabicFamily]);

  // Esc closes panels; any key starts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { setZone(null); setReader(false); }
      else if (e.key.toLowerCase() === 'm' && started) { const m = !audioRef.current?.muted; audioRef.current?.setMuted(m); setMuted(m); }
      else if (!started && !reader) begin();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, reader]);

  const press = (k, v) => (e) => { e.preventDefault(); keys.current[k] = v; };
  const current = ZONES.find((z) => z.id === zone);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#efc999] text-[#1c1510] select-none">
      <div ref={mountRef} className="absolute inset-0" />

      {/* name card, radio, score */}
      <div className={`absolute ${compact ? 'top-2 left-2 right-2 gap-2' : 'top-4 left-4 right-4 gap-4'} flex items-start justify-between pointer-events-none`}>
        <div className={`flex flex-col items-start ${compact ? 'gap-2' : 'gap-4'}`}>
          {compact ? (
            <div className="pointer-events-auto bg-[#f2e6cc] border-2 border-[#1c1510] px-3 py-1.5 shadow-[3px_3px_0_#1c1510]">
              <div className="flex items-center gap-3">
                <span className="font-display text-base leading-tight">Farhan Khan</span>
                <button onClick={() => setInfoOpen(!infoOpen)} className="font-mono text-[11px] underline underline-offset-4">{infoOpen ? 'Close' : 'Info'}</button>
              </div>
              {infoOpen && (
                <div className="mt-1.5 pb-0.5 flex flex-col gap-1 text-[13px]">
                  <span className="text-[12px] text-[#4a3f33]">AI Engineer Intern at QuadReal</span>
                  <a href="/" className="underline underline-offset-4">Home page</a>
                  <a href="/Farhan_Khan_Resume.pdf" download className="underline underline-offset-4">Résumé</a>
                  <button onClick={() => { setReader(true); setInfoOpen(false); }} className="text-left underline underline-offset-4">Read it without driving</button>
                </div>
              )}
            </div>
          ) : (
            <div className="pointer-events-auto bg-[#f2e6cc] border-2 border-[#1c1510] px-4 py-3 shadow-[4px_4px_0_#1c1510] max-w-[19rem]">
              <div className="font-display text-xl leading-tight">Farhan Khan</div>
              <div className="text-[13px] text-[#4a3f33] leading-snug mt-0.5">AI Engineer Intern at QuadReal. Grew up in Saudi Arabia.</div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                <a href="/" className="underline underline-offset-4">Home</a>
                <a href="/Farhan_Khan_Resume.pdf" download className="underline underline-offset-4">Résumé</a>
                <button onClick={() => setReader(true)} className="underline underline-offset-4">Read it without driving</button>
              </div>
            </div>
          )}
          {started && <Radio on={radioOn} setOn={setRadioOn} muted={muted} audioRef={audioRef} compact={compact} />}
        </div>
        <div className={`bg-[#1c1510] text-[#f2e6cc] font-mono text-right shadow-[4px_4px_0_#a3301c] ${compact ? 'px-2.5 py-1.5 text-[11px] leading-snug' : 'px-4 py-3 text-xs leading-relaxed'}`}>
          <div className="whitespace-nowrap">SCORE <span ref={(el) => (hud.current.total = el)} className={compact ? 'text-sm' : 'text-base'}>0</span></div>
          <div className="opacity-70 whitespace-nowrap">BEST <span ref={(el) => (hud.current.best = el)}>0</span></div>
          {started && (
            <button onClick={() => { const m = !muted; audioRef.current?.setMuted(m); setMuted(m); }}
              className="pointer-events-auto mt-1 underline underline-offset-4 opacity-90 hover:opacity-100 whitespace-nowrap">
              {muted ? 'Sound off' : 'Sound on'}{!compact && <span className="opacity-60"> (M)</span>}
            </button>
          )}
          {compact && (
            <div className="mt-1 pt-1 border-t border-[#f2e6cc]/25 text-[#f2e6cc] whitespace-nowrap">
              <span ref={(el) => (hud.current.speedC = el)} className="text-sm font-semibold tabular-nums">0</span> km/h
            </div>
          )}
        </div>
      </div>

      {/* drift combo */}
      <div ref={(el) => (hud.current.curWrap = el)} className="absolute top-[22%] left-1/2 -translate-x-1/2 text-center transition-opacity duration-200 pointer-events-none" style={{ opacity: 0 }}>
        <div className={`${arabicClass} text-3xl text-[#a3301c]`} style={{ textShadow: '2px 2px 0 #f2e6cc' }}>تفحيط</div>
        <div ref={(el) => (hud.current.cur = el)} className="font-mono text-5xl font-semibold text-[#1c1510]" style={{ textShadow: '3px 3px 0 #f2e6cc' }}>0</div>
      </div>
      <div ref={(el) => (hud.current.flash = el)} className="absolute top-[34%] left-1/2 -translate-x-1/2 font-mono text-2xl font-semibold text-[#0f6b3f] transition-opacity duration-500 pointer-events-none" style={{ opacity: 0, textShadow: '2px 2px 0 #f2e6cc' }} />

      {/* speedo */}
      <div className={`${compact ? 'hidden' : ''} absolute bottom-4 right-4 bg-[#f2e6cc] border-2 border-[#1c1510] px-4 py-2 shadow-[4px_4px_0_#1c1510] pointer-events-none`}>
        <span ref={(el) => (hud.current.speed = el)} className="font-mono text-3xl font-semibold tabular-nums">0</span>
        <span className="font-mono text-xs ml-1">km/h</span>
        <div ref={(el) => (hud.current.rpm = el)} className="font-mono text-[11px] text-[#4a3f33] tabular-nums">D1 · 600 rpm</div>
      </div>
      {!touch && started && (
        <div className="absolute bottom-4 left-4 font-mono text-[11px] text-[#1c1510]/80 bg-[#f2e6cc]/80 px-3 py-2 border border-[#1c1510]/30 pointer-events-none">
          W/↑ gas · S/↓ brake · A D/← → steer · Space handbrake · M mute · Esc close
        </div>
      )}

      {/* touch controls */}
      {touch && started && !zone && !reader && (
        <>
          <div className="absolute bottom-5 left-3 flex gap-2">
            {[['left', '◀'], ['right', '▶']].map(([k, l]) => (
              <button key={k} onPointerDown={press(k, true)} onPointerUp={press(k, false)} onPointerLeave={press(k, false)} onPointerCancel={press(k, false)}
                className="w-[4.25rem] h-[4.25rem] bg-[#f2e6cc]/90 border-2 border-[#1c1510] text-2xl active:bg-[#d9982a] touch-none">{l}</button>
            ))}
          </div>
          <div className="absolute bottom-5 right-3 flex flex-col items-end gap-2">
            <button onPointerDown={press('hb', true)} onPointerUp={press('hb', false)} onPointerLeave={press('hb', false)} onPointerCancel={press('hb', false)}
              className="w-[9.5rem] h-12 bg-[#a3301c] text-[#f2e6cc] border-2 border-[#1c1510] font-mono text-[12px] font-semibold active:bg-[#d9982a] touch-none">DRIFT</button>
            <div className="flex items-end gap-2">
              <button onPointerDown={press('down', true)} onPointerUp={press('down', false)} onPointerLeave={press('down', false)} onPointerCancel={press('down', false)}
                className="w-16 h-16 bg-[#f2e6cc]/90 border-2 border-[#1c1510] font-mono text-[11px] font-semibold active:bg-[#d9982a] touch-none">BRAKE</button>
              <button onPointerDown={press('up', true)} onPointerUp={press('up', false)} onPointerLeave={press('up', false)} onPointerCancel={press('up', false)}
                className="w-[4.5rem] h-24 bg-[#f2e6cc]/90 border-2 border-[#1c1510] font-mono text-[12px] font-semibold active:bg-[#d9982a] touch-none">GAS</button>
            </div>
          </div>
        </>
      )}

      {/* engine sound test: /drift?enginetest */}
      {engineTest && started && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-[#f2e6cc] border-2 border-[#1c1510] shadow-[4px_4px_0_#1c1510] px-4 py-3 w-[22rem] font-mono text-xs">
          <div className="flex justify-between"><span>ENGINE TEST</span><span className="tabular-nums">{engineTest.rpm} rpm</span></div>
          <input type="range" min="600" max="5600" step="50" value={engineTest.rpm} className="w-full mt-2"
            onChange={(e) => setEngineTest({ ...engineTest, rpm: Number(e.target.value) })} />
          <div className="mt-2 flex items-center justify-between">
            <label className="flex items-center gap-2"><input type="checkbox" checked={engineTest.throttle}
              onChange={(e) => setEngineTest({ ...engineTest, throttle: e.target.checked })} /> on throttle</label>
            <span className="opacity-70">idle 590 · mid 1,810 · high 3,570</span>
          </div>
        </div>
      )}

      {/* title screen */}
      {!started && !reader && (
        <div className="absolute inset-0 flex items-center justify-center p-6" onPointerDown={begin}>
          <div className="bg-[#f2e6cc] border-2 border-[#1c1510] shadow-[8px_8px_0_#1c1510] max-w-lg w-full p-8">
            <div className={`${arabicClass} text-[#0f6b3f] text-2xl`}>هجولة</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] mt-1">Take the Prado out for a drift.</h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4a3f33]">
              I grew up in Saudi Arabia, where drift videos were the norm, and this was my car: a 2015 Land Cruiser Prado TX-L. My portfolio is on the billboards around the lot.
              Drive into the circle under one to open it.
            </p>
            <div className="mt-5 font-mono text-xs leading-relaxed text-[#4a3f33]">
              {touch ? 'Use the on-screen pedals and DRIFT for the handbrake.' : 'W/↑ gas · A/D steer · Space handbrake. Countersteer to hold the slide.'}
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button className="bg-[#1c1510] text-[#f2e6cc] px-6 py-3 text-sm font-medium hover:bg-[#a3301c] transition-colors">
                {touch ? 'Tap to start' : 'Press any key to start'}
              </button>
              <button onPointerDown={(e) => { e.stopPropagation(); setReader(true); }} className="text-sm underline underline-offset-4">
                Read it without driving
              </button>
            </div>
            <div onPointerDown={(e) => e.stopPropagation()}>
              <ModelCredit className="mt-6 text-[11px] leading-snug text-[#86765f]" />
            </div>
          </div>
        </div>
      )}

      {/* section panel */}
      {current && (
        <aside className="absolute top-0 right-0 h-full w-full sm:w-[34rem] bg-[#f2e6cc] border-l-2 border-[#1c1510] overflow-y-auto">
          <div className="sticky top-0 bg-[#f2e6cc] border-b-2 border-[#1c1510] px-6 py-4 flex items-center justify-between">
            <div>
              <div className={`${arabicClass} text-[#0f6b3f] text-lg leading-none`}>{current.ar}</div>
              <h2 className="font-display text-3xl leading-tight">{current.en}</h2>
            </div>
            <button onClick={() => setZone(null)} className="bg-[#1c1510] text-[#f2e6cc] px-4 py-2 text-sm hover:bg-[#a3301c] transition-colors">
              Back to driving <span className="font-mono text-xs opacity-70">Esc</span>
            </button>
          </div>
          <div className="px-6 py-6"><Section id={current.id} /></div>
        </aside>
      )}

      {/* reader mode */}
      {reader && (
        <div className="absolute inset-0 bg-[#f2e6cc] overflow-y-auto">
          <div className="max-w-3xl mx-auto px-6 py-10">
            <div className="flex items-center justify-between gap-4">
              <div className="font-display text-2xl">Farhan Khan</div>
              <button onClick={() => setReader(false)} className="bg-[#1c1510] text-[#f2e6cc] px-4 py-2 text-sm hover:bg-[#a3301c] transition-colors">Back to the lot</button>
            </div>
            <p className="mt-6 text-lg leading-relaxed text-[#4a3f33]">
              Computer Science & AI student at the University of Alberta, AI Engineer Intern at QuadReal.
              I build RAG applications, agents, and the tools that get them into people's hands.
            </p>
            {ZONES.map((zn) => (
              <section key={zn.id} className="mt-14">
                <div className="border-b-2 border-[#1c1510] pb-2 mb-6 flex items-baseline justify-between">
                  <h2 className="font-display text-3xl">{zn.en}</h2>
                  <span className={`${arabicClass} text-[#0f6b3f] text-lg`}>{zn.ar}</span>
                </div>
                <Section id={zn.id} />
              </section>
            ))}
            <ModelCredit className="mt-16 pt-6 border-t border-[#1c1510]/20 text-xs leading-relaxed text-[#86765f]" />
          </div>
        </div>
      )}
    </div>
  );
}

/* In-car radio: plays the playlist through YouTube's embedded player with our own controls.
   YouTube's terms require the player itself to stay visible (at least 200x200), so it is shown,
   with YouTube's own controls hidden. It is the only music in the game. */
const RADIO = [
  { videoId: 'v5F4q6t_hPA', title: 'Hajwala Drift Music (Run Fa cover by Ice MC)', channel: 'HAJWALA - FM' },
  { videoId: 'b5e1ZBFVKek', title: 'Corona - The Rhythm Of The Night', channel: 'Happy Charlie' },
  { videoId: 'P3MtiifXp9k', title: 'La Bouche - Be My Lover', channel: 'La Bouche' },
];

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    if (!document.getElementById('yt-iframe-api')) {
      const s = document.createElement('script');
      s.id = 'yt-iframe-api';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    }
  });
}

function Radio({ on, setOn, muted, audioRef, compact = false }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const trackRef = useRef(0);
  const failsRef = useRef(0);
  const [status, setStatus] = useState('off');
  const [track, setTrack] = useState(0);
  const onRef = useRef(on);   // read inside YouTube callbacks, which outlive renders
  onRef.current = on;

  // We run the playlist ourselves (one video loaded at a time) so tracks only change when a song
  // ends or a button is pressed. YouTube's own playlist/loop mode could jump between tracks.
  const play = (i) => {
    const n = (i + RADIO.length) % RADIO.length;
    trackRef.current = n;
    setTrack(n);
    playerRef.current?.loadVideoById?.(RADIO[n].videoId);
  };

  useEffect(() => {
    if (!on) { playerRef.current?.pauseVideo?.(); setStatus('off'); return; }
    let cancelled = false;
    setStatus('tuning');
    if (playerRef.current) { playerRef.current.playVideo(); return; }
    loadYouTubeApi().then((YT) => {
      if (cancelled || playerRef.current) return;
      window.__driftRadio?.destroy?.();          // never leave a second player running (e.g. after a hot reload)
      playerRef.current = new YT.Player(hostRef.current, {
        videoId: RADIO[trackRef.current].videoId,
        width: 200, height: 200,
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, fs: 0 },
        events: {
          onReady: (e) => { if (muted) e.target.mute(); e.target.setVolume(70); if (onRef.current) e.target.playVideo(); else e.target.pauseVideo(); },
          onStateChange: (e) => {
            // never play while the radio is off: a late load or a play the phone queued earlier
            // must not start music on its own
            if ((e.data === 1 || e.data === 3) && !onRef.current) { e.target.pauseVideo(); return; }
            if (e.data === 1) failsRef.current = 0;                   // playing fine again
            if (e.data === 0) { if (onRef.current) play(trackRef.current + 1); return; } // song finished: next, wrapping round
            setStatus(e.data === 1 ? 'playing' : e.data === 2 ? 'paused' : e.data === 3 ? 'tuning' : 'ready');
          },
          onError: (e) => {
            // 100/101/150: this video can't be played here -> try the next one, once per track
            if (!onRef.current) return;
            if ([100, 101, 150].includes(e.data) && failsRef.current < RADIO.length - 1) { failsRef.current++; play(trackRef.current + 1); }
            else if ([100, 101, 150].includes(e.data)) setStatus('unavailable');
          },
        },
      });
      window.__driftRadio = playerRef.current;
    });
    return () => { cancelled = true; };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const p = playerRef.current;
    if (!p?.mute) return;
    if (muted) p.mute(); else p.unMute();
  }, [muted]);

  useEffect(() => () => {
    playerRef.current?.destroy?.();
    if (window.__driftRadio === playerRef.current) window.__driftRadio = null;
    playerRef.current = null;
  }, []);

  const p = playerRef.current;
  const playing = status === 'playing';
  const btn = 'w-9 h-9 flex items-center justify-center border border-[#f2e6cc]/40 hover:bg-[#f2e6cc] hover:text-[#1c1510] transition-colors disabled:opacity-40';
  const now = RADIO[track] || RADIO[0];

  // Phones: closed = a small RADIO button; open = just the player at YouTube's minimum size (200x200)
  // with a thin column of buttons beside it. YouTube needs the player visible while it plays, so
  // "stop" is the only way to put it away. The panel stays mounted (hidden) so the player survives.
  const closedOnPhone = compact && !on;
  const controls = [
    <button key="prev" aria-label="Previous song" className={btn} disabled={!p} onClick={() => play(trackRef.current - 1)}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="1" y="2" width="2" height="10" /><path d="M13 2v10L4 7z" /></svg>
    </button>,
    <button key="play" aria-label={playing ? 'Pause' : 'Play'} className={btn} disabled={!p} onClick={() => (playing ? p?.pauseVideo() : p?.playVideo())}>
      {playing
        ? <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="2" width="3.5" height="10" /><rect x="8.5" y="2" width="3.5" height="10" /></svg>
        : <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M3 2v10l9-5z" /></svg>}
    </button>,
    <button key="next" aria-label="Next song" className={btn} disabled={!p} onClick={() => play(trackRef.current + 1)}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M1 2v10l9-5z" /><rect x="11" y="2" width="2" height="10" /></svg>
    </button>,
  ];
  return (
    <>
    {closedOnPhone && (
      <button onClick={() => setOn(true)}
        className="pointer-events-auto bg-[#1c1510] text-[#f2e6cc] border-2 border-[#1c1510] shadow-[3px_3px_0_#a3301c] px-3 py-1.5 font-mono text-[11px] flex items-center gap-2">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><path d="M4 1.5 11 0v8.2a2 2 0 1 1-1.2-1.8V2.6L5.2 3.5v5.7A2 2 0 1 1 4 7.4z" /></svg>
        RADIO
      </button>
    )}
    <div className={`${closedOnPhone ? 'hidden' : ''} pointer-events-auto bg-[#1c1510] text-[#f2e6cc] border-2 border-[#1c1510] ${compact ? 'flex shadow-[3px_3px_0_#a3301c]' : 'shadow-[4px_4px_0_#a3301c] w-[13.25rem]'}`}>
      {!compact && (
        <div className="px-3 py-2 flex items-center justify-between gap-2 font-mono text-[11px]">
          <span className="tracking-widest">RADIO</span>
          <button onClick={() => setOn(!on)} className="underline underline-offset-4 opacity-90 hover:opacity-100">{on ? 'Turn off' : 'Turn on'}</button>
        </div>
      )}
      <div className={on ? (compact ? 'w-[200px] h-[200px]' : 'px-1.5') : 'hidden'}>
        <div ref={hostRef} />
      </div>
      {on && (compact ? (
        <div className="flex flex-col gap-1 p-1 justify-between" title={`${now.title} · ${now.channel}`}>
          <div className="flex flex-col gap-1">{controls}</div>
          <button aria-label="Stop the radio" className={btn} onClick={() => setOn(false)}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><rect x="1" y="1" width="10" height="10" /></svg>
          </button>
        </div>
      ) : (
        <div className="px-3 pt-2 flex items-center justify-center gap-2">{controls}</div>
      ))}
      {!compact && (
        <div className="px-3 py-2 font-mono text-[10px] leading-snug opacity-75">
          {!on ? 'Radio off'
            : status === 'unavailable' ? 'Songs unavailable right now.'
            : <>{now.title} · {now.channel}</>}
        </div>
      )}
    </div>
    </>
  );
}

function ModelCredit({ className = '' }) {
  return (
    <p className={className}>
      Car model: <a className="underline underline-offset-2" href="https://sketchfab.com/3d-models/toyota-land-cruiser-prado-5-door-j150-2009-23c070067bbf4cfc86ec6857edb3f93d" target="_blank" rel="noopener noreferrer">“Toyota Land Cruiser Prado 5-Door J150 2009”</a> by szymonpasterczyk,
      licensed <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.
      Modified: badges removed, materials replaced, geometry simplified.
      Engine sound from SHIFTCAR’s <a className="underline underline-offset-2" href="https://www.youtube.com/watch?v=aDCIMA7RLQE" target="_blank" rel="noopener noreferrer">Prado J150 engine and exhaust note</a>, used with permission.
    </p>
  );
}

function Section({ id }) {
  const soft = 'text-[#4a3f33]';
  if (id === 'experience') return (
    <div className="space-y-10">
      {experiences.map((e) => (
        <article key={e.company}>
          <div className="flex items-center gap-3">
            <img src={e.logo} alt="" className="w-9 h-9 object-contain" />
            <div>
              <h3 className="font-display text-xl leading-tight">{e.company}</h3>
              <div className="text-sm text-[#a3301c]">{e.title}</div>
            </div>
          </div>
          <div className="font-mono text-xs text-[#86765f] mt-2">{e.period} · {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{e.location}</a> : e.location}</div>
          <ul className={`mt-3 space-y-2 text-[15px] leading-relaxed ${soft}`}>
            {e.highlights.map((h) => <li key={h} className="pl-4 relative"><span className="absolute left-0">–</span>{h}</li>)}
          </ul>
        </article>
      ))}
    </div>
  );
  if (id === 'projects') return (
    <div className="space-y-10">
      {projects.map((p) => (
        <article key={p.title}>
          <div className="font-mono text-xs text-[#86765f]">{p.year} · {p.context}</div>
          <h3 className="font-display text-2xl leading-tight mt-1">{p.title}</h3>
          <div className="text-[#a3301c] text-sm">{p.subtitle}</div>
          <p className={`mt-3 text-[15px] leading-relaxed ${soft}`}>{p.description}</p>
          <div className="mt-3 font-mono text-xs text-[#86765f]">{p.tech.join(' · ')}</div>
          <div className="mt-3 flex flex-wrap gap-x-5 text-sm">
            {p.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{l.label} ↗</a>)}
          </div>
        </article>
      ))}
    </div>
  );
  if (id === 'toolkit') return (
    <dl className="divide-y divide-[#1c1510]/20">
      {skills.map(([k, v]) => (
        <div key={k} className="py-3">
          <dt className="font-mono text-xs text-[#86765f]">{k}</dt>
          <dd className="text-[15px] leading-relaxed mt-1">{v}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div>
      <p className="font-display text-3xl leading-tight">Have a role, a project, or a question? I'd like to hear about it.</p>
      <div className="mt-6 flex flex-col gap-3 text-lg">
        <a href="mailto:fkhan3@ualberta.ca" className="underline underline-offset-4 text-[#a3301c]">fkhan3@ualberta.ca ↗</a>
        <a href="https://linkedin.com/in/farhankhan-ai" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">LinkedIn ↗</a>
        <a href="https://github.com/khanfsk" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">GitHub ↗</a>
        <a href="/Farhan_Khan_Resume.pdf" download className="underline underline-offset-4">Résumé (PDF) ↓</a>
      </div>
    </div>
  );
}
