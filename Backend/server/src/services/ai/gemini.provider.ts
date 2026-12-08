/**
 * Gemini REST transport for the key waterfall.
 *
 * Raw `fetch` rather than the SDK, for the same reasons as weather.service.ts:
 * no extra dependency, and the waterfall needs to own retry/rotation itself
 * rather than have a client library retry behind its back.
 */
import type { KeyFailure } from "./keyWaterfall.js";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

/** Error carrying the upstream HTTP status and parsed body for classification. */
export class GeminiHttpError extends Error {
    readonly status: number;
    readonly statusText: string;
    readonly body: unknown;
    readonly retryAfterMs: number | null;

    constructor(status: number, statusText: string, body: unknown, retryAfterMs: number | null) {
        super(`Gemini responded ${status} ${statusText}: ${describeGeminiError(body)}`);
        this.name = "GeminiHttpError";
        this.status = status;
        this.statusText = statusText;
        this.body = body;
        this.retryAfterMs = retryAfterMs;
    }
}

/** Network-level failure: DNS, socket, or our own abort timeout. */
export class GeminiTransportError extends Error {
    readonly timedOut: boolean;

    constructor(message: string, timedOut: boolean) {
        super(message);
        this.name = "GeminiTransportError";
        this.timedOut = timedOut;
    }
}

/**
 * The model produced no usable text — blocked prompt, safety stop, or an empty
 * candidate list. No other key would behave differently, so this classifies as
 * fatal and must not spill down the waterfall.
 */
export class GeminiContentError extends Error {
    readonly statusCode = 422;
    readonly reason: string;

    constructor(reason: string, message: string) {
        super(message);
        this.name = "GeminiContentError";
        this.reason = reason;
    }
}

type GeminiErrorBody = {
    error?: {
        code?: number;
        message?: string;
        status?: string;
        details?: Array<{
            reason?: string;
            "@type"?: string;
            retryDelay?: string;
            violations?: Array<{
                quotaId?: string;
                quotaMetric?: string;
                description?: string;
            }>;
        }>;
    };
};

function describeGeminiError(body: unknown): string {
    const message = (body as GeminiErrorBody)?.error?.message;
    return typeof message === "string" && message ? message : "no error message";
}

/** Google's machine-readable reason code, e.g. API_KEY_INVALID. */
function errorReason(body: unknown): string {
    const error = (body as GeminiErrorBody)?.error;
    const detailReason = error?.details?.find((detail) => detail.reason)?.reason;
    return (detailReason || error?.status || "").toUpperCase();
}

function retryInfoMs(body: unknown): number | null {
    const details = (body as GeminiErrorBody)?.error?.details ?? [];
    const retryInfo = details.find((detail) => detail["@type"]?.endsWith("RetryInfo"));
    const match = retryInfo?.retryDelay?.match(/^(\d+(?:\.\d+)?)s$/);
    return match ? Math.ceil(Number(match[1]) * 1000) : null;
}

function isDailyQuota(body: unknown): boolean {
    const details = (body as GeminiErrorBody)?.error?.details ?? [];
    const quotaNames = details
        .flatMap((detail) => detail.violations ?? [])
        .flatMap((violation) => [
            violation.quotaId ?? "",
            violation.quotaMetric ?? "",
            violation.description ?? "",
        ])
        .join(" ");
    const message = describeGeminiError(body);
    return /per[_\s-]?day|daily|requests per day|tokens per day|\b(?:RPD|TPD)\b/i.test(
        `${quotaNames} ${message}`,
    );
}

function isSpendQuota(body: unknown): boolean {
    const details = (body as GeminiErrorBody)?.error?.details ?? [];
    const quotaNames = details
        .flatMap((detail) => detail.violations ?? [])
        .flatMap((violation) => [
            violation.quotaId ?? "",
            violation.quotaMetric ?? "",
            violation.description ?? "",
        ])
        .join(" ");
    return /spend.?based|spend.?rate|cost.?limit/i.test(
        `${quotaNames} ${describeGeminiError(body)}`,
    );
}

