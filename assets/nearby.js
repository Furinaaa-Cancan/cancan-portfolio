// Fixed-size frames keep the page stable. Defer distant artwork but leave
// native lazy loading, responsive image selection and the no-JS layout intact.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const image = target.querySelector(':scope > img[loading="lazy"]');
      if (image && rect.top < innerHeight && rect.bottom > 0) image.fetchPriority = 'high';
      target.classList.add('nearby');
    }
  }, { rootMargin: '180px 0px 260px' });

  document.documentElement.classList.add('limit-previews');
  function observe() {
    window.removeEventListener('scroll', observe);
    window.removeEventListener('load', observe);
    const frames = document.querySelectorAll('.work-asset, .work-cover, .studio-art, .scene, section.stage, .studio, .mdl');
    for (const frame of frames) observer.observe(frame);
  }
  // A deep link can start at the top for one frame. Let the anchor scroll
  // select the right section, including when fonts are still arriving.
  if (location.hash && document.readyState !== 'complete') {
    window.addEventListener('scroll', observe, { once: true });
    window.addEventListener('load', observe, { once: true });
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observe);
  } else observe();
})();
