import { APICallError, generateText } from "ai";
import { google } from "@ai-sdk/google";

export type SummaryResult = { text: string; model: string };

const MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash",
];

const TOTAL_BUDGET_MS = 50_000; 
const ATTEMPT_TIMEOUT_MS = 20_000; 
const RETRY_PAUSE_MS = 1_500; 
const MIN_SUMMARY_CHARS = 80; 
const cooldownUntil = new Map<string, number>();

function isCoolingDown(modelId: string) {
  return (cooldownUntil.get(modelId) ?? 0) > Date.now();
}

function startCooldown(modelId: string, error: unknown) {
  const body = APICallError.isInstance(error) ? (error.responseBody ?? "") : "";
  const seconds = Number(body.match(/"retryDelay"\s*:\s*"([\d.]+)s"/)?.[1] ?? 60);
  const ms = Math.min(Math.max(seconds * 1000, 15_000), 60 * 60_000);
  cooldownUntil.set(modelId, Date.now() + ms);
}

class EmptySummaryError extends Error {
  blocked: boolean;

  constructor(finishReason: string) {
    super(`The model returned no usable text (finishReason: ${finishReason})`);
    this.name = "EmptySummaryError";
    this.blocked = finishReason === "content-filter";
  }
}

function classify(error: unknown): "quota" | "retry" | "skip" {
  if (APICallError.isInstance(error)) {
    const status = error.statusCode;
    if (status === 429) return "quota";
    if (status === 400 || status === 401 || status === 403 || status === 404) {
      return "skip";
    }
    return "retry"; 
  }
  if (error instanceof EmptySummaryError) return error.blocked ? "skip" : "retry";
  return "retry"; 
}

function describeError(error: unknown): string {
  if (APICallError.isInstance(error)) {
    const quota = error.responseBody?.match(/"quotaId"\s*:\s*"([^"]+)"/)?.[1];
    return `HTTP ${error.statusCode ?? "?"}: ${error.message}${quota ? ` [${quota}]` : ""}`;
  }
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function generateAiSummary(input: {
  system: string;
  prompt: string;
}): Promise<SummaryResult> {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastError: unknown = new Error(
    "Every AI model is cooling down after hitting its rate limit.",
  );

  for (const modelId of MODEL_CHAIN) {
    if (isCoolingDown(modelId)) continue;

    for (let attempt = 1; attempt <= 2; attempt++) {
      const timeLeft = deadline - Date.now();
      if (timeLeft < 3_000) throw lastError;

      try {
        const { text, finishReason } = await generateText({
          model: google(modelId),
          system: input.system,
          prompt: input.prompt,
          maxOutputTokens: 8192,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, timeLeft)),
          providerOptions: {
            google: { thinkingConfig: { thinkingLevel: "low" } },
          },
        });

        const clean = text.trim();
        if (clean.length >= MIN_SUMMARY_CHARS) {
          return { text: clean, model: modelId };
        }
        throw new EmptySummaryError(finishReason);
      } catch (error) {
        lastError = error;
        console.error(
          `[summary] ${modelId} (attempt ${attempt}) failed - ${describeError(error)}`,
        );

        const action = classify(error);
        if (action === "quota") startCooldown(modelId, error);

        if (action === "retry" && attempt === 1) {
          await sleep(RETRY_PAUSE_MS);
          continue; 
        }
        break; 
      }
    }
  }

  throw lastError;
}