// Troep of Top: eenmalige koppelcode om op een ander apparaat of in de beginscherm-app in te loggen.
// { action: 'make' } geeft een ingelogd account een code. { action: 'use', code } ruilt die voor een inlogtoken.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 8;
const MINUTES = 10;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

function newCode() {
  let code = '';
  while (code.length < LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    // Sla de laatste waarden over, zodat elk teken even vaak voorkomt.
    if (byte < 256 - (256 % ALPHABET.length)) code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}
async function hash(code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'alleen POST' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !who?.user) return json({ error: 'niet ingelogd' }, 401);

  let body: { action?: string; code?: string } | null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  if (body?.action === 'make') {
    if (!who.user.email || !who.user.email_confirmed_at) return json({ error: 'geen e-mailadres' }, 403);
    const code = newCode();
    // Eén code per account: een nieuwe code vervangt de vorige.
    const { error } = await admin.from('link_codes').upsert({
      user_id: who.user.id,
      code_hash: await hash(code),
      expires_at: new Date(Date.now() + MINUTES * 60000).toISOString(),
    });
    if (error) return json({ error: 'maken mislukt' }, 500);
    return json({ code, minutes: MINUTES });
  }

  if (body?.action === 'use') {
    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== LENGTH) return json({ error: 'onbekende code' }, 404);
    // Verwijderen en ophalen in één stap: een code werkt maar één keer.
    const { data: row, error } = await admin
      .from('link_codes')
      .delete()
      .eq('code_hash', await hash(code))
      .gt('expires_at', new Date().toISOString())
      .select('user_id')
      .maybeSingle();
    if (error) return json({ error: 'inloggen mislukt' }, 500);
    if (!row) return json({ error: 'onbekende code' }, 404);
    const { data: owner } = await admin.auth.admin.getUserById(row.user_id);
    if (!owner?.user?.email) return json({ error: 'inloggen mislukt' }, 500);
    // generateLink verstuurt zelf geen e-mail.
    const link = await admin.auth.admin.generateLink({ type: 'magiclink', email: owner.user.email });
    if (link.error) return json({ error: 'inloggen mislukt' }, 500);
    return json({ token_hash: link.data.properties.hashed_token });
  }

  return json({ error: 'ongeldige aanvraag' }, 400);
});
