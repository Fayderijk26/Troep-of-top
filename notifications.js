import { S } from './state.js';
import { I } from './art.js?v=roze1';
import { CFG, $, toast, ls, myRole } from './ui.js';

export function notifications({ render }) {
  const isIOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function registerSW() {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  function pushState() {
    if (!pushSupported) return isIOS && !standalone ? 'ios-install' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission === 'granted' && ls('tot-push') === S.uid) return 'on';
    return 'off';
  }
  function b64(s) {
    const p = '='.repeat((4 - (s.length % 4)) % 4);
    const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(r, (c) => c.charCodeAt(0));
  }
  async function enablePush() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        toast('Meldingen staan uit. Je kunt ze later aanzetten in de instellingen van je browser.');
        render();
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub)
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64(CFG.vapid),
        });
      const j = sub.toJSON();
      const { error } = await S.sb.from('push_subs').upsert({ endpoint: j.endpoint, user_id: S.uid, sub: j });
      if (error) throw error;
      ls('tot-push', S.uid);
      toast('Meldingen staan aan');
    } catch (e) {
      toast('Meldingen aanzetten lukte niet op dit apparaat.');
    }
    render();
  }
  function pushBanner() {
    if (S.demo) return '';
    const st = pushState();
    const who = myRole() === 'reviewer' ? 'als er nieuwe spullen zijn' : 'als er beslist is';
    if (st === 'off')
      return `<div class="banner">${I.chat}<p>Krijg een melding ${who}.</p><button class="btn kraft" id="pushOn">Aanzetten</button></div>`;
    if (st === 'ios-install' && !ls('tot-ios-hide'))
      return `<div class="banner">${I.share}<p>Meldingen op je iPhone? Tik op Deel ${'&rarr;'} "Zet op beginscherm" en open de app vanaf daar.</p><button class="btn ghost" id="iosHide" aria-label="Verbergen">${I.x}</button></div>`;
    return '';
  }
  function bindBanner() {
    const b = $('#pushOn');
    if (b) b.onclick = enablePush;
    const h = $('#iosHide');
    if (h)
      h.onclick = () => {
        ls('tot-ios-hide', '1');
        render();
      };
  }
  async function notify(kind, count, keepalive, gid = S.gid) {
    if (!gid || gid === 'demo') return;
    try {
      await fetch(CFG.url.replace(/\/$/, '') + '/functions/v1/notify', {
        method: 'POST',
        keepalive: !!keepalive,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.token, apikey: CFG.key },
        body: JSON.stringify({ group_id: gid, kind, count }),
      });
    } catch (e) {
      /* een melding die niet aankomt is geen ramp */
    }
  }
  // De beoordelaar swipet vaak tientallen dingen achter elkaar: één melding per sessie, niet per swipe.
  function cancelVerdict() {
    if (pendingV) pendingV--;
  }
  let pendingV = 0,
    vTimer = null;
  function queueVerdict() {
    pendingV++;
    clearTimeout(vTimer);
    vTimer = setTimeout(() => flushVerdicts(), 180000);
  }
  function flushVerdicts(keepalive) {
    clearTimeout(vTimer);
    if (pendingV && S.gid) {
      notify('verdicts', pendingV, keepalive);
    }
    pendingV = 0;
  }
  return {
    registerSW,
    pushState,
    enablePush,
    pushBanner,
    bindBanner,
    notify,
    queueVerdict,
    flushVerdicts,
    cancelVerdict,
  };
}