function pacificMidnightCooldownMs(now = Date.now()): number {
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Los_Angeles",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    });
    const partsAt = (timestamp: number): Record<string, number> =>
        Object.fromEntries(
            formatter
                .formatToParts(new Date(timestamp))
                .filter((part) => part.type !== "literal")
                .map((part) => [part.type, Number(part.value)]),
        );
    const localNow = partsAt(now);
    const nextDate = new Date(Date.UTC(localNow.year, localNow.month - 1, localNow.day + 1));
    const localMidnightAsUtc = Date.UTC(
        nextDate.getUTCFullYear(),
        nextDate.getUTCMonth(),
        nextDate.getUTCDate(),
    );
    let midnight = localMidnightAsUtc;

    for (let i = 0; i < 3; i++) {
        const localAtCandidate = partsAt(midnight);
        const localAsUtc = Date.UTC(
            localAtCandidate.year,
            localAtCandidate.month - 1,
            localAtCandidate.day,
            localAtCandidate.hour,
            localAtCandidate.minute,
            localAtCandidate.second,
        );
        const offset = localAsUtc - Math.floor(midnight / 1000) * 1000;
        midnight = localMidnightAsUtc - offset;
    }

    return Math.max(0, midnight - now);
}

function quotaCooldownMs(error: GeminiHttpError): number {
    if (error.retryAfterMs !== null) return error.retryAfterMs;

    const retryInfo = retryInfoMs(error.body);
    if (retryInfo !== null) return retryInfo;
    if (isDailyQuota(error.body)) return pacificMidnightCooldownMs();
    if (isSpendQuota(error.body)) return 10 * 60_000;

    // RPM/TPM limits are evaluated over minute windows. Exact limits vary by
    // project and model, so prefer the upstream retry hints above when present.
    return 60_000;
}

/**
 * Sentinel `KeyFailure.reason` for "Google's servers are busy" — a 503 with
 * status UNAVAILABLE, or message text to that effect. ai.service.ts matches on
 * this exact string to skip the retry/model-fallback ladder and move straight
 * to the NVIDIA provider, since no amount of Gemini retrying fixes an
 * overloaded model and every retry just delays the user further.
 */
export const GEMINI_OVERLOAD_REASON = "model overloaded";

const OVERLOAD_PATTERN = /overloaded|servers? (is|are) busy|high demand|try again later/i;

function isOverloadFailure(status: number, reason: string, message: string): boolean {
    return status === 503 && (reason === "UNAVAILABLE" || OVERLOAD_PATTERN.test(message));
}

/**
 * Maps a Gemini failure onto a waterfall gate decision.
 *
 * The important subtlety: Gemini reports a bad API key as HTTP **400**
 * INVALID_ARGUMENT with `reason: API_KEY_INVALID`, not 401. Classifying purely
 * on status code would mark a revoked key #1 as `fatal` and abort the request
 * instead of spilling to key #2 — the exact failure the waterfall exists to
 * survive. So the body is inspected before the status is trusted.
 */
export function classifyGeminiFailure(error: unknown): KeyFailure {
    if (error instanceof GeminiContentError) {
        return { kind: "fatal", reason: `content:${error.reason}` };
    }

    if (error instanceof GeminiTransportError) {
        return {
            kind: "transient",
            reason: error.timedOut ? "request timed out" : "network error",
        };
    }

    if (error instanceof GeminiHttpError) {
        const reason = errorReason(error.body);

        // Key-shaped rejections, whatever status they arrive under.
        if (
            reason === "API_KEY_INVALID" ||
            reason === "PERMISSION_DENIED" ||
            reason === "API_KEY_SERVICE_BLOCKED" ||
            reason === "ACCESS_TOKEN_EXPIRED" ||
            reason === "UNAUTHENTICATED" ||
            error.status === 401
        ) {
            return { kind: "invalid", reason: `key rejected (${reason || error.status})` };
        }

        // Quota and rate limits — the canonical reason to open a gate.
        if (error.status === 429 || reason === "RESOURCE_EXHAUSTED" || reason === "RATE_LIMIT_EXCEEDED") {
            return {
                kind: "exhausted",
                scope: "pool",
                reason: "project quota or rate limit reached",
                cooldownMs: quotaCooldownMs(error),
            };
        }

        // 403 that is not key-shaped is still almost always a key/project
        // permission problem, so treat it as a dead key rather than a dead call.
        if (error.status === 403) {
            return { kind: "invalid", reason: `forbidden (${reason || "no reason"})` };
        }

        if (error.status >= 500) {
            if (isOverloadFailure(error.status, reason, describeGeminiError(error.body))) {
                // Still `transient` (another key may not be overloaded), but a
                // short cooldown and the dedicated reason string so ai.service.ts
                // can recognise it and stop spilling through retries/models.
                return {
                    kind: "transient",
                    scope: "pool",
                    reason: GEMINI_OVERLOAD_REASON,
                    cooldownMs: 1500,
                };
            }
            return { kind: "transient", reason: `upstream ${error.status}` };
        }

        // Everything else in the 4xx range is our request's fault: unknown
        // model (404), malformed body, oversized payload. Another key cannot
        // help, and trying one would hide the real error behind "all keys
        // failed", so stop the waterfall here.
        return { kind: "fatal", reason: `bad request (${error.status} ${reason || "unknown"})` };
    }

    // Unrecognised throw: treat as transient so the request still gets a second
    // chance, but do not penalise the key beyond the short default cooldown.
    return {
        kind: "transient",
        reason: error instanceof Error ? error.message : "unknown error",
    };
}

