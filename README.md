# Poznávačka přírody

**Běží na:** https://poznavacka-theta.vercel.app

Vyfotíš ptáka, kytku, houbu, brouka nebo rybu a appka řekne, co to je – s jistotou, podobnými druhy a zajímavostí. Nálezy si ukládáš do vlastní sbírky (lifelist) a každý nový druh se oslaví jako „PRVNÍ NÁLEZ!“.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind (mobile-first PWA, focení kamerou), Neon Postgres (Frankfurt) + Drizzle, Neon Auth (e-mail + heslo), Neon Object Storage (privátní bucket, krátkodobé presigned URL), Anthropic API (Claude s vision, strukturovaný JSON). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

Vyzkoušení: na úvodní i přihlašovací stránce tlačítko „Vyzkoušet jako sběratel Petr“ přihlásí jedním kliknutím (ručně jméno `petr` nebo `demo`, heslo `demo`). Server demo jméno přeloží na demo účet `demo@poznavacka-demo.cz`, jeho skutečné heslo bere z env `DEMO_PASSWORD` a když účet ještě neexistuje, při prvním přihlášení ho sám založí (bez registrace, webhook Neon Auth demo e-mail pustí). Demo účty a jejich popisy jsou v `lib/demo-account.ts`; další role = další položka v `DEMO_ACCOUNTS`.

Každý uživatel, který ještě nemá vlastní nálezy, dostane po přihlášení jednou 6 ukázkových nálezů ze `seed/` (`lib/demo-data.ts`, značka v tabulce `demo_seeded`).

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Člověk venku vidí ptáka, kytku, houbu nebo brouka a chce vědět, co to je.

### Pro koho
Lidé, kteří chodí do přírody; výsledek má být srozumitelný i dítěti.

### Co má appka dělat
- Určení je jádro: vyfotit nebo nahrát fotku, volitelně kraj a prostředí. Výsledek: skupina, český a latinský název, míra jistoty, 2–3 podobné druhy s odlišovacími znaky, krátký popis a zajímavost. Bere se ohled na výskyt ve střední Evropě.
- U hub vždy povinné varování: nikdy nejez houbu jen podle aplikace.
- Sbírka nálezů: fotka, druh, datum, volitelně místo a poznámka; počet unikátních druhů po skupinách; nový druh se oslaví jako první nález. Galerie s filtrem, hledáním a detailem druhu.
- Ruční oprava určení s našeptávačem; AI se může mýlit.
- Statistiky: druhy celkem a po skupinách, nálezy po měsících, druh měsíce.
- Fotky jsou soukromé; měsíční limit určení s počítadlem.

### Co záměrně není v rozsahu
- Určování podle zvuku, modely běžící bez připojení, komunita a sdílení, mapy, export do jiných služeb, platby.

### Hotovo, když
1. Vyfotím ptáka mobilem a dostanu určení s jistotou, alternativami a zajímavostí.
2. Uložím nález; nový druh se oslaví a sbírka se přepočítá.
3. Špatné určení ručně opravím.
4. U houby je vždy varování; limit určení se hlídá.

### Kde je potenciál a co má prototyp ověřit
- Oblast je vyřešená kvalitními appkami zdarma (Merlin, iNaturalist a Seek, PlantNet) a obecné modely to umějí taky. Samostatná appka bez vlastních dat nebo komunity se těžko prosadí.
- Smysl prototypu: ukázka, jak dobře to dnešní modely zvládnou, a radost ze sbírání.
- Ověřit: jak často je určení správně, podle skupin.

### Rizika a hranice
- Jedlost hub: appka nesmí sloužit k rozhodnutí, co jíst.
- Volání AI něco stojí, proto limit.
- Nápad je v archivu.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Demo

Stejný text je v appce na stránce „O tomto demu“ (`/o-demu`, zdroj `lib/demo-info.ts`); při změně upravit obojí.

**K čemu appka slouží.** Poznávačka přírody určí z fotky ptáka, kytku, houbu, brouka nebo rybu: řekne český a latinský název, jak moc si je jistá, čím se liší podobné druhy, a přidá zajímavost. Nálezy si člověk ukládá do vlastní sbírky a každý nový druh se oslaví jako „PRVNÍ NÁLEZ!“. Demo má ukázat, jak dobře to dnešní modely zvládnou, a radost ze sbírání.

**Role.** Jeden typ uživatele: *sběratel Petr* (demo jméno `petr`, heslo `demo`, nebo tlačítko „Vyzkoušet jako sběratel Petr“) uvidí sbírku s ukázkovými nálezy ptáků, kytek a hub, může vyfotit a určit nový druh a projít statistiky. Každý vidí jen svoje nálezy a fotky.

**Co je plně funkční**

- Určení z fotky: fotka z mobilu nebo nahraná ze souboru jde opravdu do AI modelu (Claude), výsledek není předpřipravený. U hub je vždy varování, že se houba nesmí jíst jen podle aplikace.
- Uložení nálezu do sbírky, oslava prvního nálezu druhu, galerie s filtrem podle skupiny a hledáním, detail druhu s historií nálezů.
- Ruční oprava určení s našeptávačem, před uložením i později v detailu nálezu.
- Statistiky: druhy celkem a po skupinách, nálezy po měsících, druh měsíce. Přehled přesnosti určení podle zpětné vazby.
- Limity: měsíční počítadlo určení na účet a denní strop volání AI.
- Tlačítko „Zpětná vazba“ na každé stránce a otázka „Je to správně?“ u výsledku určení.

**Co je simulované**

