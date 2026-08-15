/**
 * AI client — currently wired to Groq (groq.com), the fast-inference host for
 * open models like Llama. NOT the same company as xAI's "Grok" — easy mix-up,
 * different service. Groq's API is OpenAI-compatible at /openai/v1/chat/completions.
 *
 * Function names (grokJson, grokText, GROK_MODEL, etc.) and env var names
 * (GROK_API_KEY, GROK_MODEL, GROK_VISION_MODEL) are kept as-is throughout the
 * app so nothing else needs to change if you later swap back to actual xAI
 * Grok — only the URL and default model names below would need to change.
 *
 * Get a key from https://console.groq.com/keys (keys look like "gsk_...").
 */

const GROK_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// llama-3.3-70b-versatile: strong general-purpose text model, supports JSON mode.
export const GROK_MODEL = process.env.GROK_MODEL || "llama-3.3-70b-versatile";

// llama-4-scout: Groq's current vision-capable model (for syllabus/reference image analysis).
export const GROK_VISION_MODEL =
  process.env.GROK_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct";

export type GrokRole = "system" | "user" | "assistant";

export interface GrokMessage {
  role: GrokRole;
  content: string | Array<Record<string, unknown>>;
}

interface CallOpts {
  model?: string;
  temperature?: number;
  jsonMode?: boolean;
  maxTokens?: number;
}

async function callGrok(messages: GrokMessage[], opts: CallOpts = {}): Promise<string> {
  const apiKey = process.env.GROK_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROK_API_KEY is not set. Add it to your .env file (see .env.example). " +
        "Get a key from https://console.groq.com/keys"
    );
  }

  const body: Record<string, unknown> = {
    model: opts.model || GROK_MODEL,
    messages,
    temperature: opts.temperature ?? 0.4,
  };
  if (opts.maxTokens) body.max_tokens = opts.maxTokens;
  if (opts.jsonMode) body.response_format = { type: "json_object" };

  const res = await fetch(GROK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Grok API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("Grok API returned an unexpected response shape");
  }
  return content;
}

/** Call Grok expecting a structured JSON reply. */
export async function grokJson<T = unknown>(
  messages: GrokMessage[],
  opts: Omit<CallOpts, "jsonMode"> = {}
): Promise<T> {
  const raw = await callGrok(messages, { ...opts, jsonMode: true });
  try {
    return JSON.parse(raw) as T;
  } catch {
    // Some models occasionally wrap JSON in code fences despite json_object mode.
    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned) as T;
  }
}

/** Call Grok expecting free-form text. */
export async function grokText(messages: GrokMessage[], opts: CallOpts = {}): Promise<string> {
  return callGrok(messages, opts);
}

/** Build a multimodal user-message content array (text + one image). */
export function imageMessageContent(prompt: string, base64Image: string, mimeType = "image/png") {
  return [
    { type: "text", text: prompt },
    { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Image}` } },
  ];
}
