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

export default function decorate(block) {
  if (block.classList.contains('approach')) decorateApproach(block);

  if (block.classList.contains('project')) {
    block.firstElementChild?.firstElementChild?.classList.add('ux-design-artwork');
  }

  if (block.classList.contains('banner')) {
    const image = block.querySelector('img');
    if (!image) return;
    image.loading = 'eager';
    image.fetchPriority = 'high';
  }
}
