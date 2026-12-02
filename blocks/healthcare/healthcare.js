import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

function decorateOfferings(block) {
  const [intro, ...rows] = block.children;
  if (!intro || !rows.length) return;
  const panel = document.createElement('div');
  panel.className = 'healthcare-offerings-panel';
  panel.tabIndex = 0;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Healthcare software development services');
  const group = `healthcare-services-${[...document.querySelectorAll('.healthcare.offerings')].indexOf(block)}`;
  rows.forEach((row) => {
    const heading = row.querySelector('h3');
    if (!heading) return;
    const details = document.createElement('details');
    details.name = group;
    details.open = !panel.children.length;
    const summary = document.createElement('summary');
    const icon = row.querySelector('picture, img');
    if (icon) summary.append(icon);
    const title = document.createElement('span');
    title.textContent = heading.textContent;
    summary.append(title);
    details.append(summary, ...row.querySelectorAll('p:not(:has(img))'));
    panel.append(details);
    row.remove();
  });
  intro.append(panel);
}

export default function decorate(block) {
  if (block.classList.contains('offerings')) decorateOfferings(block);
  if (!block.classList.contains('features')) return;
  const cta = block.lastElementChild;
  cta?.remove();
  decorateCarousel(block, 'healthcare-features', 'Healthcare features', { cycleWhenFit: true });
  const track = block.querySelector('.healthcare-features-track');
  if (track) enableMouseDrag(track);
  if (cta) {
    cta.classList.add('healthcare-features-cta');
    block.append(cta);
  }
}
