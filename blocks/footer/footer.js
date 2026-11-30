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

  const award = footer.querySelector('.footer-brand .icon-footer-ecommerce-award img');
  const badges = award?.closest('p');
  if (badges) {
    award.alt = 'E-commerce award';
    badges.classList.add('footer-badges');
  }

  footer.querySelectorAll('.footer-brand p').forEach((paragraph) => {
    const links = [...paragraph.querySelectorAll('a')];
    if (!links.length || !links.every((link) => link.querySelector('[class*="icon-social-"]'))) return;
    links.forEach((link) => {
      const label = link.textContent.trim();
      if (label) {
        link.setAttribute('aria-label', label);
        link.replaceChildren(link.querySelector('[class*="icon-social-"]'));
      }
    });
    paragraph.classList.add('footer-socials');
    paragraph.replaceChildren(...links);
  });

  const socials = footer.querySelector('.footer-brand .footer-socials');
  if (socials && badges?.parentElement === socials.parentElement) {
    const stack = document.createElement('div');
    stack.className = 'footer-social-stack';
    socials.before(stack);
    stack.append(socials, badges);
  }

  footer.querySelectorAll('a.button').forEach((link) => {
    link.classList.remove('button', 'primary', 'secondary', 'accent');
    link.closest('.button-wrapper')?.classList.remove('button-wrapper');
  });
  block.replaceChildren(footer);
}
