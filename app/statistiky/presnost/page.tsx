import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { identificationQuality } from "@/lib/feedback";
import { GROUPS, isGroup } from "@/lib/groups";

/** Co má prototyp ověřit: jak často je určení správně, podle skupin. Souhrn za všechny uživatele. */
export default async function AccuracyPage() {
  await requireUser();
  const { accuracy, corrections } = await identificationQuality();
  const total = accuracy.reduce((sum, a) => sum + a.total, 0);
  const correct = accuracy.reduce((sum, a) => sum + a.correct, 0);
  const percent = (share: number) => `${Math.round(share * 100)} %`;

  return (
    <div className="space-y-5">
      <Link href="/statistiky" className="text-sm text-emerald-700 underline">
        ← Statistiky
      </Link>
      <h1 className="text-2xl font-bold text-emerald-900">Jak přesně AI určuje</h1>
      <p className="text-stone-600">
        Souhrn za všechny uživatele: odpovědi na otázku „Je to správně?“ a ruční opravy určení (oprava = špatné určení).
      </p>

      <div className="card text-center">
        <p className="text-4xl font-extrabold text-emerald-800" data-testid="accuracy-total">
          {total ? percent(correct / total) : "–"}
        </p>
        <p className="text-stone-600">správných určení ({correct} z {total})</p>
      </div>

      <section className="card">
        <h2 className="mb-3 font-semibold text-emerald-900">Podle skupiny</h2>
        {accuracy.length === 0 ? (
          <p className="text-stone-500">Zatím žádná zpětná vazba k určení.</p>
        ) : (
          <ul className="space-y-2">
            {accuracy.map((a) => {
              const group = isGroup(a.group) ? GROUPS[a.group] : GROUPS.jine;
              return (
                <li key={a.group}>
                  <div className="flex justify-between">
                    <span>
                      {group.emoji} {group.label}
                    </span>
                    <span>
                      <strong>{percent(a.share)}</strong> <span className="text-sm text-stone-500">({a.correct}/{a.total})</span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-rose-100">
                    <div className="h-2 rounded-full bg-emerald-500" style={{ width: percent(a.share) }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold text-emerald-900">Nejčastější opravy</h2>
        {corrections.length === 0 ? (
          <p className="text-stone-500">Zatím žádné opravy.</p>
        ) : (
          <ol className="space-y-1">
            {corrections.map((c) => (
              <li key={`${c.suggested}→${c.corrected}`} className="flex justify-between gap-3 border-b border-emerald-50 py-1">
                <span>
                  <span className="text-stone-500 line-through">{c.suggested}</span> → <strong>{c.corrected}</strong>
                </span>
                <span className="text-stone-600">{c.count}×</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
