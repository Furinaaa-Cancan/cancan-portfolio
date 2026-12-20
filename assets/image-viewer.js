(() => {
  const viewer = document.querySelector('#image-viewer');
  if (!viewer) return;
  let preview = viewer.querySelector('img');
  const status = viewer.querySelector('[role="status"]');
  let opener;
  let pending;

  function cancelOriginal() {
    if (!pending) return;
    pending.removeAttribute('src');
    pending = null;
  }

  document.querySelectorAll('[data-image]').forEach(button => {
    button.addEventListener('click', () => {
      cancelOriginal();
      opener = button;
      const source = button.querySelector('img') || button.closest('figure')?.querySelector('img');
      const original = new URL(button.dataset.image, document.baseURI).href;
      const thumbnail = source?.complete && source.naturalWidth ? source.currentSrc : '';
      preview.alt = source?.alt || button.getAttribute('aria-label') || '作品大图';
      status.textContent = '';
      preview.style.removeProperty('width');
      if (thumbnail) {
        preview.src = thumbnail;
        const width = source.getAttribute('width');
        if (width) preview.style.width = width + 'px';
      } else {
        preview.removeAttribute('src');
      }
      viewer.showModal();
      document.body.classList.add('image-viewer-open');
      if (thumbnail === original) return;

      const image = new Image();
      image.className = preview.className;
      image.alt = preview.alt;
      pending = image;
      image.src = original;
      image.decode().then(() => {
        if (pending !== image || !viewer.open) return;
        preview.replaceWith(image);
        preview = image;
        pending = null;
      }).catch(() => {
        if (pending !== image || !viewer.open) return;
        pending = null;
        status.textContent = '原图暂时无法载入，关闭后可重试。';
      });
    });
  });

  viewer.querySelector('.image-viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    cancelOriginal();
    document.body.classList.remove('image-viewer-open');
    preview.style.removeProperty('width');
    status.textContent = '';
    preview.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });
})();
