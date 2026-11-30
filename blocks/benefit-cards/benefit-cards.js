export default function decorate(block) {
  [...block.children].forEach((row) => {
    if (row.querySelector('h2')) row.classList.add('benefit-cards-intro');
    else if (row.querySelector('h3')) row.classList.add('benefit-cards-card');
    else if (row.querySelector('a')) row.classList.add('benefit-cards-action');
  });
}
