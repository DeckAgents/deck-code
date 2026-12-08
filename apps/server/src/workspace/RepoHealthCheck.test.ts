// @effect-diagnostics nodeBuiltinImport:off
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { clearTestCommandDetectionCache } from "./ProjectTestRunner.ts";
import { checkRepoHealth } from "./RepoHealthCheck.ts";

describe("RepoHealthCheck", () => {
  const tempDirs: Array<string> = [];

  afterEach(() => {
    clearTestCommandDetectionCache();
    for (const dir of tempDirs.splice(0)) {
      NodeFS.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reports healthy repo accurately without network calls", () => {
    const dir = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "deck-health-ok-"));
    tempDirs.push(dir);
    NodeFS.writeFileSync(
      NodePath.join(dir, "package.json"),
      JSON.stringify({
        name: "demo",
        scripts: { test: "vitest run" },
        dependencies: { a: "1.0.0" },
      }),
    );
    NodeFS.writeFileSync(NodePath.join(dir, "pnpm-lock.yaml"), "lockfileVersion: 9.0\n");
    NodeFS.writeFileSync(NodePath.join(dir, "README.md"), "# Demo\n");
    NodeFS.writeFileSync(NodePath.join(dir, "LICENSE"), "MIT\n");
    NodeFS.mkdirSync(NodePath.join(dir, ".github", "workflows"), { recursive: true });
    NodeFS.writeFileSync(NodePath.join(dir, ".github", "workflows", "ci.yml"), "name: CI\n");

    const report = checkRepoHealth(dir);
    expect(report.items.every((item) => item.ok)).toBe(true);
  });

  it("flags missing README, license, CI, lockfile, and test command", () => {
    const dir = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "deck-health-bad-"));
    tempDirs.push(dir);
    NodeFS.writeFileSync(
      NodePath.join(dir, "package.json"),
      JSON.stringify({ name: "bare", dependencies: { a: "1.0.0" } }),
    );

    const report = checkRepoHealth(dir);
    const byId = new Map(report.items.map((item) => [item.id, item]));
    expect(byId.get("test_command")?.ok).toBe(false);
    expect(byId.get("ci_configured")?.ok).toBe(false);
    expect(byId.get("readme_present")?.ok).toBe(false);
    expect(byId.get("license_present")?.ok).toBe(false);
    expect(byId.get("lockfile_present")?.ok).toBe(false);
    expect(byId.get("dependencies_outdated")?.ok).toBe(false);
  });
});
