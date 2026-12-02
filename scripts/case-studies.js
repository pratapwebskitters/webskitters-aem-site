import { element } from './blog-feed.js';

export async function getCaseStudies(endpoint = '/case-studies-index.json') {
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error('Case studies index unavailable');
  const { data } = await response.json();
  return data.filter(({ path, title }) => /^\/case-study\/[\w-]+$/.test(path) && title);
}

export function caseCategories(study) {
  return (study.category || '').split('|').map((name) => name.trim()).filter(Boolean);
}

function media(value, path, className) {
  const url = URL.parse(value, new URL(path, window.location.origin));
  if (!url || !['https:', 'http:'].includes(url.protocol)) return null;
  const image = element('img', className);
  image.src = url.href;
  image.alt = '';
  image.loading = 'lazy';
  return image;
}

export function caseCard(study) {
  const article = element('article', 'case-card');
  const artwork = element('a', 'case-card-art');
  artwork.href = study.path;
  artwork.setAttribute('aria-label', study.title);
  const cover = study.image && media(study.image, study.path, 'case-card-cover');
  const logo = study.clientLogo && media(study.clientLogo, study.path, 'case-card-logo');
  if (cover) artwork.append(cover);
  if (logo) artwork.append(logo);
  const copy = element('div', 'case-card-copy');
  const heading = element('h3');
  const link = element('a', '', study.title);
  link.href = study.path;
  heading.append(link);
  copy.append(heading);
  if (study.description) copy.append(element('p', 'case-card-description', study.description));
  const stats = element('ul', 'case-card-metrics');
  (study.metrics || '').split('|').filter(Boolean).slice(0, 3).forEach((metric) => {
    const item = element('li');
    const [value, ...label] = metric.trim().split(/\s+/);
    item.append(element('strong', '', value), element('span', '', label.join(' ')));
    stats.append(item);
  });
  if (stats.children.length) copy.append(stats);
  const cta = element('a', 'case-card-link', 'View Case Study ↗');
  cta.href = study.path;
  cta.setAttribute('aria-label', `View case study: ${study.title}`);
  copy.append(cta);
  article.append(artwork, copy);
  return article;
}
