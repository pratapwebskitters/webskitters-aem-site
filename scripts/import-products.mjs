/* eslint-env node */
/* eslint-disable no-console -- report import progress on the command line */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { load } from 'cheerio';

const live = 'https://www.webskitters.com';
const productAssets = '/wp-content/plugins/scenewyse-products/assets/';
const productPaths = [
  'scenewyse-ai-video-analytics',
  'deal-square-ai-powered-sales-crm',
  'knowriva-ai-conversation-solutions',
];
const assetRoot = '/products/assets/';
const seedFolder = process.env.PRODUCT_SOURCE_FOLDER;
const assets = new Map();

async function request(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw Error(`${response.status} ${url}`);
  return response;
}

function localAsset(value, base = live) {
  const url = URL.parse(value, base);
  if (!url || url.origin !== live || !url.pathname.startsWith(productAssets)) return '';
  const relative = url.pathname.slice(productAssets.length);
  if (!/^[\w./-]+\.(?:png|jpe?g|webp|svg|gif|woff2?)$/i.test(relative)) return '';
  assets.set(relative, url.href);
  return assetRoot + relative;
}

async function importProduct(slug) {
  const url = `${live}/products/${slug}`;
  const html = seedFolder ? await readFile(`${seedFolder}/${slug}.html`, 'utf8') : await (await request(url)).text();
  const $ = load(html);
  const product = $('main').first();
  if (!product.attr('id')?.endsWith('-product') || !product.find('h1').length) throw Error(`Product body missing for ${slug}`);
  product.find('script, style, noscript, iframe, object, embed, foreignObject, link, meta, base').remove();
  product.find('img').each((_, node) => {
    const img = $(node);
    const source = ['data-lazy-src', 'data-src', 'src'].find((attribute) => (
      img.attr(attribute) && !img.attr(attribute).startsWith('data:')
    ));
    const file = source && localAsset(img.attr(source), url);
    if (file) img.attr('src', file);
    else img.removeAttr('src');
    img.removeAttr('srcset').removeAttr('sizes').removeAttr('data-lazy-src').removeAttr('data-src')
      .removeAttr('data-lazy-srcset')
      .removeAttr('data-lazy-sizes');
  });
  product.find('source').remove();
  product.find('*').each((_, node) => {
    Object.entries(node.attribs || {}).forEach(([key, value]) => {
      if (/^on/i.test(key) || ['srcdoc', 'formaction', 'ping', 'background'].includes(key)
        || (key === 'style' && !/^height:\s*\d+%$/.test(value))) $(node).removeAttr(key);
      if ((key === 'src' || key === 'poster') && !value.startsWith(assetRoot)) $(node).removeAttr(key);
      if (!['href', 'xlink:href'].includes(key) || value.startsWith('#')) return;
      const link = URL.parse(value, url);
      if (!link || !['https:', 'http:', 'mailto:', 'tel:'].includes(link.protocol)
        || node.name.toLowerCase() === 'use') $(node).removeAttr(key);
      else $(node).attr(key, link.href);
    });
  });
  product.find('form input[type="hidden"], form .gform_validation_container, form [class*="honeypot"]').remove();
  product.find('form').removeAttr('action').removeAttr('target');
  product.find('form :is(input, textarea, select)').attr('disabled', '');
  const title = $('title').first().text().trim();
  const description = $('meta[name="description"]').attr('content') || '';
  await mkdir('products/assets/content', { recursive: true });
  await mkdir('content/products', { recursive: true });
  await writeFile(`products/assets/content/${slug}.json`, `${JSON.stringify({ markup: $.html(product), url })}\n`);
  const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  await writeFile(`content/products/${slug}.html`, `<body><header></header><main><div><div class="product-landing"><div><div><a href="/products/assets/content/${slug}.json">${escape(title)}</a></div></div></div></div><div><div class="metadata"><div><div>Title</div><div>${escape(title)}</div></div><div><div>Description</div><div>${escape(description)}</div></div></div></div></main><footer></footer></body>\n`);
  console.log('Imported', slug);
}

await Promise.all(productPaths.map(importProduct));
const stylesheet = seedFolder ? await readFile(`${seedFolder}/product.css`, 'utf8')
  : await (await request(`${live + productAssets}product.css`)).text();
const css = stylesheet.replace(/body\.(\w+-product-page)/g, '.product-page.$1').replace(/url\(([^)]+)\)/g, (match, value) => {
  const url = localAsset(value.trim().replace(/^['"]|['"]$/g, ''), live + productAssets);
  return url ? `url("${url}")` : 'none';
});
if (/@import|expression\s*\(/i.test(css)) throw Error('Unexpected external CSS dependency');
await writeFile('products/assets/reference.css', css.replace(/[ \t]+$/gm, ''));
['safety-checks.webp', 'face-recognition.webp', 'object.webp'].forEach((file) => {
  localAsset(`${live + productAssets}images/${file}`);
});
await Promise.all([...assets].map(async ([file, url]) => {
  const response = await request(url);
  if (!/^(image\/|font\/)/i.test(response.headers.get('content-type') || '')) throw Error(`Unexpected asset type for ${url}`);
  const path = `products/assets/${file}`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
}));
console.log('Downloaded', assets.size, 'product assets');
