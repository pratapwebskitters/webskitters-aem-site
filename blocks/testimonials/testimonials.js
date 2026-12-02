import decorateCarousel from '../../scripts/block-carousel.js';

const figmaPortraits = {
  'media_1e44663142cb3db078fe039341f38af2dde51f575.webp': 'figma-home-portrait-1.webp',
  'media_101792c3e13b0c9b515ecd0466d1d397adff0d25d.webp': 'figma-home-portrait-2.webp',
};

function decoratePagination(block) {
  const track = block.querySelector('.testimonials-track');
  const cards = [...(track?.children || [])];
  if (cards.length < 2) return;

  const pagination = document.createElement('div');
  pagination.className = 'testimonials-pagination';
  pagination.setAttribute('role', 'group');
  pagination.setAttribute('aria-label', 'Testimonial positions');
  track.after(pagination);

  let offsets = [];

  function select() {
    const current = Math.abs(track.scrollLeft);
    const closest = offsets.reduce((best, offset, index) => (
      Math.abs(offset - current) < Math.abs(offsets[best] - current) ? index : best
    ), 0);
    [...pagination.children].forEach((dot, index) => {
      if (index === closest) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function render() {
    const edge = track.scrollWidth - track.clientWidth;
    offsets = [...new Set(cards.map((card) => {
      const offset = Math.abs(card.offsetLeft - cards[0].offsetLeft);
      return Math.min(edge, offset);
    }))];
    pagination.hidden = offsets.length < 2;
    if (pagination.children.length !== offsets.length) {
      pagination.replaceChildren(...offsets.map((_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `Go to testimonial position ${index + 1}`);
        button.addEventListener('click', () => {
          const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          track.scrollTo({ left: direction * offsets[index], behavior: reduced ? 'instant' : 'smooth' });
        });
        return button;
      }));
    }
    select();
  }

  track.addEventListener('scroll', select, { passive: true });
  new ResizeObserver(render).observe(track);
  render();
}

export default function decorate(block) {
  decorateCarousel(block, 'testimonials', 'Testimonials', { loop: true });
  decoratePagination(block);

  block.querySelectorAll('.testimonials-card').forEach((card) => {
    const quote = card.querySelector('blockquote');
    const name = quote?.nextElementSibling?.querySelector('strong');
    const portrait = card.querySelector('figure, picture, img');
    if (!name && !portrait) return;

    const avatar = document.createElement('div');
    avatar.className = 'testimonials-avatar';
    if (portrait) {
      avatar.append(portrait);
      const image = portrait.matches('img') ? portrait : portrait.querySelector('img');
      if (!portrait.matches('figure') && image?.alt === 'Illustrative portrait') {
        const source = new URL(image.src).pathname.split('/').pop();
        if (Object.hasOwn(figmaPortraits, source)) {
          portrait.querySelectorAll('source').forEach((candidate) => candidate.remove());
          image.removeAttribute('srcset');
          image.src = new URL(figmaPortraits[source], import.meta.url).href;
        }
      }
    } else {
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = name.textContent.trim().split(/\s+/).slice(0, 2)
        .map((word) => word.charAt(0))
        .join('');
    }
    card.firstElementChild.append(avatar);
    card.classList.add('testimonials-card-with-avatar');
  });
}
