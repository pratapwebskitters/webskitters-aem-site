export default function decorate(block) {
  const rows = [...block.children];
  const intro = rows.find((row) => row.querySelector('h2'));
  intro?.classList.add('services-intro');

  const items = rows.filter((row) => row.querySelector('h3'));
  if (!items.length) return;

  const list = document.createElement('div');
  list.className = 'services-list';
  list.setAttribute('role', 'region');
  list.setAttribute('aria-label', 'Services');
  list.tabIndex = 0;
  items[0].before(list);
  list.append(...items);

  const stage = document.createElement('div');
  stage.className = 'services-stage';
  const workspace = items.map((row) => row.querySelector('picture')).find(Boolean);
  const controls = items.flatMap((row) => {
    const authoredMedia = row.querySelector('picture, .icon');
    const media = row.querySelector('picture') || workspace || authoredMedia;
    row.classList.add('services-item');
    if (!media) return [];
    if (authoredMedia && authoredMedia !== media) authoredMedia.remove();
    const heading = row.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    heading.replaceChildren(button);
    if (!stage.contains(media)) stage.append(media);
    return [{ button, media }];
  });
  if (!controls.length) return;
  block.append(stage);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selectedMedia;
  let outgoing;
  function select(active) {
    if (selectedMedia && selectedMedia !== active.media && !motion.matches) {
      outgoing?.remove();
      outgoing = selectedMedia.cloneNode(true);
      outgoing.classList.add('services-preview-outgoing');
      outgoing.setAttribute('aria-hidden', 'true');
      outgoing.inert = true;
      outgoing.addEventListener('animationend', (event) => event.currentTarget.remove(), { once: true });
      stage.append(outgoing);
    }
    selectedMedia = active.media;
    controls.forEach((control) => {
      const selected = control === active;
      control.button.setAttribute('aria-pressed', String(selected));
      control.media.hidden = control.media !== active.media;
    });
  }

  controls.forEach((control) => {
    control.button.addEventListener('click', () => select(control));
    control.button.addEventListener('focus', () => select(control));
    control.button.closest('.services-item').addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') select(control);
    });
  });
  motion.addEventListener('change', () => {
    if (motion.matches) outgoing?.remove();
  });
  const featured = block.closest('.home-services')
    ? controls.find(({ button }) => /^ui\/ux design$/i.test(button.textContent.trim()))
    : null;
  select(featured || controls[0]);
}
