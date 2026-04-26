import { GoogleGenerativeAI } from "@google/generative-ai";

export interface GeneratedCard {
  front: string;
  back: string;
}

const SYSTEM_PROMPT = `You are an expert tutor creating high-quality flashcards.
Given source material, output flashcards as JSON only — no prose, no markdown, no commentary.

Rules:
- Each card has a "front" (question/prompt) and "back" (concise answer).
- Cards must be atomic: one fact or concept per card.
- Front should be a question, definition prompt, or fill-in-the-blank — not a header.
- Back should be 1–3 sentences, factually grounded in the source.
- Skip trivial restatements. Prefer cards that test understanding.
- Output strict JSON: { "cards": [ { "front": "...", "back": "..." }, ... ] }`;

// Tried in order. Google deprecates models periodically — having fallbacks
// means a single deprecation doesn't break the feature.
const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
];

/**
 * Generate flashcards from source text using Gemini.
 * Falls back to a heuristic generator (sentence splitting) if GEMINI_API_KEY is
 * not set, or if every candidate model fails (e.g. all deprecated, quota hit,
 * network error).
 */
export async function generateCards(
  source: string,
  count: number
): Promise<{ cards: GeneratedCard[]; provider: "gemini" | "heuristic" }> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return { cards: heuristicCards(source, count), provider: "heuristic" };
  }

  const override = process.env.GEMINI_MODEL;
  const candidates = override ? [override, ...MODEL_CANDIDATES] : MODEL_CANDIDATES;

  const genAI = new GoogleGenerativeAI(apiKey);
  const prompt = `Generate exactly ${count} flashcards from the following source material.\n\nSOURCE:\n${source}`;
  const errors: string[] = [];

  for (const modelName of candidates) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: SYSTEM_PROMPT,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const parsed = JSON.parse(text) as { cards?: GeneratedCard[] };

      const cards = (parsed.cards ?? [])
        .filter(
          (c): c is GeneratedCard =>
            !!c && typeof c.front === "string" && typeof c.back === "string"
        )
        .slice(0, count)
        .map((c) => ({ front: c.front.trim(), back: c.back.trim() }))
        .filter((c) => c.front.length > 0 && c.back.length > 0);

      if (cards.length === 0) throw new Error("No valid cards in AI response");

      console.log(`[ai.generateCards] Used model: ${modelName}`);
      return { cards, provider: "gemini" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${modelName}: ${msg.slice(0, 200)}`);
      // 404 / model-not-found → try next candidate. Other errors (auth, quota,
      // network) usually apply to all models, but trying once more is cheap.
    }
  }

  console.error("[ai.generateCards] All Gemini models failed, using heuristic:\n" + errors.join("\n"));
  return { cards: heuristicCards(source, count), provider: "heuristic" };
}

/**
 * Fallback generator: splits text into sentences and turns each into a
 * cloze-style "fill in the blank" card. Not as good as AI, but means the
 * feature still works without an API key.
 */
function heuristicCards(source: string, count: number): GeneratedCard[] {
  const sentences = source
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30 && s.length < 240);

  const cards: GeneratedCard[] = [];
  for (const sentence of sentences) {
    if (cards.length >= count) break;
    const words = sentence.split(" ");
    // Pick the longest non-trivial word as the blank target
    const target = [...words]
      .sort((a, b) => b.length - a.length)
      .find((w) => /^[A-Za-z][A-Za-z-]{4,}$/.test(w));
    if (!target) continue;
    const front = sentence.replace(
      new RegExp(`\\b${escapeRegex(target)}\\b`),
      "_____"
    );
    cards.push({ front: `Fill in the blank: ${front}`, back: target });
  }
  return cards;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
