import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyGeminiFailure, GeminiHttpError } from "./gemini.provider.js";

describe("Gemini quota cooldowns", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("uses the provider Retry-After value and marks quota state pool-wide", () => {
        const failure = classifyGeminiFailure(
            new GeminiHttpError(
                429,
                "Too Many Requests",
                { error: { status: "RESOURCE_EXHAUSTED" } },
                23_000,
            ),
        );

        expect(failure).toMatchObject({
            kind: "exhausted",
            scope: "pool",
            cooldownMs: 23_000,
        });
    });

    it("uses midnight Pacific for an identified daily request quota", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-08T20:00:00.000Z"));
        const failure = classifyGeminiFailure(
            new GeminiHttpError(
                429,
                "Too Many Requests",
                {
                    error: {
                        status: "RESOURCE_EXHAUSTED",
                        details: [{
                            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                            violations: [{
                                quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                            }],
                        }],
                    },
                },
                null,
            ),
        );

        expect(failure.kind).toBe("exhausted");
        expect(failure.cooldownMs).toBe(12 * 60 * 60 * 1000);
    });
});
