import decorateCarousel from '../../scripts/block-carousel.js';

export default function decorate(block) {
  if (block.classList.contains('hero')) {
    block.firstElementChild?.firstElementChild?.classList.add('awards-hero-media');
  }

  if (block.classList.contains('recognitions')) {
    [...block.children].slice(1).forEach((row) => {
      const media = row.firstElementChild;
      media?.classList.add('awards-card-media');
      media?.querySelector('picture + picture, img + img')?.classList.add('awards-card-photo');
    });
  }

  if (block.classList.contains('overview')) {
    [...block.children].slice(1).forEach((row) => {
      row.firstElementChild?.querySelector('img')?.classList.add('awards-spotlight-badge');
      row.lastElementChild?.querySelector('img')?.classList.add('awards-spotlight-photo');
    });
    decorateCarousel(block, 'awards-spotlight', 'Featured awards', { loop: true });
  }

  if (block.classList.contains('certifications')) {
    const cards = [...block.children].filter((row) => row.querySelector('img'));
    if (cards.length >= 5) {
      const viewport = document.createElement('div');
      viewport.className = 'awards-certifications-viewport';
      const rail = document.createElement('div');
      rail.className = 'awards-certifications-rail';
      const group = document.createElement('div');
      group.className = 'awards-certifications-group';
      group.append(...cards);
      const copy = group.cloneNode(true);
      copy.classList.add('awards-certifications-copy');
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      [copy, ...copy.querySelectorAll('[id]')].forEach((element) => element.removeAttribute('id'));
      rail.append(group, copy);
      viewport.append(rail);
      block.append(viewport);
    }
  }

  if (block.classList.contains('accreditation')) {
    block.firstElementChild?.lastElementChild?.classList.add('awards-accreditation-copy');
  }

  block.querySelectorAll('img').forEach((image) => {
    image.decoding = 'async';
    if (block.classList.contains('hero')) image.fetchPriority = 'high';
    else if (block.classList.contains('certifications')) image.loading = 'eager';
    else image.loading = 'lazy';
  });
}
