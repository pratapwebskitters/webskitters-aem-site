import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

export default function decorate(block) {
  const isHomepage = Boolean(block.closest('.home-portfolio'));
  decorateCarousel(block, 'case-study-carousel', 'Case studies', { showControls: !isHomepage });
  if (!isHomepage) return;

  const track = block.querySelector('.case-study-carousel-track');
  if (!track) return;
  enableMouseDrag(track);
  track.addEventListener('keydown', (event) => {
    if (event.target !== track || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    if (track.scrollWidth <= track.clientWidth) return;
    event.preventDefault();

    const rtl = getComputedStyle(track).direction === 'rtl';
    const end = rtl ? -track.scrollWidth : track.scrollWidth;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

    if (event.key === 'Home' || event.key === 'End') {
      track.scrollTo({ left: event.key === 'Home' ? 0 : end, behavior });
    } else {
      const step = track.firstElementChild.getBoundingClientRect().width;
      track.scrollBy({ left: event.key === 'ArrowLeft' ? -step : step, behavior });
    }
  });
}
