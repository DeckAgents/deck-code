import { describe, expect, it } from "vite-plus/test";

import { MAX_MEMORY_FACT_CHARS, isBlockedFactText, inspectFactText } from "./Blocklist.ts";

describe("memory blocklist", () => {
  it("refuses an OpenAI-style API key", () => {
    const inspection = inspectFactText("My API key is sk-test-1234567890abcdef");
    expect(inspection.allowed).toBe(false);
    expect(inspection.reason).toBe("api-key");
    expect(isBlockedFactText("sk-test-1234567890abcdef")).toBe(true);
  });

  it("refuses passwords, tokens, secrets and credentials", () => {
    for (const text of [
      "My password is hunter2",
      "Set the token to abc123",
      "The client secret is shhh",
      "Credentials are in the vault",
      "use bearer authorization: bearer xyz",
    ]) {
      expect(isBlockedFactText(text), text).toBe(true);
    }
  });

  it("refuses private key blocks and connection strings", () => {
    expect(isBlockedFactText("-----BEGIN RSA PRIVATE KEY-----")).toBe(true);
    expect(isBlockedFactText("connect with postgres://admin:hunter2@db.example.com/app")).toBe(
      true,
    );
  });

  it("refuses encoded blobs and credential assignments", () => {
    expect(isBlockedFactText("aGVsbG8gd29ybGQgdGhpcyBpcyBhIHZlcnkgbG9uZyBiYXNlNjQgc3RyaW5n")).toBe(
      true,
    );
    expect(isBlockedFactText("password: hunter2")).toBe(true);
    expect(isBlockedFactText("AKIAIOSFODNN7EXAMPLE is the access key")).toBe(true);
  });

  it("refuses file contents by length cap", () => {
    const fileDump = `${"const handler = () => { return 1; };\n".repeat(20)}`.trim();
    expect(fileDump.length).toBeGreaterThan(MAX_MEMORY_FACT_CHARS);
    expect(inspectFactText(fileDump).reason).toBe("too-long");
  });

  it("allows ordinary durable facts", () => {
    expect(inspectFactText("I prefer short answers")).toEqual({ allowed: true, reason: undefined });
    expect(inspectFactText("We use pnpm in this project")).toEqual({
      allowed: true,
      reason: undefined,
    });
  });
});
