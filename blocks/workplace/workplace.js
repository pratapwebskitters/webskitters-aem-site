import decorateCarousel from '../../scripts/block-carousel.js';

export default function decorate(block) {
  if (block.classList.contains('banner')) {
    const media = block.firstElementChild?.firstElementChild;
    media?.classList.add('workplace-hero-media');
    const image = media?.querySelector('img');
    if (image) {
      image.loading = 'eager';
      image.fetchPriority = 'high';
    }
  }

  if (block.classList.contains('features')) {
    [...block.children].forEach((row) => {
      row.querySelector(':scope > div:has(img)')?.classList.add('workplace-feature-media');
    });
  }

  if (block.classList.contains('activities')) {
    decorateCarousel(block, 'workplace-activity', 'Workplace activities', {
      showControls: !block.classList.contains('grid'),
      loop: true,
    });
  }
}
