import { Identifier } from "@/components/identifier";
import { requireUser } from "@/lib/auth";
import { speciesNames } from "@/lib/data";
import { monthlyLimit, usedThisMonth } from "@/lib/usage";

export default async function IdentifyPage() {
  const user = await requireUser();
  const [names, used] = await Promise.all([speciesNames(user.id), usedThisMonth(user.id)]);
  const left = Math.max(0, monthlyLimit() - used);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-emerald-900">Co jsem to našel?</h1>
        <p className="text-sm text-stone-600" data-testid="usage">
          Určení tento měsíc: {used} / {monthlyLimit()}
        </p>
      </div>
      {left > 0 ? (
        <Identifier names={names} />
      ) : (
        <p className="card text-lg">Tento měsíc už jsi vyčerpal všechna určení. Další přibudou 1. dne příštího měsíce.</p>
      )}
    </div>
  );
}
