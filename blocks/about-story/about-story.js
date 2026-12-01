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

  const mobile = window.matchMedia('(width < 768px)');
  let selected = 0;

  function update() {
    nav.hidden = mobile.matches;
    rows.forEach((row, index) => {
      const active = index === selected;
      row.hidden = !mobile.matches && !active;
      buttons[index].setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (index === selected) return;
    rows[selected].classList.remove('about-story-enter');
    selected = index;
    rows[selected].classList.add('about-story-enter');
    update();
  }));
  rows[0].before(nav);
  mobile.addEventListener('change', () => {
    rows[selected].classList.remove('about-story-enter');
    update();
  });
  update();
}
