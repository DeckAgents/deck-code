import type {
  EnvironmentId,
  MemoryFactId,
  ThreadId,
} from "@deckcode/contracts";
import { XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { T, useGT, useMessages } from "gt-react";

import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { memoryFactDisplayText } from "./memoryFacts.logic";
import { memoryDeleteFact, memorySavedEvents } from "./memoryState";

const AUTO_DISMISS_MS = 8_000;

export interface ActiveMemorySavedNote {
  readonly eventId: string;
  readonly factId: MemoryFactId;
  readonly text: string;
}

export function useMemorySavedNote({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId | null;
  readonly threadId: ThreadId | null;
}): {
  readonly note: ActiveMemorySavedNote | null;
  readonly dismiss: () => void;
  readonly undo: () => void;
} {
  const messages = useMessages();
  const atom = environmentId ? memorySavedEvents({ environmentId, input: {} }) : null;
  const query = useEnvironmentQuery(atom, messages);
  const deleteFactCommand = useAtomCommand(memoryDeleteFact, "Undo memory");

  const [dismissedEventIds, setDismissedEventIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const latestEvent = query.isSuccess ? query.data : null;
  const note: ActiveMemorySavedNote | null =
    atom &&
    environmentId &&
    threadId &&
    latestEvent &&
    latestEvent.payload.threadId === threadId &&
    !dismissedEventIds.has(latestEvent.eventId)
      ? {
          eventId: latestEvent.eventId,
          factId: latestEvent.payload.factId,
          text: memoryFactDisplayText(latestEvent.payload.text),
        }
      : null;

  const activeEventId = note?.eventId ?? null;

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- auto-dismisses the temporary "Remembered" note after a short delay
  useEffect(() => {
    if (!activeEventId) return;
    const timer = window.setTimeout(() => {
      setDismissedEventIds((prev) => new Set(prev).add(activeEventId));
    }, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [activeEventId]);

  const dismiss = () => {
    if (!activeEventId) return;
    setDismissedEventIds((prev) => new Set(prev).add(activeEventId));
  };

  const undo = () => {
    if (!environmentId || !note) return;
    const { eventId, factId } = note;
    setDismissedEventIds((prev) => new Set(prev).add(eventId));
    void deleteFactCommand({ environmentId, input: { factId } });
  };

  return { note, dismiss, undo };
}

export function MemorySavedNoteLine({
  note,
  onDismiss,
  onUndo,
}: {
  readonly note: ActiveMemorySavedNote;
  readonly onDismiss: () => void;
  readonly onUndo: () => void;
}) {
  const gt = useGT();
  return (
    <div
      className="chat-content-lane flex items-center justify-between gap-2 py-1 text-xs text-muted-foreground"
      data-memory-saved-note="true"
    >
      <p className="min-w-0 truncate">
        <span>
          <T>Remembered:</T>{" "}
        </span>
        <span className="text-foreground/80">{note.text}</span>
        <span>. </span>
        <button
          type="button"
          className="font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          onClick={onUndo}
        >
          <T>Undo</T>
        </button>
      </p>
      <button
        type="button"
        aria-label={gt("Dismiss")}
        className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
        onClick={onDismiss}
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
}
