import { T } from "gt-react";

/** The notebook home: a conversation, not a checkout, so no project or workspace picker. */
export function NotebookConversationEmptyState({
  notebookTitle,
}: {
  readonly notebookTitle: string | null;
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 text-center">
      {notebookTitle === null ? null : (
        <p className="font-display text-muted-foreground text-sm tracking-wide">{notebookTitle}</p>
      )}
      <p className="mt-2 text-balance text-muted-foreground text-sm">
        <T>Ask for anything, including documents. Files stay in this notebook.</T>
      </p>
    </div>
  );
}
