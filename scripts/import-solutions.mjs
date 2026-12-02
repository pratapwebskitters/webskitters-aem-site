/* eslint-env node */
/* eslint-disable no-console, no-await-in-loop, no-restricted-syntax, no-continue */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { Resvg } from '@resvg/resvg-js';

const origin = 'https://www.webskitters.com';
const site = 'pratapwebskitters/webskitters-aem-site';
const da = `https://admin.da.live/source/${site}`;
const preview = `https://admin.hlx.page/preview/${site}/main`;
const dryRun = process.argv.includes('--dry-run');
const token = dryRun ? '' : process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token;
const headers = { Authorization: `Bearer ${token}` };
const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

async function request(url, options = {}) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(45000), ...options });
    if (response.ok) return response;
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 3) {
      throw new Error(`${response.status} ${url}: ${response.headers.get('x-error') || response.statusText}`);
    }
    await new Promise((resolve) => { setTimeout(resolve, 1500 * (attempt + 1)); });
  }
  throw new Error(`Request failed: ${url}`);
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
      const embeddedRaster = node.name === 'image' && /^(?:xlink:)?href$/i.test(key)
        && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
      if (/^on/i.test(key) || (/href$/i.test(key) && !value.startsWith('#') && !embeddedRaster)
        || /url\(\s*[^#]/i.test(value)) $(node).removeAttr(key);
    });
  });
  const markup = $.xml($('svg').first());
  if ($('image').length) {
    const image = new Resvg(markup, { font: { loadSystemFonts: false } }).render();
    return { bytes: image.asPng(), type: 'image/png' };
  }
  return { bytes: markup, type: 'image/svg+xml' };
}

async function uploadImage(url) {
  if (!url || dryRun) return url || '';
  if (!images.has(url)) {
    images.set(url, (async () => {
      const response = await request(url);
      const type = response.headers.get('content-type')?.split(';')[0];
      if (!extensions[type]) throw new Error(`Unsupported image ${url}: ${type}`);
      const raw = Buffer.from(await response.arrayBuffer());
      const media = type === 'image/svg+xml' ? sanitizeSvg(raw) : { bytes: raw, type };
      const hash = createHash('sha256').update(media.bytes).digest('hex').slice(0, 24);
      const path = `/solutions/media_${hash}.${extensions[media.type]}`;
      const existing = await fetch(da + path, { headers });
      if (existing.status === 404) await put(path, media.bytes, media.type);
      else if (!existing.ok) throw new Error(`DA media check ${existing.status}: ${path}`);
      return `https://content.da.live/${site}${path}`;
    })());
  }
  return images.get(url);
}

const copy = (node) => node.text().replace(/\s+/g, ' ').trim();
const tag = (name, value) => (value ? `<${name}>${escape(value)}</${name}>` : '');
const heading = (name, node) => {
  const text = copy(node);
  const accent = copy(node.children('span').last());
  if (accent && text !== accent && text.endsWith(accent)) {
    return `<${name}>${escape(text.slice(0, -accent.length).trimEnd())} <em>${escape(accent)}</em></${name}>`;
  }
  return tag(name, text);
};
const block = (name, rows) => `<div><div class="${name}">${rows
  .map((cells) => `<div>${cells.map((cell) => `<div>${cell}</div>`).join('')}</div>`).join('')}</div></div>`;
const button = (label) => `<p><strong><a href="#ready-to-get-started">${escape(label || 'Discuss Your Project')}</a></strong></p>`;
const paragraphs = ($, node) => node.find('p').not('noscript p').map((_, p) => tag('p', copy($(p)))).get()
  .join('');
const pictures = ($, cells) => Promise.all(cells.not('noscript img').toArray().map(async (image) => {
  const img = $(image);
  const url = await uploadImage(imageURL(img));
  return url ? `<p><img src="${escape(url)}" alt="${escape(img.attr('alt'))}"></p>` : '';
}));
const destination = (slug) => (slug === 'online-ordering' ? 'online-ordering-app' : slug);

async function discover() {
  const $ = load(await request(origin).then((res) => res.text()));
  const link = $('header a').filter((_, node) => copy($(node)) === 'Solutions').first();
  const links = link.closest('li').find('a[href]').map((_, node) => {
    const url = URL.parse($(node).attr('href'), origin);
    if (url?.origin !== origin) return '';
    return url.pathname.match(/^\/industry\/([a-z0-9-]+)\/?$/)?.[1] || '';
  }).get();
  const slugs = [...new Set(links.filter(Boolean))];
  if (slugs.length !== 20 || !slugs.includes('healthcare')) throw Error('Solutions menu does not contain the expected 20 pages');
  return slugs;
}

