import type { GeneratedDocument } from "@deckcode/contracts";

import { useConversationCapabilities } from "./ConversationCapabilities";
import { createdDocumentLineText, type CreatedDocumentLineItem } from "./createdDocumentLine";

/**
 * One built document as a plain line of conversation text: no card, thumbnail, download
 * control or attachment chip. The line opens the document only when the surface can.
 */
export function CreatedDocumentLine({
  item,
  onOpenDocument,
}: {
  readonly item: CreatedDocumentLineItem;
  readonly onOpenDocument?: ((document: GeneratedDocument) => void) | undefined;
}) {
  const text = <span className="min-w-0 break-words">{createdDocumentLineText(item)}</span>;
  const document = item.document;
  if (!onOpenDocument || !document) {
    return <p className="text-sm leading-relaxed text-foreground">{text}</p>;
  }
  return (
    <p className="text-sm leading-relaxed text-foreground">
      <button
        type="button"
        className="min-w-0 rounded-sm text-start underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        onClick={(event) => {
          event.stopPropagation();
          onOpenDocument(document);
        }}
      >
        {text}
      </button>
    </p>
  );
}

/** Every document a tool result built, stacked as plain lines. */
export function CreatedDocumentLines({
  documents,
}: {
  readonly documents: ReadonlyArray<CreatedDocumentLineItem>;
}) {
  const { onOpenDocument } = useConversationCapabilities();
  if (documents.length === 0) return null;
  return (
    <div className="flex flex-col gap-0.5 py-1" data-created-document-lines="true">
      {documents.map((item) => (
        <CreatedDocumentLine key={item.key} item={item} onOpenDocument={onOpenDocument} />
      ))}
    </div>
  );
}
