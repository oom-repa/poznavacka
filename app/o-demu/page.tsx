import Link from "next/link";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/demo-account";
import { DEMO_MISSING, DEMO_PURPOSE, DEMO_SIMULATED, DEMO_STEPS, DEMO_WORKS } from "@/lib/demo-info";

export const metadata = { title: "O tomto demu · Poznávačka přírody" };

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default async function AboutDemoPage() {
  const user = await currentUser();

  return (
    <article className="space-y-6">
      <h1 className="text-3xl font-extrabold text-emerald-900">O tomto demu</h1>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">K čemu appka slouží</h2>
        {DEMO_PURPOSE.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Role</h2>
        <ul className="list-disc space-y-1 pl-5">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.login}>
              <strong>{a.label}</strong> (demo jméno <code>{a.login}</code>, heslo <code>demo</code>): {a.description}
            </li>
          ))}
        </ul>
        <p className="text-sm text-stone-600">Appka má jen jeden typ uživatele; každý vidí jen svoje nálezy a fotky.</p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Co je plně funkční</h2>
        <List items={DEMO_WORKS} />
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Co je simulované</h2>
        <List items={DEMO_SIMULATED} />
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Co zatím chybí</h2>
        <List items={DEMO_MISSING} />
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Ukázka za 5 minut</h2>
        <ol className="list-decimal space-y-1 pl-5">
          {DEMO_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl font-semibold text-emerald-900">Vrátit demo do výchozího stavu</h2>
        <p>
          Smaže nálezy a fotky všech demo účtů (včetně zkušebních záznamů z předchozích ukázek) a nahraje znovu výchozí
          ukázkové nálezy s daty podle dnešního dne. Jde to kdykoli zopakovat.
        </p>
        {user ? (
          <RegenerateDemoButton />
        ) : (
          <p className="text-sm text-stone-600">Tlačítko se ukáže po přihlášení.</p>
        )}
      </section>

      <p>
        <Link href="/" className="btn-primary">
          Zpět do appky
        </Link>
      </p>
    </article>
  );
}
