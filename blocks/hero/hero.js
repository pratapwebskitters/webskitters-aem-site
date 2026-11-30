export default function decorate(block) {
  if (!block.classList.contains('home')) return;
  const media = block.querySelector('picture, .icon-hero-home');
  if (media && !block.querySelector('.hero-art')) {
    const art = document.createElement('div');
    art.className = 'hero-art';
    art.append(media);
    block.prepend(art);
  }
}
