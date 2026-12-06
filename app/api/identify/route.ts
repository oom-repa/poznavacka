import { identify } from "@/lib/ai";
import { AiLimitError, releaseAiCall, reserveAiCall } from "@/lib/ai-limit";
import { currentUser } from "@/lib/auth";
import { ownsKey, readObject } from "@/lib/storage";
import { returnIdentification, takeIdentification } from "@/lib/usage";

export const maxDuration = 60;

/** Fotka (už nahraná v úložišti) → Claude vision → strukturované určení. Hlídá denní a měsíční limit. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášený uživatel" }, { status: 401 });

  const { key, region, habitat } = (await request.json()) as { key: string; region?: string; habitat?: string };
  if (!ownsKey(user.id, key)) return Response.json({ error: "Nenalezeno" }, { status: 404 });
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Určování zatím není zapnuté (chybí klíč k AI)." }, { status: 503 });
  }
  try {
    await reserveAiCall(user.id);
  } catch (error) {
    if (error instanceof AiLimitError) return Response.json({ error: error.message }, { status: 429 });
    throw error;
  }
  if (!(await takeIdentification(user.id))) {
    await releaseAiCall(user.id);
    return Response.json({ error: "Tento měsíc už jsi vyčerpal limit určení." }, { status: 429 });
  }

  try {
    return Response.json(await identify(await readObject(key), { region, habitat }));
  } catch (error) {
    await returnIdentification(user.id);
    await releaseAiCall(user.id);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
