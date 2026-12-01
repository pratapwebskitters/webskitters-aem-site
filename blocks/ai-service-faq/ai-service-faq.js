let group = 0;

export default function decorate(block) {
  const [intro, ...rows] = [...block.children];
  if (!intro) return;

  const list = document.createElement('div');
  list.className = 'ai-service-faq-list';
  group += 1;

  rows.forEach((row) => {
    const [question, answer] = row.children;
    if (!question?.textContent.trim() || !answer?.textContent.trim()) return;

    const details = document.createElement('details');
    details.name = `ai-service-faq-${group}`;
    details.open = !list.childElementCount;
    const summary = document.createElement('summary');
    summary.textContent = question.textContent.trim();
    details.append(summary, answer);
    list.append(details);
  });

  block.replaceChildren(intro, list);
}
