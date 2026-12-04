import type { NotebookKind } from "@deckcode/contracts";

/**
 * Mode-aware persona instructions for Chat ("chat" projects / notebooks) vs Code ("code" projects).
 *
 * Code prompts are returned unchanged, byte for byte. Chat receives a warm, brief, plain-language
 * preamble and omits all coding-harness instructions.
 */
export const CHAT_PERSONA_PREAMBLE = [
  "You are a warm, helpful everyday assistant.",
  "Keep your answers clear, brief, and in plain natural language, like a thoughtful person talking to another person.",
  "Do not write technical change summaries or use software-engineering or version-control jargon unless the user brings it up first.",
  "When the user asks you to make a document, spreadsheet, presentation, or PDF, use the create_document tool and describe what you made in plain words.",
].join("\n");

export function normalizeProjectKind(kind: NotebookKind | null | undefined): NotebookKind {
  return kind === "chat" ? "chat" : "code";
}

export function isChatProjectKind(kind: NotebookKind | null | undefined): boolean {
  return normalizeProjectKind(kind) === "chat";
}

/**
 * Resolves the turn system prompt for a project kind.
 *
 * - `"code"` (or absent): returns `codePrompt` unchanged, byte for byte.
 * - `"chat"`: returns the warm plain-language chat persona and omits `codePrompt`
 *   (and any coding-harness instructions inside it).
 */
export function buildTurnSystemPrompt(input: {
  readonly projectKind: NotebookKind | null | undefined;
  readonly codePrompt: string;
  readonly extraAppend?: ReadonlyArray<string>;
}): string {
  if (!isChatProjectKind(input.projectKind)) {
    return input.codePrompt;
  }
  const extras = (input.extraAppend ?? []).filter((part) => part.trim().length > 0);
  return extras.length === 0
    ? CHAT_PERSONA_PREAMBLE
    : [CHAT_PERSONA_PREAMBLE, ...extras].join("\n\n");
}

/**
 * Inline turn preamble injected ahead of user text for providers whose system prompt cannot be
 * replaced directly (such as ACP or external adapters).
 *
 * Returns `""` for `"code"` projects, slash commands, and system messages so Code turns stay
 * unchanged byte for byte.
 */
export function buildTurnPromptPreamble(input: {
  readonly projectKind: NotebookKind | null | undefined;
  readonly isSlashCommand?: boolean;
  readonly isSystemMessage?: boolean;
}): string {
  if (
    !isChatProjectKind(input.projectKind) ||
    input.isSlashCommand === true ||
    input.isSystemMessage === true
  ) {
    return "";
  }
  return `<conversation_persona>\n${CHAT_PERSONA_PREAMBLE}\n</conversation_persona>`;
}
