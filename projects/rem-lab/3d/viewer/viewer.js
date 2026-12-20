import * as THREE from 'three';
import { DRACOLoader } from './lib/loaders/DRACOLoader.js';
import { OrbitControls } from './lib/controls/OrbitControls.js';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');
const status = document.querySelector('#gesture');
const poster = document.querySelector('#poster');
const touch = matchMedia('(pointer: coarse)').matches;
const hint = touch ? '单指旋转 · 双指捏合缩放' : '拖动旋转 · 滚轮缩放';

function makePlinth() {
  const plinth = new THREE.Group();
  const profile = [[0, -.052], [.288, -.052], [.304, -.048], [.310, -.042],
    [.310, -.012], [.307, -.005], [.300, -.001], [0, -.001]];
  const porcelain = new THREE.MeshStandardMaterial({color: 0xe3dfec, roughness: .83});
  const base = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 112), porcelain);
  plinth.add(base);
  // Fixed ten-degree divisions keep the front of the turntable identifiable as it rotates.
  const marks = [];
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    const inner = i % 9 === 0 ? .277 : .289;
    for (const r of [inner, .298]) marks.push(r * Math.sin(a), -.0006, r * Math.cos(a));
  }
  const ticks = new THREE.BufferGeometry();
  ticks.setAttribute('position', new THREE.Float32BufferAttribute(marks, 3));
  plinth.add(new THREE.LineSegments(ticks, new THREE.LineBasicMaterial({color: 0x8d86a1, transparent: true, opacity: .55})));

  const brush = document.createElement('canvas');
  brush.width = brush.height = 128;
  const ctx = brush.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(44,37,63,.58)');
  gradient.addColorStop(.36, 'rgba(62,54,86,.36)');
  gradient.addColorStop(1, 'rgba(70,60,94,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(brush);
  map.colorSpace = THREE.SRGBColorSpace;
  function shadow(w, d, y, opacity) {
    const mat = new THREE.MeshBasicMaterial({map, transparent: true, opacity, depthWrite: false});
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, y, 0);
    plinth.add(plane);
  }
  shadow(.29, .25, -.0004, .8);
  shadow(.91, .79, -.054, .72);
  return plinth;
}

// The embedded viewport can be hidden by the gallery or scrolled off screen.
function observeViewport() {
  let intersects = false;
  let visibleAgain, resume;
  function update() {
    if (intersects && !document.hidden) {
      resume?.();
      visibleAgain = resume = null;
    } else {
      visibleAgain ??= new Promise(resolve => { resume = resolve; });
    }
  }
  update();
  new IntersectionObserver(([entry]) => {
    intersects = entry.isIntersecting;
    update();
  }).observe(viewport);
  document.addEventListener('visibilitychange', update);
  return () => visibleAgain;
}

async function refineMaterials(model, manifestURL, draw, waitForView) {
  await waitForView();
  const response = await fetch(manifestURL);
  if (!response.ok) throw new Error('材质清单加载失败');
  const {assets} = await response.json();
  const surfaces = new Map();
  model.traverse(object => {
    const material = object.material;
    if (!material?.map) return;
    const name = material.map.name;
    if (!surfaces.has(name)) surfaces.set(name, new Set());
    surfaces.get(name).add(material);
  });

  // Limit concurrent decodes so the model remains interactive during refinement.
  const pending = assets.values();
  async function loadSurfaces() {
    for (const name of pending) {
      const materials = surfaces.get(name);
      if (!materials?.size) continue;
      try {
        await waitForView();
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.decoding = 'async';
        image.src = new URL(name, response.url).href;
        await image.decode();
        await new Promise(requestAnimationFrame);
        await waitForView();
        const previews = new Set([...materials].map(material => material.map));
        const detail = previews.values().next().value.clone();
        detail.source = new THREE.Source(image);
        detail.needsUpdate = true;
        for (const material of materials) material.map = detail;
        draw();
        for (const preview of previews) {
          preview.dispose();
          preview.image.close?.();
        }
      } catch (error) {
        console.warn('高清材质加载失败', name, error);
      }
    }
  }
  await Promise.all([loadSurfaces(), loadSurfaces()]);
}

