import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import decorateAiPreviews from './ai-previews.js';
import decorateServiceGroups from './service-groups.js';

export default async function decorate(block) {
  const path = new URL(getMetadata('nav') || '/nav', window.location).pathname;
  const fragment = await loadFragment(path);
  if (!fragment) return;

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Main navigation');
  const sections = [...fragment.children];
  ['brand', 'links', 'tools', 'announcement'].forEach((name, index) => {
    sections[index]?.classList.add(`header-${name}`);
  });

  const announcement = sections[3]?.querySelector('.default-content-wrapper > p');
  if (announcement) {
    const line = document.createElement('div');
    line.className = 'header-announcement-line';
    announcement.before(line);
    line.append(announcement);

    const resize = () => {
      if (getComputedStyle(line).display !== 'flex') return;
      const gap = parseFloat(getComputedStyle(line).columnGap);
      const distance = announcement.getBoundingClientRect().width + gap;
      if (!distance) return;
      const count = Math.ceil(sections[3].clientWidth / distance) + 1;
      while (line.children.length > count) line.lastElementChild.remove();
      while (line.children.length < count) {
        const copy = announcement.cloneNode(true);
        copy.classList.add('header-announcement-copy');
        copy.setAttribute('aria-hidden', 'true');
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
        copy.querySelectorAll('a').forEach((link) => { link.tabIndex = -1; });
        line.append(copy);
      }
      line.style.setProperty('--announcement-distance', `${distance}px`);
      line.style.setProperty('--announcement-duration', `${distance / 40}s`);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(sections[3]);
    observer.observe(announcement);
  }

  const row = document.createElement('div');
  row.className = 'header-row';
  row.append(...sections.slice(0, 3));
  nav.append(...sections.slice(3), row);
  block.replaceChildren(nav);

  const links = nav.querySelector('.header-links');
  if (!links) return;
  links.id = 'header-links';
  nav.querySelectorAll('.header-brand a.button, .header-links a.button').forEach((link) => {
    link.classList.remove('button', 'primary', 'secondary', 'accent');
    link.closest('.button-wrapper')?.classList.remove('button-wrapper');
  });
  const tools = nav.querySelector('.header-tools');

  const mobile = window.matchMedia('(width < 1024px)');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'header-toggle';
  toggle.setAttribute('aria-controls', tools ? 'header-links header-tools' : links.id);
  toggle.setAttribute('aria-expanded', 'false');
  if (tools) tools.id = 'header-tools';
  row.append(toggle);

  const serviceIcons = new Map([
    ['UI/UX Design', 'ui-ux-design'],
    ['Digital Marketing', 'digital-marketing'],
    ['Internet of Things', 'internet-of-things'],
    ['Game Development', 'game-development'],
    ['Web Development', 'web-development'],
    ['Mobile App Development', 'mobile-app-development'],
    ['Artificial Intelligence', 'artificial-intelligence'],
  ]);
  const disclosures = [];
  function closeDisclosures(except) {
    disclosures.forEach(({ button, panel }) => {
      if (button === except) return;
      button.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
    });
  }

  function setDrawer(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    links.hidden = mobile.matches && !open;
    if (tools) tools.hidden = links.hidden;
    if (!open) closeDisclosures();
  }

  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  links.querySelectorAll('.default-content-wrapper > ul > li').forEach((item, index) => {
    item.querySelectorAll('a[href]').forEach((link) => {
      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return;
      const linkPath = url.pathname.replace(/\/$/, '') || '/';
      if (currentPath === linkPath && !url.hash) {
        link.setAttribute('aria-current', 'page');
      } else if (!link.closest('li > ul') && (
        (linkPath === '/blog' && currentPath.startsWith('/blog/'))
        || (linkPath === '/case-studies' && currentPath.startsWith('/case-study/'))
      )) {
        item.classList.add('header-current');
      }
    });
    const panel = item.querySelector(':scope > ul');
    if (!panel) {
      item.addEventListener('pointerenter', (event) => {
        if (!mobile.matches && event.pointerType === 'mouse') closeDisclosures();
      });
      return;
    }
    panel.className = 'header-mega';
    if (!panel.querySelector('ul')) panel.classList.add('header-submenu');
    panel.id = `header-mega-${index}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = [...item.childNodes]
      .filter((node) => node !== panel).map((node) => node.textContent.trim()).join(' ').trim();
    if (!button.textContent) return;
    [...item.childNodes].filter((node) => node !== panel).forEach((node) => node.remove());
    button.setAttribute('aria-controls', panel.id);
    item.prepend(button);
    if (button.textContent === 'Services') {
      panel.classList.add('header-mega-services');
      decorateServiceGroups(panel);
      panel.querySelectorAll(':scope > li > ul > li > :is(p:not(:has(a)), a), :scope > li > ul > li > p > a').forEach((label) => {
        const file = serviceIcons.get(label.textContent.trim());
        if (!file) return;
        const icon = document.createElement('img');
        icon.alt = '';
        icon.src = new URL(`../../icons/webskitters/${file}.svg`, import.meta.url);
        label.prepend(icon);
      });
    } else if (button.textContent === 'Solutions') {
      panel.classList.add('header-mega-solutions');
      panel.querySelectorAll('a[href^="/solutions/"]').forEach((link) => {
        const slug = link.getAttribute('href').match(/^\/solutions\/([a-z0-9-]+)\/?$/)?.[1];
        if (!slug || link.querySelector('img')) return;
        const icon = document.createElement('img');
        icon.alt = '';
        icon.loading = 'lazy';
        icon.src = new URL(`../../icons/solutions/${slug}.svg`, import.meta.url).href;
        icon.addEventListener('error', () => icon.remove(), { once: true });
        link.prepend(icon);
      });
    } else if (/^let[’']s talk ai$/i.test(button.textContent)) {
      panel.classList.add('header-mega-ai');
      const featured = panel.querySelector(':scope > li:has(img) > ul');
      featured?.classList.add('header-ai-featured');
      const labels = [...panel.querySelectorAll(':scope > li > p')];
      if (labels.length) {
        const categories = document.createElement('li');
        categories.className = 'header-ai-categories';
        labels.forEach((label) => {
          const link = label.querySelector('a');
          const category = link || document.createElement('span');
          if (!link) category.textContent = label.textContent;
          categories.append(category);
          label.remove();
        });
        panel.prepend(categories);
      }
      decorateAiPreviews(panel, featured);
    }
    disclosures.push({ button, panel });

    panel.querySelectorAll(':scope > li > ul > li ul ul').forEach((list, groupIndex) => {
      const group = list.parentElement;
      if (group.matches('details')) return;
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = [...group.childNodes]
        .filter((node) => node !== list).map((node) => node.textContent.trim()).join(' ').trim();
      if (!summary.textContent) return;
      details.open = groupIndex === 0;
      details.append(summary, list);
      group.replaceChildren(details);
    });

    function setDisclosure(open) {
      closeDisclosures(button);
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    }

    button.addEventListener('click', () => setDisclosure(panel.hidden));
    button.addEventListener('pointerenter', (event) => {
      if (!mobile.matches && event.pointerType === 'mouse') setDisclosure(true);
    });
  });

  row.addEventListener('pointerleave', (event) => {
    if (!mobile.matches && event.pointerType === 'mouse') {
      const focused = disclosures.find(({ panel }) => panel.contains(document.activeElement));
      closeDisclosures(focused?.button);
    }
  });
  toggle.addEventListener('click', () => setDrawer(links.hidden));
  mobile.addEventListener('change', () => setDrawer(false));
  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const active = disclosures.find(({ panel }) => !panel.hidden);
    if (active) {
      closeDisclosures();
      active.button.focus();
    } else if (mobile.matches && !links.hidden) {
      setDrawer(false);
      toggle.focus();
    } else return;
    event.stopPropagation();
  });
  nav.addEventListener('focusout', (event) => {
    if (!nav.contains(event.relatedTarget)) setDrawer(false);
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target)) setDrawer(false);
  });
  setDrawer(false);
}
