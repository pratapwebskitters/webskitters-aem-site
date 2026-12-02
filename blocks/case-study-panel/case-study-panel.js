export default function decorate(block) {
  const content = block.children[1];
  if (block.classList.contains('hero') && content) {
    content.querySelector('img')?.closest('p')?.classList.add('case-hero-logo');
  }
  if (block.classList.contains('about')) {
    block.firstElementChild?.querySelectorAll('h2, p').forEach((node) => {
      if (node.querySelector('picture, img')) node.classList.add('case-about-art');
    });
  }
}
