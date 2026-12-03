export default function countMetrics(block) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (reduced.matches) return;
    const metrics = [...block.querySelectorAll('strong')].flatMap((label) => {
      const original = label.textContent;
      const match = original.trim().match(/^(Top )?(\d+(?:\.(\d+))?)(?:\/(\d+))?(\+|%| Sq\. Ft\.)?$/i);
      if (!match || label.children.length) return [];
      const [, prefix = '', number, fraction, ratio, suffix = ''] = match;
      const reference = document.createElement('span');
      reference.textContent = original;
      reference.className = 'stats-count-reference';
      const counter = document.createElement('span');
      counter.className = 'stats-count-value';
      counter.setAttribute('aria-hidden', 'true');
      label.replaceChildren(reference, counter);
      return [{
        label, original, counter, prefix, number: Number(number), fraction, ratio, suffix,
      }];
    });
    const start = performance.now();
    function tick(now) {
      const progress = reduced.matches ? 1 : Math.min((now - start) / 2200, 1);
      const eased = 1 - (1 - progress) ** 3;
      metrics.forEach(({
        label, original, counter, prefix, number, fraction, ratio, suffix,
      }) => {
        if (progress === 1) label.textContent = original;
        else {
          const value = (number * eased).toFixed(fraction?.length || 0);
          const second = ratio ? `/${Math.round(Number(ratio) * eased)}` : '';
          counter.textContent = prefix + value + second + suffix;
        }
      });
      if (progress < 1) requestAnimationFrame(tick);
    }
    if (metrics.length) tick(start);
  });
  observer.observe(block);
}
