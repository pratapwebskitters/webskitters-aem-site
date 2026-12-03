/* eslint-env node */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';

const origin = 'https://www.webskitters.com';
const site = 'pratapwebskitters/webskitters-aem-site';
const source = `https://admin.da.live/source/${site}`;
const write = process.argv.includes('--write');
const token = write ? process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token : '';
const headers = { Authorization: `Bearer ${token}` };
const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const clean = (value) => value.replace(/\s+/g, ' ').trim();
const pathOf = (value) => {
  const url = URL.parse(value || '', origin);
  return url?.hostname.replace(/^www\./, '') === 'webskitters.com'
    ? url.pathname.replace(/\/$/, '') : '';
};
const metadata = (fields, name = 'metadata') => `<div class="${name}">${Object.entries(fields)
  .map(([key, value]) => `<div><div>${key}</div><div>${escape(value)}</div></div>`).join('')}</div>`;
const page = (html) => `<body><header></header><main>${html}</main><footer></footer></body>`;
const contact = '<div><div class="fragment"><div><div><a href="/fragments/contact-form">/fragments/contact-form</a></div></div></div></div>';
const heroPath = '/wp-content/themes/webskitters/images/newsevent-banner.webp';

async function request(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
  if (!response.ok) throw new Error(`${response.status} ${url} ${response.headers.get('x-error') || ''}`);
  return response;
}

async function upload(path, data, type) {
  const body = new FormData();
  body.set('data', new Blob([data], { type }), path.split('/').at(-1));
  await request(source + path, { method: 'PUT', headers, body });
}

const media = new Map();
function getImage(node) {
  if (!node) return '';
  return ['data-lazy-src', 'data-src', 'src'].map((key) => URL.parse(node.attribs[key] || '', origin))
    .find((url) => pathOf(url?.href)?.startsWith('/wp-content/uploads/'))?.href || '';
}

