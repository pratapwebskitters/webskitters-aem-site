import decorateCarousel from '../../scripts/block-carousel.js';

const figmaPortraits = {
  'media_1e44663142cb3db078fe039341f38af2dde51f575.webp': 'figma-home-portrait-1.webp',
  'media_101792c3e13b0c9b515ecd0466d1d397adff0d25d.webp': 'figma-home-portrait-2.webp',
};

export default function decorate(block) {
  decorateCarousel(block, 'testimonials', 'Testimonials', { loop: true });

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
