"use client";

import { useEffect, useRef, useState } from "react";
import { cleanReferrer, QUESTIONS, type QuestionKey } from "@/lib/feedback-logic";

// Zpětná vazba: tlačítko na každé stránce (i pro nepřihlášené) a jedna otázka u výsledku určení.
// Přikládá se jen kontext (stránka, prohlížeč, okno, poslední chyba z konzole), nikdy obsah, který uživatel do appky vložil.

let lastConsoleError = "";

function installErrorCapture() {
  const w = window as Window & { __feedbackCapture?: boolean };
  if (w.__feedbackCapture) return;
  w.__feedbackCapture = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    lastConsoleError = args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack ?? ""}` : String(a))).join(" ");
    original(...args);
  };
  window.addEventListener("error", (e) => (lastConsoleError = e.error?.stack ?? e.message));
  window.addEventListener("unhandledrejection", (e) => (lastConsoleError = String(e.reason?.stack ?? e.reason)));
}

export async function sendFeedback(payload: Record<string, unknown>) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      pageUrl: location.pathname + location.search,
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      consoleError: lastConsoleError,
    }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Odeslání se nepovedlo");
}

type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void };

/** Diktování přes Web Speech API (Chrome, Safari); jinde se tlačítko neukáže. */
function DictateButton({ onText }: { onText: (text: string) => void }) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;

  function toggle() {
    if (listening) return recognition.current?.stop();
    const r = new Ctor!();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => onText(Array.from(e.results).map((res) => res[0].transcript).join(" "));
    r.onend = () => setListening(false);
    recognition.current = r;
    r.start();
    setListening(true);
  }

  return (
    <button type="button" onClick={toggle} className={`btn px-3 py-1.5 text-sm ${listening ? "bg-rose-50 text-rose-700" : ""}`}>
      {listening ? "⏹ Zastavit diktování" : "🎤 Diktovat"}
    </button>
  );
}

const KINDS = [
  { value: "chyba", label: "🐞 Chyba" },
  { value: "napad", label: "💡 Nápad" },
  { value: "dojem", label: "💬 Dojem" },
] as const;

/** Tlačítko „Zpětná vazba“ a panel (v layoutu, tedy na každé stránce). */
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("chyba");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [status, setStatus] = useState<"" | "sending" | "sent">("");
  const [error, setError] = useState("");
  const dictated = useRef("");

  useEffect(() => {
    installErrorCapture();
    // Odkaz pro konkrétního člověka: ?od=jmeno → cookie, přidá se ke všemu, co pošle.
    const od = cleanReferrer(new URLSearchParams(location.search).get("od"));
    if (od) document.cookie = `od=${encodeURIComponent(od)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("sending");
    try {
      await sendFeedback({ kind, message, who });
      setStatus("sent");
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("");
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-20 flex flex-col items-end gap-2">
      {open && (
        <form onSubmit={submit} className="card w-[min(22rem,calc(100vw-2rem))] space-y-3 shadow-lg" data-testid="feedback-panel">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-emerald-900">Zpětná vazba</h2>
            <button type="button" aria-label="Zavřít" className="text-xl text-stone-500" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          {status === "sent" ? (
            <div className="space-y-3 text-center">
              <p className="text-lg">🙏 Díky, dorazilo to.</p>
              <button type="button" className="btn" onClick={() => setStatus("")}>
                Napsat další
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                {KINDS.map((k) => (
                  <button
                    type="button"
                    key={k.value}
                    onClick={() => setKind(k.value)}
                    className={`chip flex-1 ${kind === k.value ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-900"}`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
                className="input"
                placeholder={kind === "chyba" ? "Co nefunguje?" : kind === "napad" ? "Co vám chybí?" : "Jak se vám appka líbí?"}
              />
              <DictateButton
                onText={(text) => {
                  // Diktát se připojí za text, který byl v poli při jeho začátku.
                  if (!dictated.current) dictated.current = message ? `${message} ` : " ";
                  setMessage(`${dictated.current}${text}`.trimStart());
                }}
              />
              <label className="block">
                <span className="label">Kdo jste (nepovinné)</span>
                <input value={who} onChange={(e) => setWho(e.target.value)} className="input" placeholder="Jméno nebo e-mail" />
              </label>
              <p className="text-xs text-stone-500">Přiloží se adresa stránky, verze appky, účet, prohlížeč a poslední chyba. Vaše fotky ani nálezy ne.</p>
              {error && <p className="text-sm text-red-700">{error}</p>}
              <button disabled={status === "sending"} className="btn-primary w-full">
                {status === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
            </>
          )}
        </form>
      )}
      <button
        className="btn-primary shadow-lg"
        onClick={() => {
          setOpen(!open);
          dictated.current = "";
        }}
      >
        💬 Zpětná vazba
      </button>
    </div>
  );
}

const ASKED_KEY = "poznavacka-otazka";

/**
 * Jedna otázka ve správnou chvíli (u výsledku určení): palec nahoru/dolů a nepovinná věta.
 * Ukáže se nejvýš jednou za návštěvu (sessionStorage) a jde zavřít.
 */
export function QuestionPrompt({
  question,
  photoKey,
  group,
  suggested,
}: {
  question: QuestionKey;
  photoKey: string;
  group: string;
  suggested: string;
}) {
  const [visible, setVisible] = useState(() => !sessionStorage.getItem(ASKED_KEY));
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [message, setMessage] = useState("");
  const [attachPhoto, setAttachPhoto] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (visible) sessionStorage.setItem(ASKED_KEY, "1");
  }, [visible]);

  if (!visible) return null;

  async function submit() {
    if (!rating) return;
    setSent(true);
    await sendFeedback({ kind: "otazka", question, rating, message, ref: photoKey, attachPhoto, group, suggested }).catch(() => setSent(false));
  }

  return (
    <div className="card relative space-y-3 border-amber-200 bg-amber-50" data-testid="question-prompt">
      <button type="button" aria-label="Zavřít" className="absolute right-3 top-2 text-xl text-stone-500" onClick={() => setVisible(false)}>
        ×
      </button>
      {sent ? (
        <p className="text-center">🙏 Díky za odpověď!</p>
      ) : (
        <>
          <p className="pr-6 font-semibold text-emerald-900">{QUESTIONS[question]}</p>
          <div className="flex gap-3">
            {(["up", "down"] as const).map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setRating(r)}
                className={`btn flex-1 text-2xl ${rating === r ? "border-emerald-600 bg-emerald-100" : ""}`}
                aria-label={r === "up" ? "Ano" : "Ne"}
              >
                {r === "up" ? "👍" : "👎"}
              </button>
            ))}
          </div>
          {rating && (
            <>
              <input value={message} onChange={(e) => setMessage(e.target.value)} className="input" placeholder="Chcete něco dodat? (nepovinné)" />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={attachPhoto} onChange={(e) => setAttachPhoto(e.target.checked)} />
                Přiložit fotku
              </label>
              <button type="button" className="btn-primary w-full" onClick={submit}>
                Odeslat
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
