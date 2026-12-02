/* eslint-env node */
/* eslint import/no-extraneous-dependencies: ["error", { "devDependencies": true }] */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';

const origin = 'https://www.webskitters.com';
const site = 'pratapwebskitters/webskitters-aem-site';
const da = `https://admin.da.live/source/${site}`;
const preview = `https://admin.hlx.page/preview/${site}/main`;
const dryRun = process.argv.includes('--dry-run');
const token = dryRun ? '' : process.env.DA_TOKEN
  || JSON.parse(await readFile('.hlx/.da-token.json', 'utf8')).access_token;
const headers = { Authorization: `Bearer ${token}` };
const htmlEscape = (text = '') => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
const textOf = ($node) => $node.text().replace(/\s+/g, ' ').trim();
const pathOf = (url) => URL.parse(url, origin)?.pathname.replace(/\/$/, '');
const paragraph = (copy) => (copy ? `<p>${htmlEscape(copy)}</p>` : '');
const title = (copy, level = 2) => (copy ? `<h${level}>${htmlEscape(copy)}</h${level}>` : '');
const metadata = (values) => `<div class="metadata">${Object.entries(values)
  .map(([key, value]) => `<div><div>${htmlEscape(key)}</div><div>${htmlEscape(value)}</div></div>`).join('')}</div>`;
const panel = (variant, rows) => `<div><div class="case-study-panel ${variant}">${rows.map((row) => (
  `<div><div>${row}</div></div>`
)).join('')}</div></div>`;
const withMetadata = (section, fields) => `${section.slice(0, -6)}${metadata(fields)}</div>`;
const page = (html) => `<body><header></header><main>${html}</main><footer></footer></body>`;
const contact = '<div><div class="fragment"><div><div><a href="/fragments/contact-form">/fragments/contact-form</a></div></div></div></div>';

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
      if (/^on/i.test(key) || (/href$/i.test(key) && !value.startsWith('#'))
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
      const path = `/media/case-studies/${hash}.${extensions[type]}`;
      const existing = await fetch(da + path, { headers });
      if (existing.status === 404) await put(path, bytes, type);
      else if (!existing.ok) throw new Error(`DA media check ${existing.status}: ${path}`);
      return `https://content.da.live/${site}${path}`;
    })());
  }
  return images.get(url);
}

const picture = (src, alt = '') => (src ? `<p><img src="${htmlEscape(src)}" alt="${htmlEscape(alt)}"></p>` : '');
async function imageMarkup(image) {
  return picture(await uploadImage(imageURL(image)), image.attr('alt'));
}

const groups = [
  ['about', '.about-yama-sec', '.each-abt-box'],
  ['objectives', '.ourproject-challenge-sec', '.eachprojectchallenge-card'],
  ['challenges', '.yma-key-ftrs-sec', '.yma-features-item'],
  ['solutions', '.blm-solution-sec', '.blm-sltn-ftrs'],
  ['results', '.yma-dwntm-sec', '.yma-dwntm-item'],
  ['cta', '.digitaltransform-sec, .yma-brnd-sec', ''],
];

function prose($, section) {
  const fragment = section.clone();
  fragment.find('noscript, script, style, iframe').remove();
  return fragment.find('p, h3, h4, li').map((_, node) => {
    const copy = textOf($(node));
    if (!copy) return '';
    if (node.name.startsWith('h')) return title(copy, Number(node.name[1]));
    return paragraph(copy);
  }).get().join('');
}

async function groupMarkup($, section, variant, cardSelector) {
  const copy = section.clone();
  copy.find(groups.map(([, selector]) => selector).join(', ')).remove();
  const cards = cardSelector ? copy.find(cardSelector).toArray() : [];
  const rows = await Promise.all(cards.map(async (node) => {
    const card = $(node);
    const stat = textOf(card.find('.yma-num, .projectchallenge-count-num').first());
    const image = card.find('img').first();
    const label = textOf(card.find('.eachabt-box-text strong').first());
    const value = textOf(card.find('.eachabt-box-text small').first());
    const contents = variant === 'about' ? title(label, 3) + paragraph(value) : prose($, card);
    return (image.length ? await imageMarkup(image) : '')
      + (stat && variant === 'results' ? `<p><strong>${htmlEscape(stat)}</strong></p>` : '')
      + contents;
  }));
  if (cardSelector) copy.find(cardSelector).remove();
  if (variant === 'about') copy.find('.yamaabt-img-wrp img').not('noscript img').each((_, node) => $(node).attr('data-import-image', 'true'));
  const illustration = variant === 'cta'
    ? copy.find('img').filter((_, node) => (imageURL($(node)) || '').includes('/uploads/')).first()
    : copy.find('img[data-import-image]').first();
  const art = illustration.length ? await imageMarkup(illustration) : '';
  const heading = title(textOf(copy.find('h2').first()));
  const action = copy.find('a').filter((_, node) => /hire-us/.test($(node).attr('href') || '')).first();
  const cta = action.length ? `<p><strong><a href="#case-contact">${htmlEscape(textOf(action))}</a></strong></p>` : '';
  const intro = heading + prose($, copy) + art + cta;
  return panel(variant, [intro, ...rows.filter(Boolean)]);
}

function archiveCards($) {
  const categories = new Map($('[data-termid]').map((_, node) => [[$(node).attr('data-termid'), textOf($(node))]]).get());
  return new Map($('.each-case-item').map((_, node) => {
    const card = $(node);
    const path = pathOf(card.find('a.casestudy-img').attr('href'));
    const terms = (card.attr('class') || '').match(/term-\d+/g) || [];
    return [[path, {
      card,
      category: terms.map((term) => categories.get(term.slice(5))).filter(Boolean).join('|'),
      metrics: card.find('.case-count li').map((i, item) => {
        const metric = $(item);
        return `${textOf(metric.find('.case-num'))} ${textOf(metric.find('p'))}`.trim();
      }).get().filter(Boolean)
        .join('|'),
    }]];
  }).get().filter(([path]) => path?.startsWith('/case-study/')));
}