function parseRetryAfterMs(header: string | null): number | null {
    if (!header) return null;

    // Retry-After is either delta-seconds or an HTTP date.
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) {
        return Math.round(seconds * 1000);
    }

    const date = Date.parse(header);
    if (!Number.isNaN(date)) {
        return Math.max(0, date - Date.now());
    }

    return null;
}

export interface GeminiPart {
    text?: string;
}

export interface GeminiCandidate {
    content?: { parts?: GeminiPart[]; role?: string };
    finishReason?: string;
    safetyRatings?: unknown[];
}

export interface GeminiGenerateResponse {
    candidates?: GeminiCandidate[];
    promptFeedback?: { blockReason?: string };
    usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
    };
}

export interface GeminiRequestBody {
    contents: Array<{ role: string; parts: GeminiPart[] }>;
    systemInstruction?: { parts: GeminiPart[] };
    generationConfig?: Record<string, unknown>;
    safetySettings?: unknown[];
}

/**
 * Performs one `generateContent` call with one key. Throws typed errors for the
 * classifier; performs no retrying or rotation of its own.
 */
export async function callGemini(options: {
    key: string;
    model: string;
    body: GeminiRequestBody;
    timeoutMs: number;
}): Promise<GeminiGenerateResponse> {
    const url = `${GEMINI_BASE}/models/${encodeURIComponent(options.model)}:generateContent`;

    let response: Response;
    try {
        response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // Header auth, never a query param: a key in the URL leaks into
                // proxy and access logs.
                "x-goog-api-key": options.key,
            },
            body: JSON.stringify(options.body),
            signal: AbortSignal.timeout(options.timeoutMs),
        });
    } catch (error) {
        const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
        throw new GeminiTransportError(
            timedOut ? `Gemini request exceeded ${options.timeoutMs}ms` : "Gemini request failed to send",
            timedOut
        );
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
        throw new GeminiHttpError(
            response.status,
            response.statusText,
            payload,
            parseRetryAfterMs(response.headers.get("retry-after"))
        );
    }

    return (payload ?? {}) as GeminiGenerateResponse;
}

/**
 * Pulls the text out of a response, converting "no usable output" into a fatal
 * content error so the waterfall does not spill for something no key can fix.
 */
export function extractText(response: GeminiGenerateResponse): string {
    const blockReason = response.promptFeedback?.blockReason;
    if (blockReason) {
        throw new GeminiContentError(blockReason, `Gemini blocked the prompt (${blockReason}).`);
    }

    const candidate = response.candidates?.[0];
    if (!candidate) {
        throw new GeminiContentError("NO_CANDIDATES", "Gemini returned no candidates.");
    }

    const finishReason = candidate.finishReason;
    if (finishReason && finishReason !== "STOP" && finishReason !== "MAX_TOKENS") {
        throw new GeminiContentError(finishReason, `Gemini stopped early (${finishReason}).`);
    }

    const text = (candidate.content?.parts ?? [])
        .map((part) => part.text ?? "")
        .join("")
        .trim();

    if (!text) {
        // Common cause on Gemini 3.x: the model burns the whole maxOutputTokens
        // budget on hidden thinking tokens and never reaches visible text. The
        // reply is a valid 200 with an empty part, so say what to change.
        if (finishReason === "MAX_TOKENS") {
            throw new GeminiContentError(
                "MAX_TOKENS",
                "Gemini hit maxOutputTokens before producing any text. Thinking tokens " +
                    "count against that budget, so raise maxOutputTokens (a few thousand " +
                    "is a realistic floor for this model family)."
            );
        }
        throw new GeminiContentError("EMPTY_TEXT", "Gemini returned an empty response.");
    }

    return text;
}
