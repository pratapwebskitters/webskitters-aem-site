/* eslint-env node */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
/**
 * node scripts/import-blogs.mjs --limit 12 [--preview] [--update]
 * DA_TOKEN or .hlx/.da-token.json supplies the Adobe session.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { load } from 'cheerio';

const site = 'pratapwebskitters/webskitters-aem-site';
const origin = 'https://www.webskitters.com';
const da = `https://admin.da.live/source/${site}`;
const content = `https://content.da.live/${site}`;
const admin = `https://admin.hlx.page/preview/${site}/main`;
const previewOrigin = 'https://main--webskitters-aem-site--pratapwebskitters.aem.page';
const { values: args } = parseArgs({
  options: {
    limit: { type: 'string', default: '12' },
    preview: { type: 'boolean' },
    update: { type: 'boolean' },
  },
});
const limit = Number(args.limit);
if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('--limit must be a positive integer');

const token = args.preview && (process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token);
const headers = { Authorization: `Bearer ${token}` };
const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
const slug = (url) => new URL(url, origin).pathname.split('/').filter(Boolean).pop();

async function request(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}: ${response.headers.get('x-error') || response.statusText}`);
  }
  return response;
}

async function put(path, bytes, type) {
  const form = new FormData();
  form.set('data', new Blob([bytes], { type }), path.split('/').pop());
  await request(da + path, { method: 'PUT', headers, body: form });
}

const imageTypes = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'],
  ['image/gif', 'gif'], ['image/avif', 'avif'],
]);
const uploads = new Map();
function assetURL(value) {
  const url = new URL(value, origin);
  return url.protocol === 'https:' && /^(www\.)?webskitters\.com$/.test(url.hostname)
    && url.pathname.startsWith('/wp-content/uploads/') ? url.href : '';
}

async function media(value) {
  const url = value && assetURL(value);
  if (!url || !args.preview) return url || '';
  if (!uploads.has(url)) {
    uploads.set(url, (async () => {
      const response = await request(url);
      const type = response.headers.get('content-type')?.split(';')[0];
      const ext = imageTypes.get(type);
      if (!ext) throw new Error(`Unsupported image type ${type}: ${url}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const name = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
      const path = `/media/blog/${name}.${ext}`;
      const existing = await fetch(da + path, { headers });
      if (existing.status === 404) await put(path, bytes, type);
      else if (!existing.ok) throw new Error(`DA media status ${existing.status}: ${path}`);
      return content + path;
    })());
  }
  return uploads.get(url);
}

const tags = new Set('p h2 h3 h4 h5 h6 ul ol li blockquote pre code a img figure figcaption strong em b i s del sub sup table thead tbody tfoot tr th td hr br dl dt dd'.split(' '));

async function cleanArticle($, article, articleURL, knownPosts) {
  article.find('script,style,iframe,form,button,noscript,svg,object,embed,template,.blog-details-share-wrap').remove();
  await Promise.all(article.find('img').toArray().map(async (node) => {
    const image = $(node);
    const original = ['data-lazy-src', 'data-src', 'src'].map((key) => image.attr(key))
      .find((value) => value && assetURL(value));
    if (original) image.attr('src', await media(original));
    else image.remove();
  }));
  article.find('*').each((_, node) => {
    const element = $(node);
    const { name, attribs } = node;
    if (!tags.has(name)) {
      const children = element.contents();
      element.replaceWith(children);
      return;
    }
    const {
      href, src, alt, colspan, rowspan, id,
    } = attribs;
    Object.keys(attribs).forEach((key) => element.removeAttr(key));
    if (id) element.attr('id', id);
    if (name === 'img') element.attr({ src, alt: alt || '' });
    if (name === 'a' && href) {
      const url = new URL(href, articleURL);
      if (href.startsWith('#')) element.attr('href', href);
      else if (['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) {
        const internal = url.origin === origin && knownPosts.has(slug(url));
        element.attr('href', internal ? `/blog/${slug(url)}${url.hash}` : url.href);
      }
    }
    if (['td', 'th'].includes(name)) {
      if (/^\d+$/.test(colspan)) element.attr('colspan', colspan);
      if (/^\d+$/.test(rowspan)) element.attr('rowspan', rowspan);
    }
  });
  article.find('table').each((_, table) => {
    const block = $('<div class="blog-data-table"></div>');
    $(table).find('tr').each((rowIndex, row) => {
      const entry = $('<div></div>');
      $(row).children('td, th').each((cellIndex, cell) => {
        entry.append($('<div></div>').append($(cell).contents()));
      });
      block.append(entry);
    });
    $(table).replaceWith(block);
  });
  return article.html();
}

const metadata = (values) => `<div class="metadata">${Object.entries(values)
  .map(([key, value]) => `<div><div>${escape(key)}</div><div>${escape(value)}</div></div>`).join('')}</div>`;
const document = (body) => `<body><header></header><main>${body}</main><footer></footer></body>\n`;

async function getPost(url, knownPosts) {
  const $ = load(await (await request(url)).text());
  const article = $('.single-blog-article .entry-content').first();
  const meta = (key) => $('meta').filter((_, node) => {
    const tag = $(node);
    return [tag.attr('name'), tag.attr('property')].includes(key);
  }).first().attr('content') || '';
  const title = meta('og:title');
  if (!title || !article.length) throw new Error(`No article content found: ${url}`);
  const path = `/blog/${slug(url)}`;
  const date = meta('article:published_time');
  const lastModified = meta('article:modified_time') || date;
  const categories = ($('.single-blog-article').attr('class') || '').match(/\bcategory-[\w-]+/g) || [];
  const rawCategory = categories.find((category) => category !== 'category-news') || categories[0];
  const category = (rawCategory || 'category-insights').slice(9).replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  const author = meta('author');
  const description = meta('description') || meta('og:description');
  const [image, body] = await Promise.all([
    media(meta('og:image')), cleanArticle($, article, url, knownPosts),
  ]);
  const hero = image ? `<p><img src="${escape(image)}" alt=""></p>` : '';
  const fields = {
    Title: title,
    Description: description,
    Image: image,
    Category: category,
    Author: author,
    Date: date,
    'Publication Date': date,
  };
  const html = document(`<div><h1>${escape(title)}</h1>${hero}${metadata(fields)}</div><div>${body}</div>`);
  return {
    path, title, description, image, category, author, date, lastModified, html,
  };
}

async function save(path, bytes, type) {
  const filename = path.endsWith('.json') ? path : `${path}.html`;
  await writeFile(`content${filename}`, bytes);
  if (!args.preview) return;
  const existing = await fetch(da + filename, { headers });
  if (existing.status === 404 || (existing.ok && args.update)) await put(filename, bytes, type);
  else if (!existing.ok) throw new Error(`DA source status ${existing.status}: ${filename}`);
  else throw new Error(`DA source already exists: ${filename}. Use --update to replace it.`);
  await request(admin + path, { method: 'POST', headers });
}

async function run() {
  const $ = load(await (await request(`${origin}/blog`)).text());
  const featured = $('.featured-blog-figure a').first().attr('href');
  const listed = $('#post-container .each-popular-col').map((_, el) => $(el).find('a').first().attr('href')).get();
  const urls = [...new Set([featured, ...listed].filter(Boolean))].slice(0, limit);
  if (!urls.length || urls.length < limit) throw new Error(`The source listing contains only ${urls.length} posts`);
  const postSlugs = new Set(urls.map(slug));
  await mkdir('content/blog', { recursive: true });
  const records = [];
  // Keep Adobe API write and image traffic bounded per article.
  // eslint-disable-next-line no-restricted-syntax
  for (const url of urls) {
    // eslint-disable-next-line no-await-in-loop
    const { html, ...post } = await getPost(url, postSlugs);
    // eslint-disable-next-line no-await-in-loop
    await save(post.path, html, 'text/html');
    if (args.preview && post.image) {
      // eslint-disable-next-line no-await-in-loop
      const rendered = load(await (await request(`${previewOrigin}${post.path}.plain.html`)).text());
      const image = rendered('img').first().attr('src');
      if (!image || image === 'about:error') throw new Error(`AEM could not render the post image: ${post.path}`);
      post.image = new URL(image, previewOrigin + post.path).pathname;
    }
    records.push(post);
    // eslint-disable-next-line no-console
    console.log(`Imported ${post.path}`);
  }
  const banner = await media($('.blog-banner-wrapper .inner-bnr-img img').attr('src'));
  const hub = document(`
<div><div class="ux-design banner"><div><div><h1>Our <em>Blogs</em></h1><p>Stay in the loop about all the emerging trends and innovative strategies in the world of technology. Explore deep insights and the latest breakthroughs to embrace the digital future.</p><p><strong><a href="#latest-posts">Explore Our Blogs</a></strong></p></div><div><p><img src="${escape(banner)}" alt=""></p></div></div></div>${metadata({ Title: 'Our Blogs | Webskitters' })}</div>
<div><div class="blog-list"><div><div><a href="/query-index.json">Blog index</a></div></div><div><div><a href="${escape(records[0].path)}">Featured blog</a></div></div></div></div>
<div><div class="fragment"><div><div><a href="/fragments/contact-form">/fragments/contact-form</a></div></div></div></div>`);
  await save('/blog/index', hub, 'text/html');
  const data = {
    ':type': 'sheet', ':sheetname': 'data', total: records.length, offset: 0, limit: records.length, data: records,
  };
  await save('/blog/preview-index.json', JSON.stringify(data, null, 2), 'application/json');
}

await run();
