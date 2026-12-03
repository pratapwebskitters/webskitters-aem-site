import { getMetadata } from './aem.js';
import {
  blogCard, categorySlug, element, getBlogPosts,
} from './blog-feed.js';

const services = [
  ['UI/UX Design', '/services/ui-ux-design', 'service-design'],
  ['Web Development', 'https://www.webskitters.com/services/web-development', 'service-web'],
  ['Mobile App Development', 'https://www.webskitters.com/services/mobile-app-development', 'service-mobile'],
  ['Internet of Things', 'https://www.webskitters.com/services/internet-of-things', 'tech-node'],
  ['Game Development', 'https://www.webskitters.com/services/game-development', 'webskitters/game-development'],
  ['Artificial Intelligence', '/ai-services-and-solutions', 'feature-ai'],
  ['Digital Marketing', 'https://www.webskitters.com/services/digital-marketing', 'tech-hubspot'],
  ['Data Science', 'https://www.webskitters.com/services/data-science-consulting-services', 'tech-python'],
];

function link(label, href, icon) {
  const anchor = element('a', '', label);
  anchor.href = href;
  if (icon) {
    const image = element('img', 'blog-link-icon');
    image.src = `/icons/${icon}.svg`;
    image.alt = '';
    anchor.prepend(image);
  }
  return anchor;
}

function list(items) {
  const ul = element('ul');
  items.forEach((child) => {
    const li = element('li');
    li.append(child);
    ul.append(li);
  });
  return ul;
}

function widget(title, child, className = '') {
  const section = element('section', `blog-widget ${className}`.trim());
  section.append(element('h2', '', title), child);
  return section;
}

function tableOfContents(headings) {
  const used = new Set([...document.querySelectorAll('[id]')].filter((node) => !headings.includes(node)).map((node) => node.id));
  const links = headings.map((heading, index) => {
    const base = heading.id || categorySlug(heading.textContent) || `article-section-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (used.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    used.add(id);
    heading.id = id;
    return link(heading.textContent.trim(), `#${encodeURIComponent(id)}`);
  });
  const nav = element('nav', 'blog-toc');
  nav.setAttribute('aria-label', 'Table of contents');
  nav.append(list(links));
  nav.addEventListener('click', (event) => {
    const target = event.target.closest('a');
    const index = links.indexOf(target);
    if (index < 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const heading = headings[index];
    window.history.pushState(null, '', target.hash);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heading.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });
  });

  let active;
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const index = headings.findLastIndex((heading) => heading.getClientRects().length
      && heading.getBoundingClientRect().top <= 140);
    const current = links[Math.max(index, 0)];
    if (current === active) return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    active = current;
  };
  window.addEventListener('scroll', () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
  return widget('Table of Contents', nav);
}

function newsletter() {
  const form = element('form');
  const endpoint = getMetadata('newsletter-endpoint');
  const status = element('p', 'blog-newsletter-status');
  status.setAttribute('role', 'status');
  const button = element('button', 'button primary', 'Subscribe');
  button.type = 'submit';
  [['Name', 'text', 'name'], ['Email', 'email', 'email'], ['Phone', 'tel', 'tel']].forEach(([label, type, field]) => {
    const wrapper = element('label', '', label);
    const input = element('input');
    input.type = type;
    input.name = label.toLowerCase();
    input.autocomplete = field;
    input.required = true;
    wrapper.append(input);
    form.append(wrapper);
  });
  form.append(button, status);
  if (!/^\/(?![/\\])/.test(endpoint)) {
    [...form.elements].forEach((field) => { field.disabled = true; });
    status.append(link('Subscribe on Webskitters.com', 'https://www.webskitters.com/business-application-strategy-how-to-choose-build-integrate-and-scale-digital-solutions#gform_wrapper_3'));
  } else {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      button.disabled = true;
      status.textContent = 'Submitting…';
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        if (!response.ok) throw new Error('Subscription rejected');
        form.reset();
        status.textContent = 'Thanks for subscribing.';
      } catch {
        status.textContent = 'Subscription failed. Please try again.';
      } finally {
        button.disabled = false;
      }
    });
  }
  return widget('Join Our Newsletter', form, 'blog-widget-dark');
}

function authorCard() {
  const author = getMetadata('author');
  if (!author) return null;
  const authorInfo = element('div', 'blog-author-info');
  const ayan = author.toLowerCase() === 'ayan sarkar';
  const portrait = getMetadata('author-image') || (ayan ? '/blocks/blog-article/ayan-sarkar.png' : '');
  const bio = getMetadata('author-bio') || (ayan ? 'Ayan Sarkar is the CTO of Webskitters. His work spans web development, product management, and technology consulting.' : '');
  const body = element('div');
  body.append(element('h2', '', author));
  if (bio) body.append(element('p', '', bio));
  if (ayan) {
    const socials = element('div', 'blog-socials');
    socials.append(
      link('LinkedIn', 'https://www.linkedin.com/company/webskitters/', 'social-linkedin'),
      link('X', 'https://x.com/WebSkitters', 'social-x'),
      link('Facebook', 'https://www.facebook.com/WebSkitters/', 'social-facebook'),
      link('Instagram', 'https://www.instagram.com/web_skitters/', 'social-instagram'),
    );
    body.append(socials);
  }
  if (portrait) {
    const image = element('img', 'blog-author-portrait');
    image.src = portrait;
    image.alt = '';
    image.loading = 'lazy';
    authorInfo.append(image);
  }
  authorInfo.append(body);
  return authorInfo;
}

