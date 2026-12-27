import { S } from './state.js';

const CODE = /^[A-Z0-9]{8}$/;
const replaceWarning =
  'Je huidige groepen zijn nog niet gekoppeld. Inloggen kan de toegang vervangen. Doorgaan?';
const mayReplace = () => !S.mine.length || S.email || confirm(replaceWarning);

export function mailError(error) {
  if (error.code === 'email_exists')
    return 'Dit adres is al gekoppeld aan je groepen. Log hier in met een koppelcode.';
  if (error.status === 429)
    return 'Er zijn net al mails verstuurd. Gebruik een koppelcode of probeer het over een uur opnieuw.';
  return 'Dat lukte niet. Controleer het adres of probeer later opnieuw.';
}

export async function makeCode() {
  const { data, error } = await S.sb.functions.invoke('koppelcode', { body: { action: 'make' } });
  if (error) throw error;
  return data;
}

export async function useCode(input) {
  const code = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!CODE.test(code)) throw new Error('Een koppelcode heeft 8 tekens.');
  const { data, error } = await S.sb.functions.invoke('koppelcode', { body: { action: 'use', code } });
  if (error)
    throw new Error(
      error.context?.status === 404
        ? 'Deze code klopt niet of is verlopen. Maak een nieuwe code.'
        : 'Inloggen lukte niet. Controleer je internet en maak een nieuwe code.'
    );
  // Meldingen horen bij het oude account. Na het inloggen kun je ze opnieuw aanzetten.
  if (localStorage.getItem('tot-push') === S.uid) await disablePush().catch(() => {});
  const result = await S.sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
  if (result.error) throw new Error('Inloggen lukte niet. Maak een nieuwe code.');
}

export function account(openSheet, toast) {
  const codePart = S.email
    ? `<h3 class="part">Ook in de app op je beginscherm?</h3>
  <p>Maak hier een code en vul die daar in bij Inloggen. Zo zie je overal dezelfde groepen.</p>
  <button id="makeCode" class="btn kraft wide">Maak koppelcode</button>
  <p id="linkCode" class="linkcode" role="status" hidden></p>`
    : `<h3 class="part">Heb je al groepen?</h3>
  <p>Open Troep of Top in de browser waar je groepen staan. Tik daar op het poppetje en maak een koppelcode. Vul die hier in.</p>
  <form id="codeForm" class="stack">
  <label for="code">Koppelcode</label><input id="code" class="t" required maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD EFGH">
  <button class="btn kraft">Inloggen met code</button></form>`;
  const sheet = openSheet(
    `<h2 class="sect">Mijn toegang</h2>
  ${S.email ? '<p id="emailInfo"></p>' : ''}${codePart}
  <h3 class="part">${S.email ? 'Inloggen met een ander adres' : 'Of gebruik je e-mail'}</h3>
  ${S.email ? '' : '<p id="emailInfo"></p>'}<form id="mailForm" class="stack">
  <label for="email">E-mailadres</label><input id="email" type="email" required autocomplete="email" class="t">
  ${S.email ? '' : '<button class="btn ghost" value="link">Koppel mijn groepen</button>'}
  <button class="btn ghost" value="login">Inloglink aanvragen</button></form>
  <p class="note">Een link uit je mail opent in de browser. Gebruik voor de app op je beginscherm een koppelcode.</p>
  <button id="closeAccount" class="btn ghost">Sluiten</button>`,
    'account'
  );
  sheet.querySelector('#closeAccount').onclick = () => sheet.remove();
  sheet.querySelector('#emailInfo').textContent = S.email
    ? 'Gekoppeld aan ' + S.email
    : 'Koppel je e-mailadres, zodat je je groepen niet kwijtraakt bij een nieuwe telefoon of gewiste browser.';

  if (S.email) {
    const button = sheet.querySelector('#makeCode'),
      output = sheet.querySelector('#linkCode');
    button.onclick = async () => {
      button.disabled = true;
      try {
        const { code, minutes } = await makeCode();
        output.innerHTML = '<b></b><span></span>';
        output.querySelector('b').textContent = code.slice(0, 4) + ' ' + code.slice(4);
        output.querySelector('span').textContent =
          `Werkt één keer en ${minutes} minuten. Deel hem met niemand: met deze code log je in op jouw account.`;
        output.hidden = false;
        button.textContent = 'Maak een nieuwe code';
      } catch {
        toast('Code maken lukte niet. Controleer je internet en probeer het opnieuw.');
      }
      button.disabled = false;
    };
  } else {
    const codeForm = sheet.querySelector('#codeForm');
    codeForm.onsubmit = async (e) => {
      e.preventDefault();
      if (!mayReplace()) return;
      const button = codeForm.querySelector('button');
      button.disabled = true;
      try {
        // Na het wisselen van account herlaadt app.js de pagina met de juiste groepen.
        await useCode(codeForm.querySelector('input').value);
      } catch (error) {
        toast(error.message);
        button.disabled = false;
      }
    };
  }

  const form = sheet.querySelector('#mailForm');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const email = form.querySelector('input').value.trim(),
      redirect = location.origin + location.pathname;
    const link = e.submitter?.value === 'link';
    if (!link && !mayReplace()) return;
    form.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const { error } = link
      ? await S.sb.auth.updateUser({ email }, { emailRedirectTo: redirect })
      : await S.sb.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: redirect },
        });
    form.querySelectorAll('button').forEach((b) => (b.disabled = false));
    if (error) return toast(mailError(error), 6000);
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
