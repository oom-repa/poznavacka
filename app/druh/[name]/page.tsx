import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { requireUser } from "@/lib/auth";
import { findsOfSpecies } from "@/lib/data";
import { GROUPS, MUSHROOM_WARNING } from "@/lib/groups";
import { photoUrl } from "@/lib/storage";

/** Detail druhu: moje nálezy téhož druhu na timeline. */
export default async function SpeciesPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const user = await requireUser();
  const finds = await findsOfSpecies(user.id, decodeURIComponent(name));
  if (finds.length === 0) notFound();

  const latest = finds[0];
  const photos = await Promise.all(finds.map((f) => photoUrl(f.storagePath)));
  const description = finds.find((f) => f.description)?.description;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/sbirka" className="text-sm text-emerald-700 underline">
          ← Sbírka
        </Link>
        <p className="mt-2 text-sm text-stone-500">
          {GROUPS[latest.group].emoji} {GROUPS[latest.group].one}
        </p>
        <h1 className="text-3xl font-bold text-emerald-900">{latest.nameCs}</h1>
        {latest.nameLat && <p className="text-lg italic text-stone-600">{latest.nameLat}</p>}
        <p className="mt-1 text-stone-600">
          {finds.length}× nalezeno · poprvé {new Date(finds.at(-1)!.observedAt).toLocaleDateString("cs-CZ")}
        </p>
      </div>
      {latest.group === "houba" && (
        <p role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-3 font-bold text-red-800">
          ⚠️ {MUSHROOM_WARNING}
        </p>
      )}
      {description && <p className="card leading-relaxed">{description}</p>}

      <ol className="relative space-y-4 border-l-2 border-emerald-200 pl-5" data-testid="timeline">
        {finds.map((f, i) => (
          <li key={f.id} className="relative">
            <span className="absolute -left-[1.85rem] top-3 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
            <Link href={`/nalez/${f.id}`} className="card flex gap-3 p-3">
              <Photo url={photos[i]} alt={f.nameCs} className="h-20 w-20 shrink-0 rounded-xl" />
              <div>
                <p className="font-semibold">{new Date(f.observedAt).toLocaleDateString("cs-CZ")}</p>
                {f.place && <p className="text-sm text-stone-600">📍 {f.place}</p>}
                {f.note && <p className="text-sm text-stone-600">{f.note}</p>}
                {i === finds.length - 1 && <span className="chip mt-1 bg-amber-100 text-amber-800">první nález</span>}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
