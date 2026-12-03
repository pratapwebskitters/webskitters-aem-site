const fieldTypes = new Set(['text', 'email', 'tel', 'textarea', 'select', 'hidden']);

function buildField(row, insetLabels) {
  const {
    Name: name, Type: type, Label: label, Required: required, Options: options, Value: value,
  } = row;
  if (!/^[a-z][a-z0-9_]*$/i.test(name) || !fieldTypes.has(type)) return null;
  if (type === 'hidden' && name !== 'access_key') return null;

  const tag = ['textarea', 'select'].includes(type) ? type : 'input';
  const input = document.createElement(tag);
  if (tag === 'input') input.type = type;
  input.name = name;
  if (type === 'hidden') {
    input.value = value || '';
    return input;
  }

  input.required = /^(yes|true|1)$/i.test(required);
  if (['name', 'email', 'tel'].includes(name)) input.autocomplete = name;
  if (type === 'tel') input.autocomplete = 'tel';
  if (type === 'select') {
    input.add(new Option('Choose a service', ''));
    (options || '').split('|').map((option) => option.trim()).filter(Boolean).forEach((option) => {
      input.add(new Option(option, option));
    });
  } else if (type === 'textarea') {
    input.rows = 4;
  }

  const field = document.createElement('label');
  field.className = 'form-field';
  const caption = document.createElement('span');
  caption.textContent = `${label || name}${input.required ? ' *' : ''}`;
  if (insetLabels && tag !== 'select') input.placeholder = caption.textContent;
  field.append(caption, input);
  return field;
}

async function readSchema(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Form definition unavailable');
  const { data } = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid form definition');
  return data;
}

async function loadForm(schema, panel, status) {
  let data;
  try {
    data = await readSchema(schema);
    if (!data.some(({ Type }) => fieldTypes.has(Type))) throw new Error('Empty form definition');
  } catch (error) {
    if (new URL(schema).pathname !== '/contact-form.json') throw error;
    data = await readSchema(new URL('./default-fields.json', import.meta.url));
  }
  const form = document.createElement('form');
  const insetLabels = panel.closest('.form-home') !== null;
  const fields = data.map((row) => buildField(row, insetLabels)).filter(Boolean);
  if (!fields.some((field) => field.matches('label'))) throw new Error('Missing form fields');

  const submit = document.createElement('button');
  submit.className = 'button primary';
  submit.type = 'submit';
  submit.textContent = 'Submit';
  const target = data.find(({ Name, Type }) => Name === 'crm_webhook' && Type === 'config')?.Value;
  const contact = target ? new URL(target, window.location.origin) : null;
  const endpoint = contact?.origin === window.location.origin ? contact : null;
  submit.disabled = !endpoint;
  status.textContent = endpoint ? '' : 'Online submission is unavailable. Please contact us by email.';
  form.append(...fields, submit);
  status.before(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!endpoint || submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Sending…';
    try {
      const result = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        redirect: 'error',
      });
      if (!result.ok) throw new Error('Submission failed');
      form.reset();
      status.textContent = 'Thank you. Your message was sent.';
    } catch {
      status.textContent = 'Your message could not be sent. Please try again or contact us by email.';
    } finally {
      submit.disabled = false;
    }
  });
  panel.removeAttribute('aria-busy');
}

function decorateContactCard(block, panel) {
  block.classList.add('form-home');
  const intro = [...panel.parentElement.children].find((element) => element !== panel);
  const stats = intro?.querySelector('ul');
  const metrics = [
    ['experts', /in-house experts/i],
    ['awards', /awards across/i],
    ['customers', /customers worldwide/i],
    ['reviews', /five-star reviews/i],
    ['msme', /MSME Award/i],
    ['years', /years in service/i],
  ];
  const items = [...(stats?.children || [])];
  const ordered = metrics.map(([, pattern]) => (
    items.find((item) => pattern.test(item.textContent))
  ));
  if (ordered.every(Boolean) && new Set(ordered).size === ordered.length) {
    ordered.forEach((item, index) => {
      const [name] = metrics[index];
      const icon = document.createElement('img');
      icon.src = new URL(`./contact-${name}.svg`, import.meta.url).href;
      icon.alt = '';
      icon.width = 48;
      icon.height = 48;
      icon.loading = 'lazy';
      const text = document.createElement('span');
      text.append(...item.childNodes);
      if (name === 'msme' && !text.querySelector('strong')) {
        const title = document.createElement('strong');
        title.textContent = 'MSME';
        text.prepend(title);
      }
      item.append(icon, text);
    });
    stats.prepend(...ordered);
    stats.classList.add('form-contact-metrics');
  }

  const next = intro?.querySelector('h3');
  if (!next || intro.querySelector('a[href*="linkedin.com"]')) return;
  const social = document.createElement('div');
  social.className = 'form-contact-social';
  const label = document.createElement('span');
  label.textContent = 'Follow Us:';
  social.append(label);
  [
    ['x', 'X', 'https://x.com/webskitters'],
    ['instagram', 'Instagram', 'https://www.instagram.com/webskitters/'],
    ['youtube', 'YouTube', 'https://www.youtube.com/@webskitters'],
    ['linkedin', 'LinkedIn', 'https://www.linkedin.com/company/webskitters/'],
  ].forEach(([name, title, url]) => {
    const link = document.createElement('a');
    link.href = url;
    const icon = document.createElement('img');
    icon.src = new URL(`../../icons/social-${name}.svg`, import.meta.url).href;
    icon.alt = title;
    icon.width = 18;
    icon.height = 18;
    icon.loading = 'lazy';
    link.append(icon);
    social.append(link);
  });
  next.before(social);
}

export default function decorate(block) {
  const link = [...block.querySelectorAll('a[href]')].find((anchor) => {
    const url = new URL(anchor.href);
    return url.origin === window.location.origin && url.pathname.endsWith('.json');
  });
  if (!link) return;
  const panel = link.closest('.form > div > div');
  const schema = link.href;
  panel.classList.add('form-panel');
  if (document.querySelector('main.case-study-detail')) block.id ||= 'case-contact';
  const usesContactCard = document.querySelector('main:is(.blog-post, .case-study-detail, .case-studies-hub), main > :is(.home-hero, .ai-service-banner-container, .work-panels-container, .ux-design-container, .events-highlight, .awards-banner, .career-banner, .workplace-banner, .hire-us-intro)');
  if (usesContactCard && new URL(schema).pathname === '/contact-form.json') {
    decorateContactCard(block, panel);
  }
  link.closest('p')?.remove();
  const status = document.createElement('p');
  status.className = 'form-status';
  status.setAttribute('role', 'status');
  status.textContent = 'Loading contact form…';
  panel.append(status);
  panel.setAttribute('aria-busy', 'true');

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadForm(schema, panel, status).catch(() => {
      status.textContent = 'The contact form could not be loaded. Please contact us by email.';
      panel.removeAttribute('aria-busy');
    });
  }, { rootMargin: '400px' });
  observer.observe(block);
}
