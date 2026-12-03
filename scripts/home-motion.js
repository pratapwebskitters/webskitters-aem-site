const cards = [
  '.stats-grid > div:not(.stats-grid-intro)', '.benefit-cards-card',
  '.case-study-carousel-card', '.testimonials-card', '.logo-wall.technology > div',
  '.ux-design:is(.offerings, .models, .elements) > div:has(h3)',
  '.career.figures > div:has(strong):not(:has(h2))',
  '.healthcare-features-card', '.ai-service-cards > div:has(h3)',
].join(', ');

export default function revealSections(main) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      if (!reduced.matches && !target.matches(':focus-within')) target.classList.add('motion-reveal');
    });
  });

  const targets = main.querySelectorAll(`:is(h2, ${cards})`);
  const groups = new Map();
  targets.forEach((target) => {
    const section = target.closest('.section');
    if (!section || section === main.firstElementChild
      || target.getBoundingClientRect().top < window.innerHeight) return;
    if (target.matches(cards)) {
      const parent = target.parentElement;
      const index = groups.get(parent) || 0;
      target.style.setProperty('--motion-delay', `${(index % 4) * 120}ms`);
      groups.set(parent, index + 1);
    }
    observer.observe(target);
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) observer.disconnect();
  });
}
