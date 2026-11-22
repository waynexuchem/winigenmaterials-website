(() => {
  const update = () => document.documentElement.classList.toggle('winigen-art-hidden', document.hidden);
  document.addEventListener('visibilitychange', update);
  update();
})();

(() => {
  const artwork = document.querySelector('.ambient-art.materials');
  const catalog = document.querySelector('.oa-shared-catalog');
  if (!artwork || !catalog || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(([entry]) => {
    artwork.classList.toggle('catalog-in-view', entry.isIntersecting);
  }, {rootMargin: '-32% 0px 0px 0px'});
  observer.observe(catalog);
})();
