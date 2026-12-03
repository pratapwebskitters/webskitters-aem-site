export default function decorate(block) {
  const cells = block.querySelectorAll(':scope > div > div');
  cells.forEach((cell) => {
    if (cell.querySelector('h2, h3')) cell.classList.add('feature-split-copy');
    else if (cell.querySelector('picture, img, .icon')) cell.classList.add('feature-split-media');
  });
}
