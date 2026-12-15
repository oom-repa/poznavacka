"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_PUBLIC } from "@/lib/demo-account";

/** Tlačítka „Vyzkoušet jako …“ pro každý demo účet: jedno kliknutí přihlásí bez psaní hesla. */
export function DemoButtons() {
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function tryAs(login: string) {
    setPending(login);
    setError("");
    try {
      // Server (app/api/auth) přeloží demo jméno a heslo `demo` na demo účet, případně ho rovnou založí.
      const { error } = await authClient.signIn.email({ email: login, password: DEMO_PASSWORD_PUBLIC });
      if (error) throw error;
      window.location.replace("/");
    } catch {
      setError("Demo se teď nepodařilo spustit. Zkuste to prosím za chvíli znovu.");
      setPending("");
    }
  }

  return (
    <div className="space-y-3">
      {DEMO_ACCOUNTS.map((account) => (
        <div key={account.login} className="space-y-1">
          <button
            type="button"
            disabled={Boolean(pending)}
            onClick={() => tryAs(account.login)}
            className="btn-primary w-full px-6 py-3 text-lg"
          >
            {pending === account.login ? "Přihlašuji…" : `Vyzkoušet jako ${account.label}`}
          </button>
          <p className="text-sm text-stone-600">{account.description}</p>
        </div>
      ))}
      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