- Ukázkové nálezy (6 druhů ptáků, kytek a hub) jsou vymyšlené a místo fotek mají ilustrace. Data se počítají relativně k dnešku, aby sbírka nevypadala zastarale.
- Demo účet je jeden společný pro všechny návštěvníky: co jeden uloží, vidí i ostatní, a denní limit určení se sdílí.
- Všechna data v demu jsou vymyšlená. Tlačítkem „Přegenerovat demo data“ na stránce „O tomto demu“ se demo kdykoli vrátí do výchozího stavu (smaže nálezy a fotky demo účtů a jejich měsíční počítadlo určení a nahraje výchozí ukázky s daty podle dnešního dne; denní strop AI a zpětná vazba zůstávají).

**Co zatím chybí**

- Určování podle zvuku, provoz bez připojení, komunita a sdílení nálezů, mapy, export do jiných služeb a platby záměrně nejsou v rozsahu.

**Ukázka za 5 minut**

1. Na přihlašovací stránce klikněte na „Vyzkoušet jako sběratel Petr“. Na úvodní stránce je vidět počet druhů ve sbírce a poslední nálezy.
2. Klikněte na „📷 Vyfotit a určit“ a vyfoťte nebo nahrajte fotku rostliny, ptáka nebo houby (stačí i obrázek z internetu na druhém displeji). Za pár sekund přijde určení s jistotou, podobnými druhy a zajímavostí.
3. Nález uložte. U nového druhu se objeví oslava „PRVNÍ NÁLEZ!“ a druh přibude ve sbírce.
4. Otevřete „Sbírka“, vyzkoušejte filtr a hledání a v detailu nálezu ukažte ruční opravu určení.
5. Na závěr „Statistiky“: druhy po skupinách, nálezy po měsících a druh měsíce.

## Jak to funguje

1. **Určení** (`/urcit`, `components/identifier.tsx`): prohlížeč fotku zmenší (JPEG, max. 1600 px) a nahraje přes presigned PUT; `/api/identify` započte pokus do měsíčního limitu (`MONTHLY_LIMIT`, výchozí 50) a pošle fotku Claudovi (`lib/ai.ts`) i s krajem a prostředím. U hub appka varování „Nikdy nejez houbu jen podle aplikace!“ doplní vždy sama (`withSafety` v `lib/groups.ts`).
2. **Sbírka** (`/sbirka`): druhy = view `species` (unikátní český název na uživatele), filtr podle skupiny, hledání bez diakritiky česky i latinsky, detail druhu s timeline nálezů (`/druh/[název]`).
3. **Oprava určení**: před uložením i v detailu nálezu (`/nalez/[id]`) – našeptávač nad uloženými druhy nebo volný text; nález se označí jako ručně opravený.
4. **Statistiky** (`/statistiky`): druhy celkem a po skupinách, graf nálezů po měsících, druh měsíce.
5. **Zpětná vazba** (`components/feedback.tsx`, `/api/feedback`, `lib/feedback.ts`): tlačítko „Zpětná vazba“ na každé stránce i pro nepřihlášené (Chyba / Nápad / Dojem, diktování, „Kdo jste“); přiloží se stránka, verze (commit), účet a role, prohlížeč, okno a poslední chyba z konzole. U výsledku určení jedna otázka za návštěvu („Je to správně?“, při nízké jistotě „Pomohla by další fotka?“), fotka jen se zaškrtnutím. Ruční oprava určení se ukládá jako dvojice navrženo → opraveno. Vše jde do tabulky `feedback` a s `FEEDBACK_GITHUB_TOKEN` i jako issue do `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `poznavacka`; samotné palce a opravy jen do DB. Odkaz `?od=jmeno` se uloží do cookie a přidá se ke všemu, co člověk pošle. Přehled `/statistiky/presnost`: podíl správných určení podle skupiny a nejčastější opravy (souhrnně za všechny uživatele).

**Soukromí:** každý dotaz filtruje podle přihlášeného uživatele (`lib/data.ts`, `app/actions.ts`); cizí nález vrací 404. Fotky leží pod `<userId>/` a presigned URL (5 min) vydává server.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/identify`, `app/api/health`
- `lib/` – `ai.ts` (prompt a JSON schéma), `groups.ts` (čistá logika: skupiny, varování, statistiky), `data.ts`, `usage.ts` (limit), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `seed/` + `scripts/seed.mjs` – 6 ukázkových nálezů (vlastní ilustrace) pro účet `SEED_EMAIL`
- `tests/` – `node --test`

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres / Auth / Storage) a Anthropic
npm install
npm run db:migrate
npm run dev                   # demo účet se založí sám při „Vyzkoušet jako …“ (potřebuje DEMO_PASSWORD)
npm test && npm run lint && npm run build
```

Docker: `docker build -t poznavacka . && docker run -p 3000:3000 --env-file .env.local poznavacka` (při startu proběhnou migrace).

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive* (`ANTHROPIC_API_KEY` jako sdílená proměnná týmu). V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

**Registrace a limity:** zaregistrovat se jde jen s e-mailem z `ALLOWED_EMAILS` (celé adresy nebo domény `@firma.cz`, čárkami; prázdné = nikdo, přihlášení existujících účtů funguje dál; kontrola v `app/api/auth/[...path]/route.ts`). Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`). Volání AI hlídá denní strop `AI_DAILY_LIMIT_PER_USER` (výchozí 30) a `AI_DAILY_LIMIT_TOTAL` (výchozí 300 za všechny uživatele) v tabulce `ai_usage` (`lib/ai-limit.ts`, den podle Europe/Prague).
