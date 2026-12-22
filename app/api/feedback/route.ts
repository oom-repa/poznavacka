import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { feedbackUser, recordFeedback } from "@/lib/feedback";
import { isFeedbackKind, QUESTIONS } from "@/lib/feedback-logic";
import { isGroup } from "@/lib/groups";
import { ownsKey } from "@/lib/storage";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

type Body = {
  kind?: string;
  message?: string;
  who?: string;
  question?: string;
  rating?: string;
  ref?: string;
  group?: string;
  suggested?: string;
  attachPhoto?: boolean;
  pageUrl?: string;
  userAgent?: string;
  viewport?: string;
  consoleError?: string;
};

/** Zpětná vazba z panelu i z otázek u určení. Funguje i pro nepřihlášené. */
export async function POST(request: Request) {
  const body = (await request.json()) as Body;
  if (!isFeedbackKind(body.kind) || body.kind === "oprava") return Response.json({ error: "Neznámý typ" }, { status: 400 });
  if (body.kind !== "otazka" && !body.message?.trim()) return Response.json({ error: "Napište prosím pár slov." }, { status: 400 });

  const user = await currentUser();
  const question = body.kind === "otazka" && body.question && body.question in QUESTIONS ? body.question : "";
  if (body.kind === "otazka" && !question) return Response.json({ error: "Neznámá otázka" }, { status: 400 });
  // Klíč fotky (určení) jen vlastní; fotka se přikládá jen se zaškrtnutím.
  const ref = user && body.ref && ownsKey(user.id, body.ref) ? body.ref : "";

  // Samotný palec bez věty jen do databáze (statistiky), ať repo se zpětnou vazbou nezahltí.
  const issue = body.kind !== "otazka" || Boolean(body.message?.trim());
  const limited = issue ? await takeFeedbackSlot(db(), request.headers, user?.id) : null;
  if (limited) return Response.json({ error: limited }, { status: 429 });

  await recordFeedback(
    {
      kind: body.kind,
      message: body.message,
      who: body.who,
      question,
      rating: body.rating === "up" || body.rating === "down" ? body.rating : null,
      ref,
      group: body.group && isGroup(body.group) ? body.group : "",
      suggested: body.suggested,
      photoPath: ref && body.attachPhoto ? ref : "",
      pageUrl: body.pageUrl,
      userAgent: body.userAgent ?? request.headers.get("user-agent") ?? "",
      viewport: body.viewport,
      consoleError: body.consoleError,
    },
    feedbackUser(user),
    { issue },
  );
  return Response.json({ ok: true });
}
