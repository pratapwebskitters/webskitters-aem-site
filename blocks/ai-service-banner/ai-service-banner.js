export default function decorate(block) {
  const media = block.firstElementChild?.children[1];
  const image = media?.querySelector('img');
  if (!image || block.classList.contains('project')) return;

  image.loading = 'eager';
  image.fetchPriority = 'high';
}
