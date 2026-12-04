# Build state — Chat side

Update this file at the end of every wave. A fresh session must be able to resume from it alone.

> NEXT ACTION: Wait for thread 1 (switch/sidebar) to finish, then merge wave 1 in order 1, 2, 3, 4 on `feat/chat-side` via the integration worktree, re-running the gates after each merge; spawn thread 4 as soon as a subagent slot frees.

## Environment changes (2024 session, after Phase 0)

- The main checkout `D:\Deck code` was switched back to `main` by something outside this session (release commits
  `be16b72d`/`0510cc3a` are ahead; nothing of ours was lost — `feat/chat-side` retains all Phase 0 commits at `c076dd60`).
- To avoid fighting over the main checkout, integration merges now happen in a dedicated worktree:
  `D:\deckcode-worktrees\integration` checked out at `feat/chat-side`. Do not check `feat/chat-side` out in `D:\Deck code`.

## Where things are

- Integration branch: `feat/chat-side` (from `main` at `be16b72d`).
- Spec: `docs/notebooks-spec.md`. Binding decisions: `docs/build-decisions.md`.
- Worktrees (one per thread, node_modules junctioned to the parent checkout):
  - `D:\deckcode-worktrees\w1-1-switch-notebooks` branch `chat-side/1-switch-notebooks`
  - `D:\deckcode-worktrees\w1-2-notebook-chat` branch `chat-side/2-notebook-chat`
  - `D:\deckcode-worktrees\w1-3-documents` branch `chat-side/3-documents`
  - `D:\deckcode-worktrees\w1-4-memory-engine` branch `chat-side/4-memory-engine`
- Merge order is thread order (1, 2, 3, 4, then 5, 6, 7, then 8), never completion order.

## Commands

- Root typecheck: `pnpm typecheck` (workspace-wide).
- Web: `pnpm --filter @deckcode/web typecheck`, `pnpm --filter @deckcode/web test`.
- Server: `pnpm --filter @deckcode/server typecheck`, `pnpm --filter @deckcode/server test`.
- Desktop: `pnpm --filter @deckcode/desktop typecheck`, `pnpm --filter @deckcode/desktop test`.
- Single test file from repo root: `pnpm exec vp test run <path>`.

## Baseline

- Arrived RED: 2 errors in `scripts/build-desktop-artifact.ts`, 2 in `apps/mobile/src/features/threads/ComposerCommandPopover.tsx`,
  1 in `apps/server/src/speech/SpeechModelStore.ts`, plus contracts having no tests.
- All cleared in Phase 0 (documented suppressions only where justified; dead mobile `skill` trigger kind widened in
  `packages/shared/src/composerTrigger.ts`; `Config` used for the bundled speech dir).

## Phase 0 (landed on `feat/chat-side`)

- `packages/contracts/src/chatSide.ts`: notebook kind, mode, document formats/templates/content, document records,
  memory fact/settings, panel preference keys, feature flag name.
- `Project.kind` (`"chat" | "code"`, optional; absent = code).
- Migration `122_ChatSide.ts` (projection kind column, `chat_documents`, `memory_facts`, `memory_settings`) + manifest.
- `chat_side` feature flag, default ON.
- Docs: spec, decisions, this file; server `test` script added.

## Waves

| Wave | Thread                     | Worktree                | Status                  |
| ---- | -------------------------- | ----------------------- | ----------------------- |
| 1    | 1 switch/sidebar/notebooks | `w1-1-switch-notebooks` | running                 |
| 1    | 2 conversation/composer    | `w1-2-notebook-chat`    | done, commit `e7e519eb` |
| 1    | 3 documents/builders       | `w1-3-documents`        | running                 |
| 1    | 4 memory engine            | `w1-4-memory-engine`    | queued (2-subagent cap) |
| 2    | 5 document panel           | —                       | blocked on wave 1       |
| 2    | 6 memory settings page     | —                       | blocked on wave 1       |
| 2    | 7 desktop shell            | —                       | blocked on wave 1       |
| 3    | 8 sharing                  | —                       | blocked on wave 2       |

## Thread 2 result notes (merge-time)

- Commit `e7e519eb feat(notebooks): add text-only notebook conversation surface` on `chat-side/2-notebook-chat`.
- New module `apps/web/src/chat-side/conversation/` (capabilities model, empty state, created-document lines,
  notebook thread creation); integrates into `ChatView.tsx`, `ThreadRouteView.tsx`, `ChatComposer.tsx`,
  `ComposerControlsBar.tsx`, `ComposerModelEffort.tsx`, `TimelineWorkEntryRow.tsx`, `useComposerSend.ts`,
  and `apps/server/src/orchestration-v2/Orchestrator.ts` (rejects branch/worktree on notebook threads).
- Depends on thread 1 landing `kind` in the project shell/projection for notebooks to activate; its parser is
  tolerant of several document-result shapes until thread 3 lands the real contract.
- Verified: web + server typecheck, 21 tests / 5 files, lint clean.

## Pending

- Merge 1→4 in order, re-running the gates after each merge; then spawn 5, 6, 7; then 8; then Phase 4 QA,
  release notes, `docs/build-report.md`, and the human-only checklist (OS capture permissions, code signing, store distribution).
