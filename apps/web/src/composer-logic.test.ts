import { describe, expect, it } from "vite-plus/test";

import { detectComposerTrigger } from "./composer-logic";

describe("detectComposerTrigger", () => {
  it("detects slash-command triggers for / and /skill queries", () => {
    expect(detectComposerTrigger("/", 1)).toEqual({
      kind: "slash-command",
      query: "",
      rangeStart: 0,
      rangeEnd: 1,
    });
    expect(detectComposerTrigger("hello /Browser", 14)).toEqual({
      kind: "slash-command",
      query: "Browser",
      rangeStart: 6,
      rangeEnd: 14,
    });
  });

  it("does not trigger a skill menu on $", () => {
    expect(detectComposerTrigger("$", 1)).toBeNull();
    expect(detectComposerTrigger("$Browser", 8)).toBeNull();
    expect(detectComposerTrigger("use $skill", 10)).toBeNull();
  });

  it("still detects @ path and # pull-request triggers", () => {
    expect(detectComposerTrigger("@src/app", 8)).toEqual({
      kind: "path",
      query: "src/app",
      rangeStart: 0,
      rangeEnd: 8,
    });
    expect(detectComposerTrigger("#123", 4)).toEqual({
      kind: "pull-request",
      query: "123",
      rangeStart: 0,
      rangeEnd: 4,
    });
  });
});
