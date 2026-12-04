import { WS_METHODS } from "@deckcode/contracts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcQueryAtomFamily,
  createEnvironmentRpcSubscriptionAtomFamily,
} from "@deckcode/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../../connection/runtime";

/** The Memory settings page's fact feed; reads live rows so a Remove is visible on the next read. */
export const memoryFacts = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "chat-side:memory:facts",
  tag: WS_METHODS.memoryListFacts,
  staleTimeMs: 0,
  idleTtlMs: 60_000,
});

export const memorySettings = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "chat-side:memory:settings",
  tag: WS_METHODS.memoryGetSettings,
  staleTimeMs: 0,
  idleTtlMs: 60_000,
});

export const memoryDeleteFact = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "chat-side:memory:delete-fact",
  tag: WS_METHODS.memoryDeleteFact,
});

export const memoryForgetEverything = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "chat-side:memory:forget-everything",
  tag: WS_METHODS.memoryForgetEverything,
});

export const memorySetEnabled = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "chat-side:memory:set-enabled",
  tag: WS_METHODS.memorySetEnabled,
});

/** The `project.memory-fact-saved` stream that drives the in-chat "Remembered" line. */
export const memorySavedEvents = createEnvironmentRpcSubscriptionAtomFamily(connectionAtomRuntime, {
  label: "chat-side:memory:saved-events",
  tag: WS_METHODS.memorySubscribeSaved,
  idleTtlMs: 0,
});
