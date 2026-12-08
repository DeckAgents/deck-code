// @effect-diagnostics nodeBuiltinImport:off
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

export type FormatterToolKind =
  | "biome"
  | "prettier"
  | "eslint"
  | "ruff"
  | "black"
  | "gofmt"
  | "rustfmt";

export interface DetectedFormatter {
  readonly kind: FormatterToolKind;
  readonly command: string;
  readonly baseArgs: ReadonlyArray<string>;
  readonly extensions: ReadonlySet<string>;
  readonly isLinter: boolean;
}

export interface AutoFormatResult {
  readonly formattedCount: number;
  readonly remainingLintIssues: number;
  readonly summaryTitle: string;
  readonly commandLine: string;
  readonly output: string;
  readonly exitCode: number;
}

const JS_TS_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
  ".json",
  ".jsonc",
  ".css",
  ".scss",
  ".html",
  ".md",
]);

const ESLINT_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"]);
const PYTHON_EXTENSIONS = new Set([".py", ".pyi"]);
const GO_EXTENSIONS = new Set([".go"]);
const RUST_EXTENSIONS = new Set([".rs"]);

const PRETTIER_CONFIG_FILES = [
  ".prettierrc",
  ".prettierrc.json",
  ".prettierrc.yml",
  ".prettierrc.yaml",
  ".prettierrc.js",
  ".prettierrc.cjs",
  ".prettierrc.mjs",
  "prettier.config.js",
  "prettier.config.cjs",
  "prettier.config.mjs",
];

const ESLINT_CONFIG_FILES = [
  "eslint.config.js",
  "eslint.config.mjs",
  "eslint.config.cjs",
  "eslint.config.ts",
  ".eslintrc",
  ".eslintrc.json",
  ".eslintrc.js",
  ".eslintrc.cjs",
  ".eslintrc.yml",
  ".eslintrc.yaml",
];

function readPackageJson(cwd: string): {
  readonly dependencies?: Record<string, unknown>;
  readonly devDependencies?: Record<string, unknown>;
} | null {
  const pkgPath = NodePath.join(cwd, "package.json");
  if (!NodeFS.existsSync(pkgPath)) return null;
  try {
    return JSON.parse(NodeFS.readFileSync(pkgPath, "utf8")) as {
      dependencies?: Record<string, unknown>;
      devDependencies?: Record<string, unknown>;
    };
  } catch {
    return null;
  }
}

function hasNodeDep(pkg: ReturnType<typeof readPackageJson>, depName: string): boolean {
  if (!pkg) return false;
  return Boolean(pkg.devDependencies?.[depName] ?? pkg.dependencies?.[depName]);
}

function resolveNodeBin(cwd: string, binName: string): string {
  const ext = NodePath.sep === "\\" ? ".cmd" : "";
  const localBin = NodePath.join(cwd, "node_modules", ".bin", `${binName}${ext}`);
  if (NodeFS.existsSync(localBin)) return localBin;
  return binName;
}

export function detectProjectFormatters(cwd: string): ReadonlyArray<DetectedFormatter> {
  const resolved = NodePath.resolve(cwd);
  const pkg = readPackageJson(resolved);
  const tools: Array<DetectedFormatter> = [];

  if (
    NodeFS.existsSync(NodePath.join(resolved, "biome.json")) ||
    NodeFS.existsSync(NodePath.join(resolved, "biome.jsonc")) ||
    hasNodeDep(pkg, "@biomejs/biome")
  ) {
    tools.push({
      kind: "biome",
      command: resolveNodeBin(resolved, "biome"),
      baseArgs: ["check", "--write"],
      extensions: JS_TS_EXTENSIONS,
      isLinter: true,
    });
  } else {
    if (
      PRETTIER_CONFIG_FILES.some((file) => NodeFS.existsSync(NodePath.join(resolved, file))) ||
      hasNodeDep(pkg, "prettier")
    ) {
      tools.push({
        kind: "prettier",
        command: resolveNodeBin(resolved, "prettier"),
        baseArgs: ["--write"],
        extensions: JS_TS_EXTENSIONS,
        isLinter: false,
      });
    }
    if (
      ESLINT_CONFIG_FILES.some((file) => NodeFS.existsSync(NodePath.join(resolved, file))) ||
      hasNodeDep(pkg, "eslint")
    ) {
      tools.push({
        kind: "eslint",
        command: resolveNodeBin(resolved, "eslint"),
        baseArgs: ["--fix"],
        extensions: ESLINT_EXTENSIONS,
        isLinter: true,
      });
    }
  }

  const pyprojectPath = NodePath.join(resolved, "pyproject.toml");
  const pyprojectText = NodeFS.existsSync(pyprojectPath)
    ? NodeFS.readFileSync(pyprojectPath, "utf8")
    : "";
  if (
    NodeFS.existsSync(NodePath.join(resolved, "ruff.toml")) ||
    NodeFS.existsSync(NodePath.join(resolved, ".ruff.toml")) ||
    pyprojectText.includes("[tool.ruff]")
  ) {
    tools.push({
      kind: "ruff",
      command: "ruff",
      baseArgs: ["check", "--fix"],
      extensions: PYTHON_EXTENSIONS,
      isLinter: true,
    });
  } else if (pyprojectText.includes("[tool.black]")) {
    tools.push({
      kind: "black",
      command: "black",
      baseArgs: [],
      extensions: PYTHON_EXTENSIONS,
      isLinter: false,
    });
  }

  if (NodeFS.existsSync(NodePath.join(resolved, "go.mod"))) {
    tools.push({
      kind: "gofmt",
      command: "gofmt",
      baseArgs: ["-w"],
      extensions: GO_EXTENSIONS,
      isLinter: false,
    });
  }

  if (NodeFS.existsSync(NodePath.join(resolved, "Cargo.toml"))) {
    tools.push({
      kind: "rustfmt",
      command: "rustfmt",
      baseArgs: [],
      extensions: RUST_EXTENSIONS,
      isLinter: false,
    });
  }

  return tools;
}

