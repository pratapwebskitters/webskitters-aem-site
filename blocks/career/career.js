import countMetrics from '../../scripts/count-metrics.js';

export default function decorate(block) {
  if (block.classList.contains('figures')) countMetrics(block);

  if (block.classList.contains('banner')) {
    const media = block.firstElementChild?.firstElementChild;
    media?.classList.add('career-banner-media');
    const image = media?.querySelector('img');
    if (image) {
      image.loading = 'eager';
      image.fetchPriority = 'high';
    }
  }
}
