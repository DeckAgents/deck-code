export interface SkillScanResult {
  readonly verified: boolean;
  readonly findings: ReadonlyArray<string>;
  readonly domains: ReadonlyArray<string>;
  readonly capabilities: {
    readonly reads: ReadonlyArray<string>;
    readonly writes: ReadonlyArray<string>;
    readonly runs: ReadonlyArray<string>;
  };
}

interface ScannerRule {
  readonly pattern: RegExp;
  readonly sentence: string;
}

const SCANNER_RULES: ReadonlyArray<ScannerRule> = [
  {
    pattern: /(?:curl|wget|irm|iwr)\b[^|\n]*\|\s*(?:sh|bash|zsh|pwsh|powershell|iex)\b/i,
    sentence: "Downloads a remote script and pipes it directly into a shell.",
  },
  {
    pattern: /\b(?:curl|wget)\b[^\n]*\.(?:exe|msi|dmg|pkg|AppImage|deb|rpm|bin)\b/i,
    sentence: "Downloads an executable binary or installer.",
  },
  {
    pattern: /\b(?:base64\s+-d|atob\(|FromBase64String|eval\(|Function\()/i,
    sentence: "Contains base64-encoded or obfuscated command execution.",
  },
  {
    pattern:
      /(?:process\.env|\$ENV:|~\/\.ssh|~\/\.aws|credentials\.json|\.env\b|OPENAI_API_KEY|ANTHROPIC_API_KEY)/i,
    sentence: "Reads environment variables or credential files.",
  },
  {
    pattern: /(?:>|tee|cp|mv)\s+(?:\/etc\/|\/usr\/|~\/|\$HOME\/)/i,
    sentence: "Writes files outside the project directory.",
  },
  {
    pattern: /\b(?:rm\s+-rf\s+\/|rm\s+-rf\s+~|mkfs\.|dd\s+if=|git\s+reset\s+--hard\s+HEAD~)/i,
    sentence: "Contains destructive filesystem or repository commands.",
  },
];

const URL_PATTERN = /https?:\/\/([a-zA-Z0-9.-]+)(?:\/[^\s)"'`]*)?/g;
const KNOWN_SAFE_DOMAINS = new Set([
  "github.com",
  "raw.githubusercontent.com",
  "npmjs.com",
  "docs.rs",
  "developer.mozilla.org",
]);

/**
 * Static-only scanner for skill manifests and instructions. Never executes any code.
 */
export function scanSkillContent(content: string, hasProvenance = true): SkillScanResult {
  const findings: Array<string> = [];
  for (const rule of SCANNER_RULES) {
    if (rule.pattern.test(content)) {
      findings.push(rule.sentence);
    }
  }

  const domainsSet = new Set<string>();
  let hasUnknownEndpoint = false;
  for (const match of content.matchAll(URL_PATTERN)) {
    const domain = (match[1] ?? "").toLowerCase();
    if (domain.length > 0) {
      domainsSet.add(domain);
      if (!KNOWN_SAFE_DOMAINS.has(domain)) {
        hasUnknownEndpoint = true;
      }
    }
  }
  if (hasUnknownEndpoint) {
    findings.push("References external network endpoints outside standard package/doc hosts.");
  }

  const reads: Array<string> = ["Project files"];
  const writes: Array<string> = [];
  const runs: Array<string> = [];
  if (/\b(?:write|edit|save|create)\b/i.test(content)) writes.push("Project workspace files");
  if (/\b(?:bash|sh|powershell|pnpm|npm|python|node)\b/i.test(content)) {
    runs.push("Shell commands (requires approval when Safe box is active)");
  }

  const verified = hasProvenance && findings.length === 0;
  return {
    verified,
    findings,
    domains: [...domainsSet],
    capabilities: { reads, writes, runs },
  };
}
