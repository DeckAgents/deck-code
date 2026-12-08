// @effect-diagnostics nodeBuiltinImport:off
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

export interface DetectedTestCommand {
  readonly command: string;
  readonly args: ReadonlyArray<string>;
  readonly displayCommand: string;
  readonly kind: "npm-script" | "pytest" | "cargo" | "go" | "make";
}

export interface TestRunResult {
  readonly exitCode: number;
  readonly cancelled: boolean;
  readonly output: string;
  readonly truncated: boolean;
  readonly passedCount: number | null;
  readonly failedCount: number | null;
  readonly summaryTitle: string;
}

const DEFAULT_OUTPUT_CAP_BYTES = 64 * 1024;
const DEFAULT_NPM_NO_TEST_SCRIPT = 'echo "Error: no test specified" && exit 1';

const detectionCache = new Map<string, DetectedTestCommand | null>();

export function clearTestCommandDetectionCache(cwd?: string): void {
  if (cwd === undefined) {
    detectionCache.clear();
  } else {
    detectionCache.delete(NodePath.resolve(cwd));
  }
}

const DOCS_ONLY_EXTENSIONS = new Set([".md", ".mdx", ".txt", ".rst", ".adoc"]);
const DOCS_ONLY_BASENAMES = new Set([
  "LICENSE",
  "LICENSE.md",
  "LICENSE.txt",
  "README",
  "CHANGELOG",
]);

