import Link from "next/link";
import { GroupChips } from "@/components/group-chips";
import { Photo } from "@/components/photo";
import { requireUser } from "@/lib/auth";
import { listSpecies, speciesPerGroup } from "@/lib/data";
import { GROUPS, isGroup, type Group } from "@/lib/groups";
import { photoUrl } from "@/lib/storage";

export default async function CollectionPage({ searchParams }: { searchParams: Promise<{ skupina?: string; q?: string }> }) {
  const { skupina = "", q = "" } = await searchParams;
  const group = isGroup(skupina) ? skupina : undefined;
  const user = await requireUser();
  const [rows, counts] = await Promise.all([listSpecies(user.id, { group, q }), speciesPerGroup(user.id)]);
  const photos = await Promise.all(rows.map((r) => photoUrl(r.storagePath)));

  const hrefFor = (g?: Group) => `/sbirka?${new URLSearchParams({ ...(g ? { skupina: g } : {}), ...(q ? { q } : {}) })}`;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-emerald-900">Moje sbírka</h1>
      <GroupChips counts={counts} active={group} hrefFor={hrefFor} />
      <form className="flex gap-2">
        {group && <input type="hidden" name="skupina" value={group} />}
        <input name="q" defaultValue={q} placeholder="Hledat druh (česky i latinsky)" className="input" />
        <button className="btn-primary">Hledat</button>
      </form>

      {rows.length === 0 ? (
        <p className="card text-center text-stone-600">
          Nic tu není. <Link href="/urcit" className="text-emerald-700 underline">Vyfoť první nález!</Link>
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="species-list">
          {rows.map((s, i) => (
            <li key={s.nameCs}>
              <Link href={`/druh/${encodeURIComponent(s.nameCs)}`} className="card block overflow-hidden p-0">
                <Photo url={photos[i]} alt={s.nameCs} className="aspect-square w-full" />
                <div className="p-3">
                  <p className="font-semibold">
                    {GROUPS[s.group].emoji} {s.nameCs}
                  </p>
                  {s.nameLat && <p className="text-sm italic text-stone-500">{s.nameLat}</p>}
                  <p className="text-sm text-stone-500">
                    {s.finds}× · naposledy {new Date(s.lastSeen).toLocaleDateString("cs-CZ")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
