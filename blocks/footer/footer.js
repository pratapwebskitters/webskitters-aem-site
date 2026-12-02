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

  footer.querySelectorAll('.cities .default-content-wrapper > div > p').forEach((paragraph) => {
    if (paragraph.children.length) return;
    const cities = paragraph.textContent.split(' · ').map((city) => city.trim()).filter(Boolean);
    if (cities.length < 2) return;
    const list = document.createElement('ul');
    list.className = 'footer-city-list';
    cities.forEach((city) => {
      const item = document.createElement('li');
      item.textContent = city;
      list.append(item);
    });
    paragraph.replaceWith(list);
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

  if (badges) badges.parentElement.append(badges);

  const legal = footer.querySelector('.footer-legal > .default-content-wrapper');
  if (legal && !legal.querySelector('img')) {
    const policies = legal.querySelector('p:has(a + a)');
    const links = [...(policies?.querySelectorAll('a') || [])];
    if (links.length === 2 && policies.textContent.trim() === links.map((link) => link.textContent.trim()).join(' · ')) {
      policies.classList.add('footer-policy-links');
      policies.replaceChildren(...links);
    }

    const payment = document.createElement('img');
    payment.className = 'footer-payment-badges';
    payment.src = new URL('./figma-home-payment-badges.webp', import.meta.url).href;
    payment.alt = 'Worldpay, American Express, Discover, Mastercard, and Visa';
    payment.width = 385;
    payment.height = 33;
    payment.loading = 'lazy';
    legal.append(payment);
  }

  footer.querySelectorAll('a.button').forEach((link) => {
    link.classList.remove('button', 'primary', 'secondary', 'accent');
    link.closest('.button-wrapper')?.classList.remove('button-wrapper');
  });
  block.replaceChildren(footer);
}
