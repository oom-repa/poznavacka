import Anthropic from "@anthropic-ai/sdk";
import { GROUP_KEYS, withSafety, type Identification } from "./groups.ts";

// Identifikace druhu z fotky přes Claude (vision) se strukturovaným JSON výstupem.

const model = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

const PROMPT = `Jsi zkušený přírodovědec a průvodce přírodou. Z fotky urči organismus (pták, rostlina, houba, hmyz, ryba, savec nebo jiné).
Ber ohled na výskyt v České republice a ve střední Evropě; když je uveden kraj nebo prostředí, zohledni je.
Vrať:
- "group": skupina organismu.
- "name_cs": český název druhu (nebo rodu, pokud druh nejde poznat).
- "name_lat": latinský (vědecký) název.
- "confidence": "vysoka", "stredni" nebo "nizka" – jak moc si jsi jistý.
- "alternatives": 2–3 podobné druhy, se kterými jde organismus zaměnit; u každého "difference" = jednou větou, podle čeho je rozlišit.
- "description": 2–4 krátké věty pro děti i dospělé: kde se u nás vyskytuje a jedna zajímavost.
- "warning": bezpečnostní varování (u hub vždy „Nikdy nejez houbu jen podle aplikace!“, u jedovatých rostlin a živočichů krátké upozornění), jinak prázdný řetězec.
Piš česky, srozumitelně a vlídně. Pokud na fotce žádný organismus není, napiš to do "description", "name_cs" nastav na „Neurčeno“ a "confidence" na „nizka“.`;

const alternativeSchema = {
  type: "object",
  properties: { name_cs: { type: "string" }, name_lat: { type: "string" }, difference: { type: "string" } },
  required: ["name_cs", "name_lat", "difference"],
  additionalProperties: false,
};

const schema = {
  type: "object",
  properties: {
    group: { type: "string", enum: GROUP_KEYS },
    name_cs: { type: "string" },
    name_lat: { type: "string" },
    confidence: { type: "string", enum: ["vysoka", "stredni", "nizka"] },
    alternatives: { type: "array", items: alternativeSchema },
    description: { type: "string" },
    warning: { type: "string" },
  },
  required: ["group", "name_cs", "name_lat", "confidence", "alternatives", "description", "warning"],
  additionalProperties: false,
};

export async function identify(photo: Buffer, context: { region?: string; habitat?: string }) {
  const hints = [context.region && `Kraj: ${context.region}`, context.habitat && `Prostředí: ${context.habitat}`].filter(Boolean);
  const response = await new Anthropic().messages.create({
    model: model(),
    max_tokens: 2000,
    system: PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: photo.toString("base64") } },
          { type: "text", text: ["Co je na fotce?", ...hints].join("\n") },
        ],
      },
    ],
    output_config: { format: { type: "json_schema", schema } },
  });
  const text = response.content.find((block) => block.type === "text")?.text;
  if (!text) throw new Error("Model nevrátil odpověď");
  return withSafety(JSON.parse(text) as Identification);
}
