import { CommandId, EventId, ProjectId } from "@deckcode/contracts";
import * as DateTime from "effect/DateTime";
import * as Result from "effect/Result";
import { describe, expect, it } from "vite-plus/test";

import { planProjectCommand } from "./ProjectCommands.js";

function createProject(kind: "chat" | "code" | undefined) {
  return planProjectCommand({
    command: {
      type: "project.create",
      commandId: CommandId.make("command-1"),
      projectId: ProjectId.make("project-1"),
      title: "Notes",
      workspaceRoot: "/Users/example/Documents/Deck Code/Notes",
      ...(kind === undefined ? {} : { kind }),
      ...(kind === "chat" ? { defaultThreadEnvMode: "local" as const } : {}),
    },
    state: { project: undefined, workspaceOwner: undefined },
    eventId: EventId.make("event-1"),
    now: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
  });
}

describe("planProjectCommand project.create", () => {
  it("persists the notebook kind with its documents workspace root", () => {
    const planned = createProject("chat");
    expect(Result.isSuccess(planned)).toBe(true);
    if (!Result.isSuccess(planned)) return;
    expect(planned.success).toMatchObject({
      type: "project.created",
      payload: {
        projectId: "project-1",
        title: "Notes",
        kind: "chat",
        defaultThreadEnvMode: "local",
        workspaceRoot: "/Users/example/Documents/Deck Code/Notes",
      },
    });
  });

  it("omits the kind for Code projects so existing rows stay unchanged", () => {
    const planned = createProject(undefined);
    expect(Result.isSuccess(planned)).toBe(true);
    if (!Result.isSuccess(planned)) return;
    expect(planned.success).toMatchObject({ type: "project.created" });
    expect((planned.success.payload as { readonly kind?: string }).kind).toBeUndefined();
    expect(
      (planned.success.payload as { readonly defaultThreadEnvMode?: string }).defaultThreadEnvMode,
    ).toBeUndefined();
  });
});
