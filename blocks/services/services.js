export default function decorate(block) {
  const rows = [...block.children];
  const intro = rows.find((row) => row.querySelector('h2'));
  intro?.classList.add('services-intro');

  const items = rows.filter((row) => row.querySelector('h3'));
  const stage = document.createElement('div');
  stage.className = 'services-stage';
  const controls = items.flatMap((row) => {
    const media = row.querySelector('picture, .icon');
    row.classList.add('services-item');
    if (!media) return [];
    const heading = row.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    heading.replaceChildren(button);
    stage.append(media);
    return [{ button, media }];
  });
  if (!controls.length) return;
  block.style.setProperty('--services-row-count', items.length);
  block.append(stage);

  function select(active) {
    controls.forEach((control) => {
      const selected = control === active;
      control.button.setAttribute('aria-pressed', String(selected));
      control.media.hidden = !selected;
    });
  }

  controls.forEach((control) => {
    control.button.addEventListener('click', () => select(control));
  });
  select(controls[0]);
}
