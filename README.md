# Troep of Top V2

Samen opruimen, ook als je niet samen bent. Iedereen kan foto's toevoegen en spullen afvinken. Eén groepslid beslist. Bij twijfel kun je een voorwerp apart zetten of om tekst en een extra foto vragen.

## Eerst proberen

Start een statische server vanuit de projectmap met `python3 -m http.server 8000 --bind 127.0.0.1` en open [de demo](http://127.0.0.1:8000/#demo). De demo gebruikt vijf illustraties en bewaart geen gegevens. De normale startpagina gebruikt het project uit `config.js`. Gebruik voor tests een apart project. De V1-configuratie in deze branch is ongewijzigd.

## Overstappen

**Voer de migratie eerst op een testproject uit.** V2 wijzigt de opslagrechten, maakt bestaande beslislinks ongeldig en vervangt `set_verdict`. V1 kan na de migratie geen beslissingen meer opslaan en openbare foto-URL's werken dan niet meer. Al gedownloade en gecachte kopieën kunnen blijven bestaan.

1. Maak voor een bestaande installatie een back-up van de database en opslag. Bewaar ook de oude frontend en Edge Function.
2. Alleen voor een lege database voer je eerst `supabase/schema.sql` uit. Voor een bestaande V1-installatie sla je die stap over.
3. Voer `supabase/v2.sql` precies één keer uit in de SQL Editor. De migratie verwacht het schema uit V1. Draai `schema.sql` daarna niet opnieuw. Voer vervolgens `supabase/beslisrol.sql` uit. Daarmee kan elk groepslid een beoordelaar uitnodigen of zelf vragen om te beslissen. De beheerder keurt de aanvraag goed. Voer als laatste `supabase/opgeruimd.sql` uit. Daarmee kan elk groepslid ook spullen met 'houden' als opgeruimd afvinken.
4. Publiceer de bijgewerkte Edge Function `notify` uit `supabase/functions/notify/index.ts`. Gebruik de bestaande secrets `VAPID_PRIVATE_JWK` en `VAPID_CONTACT`. De functie verwerkt ook de wachtrij voor verwijderde groepsfoto's. Bij fouten probeert de app het opnieuw wanneer de beheerder de homepage opent. Controleer achtergebleven taken in `photo_cleanup`.
5. Schakel anoniem aanmelden en de e-mailprovider in. Stel de toegestane redirect-URL in op de volledige app-URL inclusief het pad en de afsluitende slash. Bevestig het koppelen van e-mail op het oorspronkelijke apparaat. Voer daarna `supabase/koppelcodes.sql` één keer uit en publiceer de Edge Function `koppelcode`, met JWT-controle aan. Log op een ander apparaat of in de beginscherm-app in met een koppelcode uit Mijn toegang. Die werkt één keer en 10 minuten, en verstuurt geen e-mail. Een inloglink per e-mail opent in de browser en niet in de beginscherm-app.
6. Stel de project-URL, openbare clientkey en publieke VAPID-sleutel in `config.js` in. Publiceer de statische bestanden samen, inclusief de nieuwe modules en `demo.svg`. Er is geen build nodig. Zet de migratie, functie en website in hetzelfde onderhoudsvenster over.
7. Bij herstel moeten database, opslaginstellingen, functie en website bij dezelfde versie horen. Alleen de website terugzetten is onvoldoende.

## Controles

- Met Node.js 22+ voert `npm test` de lokale tests uit, zonder npm-installatie. De tests simuleren serverreacties en een eenvoudige DOM.
- Draai `tests/v2.sql`, `tests/beslisrol.sql` en `tests/opgeruimd.sql` uitsluitend in een geïsoleerd Supabase-testproject. De tests gebruiken fictieve accounts en eindigen met een rollback.
- Controleer met twee apparaten het aanmelden, uitnodigen, expliciet overdragen van beslisrechten en intrekken van links. Test ook het herstellen via e-mail en meldingen aan- en uitzetten.
- Voeg foto's toe, controleer de privérechten met een niet-lid en test zoomen, antwoorden met foto, twijfel, een gelijktijdige wijziging en afvinken. Controleer na het verwijderen van een testgroep of de foto's en de opruimtaak verdwenen zijn.
- Zet tijdens het uploaden de verbinding uit, sluit de app en open hem weer met verbinding. De wachtrij gaat dan verder. Zolang de app dicht is, staat het uploaden stil. De foto's staan tot die tijd in IndexedDB op het apparaat.
- Een uitslag telt als gezien nadat de rij een seconde in beeld was. Tot alle oudere uitslagen bekeken zijn, onthoudt alleen dit apparaat dat.
- Op iPhone gebruik je voor push de geïnstalleerde webapp via 'Zet op beginscherm'.

## Indeling

`app.js` verzorgt navigatie, interacties en het afhandelen van beslissingen. `state.js` beheert de groepssessie en versies van voorwerpen. `groups.js`, `account.js`, `notifications.js`, `photos.js`, `uploading.js`, `home.js` en `results.js` bevatten de afzonderlijke onderdelen. `overzicht.js` telt de statussen en regelt zoeken, filters, de twijfelronde en het afvinken van meerdere spullen. `ui.js` en `art.js` bevatten gedeelde weergavefuncties en illustraties. `queue.js` bewaart en verstuurt uploads, `seen.js` houdt bij welke uitslagen bekeken zijn en `keyboard.js` houdt tekstvelden boven de tabbalk en het toetsenbord.
