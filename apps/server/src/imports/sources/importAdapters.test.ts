import { describe, expect, it } from "@effect/vitest";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Temporary test directory setup.
import * as NodeFSP from "node:fs/promises";
import * as NodeOS from "node:os";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Temporary test path join.
import * as NodePath from "node:path";

import { chatGptAdapter } from "./chatGptAdapter.ts";
import { claudeChatAdapter } from "./claudeChatAdapter.ts";
import { parseClaudeCodeJsonl } from "./claudeJsonl.ts";
import { buildThread } from "../normalize.ts";

describe("chatGptAdapter", () => {
  it("flattens the displayed branch and drops hidden messages", async () => {
    const dir = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "chatgpt-"));
    const conv = [
      {
        id: "c1",
        title: "Hello",
        create_time: 1700000000,
        update_time: 1700000100,
        current_node: "n2",
        mapping: {
          root: { message: null, parent: null },
          n1: {
            message: {
              author: { role: "user" },
              content: { parts: ["hi"] },
              create_time: 1700000000,
            },
            parent: "root",
          },
          alt: {
            message: { author: { role: "assistant" }, content: { parts: ["other"] } },
            parent: "n1",
          },
          n2: {
            message: { author: { role: "assistant" }, content: { parts: ["there"] } },
            parent: "n1",
          },
          hidden: {
            message: {
              author: { role: "assistant" },
              content: { parts: ["x"] },
              metadata: { is_visually_hidden_from_conversation: true },
            },
            parent: "n2",
          },
        },
      },
    ];
    const file = NodePath.join(dir, "conversations.json");
    await NodeFSP.writeFile(file, JSON.stringify(conv), "utf8");
    const snap = await chatGptAdapter.open(file);
    expect(snap.threads).toHaveLength(1);
    const roles = snap.threads[0]!.messages.map((m) => `${m.role}:${m.text}`);
    expect(roles).toEqual(["user:hi", "assistant:there"]);
  });
});

describe("claudeChatAdapter", () => {
  it("maps chat_messages and sender", async () => {
    const dir = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "claude-"));
    const conv = [
      {
        uuid: "u1",
        name: "My chat",
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T01:00:00Z",
        chat_messages: [
          { sender: "human", text: "hello", created_at: "2024-01-01T00:00:00Z" },
          { sender: "assistant", text: "hi!", created_at: "2024-01-01T00:00:30Z" },
        ],
      },
    ];
    const file = NodePath.join(dir, "conversations.json");
    await NodeFSP.writeFile(file, JSON.stringify(conv), "utf8");
    const snap = await claudeChatAdapter.open(file);
    expect(snap.threads).toHaveLength(1);
    expect(snap.threads[0]!.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(snap.threads[0]!.title).toBe("My chat");
  });
});

describe("parseClaudeCodeJsonl", () => {
  it("extracts user/assistant text, skips summary/tool-only lines", () => {
    const jsonl = [
      JSON.stringify({ type: "summary", summary: "x" }),
      JSON.stringify({
        type: "user",
        message: { role: "user", content: "hi" },
        timestamp: "2024-01-01T00:00:00Z",
      }),
      JSON.stringify({
        type: "assistant",
        message: {
          role: "assistant",
          content: [
            { type: "text", text: "yo" },
            { type: "tool_use", name: "bash" },
          ],
        },
        timestamp: "2024-01-01T00:00:01Z",
      }),
      JSON.stringify({
        type: "assistant",
        message: { role: "assistant", content: [{ type: "tool_use", name: "bash" }] },
      }),
    ].join("\n");
    const msgs = parseClaudeCodeJsonl(jsonl);
    expect(msgs).toEqual([
      { role: "user", text: "hi", at: "2024-01-01T00:00:00.000Z" },
      { role: "assistant", text: "yo", at: "2024-01-01T00:00:01.000Z" },
    ]);
  });
});

describe("buildThread", () => {
  it("drops empty messages and reports truncation", () => {
    const messages = Array.from({ length: 6000 }, (_, i) => ({
      role: "user" as const,
      text: `m${i}`,
    }));
    const t = buildThread({
      source: "chatgpt",
      externalId: "x",
      title: "t",
      messages: [...messages, { role: "user", text: "   " }],
    });
    expect(t.messages.length).toBeLessThanOrEqual(5000);
    expect(t.omittedMessageCount).toBeGreaterThan(0);
    expect(t.contentHash).toMatch(/^[0-9a-f]{64}$/);
  });
});
