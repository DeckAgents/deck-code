import { describe, expect, it } from "vite-plus/test";
import {
  classifyCategory,
  extractConflictTopicKey,
  isTransientTaskRequest,
  scoreFactForQuery,
} from "./MemoryPrecision.ts";

describe("MemoryPrecision", () => {
  it("rejects one-off task requests so they never become rules", () => {
    expect(isTransientTaskRequest("Fix this TypeScript error in ChatView.tsx")).toBe(true);
    expect(isTransientTaskRequest("Can you please check why the build failed?")).toBe(true);
    expect(isTransientTaskRequest("I need you to refactor this function right now.")).toBe(true);
    expect(isTransientTaskRequest("I never use semi-colons in TypeScript.")).toBe(false);
    expect(isTransientTaskRequest("My name is Ayaan.")).toBe(false);
  });

  it("distinguishes 'never'/'always' rules from 'prefer' taste", () => {
    expect(classifyCategory("Never use drop shadows on cards.", "personal", "preference")).toBe(
      "rule",
    );
    expect(classifyCategory("Always use pnpm instead of npm.", "work", "convention")).toBe("rule");
    expect(
      classifyCategory("I prefer crisp sans-serif typography.", "personal", "preference"),
    ).toBe("taste");
  });

  it("detects conflict topic keys for supersession", () => {
    expect(extractConflictTopicKey("My name is Alex.")).toBe("identity:name");
    expect(extractConflictTopicKey("Call me Sam.")).toBe("identity:name");
    expect(extractConflictTopicKey("I prefer dark mode.")).toBe("taste:theme");
    expect(extractConflictTopicKey("We use light mode.")).toBe("taste:theme");
  });

  it("ranks explicit stated facts above learned facts and boosts query matches", () => {
    const stated = scoreFactForQuery(
      {
        text: "I prefer Tailwind CSS for styling.",
        pinned: false,
        source: "stated",
        importance: 2,
        learnedAt: "2026-12-01T00:00:00Z",
        lastUsedAt: null,
      },
      "Update the Tailwind styling",
    );
    const learned = scoreFactForQuery(
      {
        text: "User likes concise replies.",
        pinned: false,
        source: "learned",
        importance: 2,
        learnedAt: "2026-12-01T00:00:00Z",
        lastUsedAt: null,
      },
      "Update the Tailwind styling",
    );
    expect(stated).toBeGreaterThan(learned);
  });
});
