/* eslint-env node */
/* eslint-disable no-console, no-await-in-loop, no-restricted-syntax, no-continue */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';

const origin = 'https://www.webskitters.com';
const site = 'pratapwebskitters/webskitters-aem-site';
const da = `https://admin.da.live/source/${site}`;
const preview = `https://admin.hlx.page/preview/${site}/main`;
const dryRun = process.argv.includes('--dry-run');
const token = (dryRun || process.argv.includes('--list')) ? '' : process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token;
const headers = { Authorization: `Bearer ${token}` };
const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

async function request(url, options = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
  if (!response.ok) throw new Error(`${response.status} ${url}: ${response.headers.get('x-error') || response.statusText}`);
  return response;
}

async function put(path, data, type) {
  const body = new FormData();
  body.set('data', new Blob([data], { type }), path.split('/').at(-1));
  await request(da + path, { method: 'PUT', headers, body });
}

const images = new Map();
const extensions = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'image/avif': 'avif',
};
function imageURL(image) {
  if (!image) return undefined;
  return ['data-lazy-src', 'data-src', 'src'].map((key) => URL.parse(image.attr(key) || '', origin))
    .find((url) => url?.origin === origin && url.pathname.startsWith('/wp-content/'))?.href;
}

function sanitizeSvg(bytes) {
  const $ = load(bytes.toString('utf8'), { xmlMode: true });
  $('script, foreignObject, iframe, object, animate, animateMotion, set, style').remove();
  $('*').each((_, node) => {
    Object.entries(node.attribs).forEach(([key, value]) => {
      const embeddedPng = node.name === 'image' && /^(?:xlink:)?href$/i.test(key)
        && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value);
      if (/^on/i.test(key) || (/href$/i.test(key) && !value.startsWith('#') && !embeddedPng)
        || /url\(\s*[^#]/i.test(value)) $(node).removeAttr(key);
    });
  });
  return $.xml($('svg').first());
}

async function uploadImage(url) {
  if (!url || dryRun) return url || '';
  if (!images.has(url)) {
    images.set(url, (async () => {
      const response = await request(url);
      const type = response.headers.get('content-type')?.split(';')[0];
      if (!extensions[type]) throw new Error(`Unsupported image ${url}: ${type}`);
      const raw = Buffer.from(await response.arrayBuffer());
      const bytes = type === 'image/svg+xml' ? sanitizeSvg(raw) : raw;
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
      const path = `/services/media_${hash}.${extensions[type]}`;
      const existing = await fetch(da + path, { headers });
      if (existing.status === 404) await put(path, bytes, type);
      else if (!existing.ok) throw new Error(`DA media check ${existing.status}: ${path}`);
      return `https://content.da.live/${site}${path}`;
    })());
  }
  return images.get(url);
}

const target = (path) => `/services/${path.split('/').filter(Boolean).at(-1)}`;
const servicePath = (value) => {
  const url = URL.parse(value, origin);
  if (!url || !['webskitters.com', 'www.webskitters.com'].includes(url.hostname)) return '';
  const path = url.pathname.replace(/\/$/, '');
  return /^\/(?:services\/[a-z0-9-]+|(?:ai|generative-ai)-[a-z0-9-]+)$/.test(path) ? path : '';
};

async function discover() {
  const [home, sitemap, wp] = await Promise.all([
    request(origin).then((r) => r.text()),
    request(`${origin}/service-sitemap.xml`).then((r) => r.text()),
    fetch(`${origin}/wp-json/wp/v2/pages?per_page=100&_fields=link`, { signal: AbortSignal.timeout(15000) }),
  ]);
  const $ = load(home);
  const xml = load(sitemap, { xmlMode: true });
  const paths = [
    ...$('header a[href]').map((_, a) => servicePath($(a).attr('href'))).get(),
    ...xml('url > loc').map((_, loc) => servicePath(xml(loc).text())).get(),
  ];
  if (wp.ok) {
    const pages = await wp.json();
    paths.push(...pages.map(({ link }) => servicePath(link)));
  } else {
    console.log(`WordPress pages API returned ${wp.status}`);
  }
  return [...new Set(paths.filter(Boolean))];
}

const copy = (node) => node.text().replace(/\s+/g, ' ').trim();
const tag = (name, value) => (value ? `<${name}>${escape(value)}</${name}>` : '');
const block = (name, rows) => `<div><div class="${name}">${rows
  .map((cells) => `<div>${cells.map((cell) => `<div>${cell}</div>`).join('')}</div>`).join('')}</div></div>`;
const button = (label) => `<p><strong><a href="#ready-to-get-started">${escape(label || 'Share Your Requirement')}</a></strong></p>`;
const prose = ($, node) => node.find('p, h3, h4, li').not('noscript *')
  .filter((_, child) => !$(child).find('p, h3, h4, li').length)
  .map((_, child) => tag(child.name === 'li' ? 'p' : child.name, copy($(child))))
  .get()
  .join('');
const imageNodes = (node) => node.find('img').not('noscript img').toArray();
async function art(image) {
  const url = await uploadImage(imageURL(image));
  return url ? `<p><img src="${escape(url)}" alt="${escape(image.attr('alt'))}"></p>` : '';
}

async function buildPage(path) {
  const $ = load(await request(origin + path).then((r) => r.text()));
  const main = $('main').first();
  const hero = main.find('h1').first().closest('section');
  const heading = copy(hero.find('h1').first());
  if (!heading) throw new Error('Missing service hero');
  const banner = hero.find('.inner-bnr-img img').first();
  const heroImage = banner.length ? banner : hero.find('img').not('noscript img').first();
  const title = $('meta[property="og:title"]').attr('content') || heading;
  const description = $('meta[name="description"]').attr('content') || copy(hero.find('p').first());
  const cta = copy(hero.find('.inner-bnr-wrap a').first()) || 'Share Your Requirement';
  const sections = [block('ux-design banner', [[tag('h1', heading) + prose($, hero) + button(cta), await art(heroImage)]])];
  const mapped = new Set();
  const variants = [
    ['offerings', '.ui-ux-interface-sec', '.technological-card-cont'],
    ['approach', '.ui-ux-our-approach-sec', '.our-aprch-sldr-rgt'],
    ['clients', '.clint-wrorked-sec', '.core-element-card'],
    ['project', '.lets-discuss-sec, .project-sec-main', ''],
    ['models', '.uiux-model-sec', '.technological-card-cont'],
    ['tools', '.uiux-bst-tech-sec', '.uiux-bst-tech-clm'],
    ['elements', '.core-element-sec', '.core-element-card'],
  ];
  for (const [variant, selector, cards] of variants) {
    const source = main.find(selector).first();
    if (!source.length) continue;
    mapped.add(source[0]);
    const intro = tag('h2', copy(source.find('h2').first())) + source.find('p').filter((_, p) => (
      (!cards || !$(p).closest(cards).length) && !$(p).is('[data-partner-status]')
    )).map((_, p) => tag('p', copy($(p)))).get()
      .join('');
    const action = button(copy(source.find('a').last()));
    if (variant === 'approach') {
      const steps = source.find(cards).map((_, step) => `<li>${prose($, $(step))}</li>`).get().join('');
      const illustration = source.find('.ui-ux-our-aprch-main-img').first();
      sections.push(block('ux-design approach', [[intro], [await art(illustration), `<ol>${steps}</ol>`]]));
    } else if (variant === 'project') {
      sections.push(block('ux-design project', [['', intro + action]]));
    } else {
      const items = variant === 'clients'
        ? load(source.find('template[data-partner-fallback]').html() || '')(cards).toArray()
        : source.find(cards).toArray();
      const rows = await Promise.all(items.map(async (node) => {
        const card = $(node);
        const image = card.find('img').first();
        const label = variant === 'tools' ? copy(card.find('.tech-capabiltyhd, h3').last()) : '';
        return [(await art(image)) + prose($, card) + tag('h3', label)];
      }));
      if (variant === 'clients') {
        sections.push(block('ux-design tools client-logos', [[intro || '<h2>Clients We Have Worked With</h2>', ''], ...rows]));
      } else {
        const start = variant === 'tools' ? [tag('h2', copy(source.find('h2').first())), source.find('.section-head p').map((_, p) => tag('p', copy($(p)))).get().join('')] : [intro];
        const end = ['offerings', 'elements'].includes(variant) ? [[action]] : [];
        sections.push(block(`ux-design ${variant}`, [start, ...rows, ...end]));
      }
    }
  }
  const supplementary = main.find('section').toArray().filter((node) => node !== hero[0]
    && !mapped.has(node) && !$(node).find('form').length && $(node).find('h2').length
    && ![...mapped].some((section) => $(node).find('*').toArray().includes(section)));
  for (const node of supplementary) {
    const source = $(node);
    const pictures = await Promise.all(imageNodes(source).map((img) => art($(img))));
    sections.push(`<div>${tag('h2', copy(source.find('h2').first()))}${prose($, source)}${pictures.join('')}</div>`);
  }
  sections.push(block('fragment', [['<p><a href="/fragments/contact-form">/fragments/contact-form</a></p>']]));
  const image = await uploadImage(imageURL(heroImage));
  sections.push(block('metadata', [['Title', escape(title)], ['Description', escape(description)], ['Image', escape(image)]]));
  return `<body><header></header><main>${sections.join('')}</main><footer></footer></body>`;
}

async function run() {
  const paths = await discover();
  console.log(paths.map((path) => origin + path).join('\n'));
  if (process.argv.includes('--list')) return;
  const prioritized = ['web-development', 'mobile-app-development', 'digital-marketing', 'internet-of-things', 'game-development']
    .map((slug) => `/services/${slug}`);
  const ordered = [...new Set([...prioritized, ...paths])].filter((path) => path.startsWith('/services/') && path !== '/services/ui-ux-design');
  const limitIndex = process.argv.indexOf('--limit');
  const limit = limitIndex === -1 ? ordered.length : Number(process.argv[limitIndex + 1]);
  if (!Number.isInteger(limit) || limit < 1) throw Error('--limit must be a positive integer');
  if (dryRun) await mkdir('content/services', { recursive: true });
  const failures = [];
  for (let i = 0; i < Math.min(limit, ordered.length); i += 3) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.all(ordered.slice(i, Math.min(i + 3, limit)).map(async (path) => {
      const dest = target(path);
      try {
        if (dryRun) await writeFile(`content${dest}.html`, await buildPage(path));
        else {
          const existing = await fetch(`${da}${dest}.html`, { headers, signal: AbortSignal.timeout(45000) });
          if (existing.status === 404 || (existing.ok && process.argv.includes('--update'))) {
            await put(`${dest}.html`, await buildPage(path), 'text/html');
          } else if (!existing.ok) throw Error(`DA source check ${existing.status}`);
          else {
            console.log(`Already exists ${dest}`);
            return;
          }
          await request(preview + dest, { method: 'POST', headers });
        }
        console.log(dryRun ? `Wrote ${dest}` : `Previewed ${dest}`);
      } catch (error) {
        failures.push(`${dest}: ${error.message}`);
      }
    }));
  }
  if (failures.length) throw Error(failures.join('\n'));
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
