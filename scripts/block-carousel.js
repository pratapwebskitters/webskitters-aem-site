export default function decorateCarousel(block, name, label, { showControls = true } = {}) {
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

  function update() {
    const first = cards[0].getBoundingClientRect();
    const last = cards.at(-1).getBoundingClientRect();
    const viewport = track.getBoundingClientRect();
    const rtl = getComputedStyle(track).direction === 'rtl';
    previous.setAttribute('aria-disabled', String(rtl
      ? first.right <= viewport.right + 2 : first.left >= viewport.left - 2));
    next.setAttribute('aria-disabled', String(rtl
      ? last.left >= viewport.left - 2 : last.right <= viewport.right + 2));
    controls.hidden = track.scrollWidth <= track.clientWidth + 2;
  }

  [previous, next].forEach((button, index) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const first = cards[0].getBoundingClientRect();
      const step = cards[1].getBoundingClientRect().left - first.left;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: step * (index === 0 ? -1 : 1), behavior: reduced ? 'auto' : 'smooth' });
    });
  });
  track.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(track);
  update();
}
