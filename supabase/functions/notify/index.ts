// Troep of Top: stuurt pushmeldingen naar de andere leden van een groep.
// Geheimen (Edge Functions > Secrets): VAPID_PRIVATE_JWK (de JSON uit setup) en VAPID_CONTACT (mailto:...).
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { buildPushHTTPRequest } from 'npm:@pushforge/builder@2.0.4';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const plural = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'alleen POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !who?.user) return json({ error: 'niet ingelogd' }, 401);
  const me = who.user.id;

  let body: { group_id?: string; kind?: string; count?: number; text?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'ongeldige aanvraag' }, 400);
  }
  const gid = String(body.group_id || '');
  const kind = String(body.kind || '');
  const count = Math.max(1, Math.min(9999, Number(body.count) || 1));
  if (
    !/^[0-9a-f-]{36}$/.test(gid) ||
    !['new_items', 'verdicts', 'changed', 'answer', 'info', 'cleanup'].includes(kind)
  )
    return json({ error: 'ongeldige aanvraag' }, 400);

  if (kind === 'cleanup') {
    // De database vult de wachtrij bij het verwijderen. Vertrouw geen paden van de client.
    const { data: job } = await admin
      .from('photo_cleanup')
      .select('group_id')
      .eq('group_id', gid)
      .eq('requested_by', me)
      .maybeSingle();
    if (!job) return json({ error: 'geen opdracht' }, 403);
    const bucket = admin.storage.from('photos');
    for (let batch = 0; batch < 100; batch++) {
      const { data, error } = await bucket.list(gid, { limit: 100 });
      if (error || !data) return json({ error: 'ophalen mislukt' }, 500);
      if (!data.length) {
        await admin.from('photo_cleanup').delete().eq('group_id', gid);
        return json({ done: true });
      }
      const paths = data.map((f) => gid + '/' + f.name);
      const result = await bucket.remove(paths);
      if (result.error) return json({ error: 'opruimen mislukt' }, 500);
    }
    return json({ error: 'nog niet klaar' }, 503);
  }

  const { data: group } = await admin.from('groups').select('id,name,reviewer_id').eq('id', gid).single();
  const { data: members } = await admin.from('members').select('user_id,name').eq('group_id', gid);
  if (!group || !members?.some((m) => m.user_id === me)) return json({ error: 'geen lid' }, 403);
  const myName = members.find((m) => m.user_id === me)?.name || 'Iemand';

  let targets: string[] = [];
  let title = group.name,
    text = '';
  if (kind === 'new_items' || kind === 'answer') {
    if (!group.reviewer_id || group.reviewer_id === me) return json({ sent: 0 });
    targets = [group.reviewer_id];
    text =
      kind === 'answer'
        ? `${myName} heeft een vraag beantwoord. Bekijk het voorwerp opnieuw.`
        : `${myName} heeft ${plural(count, 'nieuw ding', 'nieuwe dingen')} toegevoegd. Swipen maar!`;
  } else {
    if (group.reviewer_id !== me) return json({ error: 'alleen de beoordelaar' }, 403);
    targets = members.map((m) => m.user_id).filter((id) => id !== me);
    text =
      kind === 'info'
        ? `${myName} vraagt om meer informatie. Kijk bij Actie nodig.`
        : kind === 'changed'
          ? `${myName} heeft een besluit veranderd. Kijk bij Uitslag.`
          : `${myName} heeft over ${plural(count, 'ding', 'dingen')} beslist. Kijk wat weg mag.`;
  }
  if (!targets.length) return json({ sent: 0 });

  const { data: subs } = await admin.from('push_subs').select('endpoint,sub').in('user_id', targets);
  // Sleutels uit Secrets, of anders uit de tabel app_secrets (alleen leesbaar voor de server).
  const { data: secretRows } = await admin.from('app_secrets').select('name,value');
  const secret = (n: string) => Deno.env.get(n) || secretRows?.find((r) => r.name === n)?.value;
  const privateJWK = secret('VAPID_PRIVATE_JWK')!;
  const adminContact = secret('VAPID_CONTACT') || 'mailto:noreply@example.com';
  let sent = 0;
  for (const s of subs || []) {
    try {
      const {
        endpoint,
        headers,
        body: payload,
      } = await buildPushHTTPRequest({
        privateJWK,
        subscription: s.sub,
        message: {
          payload: { title, body: text, url: `#g-${gid}`, tag: `${gid}-${kind}` },
          adminContact,
          options: { ttl: 86400, urgency: 'normal', topic: kind.replace(/_/g, '') },
        },
      });
      const r = await fetch(endpoint, { method: 'POST', headers, body: payload });
      if (r.status === 404 || r.status === 410)
        await admin.from('push_subs').delete().eq('endpoint', s.endpoint);
      else if (r.ok) sent++;
    } catch (_e) {
      /* één kapot abonnement mag de rest niet tegenhouden */
    }
  }
  return json({ sent });
});
