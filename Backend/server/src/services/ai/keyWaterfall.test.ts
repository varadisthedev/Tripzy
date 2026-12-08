import { describe, expect, it, vi } from "vitest";
import {
    AllKeysCoolingDownError,
    AllKeysExhaustedError,
    KeyWaterfall,
} from "./keyWaterfall.js";

describe("KeyWaterfall cooldowns", () => {
    it("cools the whole pool and makes no last-resort requests before expiry", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-08T12:00:00.000Z"));

        try {
            const waterfall = new KeyWaterfall({
                label: "gemini",
                keys: ["first", "second"],
                retryCoolingKeys: false,
                classify: () => ({
                    kind: "exhausted",
                    scope: "pool",
                    reason: "project quota reached",
                    cooldownMs: 60_000,
                }),
                onAttempt: () => {},
            });
            const operation = vi.fn(async () => {
                throw new Error("quota");
            });

            await expect(waterfall.run(operation)).rejects.toBeInstanceOf(AllKeysExhaustedError);
            expect(operation).toHaveBeenCalledTimes(1);
            expect(waterfall.status().ready).toBe(0);

            await expect(waterfall.run(operation)).rejects.toMatchObject({
                name: "AllKeysCoolingDownError",
                retryAfterMs: 60_000,
            });
            expect(operation).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });

    it("continues to the next key for a key-specific failure", async () => {
        const waterfall = new KeyWaterfall({
            label: "gemini",
            keys: ["first", "second"],
            classify: () => ({ kind: "invalid", reason: "key rejected" }),
            onAttempt: () => {},
        });
        const attempted: string[] = [];

        const result = await waterfall.run(async (key) => {
            attempted.push(key);
            if (key === "first") throw new Error("invalid key");
            return "success";
        });

        expect(result).toBe("success");
        expect(attempted).toEqual(["first", "second"]);
    });
});
