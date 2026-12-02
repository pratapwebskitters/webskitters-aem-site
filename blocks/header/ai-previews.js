const uploads = 'https://www.webskitters.com/wp-content/uploads/';

const previews = {
  '/ai-services-and-solutions': ['2025/10/ser-bnr-img-new.webp', 'Explore intelligent automation, AI integration, and data-driven solutions.'],
  '/ai-development': ['2025/11/ai-developmentt.jpg', 'Build AI solutions that improve efficiency and support better decisions.'],
  '/ai-consulting': ['2025/10/ai-consulting.png', 'Plan scalable AI solutions around your business goals and workflows.'],
  '/ai-chatbot-development': ['2025/10/chatbot-development.png', 'Create custom chatbots for round-the-clock customer support.'],
  '/generative-ai-development': ['2025/10/generative-ai-development.png', 'Build generative AI tools for creative and operational workflows.'],
  '/ai-integration': ['2025/10/ai-integration.png', 'Connect AI to the systems and processes you already use.'],
  '/generative-ai-consulting': ['2025/10/generative-ai-consulting.png', 'Plan your generative AI roadmap, data strategy, and governance.'],
};

export default function decorateAiPreviews(panel, featured) {
  if (!featured) return;
  const services = panel.querySelector(':scope > li:has(> ul):not(:has(.header-ai-featured))');
  if (!services) return;
  services.classList.add('header-ai-services');
  featured.parentElement.classList.add('header-ai-preview-column');

  const preview = document.createElement('div');
  preview.className = 'header-ai-service-preview';
  preview.hidden = true;

  const title = document.createElement('strong');
  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  const description = document.createElement('p');
  const cta = document.createElement('a');
  cta.textContent = 'Explore Service';
  preview.append(title, image, description, cta);
  featured.after(preview);

  let active;
  services.querySelectorAll('a[href]').forEach((link) => {
    const path = new URL(link.href).pathname.replace(/^\/services\//, '/').replace(/\/$/, '');
    const data = previews[path];
    if (!data) return;
    const show = () => {
      if (active === link) return;
      active?.classList.remove('is-previewed');
      active = link;
      active.classList.add('is-previewed');
      const [file, copy] = data;
      title.textContent = link.textContent.trim();
      image.src = uploads + file;
      description.textContent = copy;
      cta.href = link.href;
      featured.hidden = true;
      preview.hidden = false;
    };
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') show();
    });
    link.addEventListener('focus', show);
  });

  panel.addEventListener('pointerleave', () => {
    if (panel.contains(document.activeElement)) return;
    active?.classList.remove('is-previewed');
    active = undefined;
    featured.hidden = false;
    preview.hidden = true;
  });
}
