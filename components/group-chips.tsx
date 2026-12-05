import Link from "next/link";
import { GROUP_KEYS, GROUPS, type Group } from "@/lib/groups";

/** Počty druhů po skupinách; s `hrefFor` fungují jako filtr sbírky. */
export function GroupChips({
  counts,
  active,
  hrefFor,
}: {
  counts: Partial<Record<Group, number>>;
  active?: Group;
  hrefFor?: (group?: Group) => string;
}) {
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const cls = (on: boolean) => `chip ${on ? "bg-emerald-600 text-white" : "bg-white text-emerald-900 border border-emerald-100"}`;
  return (
    <div className="flex flex-wrap gap-2" data-testid="group-chips">
      {hrefFor && (
        <Link href={hrefFor()} className={cls(!active)}>
          Vše {total}
        </Link>
      )}
      {GROUP_KEYS.filter((g) => counts[g] || hrefFor).map((g) =>
        hrefFor ? (
          <Link key={g} href={hrefFor(g)} className={cls(active === g)}>
            {GROUPS[g].emoji} {GROUPS[g].label} {counts[g] ?? 0}
          </Link>
        ) : (
          <span key={g} className={cls(false)}>
            {GROUPS[g].emoji} {GROUPS[g].label} {counts[g]}
          </span>
        ),
      )}
    </div>
  );
}
