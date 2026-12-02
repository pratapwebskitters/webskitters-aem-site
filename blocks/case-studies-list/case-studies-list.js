import { element } from '../../scripts/blog-feed.js';
import { caseCard, caseCategories, getCaseStudies } from '../../scripts/case-studies.js';

function decorateRelated(block, studies) {
  const current = window.location.pathname.replace(/\/$/, '');
  const rest = studies.filter((study) => study.path !== current);
  if (!rest.length) return;
  const heading = element('h2', '', 'More ');
  heading.append(element('span', 'case-related-accent', 'Case Studies'));
  const controls = element('div', 'case-related-controls');
  const track = element('div', 'case-related-track');
  track.setAttribute('aria-label', 'More case studies');
  track.tabIndex = 0;
  track.append(...rest.map(caseCard));
  [-1, 1].forEach((direction) => {
    const button = element('button', '', direction < 0 ? '‹' : '›');
    button.type = 'button';
    button.setAttribute('aria-label', direction < 0 ? 'Previous case study' : 'Next case study');
    button.addEventListener('click', () => {
      const distance = track.firstElementChild.getBoundingClientRect().width + 24;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: distance * direction, behavior: reduce ? 'instant' : 'smooth' });
    });
    controls.append(button);
  });
  const header = element('div', 'case-related-heading');
  header.append(heading, controls);
  block.replaceChildren(header, track);
}

export default function decorate(block) {
  const endpoint = block.querySelector('a[href$=".json"]')?.href;
  const heading = block.querySelector('h2')?.closest('div');
  const related = block.classList.contains('related');
  const status = element('p', 'case-list-status', 'Loading case studies…');
  status.setAttribute('role', 'status');
  block.replaceChildren(...(heading ? [heading, status] : [status]));
  block.id ||= related ? 'more-case-studies' : 'portfolio';
  getCaseStudies(endpoint).then((studies) => {
    if (!studies.length) {
      status.textContent = 'No case studies are available yet.';
      return;
    }
    if (related) {
      decorateRelated(block, studies);
      return;
    }
    const count = 8;
    let visible = count;
    let selected = '';
    const tabs = element('div', 'case-list-tabs');
    tabs.setAttribute('aria-label', 'Filter by category');
    const grid = element('div', 'case-list-grid');
    const more = element('button', 'button primary case-list-more', 'Load More');
    more.type = 'button';
    const categories = [...new Set(studies.flatMap(caseCategories))].sort();
    const render = () => {
      const matches = selected
        ? studies.filter((study) => caseCategories(study).includes(selected))
        : studies;
      grid.replaceChildren(...matches.slice(0, visible).map(caseCard));
      more.hidden = visible >= matches.length;
      status.textContent = `${matches.length} case studies`;
    };
    ['', ...categories].forEach((category) => {
      const tab = element('button', '', category || 'All');
      tab.type = 'button';
      tab.setAttribute('aria-pressed', String(!category));
      tab.addEventListener('click', () => {
        selected = category;
        visible = count;
        [...tabs.children].forEach((item) => item.setAttribute('aria-pressed', String(item === tab)));
        render();
      });
      tabs.append(tab);
    });
    more.addEventListener('click', () => {
      visible += count;
      render();
    });
    block.append(tabs, grid, more);
    render();
  }).catch(() => {
    status.textContent = 'Case studies could not be loaded. Please try again later.';
  });
}
