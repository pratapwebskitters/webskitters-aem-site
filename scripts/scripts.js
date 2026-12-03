import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  createOptimizedPicture,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  getMetadata,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Moves authored images out of the content flow and behind their sections.
 * Edge Delivery serializes the Background metadata picture as data-background.
 */
function decorateSectionBackgrounds(main) {
  main.querySelectorAll(':scope > .section').forEach((section) => {
    const rows = section.querySelectorAll(':scope > div > .section-metadata > div');
    const row = [...rows].find((item) => item.firstElementChild?.textContent.trim().toLowerCase() === 'background');
    let picture = row?.children[1]?.querySelector('picture');
    const source = row?.children[1]?.querySelector('img')?.getAttribute('src') || section.dataset.background;

    if (!picture?.querySelector('img')) {
      if (!source) return;
      let url;
      try {
        url = new URL(source, window.location.href);
      } catch {
        return;
      }
      if (!['https:', 'http:'].includes(url.protocol)) return;

      if (/\/media_[\da-f]+\.(?:webp|png|jpe?g)$/i.test(url.pathname)) {
        picture = createOptimizedPicture(url.href, '', false, [
          { media: '(min-width: 769px)', width: '1600' },
          { width: '768' },
        ]);
      } else {
        picture = document.createElement('picture');
        const image = document.createElement('img');
        image.src = url.href;
        picture.append(image);
      }
    }

    const image = picture.querySelector('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    picture.setAttribute('aria-hidden', 'true');
    picture.classList.add('section-background');
    section.append(picture);
    section.classList.add('has-section-background');
    if (row) {
      const metadata = row.parentElement;
      row.remove();
      if (!metadata.children.length) metadata.parentElement.remove();
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionBackgrounds(main);
  decorateBlocks(main);
  decorateButtons(main);
}

function decorateBlogPost(main) {
  const path = window.location.pathname;
  const event = /^\/event\/[\w-]+\/?$/.test(path);
  if (!event && !/^\/blog\/(?!index\/?$)[\w-]+\/?$/.test(path)) return;
  const heading = main.querySelector('h1');
  const intro = heading?.closest('main > div');
  if (!intro) return;
  heading.textContent = heading.textContent.replace(/\s+[–—|]\s+Webskitters$/i, '');
  main.classList.add('blog-post');
  intro.classList.add('blog-post-intro');
  main.classList.toggle('event-post', event);

  const category = getMetadata('category');
  const breadcrumb = document.createElement('nav');
  breadcrumb.className = 'blog-breadcrumb';
  breadcrumb.setAttribute('aria-label', 'Breadcrumb');
  const links = document.createElement('ol');
  [['Home', '/'], ['Blog', '/blog/'], [category, '']].filter(([label]) => label)
    .forEach(([label, href]) => {
      const item = document.createElement('li');
      const entry = document.createElement(href ? 'a' : 'span');
      entry.textContent = label;
      if (href) entry.href = href;
      item.append(entry);
      links.append(item);
    });
  breadcrumb.append(links);
  if (!event) intro.prepend(breadcrumb);
  if (!event && category) {
    const badge = document.createElement('p');
    badge.className = 'blog-post-category';
    badge.textContent = category;
    heading.before(badge);
  }

  const bodySections = [...main.children].filter((section) => section !== intro && !section.querySelector('.fragment'));
  bodySections.forEach((section) => section.classList.add('blog-post-content'));
  const words = bodySections.map((section) => section.textContent.trim()).join(' ').split(/\s+/).filter(Boolean).length;
  const byline = document.createElement('p');
  byline.className = 'blog-post-byline';
  const date = new Date(getMetadata('publication-date') || getMetadata('date'));
  const dateLabel = Number.isNaN(date.valueOf()) ? '' : date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
  byline.textContent = [getMetadata('author'), dateLabel, `${Math.max(1, Math.ceil(words / 225))} min read`]
    .filter(Boolean).join(' · ');
  if (event) {
    if (dateLabel) {
      const time = document.createElement('time');
      time.className = 'event-date blog-post-byline';
      time.dateTime = date.toISOString();
      time.textContent = dateLabel;
      heading.after(time);
    }
  } else heading.after(byline);

  if (!main.querySelector('a[href="/fragments/contact-form"]')) {
    const link = document.createElement('a');
    link.href = '/fragments/contact-form';
    link.textContent = '/fragments/contact-form';
    const contact = document.createElement('div');
    contact.append(buildBlock('fragment', { elems: [link] }));
    main.append(contact);
  }
}

function buildCaseStudyBlocks(main) {
  const path = window.location.pathname;
  if (/^\/case-studies\/?$/.test(path)) main.classList.add('case-studies-hub');
  const contactLink = main.querySelector('.fragment a[href="/fragments/contact-form"]');
  if (!/^\/case-study\/[\w-]+\/?$/.test(path) || !main.querySelector('.case-study-panel.hero')) return;
  main.classList.add('case-study-detail');
  const related = document.createElement('div');
  const block = buildBlock('case-studies-list', '');
  block.classList.add('related');
  related.append(block);
  if (contactLink) {
    contactLink.closest('main > div')?.before(related);
    return;
  }
  const contact = document.createElement('div');
  const link = document.createElement('a');
  link.href = '/fragments/contact-form';
  link.textContent = '/fragments/contact-form';
  contact.append(buildBlock('fragment', { elems: [link] }));
  main.append(related, contact);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    if (main.querySelector('.blog-list')) main.classList.add('blog-hub');
    decorateBlogPost(main);
    buildCaseStudyBlocks(main);
    decorateMain(main);
    if (main.classList.contains('blog-post')) {
      const [{ default: layoutBlogArticle }] = await Promise.all([
        import('./blog-article.js'),
        loadCSS(`${window.hlx.codeBasePath}/blocks/blog-article/blog-article.css`),
      ]);
      layoutBlogArticle(main);
    }
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    import('./home-motion.js').then(({ default: revealSections }) => revealSections(main));
  }

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
