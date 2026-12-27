// Houdt het actieve tekstveld boven de tabbalk en boven het schermtoetsenbord.
export function overlap(field, limit, gap = 12) {
  return Math.max(0, Math.min(field.bottom + gap - limit, field.top - gap));
}
export function keepFieldsVisible(main) {
  const view = globalThis.visualViewport;
  function show() {
    const field = document.activeElement;
    if (!field?.matches?.('textarea, input.t') || !main.contains(field)) return;
    const nav = document.querySelector('nav.tabs')?.getBoundingClientRect().top ?? innerHeight;
    const limit = Math.min(nav, view ? view.offsetTop + view.height : innerHeight);
    const by = overlap(field.getBoundingClientRect(), limit);
    if (by) scrollBy(0, by);
  }
  main.addEventListener?.('focusin', () => requestAnimationFrame(show));
  view?.addEventListener('resize', () => {
    // Bij inzoomen verandert de hoogte ook; dat is geen toetsenbord.
    const hidden = view.scale > 1.05 ? 0 : innerHeight - view.height;
    document.documentElement.style.setProperty('--keyboard', (hidden > 120 ? hidden : 0) + 'px');
    requestAnimationFrame(show);
  });
}
