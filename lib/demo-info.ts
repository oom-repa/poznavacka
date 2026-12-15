// Text stránky „O tomto demu“ (app/o-demu). Stejný text je v README v sekci „Demo“; při změně upravit obojí.

export const DEMO_PURPOSE = [
  "Poznávačka přírody určí z fotky ptáka, kytku, houbu, brouka nebo rybu: řekne český a latinský název, jak moc si je jistá, čím se liší podobné druhy, a přidá zajímavost.",
  "Nálezy si člověk ukládá do vlastní sbírky a každý nový druh se oslaví jako „PRVNÍ NÁLEZ!“. Demo má ukázat, jak dobře to dnešní modely zvládnou, a radost ze sbírání.",
];

export const DEMO_WORKS = [
  "Určení z fotky: fotka z mobilu nebo nahraná ze souboru jde opravdu do AI modelu (Claude), výsledek není předpřipravený. U hub je vždy varování, že se houba nesmí jíst jen podle aplikace.",
  "Uložení nálezu do sbírky, oslava prvního nálezu druhu, galerie s filtrem podle skupiny a hledáním, detail druhu s historií nálezů.",
  "Ruční oprava určení s našeptávačem, před uložením i později v detailu nálezu.",
  "Statistiky: druhy celkem a po skupinách, nálezy po měsících, druh měsíce. Přehled přesnosti určení podle zpětné vazby.",
  "Limity: měsíční počítadlo určení na účet a denní strop volání AI.",
  "Tlačítko „Zpětná vazba“ na každé stránce a otázka „Je to správně?“ u výsledku určení.",
];

export const DEMO_SIMULATED = [
  "Ukázkové nálezy (6 druhů ptáků, kytek a hub) jsou vymyšlené a místo fotek mají ilustrace. Data se počítají relativně k dnešku, aby sbírka nevypadala zastarale.",
  "Demo účet je jeden společný pro všechny návštěvníky: co jeden uloží, vidí i ostatní, a denní limit určení se sdílí.",
  "Všechna data v demu jsou vymyšlená. Tlačítkem „Přegenerovat demo data“ na této stránce se demo kdykoli vrátí do výchozího stavu.",
];

export const DEMO_MISSING = [
  "Určování podle zvuku, provoz bez připojení, komunita a sdílení nálezů, mapy, export do jiných služeb a platby záměrně nejsou v rozsahu.",
];

export const DEMO_STEPS = [
  "Na přihlašovací stránce klikněte na „Vyzkoušet jako sběratel Petr“. Na úvodní stránce je vidět počet druhů ve sbírce a poslední nálezy.",
  "Klikněte na „📷 Vyfotit a určit“ a vyfoťte nebo nahrajte fotku rostliny, ptáka nebo houby (stačí i obrázek z internetu na druhém displeji). Za pár sekund přijde určení s jistotou, podobnými druhy a zajímavostí.",
  "Nález uložte. U nového druhu se objeví oslava „PRVNÍ NÁLEZ!“ a druh přibude ve sbírce.",
  "Otevřete „Sbírka“, vyzkoušejte filtr a hledání a v detailu nálezu ukažte ruční opravu určení.",
  "Na závěr „Statistiky“: druhy po skupinách, nálezy po měsících a druh měsíce.",
];
