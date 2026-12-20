(() => {
  const exhibit = document.querySelector('#rem-exhibit');
  if (!exhibit) return;
  const choices = exhibit.querySelectorAll('[data-show]');
  const video = exhibit.querySelector('video');
  const model = exhibit.querySelector('#rem-3d');

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
  }).observe(video);
  exhibit.querySelector('.exhibit-modes').addEventListener('click', event => {
    const choice = event.target.closest('[data-show]');
    if (!choice) return;
    const id = choice.dataset.show;
    exhibit.dataset.media = id;
    for (const item of exhibit.querySelector('.stage').children) item.hidden = item.id !== id;
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    if (id === model.id && !model.hasAttribute('src')) model.src = model.dataset.src;
    if (id === 'final-look') document.head.append(document.getElementById('still-preview').content);
    if (id === 'performance') video.play().catch(() => {});
    else video.pause();
  });
})();
