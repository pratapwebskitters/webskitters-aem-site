import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const path = new URL(getMetadata('footer') || '/footer', window.location).pathname;
  const fragment = await loadFragment(path);
  if (!fragment) return;

  const footer = document.createElement('div');
  [...fragment.children].forEach((section) => {
    if (section.matches('.offices, .cities, .footer-links')) {
      section.classList.add('footer-grid');
      const content = section.querySelector('.default-content-wrapper');
      let column;
      [...(content?.children || [])].forEach((element) => {
        if (!column || element.matches('h2, h3, ul')) {
          column = document.createElement('div');
          content.append(column);
        }
        column.append(element);
      });
    }
    footer.append(section);
  });
  footer.querySelectorAll('a.button').forEach((link) => {
    link.classList.remove('button', 'primary', 'secondary', 'accent');
    link.closest('.button-wrapper')?.classList.remove('button-wrapper');
  });
  block.replaceChildren(footer);
}
