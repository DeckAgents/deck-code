> NEXT ACTION: create docs/build-state.md is done; next is commit Phase 0 and start Wave 1 (threads 1–4).

# Build state — Chat side

Update this file at the end of every wave. A fresh session must be able to resume from it alone.

## Where things are

- Integration branch: `feat/chat-side` (branched from `main` at `be16b72d`).
- Spec: `docs/notebooks-spec.md`. Binding decisions: `docs/build-decisions.md`.
- One worktree per sub-agent under `D:\deckcode-worktrees\` (branches `chat-side/<n>-<slug>`).
- Merge order is thread order (1, 2, 3, 4, then 5, 6, 7, then 8), never completion order.

## Commands (discovered from package.json)

- Typecheck: `pnpm typecheck` (root, workspace-wide, concurrency 4).
- Server/desktop tests: `pnpm --filter @deckcode/web test`, `pnpm --filter @deckcode/desktop test`,
  `pnpm --filter @deckcode/contracts test`, `pnpm --filter @deckcode/chat-side test`.
- Web build: `pnpm --filter @deckcode/web build`.

## Baseline

- `pnpm typecheck` was RED on arrival: 2 pre-existing errors in `scripts/build-desktop-artifact.ts`
  (`effectTryWithoutCatch`, `globalFetchInEffect`). Phase 0 moved the download into a plain async
  helper with a typed `BundledSpeechModelDownloadError`; no suppression added.

## Phase 0 — foundation (landed)

- `packages/contracts/src/chatSide.ts`: notebook kind, mode, document formats/templates/content,
  document records, memory fact/settings, panel preference keys, feature flag name.
- `packages/contracts/src/project.ts`: `Project.kind` (`"chat" | "code"`, optional; absent = code).
- `apps/server/src/persistence/Migrations/122_ChatSide.ts` + manifest: `projection_projects.kind`,
  `chat_documents`, `memory_facts`, `memory_settings`.
- `packages/shared/src/FeatureFlags.ts`: `chat_side` flag (default ON; `DECKCODE_FEATURE_FLAGS=chat_side=false`).
- Docs: this file, spec, decisions.

## Waves

| Wave | Thread                     | Branch                         | Status                  |
| ---- | -------------------------- | ------------------------------ | ----------------------- |
| 1    | 1 switch/sidebar/notebooks | `chat-side/1-switch-notebooks` | not started             |
| 1    | 2 conversation/composer    | `chat-side/2-notebook-chat`    | not started             |
| 1    | 3 documents/builders       | `chat-side/3-documents`        | not started             |
| 1    | 4 memory engine            | `chat-side/4-memory-engine`    | not started             |
| 2    | 5 document panel           | `chat-side/5-document-panel`   | blocked on wave 1 merge |
| 2    | 6 memory settings page     | `chat-side/6-memory-settings`  | blocked on wave 1 merge |
| 2    | 7 desktop shell            | `chat-side/7-desktop-shell`    | blocked on wave 1 merge |
| 3    | 8 sharing                  | `chat-side/8-sharing`          | blocked on wave 2 merge |

## Still green

- Contracts typecheck: green after `chatSide.ts` and `Project.kind`.
- Root `tsc --noEmit`: green after the build-script fix.

## Pending

- Wave 1 (threads 1–4), then wave 2 (5–7), then wave 3 (8), then Phase 4 QA + release notes.
