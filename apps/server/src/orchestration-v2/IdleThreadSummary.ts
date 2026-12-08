export interface IdleSummaryInput {
  readonly completedRunsSinceSummary: number;
  readonly latestContextTokens: number;
  readonly isRunning: boolean;
}

export interface SummarizableMessage {
  readonly role: string;
  readonly text: string;
}

const MIN_TURNS_FOR_SUMMARY = 12;
const MIN_TOKENS_FOR_SUMMARY = 40_000;

export function shouldSummarizeIdleThread(input: IdleSummaryInput): boolean {
  if (input.isRunning) return false;
  return (
    input.completedRunsSinceSummary >= MIN_TURNS_FOR_SUMMARY ||
    input.latestContextTokens >= MIN_TOKENS_FOR_SUMMARY
  );
}

export function splitMessagesForIdleSummary<T extends SummarizableMessage>(
  messages: ReadonlyArray<T>,
  keepRecentMessages = 8,
): {
  readonly older: ReadonlyArray<T>;
  readonly recent: ReadonlyArray<T>;
} {
  if (messages.length <= keepRecentMessages) {
    return { older: [], recent: messages };
  }
  const splitAt = messages.length - keepRecentMessages;
  return {
    older: messages.slice(0, splitAt),
    recent: messages.slice(splitAt),
  };
}

export function buildDeterministicThreadSummary(
  olderMessages: ReadonlyArray<SummarizableMessage>,
  maxChars = 2_000,
): string {
  if (olderMessages.length === 0) return "";
  const lines: Array<string> = ["Earlier conversation summary:"];
  let length = lines[0]!.length;

  for (const msg of olderMessages) {
    const trimmed = msg.text.replace(/\s+/g, " ").trim();
    if (!trimmed) continue;
    const prefix = msg.role === "user" ? "- User: " : "- Assistant: ";
    const snippet = trimmed.length > 180 ? `${trimmed.slice(0, 177)}...` : trimmed;
    const line = `${prefix}${snippet}`;
    if (length + line.length + 1 > maxChars) break;
    lines.push(line);
    length += line.length + 1;
  }

  return lines.length > 1 ? lines.join("\n") : "";
}
