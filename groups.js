import { S } from './state.js';
import { I } from './art.js?v=roze1';
import { waLink, $, esc, ms, appLink, toast, ls, failMsg, me, nameOf } from './ui.js';

export function groups({
  openSheet,
  closeSheet,
  pushState,
  enablePush,
  disablePush,
  loadMembers,
  reloadGroup,
  go,
}) {
  async function openGroupSheet() {
    openSheet('<div id="gs"><div class="spin" style="margin:24px auto"></div></div>', 'group');
    const epoch = S.epoch;
    const { data, error } = await S.sb.rpc('invite_codes', { p_group: S.gid });
    if (epoch !== S.epoch) return;
    if (error) {
      closeSheet();
      toast(failMsg(error));
      return;
    }
    S.codes = data || {};
    fillGroupSheet();
  }
  function fillGroupSheet() {
    const box = $('#gs');
    if (!box || !S.group || !S.codes) return;
    const isCreator = S.group.created_by === S.uid;
    const uLink = S.codes.invite ? appLink('j-' + S.codes.invite) : '',
      rLink = S.codes.reviewer ? appLink('j-' + S.codes.reviewer) : '';
    const msgU = `Help je mee opruimen? Maak foto's van spullen in "${S.group.name}" via Troep of Top: ${uLink}`;
    const msgR = `Wil jij beslissen wat er weg mag in "${S.group.name}"? Gewoon swipen in Troep of Top: ${rLink}`;
    const mem = [...S.members.values()].sort((a, b) => ms(a.joined_at) - ms(b.joined_at));
    const ps = pushState();
    const pending = S.group.pending_reviewer,
      current = S.group.reviewer_id ? nameOf(S.group.reviewer_id) : '',
      owner = S.members.has(S.group.created_by) ? nameOf(S.group.created_by) : 'de beheerder';
    const takesOver = (who) => (current ? `${who} neemt het beslissen over van ${current}.` : '');
    let role = '';
    if (S.group.archived) role = '';
    else if (pending && isCreator)
      role = `<div class="invite"><b>${esc(nameOf(pending))} wil beslissen</b><p>${esc(takesOver(nameOf(pending)) || 'Er beslist nu nog niemand.')}</p>
    <div class="row"><button class="btn kraft" style="flex:1" data-rev="${esc(pending)}" data-ask="${esc(nameOf(pending))} laten beslissen?">Goedkeuren</button><button class="btn ghost" data-action="decline" data-ask="Aanvraag van ${esc(nameOf(pending))} afwijzen?">Afwijzen</button></div></div>`;
    else if (pending === S.uid)
      role = `<div class="invite"><b>Je wilt beslissen</b><p>${esc(owner)} moet dit nog goedkeuren.</p>
    <button class="btn ghost" data-action="decline" data-ask="Je aanvraag intrekken?">Aanvraag intrekken</button></div>`;
    else if (pending)
      role = `<div class="invite"><b>${esc(nameOf(pending))} wil beslissen</b><p>${esc(owner)} moet dit nog goedkeuren.</p></div>`;
    else if (S.group.reviewer_id !== S.uid)
      role = `<button class="btn kraft wide" ${isCreator ? `data-rev="${esc(S.uid)}"` : 'data-action="request"'} data-ask="${esc(`Wil jij beslissen in deze groep? ${takesOver('Jij')}${isCreator ? '' : ` ${owner} moet dit eerst goedkeuren.`}`)}">Ik wil beslissen</button>`;
    box.innerHTML = `<h3>${esc(S.group.name)}</h3>
  <div class="members">${mem.map((m) => `<div><span>${esc(m.name)}${m.user_id === S.uid ? ' (jij)' : ''}</span><span class="pill ${S.group.reviewer_id === m.user_id ? 'ch' : 'o'}">${S.group.reviewer_id === m.user_id ? 'Beslist' : "Maakt foto's"}</span></div>`).join('')}</div>
  ${role ? `<div style="margin-top:16px">${role}</div>` : ''}
  <div class="sect">Uitnodigen</div>
  ${
    rLink && !S.group.archived && !pending
      ? `<div class="invite"><b>${S.group.reviewer_id ? 'Link voor wie beslist' : 'Wie beslist er?'}</b><p>Voor de persoon die swipet, bijvoorbeeld je vader of je baas.${S.group.reviewer_id ? ' Diegene neemt het beslissen over.' : ''} De link werkt één keer. ${isCreator ? 'Jij keurt' : esc(owner) + ' keurt'} de aanvraag daarna goed.</p>
    <div class="row"><a class="btn wa" style="flex:1" href="${esc(waLink(msgR))}" target="_blank" rel="noopener">${I.chat} Via WhatsApp</a><button class="btn ghost" data-copy="r">Kopieer</button></div></div>`
      : ''
  }
  ${
    uLink && !S.group.archived
      ? `<div class="invite"><b>Wie helpt foto's maken?</b><p>Voor iedereen die spullen toevoegt.</p>
    <div class="row"><a class="btn wa" style="flex:1" href="${esc(waLink(msgU))}" target="_blank" rel="noopener">${I.chat} Via WhatsApp</a><button class="btn ghost" data-copy="u">Kopieer</button></div></div>`
      : ''
  }
  <div class="sect">Meldingen</div>
  <p class="small" style="margin:0 0 12px">${ps === 'on' ? 'Meldingen staan aan op dit apparaat.' : ps === 'denied' ? 'Meldingen zijn geblokkeerd. Zet ze aan in de instellingen van je browser.' : ps === 'ios-install' ? 'Op een iPhone: tik op Deel en kies "Zet op beginscherm". Open de app vanaf daar en zet hier meldingen aan.' : ps === 'unsupported' ? 'Deze browser kan geen meldingen ontvangen.' : 'Krijg een melding op je telefoon als er iets nieuws is.'}</p>
  ${ps === 'off' ? `<button class="btn kraft wide" id="gPush">Meldingen aanzetten</button>` : ''}
  ${ps === 'on' ? '<button class="btn ghost" id="pushOff">Meldingen uitzetten</button>' : ''}
  <div class="sect">Beheer</div><div class="stack">
  <button class="btn ghost" id="ownName">Mijn naam wijzigen</button>
  ${
    isCreator
      ? `
    ${mem
      .map(
        (
          m
        ) => `<div class="row"><button class="btn ghost" data-rev="${esc(m.user_id)}" ${S.group.reviewer_id === m.user_id ? 'disabled' : ''}>${esc(m.name)} laten beslissen</button>
    ${m.user_id !== S.uid ? `<button class="btn ghost" data-remove="${esc(m.user_id)}">Verwijder ${esc(m.name)}</button>` : ''}</div>`
      )
      .join('')}
    <button class="btn ghost" data-action="rotate">Links vernieuwen en aanvragen wissen</button>
    <button class="btn ghost" data-action="rename">Groepsnaam wijzigen</button>
    <button class="btn ghost" data-action="${S.group.archived ? 'unarchive' : 'archive'}">${S.group.archived ? 'Terugzetten' : 'Archiveren'}</button>
    <button class="btn ghost danger" data-action="delete">Groep verwijderen</button>`
      : '<button class="btn ghost danger" data-action="leave">Groep verlaten</button>'
  }
  </div>
  <div class="row" style="margin-top:24px"><button class="btn ghost wide" id="gClose">Sluiten</button></div>`;
    $('#gClose').onclick = closeSheet;
    const gp = $('#gPush');
    if (gp)
      gp.onclick = async () => {
        await enablePush();
        fillGroupSheet();
      };
    box.querySelectorAll('[data-copy]').forEach(
      (b) =>
        (b.onclick = async () => {
          try {
            await navigator.clipboard.writeText(b.dataset.copy === 'r' ? msgR : msgU);
            toast('Uitnodiging gekopieerd');
          } catch (e) {
            toast('Kopiëren lukt hier niet. Gebruik de WhatsApp-knop.');
          }
        })
    );
    if ($('#pushOff'))
      $('#pushOff').onclick = async () => {
        try {
          await disablePush();
          fillGroupSheet();
          toast('Meldingen staan uit');
        } catch {
          toast('Uitzetten mislukt');
        }
      };
    $('#ownName').onclick = async () => {
      const name = prompt('Jouw naam in deze groep', me().name)?.trim();
      if (!name) return;
      const { error } = await S.sb
        .from('members')
        .update({ name })
        .eq('group_id', S.gid)
        .eq('user_id', S.uid)
        .select()
        .single();
      if (error) return toast(failMsg(error));
      S.name = name;
      ls('tot-name', name);
      await loadMembers();
      fillGroupSheet();
    };
    box.querySelectorAll('[data-action],[data-rev],[data-remove]').forEach(
      (b) =>
        (b.onclick = async () => {
          const { action, rev, remove } = b.dataset,
            op = action || (rev ? 'review' : 'remove');
          let name = null;
          if (op === 'rename') {
            name = prompt('Nieuwe groepsnaam', S.group.name)?.trim();
            if (!name) return;
          } else if (op === 'delete') {
            name = prompt(
              'Alle spullen en de groep definitief verwijderen? Typ de groepsnaam: ' + S.group.name
            );
            if (name !== S.group.name) return;
          } else if (!confirm(b.dataset.ask || b.textContent.trim() + '?')) return;
          const epoch = S.epoch;
          b.disabled = true;
          const { error } = await S.sb.rpc('group_action', {
            p_group: S.gid,
            p_action: op,
            p_user: rev || remove || null,
            p_name: name,
          });
          b.disabled = false;
          if (epoch !== S.epoch) return;
          if (error) return toast(failMsg(error));
          closeSheet();
          S.codes = null;
          if (['delete', 'leave'].includes(op)) return go('');
          if (op === 'request') toast('Aanvraag verstuurd naar ' + owner + '.');
          await reloadGroup();
          if (epoch === S.epoch) openGroupSheet();
        })
    );
  }
  return { openGroupSheet, fillGroupSheet };
}
