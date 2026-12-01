export default function enableMouseDrag(track) {
  let drag;
  let moved = false;

  track.addEventListener('pointerdown', (event) => {
    moved = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || track.scrollWidth <= track.clientWidth) return;
    drag = { id: event.pointerId, x: event.clientX, scrollLeft: track.scrollLeft };
  });

  track.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (!moved && Math.abs(distance) < 5) return;
    if (!moved) {
      moved = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }
    track.scrollLeft = drag.scrollLeft - distance;
  });

  ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach((type) => {
    track.addEventListener(type, (event) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      track.classList.remove('is-dragging');
    });
  });
  track.addEventListener('dragstart', (event) => event.preventDefault());
  track.addEventListener('click', (event) => {
    if (!moved || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
}
