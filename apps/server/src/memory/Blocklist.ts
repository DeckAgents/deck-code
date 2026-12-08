/**
 * Hard gate for the chat-side memory engine: nothing that looks like a credential, key, token or
 * file dump is ever persisted. Every candidate fact passes `inspectFactText` before storage, and a
 * refusal is silent to the model — the fact is dropped, never echoed back and never stored.
 */

/** One sentence-scale atomic statement; anything longer cannot be a fact and blocks file dumps. */
export const MAX_MEMORY_FACT_CHARS = 280;

/** Longest run of base64/hex-looking characters treated as an encoded blob rather than prose. */
const MAX_ENCODED_RUN = 40;

interface BlocklistRule {
  readonly label: string;
  readonly pattern: RegExp;
}

// Matched against a lower-cased copy of the text. Deliberately broad: memory refuses rather than
// risks storing a secret, so a work convention mentioning "tokens" is also refused.
const BLOCKLIST_RULES: ReadonlyArray<BlocklistRule> = [
  { label: "api-key", pattern: /\bapi[-_ ]?key\b/ },
  { label: "api-key-prefix", pattern: /\bsk-[A-Za-z0-9_-]{8,}\b/ },
  { label: "password", pattern: /\bpass(?:word|wd|phrase)\b/ },
  { label: "token", pattern: /\btoken\b/ },
  { label: "secret", pattern: /\bsecret\b/ },
  { label: "credential", pattern: /\bcredential/ },
  { label: "auth-header", pattern: /\bauthorization\s*[:=]\s*bearer\b/ },
  { label: "private-key", pattern: /begin[a-z ]*private key/ },
  { label: "connection-string", pattern: /\b\w+(?:\+\+)?(?:plugin)?:\/\/\S*:[^@\s]*@/ },
  { label: "url-credentials", pattern: /:\/\/[^/\s]*:[^@\s]*@/ },
  { label: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/i },
  { label: "jwt", pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./ },
  {
    label: "credential-assignment",
    pattern: /\b(?:password|passwd|secret|token|api[-_ ]?key)\b\s*[:=]\s*\S+/,
  },
  { label: "encoded-blob", pattern: new RegExp(`[A-Za-z0-9+/=]{${MAX_ENCODED_RUN},}`) },
  { label: "hex-blob", pattern: new RegExp(`[A-Fa-f0-9]{${MAX_ENCODED_RUN},}`) },
];

export interface FactInspection {
  readonly allowed: boolean;
  /** Human-readable refusal reason; undefined when the fact is allowed. */
  readonly reason: string | undefined;
}

/**
 * Checks one candidate fact against the blocklist and the length cap. The blocklist runs on the
 * whole text first so a credential in an over-long paste is still reported as a credential.
 */
export const inspectFactText = (text: string): FactInspection => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { allowed: false, reason: "empty" };
  if (trimmed.length > MAX_MEMORY_FACT_CHARS) {
    return { allowed: false, reason: "too-long" };
  }
  const folded = trimmed.toLowerCase();
  for (const rule of BLOCKLIST_RULES) {
    if (rule.pattern.test(folded)) return { allowed: false, reason: rule.label };
  }
  return { allowed: true, reason: undefined };
};

/** Whether a candidate fact must never be stored. Convenience wrapper for extractor call sites. */
export const isBlockedFactText = (text: string): boolean => !inspectFactText(text).allowed;
