export default function decorate(block) {
  [...block.children].forEach((row) => {
    if (row.querySelector('h2')) row.classList.add('stats-grid-intro');
  });
}
