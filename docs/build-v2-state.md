# Build State - Deck Code v2 ("Chat becomes a product")

Base branch: `feat/chat-side` in `D:\deckcode-worktrees\integration`.
Prompt: `docs/build-v2-prompt.md`.

## Phase 0 (Orchestrator)

- **Status**: DONE (committed on `feat/chat-side`; root typecheck 39/39 EXIT=0, 21 test files / 122 tests pass, lint clean)
- **What shipped**:
  - `apps/web/src/components/page-kit/`: extracted `PageShell`, `PageHeading`, `PillTabs`, `SearchField`, `SectionHeading`, `ListRow`, `HeroCard`, `EmptyCard`, `index.ts` from Customize; refactored `CustomizePage.tsx` and `SkillsTab.tsx` to consume `page-kit` with identical DOM/classes.
  - Route stubs: `apps/web/src/routes/_chat.schedules.tsx` and `apps/web/src/routes/_chat.artifacts.tsx` plus placeholder `SchedulesPage.tsx` and `ArtifactsPage.tsx` (`routeTree.gen.ts` regenerated via `vp build`).
  - Default chat container contract: `DEFAULT_CHAT_CONTAINER_TITLE = "Chats"`, `DEFAULT_CHAT_CONTAINER_FOLDER = "Chats"` in `packages/contracts/src/chatSide.ts`; `isDefaultChat?: boolean` in `packages/contracts/src/project.ts`, `orchestrationProject.ts`, `applicationEvent.ts`; migration `124_ChatV2.ts` adding `is_default_chat` to `projection_projects` + `Migrations.ts` entry; `ProjectStore.ts` + `ProjectCommands.ts` (rejects rename/archive/delete on `isDefaultChat`) + `ProjectService.ensureDefaultChatContainer` (idempotent, creates `<documents>/Deck Code/Chats`).
  - Per-mode default model contract: `chatDefaultModelSelection` and `codeDefaultModelSelection` on `ServerSettings` and `ServerSettingsPatch` in `packages/contracts/src/settings.ts`.
- **Decisions taken**:
  - `ensureDefaultChatContainer` lives on `ProjectService` (Effect service with FS/Path/Store access) while `ProjectCommands.ts` enforces the pure rename/archive/delete invariants on `isDefaultChat`, because `ProjectCommands.ts` is pure.
  - Regenerated `routeTree.gen.ts` by running `vp build` inside `apps/web`.
- **Conflicts with v1 spec (`docs/notebooks-spec.md`)**:
  - v2 replaces the v1 nested notebook tree and "New chat" sidebar row with a flat `Chats` list and `+ New notebook` action; v2 brief wins.
- **Next unblocked threads**: Wave 1 (T1: U1 Free Engine, T2: U2 Chat Persona & Tools) after Phase 0 commit.

## Waves

| Wave | Thread | Workstream        | Branch                        | Merge Commit | Date | Status            |
| ---- | ------ | ----------------- | ----------------------------- | ------------ | ---- | ----------------- |
| 1    | T1     | U1 Free engine    | `chat-side-v2/1-engine`       | -            | -    | Pending Phase 0   |
| 1    | T2     | U2 Chat brain     | `chat-side-v2/2-chat-brain`   | -            | -    | Pending Phase 0   |
| 2    | T3     | U3 Flat chat list | `chat-side-v2/3-flat-chats`   | -            | -    | Blocked on Wave 1 |
| 2    | T4     | U4 Memory scoping | `chat-side-v2/4-memory-scope` | -            | -    | Blocked on Wave 1 |
| 3    | T5     | U5 Schedules page | `chat-side-v2/5-schedules`    | -            | -    | Blocked on Wave 2 |
| 3    | T6     | U6 Artifacts page | `chat-side-v2/6-artifacts`    | -            | -    | Blocked on Wave 2 |

## U1 Installer Size Impact

- Pending T1.
