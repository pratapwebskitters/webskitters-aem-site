export default function decorate(block) {
  [...block.children].forEach((row) => {
    const heading = row.querySelector('h2, h3, h4');
    const label = heading?.textContent.trim() || row.firstElementChild?.textContent.trim();
    if (!label) return;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = label;
    const answer = document.createElement('div');
    answer.className = 'accordion-answer';
    if (heading) {
      heading.remove();
      [...row.children].forEach((cell) => answer.append(...cell.childNodes));
    } else {
      [...row.children].slice(1).forEach((cell) => answer.append(...cell.childNodes));
    }
    if (!answer.textContent.trim() && !answer.children.length) return;
    details.append(summary, answer);
    row.replaceWith(details);
  });
}
