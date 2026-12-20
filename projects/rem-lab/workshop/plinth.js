import * as THREE from 'three';
import { GLTFLoader } from '../3d/viewer/lib/loaders/GLTFLoader.js';

export function createPlinth(plinthStage) {
  // Setup crisp Retina Three.js studio stage
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  plinthStage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 4 / 3.5, 0.1, 40);
  camera.position.set(0, 0.55, 3.35);
  camera.lookAt(0, 0, 0);

  // 3-point warm museum lighting
  scene.add(new THREE.HemisphereLight(0xfff9f0, 0xd8cbb8, 1.15));
  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
  keyLight.position.set(3.2, 4.8, 4.0);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xc2dfff, 0.72);
  rimLight.position.set(-3.8, 2.4, -3.0);
  scene.add(rimLight);
  const fillLight = new THREE.DirectionalLight(0xffdfc4, 0.45);
  fillLight.position.set(-2.5, -1.2, 2.5);
  scene.add(fillLight);

  // Soft grounded shadow disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128; shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  const sg = sctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  sg.addColorStop(0, 'rgba(27,23,20,0.22)');
  sg.addColorStop(0.6, 'rgba(27,23,20,0.08)');
  sg.addColorStop(1, 'rgba(27,23,20,0)');
  sctx.fillStyle = sg; sctx.fillRect(0, 0, 128, 128);
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -0.82;
  scene.add(shadowMesh);

  const pedestal = new THREE.Group();
  scene.add(pedestal);

  function resizePlinth() {
    const r = plinthStage.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resizePlinth).observe(plinthStage);
  resizePlinth();

  // Drag-to-rotate 360° with smooth inertia (never intercepts page wheel scroll!)
  let dragging = false, lastX = 0, lastY = 0;
  let targetYaw = 0.45, targetPitch = 0.14;
  let curYaw = 0.45, curPitch = 0.14;
  plinthStage.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    plinthStage.setPointerCapture(e.pointerId);
  });
  plinthStage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    targetYaw += (e.clientX - lastX) * 0.011;
    targetPitch = Math.max(-0.85, Math.min(0.85, targetPitch + (e.clientY - lastY) * 0.009));
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = () => { dragging = false; };
  plinthStage.addEventListener('pointerup', endDrag);
  plinthStage.addEventListener('pointercancel', endDrag);

  let lastT = 0;
  let frame = 0;
  function tick3D(now) {
    frame = requestAnimationFrame(tick3D);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (!dragging) targetYaw += dt * 0.42;
    curYaw += (targetYaw - curYaw) * 0.12;
    curPitch += (targetPitch - curPitch) * 0.12;
    pedestal.rotation.y = curYaw;
    pedestal.rotation.x = curPitch;
    pedestal.position.y = Math.sin(now * 0.0018) * 0.035;
    renderer.render(scene, camera);
  }
  let visible = false;
  function updateLoop() {
    if (visible && !document.hidden) {
      if (!frame) {
        lastT = performance.now();
        frame = requestAnimationFrame(tick3D);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  }).observe(plinthStage);
  document.addEventListener('visibilitychange', updateLoop);

  const loader = new GLTFLoader();
  const cache = new Map();
  let activeModel;
  return {
    has(id) { return cache.has(id); },
    async decode(buffer) {
      const { scene: model } = await loader.parseAsync(buffer, '');
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const scale = 1.48 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      model.position.sub(box.getCenter(new THREE.Vector3()).multiplyScalar(scale));
      return model;
    },
    mount(id, model = cache.get(id)) {
      if (activeModel) pedestal.remove(activeModel);
      activeModel = model;
      pedestal.add(model);
      cache.delete(id);
      cache.set(id, model);
      if (cache.size > 10) {
        const [oldestId, oldestModel] = cache.entries().next().value;
        cache.delete(oldestId);
        oldestModel.traverse(mesh => {
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          for (const material of [].concat(mesh.material)) material.dispose();
        });
      }
    }
  };
}
