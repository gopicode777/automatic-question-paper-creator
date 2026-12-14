/**
 * AI client — wired to Groq (groq.com), NOT xAI's "Grok".
 * OpenAI-compatible endpoint: /openai/v1/chat/completions
 *
 * Names (grokJson, GROK_MODEL, GROK_API_KEY...) are kept so the rest of the
 * app needs no changes. Get a key from https://console.groq.com/keys
 *
 * NOTE: Groq retires models often. If you see "model not found / decommissioned",
 * pick a current model from https://console.groq.com/docs/models and set
 * GROK_MODEL / GROK_VISION_MODEL in your env (no code change needed).
 */

const GROK_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Text model (supports JSON mode)
export const GROK_MODEL = process.env.GROK_MODEL || "openai/gpt-oss-120b";
const GROK_TEXT_FALLBACK = process.env.GROK_MODEL_FALLBACK || "openai/gpt-oss-20b";

// Vision model (image input: syllabus OCR, reference-paper analysis)
export const GROK_VISION_MODEL = process.env.GROK_VISION_MODEL || "qwen/qwen3.8-27b";
const GROK_VISION_FALLBACK = process.env.GROK_VISION_MODEL_FALLBACK || "qwen/qwen3.6-27b";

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

function hasImage(messages: GrokMessage[]): boolean {
  return messages.some(
    (m) =>
      Array.isArray(m.content) &&
      m.content.some((p) => (p as { type?: string }).type === "image_url")
  );
}

async function requestGroq(
  apiKey: string,
  model: string,
  messages: GrokMessage[],
  opts: CallOpts
): Promise<Response> {
  const isGptOss = model.startsWith("openai/gpt-oss");

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: opts.temperature ?? 0.4,
  };

  if (opts.maxTokens) {
    // Reasoning models spend part of max_tokens on "thinking", so add headroom.
    body.max_tokens = Math.min(opts.maxTokens + 1500, 8000);
  }
  if (opts.jsonMode) body.response_format = { type: "json_object" };
  if (isGptOss) body.reasoning_effort = "low"; // faster + cheaper

  return fetch(GROK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
}

async function callGrok(messages: GrokMessage[], opts: CallOpts = {}): Promise<string> {
  const apiKey = process.env.GROK_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROK_API_KEY is not set. Add it to your .env / Vercel env vars. " +
        "Get a key from https://console.groq.com/keys"
    );
  }

  const vision = hasImage(messages);
  const primary = opts.model || (vision ? GROK_VISION_MODEL : GROK_MODEL);
  const fallback = vision ? GROK_VISION_FALLBACK : GROK_TEXT_FALLBACK;

  let res = await requestGroq(apiKey, primary, messages, opts);

  // Model retired / rate-limited / temporarily down -> try the fallback model once.
  if (!res.ok && [400, 404, 429, 500, 503].includes(res.status) && fallback !== primary) {
    console.error(`[groq] ${primary} failed (${res.status}), retrying with ${fallback}`);
    res = await requestGroq(apiKey, fallback, messages, opts);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    let msg = errText;
    try {
      msg = JSON.parse(errText)?.error?.message || errText;
    } catch {}
    throw new Error(`Groq API error (${res.status}): ${msg}`);
  }

  const data = await res.json();
  let content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Groq API returned an empty or unexpected response");
  }

  // Some reasoning models (e.g. Qwen) may include <think>...</think> blocks.
  content = content.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  return content;
}

/** Call Groq expecting a structured JSON reply. */
export async function grokJson<T = unknown>(
  messages: GrokMessage[],
  opts: Omit<CallOpts, "jsonMode"> = {}
): Promise<T> {
  const raw = await callGrok(messages, { ...opts, jsonMode: true });
  try {
    return JSON.parse(raw) as T;
  } catch {
    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned) as T;
  }
}

/** Call Groq expecting free-form text. */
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
