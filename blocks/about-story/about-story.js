export default function decorate(block) {
  const rows = [...block.children].filter((row) => row.querySelector('h3'));
  if (!rows.length) return;

  const nav = document.createElement('div');
  nav.className = 'about-story-years';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Webskitters milestones');
  const buttons = rows.map((row, index) => {
    row.classList.add('about-story-milestone');
    row.id ||= `about-story-${row.querySelector('h3').id || index}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = row.querySelector('h3').textContent.trim();
    button.setAttribute('aria-controls', row.id);
    nav.append(button);
    return button;
  });

  function show(selected) {
    rows.forEach((row, index) => {
      const active = index === selected;
      row.hidden = !active;
      buttons[index].setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    rows[index].classList.add('about-story-enter');
    show(index);
  }));
  rows[0].before(nav);
  show(0);
}
