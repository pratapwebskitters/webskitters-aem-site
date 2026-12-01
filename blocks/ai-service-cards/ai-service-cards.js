import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

export default function decorate(block) {
  const variant = ['cases', 'expertise'].find((name) => block.classList.contains(name));
  if (!variant) return;

  const label = variant === 'cases' ? 'Case studies' : 'AI developer expertise';
  decorateCarousel(block, 'ai-service-cards', label);
  const track = block.querySelector('.ai-service-cards-track');
  if (track) enableMouseDrag(track);
}
