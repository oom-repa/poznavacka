"use client";

import Link from "next/link";
import { useState } from "react";
import { prepareUpload, saveObservation } from "@/app/actions";
import { QuestionPrompt } from "@/components/feedback";
import { ResultCard } from "@/components/result-card";
import { SpeciesInputs } from "@/components/species-input";
import { HABITATS, REGIONS, type Identification } from "@/lib/groups";

/** Zmenší fotku z mobilu (JPEG, max. 1600 px), ať se rychle nahraje a AI ji zpracuje levně. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.85));
}

const today = () => new Date().toISOString().slice(0, 10);

type Saved = { id: string; firstFind: boolean; nameCs: string };

export function Identifier({ names }: { names: { nameCs: string; nameLat: string }[] }) {
  const [preview, setPreview] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [region, setRegion] = useState("");
  const [habitat, setHabitat] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [key, setKey] = useState("");
  const [result, setResult] = useState<Identification | null>(null);
  const [nameCs, setNameCs] = useState("");
  const [nameLat, setNameLat] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    reset();
    const small = await shrink(file);
    setBlob(small);
    setPreview(URL.createObjectURL(small));
  }

  function reset() {
    setResult(null);
    setSaved(null);
    setError("");
    setKey("");
  }

  async function identify() {
    if (!blob) return;
    setError("");
    try {
      setStatus("Nahrávám fotku…");
      const upload = await prepareUpload();
      const put = await fetch(upload.url, { method: "PUT", body: blob, headers: { "Content-Type": "image/jpeg" } });
      if (!put.ok) throw new Error("Nahrání fotky se nepovedlo");
      setStatus("Přemýšlím, co to je… 🔍");
      const res = await fetch("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: upload.key, region, habitat }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Určení se nepovedlo");
      setKey(upload.key);
      setResult(data);
      setNameCs(data.name_cs);
      setNameLat(data.name_lat);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStatus("");
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!result) return;
    const form = new FormData(event.currentTarget);
    setStatus("Ukládám do sbírky…");
    try {
      const { id, firstFind } = await saveObservation({
        key,
        result,
        nameCs,
        nameLat,
        observedAt: String(form.get("observed_at")),
        place: String(form.get("place")),
        note: String(form.get("note")),
      });
      setSaved({ id, firstFind, nameCs: nameCs || result.name_cs });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStatus("");
    }
  }

  if (saved) {
    return (
      <div className="card space-y-4 text-center" data-testid="saved">
        {saved.firstFind ? (
          <>
            <p className="animate-bounce text-6xl">🎉</p>
            <p className="text-3xl font-extrabold text-amber-600">PRVNÍ NÁLEZ!</p>
            <p className="text-lg">
              <strong>{saved.nameCs}</strong> je ve tvé sbírce poprvé.
            </p>
          </>
        ) : (
          <p className="text-xl">
            ✅ Další nález druhu <strong>{saved.nameCs}</strong> je uložený.
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/nalez/${saved.id}`} className="btn">
            Detail nálezu
          </Link>
          <Link href="/sbirka" className="btn">
            Moje sbírka
          </Link>
          <button
            className="btn-primary"
            onClick={() => {
              reset();
              setPreview("");
              setBlob(null);
            }}
          >
            Určit další
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!result && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="btn-primary cursor-pointer py-5 text-lg">
              📷 Vyfotit
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            <label className="btn cursor-pointer py-5 text-lg">
              🖼️ Vybrat fotku
              <input type="file" accept="image/*" className="hidden" data-testid="file-input" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          </div>

          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- náhled z blob: URL
            <img src={preview} alt="Vybraná fotka" className="max-h-80 w-full rounded-2xl object-cover" />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="label">Kraj (nepovinné)</span>
              <select value={region} onChange={(e) => setRegion(e.target.value)} className="input">
                <option value="">—</option>
                {REGIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Prostředí (nepovinné)</span>
              <select value={habitat} onChange={(e) => setHabitat(e.target.value)} className="input">
                <option value="">—</option>
                {HABITATS.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </label>
          </div>

          {status ? (
            <p className="card text-center text-lg" role="status">
              ⏳ {status}
            </p>
          ) : (
            <button disabled={!blob} onClick={identify} className="btn-primary w-full py-4 text-lg">
              Co to je?
            </button>
          )}
        </>
      )}

      {result && (
        <>
          <ResultCard result={result} photoUrl={preview} />
          <QuestionPrompt
            key={key}
            question={result.confidence === "nizka" ? "dalsi_fotka" : "spravne"}
            photoKey={key}
            group={result.group}
            suggested={result.name_cs}
          />
          <form onSubmit={save} className="card space-y-3">
            <h2 className="text-xl font-semibold text-emerald-900">Uložit do sbírky</h2>
            <p className="text-sm text-stone-600">AI se může mýlit – název můžeš přepsat nebo vybrat z druhů, které už máš.</p>
            <SpeciesInputs
              names={names}
              nameCs={nameCs}
              nameLat={nameLat}
              onChange={(cs, lat) => {
                setNameCs(cs);
                setNameLat(lat);
              }}
            />
            <div className="flex flex-wrap gap-2">
              {result.alternatives.map((a) => (
                <button
                  type="button"
                  key={a.name_cs}
                  className="chip bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                  onClick={() => {
                    setNameCs(a.name_cs);
                    setNameLat(a.name_lat);
                  }}
                >
                  Je to {a.name_cs}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Datum</span>
                <input type="date" name="observed_at" defaultValue={today()} className="input" />
              </label>
              <label>
                <span className="label">Místo (nepovinné)</span>
                <input name="place" defaultValue={[region, habitat].filter(Boolean).join(", ")} className="input" />
              </label>
            </div>
            <label className="block">
              <span className="label">Poznámka (nepovinné)</span>
              <textarea name="note" rows={2} className="input" />
            </label>
            <div className="flex flex-wrap gap-3">
              <button disabled={Boolean(status)} className="btn-primary">
                {status || "Uložit nález"}
              </button>
              <button type="button" className="btn" onClick={reset}>
                Zkusit jinou fotku
              </button>
            </div>
          </form>
        </>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
    </div>
  );
}
