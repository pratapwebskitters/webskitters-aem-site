export default function decorate(block) {
  if (!block.classList.contains('home')) return;

  const ratings = block.querySelector('ul');
  const entries = [...(ratings?.children || [])];
  const values = entries.map((entry) => (
    entry.textContent.trim().match(/^(Google|Clutch|GoodFirms) (\d(?:\.\d+)?)$/i)
  ));
  if (values.length === 3 && values.every(Boolean)) {
    ratings.classList.add('hero-ratings');
    entries.forEach((entry, index) => {
      const [, platform, score] = values[index];
      const value = document.createElement('span');
      value.className = 'hero-rating-score';
      const label = document.createElement('span');
      label.className = 'hero-rating-label';
      label.textContent = `${platform} `;
      value.append(label, score);
      entry.dataset.platform = platform.toLowerCase();
      entry.replaceChildren(value);
    });
  }

  const authoredMedia = block.querySelector('picture');
  const icon = block.querySelector('.icon-hero-home');
  const mediaRow = (authoredMedia || icon)?.closest('.hero > div');
  const art = document.createElement('div');
  art.className = 'hero-art';

  if (authoredMedia) {
    art.append(authoredMedia);
  } else {
    const video = document.createElement('video');
    video.poster = new URL('./webskitters-hero.webp', import.meta.url).href;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute('aria-hidden', 'true');

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.autoplay = true;
      video.src = new URL('./webskitters-hero.mp4', import.meta.url).href;
    }
    art.append(video);
    icon?.remove();
  }

  if (mediaRow && !mediaRow.textContent.trim() && !mediaRow.querySelector('img, a, .icon')) {
    mediaRow.remove();
  }
  block.append(art);

  const nextSection = block.closest('.section')?.nextElementSibling;
  if (nextSection?.classList.contains('section')) {
    const control = document.createElement('button');
    control.className = 'hero-scroll-down';
    control.type = 'button';
    control.textContent = 'Scroll down';
    control.addEventListener('click', () => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nextSection.tabIndex = -1;
      nextSection.focus({ preventScroll: true });
      nextSection.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
    });
    block.classList.add('has-scroll-down');
    block.append(control);
  }
}
