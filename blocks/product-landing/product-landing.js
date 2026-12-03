const assets = '/products/assets/';

function setupTabs(tabs, activate) {
  if (!tabs.length) return;
  const select = (index) => {
    tabs.forEach((tab, i) => {
      tab.classList.toggle('active', i === index);
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    activate(index);
  };
  tabs.forEach((tab, index) => {
    tab.type = 'button';
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', (event) => {
      const offsets = {
        ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1,
      };
      let next = index;
      if (Object.hasOwn(offsets, event.key)) {
        next = (index + offsets[event.key] + tabs.length) % tabs.length;
      } else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  select(0);
}

function setupProduct(root, official) {
  const analytics = [...root.querySelectorAll('.analytic-tab')];
  const examples = {
    people: ['nw-camera-feed.webp', 'Person count', 'People counted in the selected camera view'],
    safety: ['safety-checks.webp', 'Safety & dress checks', 'Safety gear and dress-code checks for your selected feed'],
    faces: ['face-recognition.webp', 'Face recognition', 'Review face detections and their timestamps in one place'],
    objects: ['object.webp', 'Object detection', 'Example object events appear in timestamped detection history'],
  };
  const alertTitles = {
    safety: ['Safety gear detected', 'Dress check', 'Safety check'],
    faces: ['Face detected', 'Unknown face', 'Face detected'],
    objects: ['Laptop detected', 'Phone detected', 'Chair detected'],
  };
  const alerts = [...root.querySelectorAll('#alert-list .alert-row strong')];
  const originalTitles = alerts.map((alert) => alert.textContent);
  setupTabs(analytics, (index) => {
    const key = analytics[index].dataset.analytic;
    const [image, title, caption] = examples[key];
    alerts.forEach((alert, i) => {
      alert.textContent = alertTitles[key]?.[i] || originalTitles[i];
    });
    root.querySelector('#analytics-image').src = `${assets}images/${image}`;
    root.querySelector('#selected-view').textContent = title;
    root.querySelector('#detection-caption').textContent = caption;
    root.querySelector('#analytics-panel').setAttribute('aria-labelledby', analytics[index].id);
  });
  const tabs = [...root.querySelectorAll('.dls-workspace-tab-nav-btn')];
  const views = [...root.querySelectorAll('.each-dls-workspace-lwr-tab-view')];
  tabs[0]?.parentElement.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    const view = views[index];
    if (!view) return;
    tab.id ||= `dealsquare-tab-${index}`;
    view.id ||= `dealsquare-panel-${index}`;
    view.setAttribute('role', 'tabpanel');
    view.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', view.id);
  });
  setupTabs(tabs, (index) => {
    views.forEach((view, i) => {
      view.classList.toggle('active', i === index);
      view.classList.toggle('show', i === index);
      view.setAttribute('aria-hidden', String(i !== index));
    });
  });
  root.querySelectorAll('.counter-value[data-count]').forEach((counter) => {
    const { count, prefix = '', suffix = '' } = counter.dataset;
    counter.textContent = `${prefix}${Number(count).toFixed(2)}${suffix}`;
  });
  root.querySelector('.knowriva-solution')?.classList.add('is-content-visible', 'is-steps-visible');
  root.querySelector('.knowriva-solution-rings')?.classList.add('is-visible');
  const banner = root.querySelector('#banner-animation');
  if (banner) {
    const image = document.createElement('img');
    image.src = `${assets}knowriva/images/banner-preview.webp`;
    image.alt = '';
    banner.replaceChildren(image);
  }
  root.querySelectorAll('.modal').forEach((modal) => modal.remove());
  const demo = `${official}#${root.querySelector('form')?.closest('section')?.id || 'demo'}`;
  root.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      window.location.assign(demo);
    });
    form.querySelectorAll('[type="submit"]').forEach((button) => {
      button.title = 'Continue to the Webskitters demo form';
    });
  });
  root.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-bs-toggle="modal"], a[href^="#"]');
    if (!trigger) return;
    const hash = trigger.getAttribute('href');
    const target = hash?.length > 1 && root.querySelector(`#${CSS.escape(hash.slice(1))}`);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    } else if (trigger.matches('[data-bs-toggle="modal"]')) {
      event.preventDefault();
      window.location.assign(demo);
    }
  });
}

export default async function decorate(block) {
  const link = block.querySelector('a[href]');
  const file = link && new URL(link.href);
  if (!file || file.origin !== window.location.origin
    || !/^\/products\/assets\/content\/[a-z-]+\.json$/.test(file.pathname)) return;
  const response = await fetch(file);
  if (!response.ok) return;
  const { markup, url } = await response.json();
  const documentSource = new DOMParser().parseFromString(markup, 'text/html');
  const source = documentSource.querySelector('main');
  if (!source) return;
  const root = document.createElement('div');
  root.id = source.id;
  root.className = `product-page ${source.id}-page`;
  root.append(...source.childNodes);
  setupProduct(root, url);

  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const styles = ['reference.css', 'overrides.css'].map((name) => {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = assets + name;
    return style;
  });
  const loaded = styles.map((style) => new Promise((resolve) => {
    style.addEventListener('load', resolve, { once: true });
    style.addEventListener('error', resolve, { once: true });
  }));
  host.hidden = true;
  shadow.append(...styles, root);
  block.append(host);
  await Promise.all(loaded);
  host.hidden = false;
  block.replaceChildren(host);
}
