function countMetrics(block) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (reduced.matches) return;
    const metrics = [...block.querySelectorAll('strong')].flatMap((label) => {
      const original = label.textContent;
      const match = original.trim().match(/^(\d+(?:\.(\d+))?)([+%]?)$/);
      if (!match || label.children.length) return [];
      const [, number, fraction, suffix] = match;
      const reference = document.createElement('span');
      reference.textContent = original;
      reference.className = 'stats-count-reference';
      const counter = document.createElement('span');
      counter.className = 'stats-count-value';
      counter.setAttribute('aria-hidden', 'true');
      label.replaceChildren(reference, counter);
      return [{
        label, original, counter, number: Number(number), precision: fraction?.length || 0, suffix,
      }];
    });
    const start = performance.now();
    function tick(now) {
      const progress = reduced.matches ? 1 : Math.min((now - start) / 2200, 1);
      const eased = 1 - (1 - progress) ** 3;
      metrics.forEach(({
        label, original, counter, number, precision, suffix,
      }) => {
        if (progress === 1) label.textContent = original;
        else counter.textContent = (number * eased).toFixed(precision) + suffix;
      });
      if (progress < 1) requestAnimationFrame(tick);
    }
    if (metrics.length) tick(start);
  });
  observer.observe(block);
}

export default function decorate(block) {
  [...block.children].forEach((row) => {
    if (row.querySelector('h2')) row.classList.add('stats-grid-intro');
  });
  if (block.closest('.home-stats')) countMetrics(block);
}
