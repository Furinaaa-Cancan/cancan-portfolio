(() => {
  const modelLink = document.querySelector('.model-sheet[data-model]');
  if (modelLink && !navigator.connection?.saveData) {
    // Warm the same asset used by the exhibit when its chapter approaches the viewport.
    function warmModel() {
      observer.disconnect();
      modelLink.removeEventListener('focus', warmModel);
      fetch(modelLink.dataset.model, {priority: 'low'}).then(async response => {
        if (!response.ok) return;
        await response.blob();
        if (HTMLScriptElement.supports?.('speculationrules')) {
          const rules = document.createElement('script');
          rules.type = 'speculationrules';
          rules.textContent = JSON.stringify({prerender: [{urls: [modelLink.href]}]});
          document.head.append(rules);
        }
      }).catch(() => {});
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) warmModel();
    }, {rootMargin: '400px'});
    observer.observe(modelLink);
    modelLink.addEventListener('focus', warmModel);
  }
  const exhibit = document.querySelector('#rem-exhibit');
  if (!exhibit) return;
  const choices = exhibit.querySelectorAll('[data-show]');
  const video = exhibit.querySelector('video');
  exhibit.querySelector('.exhibit-modes').addEventListener('click', event => {
    const choice = event.target.closest('[data-show]');
    if (!choice) return;
    const id = choice.dataset.show;
    exhibit.dataset.media = id;
    for (const item of exhibit.querySelector('.stage').children) item.hidden = item.id !== id;
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    if (id === 'performance') video.play().catch(() => {});
    else video.pause();
  });
})();
