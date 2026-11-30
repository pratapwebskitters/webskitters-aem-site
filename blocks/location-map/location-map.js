export default function decorate(block) {
  const rows = [...block.children];
  const map = document.createElement('div');
  map.className = 'location-map-art';
  const list = document.createElement('div');
  list.className = 'location-map-list';
  list.setAttribute('aria-label', 'Office locations');
  const card = document.createElement('div');
  card.className = 'location-map-card';
  card.setAttribute('aria-live', 'polite');

  const locations = rows.flatMap((row) => {
    const heading = row.querySelector('h3, h4');
    if (!heading) return [];
    const [x, y] = (row.children[1]?.textContent.trim() || '').split(/\s*,\s*/).map(Number);
    const label = heading.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    list.append(button);

    let pin;
    if ([x, y].every((value) => Number.isFinite(value) && value >= 0 && value <= 100)) {
      pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'location-map-pin';
      pin.setAttribute('aria-label', label);
      pin.style.insetInlineStart = `${x}%`;
      pin.style.insetBlockStart = `${y}%`;
      map.append(pin);
    }
    return [{ content: heading.parentElement, buttons: [button, pin].filter(Boolean) }];
  });
  if (!locations.length) return;

  function select(location) {
    locations.forEach(({ buttons }, index) => {
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(locations[index] === location));
      });
    });
    card.replaceChildren(...[...location.content.childNodes].map((node) => node.cloneNode(true)));
  }

  locations.forEach((location) => {
    location.buttons.forEach((button) => button.addEventListener('click', () => select(location)));
  });
  block.replaceChildren(map, list, card);
  select(locations[0]);
}
