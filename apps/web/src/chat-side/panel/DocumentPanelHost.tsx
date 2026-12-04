import type { EnvironmentId, ScopedThreadRef } from "@deckcode/contracts";
import { scopedThreadKey } from "@deckcode/client-runtime/environment";
import { useEffect, useState } from "react";

import { observeResize } from "~/lib/observeResize";
import type { TimelineEntry } from "~/session-logic";

import { useConversationCapabilities } from "../conversation/ConversationCapabilities";
import { chatDocumentsFromTimelineEntries } from "./chatDocuments";
import { DocumentPanel } from "./DocumentPanel";
import { activeTabId, panelIsOpen } from "./documentPanelRules";
import { useDocumentPanelStore } from "./documentPanelStore";

/** Below this content width the panel overlays the conversation instead of shrinking it. */
const OVERLAY_CONTENT_WIDTH = 900;

/**
 * Mounts the notebook chat's document panel beside the conversation: it derives the chat's
 * documents from the thread's timeline, applies the open/close rules through the store, and
 * renders nothing on the Code side or while the panel is closed for this chat.
 */
export function DocumentPanelHost(props: {
  readonly threadRef: ScopedThreadRef | null;
  readonly environmentId: EnvironmentId;
  readonly timelineEntries: ReadonlyArray<TimelineEntry>;
  readonly workspaceRoot: string | null;
  readonly layoutElement: HTMLElement | null;
}) {
  const conversation = useConversationCapabilities();
  const threadKey = props.threadRef === null ? null : scopedThreadKey(props.threadRef);
  const isNotebook = conversation.kind === "notebook";

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- syncs newly created timeline documents into the panel store
  useEffect(() => {
    if (!isNotebook || threadKey === null) return;
    const documents = chatDocumentsFromTimelineEntries(props.timelineEntries);
    if (documents.length === 0) return;
    useDocumentPanelStore.getState().appearDocuments(threadKey, documents);
  }, [isNotebook, threadKey, props.timelineEntries]);

  const chat = useDocumentPanelStore((state) =>
    threadKey === null ? undefined : state.chats[threadKey],
  );
  const threadDocuments = useDocumentPanelStore((state) =>
    threadKey === null ? undefined : state.documents[threadKey],
  );

  const open = isNotebook && chat !== undefined && panelIsOpen(chat);
  const document = (() => {
    if (!open || chat === undefined || threadKey === null) return null;
    const documentId = activeTabId(chat);
    return documentId === null ? null : (threadDocuments?.[documentId] ?? null);
  })();

  const [overlay, setOverlay] = useState(false);
  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- derives the overlay decision from the measured content width, only when it changes
  useEffect(() => {
    if (!open) return;
    const element = props.layoutElement;
    if (element === null) return;
    const measure = () => {
      const next = element.clientWidth < OVERLAY_CONTENT_WIDTH;
      setOverlay((previous) => (previous === next ? previous : next));
    };
    measure();
    return observeResize(element, measure);
  }, [open, props.layoutElement]);

  if (!open || threadKey === null || props.threadRef === null || document === null) return null;

  // Tabs follow the chat's document order without the closed ones.
  const closedTabs = new Set(chat?.closedTabIds ?? []);
  const visibleDocuments = (chat?.seenDocumentIds ?? [])
    .filter((id) => !closedTabs.has(id))
    .map((id) => threadDocuments?.[id])
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);

  return (
    <DocumentPanel
      document={document}
      documents={visibleDocuments}
      threadRef={props.threadRef}
      environmentId={props.environmentId}
      workspaceRoot={props.workspaceRoot}
      overlay={overlay}
      onOpenTab={(opened) => useDocumentPanelStore.getState().openDocument(threadKey, opened)}
      onCloseTab={(documentId) => useDocumentPanelStore.getState().closeTab(threadKey, documentId)}
      onClosePanel={() => useDocumentPanelStore.getState().closePanel(threadKey)}
    />
  );
}
