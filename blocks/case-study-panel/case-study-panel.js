function wrapRows(block, className) {
  const group = document.createElement('div');
  group.className = className;
  group.append(...[...block.children].slice(1));
  block.append(group);
  return group;
}

function accentHeading(heading, pattern) {
  const copy = heading?.textContent.trim();
  const match = copy?.match(pattern);
  if (!match || heading.children.length) return;
  const accent = document.createElement('span');
  accent.className = 'case-heading-accent';
  const [accentCopy] = match;
  accent.textContent = accentCopy;
  heading.replaceChildren(copy.slice(0, match.index), accent);
}

function artwork(name, alt) {
  const image = document.createElement('img');
  image.src = new URL(`./artwork/${name}`, import.meta.url).href;
  image.alt = alt;
  image.loading = 'lazy';
  return image;
}

function decorateFazWazSolutions(block) {
  const comparison = block.querySelector('h3#uiux-design')?.parentElement;
  const before = comparison?.querySelector('picture');
  const captions = comparison?.querySelectorAll('p');
  if (before && captions.length >= 4) {
    const gallery = document.createElement('div');
    gallery.className = 'case-solution-comparison';
    const beforeImage = before.querySelector('img');
    beforeImage.alt = 'FazWaz website before the redesign';
    [before, artwork('fazwaz-after.png', 'FazWaz website after the redesign')].forEach((image, index) => {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      const label = captions[captions.length - 2 + index];
      caption.textContent = label.textContent;
      label.remove();
      figure.append(caption, image);
      gallery.append(figure);
    });
    captions[0].remove();
    comparison.append(gallery);
  }

  const migration = block.querySelector('h3#platform-migration')?.parentElement;
  const logo = migration?.querySelector('p:has(picture)');
  if (logo) {
    const flow = document.createElement('div');
    flow.className = 'case-solution-migration';
    const arrow = document.createElement('span');
    arrow.textContent = '→';
    arrow.setAttribute('aria-hidden', 'true');
    const destination = document.createElement('span');
    destination.textContent = 'Adobe Experience Manager';
    flow.append(logo, arrow, destination);
    migration.append(flow);
  }

  const tech = block.querySelector('h3#technologies-used')?.parentElement;
  if (tech?.querySelector('h4')) {
    const grid = document.createElement('div');
    grid.className = 'case-solution-tech';
    tech.querySelectorAll('h4').forEach((title) => {
      const item = document.createElement('div');
      const description = title.nextElementSibling;
      item.append(title);
      if (description?.matches('p')) item.append(description);
      grid.append(item);
    });
    tech.append(grid);
  }
}

export default function decorate(block) {
  const intro = block.firstElementChild?.firstElementChild;
  if (block.classList.contains('hero')) {
    block.children[1]?.querySelector('img')?.closest('p')?.classList.add('case-hero-logo');
  }
  const psGroup = /^\/case-study\/ps-group\/?$/.test(window.location.pathname);
  const fazWaz = /^\/case-study\/fazwaz\/?$/.test(window.location.pathname);
  if (fazWaz) block.classList.add('fazwaz-detail');
  const heading = intro?.querySelector('h2');
  if (block.classList.contains('about') && intro) {
    accentHeading(heading, /(?<=^About ).+/i);
    const figure = intro.querySelector('p:has(picture, img)');
    if (figure && block.children.length > 1) {
      figure.classList.add('case-about-art');
      const facts = wrapRows(block, 'case-about-facts');
      const entries = document.createElement('div');
      entries.className = 'case-about-entries';
      entries.append(...facts.children);
      entries.querySelectorAll('img').forEach((icon) => icon.classList.add('case-fact-icon'));
      facts.append(figure, entries);
      const action = intro.querySelector('p:has(a)');
      if (action) {
        const callout = document.createElement('div');
        callout.className = 'case-about-action';
        if (psGroup || fazWaz) {
          const label = document.createElement('h2');
          label.textContent = psGroup
            ? 'A Smarter SEO Strategy for Better Real Estate Visibility'
            : 'Dominate the Real Estate Market. Let Us Build Your Digital Edge.';
          callout.append(label);
        }
        callout.append(action);
        block.append(callout);
      }
    }
  }
  if (block.classList.contains('challenges') && intro) {
    if (fazWaz) accentHeading(heading, /We Solved$/i);
    const art = intro.querySelector('p:has(picture, img)');
    if (art || psGroup || fazWaz) {
      const group = wrapRows(block, 'case-challenge-cards');
      group.tabIndex = 0;
      group.setAttribute('role', 'region');
      group.setAttribute('aria-label', 'Project challenges');
      const figure = art || document.createElement('figure');
      figure.classList.add('case-challenge-art');
      if (!art) figure.append(artwork(fazWaz ? 'fazwaz-challenges.png' : 'ps-group-challenges.jpg', ''));
      group.after(figure);
      block.classList.add('case-challenges-illustrated');
    }
  }
  if (block.classList.contains('objectives')) {
    accentHeading(heading, /Objectives$/i);
    [...block.children].slice(1).forEach((card, index) => {
      card.dataset.objectiveNumber = index + 1;
    });
  }
  if (block.classList.contains('solutions')) {
    accentHeading(heading, /(?:We Achieved|Solutions)$/i);
    if (fazWaz) decorateFazWazSolutions(block);
  }
  if (block.classList.contains('cta') && intro) {
    accentHeading(heading, /Webskitters$/i);
    const art = intro.querySelector('p:has(picture, img)');
    if (art) {
      art.classList.add('case-cta-art');
      intro.before(art);
      block.classList.add('case-cta-illustrated');
    }
  }
}
