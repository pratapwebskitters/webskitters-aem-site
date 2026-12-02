/* eslint-env node */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
/**
 * node scripts/import-blogs.mjs [--limit 12] [--dry-run] [--update] [--resume]
 * DA_TOKEN or .hlx/.da-token.json supplies the Adobe session.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import bmp from 'bmp-js';
import { load } from 'cheerio';
import { PNG } from 'pngjs';

const site = 'pratapwebskitters/webskitters-aem-site';
const origin = 'https://www.webskitters.com';
const da = `https://admin.da.live/source/${site}`;
const content = `https://content.da.live/${site}`;
const admin = `https://admin.hlx.page/preview/${site}/main`;
const { values: args } = parseArgs({
  options: {
    limit: { type: 'string' },
    'dry-run': { type: 'boolean' },
    preview: { type: 'boolean' },
    resume: { type: 'boolean' },
    update: { type: 'boolean' },
  },
});
const limit = args.limit === undefined ? Infinity : Number(args.limit);
if (args.limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error('--limit must be a positive integer');

const persist = !args['dry-run'];
const token = persist && (process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token);
const headers = { Authorization: `Bearer ${token}` };
const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
const slug = (url) => new URL(url, origin).pathname.split('/').filter(Boolean).pop();

async function request(url, options) {
  let response;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
      if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 3) break;
    } catch (error) {
      if (attempt === 3) throw error;
    }
    // eslint-disable-next-line no-await-in-loop, no-promise-executor-return
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
  }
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
  const url = URL.parse(value, origin);
  if (!url) return '';
  return url.protocol === 'https:' && /^(www\.)?webskitters\.com$/.test(url.hostname)
    && url.pathname.startsWith('/wp-content/uploads/')
    && !/\/image-placeholder\.svg$/i.test(url.pathname) ? url.href : '';
}

function convertBitmap(bytes) {
  const pixels = Math.abs(bytes.readInt32LE(18) * bytes.readInt32LE(22));
  if (!pixels || pixels > 24000000) throw new Error('Unsupported BMP dimensions');
  const { width, height, data } = bmp.decode(bytes);
  for (let i = 0; i < data.length; i += 4) {
    const blue = data[i + 1];
    const green = data[i + 2];
    data[i] = data[i + 3];
    data[i + 1] = green;
    data[i + 2] = blue;
    data[i + 3] = 255;
  }
  return PNG.sync.write({ width, height, data });
}

async function media(value) {
  const url = value && assetURL(value);
  if (!url || !persist) return url || '';
  if (!uploads.has(url)) {
    uploads.set(url, (async () => {
      const response = await request(url);
      const format = response.headers.get('content-type')?.split(';')[0];
      const bitmap = ['image/bmp', 'image/x-ms-bmp'].includes(format);
      const type = bitmap ? 'image/png' : format;
      const ext = imageTypes.get(type);
      if (!ext) throw new Error(`Unsupported image type ${type}: ${url}`);
      const raw = Buffer.from(await response.arrayBuffer());
      const bytes = bitmap ? convertBitmap(raw) : raw;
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
      const url = URL.parse(href, articleURL);
      if (!url) return;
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
  const heading = $('.single-blog-article h1').first().text().trim() || title;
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
    Robots: meta('robots'),
  };
  const html = document(`<div><h1>${escape(heading)}</h1>${hero}${metadata(fields)}</div><div>${body}</div>`);
  return {
    path, title, description, image, category, author, date, lastModified, html,
  };
}

async function archivePosts() {
  const $ = load(await (await request(`${origin}/blog`)).text());
  const cards = (page) => page('.each-popular-col').map((_, node) => page(node).find('a').first().attr('href')).get();
  const urls = [$('.featured-blog-figure a').first().attr('href'), ...cards($)].filter(Boolean);
  const control = $('#load-more');
  const lastPage = Number(control.attr('data-max') || 1);
  if (!urls.length || !Number.isSafeInteger(lastPage)) throw new Error('Unexpected WordPress archive markup');
  for (let first = 2; first <= lastPage; first += 6) {
    const length = Math.min(6, lastPage - first + 1);
    // eslint-disable-next-line no-await-in-loop
    const pages = await Promise.all(Array.from({ length }, async (_, i) => {
      const body = new URLSearchParams({
        action: 'load_more_blog_posts',
        page: first + i,
        initial: control.attr('data-initial'),
        load_more: control.attr('data-loadmore'),
        featured: control.attr('data-featured'),
      });
      const response = await request(`${origin}/wp-admin/admin-ajax.php`, { method: 'POST', body });
      const result = await response.json();
      if (!result.success) throw new Error(`WordPress archive page ${first + i} did not load`);
      return cards(load(result.data.html));
    }));
    urls.push(...pages.flat());
  }
  return urls;
}

async function getInventory() {
  const xml = { xmlMode: true };
  const index = load(await (await request(`${origin}/sitemap.xml`)).text(), xml);
  const sitemaps = index('sitemap > loc').map((_, node) => index(node).text().trim()).get()
    .filter((url) => /^https:\/\/www\.webskitters\.com\/post-sitemap\d*\.xml$/.test(url));
  if (!sitemaps.length) throw new Error('No WordPress post sitemap found');
  const groups = await Promise.all(sitemaps.map(async (url) => {
    const sitemap = load(await (await request(url)).text(), xml);
    return sitemap('url > loc').map((_, node) => sitemap(node).text().trim()).get();
  }));
  const archive = Number.isFinite(limit) ? [] : await archivePosts();
  const urls = [...new Set([...groups.flat(), ...archive].map((url) => {
    const path = new URL(url).pathname.replace(/\/$/, '');
    if (!/^\/[a-z0-9-]+$/i.test(path)) throw new Error(`Unsupported WordPress path: ${url}`);
    return origin + path;
  }))];
  if (!urls.length) throw new Error('The WordPress post inventory is empty');
  return urls;
}

async function importPost(url, knownPosts) {
  const path = `/blog/${slug(url)}`;
  const filename = `${path}.html`;
  if (persist) {
    const existing = await fetch(da + filename, { headers });
    if (!existing.ok && existing.status !== 404) throw new Error(`DA source ${existing.status}: ${path}`);
    if (!existing.ok || args.update) {
      const { html } = await getPost(url, knownPosts);
      await put(filename, html, 'text/html');
    }
    await request(admin + path, { method: 'POST', headers });
    return { source: new URL(url).pathname, path, skipped: existing.ok && !args.update };
  }
  const { html } = await getPost(url, knownPosts);
  await writeFile(`content${filename}`, html);
  return { source: new URL(url).pathname, path };
}

async function run() {
  const urls = await getInventory();
  const selected = urls.slice(0, limit);
  const knownPosts = new Set(urls.map(slug));
  await mkdir('content/blog', { recursive: true });
  const reportPath = 'content/blog/migration-results.json';
  const previous = args.resume && JSON.parse(await readFile(reportPath, 'utf8'));
  const completed = new Set((previous?.records || []).map((record) => origin + record.source));
  const selectedURLs = new Set(selected);
  const records = (previous?.records || [])
    .filter((record) => selectedURLs.has(origin + record.source));
  const pending = selected.filter((url) => !completed.has(url));
  const failures = [];
  let cursor = 0;
  // eslint-disable-next-line no-console
  console.log(`Migrating ${selected.length} of ${urls.length} WordPress sitemap posts`);
  const worker = async () => {
    while (cursor < pending.length) {
      const url = pending[cursor];
      cursor += 1;
      try {
        // eslint-disable-next-line no-await-in-loop
        const post = await importPost(url, knownPosts);
        records.push(post);
        // eslint-disable-next-line no-console
        console.log(`${post.skipped ? 'Existing' : 'Imported'} ${post.path} (${records.length}/${selected.length})`);
      } catch (error) {
        failures.push({ url, error: error.message });
        // eslint-disable-next-line no-console
        console.error(url, error.message);
      }
    }
  };
  const progress = () => writeFile(reportPath, JSON.stringify({
    total: selected.length, records, failures,
  }, null, 2));
  const timer = setInterval(() => { progress().catch(() => {}); }, 15000);
  try {
    await Promise.all(Array.from({ length: 10 }, worker));
  } finally {
    clearInterval(timer);
    await progress();
  }
  if (failures.length) process.exitCode = 1;
}

await run();