async function getStudy(path, listing) {
  const $ = load(await (await request(origin + path)).text());
  const hero = $('.yamma-bnr-sec').first();
  const heading = textOf(hero.find('h1'));
  if (!heading) throw new Error(`Missing case study hero: ${path}`);
  const logoNode = hero.find('.blm-bnr-logo img, .yma-bnr-logo img').first();
  const logoImage = logoNode.length ? logoNode : listing?.card.find('.cse-logo-icn img').first();
  const heroImage = hero.find('.blm-bnr-img-wpr img, .yma-bnr-img img').first();
  const sourceBanner = heroImage.length ? heroImage : hero.find('img').filter((_, node) => (
    (imageURL($(node)) || '').includes('/uploads/') && imageURL($(node)) !== imageURL(logoImage)
  )).last();
  const thumb = listing?.card.find('.casestudy-img img').first();
  const [banner, logo, thumbnail] = await Promise.all([
    uploadImage(imageURL(sourceBanner)), uploadImage(imageURL(logoImage)),
    uploadImage(thumb ? imageURL(thumb) : imageURL(sourceBanner)),
  ]);
  const heroCopy = hero.find('.yma-bnr-cntnt').first();
  const description = textOf(heroCopy.find('p').first());
  const metrics = heroCopy.find('li').map((_, node) => {
    const metric = $(node);
    const number = textOf(metric.find('.bnr-num'));
    const label = textOf(metric.find('.bnr-li-text'));
    return number ? `<li><strong>${htmlEscape(number)}</strong> ${htmlEscape(label)}</li>` : '';
  }).get().join('');
  const fact = (label) => {
    const entry = $('.eachabt-box-text').filter((_, node) => textOf($(node).find('strong')) === label).first();
    return textOf(entry.find('small'));
  };
  const fields = {
    Title: listing ? textOf(listing.card.find('h3').first()) : heading,
    Description: description,
    Image: thumbnail,
    ClientLogo: logo,
    Category: listing?.category || '',
    Metrics: listing?.metrics || '',
    Industry: fact('Industry'),
    Duration: fact('Project Duration'),
  };
  const heroPanel = panel('hero', [
    picture(banner, sourceBanner.attr('alt')),
    `${picture(logo, logoImage?.attr('alt')) + title(heading, 1)
      + title(textOf(heroCopy.find('h2').first())) + paragraph(description)}<ul>${metrics}</ul>`,
    picture(thumbnail),
  ]);
  const wrappers = groups.map(([, selector]) => selector).join(', ');
  const sections = await Promise.all($(wrappers).toArray().map(async (node) => {
    const element = $(node);
    const [variant, , selector] = groups.find(([, group]) => element.is(group));
    return groupMarkup($, element, variant, selector);
  }));
  return page(withMetadata(heroPanel, fields) + sections.join(''));
}

async function save(path, markup) {
  if (dryRun) {
    await writeFile(`content${path}.html`, markup);
    return;
  }
  const existing = await fetch(`${da}${path}.html`, { headers });
  if (existing.status === 404 || (existing.ok && process.argv.includes('--update'))) {
    await put(`${path}.html`, markup, 'text/html');
  } else if (!existing.ok) {
    throw new Error(`DA source check ${existing.status}: ${path}`);
  }
  await request(preview + path, { method: 'POST', headers });
}

async function run() {
  const $ = load(await (await request(`${origin}/case-studies`)).text());
  const sitemap = load(await (await request(`${origin}/case-studies-sitemap.xml`)).text(), { xmlMode: true });
  const archive = archiveCards($);
  const paths = [...new Set([...archive.keys(), ...sitemap('url > loc').map((_, node) => pathOf(sitemap(node).text().trim())).get()])]
    .filter((path) => /^\/case-study\/[a-z0-9-]+$/.test(path));
  if (!paths.length) throw new Error('No case studies discovered');
  await mkdir('content/case-study', { recursive: true });
  const failures = [];
  for (let offset = 0; offset < paths.length; offset += 4) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.all(paths.slice(offset, offset + 4).map(async (path) => {
      try {
        await save(path, await getStudy(path, archive.get(path)));
        // eslint-disable-next-line no-console
        console.log(`Previewed ${path}`);
      } catch (error) {
        failures.push(`${path}: ${error.message}`);
      }
    }));
  }
  if (failures.length) throw new Error(failures.join('\n'));
  const banner = $('.inner-bnr-img img').first();
  const intro = $('.remarkable-portfolio-sec .heading-para-right');
  const heroCopy = `<h1>Case <em>Studies</em></h1>${paragraph(textOf($('.inner-bnr-cont-wrp > p')))}`
    + '<p><strong><a href="#portfolio">Explore Case Studies</a></strong></p>';
  const hero = panel('hub', [await imageMarkup(banner), heroCopy]);
  const hub = `${withMetadata(hero, { Title: 'Case Studies | Webskitters' })
  }<div><div class="case-studies-list"><div><div><h2>Dive Into Webskitters’ <em>Remarkable Portfolio</em></h2>${
    paragraph(textOf(intro))
  }</div></div><div><div><a href="/case-studies-index.json">Case studies index</a></div></div></div></div>${
    contact}`;
  await save('/case-studies', page(hub));
  await writeFile('content/case-study/migration-results.json', JSON.stringify(paths, null, 2));
}

await run();
