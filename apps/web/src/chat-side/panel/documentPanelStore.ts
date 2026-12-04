import type { GeneratedDocument } from "@deckcode/contracts";
import { create } from "zustand";

import {
  activeTabId,
  chatStateWithDocuments,
  documentOpened,
  panelClosedByUser,
  panelIsOpen,
  tabClosed,
  type ChatPanelState,
} from "./documentPanelRules";

/**
 * The document panel's per-chat state, kept for the whole client session. Chat-side panel state
 * is per `threadId` (the width is global and persists separately), so switching chats reads the
 * state of the chat being entered. A thread key is the same scoped key the shell already uses.
 */
export interface DocumentPanelStoreState {
  readonly chats: Readonly<Record<string, ChatPanelState>>;
  /** Latest known record per document identity, so rebuilds refresh size and timestamps. */
  readonly documents: Readonly<Record<string, Readonly<Record<string, GeneratedDocument>>>>;
  /** Folds the documents a chat's timeline carries into its state; idempotent. */
  appearDocuments: (threadKey: string, documents: ReadonlyArray<GeneratedDocument>) => void;
  /** A `Created …` line was clicked, or the panel reopens a document explicitly. */
  openDocument: (threadKey: string, document: GeneratedDocument) => void;
  closePanel: (threadKey: string) => void;
  closeTab: (threadKey: string, documentId: string) => void;
}

export const useDocumentPanelStore = create<DocumentPanelStoreState>()((set) => ({
  chats: {},
  documents: {},

  appearDocuments: (threadKey, documents) => {
    if (documents.length === 0) return;
    set((state) => {
      const previous = state.chats[threadKey];
      const known = state.documents[threadKey] ?? {};
      let recordsChanged = false;
      const records: Record<string, GeneratedDocument> = { ...known };
      for (const document of documents) {
        const existing = records[document.documentId];
        if (existing === document) continue;
        records[document.documentId] = document;
        recordsChanged = true;
      }
      const nextChat = chatStateWithDocuments(previous, documents);
      if (nextChat === previous && !recordsChanged) return state;
      return {
        chats: { ...state.chats, [threadKey]: nextChat },
        documents: recordsChanged ? { ...state.documents, [threadKey]: records } : state.documents,
      };
    });
  },

  openDocument: (threadKey, document) => {
    set((state) => {
      const previous = state.chats[threadKey];
      const nextChat = documentOpened(previous ?? chatStateWithDocuments(undefined, [document]), document.documentId);
      const known = state.documents[threadKey] ?? {};
      return {
        chats: { ...state.chats, [threadKey]: nextChat },
        documents:
          known[document.documentId] === document
            ? state.documents
            : { ...state.documents, [threadKey]: { ...known, [document.documentId]: document } },
      };
    });
  },

  closePanel: (threadKey) => {
    set((state) => {
      const previous = state.chats[threadKey];
      if (previous === undefined) return state;
      const nextChat = panelClosedByUser(previous);
      if (nextChat === previous) return state;
      return { chats: { ...state.chats, [threadKey]: nextChat } };
    });
  },

  closeTab: (threadKey, documentId) => {
    set((state) => {
      const previous = state.chats[threadKey];
      if (previous === undefined) return state;
      const nextChat = tabClosed(previous, documentId);
      if (nextChat === previous) return state;
      return { chats: { ...state.chats, [threadKey]: nextChat } };
    });
  },
}));

/** The document the panel shows for a chat, or `null` while the panel is closed for it. */
export function activePanelDocument(
  state: Pick<DocumentPanelStoreState, "chats" | "documents">,
  threadKey: string | null,
): GeneratedDocument | null {
  if (threadKey === null) return null;
  const chat = state.chats[threadKey];
  if (chat === undefined || !panelIsOpen(chat)) return null;
  const documentId = activeTabId(chat);
  if (documentId === null) return null;
  return state.documents[threadKey]?.[documentId] ?? null;
}
