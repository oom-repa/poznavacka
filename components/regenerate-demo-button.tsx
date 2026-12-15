"use client";

import { useState, useTransition } from "react";
import { regenerateDemoData } from "@/app/o-demu/actions";

/** „Přegenerovat demo data“: po potvrzení vrátí demo účty do výchozího stavu. */
export function RegenerateDemoButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  function regenerate() {
    if (!window.confirm("Smazat všechny nálezy a fotky demo účtů a nahrát znovu výchozí ukázková data?")) return;
    setResult(null);
    startTransition(async () => setResult(await regenerateDemoData()));
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={regenerate} disabled={pending} className="btn">
        {pending ? "Přegenerovávám…" : "🔄 Přegenerovat demo data"}
      </button>
      {result && <p className={result.ok ? "text-emerald-700" : "text-red-600"}>{result.message}</p>}
    </div>
  );
}
