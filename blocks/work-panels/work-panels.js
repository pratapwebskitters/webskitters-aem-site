import decorateCarousel from '../../scripts/block-carousel.js';
import enableMouseDrag from '../../scripts/carousel-mouse-drag.js';

function decorateStack(block) {
  const [intro, ...rows] = block.children;
  const panels = rows.filter((row) => row.querySelector('h3'));
  if (!panels.length) return;

  const switcher = document.createElement('div');
  switcher.className = 'work-panels-switcher';
  const tabs = document.createElement('div');
  tabs.className = 'work-panels-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Technology categories');
  tabs.setAttribute('aria-orientation', 'vertical');
  const buttons = panels.map((panel, index) => {
    const heading = panel.querySelector('h3');
    panel.id = `technology-${heading.id || index}`;
    panel.classList.add('work-panels-tech');
    panel.setAttribute('role', 'tabpanel');
    panel.tabIndex = 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `${panel.id}-tab`;
    button.textContent = heading.textContent;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', button.id);
    tabs.append(button);
    return button;
  });

  function select(index) {
    buttons.forEach((button, position) => {
      const active = position === index;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', (event) => {
      const last = buttons.length - 1;
      const keys = {
        ArrowUp: index === 0 ? last : index - 1,
        ArrowDown: index === last ? 0 : index + 1,
        Home: 0,
        End: last,
      };
      const next = keys[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    });
  });
  switcher.append(tabs, ...panels);
  intro.after(switcher);
  select(0);
}

function decorateHero(block) {
  const image = block.querySelector('img');
  if (!image) return;
  image.loading = 'eager';
  image.fetchPriority = 'high';

  const original = new URL(image.src);
  if (!/^media_[a-f0-9]+\./i.test(original.pathname.split('/').pop())) return;

  // The authored hero is already a compressed WebP. Use the original AEM
  // upload to avoid a second lossy encode and preserve detail on dense screens.
  original.search = '';
  image.src = original.href;
  image.closest('picture')?.querySelectorAll('source').forEach((source) => source.remove());
}

export default function decorate(block) {
  if (block.classList.contains('hero')) decorateHero(block);
  if (block.classList.contains('stack')) decorateStack(block);
  if (block.classList.contains('stories')) {
    decorateCarousel(block, 'work-panels', 'Client success stories', { cycleWhenFit: true });
    const track = block.querySelector('.work-panels-track');
    if (track) enableMouseDrag(track);
  }
}
