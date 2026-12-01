import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

function linkCaseStudies(track) {
  [...track.children].forEach((card) => {
    const title = card.querySelector('h3');
    const image = card.querySelector('picture, img');
    const link = card.querySelector('a.button');
    if (!title || !image || !link || title.closest('a') || title.querySelector('a') || image.closest('a')) return;

    const imageLink = link.cloneNode(false);
    imageLink.classList.remove('button', 'primary', 'secondary');
    imageLink.setAttribute('aria-label', title.textContent.trim());
    image.before(imageLink);
    imageLink.append(image);

    const buttonWrapper = link.closest('.button-wrapper');
    link.classList.remove('button', 'primary', 'secondary');
    link.replaceChildren(...title.childNodes);
    title.append(link);
    if (buttonWrapper && !buttonWrapper.textContent.trim()) buttonWrapper.remove();
  });
}

export default function decorate(block) {
  const variant = ['cases', 'expertise'].find((name) => block.classList.contains(name));
  if (!variant) return;

  const label = variant === 'cases' ? 'Case studies' : 'AI developer expertise';
  decorateCarousel(block, 'ai-service-cards', label, { cycleWhenFit: true });
  const track = block.querySelector('.ai-service-cards-track');
  if (!track) return;
  if (variant === 'cases') linkCaseStudies(track);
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
