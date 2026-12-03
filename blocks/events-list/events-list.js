import { element } from '../../scripts/blog-feed.js';

async function getEvents(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) return [];
    const { data } = await response.json();
    return data?.filter((event) => /^\/event\/[\w-]+\/?$/.test(event.path) && event.title) || [];
  } catch {
    return [];
  }
}

function eventCard(event, featured = false) {
  const card = element('article', featured ? 'events-featured' : 'events-card');
  const link = element('a', 'events-card-link');
  link.href = event.path;
  const heading = element(featured ? 'h2' : 'h3', '', event.title);
  const copy = element('div', 'events-card-copy');
  if (event.image) {
    const image = element('img');
    image.src = new URL(event.image, new URL(event.path, window.location.origin)).href;
    image.alt = '';
    image.loading = 'lazy';
    link.append(image);
  }
  if (featured) {
    copy.append(element('span', 'events-featured-label', 'Featured Events'));
    const brand = event.title.match(/^(.*?)\s+(Technology Solutions)$/i);
    if (brand) {
      heading.replaceChildren(brand[1], element('br'), element('span', 'events-featured-title-accent', brand[2]));
    }
  }
  copy.append(heading);
  const date = new Date(event.date);
  if (!featured && !Number.isNaN(date.valueOf())) {
    const time = element('time', 'event-date', date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }));
    time.dateTime = date.toISOString();
    copy.append(time);
  }
  if (event.description) copy.append(element('p', '', event.description));
  link.append(copy);
  card.append(link);
  return card;
}

export default async function decorate(block) {
  const featuredPath = block.querySelector('a')?.pathname.replace(/\/$/, '');
  const indexed = await getEvents('/events-index.json');
  const events = indexed.length ? indexed : await getEvents('/blocks/events-list/preview-index.json');
  events.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!events.length) {
    block.replaceChildren(element('p', '', 'Events are temporarily unavailable.'));
    return;
  }
  const featured = events.find((event) => event.path.replace(/\/$/, '') === featuredPath) || events[0];
  const cards = events.filter((event) => event !== featured);
  const grid = element('div', 'events-grid');
  const more = element('button', 'button primary events-more', 'Load More');
  more.type = 'button';
  let shown = 0;
  function showNext(restoreFocus = false) {
    const next = cards.slice(shown, shown + 6).map((event) => eventCard(event));
    grid.append(...next);
    shown += next.length;
    more.hidden = shown >= cards.length;
    if (restoreFocus) next[0]?.querySelector('a').focus();
  }
  more.addEventListener('click', () => showNext(true));
  block.replaceChildren(eventCard(featured, true), grid, more);
  showNext();
}
