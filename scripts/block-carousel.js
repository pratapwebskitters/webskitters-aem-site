export default function decorateCarousel(block, name, label, {
  showControls = true, cycleWhenFit = false, itemsPerColumn = 1, loop = false,
} = {}) {
  const rows = [...block.children];
  const intro = rows.find((row) => row.querySelector('h2'));
  intro?.classList.add(`${name}-intro`);

  const cards = rows.filter((row) => row !== intro && (row.textContent.trim() || row.querySelector('img')));
  if (!cards.length) return;
  const track = document.createElement('div');
  track.className = `${name}-track`;
  track.setAttribute('role', 'region');
  track.setAttribute('aria-label', label);
  track.tabIndex = 0;
  cards.forEach((card) => {
    card.classList.add(`${name}-card`);
    track.append(card);
  });
  block.append(track);
  if (!showControls || cards.length === 1) return;

  const controls = document.createElement('div');
  controls.className = `${name}-controls`;
  const [previous, next] = ['Previous', 'Next'].map((direction) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = direction === 'Previous' ? '‹' : '›';
    button.setAttribute('aria-label', `${direction} ${label.toLowerCase()}`);
    controls.append(button);
    return button;
  });
  track.before(controls);

  const fits = () => track.scrollWidth <= track.clientWidth + 2;

  function update() {
    if (cycleWhenFit && fits()) {
      previous.removeAttribute('aria-disabled');
      next.removeAttribute('aria-disabled');
      controls.hidden = false;
      return;
    }
    const first = track.firstElementChild?.getBoundingClientRect();
    const last = track.lastElementChild?.getBoundingClientRect();
    if (!first || !last) {
      controls.hidden = true;
      return;
    }
    const viewport = track.getBoundingClientRect();
    const rtl = getComputedStyle(track).direction === 'rtl';
    if (loop && !fits()) {
      previous.removeAttribute('aria-disabled');
      next.removeAttribute('aria-disabled');
      controls.hidden = false;
      return;
    }
    previous.setAttribute('aria-disabled', String(rtl
      ? first.right <= viewport.right + 2 : first.left >= viewport.left - 2));
    next.setAttribute('aria-disabled', String(rtl
      ? last.left >= viewport.left - 2 : last.right <= viewport.right + 2));
    controls.hidden = fits();
  }

  [previous, next].forEach((button, index) => {
    button.addEventListener('click', () => {
      if (cycleWhenFit && fits()) {
        if (index === 0) track.prepend(track.lastElementChild);
        else track.append(track.firstElementChild);
        return;
      }
      if (button.getAttribute('aria-disabled') === 'true') return;
      const first = track.firstElementChild?.getBoundingClientRect();
      const adjacent = track.children[itemsPerColumn]?.getBoundingClientRect();
      if (!first || !adjacent) return;
      const step = adjacent.left - first.left;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior = reduced ? 'auto' : 'smooth';
      const scroll = index === 0 ? -step : step;
      const edge = track.scrollWidth - track.clientWidth;
      const position = Math.abs(track.scrollLeft);
      const end = Math.sign(step) * edge;
      if (loop && index === 0 && position <= 2) track.scrollTo({ left: end, behavior });
      else if (loop && index === 1 && position >= edge - 2) track.scrollTo({ left: 0, behavior });
      else track.scrollBy({ left: scroll, behavior });
    });
  });
  track.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(track);
  update();
}
