import { S } from './state.js';
export function account(openSheet, toast) {
  const sheet = openSheet(
    `<h2 class="sect">Bewaar je toegang</h2>
  <p id="emailInfo"></p><form class="stack">
  <label for="email">E-mailadres</label><input id="email" type="email" required autocomplete="email" class="t">
  ${S.email ? '' : '<button class="btn kraft" value="link">Koppel mijn groepen</button>'}
  <button class="btn ghost" value="login">Inloglink aanvragen</button></form>
  <p class="note">Open de link op het apparaat waarop je verder wilt. Koppel eerst je huidige groepen voordat je naar een andere account wisselt.</p>
  <button id="closeAccount" class="btn ghost">Sluiten</button>`,
    'account'
  );
  sheet.querySelector('#closeAccount').onclick = () => sheet.remove();
  sheet.querySelector('#emailInfo').textContent = S.email
    ? 'Gekoppeld aan ' + S.email
    : 'Zonder koppeling kun je bij een nieuwe telefoon of gewiste browser je groepen en beheerrechten kwijtraken.';
  const form = sheet.querySelector('form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const email = form.querySelector('input').value.trim(),
      redirect = location.origin + location.pathname;
    const link = e.submitter?.value === 'link';
    if (
      !link &&
      S.mine.length &&
      !S.email &&
      !confirm('Je huidige groepen zijn nog niet gekoppeld. Inloggen kan de toegang vervangen. Doorgaan?')
    )
      return;
    form.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const { error } = link
      ? await S.sb.auth.updateUser({ email }, { emailRedirectTo: redirect })
      : await S.sb.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: redirect },
        });
    form.querySelectorAll('button').forEach((b) => (b.disabled = false));
    if (error) return toast('Dat lukte niet. Controleer het adres of probeer later opnieuw.');
    sheet.querySelector('#emailInfo').textContent =
      'Controleer je inbox en bevestig de link om verder te gaan.';
    form.remove();
  };
}

export async function disablePush() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub) {
    const { error } = await S.sb.from('push_subs').delete().eq('endpoint', sub.endpoint);
    if (error) throw error;
    await sub.unsubscribe();
  }
  localStorage.removeItem('tot-push');
}