export function isDocsOnlyChange(changedPaths: ReadonlyArray<string>): boolean {
  if (changedPaths.length === 0) return true;
  return changedPaths.every((rawPath) => {
    const normalized = rawPath.replace(/\\/g, "/").replace(/^\.\//, "");
    if (normalized.startsWith("docs/")) return true;
    const base = NodePath.posix.basename(normalized);
    if (DOCS_ONLY_BASENAMES.has(base)) return true;
    const ext = NodePath.posix.extname(base).toLowerCase();
    return DOCS_ONLY_EXTENSIONS.has(ext);
  });
}

function detectNodePackageManager(cwd: string): "pnpm" | "yarn" | "bun" | "npm" {
  if (NodeFS.existsSync(NodePath.join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (NodeFS.existsSync(NodePath.join(cwd, "yarn.lock"))) return "yarn";
  if (
    NodeFS.existsSync(NodePath.join(cwd, "bun.lockb")) ||
    NodeFS.existsSync(NodePath.join(cwd, "bun.lock"))
  ) {
    return "bun";
  }
  return "npm";
}

export function detectProjectTestCommand(cwd: string): DetectedTestCommand | null {
  const resolved = NodePath.resolve(cwd);
  if (detectionCache.has(resolved)) {
    return detectionCache.get(resolved) ?? null;
  }
  const detected = detectUncached(resolved);
  detectionCache.set(resolved, detected);
  return detected;
}

function detectUncached(cwd: string): DetectedTestCommand | null {
  const pkgPath = NodePath.join(cwd, "package.json");
  if (NodeFS.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(NodeFS.readFileSync(pkgPath, "utf8")) as {
        scripts?: Record<string, unknown>;
      };
      const testScript = typeof pkg.scripts?.test === "string" ? pkg.scripts.test.trim() : "";
      if (testScript !== "" && testScript !== DEFAULT_NPM_NO_TEST_SCRIPT) {
        const pm = detectNodePackageManager(cwd);
        return {
          command: pm,
          args: ["test"],
          displayCommand: `${pm} test`,
          kind: "npm-script",
        };
      }
    } catch {
      // Ignore malformed package.json
    }
  }

  const pyprojectPath = NodePath.join(cwd, "pyproject.toml");
  const pytestIniPath = NodePath.join(cwd, "pytest.ini");
  const setupCfgPath = NodePath.join(cwd, "setup.cfg");
  const hasPytestConfig =
    NodeFS.existsSync(pytestIniPath) ||
    (NodeFS.existsSync(pyprojectPath) &&
      NodeFS.readFileSync(pyprojectPath, "utf8").includes("pytest")) ||
    (NodeFS.existsSync(setupCfgPath) &&
      NodeFS.readFileSync(setupCfgPath, "utf8").includes("[tool:pytest]"));
  if (hasPytestConfig) {
    return {
      command: "pytest",
      args: [],
      displayCommand: "pytest",
      kind: "pytest",
    };
  }

  if (NodeFS.existsSync(NodePath.join(cwd, "Cargo.toml"))) {
    return {
      command: "cargo",
      args: ["test"],
      displayCommand: "cargo test",
      kind: "cargo",
    };
  }

  if (NodeFS.existsSync(NodePath.join(cwd, "go.mod"))) {
    return {
      command: "go",
      args: ["test", "./..."],
      displayCommand: "go test ./...",
      kind: "go",
    };
  }

  const makefilePath = NodePath.join(cwd, "Makefile");
  if (NodeFS.existsSync(makefilePath)) {
    try {
      const makefile = NodeFS.readFileSync(makefilePath, "utf8");
      if (/^test\s*:/m.test(makefile)) {
        return {
          command: "make",
          args: ["test"],
          displayCommand: "make test",
          kind: "make",
        };
      }
    } catch {
      // Ignore unreadable Makefile
    }
  }

  return null;
}

export function parseTestCounts(
  output: string,
  exitCode: number,
): { readonly passedCount: number | null; readonly failedCount: number | null } {
  const vitestPassed = output.match(/Tests\s+(?:[^\n]*?\b(\d+)\s+passed\b)/i);
  const vitestFailed = output.match(/Tests\s+(?:[^\n]*?\b(\d+)\s+failed\b)/i);
  if (vitestPassed || vitestFailed) {
    return {
      passedCount: vitestPassed?.[1] ? Number(vitestPassed[1]) : null,
      failedCount: vitestFailed?.[1] ? Number(vitestFailed[1]) : null,
    };
  }

  const cargoMatch = output.match(/test result: \w+\.\s+(\d+)\s+passed;\s+(\d+)\s+failed/i);
  if (cargoMatch) {
    return {
      passedCount: Number(cargoMatch[1]),
      failedCount: Number(cargoMatch[2]),
    };
  }

  const pytestFailed = output.match(/\b(\d+)\s+failed\b/i);
  const pytestPassed = output.match(/\b(\d+)\s+passed\b/i);
  if (pytestFailed || pytestPassed) {
    return {
      passedCount: pytestPassed?.[1] ? Number(pytestPassed[1]) : null,
      failedCount: pytestFailed?.[1] ? Number(pytestFailed[1]) : null,
    };
  }

  const goPass = output.match(/^--- PASS:/gm)?.length ?? 0;
  const goFail = output.match(/^--- FAIL:/gm)?.length ?? 0;
  if (goPass > 0 || goFail > 0) {
    return {
      passedCount: goPass,
      failedCount: goFail,
    };
  }

  return {
    passedCount: null,
    failedCount: exitCode === 0 ? 0 : null,
  };
}

export function formatTestSummaryTitle(input: {
  readonly exitCode: number;
  readonly cancelled: boolean;
  readonly passedCount: number | null;
  readonly failedCount: number | null;
}): string {
  if (input.cancelled) {
    return "Tests cancelled";
  }
  if (input.exitCode === 0) {
    return input.passedCount !== null && input.passedCount > 0
      ? `Tests passed · ${input.passedCount}`
      : "Tests passed";
  }
  return input.failedCount !== null && input.failedCount > 0
    ? `Tests failed · ${input.failedCount}`
    : "Tests failed";
}

export interface RunningTestProcess {
  readonly promise: Promise<TestRunResult>;
  readonly cancel: () => void;
}

export function spawnTestCommand(
  cwd: string,
  detected: DetectedTestCommand,
  options?: {
    readonly onOutputChunk?: (chunk: string) => void;
    readonly maxOutputBytes?: number;
  },
): RunningTestProcess {
  const maxBytes = options?.maxOutputBytes ?? DEFAULT_OUTPUT_CAP_BYTES;
  let cancelled = false;
  let output = "";
  let truncated = false;

  const child = NodeChildProcess.spawn(detected.command, [...detected.args], {
    cwd,
    shell: NodePath.sep === "\\",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: process.env.CI ?? "1" },
  });

  const appendChunk = (chunk: Buffer | string) => {
    const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
    options?.onOutputChunk?.(text);
    if (output.length < maxBytes) {
      const remaining = maxBytes - output.length;
      if (text.length <= remaining) {
        output += text;
      } else {
        output += text.slice(0, remaining);
        truncated = true;
      }
    } else {
      truncated = true;
    }
  };

  child.stdout?.on("data", appendChunk);
  child.stderr?.on("data", appendChunk);

  const promise = new Promise<TestRunResult>((resolve) => {
    child.on("error", (err) => {
      appendChunk(`\n${err.message}\n`);
      const counts = parseTestCounts(output, 1);
      resolve({
        exitCode: 1,
        cancelled,
        output,
        truncated,
        ...counts,
        summaryTitle: formatTestSummaryTitle({
          exitCode: 1,
          cancelled,
          ...counts,
        }),
      });
    });

    child.on("close", (code) => {
      const exitCode = code ?? (cancelled ? 130 : 1);
      const counts = parseTestCounts(output, exitCode);
      resolve({
        exitCode,
        cancelled,
        output,
        truncated,
        ...counts,
        summaryTitle: formatTestSummaryTitle({
          exitCode,
          cancelled,
          ...counts,
        }),
      });
    });
  });

  return {
    promise,
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      try {
        child.kill("SIGTERM");
      } catch {
        // Process may already have exited.
      }
    },
  };
}
