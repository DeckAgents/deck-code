// @effect-diagnostics nodeBuiltinImport:off
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  clearTestCommandDetectionCache,
  detectProjectTestCommand,
  formatTestSummaryTitle,
  isDocsOnlyChange,
  parseTestCounts,
} from "./ProjectTestRunner.ts";

function makeTempDir(): string {
  return NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "deck-test-runner-"));
}

describe("ProjectTestRunner", () => {
  const tempDirs: Array<string> = [];

  afterEach(() => {
    clearTestCommandDetectionCache();
    for (const dir of tempDirs.splice(0)) {
      NodeFS.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("detects package.json test scripts and caches detection", () => {
    const dir = makeTempDir();
    tempDirs.push(dir);
    NodeFS.writeFileSync(
      NodePath.join(dir, "package.json"),
      JSON.stringify({ name: "app", scripts: { test: "vitest run" } }),
    );
    NodeFS.writeFileSync(NodePath.join(dir, "pnpm-lock.yaml"), "lockfileVersion: 9.0\n");

    const detected = detectProjectTestCommand(dir);
    expect(detected).toEqual({
      command: "pnpm",
      args: ["test"],
      displayCommand: "pnpm test",
      kind: "npm-script",
    });

    // Cached even if package.json is removed until cache is cleared.
    NodeFS.unlinkSync(NodePath.join(dir, "package.json"));
    expect(detectProjectTestCommand(dir)).toEqual(detected);
  });

  it("ignores default npm init placeholder test script and returns null when none exists", () => {
    const dir = makeTempDir();
    tempDirs.push(dir);
    NodeFS.writeFileSync(
      NodePath.join(dir, "package.json"),
      JSON.stringify({
        name: "empty",
        scripts: { test: 'echo "Error: no test specified" && exit 1' },
      }),
    );
    expect(detectProjectTestCommand(dir)).toBeNull();
  });

  it("detects Cargo, Go, pytest, and Makefile test commands", () => {
    const cargoDir = makeTempDir();
    const goDir = makeTempDir();
    const pyDir = makeTempDir();
    const makeDir = makeTempDir();
    tempDirs.push(cargoDir, goDir, pyDir, makeDir);

    NodeFS.writeFileSync(NodePath.join(cargoDir, "Cargo.toml"), '[package]\nname = "demo"\n');
    NodeFS.writeFileSync(NodePath.join(goDir, "go.mod"), "module example.com/demo\n");
    NodeFS.writeFileSync(NodePath.join(pyDir, "pyproject.toml"), "[tool.pytest.ini_options]\n");
    NodeFS.writeFileSync(NodePath.join(makeDir, "Makefile"), "test:\n\techo ok\n");

    expect(detectProjectTestCommand(cargoDir)?.displayCommand).toBe("cargo test");
    expect(detectProjectTestCommand(goDir)?.displayCommand).toBe("go test ./...");
    expect(detectProjectTestCommand(pyDir)?.displayCommand).toBe("pytest");
    expect(detectProjectTestCommand(makeDir)?.displayCommand).toBe("make test");
  });

  it("identifies docs-only changes", () => {
    expect(isDocsOnlyChange(["README.md", "docs/guide.mdx", "CHANGELOG.txt"])).toBe(true);
    expect(isDocsOnlyChange(["README.md", "src/index.ts"])).toBe(false);
    expect(isDocsOnlyChange([])).toBe(true);
  });

  it("parses test counts and formats summary titles", () => {
    const vitestPass = parseTestCounts(" Test Files  3 passed (3)\n      Tests  42 passed (42)", 0);
    expect(vitestPass.passedCount).toBe(42);
    expect(formatTestSummaryTitle({ exitCode: 0, cancelled: false, ...vitestPass })).toBe(
      "Tests passed · 42",
    );

    const vitestFail = parseTestCounts("      Tests  3 failed | 39 passed (42)", 1);
    expect(vitestFail.failedCount).toBe(3);
    expect(formatTestSummaryTitle({ exitCode: 1, cancelled: false, ...vitestFail })).toBe(
      "Tests failed · 3",
    );
  });
});
