# Työnhaku-dashboard

Oma työnhaun seurantatyökalu, jossa hakemukset, odottavat haut ja viikkotavoite näkyvät yhdessä näkymässä. Ulkoasu on tumma JRPG-valikko: hakijalla on pikselihahmo, taso ja esineinä kerättävät saavutukset.

**[Kokeile demoa →](https://robertovit.github.io/tyonhaku-dashboard/)** Demossa on keksittyä esimerkkidataa. Voit lisätä ja muokata hakemuksia vapaasti, ja muutokset tallentuvat vain omaan selaimeesi.

![Työnhaku-dashboard](docs/dashboard.png)

Kuvakaappauksen ja demon hakemukset ovat keksittyä esimerkkidataa. Omat hakemukseni eivät ole tässä repossa.

## Mitä se tekee

- **Tänään-näkymä:** hahmokortti (taso, XP ja viikkotavoite), tulevat haastattelut, tallennetut paikat määräajan mukaan ja haut, joista ei ole kuulunut mitään yli kolmeen viikkoon.
- **Hakuloki:** kaikki hakemukset suodatettavina, tilan päivitys aikajanoineen, viikkokalenteri lähetetyistä hakemuksista ja CSV-lataus.
- **Tilastot:** hakemukset viikoittain tavoiterajan kanssa, suppilo hausta tarjoukseen, tehtävätyypit, työnantajat ja hakijamäärät (visx).
- **Varusteet ja merkit:** hylkäyksistä avautuvat kilvet, hakemusmääristä avautuvat postiesineet ja merkit, joiden edistyminen näkyy.
- **Puhelimessa:** asennettava PWA. Androidissa ilmoituksen voi jakaa suoraan LinkedInistä tai selaimesta, ja lomake täyttyy valmiiksi.

Kaikki ominaisuudet yksityiskohtaisesti: [docs/OMINAISUUDET.md](docs/OMINAISUUDET.md).

## Suunnittelun ydin

Työnhaussa lopputulos ei ole omissa käsissä, joten pelillistäminen palkitsee **tekemistä, ei lopputulosta**. XP:tä saa hakemuksista, räätälöinnistä, tilanteen kysymisestä ja myös käsitellystä hylkäyksestä, ja hylkäykset avaavat hahmolle kilpiä. Saavutettu vaihe pysyy: haastattelun jälkeinen hylkäys ei vie haastattelun pisteitä. Viikkotavoite ja "Oma tahti" -merkki tukevat tasaista rytmiä ilman, että yksi huono viikko nollaa kaiken. Projekti jatkaa diplomityöni aihetta, pelillistämistä.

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