function shareBar() {
  const bar = element('section', 'blog-share');
  const actions = element('div', 'blog-socials');
  const page = new URL(document.querySelector('link[rel="canonical"]')?.href || window.location.href);
  page.hash = '';
  page.search = '';
  const url = encodeURIComponent(page.href);
  const share = [
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, 'social-linkedin'],
    ['X', `https://twitter.com/intent/tweet?url=${url}`, 'social-x'],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${url}`, 'social-facebook'],
  ];
  share.forEach(([label, href, icon]) => {
    const anchor = link(label, href, icon);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    actions.append(anchor);
  });
  const copy = element('button', '', 'Copy Link');
  const status = element('span');
  status.setAttribute('role', 'status');
  copy.type = 'button';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(page.href);
      status.textContent = 'Link copied.';
    } catch {
      const address = element('input');
      address.value = page.href;
      address.readOnly = true;
      address.setAttribute('aria-label', 'Article link');
      status.replaceChildren(address);
      address.select();
    }
  });
  actions.append(copy, status);
  bar.append(element('h2', '', 'Share On'), actions);
  return bar;
}

function decorateFeed(main, category, categories, popular, related) {
  getBlogPosts().then((posts) => {
    const labels = [...new Set(posts.map((post) => post.category).filter(Boolean))].sort();
    categories.append(list(labels.map((name) => link(name, `/blog/?category=${categorySlug(name)}`))));
    categories.hidden = !labels.length;
    const candidates = posts.filter((post) => post.path.replace(/\/$/, '') !== window.location.pathname.replace(/\/$/, ''));
    const popularList = element('div', 'blog-popular-list');
    popularList.append(...candidates.slice(0, 3).map((post) => blogCard(post)));
    popular.append(popularList);
    popular.hidden = !candidates.length;
    const key = categorySlug(category);
    const matching = candidates.filter((post) => key && categorySlug(post.category || '') === key);
    const other = candidates.filter((post) => !matching.includes(post));
    const recommendations = [...matching, ...other].slice(0, 3);
    if (recommendations.length) {
      const cards = element('div', 'blog-related-grid');
      cards.append(...recommendations.map((post) => blogCard(post)));
      related.append(element('h2', '', 'Related Blogs'), cards);
      related.hidden = false;
    }
  }).catch(() => {
    main.querySelector('.blog-feed-status').textContent = 'More articles are available on the Blog.';
  });
}

export default function layoutBlogArticle(main) {
  const intro = main.querySelector(':scope > .blog-post-intro');
  const content = [...main.querySelectorAll(':scope > .blog-post-content')];
  const category = getMetadata('category');
  const event = main.classList.contains('event-post');
  content.forEach((section) => {
    section.querySelectorAll('.blog-data-table').forEach((block) => {
      const table = element('table');
      const columns = table.createTHead().insertRow();
      const body = table.createTBody();
      [...block.children].forEach((row, index) => {
        if (index === 0) {
          [...row.children].forEach((cell) => {
            const heading = element('th');
            heading.scope = 'col';
            heading.append(...cell.childNodes);
            columns.append(heading);
          });
        } else {
          const entry = body.insertRow();
          [...row.children].forEach((cell) => entry.insertCell().append(...cell.childNodes));
        }
      });
      block.replaceWith(table);
    });
    section.querySelectorAll('table').forEach((table) => {
      const scroller = element('div', 'blog-table-scroll');
      scroller.tabIndex = 0;
      scroller.setAttribute('role', 'region');
      scroller.setAttribute('aria-label', 'Article table');
      table.before(scroller);
      scroller.append(table);
    });
  });
  const headings = content.flatMap((section) => [...section.querySelectorAll('h2')]);
  const grid = element('div', 'blog-editorial-grid');
  const article = element('article', 'blog-editorial-main');
  const sidebar = element('aside', 'blog-editorial-sidebar');
  sidebar.setAttribute('aria-label', 'Article resources');

  const categories = widget('Categories', element('div'));
  const popular = widget('Popular Posts', element('div'));
  categories.hidden = true;
  popular.hidden = true;
  const solutions = element('div');
  solutions.append(element('p', '', 'Discover how Webskitters’ solutions can help your business grow.'));
  const cta = link('View All Solutions ↗', 'https://www.webskitters.com/solutions/');
  cta.className = 'button primary';
  solutions.append(cta);
  const feedStatus = element('p', 'blog-feed-status');
  feedStatus.setAttribute('role', 'status');

  if (event) sidebar.append(newsletter());
  if (headings.length) sidebar.append(tableOfContents(headings));
  const serviceLinks = services.map(([name, href, icon]) => link(name, href, icon));
  sidebar.append(
    ...(!event ? [newsletter()] : []),
    widget('I’m Looking For', list(serviceLinks)),
    categories,
    popular,
    widget('Explore Our Solutions', solutions, 'blog-widget-dark'),
    feedStatus,
  );

  intro.before(grid);
  const afterword = element('div', 'blog-afterword');
  const author = authorCard();
  if (author) afterword.append(author);
  afterword.append(shareBar());
  article.append(intro, ...content);
  if (!event) article.append(afterword);
  grid.append(article, sidebar);
  const related = element('section', 'blog-related');
  related.hidden = true;
  if (!event) grid.after(related);
  decorateFeed(main, category, categories, popular, related);
}
