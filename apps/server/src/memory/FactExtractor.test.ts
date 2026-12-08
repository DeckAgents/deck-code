import { describe, expect, it } from "vite-plus/test";

import {
  MAX_FACTS_PER_CONVERSATION,
  extractFactCandidates,
  normalizeFactText,
} from "./FactExtractor.ts";

describe("fact extraction", () => {
  it("classifies first-person preferences as personal", () => {
    const facts = extractFactCandidates("I prefer short answers. Can you also check the tests?");
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({
      text: "I prefer short answers.",
      scope: "personal",
      kind: "preference",
    });
  });

  it("classifies profile statements as personal", () => {
    const facts = extractFactCandidates("I live in London with my family.");
    expect(facts[0]).toMatchObject({ scope: "personal", kind: "profile" });
  });

  it("classifies team and project statements as work", () => {
    const facts = extractFactCandidates(
      "We use pnpm in this repo. Our client wants weekly reports.",
    );
    expect(facts.length).toBe(2);
    for (const fact of facts) {
      expect(fact.scope).toBe("work");
    }
  });

  it("never lets a 'we' statement become a personal fact", () => {
    // "I" and "we" in one sentence: the container owns it, because it would not hold elsewhere.
    const facts = extractFactCandidates("I think we prefer the old workflow here.");
    expect(facts.every((fact) => fact.scope === "work")).toBe(true);
  });

  it("skips questions, code and links", () => {
    expect(extractFactCandidates("Do you prefer short answers?")).toHaveLength(0);
    expect(extractFactCandidates("I prefer `const x = { a: 1 }` style.")).toHaveLength(0);
    expect(extractFactCandidates("Read the guide at https://example.com/docs")).toHaveLength(0);
  });

  it("caps extraction at 5 facts per settled conversation", () => {
    const text = [
      "I prefer detailed answers.",
      "I like dark mode.",
      "I always review before committing.",
      "I never merge on Fridays.",
      "I usually work from Berlin.",
      "I need silence while working.",
    ].join(" ");
    expect(extractFactCandidates(text)).toHaveLength(MAX_FACTS_PER_CONVERSATION);
  });

  it("normalizes text for dedup: case and punctuation collapse", () => {
    expect(normalizeFactText("I Prefer Short Answers.")).toBe(
      normalizeFactText("i prefer short answers"),
    );
  });
});
