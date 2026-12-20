(() => {
  const project = document.querySelector('#sandrone-live2d[data-model]');
  const connection = navigator.connection;
  if (project && !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType)) {
    // On a constrained connection, wait for intent on an actual player link.
    // The GitHub link and a scroll past the card should not start a download.
    const links = project.querySelectorAll('a[href^="sandrone/"]');
    const intent = new AbortController();
    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.intersectionRatio >= 0.5) timer = setTimeout(warmScene, 650);
    }, { threshold: 0.5 });
    function warmScene() {
      if (document.hidden) return;
      clearTimeout(timer);
      observer.disconnect();
      intent.abort();
      const download = new AbortController();
      const timeout = setTimeout(() => download.abort(), 15000);
      fetch(project.dataset.model, { cache: 'force-cache', priority: 'low', signal: download.signal })
        .then(response => response.ok && response.blob())
        .catch(() => {}) // Direct visits request the model independently.
        .finally(() => clearTimeout(timeout));
    }
    if (connection?.effectiveType !== '3g') observer.observe(project);
    for (const link of links) {
      link.addEventListener('pointerenter', warmScene, { signal: intent.signal });
      link.addEventListener('focus', warmScene, { signal: intent.signal });
    }
  }

  const menu = document.querySelector('#contents');
  const toggle = document.querySelector('.menu-toggle');
  const close = document.querySelector('.menu-close');
  if (menu && toggle && close) {
    toggle.addEventListener('click', () => {
      menu.showModal();
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
    });
    close.addEventListener('click', () => menu.close());
    menu.addEventListener('click', event => {
      if (event.target === menu) {
        const rect = menu.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right) menu.close();
      }
    });
    menu.addEventListener('close', () => {
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
    });
    menu.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', () => {
        menu.close();
        const target = document.querySelector(link.getAttribute('href'));
        // Transfer focus to the chosen chapter, so keyboard navigation follows it.
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
      });
    });
  }

  const links = [...document.querySelectorAll('[data-section], #contents nav a')];
  const sections = [...document.querySelectorAll('#overview, #works, .study, #academy, #practice, #people, #join')];
  let pending = false;
  const updateIndex = () => {
    pending = false;
    const threshold = Math.min(window.innerHeight * .35, 240);
    const active = sections.filter(section => section.getBoundingClientRect().top <= threshold).at(-1);
    links.forEach(link => {
      if (active && link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const schedule = () => {
    if (!pending) { pending = true; requestAnimationFrame(updateIndex); }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  document.fonts.ready.then(schedule);
  updateIndex();
})();