export async function start() {
  const waitForView = observeViewport();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const draco = new DRACOLoader().setDecoderPath(new URL('./lib/draco/', import.meta.url).href);
  draco.preload();
  const modelURL = document.querySelector('#model-file').href;
  const model = new GLTFLoader().setDRACOLoader(draco).loadAsync(modelURL)
    .finally(() => draco.dispose());
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '实时渲染的蕾姆正姿模型');
  viewport.prepend(canvas);

  const scene = new THREE.Scene();
  const gltf = await model;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  gltf.scene.traverse(({material}) => {
    if (material?.map) material.map.anisotropy = anisotropy;
  });
  const plinth = makePlinth();
  scene.add(gltf.scene, plinth);
  scene.add(new THREE.HemisphereLight(0xfffcff, 0xa298b8, 1.65));
  const light = new THREE.DirectionalLight(0xfff6ed, 1.7);
  light.position.set(-3, 6, 4);
  scene.add(light);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 6);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  controls.minZoom = .12;
  controls.maxZoom = 20;
  const views = {
    full: { point: new THREE.Vector3(0, .47, .012), angle: [0, .12, 1], zoom: 1, title: 'Rem', name: '蕾姆', note: '全身比例与服装轮廓' },
    face: { point: new THREE.Vector3(.00005, .87378, .03669), angle: [.08, .035, 1], zoom: 3.5, title: 'Face', name: '面部', note: '刘海、瞳色与发饰' },
    upper: { point: new THREE.Vector3(.00017, .58, .08106), angle: [-.14, .04, 1], zoom: 2.1, title: 'Dress', name: '服装', note: '衣领、腰饰与裙褶' }
  };
  const smaller = document.querySelector('#smaller');
  const larger = document.querySelector('#larger');
  const magnification = document.querySelector('#magnification');
  const azimuth = document.querySelector('#azimuth');

  let width = 0, height = 0;
  function draw() {
    if (!width || !height) return;
    plinth.visible = camera.position.y - controls.target.y > -.09;
    renderer.render(scene, camera);
    azimuth.value = (Math.round(THREE.MathUtils.radToDeg(controls.getAzimuthalAngle())) + 360) % 360 + '°';
    magnification.value = Math.round(camera.zoom * 100) + '%';
    smaller.disabled = camera.zoom <= controls.minZoom;
    larger.disabled = camera.zoom >= controls.maxZoom;
  }
  function resize() {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h || (width === w && height === h)) return;
    width = w;
    height = h;
    const aspect = w / h;
    const layout = getComputedStyle(document.documentElement);
    const subjectX = parseFloat(layout.getPropertyValue('--subject')) / 100;
    const top = parseFloat(layout.getPropertyValue('--frame-top'));
    const bottom = parseFloat(layout.getPropertyValue('--frame-bottom'));
    const frameHeight = Math.max(1, h - top - bottom);
    const halfHeight = Math.max(1.2 * h / frameHeight, .75 / aspect) / 2;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.setViewOffset(w, h, (.5 - subjectX) * w, (bottom - top) / 2, w, h);
    // Supersample fine ink at standard density while bounding the framebuffer cost on large displays.
    const ratio = Math.min(Math.max(1.5, devicePixelRatio), 2, Math.max(1, Math.sqrt(3200000 / (w * h))));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    draw();
  }
  let flight = 0;
  const lenses = document.querySelectorAll('[data-focus]');
  function selectLens(name) {
    for (const button of lenses) button.setAttribute('aria-pressed', String(button.dataset.focus === name));
  }
  function manual() {
    cancelAnimationFrame(flight);
    selectLens(null);
  }
  function zoom(factor) {
    manual();
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    if (!controls.update()) draw();
  }
  function focus(name, animate = true) {
    cancelAnimationFrame(flight);
    const preset = views[name];
    const from = controls.target.clone();
    const dir = camera.position.clone().sub(controls.target).normalize();
    const startAngle = new THREE.Spherical().setFromVector3(dir);
    const endAngle = new THREE.Spherical().setFromVector3(new THREE.Vector3(...preset.angle));
    const turn = THREE.MathUtils.euclideanModulo(endAngle.theta - startAngle.theta + Math.PI, 2 * Math.PI) - Math.PI;
    document.querySelector('#shot-title').textContent = preset.title;
    document.querySelector('#shot-name').textContent = preset.name;
    document.querySelector('#shot-note').textContent = preset.note;
    const startZoom = camera.zoom;
    const startTime = performance.now();
    const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 480 : 0;
    selectLens(name);
    function frame(now) {
      const t = duration ? Math.min(1, (now - startTime) / duration) : 1;
      const k = t * t * (3 - 2 * t);
      controls.target.lerpVectors(from, preset.point, k);
      const phi = THREE.MathUtils.lerp(startAngle.phi, endAngle.phi, k);
      camera.position.setFromSphericalCoords(2, phi, startAngle.theta + turn * k).add(controls.target);
      camera.zoom = startZoom * Math.pow(preset.zoom / startZoom, k);
      camera.updateProjectionMatrix();
      if (!controls.update()) draw();
      if (t < 1) flight = requestAnimationFrame(frame);
    }
    frame(startTime);
  }

  controls.addEventListener('start', manual);
  controls.addEventListener('change', draw);
  document.querySelectorAll('button[data-focus]').forEach(b => b.onclick = () => focus(b.dataset.focus));
  larger.onclick = () => zoom(1.25);
  smaller.onclick = () => zoom(1 / 1.25);
  document.querySelector('#reset').onclick = () => focus('full');
  viewport.addEventListener('pointerdown', () => viewport.focus({preventScroll: true}));
  viewport.addEventListener('keydown', event => {
    const step = Math.PI / 18;
    const turns = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (Object.hasOwn(turns, event.key)) {
      event.preventDefault();
      manual();
      const [yaw, pitch] = turns[event.key];
      const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      orbit.theta += yaw;
      orbit.phi += pitch;
      orbit.makeSafe();
      camera.position.setFromSpherical(orbit).add(controls.target);
      controls.update();
    } else if (['+', '=', '-', 'Home'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Home') focus('full');
      else zoom(event.key === '-' ? .8 : 1.25);
    }
  });
  canvas.addEventListener('webglcontextlost', () => {
    poster.hidden = false;
    status.textContent = '三维画面暂时中断，正在恢复。';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw();
    poster.hidden = true;
    status.textContent = hint;
  });

  document.querySelector('#toolbar').hidden = false;
  document.querySelector('#lenses').hidden = false;
  document.querySelector('.bearing').hidden = false;
  status.textContent = hint;
  focus('full', false);
  const initial = new URLSearchParams(location.search).get('view');
  if (Object.hasOwn(views, initial)) focus(initial, false);
  resize();
  poster.hidden = true;
  new ResizeObserver(resize).observe(viewport);

  // Display the same material layers at preview resolution before loading the full atlases.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    refineMaterials(gltf.scene, document.querySelector('main').dataset.detail, draw, waitForView)
      .catch(error => console.warn('高清材质未能加载', error));
  }));
}
