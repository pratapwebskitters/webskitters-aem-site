const fieldTypes = new Set(['text', 'email', 'tel', 'textarea', 'select', 'hidden']);

function buildField(row) {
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
  const fields = data.map(buildField).filter(Boolean);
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

export default function decorate(block) {
  const link = [...block.querySelectorAll('a[href]')].find((anchor) => {
    const url = new URL(anchor.href);
    return url.origin === window.location.origin && url.pathname.endsWith('.json');
  });
  if (!link) return;
  const panel = link.closest('.form > div > div');
  const schema = link.href;
  panel.classList.add('form-panel');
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