async function build(slug, template) {
  const $ = load(await request(`${origin}/industry/${slug}`).then((res) => res.text()));
  const main = $('main');
  main.find('noscript, script, style, template').remove();
  const hero = main.find('.innner-sec-main').first();
  const partners = main.find('.healthcare-more-sec').first();
  const offerings = main.find('.healthcare-softwere-sec').first();
  const compliance = main.find('.ensuring-compliance-sec').first();
  const features = main.find('.simplify-healthcare-sec').first();
  const stack = main.find('.arsenal-sec-main').first();
  if ([hero, partners, offerings, compliance, features, stack].some((section) => !section.find('h1,h2').length)) {
    throw new Error(`Incomplete source sections for ${slug}`);
  }

  const first = (node, selector) => node.find(selector).first();
  const title = (node) => heading('h2', first(node, 'h2'));
  const action = (node) => button(copy(first(node, 'a.common-button')) || copy(first(node, 'a')));
  const heroImage = first(hero, '.inner-bnr-img img');
  const heroCopy = first(hero, '.inner-bnr-wrap');
  const questions = offerings.find('.faq-headtxt').toArray();
  const answers = offerings.find('.faq-answer');
  const [banner, logos, serviceRows, complianceArt, featureRows, techRows] = await Promise.all([
    pictures($, heroImage),
    pictures($, partners.find('img')),
    Promise.all(questions.map(async (node, i) => {
      const question = $(node);
      return [(await pictures($, first(question, 'img'))).join('')
        + tag('h3', copy(question)) + paragraphs($, answers.eq(i))];
    })),
    pictures($, compliance.find('.big-heart img, .each-connectedlogo img')),
    Promise.all(features.find('.each-empouring-lives-inr').toArray().map(async (node) => {
      const card = $(node);
      const content = first(card, '.empouringlives-para').clone();
      content.find('h3').remove();
      const description = paragraphs($, content) || tag('p', copy(content));
      return [(await pictures($, first(card, '.application-icon img'))).join('')
        + heading('h3', first(card, 'h3')) + description];
    })),
    Promise.all(stack.find('.arsenal-cont-list-items').toArray().map(async (node) => {
      const panel = $(node);
      const body = first(panel, '.arsenal-cont-head');
      const items = await Promise.all(panel.find('.tech-card').toArray().map(async (tech) => {
        const row = $(tech);
        return `<li>${(await pictures($, first(row, 'img'))).join('')}${escape(copy(row))}</li>`;
      }));
      return [`${heading('h3', first(body, 'h4, h3')) + paragraphs($, body)}<ul>${items.join('')}</ul>`];
    })),
  ]);
  const essential = [banner, logos, serviceRows, complianceArt, featureRows, techRows];
  if (essential.some((rows) => !rows.some(Boolean))) {
    throw Error(`Missing block data for ${slug}`);
  }
  const metadata = [
    ['Title', $('meta[property="og:title"]').attr('content') || copy(first(hero, 'h1'))],
    ['Description', $('meta[name="description"]').attr('content') || copy(first(heroCopy, 'p'))],
    ['Image', await uploadImage(imageURL(heroImage))],
  ];
  const reference = load(template);
  const sections = [
    block('metadata', metadata.map(([key, value]) => [tag('p', key), tag('p', value)])),
    block('ux-design banner', [[heading('h1', first(hero, 'h1')) + paragraphs($, heroCopy) + action(heroCopy), banner.join('')]]),
    block('healthcare partners', [[title(partners)], [logos.join('')]]),
    block('healthcare offerings', [[title(offerings) + paragraphs($, first(offerings, '.section-head')) + action(offerings)], ...serviceRows]),
    block('healthcare compliance', [[title(compliance), paragraphs($, compliance)], [complianceArt.join('')], [action(compliance)]]),
    block('healthcare features', [[title(features) + paragraphs($, first(features, '.section-head'))], ...featureRows, [action(features)]]),
    block('work-panels stack', [[title(stack), paragraphs($, first(stack, '.section-head'))], ...techRows]),
    reference.html(reference('main > div').has('> .accordion').first()),
    reference.html(reference('main > div').has('> .fragment').last()),
  ];
  return `<body><header></header><main>${sections.join('')}</main><footer></footer></body>`;
}

async function run() {
  const slugs = await discover();
  console.log(slugs.map((slug) => `${origin}/industry/${slug} → /solutions/${destination(slug)}`).join('\n'));
  const reference = dryRun
    ? await readFile('content/industries/healthcare.html', 'utf8')
    : await fetch(`${da}/solutions/healthcare.html`, { headers, signal: AbortSignal.timeout(45000) })
      .then((response) => (response.status === 404
        ? request(`${da}/industries/healthcare.html`, { headers }).then((source) => source.text())
        : response.text()));
  if (!reference.includes('/fragments/contact-form')) throw new Error('Healthcare reference is missing its contact fragment');
  const chosen = process.argv.find((arg) => arg.startsWith('--slug='))?.slice(7);
  if (chosen && !slugs.includes(chosen)) throw Error('Slug is outside the Solutions menu');
  const selected = chosen ? [chosen] : slugs;
  if (dryRun) await mkdir('content/solutions', { recursive: true });
  const failures = [];
  for (let start = 0; start < selected.length; start += 3) {
    await Promise.all(selected.slice(start, start + 3).map(async (slug) => {
      const path = `/solutions/${destination(slug)}`;
      try {
        if (dryRun) {
          await writeFile(`content${path}.html`, slug === 'healthcare' ? reference : await build(slug, reference));
        } else {
          const existing = await fetch(`${da}${path}.html`, { headers, signal: AbortSignal.timeout(45000) });
          if (existing.status === 404 || (existing.ok && process.argv.includes('--update'))) {
            const markup = slug === 'healthcare' ? reference : await build(slug, reference);
            await put(`${path}.html`, markup, 'text/html');
          } else if (!existing.ok) throw new Error(`DA source check ${existing.status}`);
          await request(preview + path, { method: 'POST', headers });
        }
        console.log(dryRun ? `Saved ${path}` : `Previewed ${path}`);
      } catch (error) {
        failures.push(`${path}: ${error.message}`);
        console.error(failures.at(-1));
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
