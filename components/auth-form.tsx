"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { DemoButtons } from "@/components/demo-buttons";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_PUBLIC } from "@/lib/demo-account";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  const isSignIn = mode === "sign-in";

  return (
    <div className="mx-auto mt-10 flex max-w-sm flex-col gap-6 px-4">
      {isSignIn && (
        <section className="card space-y-3 bg-gradient-to-br from-emerald-50 to-lime-50" aria-label="Vyzkoušet demo">
          <h1 className="text-2xl font-bold text-emerald-900">Vyzkoušet demo</h1>
          <p className="text-sm text-stone-600">Bez registrace a bez hesla, jedním kliknutím.</p>
          <DemoButtons />
          <Link href="/o-demu" className="block text-sm text-emerald-700 underline">
            O tomto demu: co funguje a co je simulované
          </Link>
        </section>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <h2 className={isSignIn ? "text-xl font-semibold" : "text-2xl font-bold"}>{isSignIn ? "Přihlášení" : "Registrace"}</h2>
        {!isSignIn && <input name="name" placeholder="Jméno" required className="input" />}
        <input
          name="email"
          type={isSignIn ? "text" : "email"}
          inputMode="email"
          autoCapitalize="none"
          placeholder={isSignIn ? "E-mail nebo demo jméno" : "E-mail"}
          aria-label={isSignIn ? "E-mail nebo demo jméno" : "E-mail"}
          required
          className="input"
        />
        <input
          name="password"
          type="password"
          placeholder={isSignIn ? "Heslo" : "Heslo (aspoň 8 znaků)"}
          aria-label="Heslo"
          minLength={isSignIn ? undefined : 8}
          required
          className="input"
        />
        {error && <p className="text-red-600">{error}</p>}
        <button disabled={pending} className={isSignIn ? "btn" : "btn-primary"}>
          {isSignIn ? "Přihlásit" : "Zaregistrovat"}
        </button>
        {isSignIn ? (
          <Link href="/auth/sign-up" className="text-sm text-emerald-700">
            Nemám účet – registrace
          </Link>
        ) : (
          <Link href="/auth/sign-in" className="text-sm text-emerald-700">
            Už mám účet
          </Link>
        )}
        {isSignIn && (
          <p className="text-xs opacity-60">
            Demo ručně: jméno {DEMO_ACCOUNTS[0].login}, heslo {DEMO_PASSWORD_PUBLIC}
          </p>
        )}
      </form>
    </div>
  );
}
