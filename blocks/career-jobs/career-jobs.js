import { getMetadata } from '../../scripts/aem.js';
import { element } from '../../scripts/blog-feed.js';

function field(label, options) {
  const wrapper = element('label', 'career-field', label);
  const input = element(options.tag || 'input');
  Object.assign(input, { required: true, ...options.attributes });
  wrapper.append(input);
  return wrapper;
}

function openApplication(job) {
  const dialog = element('dialog', 'career-application');
  const form = element('form');
  const heading = element('h2', '', `Apply for ${job.title}`);
  heading.id = 'career-application-title';
  dialog.setAttribute('aria-labelledby', heading.id);
  const cancel = element('button', 'career-close', '×');
  cancel.type = 'button';
  cancel.setAttribute('aria-label', 'Close application');
  cancel.addEventListener('click', () => dialog.close());
  const submit = element('button', 'button primary', 'Submit Application');
  submit.type = 'submit';
  const resume = field('Résumé (PDF, DOC, or DOCX, up to 5 MB)', {
    attributes: { type: 'file', name: 'resume', accept: '.pdf,.doc,.docx' },
  });
  const fileInput = resume.querySelector('input');
  const status = element('p', 'career-application-status');
  status.setAttribute('role', 'status');

  const endpoint = URL.parse(getMetadata('career-application-endpoint'), window.location.origin);
  const canSubmit = !job.preview && endpoint?.origin === window.location.origin
    && /^https?:$/.test(endpoint.protocol) && endpoint.pathname !== '/';
  if (!canSubmit) {
    status.textContent = job.preview
      ? 'This role is a design preview. Applications are currently closed.'
      : 'Online applications are currently unavailable.';
    submit.disabled = true;
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    const valid = !file || (/\.(pdf|docx?)$/i.test(file.name) && file.size <= 5 * 1024 * 1024);
    fileInput.setCustomValidity(valid ? '' : 'Choose a PDF, DOC, or DOCX file no larger than 5 MB.');
  });

  form.append(
    cancel,
    heading,
    field('Full Name', { attributes: { name: 'name', autocomplete: 'name', maxLength: 150 } }),
    field('Email', { attributes: { name: 'email', type: 'email', autocomplete: 'email' } }),
    field('Phone', { attributes: { name: 'phone', type: 'tel', autocomplete: 'tel' } }),
    resume,
    field('Cover Letter (Optional)', {
      tag: 'textarea',
      attributes: {
        name: 'coverLetter', required: false, rows: 4, maxLength: 5000,
      },
    }),
    submit,
    status,
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!canSubmit || submit.disabled) return;
    const application = new FormData(form);
    application.set('position', job.title);
    submit.disabled = true;
    status.textContent = 'Submitting application…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body: application,
        signal: AbortSignal.timeout(30000),
        redirect: 'error',
      });
      if (!response.ok) throw new Error('Application request failed');
      form.reset();
      status.textContent = 'Your application was submitted.';
    } catch {
      submit.disabled = false;
      status.textContent = 'Your application could not be submitted. Please try again.';
    }
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
}

function jobCard(job) {
  const card = element('article', 'career-job');
  const head = element('div', 'career-job-head');
  const details = element('div', 'career-job-details');
  details.append(element('span', 'career-job-location', job.location), element('span', 'career-job-type', job.type));
  head.append(job.heading, details);
  const apply = element('button', 'button primary', 'Apply Now');
  apply.type = 'button';
  apply.addEventListener('click', () => openApplication(job));
  card.append(head, job.description, apply);
  return card;
}

function filterSelect(label, values) {
  const select = element('select');
  select.setAttribute('aria-label', label);
  select.append(new Option(label, ''));
  [...new Set(values.filter(Boolean))].sort().forEach((value) => {
    select.append(new Option(value, value));
  });
  return select;
}

export default function decorate(block) {
  const preview = block.classList.contains('preview');
  const jobs = [...block.children].flatMap((row) => {
    const [copy, location, department, type] = row.children;
    const heading = copy?.querySelector('h3');
    if (!heading) return [];
    return [{
      heading,
      title: heading.textContent.trim(),
      description: copy.querySelector('p') || element('p'),
      location: location?.textContent.trim() || '',
      department: department?.textContent.trim() || '',
      type: type?.textContent.trim() || '',
      preview,
    }];
  });
  block.id = 'open-positions';
  const filters = element('div', 'career-job-filters');
  const query = element('input');
  query.type = 'search';
  query.placeholder = 'Search Job Title';
  query.setAttribute('aria-label', 'Search Job Title');
  const department = filterSelect('Choose Department', jobs.map((job) => job.department));
  const type = filterSelect('Choose Work Type', jobs.map((job) => job.type));
  filters.append(element('h3', '', 'Open Positions'), query, department, type);
  if (preview) filters.append(element('p', 'career-job-preview', 'Preview roles · applications closed'));
  const results = element('div', 'career-job-results');
  const status = element('p', 'career-job-status');
  status.setAttribute('role', 'status');
  const cards = jobs.map((job) => ({ ...job, card: jobCard(job) }));
  results.append(status, ...cards.map(({ card }) => card));
  function update() {
    const keywords = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    cards.forEach((job) => {
      const matches = keywords.every((word) => job.title.toLowerCase().includes(word))
        && (!department.value || job.department === department.value)
        && (!type.value || job.type === type.value);
      job.card.hidden = !matches;
      if (matches) count += 1;
    });
    status.classList.toggle('career-job-count', count > 0);
    status.textContent = count ? `${count} matching ${count === 1 ? 'position' : 'positions'}` : 'No matching positions found.';
  }
  query.addEventListener('input', update);
  department.addEventListener('change', update);
  type.addEventListener('change', update);
  block.replaceChildren(filters, results);
  update();
}
