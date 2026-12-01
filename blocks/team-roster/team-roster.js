export default function decorate(block) {
  block.querySelectorAll('img').forEach((image) => {
    image.loading = 'lazy';

    const picture = image.closest('picture');
    const source = image.getAttribute('src');
    const width = Number(image.getAttribute('width'));
    if (!picture || !source || !width || width > 320) return;

    const original = new URL(source, document.baseURI);
    if (original.origin !== window.location.origin || !/\/media_[a-f\d]+\.webp$/i.test(original.pathname)) return;

    const variants = [...picture.querySelectorAll('source')];
    if (!variants.every((variant) => {
      const candidate = variant.getAttribute('srcset');
      if (!candidate || /[\s,]/.test(candidate)) return false;
      const url = new URL(candidate, document.baseURI);
      return url.origin === original.origin && url.pathname === original.pathname;
    })) return;

    // These uploads are already small WebP thumbnails. Keep the original encoding.
    original.searchParams.delete('width');
    original.searchParams.delete('format');
    original.searchParams.delete('optimize');
    image.src = original.href;
    variants.forEach((variant) => variant.remove());
  });
}
