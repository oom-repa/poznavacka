import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { allFinds } from "@/lib/data";
import { GROUP_KEYS, GROUPS, monthKey, monthLabel, monthlyCounts, monthShort, speciesOfMonth } from "@/lib/groups";

export default async function StatsPage() {
  const user = await requireUser();
  const finds = await allFinds(user.id);
  const now = new Date();

  const speciesByGroup = new Map<string, Set<string>>();
  for (const f of finds) {
    if (!speciesByGroup.has(f.group)) speciesByGroup.set(f.group, new Set());
    speciesByGroup.get(f.group)!.add(f.nameCs);
  }
  const totalSpecies = new Set(finds.map((f) => f.nameCs)).size;
  const months = monthlyCounts(
    finds.map((f) => f.observedAt),
    now,
  );
  const max = Math.max(1, ...months.map((m) => m.count));
  const thisMonth = monthKey(now);
  const lastMonthWithFinds = [...months].reverse().find((m) => m.count > 0)?.month ?? thisMonth;
  const top = speciesOfMonth(finds, lastMonthWithFinds);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-emerald-900">Statistiky</h1>

      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <p className="text-4xl font-extrabold text-emerald-800" data-testid="stat-species">
            {totalSpecies}
          </p>
          <p className="text-stone-600">druhů celkem</p>
        </div>
        <div className="card text-center">
          <p className="text-4xl font-extrabold text-emerald-800">{finds.length}</p>
          <p className="text-stone-600">nálezů celkem</p>
        </div>
      </div>

      {top && (
        <Link href={`/druh/${encodeURIComponent(top.nameCs)}`} className="card block bg-gradient-to-br from-amber-50 to-lime-50">
          <p className="text-sm text-stone-600">🏆 Druh měsíce ({monthLabel(lastMonthWithFinds)})</p>
          <p className="text-2xl font-bold text-emerald-900">{top.nameCs}</p>
          <p className="text-sm text-stone-600">{top.count}× nalezeno</p>
        </Link>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold text-emerald-900">Druhy po skupinách</h2>
        <ul className="space-y-1">
          {GROUP_KEYS.map((g) => (
            <li key={g} className="flex justify-between border-b border-emerald-50 py-1">
              <span>
                {GROUPS[g].emoji} {GROUPS[g].label}
              </span>
              <strong>{speciesByGroup.get(g)?.size ?? 0}</strong>
            </li>
          ))}
        </ul>
      </section>

      <Link href="/statistiky/presnost" className="card block text-emerald-900">
        🎯 <strong>Jak přesně AI určuje</strong> – podíl správných určení podle skupin a nejčastější opravy →
      </Link>

      <section className="card">
        <h2 className="mb-3 font-semibold text-emerald-900">Nálezy po měsících</h2>
        <div className="flex h-40 items-end gap-1" role="img" aria-label="Graf nálezů po měsících">
          {months.map((m) => (
            <div key={m.month} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs text-stone-600">{m.count || ""}</span>
              <div
                className={`w-full rounded-t-md ${m.month === thisMonth ? "bg-emerald-600" : "bg-emerald-300"}`}
                style={{ height: `${(m.count / max) * 100}%`, minHeight: m.count ? 4 : 0 }}
                title={`${monthLabel(m.month)}: ${m.count}`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-1">
          {months.map((m) => (
            <span key={m.month} className="flex-1 text-center text-[10px] text-stone-500">
              {monthShort(m.month)}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
