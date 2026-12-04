import type { EnvironmentId, GeneratedDocument, ProjectId } from "@deckcode/contracts";
import { T, useGT } from "gt-react";
import { DownloadIcon, FolderOpenIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { DocumentFormatIcon } from "../../chat-side/panel/DocumentFallbackCard";
import { DetachedDocumentPanelHost } from "../../chat-side/panel/DocumentPanelHost";
import {
  ARTIFACTS_PANEL_KEY,
  activePanelDocument,
  useDocumentPanelStore,
} from "../../chat-side/panel/documentPanelStore";
import { useDocumentFileActions } from "../../chat-side/panel/useDocumentFileActions";
import { cn } from "../../lib/utils";
import { chatDocumentsList, deleteChatDocument } from "../../state/chatDocuments";
import { unwrapCommandResult } from "../../state/customize";
import { useProjects } from "../../state/entities";
import { usePrimaryEnvironmentId } from "../../state/environments";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import {
  EmptyCard,
  ListRow,
  PageHeading,
  PageShell,
  PillTabs,
  SearchField,
  SectionHeading,
} from "../page-kit";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { MenuItem, MenuSeparator } from "../ui/menu";
import { Spinner } from "../ui/spinner";
import {
  documentFormatBadgeLabel,
  fallbackWorkspaceRootFromAbsolutePath,
  formatArtifactCreatedTime,
  groupArtifactsByContainer,
  type ArtifactCategory,
} from "./artifactsPage.logic";

function ArtifactRow({
  document,
  containerTitle,
  selected,
  canOpenFolder,
  revealLabel,
  onOpen,
  onDownload,
  onOpenFolder,
  onRequestDelete,
}: {
  readonly document: GeneratedDocument;
  readonly containerTitle: string;
  readonly selected: boolean;
  readonly canOpenFolder: boolean;
  readonly revealLabel: string | undefined;
  readonly onOpen: (document: GeneratedDocument) => void;
  readonly onDownload: (document: GeneratedDocument) => void;
  readonly onOpenFolder: (document: GeneratedDocument) => void;
  readonly onRequestDelete: (document: GeneratedDocument) => void;
}) {
  const gt = useGT();
  const createdLabel = formatArtifactCreatedTime(document.createdAt);

  return (
    <div
      className={cn(
        "cursor-pointer rounded-lg transition-colors",
        selected ? "bg-muted/50" : undefined,
      )}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("button, [role='menu'], [role='menuitem']") !== null
        ) {
          return;
        }
        onOpen(document);
      }}
    >
      <ListRow
        icon={
          <DocumentFormatIcon
            format={document.format}
            className="size-7 shrink-0 text-muted-foreground"
          />
        }
        title={
          <button
            type="button"
            className="block max-w-full cursor-pointer truncate text-left focus-visible:underline focus-visible:outline-none"
            onClick={() => onOpen(document)}
          >
            {document.fileName}
          </button>
        }
        badge={
          <Badge size="sm" variant="outline">
            {documentFormatBadgeLabel(document.format)}
          </Badge>
        }
        menu={{
          label: gt("Actions for {name}", { name: document.fileName }),
          items: (
            <>
              <MenuItem
                onClick={(event) => {
                  event.stopPropagation();
                  onDownload(document);
                }}
              >
                <DownloadIcon className="size-3.5" />
                <span>
                  <T>Download</T>
                </span>
              </MenuItem>
              <MenuItem
                disabled={!canOpenFolder}
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenFolder(document);
                }}
              >
                <FolderOpenIcon className="size-3.5" />
                <span>{revealLabel ?? <T>Open folder</T>}</span>
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                variant="destructive"
                onClick={(event) => {
                  event.stopPropagation();
                  onRequestDelete(document);
                }}
              >
                <Trash2Icon className="size-3.5" />
                <span>
                  <T>Delete</T>
                </span>
              </MenuItem>
            </>
          ),
        }}
        meta={`${containerTitle} · ${createdLabel}`}
      />
    </div>
  );
}

