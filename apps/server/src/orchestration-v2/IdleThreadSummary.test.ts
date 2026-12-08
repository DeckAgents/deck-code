import { describe, expect, it } from "vite-plus/test";
import {
  buildDeterministicThreadSummary,
  shouldSummarizeIdleThread,
  splitMessagesForIdleSummary,
} from "./IdleThreadSummary.ts";

describe("IdleThreadSummary", () => {
  it("triggers only when idle and long by turns or tokens", () => {
    expect(
      shouldSummarizeIdleThread({
        completedRunsSinceSummary: 15,
        latestContextTokens: 10_000,
        isRunning: true,
      }),
    ).toBe(false);

    expect(
      shouldSummarizeIdleThread({
        completedRunsSinceSummary: 5,
        latestContextTokens: 5_000,
        isRunning: false,
      }),
    ).toBe(false);

    expect(
      shouldSummarizeIdleThread({
        completedRunsSinceSummary: 12,
        latestContextTokens: 5_000,
        isRunning: false,
      }),
    ).toBe(true);

    expect(
      shouldSummarizeIdleThread({
        completedRunsSinceSummary: 3,
        latestContextTokens: 45_000,
        isRunning: false,
      }),
    ).toBe(true);
  });

  it("keeps recent messages intact and summarizes older turns without mutating originals", () => {
    const messages = Array.from({ length: 12 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      text: `Turn message ${i + 1}`,
    }));
    const { older, recent } = splitMessagesForIdleSummary(messages, 4);
    expect(older).toHaveLength(8);
    expect(recent).toHaveLength(4);
    expect(recent[0]?.text).toBe("Turn message 9");

    const summary = buildDeterministicThreadSummary(older);
    expect(summary).toContain("Earlier conversation summary:");
    expect(summary).toContain("Turn message 1");
    expect(summary).not.toContain("Turn message 9");
  });
});
