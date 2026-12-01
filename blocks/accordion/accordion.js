let accordionCount = 0;

export default function decorate(block) {
  accordionCount += 1;
  const groupName = `faq-accordion-${accordionCount}`;
  [...block.children].forEach((row) => {
    const heading = row.querySelector('h2, h3, h4');
    const label = heading?.textContent.trim() || row.firstElementChild?.textContent.trim();
    if (!label) return;
    const details = document.createElement('details');
    details.setAttribute('name', groupName);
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

  const items = [...block.children];
  if (items.length < 2 || !items.every((item) => item.matches('details'))) return;

  const desktop = window.matchMedia('(min-width: 768px)');
  const columns = items.slice(0, 2).map(() => {
    const column = document.createElement('div');
    column.className = 'accordion-column';
    return column;
  });

  function layout() {
    const focused = document.activeElement;
    const restoreFocus = block.contains(focused);
    if (desktop.matches) {
      items.forEach((item, index) => columns[index % columns.length].append(item));
      block.replaceChildren(...columns);
    } else {
      block.replaceChildren(...items);
    }
    if (restoreFocus) focused.focus({ preventScroll: true });
  }

  desktop.addEventListener('change', layout);
  layout();
}
