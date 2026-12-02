const webSubgroups = {
  'MEAN Stack': [['Node.js', 'node-js-development'], ['Angular', 'angular-js-development']],
  'MERN Stack': [['React', 'react-js-development'], ['Node.js', 'node-js-development']],
  'Open Source Technology': [['Drupal', 'drupal-development'], ['Python', 'python-development']],
  'E-Commerce': [['WooCommerce', 'woocommerce-development'], ['Magento', 'magento-development'], ['Shopify', 'shopify-development']],
  WordPress: [['Elementor', 'elementor-development']],
  CMS: [
    ['Webflow', 'webflow'], ['Wix', 'wix'], ['Squarespace', 'squarespace-development'],
    ['HubSpot', 'hubspot'], ['GoHighLevel', 'gohighlevel'], ['Adobe Experience Manager', 'adobe-experience-manager'],
  ],
};

export default function decorateServiceGroups(panel) {
  const category = [...panel.querySelectorAll(':scope > li > ul > li')]
    .find((row) => row.querySelector(':scope > p, :scope > a')?.textContent.trim() === 'Web Development');
  if (!category) return;

  category.classList.add('header-services-web');
  category.querySelectorAll(':scope > ul > li').forEach((row) => {
    const label = row.querySelector(':scope > p, :scope > a');
    const title = label?.textContent.trim();
    if (!title) return;
    const authored = row.querySelector(':scope > ul');
    const entries = webSubgroups[title];
    if (!authored && !entries) return;

    const php = title === 'PHP Framework';
    const links = authored || document.createElement('ul');
    const overview = php
      ? [...links.querySelectorAll('a')].find((link) => link.textContent.trim() === title)
      : row.querySelector(':scope > a');
    const overviewRow = php ? overview?.closest('li') : null;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const text = document.createElement('span');
    text.textContent = title;
    summary.append(overview || text);
    overviewRow?.remove();

    if (!authored) {
      entries.forEach(([name, slug]) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `/services/${slug}`;
        link.textContent = name;
        item.append(link);
        links.append(item);
      });
    }
    details.name = 'header-web-service-groups';
    details.open = php;
    details.append(summary, links);
    row.replaceChildren(details);
  });
}