function ArtifactsPageBody({
  environmentId,
  category,
  searchQuery,
  onClearFilters,
  resolveWorkspaceRoot,
}: {
  readonly environmentId: EnvironmentId;
  readonly category: ArtifactCategory;
  readonly searchQuery: string;
  readonly onClearFilters: () => void;
  readonly resolveWorkspaceRoot: (
    projectId: ProjectId,
    document: GeneratedDocument,
  ) => string | null;
}) {
  const query = useEnvironmentQuery(chatDocumentsList({ environmentId, input: {} }));
  const deleteCmd = useAtomCommand(deleteChatDocument, { label: "delete artifact" });
  const fileActions = useDocumentFileActions(environmentId);

  const selectedDocumentId = useDocumentPanelStore(
    (state) => activePanelDocument(state, ARTIFACTS_PANEL_KEY)?.documentId ?? null,
  );

  const [pendingDelete, setPendingDelete] = useState<GeneratedDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const documents = query.data?.documents ?? [];
  const containers = query.data?.containers ?? [];

  const groups = groupArtifactsByContainer({
    documents,
    containers,
    category,
    searchQuery,
  });

  const handleOpen = (doc: GeneratedDocument) => {
    useDocumentPanelStore.getState().openDocument(ARTIFACTS_PANEL_KEY, doc);
  };

  const handleConfirmDelete = async () => {
    if (pendingDelete === null) return;
    setDeleting(true);
    setActionError(null);
    const target = pendingDelete;
    const result = unwrapCommandResult(
      await deleteCmd({
        environmentId,
        input: { documentId: target.documentId },
      }),
    );
    setDeleting(false);
    if (!result.ok) {
      setActionError(result.message);
      return;
    }
    useDocumentPanelStore.getState().removeDocument(ARTIFACTS_PANEL_KEY, target.documentId);
    setPendingDelete(null);
  };

  const errorBanner = actionError ?? query.error;

  return (
    <div className="flex flex-col gap-6">
      {errorBanner ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive text-xs">
          {errorBanner}
        </div>
      ) : null}

      {query.isPending && documents.length === 0 ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          <Spinner className="mr-2 size-4" />
          <span>
            <T>Loading artifacts...</T>
          </span>
        </div>
      ) : documents.length === 0 ? (
        <EmptyCard
          message={
            <div className="flex flex-col gap-1">
              <p className="font-medium text-foreground">
                <T>Nothing made yet.</T>
              </p>
              <p>
                <T>Ask for a document and it will appear here.</T>
              </p>
            </div>
          }
        />
      ) : groups.length === 0 ? (
        <EmptyCard
          message={<T>No files match your search.</T>}
          actions={
            <Button size="sm" variant="outline" onClick={onClearFilters}>
              <T>Clear filters</T>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((group) => (
            <section key={group.projectId} className="flex flex-col gap-3">
              <SectionHeading title={group.title} />
              <div className="grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2">
                {group.documents.map((doc) => (
                  <ArtifactRow
                    key={doc.documentId}
                    document={doc}
                    containerTitle={group.title}
                    selected={selectedDocumentId === doc.documentId}
                    canOpenFolder={fileActions.canOpenFolder}
                    revealLabel={fileActions.revealLabel}
                    onOpen={handleOpen}
                    onDownload={(target) => void fileActions.download(target)}
                    onOpenFolder={(target) =>
                      fileActions.openFolder(target, resolveWorkspaceRoot(target.projectId, target))
                    }
                    onRequestDelete={setPendingDelete}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
      >
        <DialogPopup className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              <T>Remove from Artifacts?</T>
            </DialogTitle>
            <DialogDescription>
              <T>
                This removes the file from your Artifacts list. The file on your computer stays in
                its folder.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button disabled={deleting} variant="outline" onClick={() => setPendingDelete(null)}>
              <T>Cancel</T>
            </Button>
            <Button
              disabled={deleting}
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? <T>Removing...</T> : <T>Delete</T>}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}

export function ArtifactsPage() {
  const gt = useGT();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const projects = useProjects();
  const [category, setCategory] = useState<ArtifactCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [layoutElement, setLayoutElement] = useState<HTMLDivElement | null>(null);

  const projectsById = new Map<ProjectId, string>();
  if (primaryEnvironmentId !== null) {
    for (const project of projects) {
      if (project.environmentId === primaryEnvironmentId) {
        projectsById.set(project.id, project.workspaceRoot);
      }
    }
  }

  const resolveWorkspaceRoot = (projectId: ProjectId, doc: GeneratedDocument): string | null =>
    projectsById.get(projectId) ?? fallbackWorkspaceRootFromAbsolutePath(doc.absolutePath);

  return (
    <div
      ref={setLayoutElement}
      className="relative flex h-full min-h-0 min-w-0 flex-1 overflow-hidden"
    >
      <PageShell title={<T>Artifacts</T>}>
        <div className="flex flex-col gap-3">
          <PageHeading
            title={<T>Artifacts</T>}
            right={
              <PillTabs
                label={gt("Filter artifacts by format")}
                options={[
                  { value: "all", label: <T>All</T> },
                  { value: "documents", label: <T>Documents</T> },
                  { value: "sheets", label: <T>Sheets</T> },
                  { value: "slides", label: <T>Slides</T> },
                  { value: "pdfs", label: <T>PDFs</T> },
                  { value: "pages", label: <T>Pages</T> },
                ]}
                value={category}
                onChange={setCategory}
              />
            }
          />

          <SearchField
            placeholder={gt("Search files...")}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        {!primaryEnvironmentId ? (
          <div className="py-12 text-center text-muted-foreground text-sm">
            <T>Connect to a Deck Code environment to view artifacts.</T>
          </div>
        ) : (
          <ArtifactsPageBody
            environmentId={primaryEnvironmentId}
            category={category}
            searchQuery={searchQuery}
            onClearFilters={() => {
              setCategory("all");
              setSearchQuery("");
            }}
            resolveWorkspaceRoot={resolveWorkspaceRoot}
          />
        )}
      </PageShell>

      {primaryEnvironmentId ? (
        <DetachedDocumentPanelHost
          panelKey={ARTIFACTS_PANEL_KEY}
          environmentId={primaryEnvironmentId}
          resolveWorkspaceRoot={resolveWorkspaceRoot}
          layoutElement={layoutElement}
        />
      ) : null}
    </div>
  );
}
