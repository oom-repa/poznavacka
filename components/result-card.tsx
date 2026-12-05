import { CONFIDENCE, GROUPS, MUSHROOM_WARNING, type Identification } from "@/lib/groups";

/** Karta výsledku určení – srozumitelná i dítěti. Používá se po určení i v detailu nálezu. */
export function ResultCard({ result, photoUrl }: { result: Identification; photoUrl?: string }) {
  const group = GROUPS[result.group] ?? GROUPS.jine;
  const confidence = CONFIDENCE[result.confidence] ?? CONFIDENCE.stredni;
  const warning = result.group === "houba" ? MUSHROOM_WARNING : result.warning;

  return (
    <article className="card space-y-4" data-testid="result-card">
      {photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- krátkodobá presigned URL, optimalizace obrázků není potřeba
        <img src={photoUrl} alt={result.name_cs} className="max-h-96 w-full rounded-xl object-cover" />
      )}
      <div>
        <p className="text-sm text-stone-500">
          {group.emoji} {group.one}
        </p>
        <h2 className="text-3xl font-bold text-emerald-900">{result.name_cs}</h2>
        {result.name_lat && <p className="text-lg italic text-stone-600">{result.name_lat}</p>}
        <span className={`chip mt-2 ${confidence.className}`}>{confidence.label}</span>
      </div>

      {warning && (
        <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-3 text-lg font-bold text-red-800">
          ⚠️ {warning}
        </p>
      )}

      {result.description && <p className="leading-relaxed">{result.description}</p>}

      {result.alternatives.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold text-emerald-900">Může to být i…</h3>
          <ul className="space-y-2">
            {result.alternatives.map((a) => (
              <li key={a.name_cs} className="rounded-xl bg-emerald-50 p-3">
                <span className="font-semibold">{a.name_cs}</span>{" "}
                {a.name_lat && <span className="italic text-stone-600">({a.name_lat})</span>}
                <p className="text-sm text-stone-700">{a.difference}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
