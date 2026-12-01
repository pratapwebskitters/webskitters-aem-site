export default function decorate(block) {
  const picture = block.querySelector('img');
  if (!picture) return;
  picture.loading = 'eager';
  picture.fetchPriority = 'high';
}