async function image(url) {
  if (!url || !write) return url;
  if (!media.has(url)) {
    media.set(url, (async () => {
      const original = url.replace(/-\d+x\d+(?=\.[a-z]+(?:\?|$))/i, '');
      let response = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (response.status === 404 && original !== url) {
        response = await fetch(original, { signal: AbortSignal.timeout(45000) });
      }
      if (response.status === 404) {
        console.warn(`Source image missing: ${url}`);
        return '';
      }
      if (!response.ok) throw new Error(`Image request failed ${response.status}: ${url}`);
      const type = response.headers.get('content-type')?.split(';')[0];
      const extension = {
        'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
      }[type];
      if (!extension) throw new Error(`Unsupported image type ${type}: ${url}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
      const path = `/media/events/${hash}.${extension}`;
      const existing = await fetch(source + path, { headers });
      if (existing.status === 404) await upload(path, bytes, type);
      else if (!existing.ok) throw new Error(`DA media check ${existing.status}: ${path}`);
      return `https://content.da.live/${site}${path}`;
    })());
  }
  return media.get(url);
}

const picture = (src, alt) => (src ? `<p><img src="${escape(src)}" alt="${escape(alt)}"></p>` : '');

async function importEvent(path) {
  const $ = load(await (await request(origin + path)).text());
  const article = $('.single-blog-article').first();
  const title = clean(article.find('h1').first().text());
  const body = article.find('.entry-content').first();
  if (!title || !body.text().trim()) throw new Error(`Event content missing: ${path}`);
  const portrait = article.find('.entry-header img.wp-post-image, .entry-header picture img').first();
  const originalCover = getImage(portrait[0]) || $('meta[property="og:image"]').attr('content');
  const cover = await image(originalCover);
  const description = clean($('meta[name="description"]').attr('content') || body.children('p').first().text());
  const displayedDate = clean(article.find('.entry-header li').first().text());
  const rawDate = new Date(displayedDate ? `${displayedDate} UTC`
    : $('meta[property="article:published_time"]').attr('content'));
  const date = Number.isNaN(rawDate.valueOf()) ? '' : rawDate.toISOString().slice(0, 10);
  const category = $('meta[property="article:section"]').attr('content') || 'Events';
  body.find('script, style, iframe, form, input, button, object, embed, svg, noscript, video, audio, link').remove();
  await Promise.all(body.find('img').get().map(async (node) => {
    const url = await image(getImage(node));
    if (!url) $(node).remove();
    else {
      const attributes = { src: url, alt: node.attribs.alt || '' };
      $(node).replaceWith($('<img>').attr(attributes));
    }
  }));
  body.find('picture, figure').each((_, node) => {
    $(node).find('source').remove();
  });
  body.find('*').each((_, node) => {
    Object.keys(node.attribs).filter((key) => !['href', 'id', 'src', 'alt', 'colspan', 'rowspan'].includes(key))
      .forEach((key) => $(node).removeAttr(key));
    if (node.name !== 'a') return;
    const href = $(node).attr('href');
    const url = URL.parse(href || '', origin + path);
    if (href?.startsWith('#')) return;
    if (!url || !['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) $(node).removeAttr('href');
    else if (/^\/event\//.test(pathOf(url.href))) $(node).attr('href', url.pathname + url.hash);
    else $(node).attr('href', url.href);
  });
  body.children('p').each((_, node) => {
    if (/^[“"]/.test($(node).text().trim())) $(node).wrap('<blockquote></blockquote>');
  });
  const fields = {
    Title: title, Description: description, Image: cover, Date: date, Category: category,
  };
  const html = page(`<div>${picture(cover, portrait.attr('alt') || title)}<h1>${escape(title)}</h1></div><div>${body.html()}</div>${contact}<div>${metadata(fields)}</div>`);
  await writeFile(`content${path}.html`, html);
  if (write) await upload(`${path}.html`, html, 'text/html');
  return {
    path, title, description, image: originalCover, date, category, lastModified: $('meta[property="article:modified_time"]').attr('content') || '',
  };
}

const $ = load(await (await request(`${origin}/our-events`)).text());
const sitemap = load(await (await request(`${origin}/event-sitemap.xml`)).text(), { xmlMode: true });
const paths = [...new Set([
  ...sitemap('url > loc').map((_, node) => pathOf(sitemap(node).text().trim())).get(),
  ...$('a[href*="/event/"]').map((_, node) => pathOf(node.attribs.href)).get(),
])].filter((path) => /^\/event\/[\w-]+$/.test(path));
if (!paths.length) throw new Error('No published events discovered');
console.log(`Discovered ${paths.length} events`);
await mkdir('content/event', { recursive: true });
const events = [];
for (let offset = 0; offset < paths.length; offset += 5) {
  const batch = await Promise.all(paths.slice(offset, offset + 5).map(importEvent));
  events.push(...batch);
  console.log(`Imported ${events.length}/${paths.length}`);
}
events.sort((a, b) => b.date.localeCompare(a.date));
const featured = events.find((event) => /we turn 15/i.test(event.title));
const banner = await image(new URL(heroPath, origin).href);
const intro = clean($('h1').first().next().text());
const highlights = clean($('h2').first().next().text());
const hub = page(`<div><h1>News &amp; <em>Events</em></h1><p>${escape(intro)}</p><div class="section-metadata"><div><div>Style</div><div>events-hero</div></div><div><div>Background</div><div>${picture(banner, '')}</div></div></div></div>
<div><h2>Webskitters’ <em>Event Highlights</em></h2><p>${escape(highlights)}</p><div class="events-list">${featured ? `<div><div><a href="${featured.path}">${escape(featured.title)}</a></div></div>` : ''}</div>${metadata({ Style: 'events-highlight' }, 'section-metadata')}</div>${contact}
<div>${metadata({ Title: 'News & Events', Description: intro, Image: banner })}</div>`);
await writeFile('content/our-events.html', hub);
await writeFile('blocks/events-list/preview-index.json', `${JSON.stringify({ total: events.length, data: events }, null, 2)}\n`);
if (write) await upload('/our-events.html', hub, 'text/html');
