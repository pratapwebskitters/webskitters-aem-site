export default function decorate(block) {
  const image = block.querySelector('img');
  if (!image || block.classList.contains('recruitment')) return;

  image.loading = 'eager';
  image.fetchPriority = 'high';
}
