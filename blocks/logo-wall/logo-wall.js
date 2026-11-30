import decorateCarousel from '../../scripts/block-carousel.js';

function enableMouseDrag(track) {
  let drag;
  let moved = false;

  track.addEventListener('pointerdown', (event) => {
    moved = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || track.scrollWidth <= track.clientWidth) return;
    drag = { id: event.pointerId, x: event.clientX, scrollLeft: track.scrollLeft };
  });

  track.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (!moved && Math.abs(distance) < 5) return;
    if (!moved) {
      moved = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }
    track.scrollLeft = drag.scrollLeft - distance;
  });

  ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach((type) => {
    track.addEventListener(type, (event) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      track.classList.remove('is-dragging');
    });
  });
  track.addEventListener('dragstart', (event) => event.preventDefault());
  track.addEventListener('click', (event) => {
    if (!moved || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
}

function autoAdvance(track) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTouch = 0;
  track.addEventListener('pointerup', () => { lastTouch = Date.now(); });

  const interval = window.setInterval(() => {
    if (!track.isConnected) {
      window.clearInterval(interval);
      return;
    }
    const bounds = track.getBoundingClientRect();
    if (motion.matches || document.hidden || bounds.bottom <= 0 || bounds.top >= window.innerHeight
      || track.matches(':hover, :focus-within, .is-dragging') || Date.now() - lastTouch < 5000) return;

    const [first, second] = track.children;
    const limit = track.scrollWidth - track.clientWidth;
    if (!second || limit <= 2) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const atEnd = Math.abs(track.scrollLeft) >= limit - 2;
    track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step, behavior: 'smooth' });
  }, 2600);
}

export default function decorate(block) {
  block.querySelectorAll('img').forEach((image) => {
    image.loading = 'lazy';
  });

  if (!block.classList.contains('technology')) {
    decorateCarousel(block, 'logo-wall', 'partner logos', { showControls: false });
    const track = block.querySelector('.logo-wall-track');
    if (!track) return;
    enableMouseDrag(track);
    autoAdvance(track);
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
      track.scrollTo({
        left: event.key === 'Home' ? 0 : direction * track.scrollWidth,
        behavior: 'instant',
      });
    });
  }
}
