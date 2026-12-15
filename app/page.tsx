import Link from "next/link";
import { DemoButtons } from "@/components/demo-buttons";
import { GroupChips } from "@/components/group-chips";
import { Photo } from "@/components/photo";
import { currentUser } from "@/lib/auth";
import { ensureDemoData } from "@/lib/demo-data";
import { recentFinds, speciesPerGroup } from "@/lib/data";
import { GROUPS } from "@/lib/groups";
import { photoUrl } from "@/lib/storage";
import { monthlyLimit, usedThisMonth } from "@/lib/usage";

export default async function Home() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="space-y-6 py-8 text-center">
        <p className="text-6xl">🐦🌼🍄🐞</p>
        <h1 className="text-4xl font-extrabold text-emerald-900">Poznávačka přírody</h1>
        <p className="mx-auto max-w-md text-lg text-stone-700">
          Vyfoť ptáka, kytku, houbu nebo brouka a hned zjistíš, co to je. Každý nový druh si uložíš do své sbírky.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/auth/sign-up" className="btn-primary px-6 py-3 text-lg">
            Začít sbírat
          </Link>
          <Link href="/auth/sign-in" className="btn px-6 py-3 text-lg">
            Přihlásit
          </Link>
        </div>
        <section className="card mx-auto max-w-sm space-y-2 text-left" aria-label="Vyzkoušet demo">
          <h2 className="text-center text-lg font-semibold text-emerald-900">Vyzkoušet bez registrace</h2>
          <DemoButtons />
        </section>
      </div>
    );
  }

  await ensureDemoData(user.id);
  const [counts, recent, used] = await Promise.all([speciesPerGroup(user.id), recentFinds(user.id), usedThisMonth(user.id)]);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const photos = await Promise.all(recent.map((r) => photoUrl(r.storagePath)));

  return (
    <div className="space-y-6">
      <section className="card space-y-3 bg-gradient-to-br from-emerald-50 to-lime-50 text-center">
        <p className="text-lg">Ahoj {user.name || "přírodovědče"}! Ve sbírce máš</p>
        <p className="text-5xl font-extrabold text-emerald-800" data-testid="species-total">
          {total} {total === 1 ? "druh" : total > 1 && total < 5 ? "druhy" : "druhů"}
        </p>
        <div className="flex justify-center">
          <GroupChips counts={counts} />
        </div>
        <Link href="/urcit" className="btn-primary mt-2 px-8 py-4 text-xl">
          📷 Vyfotit a určit
        </Link>
        <p className="text-sm text-stone-600">
          Určení tento měsíc: {used} / {monthlyLimit()}
        </p>
      </section>

      {recent.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-semibold text-emerald-900">Poslední nálezy</h2>
            <Link href="/sbirka" className="text-emerald-700 underline">
              Celá sbírka
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {recent.map((r, i) => (
              <li key={r.id}>
                <Link href={`/nalez/${r.id}`} className="card block overflow-hidden p-0">
                  <Photo url={photos[i]} alt={r.nameCs} className="aspect-square w-full" />
                  <p className="px-3 pt-2 font-semibold">
                    {GROUPS[r.group].emoji} {r.nameCs}
                  </p>
                  <p className="px-3 pb-2 text-sm text-stone-500">{new Date(r.observedAt).toLocaleDateString("cs-CZ")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
