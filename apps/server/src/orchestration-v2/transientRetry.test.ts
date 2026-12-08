// @effect-diagnostics globalErrorInEffectFailure:off
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import {
  buildSafeResumeNote,
  isTransientProviderError,
  retryTransientEffect,
} from "./transientRetry.ts";

describe("transientRetry", () => {
  it("classifies transient transport/network errors and excludes auth/usage_limit", () => {
    expect(isTransientProviderError({ class: "transport_error", message: "dropped" })).toBe(true);
    expect(isTransientProviderError(new Error("read ECONNRESET"))).toBe(true);
    expect(isTransientProviderError(new Error("HTTP 503 Service Unavailable"))).toBe(true);

    expect(isTransientProviderError({ class: "usage_limit", message: "429 rate limit" })).toBe(
      false,
    );
    expect(isTransientProviderError(new Error("401 Unauthorized: invalid_api_key"))).toBe(false);
  });

  it.live("retries transient failures up to 3 times and succeeds on recovery", () =>
    Effect.gen(function* () {
      let attempts = 0;
      const result = yield* retryTransientEffect(
        Effect.suspend(() => {
          attempts += 1;
          if (attempts < 3) {
            return Effect.fail(new Error("ECONNRESET"));
          }
          return Effect.succeed("ok");
        }),
        { maxRetries: 3, baseDelayMs: 1 },
      );
      expect(result).toBe("ok");
      expect(attempts).toBe(3);
    }),
  );

  it.live("stops immediately on non-transient failures", () =>
    Effect.gen(function* () {
      let attempts = 0;
      const exit = yield* Effect.exit(
        retryTransientEffect(
          Effect.suspend(() => {
            attempts += 1;
            return Effect.fail(new Error("401 Unauthorized"));
          }),
          { maxRetries: 3, baseDelayMs: 1 },
        ),
      );
      expect(exit._tag).toBe("Failure");
      expect(attempts).toBe(1);
    }),
  );

  it("builds a safe resume note listing already-completed files and commands", () => {
    const note = buildSafeResumeNote({
      completedFiles: ["src/a.ts", "src/b.ts"],
      completedCommands: ["pnpm test"],
    });
    expect(note).toContain("Do not repeat file edits or commands that already succeeded");
    expect(note).toContain("src/a.ts, src/b.ts");
    expect(note).toContain("pnpm test");
    expect(buildSafeResumeNote({ completedFiles: [], completedCommands: [] })).toBe("");
  });
});
