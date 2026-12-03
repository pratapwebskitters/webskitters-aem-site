import countMetrics from '../../scripts/count-metrics.js';

export default function decorate(block) {
  [...block.children].forEach((row) => {
    if (row.querySelector('h2')) row.classList.add('stats-grid-intro');
  });
  if (block.closest('.home-stats')) countMetrics(block);
}
