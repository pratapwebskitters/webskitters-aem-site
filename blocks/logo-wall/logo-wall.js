import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

function buildMarquee(track) {
  const cards = [...track.children];
  if (cards.length < 2) return;

  const rail = document.createElement('div');
  rail.className = 'logo-wall-rail';
  rail.style.setProperty('--logo-count', cards.length);
  const copies = cards.map((card) => {
    const copy = card.cloneNode(true);
    copy.classList.add('logo-wall-copy');
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    copy.querySelectorAll('img').forEach((image) => { image.loading = 'eager'; });
    return copy;
  });

  rail.append(...cards, ...copies);
  track.append(rail);
  track.classList.add('is-marquee');

  const resize = () => {
    const distance = copies[0].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    if (!distance) return;
    rail.style.setProperty('--logo-distance', `${distance}px`);
    rail.style.setProperty('--logo-duration', `${distance / 33.8}s`);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(track);
  observer.observe(copies[0]);
  resize();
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
    buildMarquee(track);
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
