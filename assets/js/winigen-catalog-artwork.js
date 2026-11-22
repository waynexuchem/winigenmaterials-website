(() => {
  const sidebar = document.querySelector('[data-oa-family-sidebar]');
  const backdrop = document.querySelector('.catalog-artwork');
  if (!sidebar || !backdrop) return;

  const layers = new Map([...backdrop.children].map(layer => [layer.dataset.catalogMotif, layer]));
  const intro = layers.get('all');
  let current = intro;

  const followSidebar = () => {
    const family = sidebar.querySelector('[data-oa-family-key][aria-current]')?.dataset.oaFamilyKey;
    const next = layers.get(family) ?? intro;
    if (next === current) return;
    current.classList.remove('is-current');
    next.classList.add('is-current');
    current = next;
  };

  new MutationObserver(followSidebar).observe(sidebar, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-current'],
  });
  followSidebar();
})();
