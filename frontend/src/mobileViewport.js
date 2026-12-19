const root = document.documentElement;
const viewport = window.visualViewport;
function syncViewport() {
  const height = viewport?.height || innerHeight;
  root.style.setProperty('--visible-height', height + 'px');
  root.style.setProperty('--visible-top', (viewport?.offsetTop || 0) + 'px');
  root.classList.toggle(
    'typing',
    Boolean(document.activeElement?.matches('input,textarea,[contenteditable=true]')),
  );
}
viewport?.addEventListener('resize', syncViewport);
viewport?.addEventListener('scroll', syncViewport);
window.addEventListener('resize', syncViewport);
document.addEventListener('focusin', syncViewport);
document.addEventListener('focusout', () => requestAnimationFrame(syncViewport));
syncViewport();
