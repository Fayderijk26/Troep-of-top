// Laat een vel met je vinger omlaag schuiven om het te sluiten.
const CLOSE_AT = 110; // zo ver slepen sluit altijd
const FLICK = 0.5; // px per ms, een snelle veeg sluit eerder

export function shouldClose(dy, speed) {
  return dy > CLOSE_AT || (dy > 30 && speed > FLICK);
}

const changed = (sheet) =>
  [...sheet.querySelectorAll('textarea,input')].some((f) => f.value !== f.defaultValue);

// Midden in een vel mag alleen slepen als er niets te scrollen of kwijt te raken valt.
function mayDrag(target, sheet) {
  if (target.closest('.grab')) return true;
  if (target === document.activeElement && target.matches('textarea,input')) return false;
  for (let el = target; el; el = el.parentElement) {
    if (el.scrollTop > 0) return false;
    if (el === sheet) break;
  }
  return !changed(sheet);
}

export function dragToClose(scrim, close) {
  const sheet = scrim.querySelector('.sheet');
  let d = null;
  function back() {
    d = null;
    sheet.style.transition = 'transform .2s ease-out';
    sheet.style.transform = '';
  }
  sheet.addEventListener(
    'touchstart',
    (e) => {
      if (d?.dragging) return back();
      d = null;
      if (e.touches.length > 1 || !mayDrag(e.target, sheet)) return;
      const t = e.touches[0];
      d = { x: t.clientX, y: t.clientY, dy: 0, at: e.timeStamp, speed: 0, dragging: false };
    },
    { passive: true }
  );
  // Niet passief: iOS scrolt anders zelf zodra de eerste beweging niet wordt tegengehouden.
  sheet.addEventListener(
    'touchmove',
    (e) => {
      if (!d) return;
      const t = e.touches[0],
        dy = t.clientY - d.y;
      if (!d.dragging) {
        const dx = Math.abs(t.clientX - d.x);
        if (!dx && !dy) return;
        if (dy <= dx || !e.cancelable) return (d = null);
        d.dragging = true;
        sheet.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      d.speed = (d.speed + (dy - d.dy) / Math.max(1, e.timeStamp - d.at)) / 2;
      d.dy = dy;
      d.at = e.timeStamp;
      sheet.style.transform = `translateY(${Math.max(0, dy)}px)`;
    },
    { passive: false }
  );
  sheet.addEventListener('touchend', (e) => {
    if (!d?.dragging) return (d = null);
    // Wie eerst stilhoudt en dan loslaat, veegt niet.
    const speed = e.timeStamp - d.at > 100 ? 0 : d.speed;
    if (!shouldClose(d.dy, speed)) return back();
    d = null;
    sheet.style.transition = 'transform .2s ease-in';
    sheet.style.transform = 'translateY(100%)';
    scrim.style.pointerEvents = 'none';
    setTimeout(() => scrim.isConnected && close(), 200);
  });
  sheet.addEventListener('touchcancel', () => (d?.dragging ? back() : (d = null)));
}
