# Troep of Top

Samen opruimen, één swipe per ding. Uploaders maken foto's van spullen, één beoordelaar per groep swipet: rechts is houden, links is weg. Uploaders zien de uitslag en vinken af wat echt weg is.

## Hoe het in elkaar zit

- **Website:** gewone HTML, CSS en JavaScript (`index.html`, `style.css`, `app.js`), zonder bouwstap. Draait op GitHub Pages.
- **Supabase (gratis plan):** database met toegangsregels, inloggen zonder account (anoniem), live bijwerken, foto-opslag en de functie `notify` voor pushmeldingen.
- **Pushmeldingen:** standaard Web Push met VAPID-sleutels, verstuurd door de Edge Function. Op een iPhone alleen als de app via "Zet op beginscherm" is geïnstalleerd (iOS 16.4+).
- **Wakker houden:** `.github/workflows/keepalive.yml` roept elke drie dagen de database aan, zodat het gratis project niet na een week pauzeert.

## Eenmalig instellen

1. Maak een Supabase-project (regio Frankfurt).
2. **SQL Editor:** plak `supabase/schema.sql` en klik op Run.
3. **Authentication > Sign In / Providers:** zet "Allow anonymous sign-ins" aan.
4. **Edge Functions:** maak een functie `notify` met de code uit `supabase/functions/notify/index.ts`.
5. **Edge Functions > Secrets:** voeg `VAPID_PRIVATE_JWK` toe (de privésleutel, staat niet in deze repository) en `VAPID_CONTACT` (bijv. `mailto:jij@voorbeeld.nl`).
6. **Project Settings > API:** zet de Project URL en de publishable/anon key in `config.js`.
7. Zet GitHub Pages aan voor deze repository (Settings > Pages > Deploy from branch > main / root).

## Gegevens

| Tabel | Wat |
| --- | --- |
| `groups` | naam, maker, beoordelaar |
| `group_codes` | uitnodigingscodes (alleen bereikbaar via functies) |
| `members` | wie in welke groep zit, met naam en "gezien"-tijdstippen |
| `items` | foto's, vraag, besluit, opmerking, "is weg" |
| `push_subs` | push-abonnementen per apparaat |

Oordelen gaan alleen via de functie `set_verdict`, die controleert of je de beoordelaar bent. Gewone leden mogen bij spullen alleen "is weg" aanpassen.

## Grenzen van het gratis plan

1 GB foto's (een foto wordt ongeveer 150 tot 250 KB, dus zo'n 4000 tot 5000 foto's), 500 MB database, 5 GB dataverkeer per maand.
