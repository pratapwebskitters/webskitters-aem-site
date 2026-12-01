import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

export default function decorate(block) {
  const variant = ['cases', 'expertise'].find((name) => block.classList.contains(name));
  if (!variant) return;

  const label = variant === 'cases' ? 'Case studies' : 'AI developer expertise';
  decorateCarousel(block, 'ai-service-cards', label, { cycleWhenFit: true });
  const track = block.querySelector('.ai-service-cards-track');
  if (!track) return;
  if (variant === 'expertise') track.children[1]?.classList.add('is-highlighted');
  enableMouseDrag(track);

  const controls = block.querySelector('.ai-service-cards-controls');
  if (!controls) return;
  let start;
  track.addEventListener('pointerdown', (event) => {
    start = track.scrollWidth <= track.clientWidth + 2 && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  });
  track.addEventListener('pointerup', (event) => {
    if (start?.id !== event.pointerId) return;
    const distance = start.x - event.clientX;
    const vertical = Math.abs(start.y - event.clientY);
    start = null;
    if (Math.abs(distance) > Math.max(40, vertical)) {
      const forward = distance > 0 !== (getComputedStyle(track).direction === 'rtl');
      // A completed drag should move the cards without following a case study link.
      track.addEventListener('click', (click) => click.preventDefault(), {
        once: true, capture: true, signal: AbortSignal.timeout(100),
      });
      controls.children[Number(forward)].click();
    }
  });
  track.addEventListener('pointercancel', () => { start = null; });
}
