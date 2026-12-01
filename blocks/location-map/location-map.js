const homePins = {
  bengaluru: [69.08, 58.14, 'left'],
  delhi: [70.24, 50.41, 'above'],
  kolkata: [73.28, 52.16],
  mumbai: [68.05, 53.44, 'left'],
  california: [12.25, 44.39, 'above'],
  florida: [23.1, 48.65],
  delaware: [25.09, 41.13],
  manchester: [44.92, 27.84],
  london: [45.74, 31.6, 'left'],
};

export default function decorate(block) {
  const isHome = Boolean(document.querySelector('main > .home-hero'));
  const rows = [...block.children];
  const map = document.createElement('div');
  map.className = 'location-map-art';
  const award = document.createElement('img');
  award.className = 'location-map-award';
  award.src = new URL('./business-award.webp', import.meta.url).href;
  award.alt = 'Great British Entrepreneur Awards finalist';
  award.loading = 'lazy';

  const list = document.createElement('div');
  list.className = 'location-map-list';
  const groups = new Map();
  const countries = new Map();
  const card = document.createElement('div');
  card.className = 'location-map-card';
  card.setAttribute('aria-live', 'polite');

  const locations = rows.flatMap((row) => {
    const heading = row.querySelector('h3, h4');
    if (!heading) return [];
    const name = heading.textContent.trim();
    const label = isHome ? name.split(' / ')[0] : name;
    const city = label.toLowerCase();
    const coordinates = (row.children[1]?.textContent.trim() || '').split(/\s*,\s*/).map(Number);
    const homePin = isHome && Object.hasOwn(homePins, city) ? homePins[city] : null;
    const [x, y, labelPosition] = homePin || coordinates;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const description = heading.parentElement.querySelector('p')?.textContent.trim() || '';
    const groupName = /^development center\b/i.test(description) ? 'Development Centers' : 'International Offices';
    if (!groups.has(groupName)) {
      const group = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = groupName;
      const buttons = document.createElement('div');
      group.append(legend, buttons);
      list.append(group);
      groups.set(groupName, buttons);
    }
    const country = isHome && description.match(/\b(India|USA|United Kingdom|UK)$/i)?.[1];
    const countryLabel = country === 'United Kingdom' ? 'UK' : country;
    let destination = groups.get(groupName);
    if (countryLabel) {
      const key = `${groupName}:${countryLabel}`;
      if (!countries.has(key)) {
        const cities = document.createElement('div');
        cities.className = 'location-map-country';
        const title = document.createElement('span');
        title.textContent = countryLabel;
        cities.append(title);
        destination.append(cities);
        countries.set(key, cities);
      }
      destination = countries.get(key);
    }
    button.dataset.city = city;
    destination.append(button);

    let pin;
    if ([x, y].every((value) => Number.isFinite(value) && value >= 0 && value <= 100)) {
      pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'location-map-pin';
      pin.setAttribute('aria-label', label);
      if (isHome) {
        const pinLabel = document.createElement('span');
        pinLabel.textContent = label;
        pinLabel.className = 'location-map-pin-label';
        pinLabel.setAttribute('aria-hidden', 'true');
        pin.dataset.labelPosition = labelPosition || 'right';
        pin.append(pinLabel);
      }
      pin.style.insetInlineStart = `${x}%`;
      pin.style.insetBlockStart = `${y}%`;
      map.append(pin);
    }
    return [{ content: heading.parentElement, buttons: [button, pin].filter(Boolean) }];
  });
  if (!locations.length) return;

  if (isHome) {
    block.classList.add('location-map-home');
    const cityOrder = Object.keys(homePins);
    countries.forEach((country) => {
      const buttons = [...country.querySelectorAll('button')];
      buttons.sort((a, b) => {
        const rank = (button) => {
          const index = cityOrder.indexOf(button.dataset.city);
          return index < 0 ? cityOrder.length : index;
        };
        return rank(a) - rank(b);
      });
      country.append(...buttons);
    });
  }

  function select(location) {
    locations.forEach(({ buttons }, index) => {
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(locations[index] === location));
      });
    });
    card.hidden = !location;
    const content = [...(location?.content.childNodes || [])];
    card.replaceChildren(...content.map((node) => node.cloneNode(true)));
  }

  locations.forEach((location) => {
    location.buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const shouldClose = isHome && button.getAttribute('aria-pressed') === 'true';
        select(shouldClose ? null : location);
      });
    });
  });
  block.replaceChildren(award, map, list, card);
  select(isHome ? null : locations[0]);
}
