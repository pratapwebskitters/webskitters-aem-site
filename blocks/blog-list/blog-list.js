import {
  blogCard, categorySlug, element, getBlogPosts,
} from '../../scripts/blog-feed.js';

export default function decorate(block) {
  const endpoint = block.querySelector('a[href$=".json"]')?.href;
  if (!endpoint) return;
  const featuredPath = [...block.querySelectorAll('a[href]')].find((link) => link.href !== endpoint)?.pathname;
  block.id ||= 'latest-posts';
  const status = element('p', 'blog-status', 'Loading articles…');
  status.setAttribute('role', 'status');
  block.replaceChildren(status);

  getBlogPosts(endpoint).then((posts) => {
    if (!posts.length) {
      status.textContent = 'No articles are available yet.';
      return;
    }
    const featured = posts.find((post) => post.path === featuredPath) || posts[0];
    const controls = element('div', 'blog-controls');
    const search = element('input');
    search.type = 'search';
    search.placeholder = 'Search blogs';
    search.setAttribute('aria-label', 'Search blogs');
    const filters = element('div', 'blog-filters');
    const grid = element('div', 'blog-grid');
    const button = element('button', 'button primary blog-more', 'Load More');
    button.type = 'button';
    const categories = [...new Set(posts.map((post) => post.category).filter(Boolean))].sort();
    const selected = new URLSearchParams(window.location.search).get('category');
    let category = categories.find((value) => categorySlug(value) === selected) || '';
    const pageSize = 9;
    let count = pageSize;
    const render = () => {
      const query = search.value.trim().toLowerCase();
      const matches = posts.filter((post) => (!category || post.category === category)
        && (!query || [post.title, post.description, post.author, post.category].join(' ').toLowerCase().includes(query)));
      grid.replaceChildren(...matches.slice(0, count).map((post) => blogCard(post)));
      button.hidden = count >= matches.length;
      status.textContent = matches.length ? '' : 'No articles match your search.';
    };
    ['', ...categories].forEach((value) => {
      const filter = element('button', '', value || 'All');
      filter.type = 'button';
      filter.setAttribute('aria-pressed', String(value === category));
      filter.addEventListener('click', () => {
        category = value;
        count = pageSize;
        [...filters.children].forEach((item) => item.setAttribute('aria-pressed', String(item === filter)));
        render();
      });
      filters.append(filter);
    });
    search.addEventListener('input', () => {
      count = pageSize;
      render();
    });
    button.addEventListener('click', () => {
      count += pageSize;
      render();
    });
    controls.append(filters, search);
    status.textContent = '';
    block.replaceChildren(blogCard(featured, true), controls, grid, status, button);
    render();
  })
    .catch(() => {
      status.textContent = 'Articles could not be loaded. Please try again later.';
    });
}
