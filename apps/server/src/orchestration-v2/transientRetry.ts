import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schedule from "effect/Schedule";

const TRANSIENT_ERROR_PATTERNS = [
  /\bECONNRESET\b/i,
  /\bETIMEDOUT\b/i,
  /\bECONNREFUSED\b/i,
  /\bEAI_AGAIN\b/i,
  /\bEPIPE\b/i,
  /\bUND_ERR_SOCKET\b/i,
  /socket hang up/i,
  /connection reset/i,
  /connection closed/i,
  /network error/i,
  /fetch failed/i,
  /timed?\s*out/i,
  /temporarily unavailable/i,
  /\b50[234]\b/,
  /\b529\b/,
];

const NON_TRANSIENT_PATTERNS = [
  /usage[_ ]limit/i,
  /rate[_ ]limit/i,
  /quota/i,
  /\b401\b/,
  /\b403\b/,
  /\b400\b/,
  /unauthorized/i,
  /invalid[_ ]api[_ ]key/i,
  /authentication/i,
  /sign[- ]in required/i,
];

function extractErrorDetails(error: unknown): {
  readonly failureClass?: string;
  readonly retryable?: boolean | null;
  readonly message: string;
} {
  if (typeof error === "string") {
    return { message: error };
  }
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    const failure =
      typeof record.failure === "object" && record.failure !== null
        ? (record.failure as Record<string, unknown>)
        : record;
    const failureClass = typeof failure.class === "string" ? failure.class : undefined;
    const retryable = typeof failure.retryable === "boolean" ? failure.retryable : null;
    const messageParts: Array<string> = [];
    if (typeof record.message === "string") messageParts.push(record.message);
    if (typeof failure.message === "string") messageParts.push(failure.message);
    if (typeof record.code === "string") messageParts.push(record.code);
    if (record.cause !== undefined && record.cause !== error) {
      messageParts.push(extractErrorDetails(record.cause).message);
    }
    return {
      ...(failureClass === undefined ? {} : { failureClass }),
      retryable,
      message: messageParts.join(" "),
    };
  }
  return { message: "" };
}

export function isTransientProviderError(error: unknown): boolean {
  const details = extractErrorDetails(error);
  if (
    details.failureClass === "usage_limit" ||
    details.failureClass === "permission_error" ||
    details.failureClass === "validation_error"
  ) {
    return false;
  }
  if (NON_TRANSIENT_PATTERNS.some((pattern) => pattern.test(details.message))) {
    return false;
  }
  if (details.failureClass === "transport_error") {
    return details.retryable !== false;
  }
  if (details.retryable === true) {
    return true;
  }
  return TRANSIENT_ERROR_PATTERNS.some((pattern) => pattern.test(details.message));
}

export function retryTransientEffect<A, E, R>(
  effect: Effect.Effect<A, E, R>,
  options?: {
    readonly maxRetries?: number;
    readonly baseDelayMs?: number;
  },
): Effect.Effect<A, E, R> {
  const maxRetries = options?.maxRetries ?? 3;
  const baseDelayMs = options?.baseDelayMs ?? 1_000;
  return effect.pipe(
    Effect.retry({
      times: maxRetries,
      while: (error) => isTransientProviderError(error),
      schedule: Schedule.exponential(Duration.millis(baseDelayMs)),
    }),
  );
}

export function buildSafeResumeNote(input: {
  readonly completedFiles: ReadonlyArray<string>;
  readonly completedCommands: ReadonlyArray<string>;
}): string {
  if (input.completedFiles.length === 0 && input.completedCommands.length === 0) {
    return "";
  }
  const lines = [
    "Resuming from the last checkpoint. Do not repeat file edits or commands that already succeeded:",
  ];
  if (input.completedFiles.length > 0) {
    lines.push(`- Already modified files: ${input.completedFiles.slice(0, 20).join(", ")}`);
  }
  if (input.completedCommands.length > 0) {
    lines.push(`- Already completed commands: ${input.completedCommands.slice(0, 10).join("; ")}`);
  }
  return lines.join("\n");
}
