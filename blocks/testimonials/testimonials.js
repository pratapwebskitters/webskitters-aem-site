import decorateCarousel from '../../scripts/block-carousel.js';

export default function decorate(block) {
  decorateCarousel(block, 'testimonials', 'Testimonials');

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
        const caption = document.createElement('span');
        caption.textContent = image.alt;
        image.alt = '';
        avatar.append(caption);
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
