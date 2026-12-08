// @effect-diagnostics nodeBuiltinImport:off
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  detectProjectFormatters,
  formatAutoFormatSummaryTitle,
  parseRemainingLintIssues,
} from "./AutoFormatService.ts";

function makeTempDir(): string {
  return NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "deck-autoformat-"));
}

describe("AutoFormatService", () => {
  const tempDirs: Array<string> = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      NodeFS.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("detects Biome, Prettier/ESLint, Ruff, gofmt, and rustfmt", () => {
    const biomeDir = makeTempDir();
    const jsDir = makeTempDir();
    const pyDir = makeTempDir();
    const goDir = makeTempDir();
    const rustDir = makeTempDir();
    tempDirs.push(biomeDir, jsDir, pyDir, goDir, rustDir);

    NodeFS.writeFileSync(NodePath.join(biomeDir, "biome.json"), "{}");
    expect(detectProjectFormatters(biomeDir).map((t) => t.kind)).toEqual(["biome"]);

    NodeFS.writeFileSync(NodePath.join(jsDir, ".prettierrc"), "{}");
    NodeFS.writeFileSync(NodePath.join(jsDir, "eslint.config.js"), "export default [];");
    expect(detectProjectFormatters(jsDir).map((t) => t.kind)).toEqual(["prettier", "eslint"]);

    NodeFS.writeFileSync(NodePath.join(pyDir, "ruff.toml"), "");
    expect(detectProjectFormatters(pyDir).map((t) => t.kind)).toEqual(["ruff"]);

    NodeFS.writeFileSync(NodePath.join(goDir, "go.mod"), "module demo\n");
    expect(detectProjectFormatters(goDir).map((t) => t.kind)).toEqual(["gofmt"]);

    NodeFS.writeFileSync(NodePath.join(rustDir, "Cargo.toml"), '[package]\nname="demo"\n');
    expect(detectProjectFormatters(rustDir).map((t) => t.kind)).toEqual(["rustfmt"]);
  });

  it("parses remaining lint issues and formats activity summary lines", () => {
    expect(parseRemainingLintIssues("✖ 2 problems (2 errors, 0 warnings)", 1)).toBe(2);
    expect(parseRemainingLintIssues("Found 3 errors.", 1)).toBe(3);
    expect(parseRemainingLintIssues("All good", 0)).toBe(0);

    expect(formatAutoFormatSummaryTitle(3, 0)).toBe("Formatted 3 files");
    expect(formatAutoFormatSummaryTitle(3, 2)).toBe("Formatted 3 files · 2 lint issues left");
    expect(formatAutoFormatSummaryTitle(0, 2)).toBe("2 lint issues left");
  });
});
