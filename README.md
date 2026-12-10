# Työnhaku-dashboard

Oma työnhaun seurantatyökalu, jossa hakemukset, odottavat haut ja viikkotavoite näkyvät yhdessä näkymässä. Ulkoasu on tumma JRPG-valikko: hakijalla on pikselihahmo, taso ja esineinä kerättävät saavutukset.

**[Kokeile demoa →](https://robertovit.github.io/tyonhaku-dashboard/)** Demossa on keksittyä esimerkkidataa. Voit lisätä ja muokata hakemuksia vapaasti, ja muutokset tallentuvat vain omaan selaimeesi.

![Työnhaku-dashboard](docs/dashboard.png)

Kuvakaappauksen ja demon hakemukset ovat keksittyä esimerkkidataa. Omat hakemukseni eivät ole tässä repossa.

## Mitä se tekee

- **Tänään:** tiivis hahmokortti: hahmo kilpineen ja postiesineineen (hahmon napautus vie Varusteisiin), "Hakija LVL 4", pikselityylinen XP-palkki ("243 XP tasolle 5") ja "2 / 3 hakemusta tällä viikolla" (kynä muuttaa viikkotavoitetta). **Tulevat haastattelut**: rivin laatikko on kalenterilehti, jossa on viikonpäivä ja päivämäärä (tänään limenä), ja rivillä kellonaika. Kolme lähintä näkyy ensin. Rivi avaa painikkeet **Siirrä**, **Peru** ja **Muokkaa**, ja menneestä haastattelusta kysytään, miten meni. **Tallennetut paikat**: kolme lähintä määräaikaa ensin ja loput **Näytä kaikki** -kohdan takana. Rivin laatikko kertoo, montako päivää on aikaa hakea (lime, kun aikaa on enintään 3 päivää), ja rivi avaa linkit sekä painikkeet **Merkitse haetuksi** ja **Muokkaa**. Haetuksi merkitty paikka poistuu listalta, ja seuraava nousee näkyviin. Päättyneet haut ovat listan lopussa. **Seurattavat haut**: hakemukset, joista ei ole kuulunut yli kolmeen viikkoon, pisin odotus ensin. Rivin laatikossa on odotuspäivät (täytetty laatikko, kun odotusta on kuusi viikkoa tai enemmän), ja leveällä näytöllä rivillä näkyy, mistä odotus lasketaan ("Haettu 20.10."). Kun vastausta ei ole kuulunut kolmeen kuukauteen, laatikko muuttuu harmaaksi, ja haun voi sulkea kirjaamalla hylkäyksen. Seurattavista näkyy ensin kolme, ja **Näytä kaikki** avaa loput. Rivi avaa alleen toiminnot: **Kysyin tilannetta** (+2 XP; kirjaa kyselyn päivän, ja haku palaa listalle kahden viikon päästä), **Muistuta 2 viikon päästä**, **Kirjaa hylkäys** (lyhyt tilaikkuna, jossa päivän voi vaihtaa) tai muokkaa. **Viestipohja kyselyyn** antaa lyhyen viestin kopioitavaksi.
- **Varusteet:** hahmon esikatselu ja kolme kilpeä, jotka avautuvat kirjatuista hylkäyksistä (1, 5 ja 10). Kilpeä voi esikatsella (myös lukittua, jolloin näkyy ansaintaehto), ja esikatselun vieressä oleva **Ota käyttöön** pukee sen hahmolle. **Postisarja** toimii samoin: hakemusetapit 1, 10, 25, 50, 100 ja 200 lähetettyä hakemusta avaavat Kirjekuoren, Lähettilaukun, Postileimasimen, Puolisataa-postilaatikon, Postikärryn ja Tavarafillarin, joista yhtä hahmo kantaa kilven rinnalla. Jokainen lähetetty hakemus lasketaan kerran, ja esineet ovat pelkkiä koristeita (ei XP:tä). Seuraavan etapin edistyminen näkyy mittarina. **Merkit** alkavat Räätälöijästä ja Oma tahdista. Valittu merkki kertoo ehdon, etenemisen (esim. "3 / 5 hakemusta, joissa on CV-versio") ja seuraavan askeleen, ja sama luku ratkaisee, milloin merkki avautuu. **Oma tahti** avautuu, kun hakemus on lähetetty neljällä eri viikolla. Viikkojen ei tarvitse olla peräkkäin, eikä viikkotavoite vaikuta siihen. Ansaitusta merkistä näkyy ansaintaviikko. Kymmenen yhdessä päivässä, Isoja vesiä sekä haastattelu-, sijoitus- ja tarjousmerkit ovat ansaittuina avattavan kohdan **Aiemmat merkit** alla.
- **Tilastot:** hakemukset viikoittain tavoiterajan kanssa (otsikossa myös putki: peräkkäiset tavoiteviikot), lopputulokset (nykytila, esim. Haastatteluvaiheessa), suppilo hausta tarjoukseen (Edennyt haastatteluun lasketaan kaikista vaiheista), tehtävätyypit, työnantajat ja hakijamäärät.
- **Hakuloki:** kaikki hakemukset tilan mukaan suodatettavina, haku työnantajan tai tehtävän nimellä ja **CSV-lataus** (kaikki hakemukset ja tallennetut paikat suodattimesta riippumatta). Puhelimessa jokainen haku on kortti: tehtävä, työnantaja, tila ja lähetyspäivä, **Päivitä tila** ja **Tapahtumat** (aikajana avautuu korttiin), ja XP, hakijamäärä, ilmoitus ja muokkaus kohdassa **Lisätiedot**. Työpöydällä sama lista on vertailtava taulukko. **Päivitä tila** on lyhyt ikkuna: uusi tila, päivä jolloin tieto tuli ja Tallenna. Haastattelulle voi kirjata ajankohdan, ja avattavaan kohtaan **Hakijamäärä ja palaute** voi lisätä hakijamäärän (myös "500+") ja palautteen. Aiempi haastattelu pysyy historiassa, vaikka haku päättyisi myöhemmin hylkäykseen. Väärän merkinnän voi korjata muokkausikkunan kohdasta **Korjaa historiaa**. Lokin yläosan **aktiivisuuskalenterissa** jokainen rivi on viikko (uusin ylimpänä) ja ruudun luku kertoo päivän tapahtumat: tallennetut paikat, lähetetyt hakemukset ja kirjatut vastaukset. Rivin lopussa näkyy viikon lähetetyt hakemukset suhteessa viikkotavoitteeseen. Päivän valinta näyttää sen tapahtumat, tapahtuma avaa hakemuskortin ja kortilta palataan samaan päivään. Kalenteri näyttää aina kaiken, ja haku ja suodattimet koskevat vain listaa.
- **Tallennetut paikat:** kiinnostavan ilmoituksen voi ottaa talteen ennen kuin hakee. Lista järjestyy määräajan mukaan. **Merkitse haetuksi** kysyy lähetyspäivän ja kaksi XP:tä tuovaa asiaa: saatekirjeen (+3 XP) ja räätälöidyn CV:n (+5 XP, CV-versioksi tulee työnantajan nimi). Ne on rastitettu valmiiksi samoin kuin edellisessä lähetetyssä hakemuksessa, ja painike näyttää, paljonko XP:tä tallennus tuo.
- **Lisää hakemus:** ensin työnantaja, tehtävä, ilmoituslinkki ja tilanteeseen sopiva päivä; CV-versio, liitteet, hakutapa ja hakijamäärä ovat kohdassa **Lisätiedot**. CV-versio, liitteet ja hakutapa valitaan napautuksella (CV-versioksi työnantajan nimi, Yleis-CV tai muu nimi; liitteet päälle ja pois), ja XP:tä tuovien kohtien vieressä näkyy, paljonko ne tuovat. Määräajan valitsee kalenterista tai valinnalla **Jatkuva haku**. Jos sama ilmoitus on jo tallessa (sama linkki seurantaparametreista riippumatta), ikkuna näyttää aiemman kortin ennen kuin toinen syntyy: **Avaa aiempi** tai **Merkitse haetuksi**. Saman paikan toiselta sivustolta se ehdottaa samaksi, ja uuden linkin voi lisätä aiempaan korttiin. Jokaisesta tallennuksesta tulee lyhyt kuittaus, esim. "Ilmoitus tallennettu" tai "Hakemus kirjattu · +30 XP". PALKKIO-paneeli näyttää, paljonko XP:tä tallennus tuo ja miten viikkotavoite etenee. Puhelimessa Tallenna pysyy näkyvissä myös näppäimistön ollessa auki.
- **Puhelimessa:** sovelluksen voi asentaa aloitusnäytölle (PWA). Androidissa se näkyy Jaa-valikossa, joten ilmoituksen saa talteen suoraan LinkedInistä tai selaimesta. Työnantaja, tehtävä ja tehtävätyyppi täyttyvät jaetusta ilmoituksesta valmiiksi.
- **Pelisäännöt** palkitsevat tekemistä, eivät lopputulosta, joten myös käsitelty hylkäys tuottaa XP:tä. Saavutettu vaihe pysyy: haastattelun jälkeinen hylkäys ei vie haastattelun pisteitä.
- Tumma ja vaalea teema. Valikossa on pikseli-ikonit, ja mobiilissa se on alapalkki. Näkymä näkyy osoitteessa (esim. `#varusteet`), joten siihen voi linkittää ja selaimen takaisin-painike toimii.

## Tekniikka

React 19, TypeScript, Vite ja visx (D3:n asteikot ja muodot kaavioihin). Testit Vitestillä, lint ESLintillä ja muotoilu Prettierillä.

Sovellus pyörii Cloudflare Pagesissa:

- Palvelinpuoli on Pages Functions -rajapinta, ja data on D1-tietokannassa.
- Cloudflare Access päästää sisään vain omistajan.
- Sovelluksen saa asennettua puhelimeen `vite-plugin-pwa`:n avulla.

Rakenteesta:

- `src/lib/` sisältää puhtaan logiikan ilman Reactia: datamalli, päivämäärät, tilastot, pelisäännöt ja CSV. Päivä annetaan funktioille parametrina, joten testit ovat deterministisiä.
- `src/lib/store.ts` määrittelee rajapinnat, joita käyttöliittymä käyttää. Toteutus on `web.ts`, joka puhuu omalle palvelimelle. `npm run dev` käyttää sen sijaan muistissa toimivaa esimerkkidataa (`src/dev/memory.ts`).
- `functions/` on palvelimen rajapinta. Se tarkistaa kirjautumisen ja validoi jokaisen hakemuksen samalla datamallilla kuin käyttöliittymä.
- `src/components/` on käyttöliittymä ja `src/components/charts/` kaaviot.

## Kehitys

```bash
npm install
npm run dev      # paikallinen versio esimerkkidatalla
npm run check    # tyyppitarkistus, lint ja testit
npm run build    # web-sovellus kansioon dist/
npm run build:demo # julkinen demo kansioon dist-demo/ (GitHub Pages)
npm run serve:web  # koko pino paikallisesti (wrangler + paikallinen D1)
```

`npm run dev` käyttää keksittyä esimerkkidataa. Oman asennuksen ohjeet ovat tiedostossa [docs/KAYTTOONOTTO.md](docs/KAYTTOONOTTO.md).

Tehty Claude Coden kanssa.
