export default function decorate(block) {
  if (!block.classList.contains('home')) return;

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
