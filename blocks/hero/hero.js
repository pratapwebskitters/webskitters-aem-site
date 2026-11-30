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
    const image = document.createElement('img');
    image.src = new URL('./anniversary-poster.webp', import.meta.url).href;
    image.alt = 'Webskitters celebrates 15 years';
    image.width = 1120;
    image.height = 630;
    image.decoding = 'async';
    art.append(image);
    icon?.remove();
  }

  if (mediaRow && !mediaRow.textContent.trim() && !mediaRow.querySelector('img, a, .icon')) {
    mediaRow.remove();
  }
  block.append(art);
}