export function parseRemainingLintIssues(output: string, exitCode: number): number {
  if (exitCode === 0) return 0;
  const eslintMatch = output.match(/(\d+)\s+problems?\b/i);
  if (eslintMatch?.[1]) return Number(eslintMatch[1]);
  const ruffMatch = output.match(/Found\s+(\d+)\s+errors?\b/i);
  if (ruffMatch?.[1]) return Number(ruffMatch[1]);
  const biomeMatch = output.match(/(\d+)\s+(?:errors?|diagnostics?)\b/i);
  if (biomeMatch?.[1]) return Number(biomeMatch[1]);
  return 1;
}

export function formatAutoFormatSummaryTitle(
  formattedCount: number,
  remainingLintIssues: number,
): string {
  const formattedPart =
    formattedCount > 0
      ? `Formatted ${formattedCount} ${formattedCount === 1 ? "file" : "files"}`
      : "";
  const lintPart =
    remainingLintIssues > 0
      ? `${remainingLintIssues} lint ${remainingLintIssues === 1 ? "issue" : "issues"} left`
      : "";
  if (formattedPart && lintPart) return `${formattedPart} · ${lintPart}`;
  return formattedPart || lintPart || "Formatted 0 files";
}

function runSingleTool(
  cwd: string,
  command: string,
  args: ReadonlyArray<string>,
): Promise<{ readonly exitCode: number; readonly output: string }> {
  return new Promise((resolve) => {
    let output = "";
    const cap = 32 * 1024;
    const child = NodeChildProcess.spawn(command, [...args], {
      cwd,
      shell: NodePath.sep === "\\",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const append = (chunk: Buffer | string) => {
      const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
      if (output.length < cap) {
        output += text.slice(0, cap - output.length);
      }
    };
    child.stdout?.on("data", append);
    child.stderr?.on("data", append);
    child.on("error", (err) => resolve({ exitCode: 1, output: `${output}\n${err.message}` }));
    child.on("close", (code) => resolve({ exitCode: code ?? 1, output }));
  });
}

export async function runAutoFormatOnChangedFiles(
  cwd: string,
  changedFiles: ReadonlyArray<string>,
): Promise<AutoFormatResult | null> {
  const resolvedCwd = NodePath.resolve(cwd);
  const tools = detectProjectFormatters(resolvedCwd);
  if (tools.length === 0 || changedFiles.length === 0) return null;

  const existingFiles = changedFiles
    .map((file) => (NodePath.isAbsolute(file) ? file : NodePath.resolve(resolvedCwd, file)))
    .filter((absPath) => NodeFS.existsSync(absPath) && NodeFS.statSync(absPath).isFile());
  if (existingFiles.length === 0) return null;

  const touchedSet = new Set<string>();
  const commandLines: Array<string> = [];
  const outputs: Array<string> = [];
  let remainingLintIssues = 0;
  let lastExitCode = 0;

  for (const tool of tools) {
    const matching = existingFiles.filter((file) =>
      tool.extensions.has(NodePath.extname(file).toLowerCase()),
    );
    if (matching.length === 0) continue;

    const relFiles = matching.map((file) => NodePath.relative(resolvedCwd, file) || file);
    const args = [...tool.baseArgs, ...relFiles];
    commandLines.push(`${tool.kind} ${args.join(" ")}`);
    const result = await runSingleTool(resolvedCwd, tool.command, args);
    if (result.output.trim()) {
      outputs.push(result.output.trim());
    }
    for (const file of relFiles) {
      touchedSet.add(file);
    }
    if (tool.isLinter && result.exitCode !== 0) {
      remainingLintIssues += parseRemainingLintIssues(result.output, result.exitCode);
      lastExitCode = result.exitCode;
    }
  }

  if (touchedSet.size === 0) return null;

  const formattedCount = touchedSet.size;
  return {
    formattedCount,
    remainingLintIssues,
    summaryTitle: formatAutoFormatSummaryTitle(formattedCount, remainingLintIssues),
    commandLine: commandLines.join(" && "),
    output: outputs.join("\n\n"),
    exitCode: lastExitCode,
  };
}
