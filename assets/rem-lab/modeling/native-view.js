(() => {
  const panel = document.querySelector('#final-look');
  const viewport = panel.querySelector('.native-viewport');
  const figure = viewport.querySelector('img');
  const angle = panel.querySelector('output');
  const tab = document.querySelector('[data-show="final-look"]');
  const lenses = { full: 1, face: 4, upper: 2.4 };
  const cache = new Map();
  const pointers = new Map();
  let manifest, loadingManifest, baseURL, loadingFrame = false;
  let target = 0, shown = 0, lens = 'full', zoom = 1;
  let dragStart = 0, firstFrame = 0;

  function layout() {
    if (!manifest || panel.hidden) return;
    const { width, height, focus } = manifest;
    const point = lens === 'full' ? [.5, .5] : focus[shown][lens];
    const scale = Math.min(viewport.clientWidth / width, viewport.clientHeight * .87 / height) * zoom;
    figure.style.width = width * scale + 'px';
    figure.style.height = height * scale + 'px';
    figure.style.transform = 'translate(' + (-point[0] * 100) + '%, ' + (-point[1] * 100) + '%)';
    angle.value = shown * manifest.stepDegrees + '°';
    panel.querySelector('[data-native-zoom="0.8"]').disabled = zoom <= .75;
    panel.querySelector('[data-native-zoom="1.25"]').disabled = zoom >= 8;
  }
  function scaleBy(factor) {
    zoom = Math.min(8, Math.max(.75, zoom * factor));
    layout();
  }
  function wrap(index) {
    const count = manifest.assets.length;
    return (index % count + count) % count;
  }
  function frame(index) {
    if (cache.has(index)) return cache.get(index);
    const img = new Image();
    img.src = new URL(manifest.assets[index], baseURL).href;
    const ready = img.decode().then(() => img).catch(error => {
      if (cache.get(index) === ready) cache.delete(index);
      throw error;
    });
    cache.set(index, ready);
    if (cache.size > 6) cache.delete(cache.keys().next().value);
    return ready;
  }
  function warm() {
    if (navigator.connection?.saveData || panel.hidden) return;
    for (const step of [-1, 1]) frame(wrap(shown + step)).catch(() => {});
  }
  async function turn(index) {
    if (!manifest) return;
    target = wrap(index);
    if (loadingFrame) return;
    loadingFrame = true;
    try {
      while (shown !== target) {
        const next = target;
        let image;
        try { image = await frame(next); }
        catch {
          if (target !== next) continue;
          target = shown;
          angle.value = '这个角度加载失败，请重试';
          return;
        }
        if (target !== next) continue;
        figure.src = image.src;
        panel.querySelector('.native-still').dataset.image = image.src;
        shown = next;
        layout();
      }
      warm();
    } finally { loadingFrame = false; }
  }
  async function activate() {
    if (!manifest) {
      loadingManifest ??= fetch(panel.dataset.session).then(response => {
        if (!response.ok) throw new Error('原渲染目录不可用');
        baseURL = response.url;
        return response.json();
      });
      try { manifest = await loadingManifest; }
      catch { loadingManifest = null; angle.value = '转台目录加载失败，请再点一次'; return; }
    }
    layout();
    warm();
  }
  panel.querySelector('.native-controls').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.nativeZoom) return scaleBy(Number(button.dataset.nativeZoom));
    lens = button.dataset.nativeFocus;
    zoom = lenses[lens];
    for (const item of panel.querySelectorAll('[data-native-focus]')) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    layout();
  });
  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  viewport.addEventListener('pointerdown', event => {
    if (!manifest || event.button !== 0 || pointers.size >= 2) return;
    viewport.setPointerCapture(event.pointerId);
    viewport.focus({preventScroll: true});
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    dragStart = event.clientX;
    firstFrame = target;
  });
  viewport.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const prior = pointers.size === 2 ? distance() : 0;
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    if (pointers.size === 2) {
      if (prior > 1 && distance() > 1) scaleBy(distance() / prior);
    } else {
      turn(firstFrame + Math.round((dragStart - event.clientX) / Math.max(4, viewport.clientWidth / manifest.assets.length)));
    }
  });
  viewport.addEventListener('lostpointercapture', event => {
    pointers.delete(event.pointerId);
    if (pointers.size) {
      dragStart = pointers.values().next().value.x;
      firstFrame = target;
    }
  });
  viewport.addEventListener('wheel', event => {
    event.preventDefault();
    scaleBy(Math.exp(-Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY) * (event.deltaMode ? .08 : .0025), .45)));
  }, {passive: false});
  viewport.addEventListener('keydown', async event => {
    if (!['ArrowLeft', 'ArrowRight', '+', '=', '-'].includes(event.key)) return;
    event.preventDefault();
    if (!manifest) await activate();
    if (!manifest || panel.hidden) return;
    if (event.key === 'ArrowLeft') turn(target - 1);
    else if (event.key === 'ArrowRight') turn(target + 1);
    else scaleBy(event.key === '-' ? .8 : 1.25);
  });
  new ResizeObserver(layout).observe(viewport);
  tab.addEventListener('click', activate);
  if (new URLSearchParams(location.search).get('view') === 'render') tab.click();
})();
