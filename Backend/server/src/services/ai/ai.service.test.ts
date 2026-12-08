import { describe, expect, it, vi } from "vitest";

vi.mock("../../config/env.js", () => ({
    env: {
        GEMINI_API_KEYS: [],
        GEMINI_MODEL: "primary-model",
        GEMINI_MODEL_FALLBACKS: undefined,
        GEMINI_TIMEOUT_MS: 90_000,
        NVIDIA_API_KEY: undefined,
        NVIDIA_TIMEOUT_MS: 60_000,
        NVIDIA_MODEL: "nvidia-model",
        NVIDIA_MODEL_FALLBACKS: undefined,
    },
}));

import { buildGeminiModelChain } from "./ai.service.js";

describe("Gemini model chain", () => {
    it("tries the primary model before configured fallbacks", () => {
        expect(buildGeminiModelChain("primary", ["backup-a", "backup-b"], ["default"])).toEqual([
            "primary",
            "backup-a",
            "backup-b",
        ]);
    });

    it("uses defaults when no fallbacks are configured and removes duplicates", () => {
        expect(buildGeminiModelChain("primary", undefined, ["primary", "backup"])).toEqual([
            "primary",
            "backup",
        ]);
    });
});
