import Link from "next/link";
import { notFound } from "next/navigation";
import { updateObservation } from "@/app/actions";
import { ResultCard } from "@/components/result-card";
import { SpeciesInputs } from "@/components/species-input";
import { requireUser } from "@/lib/auth";
import { getObservation, speciesNames } from "@/lib/data";
import { GROUP_KEYS, GROUPS } from "@/lib/groups";
import { photoUrl } from "@/lib/storage";

export default async function ObservationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ prvni?: string }>;
}) {
  const [{ id }, { prvni }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const obs = await getObservation(user.id, id);
  if (!obs) notFound(); // cizí i neexistující nález = 404
  const [url, names] = await Promise.all([photoUrl(obs.storagePath), speciesNames(user.id)]);

  return (
    <div className="space-y-5">
      <Link href={`/druh/${encodeURIComponent(obs.nameCs)}`} className="text-sm text-emerald-700 underline">
        ← Všechny moje nálezy: {obs.nameCs}
      </Link>
      {prvni && <p className="card text-center text-2xl font-extrabold text-amber-600">🎉 PRVNÍ NÁLEZ! Nový druh ve sbírce.</p>}

      <ResultCard
        photoUrl={url}
        result={{
          group: obs.group,
          name_cs: obs.nameCs,
          name_lat: obs.nameLat,
          confidence: obs.confidence,
          alternatives: obs.alternatives,
          description: obs.description,
          warning: "",
        }}
      />
      <p className="text-stone-600">
        📅 {new Date(obs.observedAt).toLocaleDateString("cs-CZ")}
        {obs.place && ` · 📍 ${obs.place}`}
        {obs.manuallyCorrected && " · ✏️ určení ručně opraveno"}
      </p>
      {obs.note && <p className="card">{obs.note}</p>}

      <details className="card" open={false}>
        <summary className="cursor-pointer font-semibold text-emerald-900">✏️ Opravit určení / upravit nález</summary>
        <form action={updateObservation.bind(null, obs.id)} className="mt-3 space-y-3">
          <SpeciesInputs names={names} nameCs={obs.nameCs} nameLat={obs.nameLat} />
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              <span className="label">Skupina</span>
              <select name="group" defaultValue={obs.group} className="input">
                {GROUP_KEYS.map((g) => (
                  <option key={g} value={g}>
                    {GROUPS[g].emoji} {GROUPS[g].one}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Datum</span>
              <input type="date" name="observed_at" defaultValue={obs.observedAt} className="input" />
            </label>
            <label>
              <span className="label">Místo</span>
              <input name="place" defaultValue={obs.place} className="input" />
            </label>
          </div>
          <label className="block">
            <span className="label">Poznámka</span>
            <textarea name="note" rows={2} defaultValue={obs.note} className="input" />
          </label>
          <button className="btn-primary">Uložit opravu</button>
        </form>
      </details>
    </div>
  );
}
