import decorateCarousel from '../../scripts/block-carousel.js';

function highlightCenteredStep(viewport, track) {
  const steps = [...track.querySelectorAll('ol > li')];
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let active;
  let frame;
  let visible = false;

  function update() {
    const bounds = viewport.getBoundingClientRect();
    const center = bounds.top + bounds.height / 2;
    let closest;
    let distance = Infinity;
    steps.forEach((step) => {
      const { top, height } = step.getBoundingClientRect();
      const offset = Math.abs(top + height / 2 - center);
      if (height && offset < distance) {
        closest = step;
        distance = offset;
      }
    });
    if (closest !== active) {
      active?.classList.remove('is-centered');
      closest?.classList.add('is-centered');
      active = closest;
    }
    frame = requestAnimationFrame(update);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!motion.matches) {
      active?.classList.remove('is-centered');
      active = undefined;
    } else if (visible) {
      frame = requestAnimationFrame(update);
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(viewport);
  motion.addEventListener('change', sync);
}

function decorateApproach(block) {
  const list = block.querySelector('ol');
  if (!list || list.children.length < 2 || list.closest('.ux-design-steps')) return;

  const viewport = document.createElement('div');
  viewport.className = 'ux-design-steps';
  const track = document.createElement('div');
  track.className = 'ux-design-steps-track';
  const repeat = list.cloneNode(true);
  repeat.inert = true;
  repeat.setAttribute('aria-hidden', 'true');
  repeat.classList.add('ux-design-steps-repeat');
  repeat.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'ux-design-steps-toggle';
  toggle.setAttribute('aria-label', 'Pause automatic step scrolling');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.addEventListener('click', () => {
    const paused = viewport.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
  });

  list.before(viewport);
  track.append(list, repeat);
  viewport.append(track, toggle);
  highlightCenteredStep(viewport, track);
}

const projectLayers = [
  'm5.png', 'm4.png', 'm3.png', 'm2.png', 'm1.png',
  'l2.png', 'l3.png', 'l4.png', 'l5.png', 'ux-ui-text.png', 'grdnt-box.png',
];

function decorateProject(block) {
  const artwork = block.firstElementChild?.firstElementChild;
  if (!artwork) return;

  artwork.classList.add('ux-design-artwork');
  artwork.setAttribute('aria-hidden', 'true');
  artwork.replaceChildren(...projectLayers.map((file) => {
    const layer = document.createElement('p');
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = new URL(`./artwork/${file}`, import.meta.url).href;
    layer.append(image);
    return layer;
  }));
}

function decorateClientLogos(block) {
  const [intro, ...logos] = block.children;
  if (!block.classList.contains('client-logos')
    && !/^Clients We Have Worked With$/i.test(intro?.querySelector('h2')?.textContent.trim())) return;

  block.classList.add('client-logos');
  const heading = intro?.querySelector('h2');
  const parts = heading?.textContent.trim().match(/^(Clients We Have) (Worked With)$/i);
  if (parts && !heading.children.length) {
    const [, label, emphasis] = parts;
    const accent = document.createElement('em');
    accent.textContent = emphasis;
    heading.replaceChildren(`${label} `, accent);
  }
  logos.forEach((row) => {
    const image = row.querySelector('img');
    if (image?.getAttribute('src')?.includes('media_118542b992e5e3e31ae014f44516f850e5dbbb132.svg')) {
      // The legacy SVG lost its embedded bitmap during import.
      image.closest('picture')?.querySelectorAll('source').forEach((source) => source.remove());
      image.removeAttribute('srcset');
      image.src = new URL('./artwork/davaindia.png', import.meta.url).href;
      image.alt = 'Davaindia Generic Pharmacy';
    }
    if (!image || (image.currentSrc && image.complete && !image.naturalWidth)) row.remove();
    else image.addEventListener('error', () => row.remove(), { once: true });
  });
  decorateCarousel(block, 'client-logos', 'Client logos', { itemsPerColumn: 3 });
}

export default function decorate(block) {
  if (block.classList.contains('approach')) decorateApproach(block);

  if (block.classList.contains('project')) decorateProject(block);
  if (block.classList.contains('tools')) decorateClientLogos(block);

  if (block.classList.contains('banner')) {
    const image = block.querySelector('img');
    if (!image) return;
    image.loading = 'eager';
    image.fetchPriority = 'high';
  }
}
