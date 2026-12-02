export function element(tag, className, copy) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (copy) node.textContent = copy;
  return node;
}

export function blogCard(post, featured = false) {
  const article = element('article', featured ? 'blog-featured' : 'blog-card');
  if (post.image) {
    const image = element('img');
    image.src = new URL(post.image, new URL(post.path, window.location.origin)).href;
    image.alt = '';
    image.loading = 'lazy';
    article.append(image);
  }
  const copy = element('div', 'blog-card-copy');
  const heading = element(featured ? 'h2' : 'h3');
  const title = post.title.replace(/\s+[–—|]\s+Webskitters$/i, '');
  const link = element('a', '', title);
  link.href = post.path;
  heading.append(link);
  const date = new Date(post.date);
  const label = Number.isNaN(date.valueOf()) ? '' : date.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
  copy.append(
    element('p', 'blog-category', featured ? 'Featured Blog' : post.category),
    heading,
    element('p', 'blog-byline', [post.author, label].filter(Boolean).join(' · ')),
    element('p', 'blog-description', post.description),
  );
  const more = element('a', 'blog-read', 'Read More ↗');
  more.href = post.path;
  more.setAttribute('aria-label', `Read more about ${title}`);
  copy.append(more);
  article.append(copy);
  return article;
}

async function getPosts(endpoint) {
  const records = [];
  let offset = 0;
  let total = 1;
  while (offset < total) {
    const url = new URL(endpoint);
    if (offset) url.searchParams.set('offset', offset);
    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(url);
    if (!response.ok) throw new Error('Blog index unavailable');
    // eslint-disable-next-line no-await-in-loop
    const payload = await response.json();
    const { data } = payload;
    total = Number(payload.total) || data.length;
    records.push(...data);
    offset += data.length;
    if (!data.length) break;
  }
  return records.filter((row) => /^\/blog\/(?!index(?:\/|$))[\w-]+\/?$/.test(row.path) && row.title)
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

export function categorySlug(category) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function getBlogPosts(endpoint = '/query-index.json') {
  const index = new URL(endpoint, window.location.origin);
  const preview = /(?:\.aem\.page|localhost)$/.test(window.location.hostname);
  if (!preview) return getPosts(index);
  return getPosts(index).catch(() => []).then((posts) => (
    posts.length ? posts : getPosts(new URL('/blog/preview-index.json', index))
  ));
}
