import { msg, T, useGT, Var } from "gt-react";
import { XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import coverImageUrl from "../assets/release-notes-cover.jpg";
import coverLightImageUrl from "../assets/release-notes-cover-light.jpg";
import { APP_VERSION } from "../branding";
import { writeTextToClipboard } from "../hooks/useCopyToClipboard";
import { useTheme } from "../hooks/useTheme";
import { cn } from "~/lib/utils";
import { gitEnvironment } from "~/state/git";
import { useProjects } from "~/state/entities";
import { useAtomCommand } from "~/state/use-atom-command";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogPopup } from "./ui/dialog";
import { ScrollArea } from "./ui/scroll-area";
import { Textarea } from "./ui/textarea";
import { toastManager } from "./ui/toast";
import {
  type ReleaseNotesEntry,
  fetchReleaseNotesForVersion,
  getFallbackReleaseNotes,
  markReleaseNotesSeen,
  shouldShowReleaseNotesForVersion,
} from "./releaseNotes.data";

const OPEN_RELEASE_NOTES_EVENT = "deck:open-release-notes";

export function openReleaseNotesDialog(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_RELEASE_NOTES_EVENT));
}

function GitHubMark({ className }: { readonly className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export interface ReleaseNotesDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly entry: ReleaseNotesEntry;
}

export function ReleaseNotesDialog({ open, onOpenChange, entry }: ReleaseNotesDialogProps) {
  const gt = useGT();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const projects = useProjects();
  const firstProject = projects.find((p) => !p.isScratch) ?? projects[0] ?? null;
  const draftReleaseNotes = useAtomCommand(gitEnvironment.draftReleaseNotes);
  const [draftText, setDraftText] = useState("");
  const [lastTag, setLastTag] = useState<string | null>(null);
  const [draftSkipped, setDraftSkipped] = useState(false);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- fetches git commit release draft when dialog opens
  useEffect(() => {
    if (!open || !firstProject) return;
    let cancelled = false;
    void draftReleaseNotes({
      environmentId: firstProject.environmentId,
      input: { cwd: firstProject.workspaceRoot },
    }).then((result) => {
      if (cancelled) return;
      if (result._tag === "Success") {
        setLastTag(result.value.lastTag);
        setDraftText(result.value.draftMarkdown);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [draftReleaseNotes, firstProject, open]);

  const handleOpenChangelog = () => {
    const bridge = window.desktopBridge;
    if (bridge?.openExternal) {
      void bridge.openExternal(entry.changelogUrl);
      return;
    }
    window.open(entry.changelogUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        showCloseButton={false}
        className="h-[560px] max-h-full max-w-[680px] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-foreground/8 px-6 py-4">
          <h2 className="font-display text-xl font-medium tracking-tight text-foreground">
            <T>What's new</T>
          </h2>
          <DialogClose
            aria-label={gt("Close")}
            render={<Button type="button" variant="ghost" size="icon-xs" />}
          >
            <XIcon className="size-4" />
          </DialogClose>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="grid min-h-full grid-cols-1 sm:grid-cols-[250px_1fr]">
            <div className="relative flex min-h-[180px] flex-col justify-between overflow-hidden border-b border-foreground/8 px-5.5 py-6 sm:border-r sm:border-b-0">
              <img
                src={isLight ? coverLightImageUrl : coverImageUrl}
                alt=""
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 size-full object-cover",
                  isLight ? "object-[37%_center]" : "object-[38%_center]",
                )}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isLight
                    ? "linear-gradient(180deg, rgba(250, 249, 245, 0.78) 0%, rgba(250, 249, 245, 0.14) 50%, rgba(250, 249, 245, 0.80) 100%)"
                    : "linear-gradient(180deg, rgba(20, 19, 17, 0.72) 0%, rgba(20, 19, 17, 0.28) 52%, rgba(20, 19, 17, 0.74) 100%)",
                }}
              />

              <p
                className="relative z-10 font-display text-lg leading-normal tracking-tight text-foreground"
                style={{
                  textShadow: isLight
                    ? "0 1px 10px rgba(250,249,245,0.75)"
                    : "0 1px 12px rgba(0,0,0,0.45)",
                }}
              >
                {entry.summary}
              </p>

              <div
                className="relative z-10 mt-5 font-mono text-2xs text-foreground/80"
                style={{
                  textShadow: isLight
                    ? "0 1px 8px rgba(250,249,245,0.8)"
                    : "0 1px 8px rgba(0,0,0,0.5)",
                }}
              >
                v{entry.version}
                {entry.dateLabel ? ` · ${entry.dateLabel}` : ""}
              </div>
            </div>

            <div className="flex flex-col gap-5 px-6 py-5.5">
              <div className="flex flex-col gap-4">
                {entry.items.map((item) => (
                  <div
                    key={item.title}
                    className="flex flex-col gap-1 border-b border-foreground/7 pb-3.5 last:border-b-0 last:pb-0"
                  >
                    <h3 className="font-display text-base leading-snug font-medium text-foreground">
                      {item.title}
                    </h3>
                    {item.description ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                ))}
                {!draftSkipped && draftText.trim().length > 0 ? (
                  <div className="mt-1 space-y-2 rounded-md border border-border/60 bg-muted/20 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-foreground">
                        {lastTag ? (
                          <T>
                            Draft from commits since <Var>{lastTag}</Var>
                          </T>
                        ) : (
                          <T>Draft from recent commits</T>
                        )}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setDraftSkipped(true)}
                        >
                          <T>Skip</T>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={draftText.trim().length === 0}
                          onClick={() => {
                            void writeTextToClipboard(draftText, {
                              target: "release notes draft",
                              unavailableMessage: msg("Clipboard API is unavailable."),
                              failureMessage: msg("Failed to copy release notes draft."),
                            }).then(() => {
                              toastManager.add({
                                type: "success",
                                title: gt("Release notes draft copied"),
                              });
                            });
                          }}
                        >
                          <T>Use draft</T>
                        </Button>
                      </div>
                    </div>
                    <Textarea
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      placeholder={gt("Draft release notes from commits")}
                      rows={5}
                      size="sm"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="flex items-center justify-end gap-2.5 border-t border-foreground/8 px-6 py-3">
          <Button type="button" variant="outline" size="sm" onClick={handleOpenChangelog}>
            <GitHubMark />
            <span>
              <T>Changelog</T>
            </span>
          </Button>
          <Button
            type="button"
            size="sm"
            data-slot="dialog-action"
            onClick={() => onOpenChange(false)}
          >
            <T>Got it</T>
          </Button>
        </div>
      </DialogPopup>
    </Dialog>
  );
}

export function ReleaseNotesCoordinator({ enabled = true }: { readonly enabled?: boolean }) {
  const [manualOpen, setManualOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [entry, setEntry] = useState<ReleaseNotesEntry>(() => getFallbackReleaseNotes(APP_VERSION));
  const open =
    manualOpen || (enabled && !dismissed && shouldShowReleaseNotesForVersion(APP_VERSION));

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- subscribes to window custom event for opening release notes dialog
  useEffect(() => {
    const handleOpen = () => {
      setManualOpen(true);
    };
    window.addEventListener(OPEN_RELEASE_NOTES_EVENT, handleOpen);
    return () => {
      window.removeEventListener(OPEN_RELEASE_NOTES_EVENT, handleOpen);
    };
  }, []);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- fetches GitHub release notes via AbortController when dialog opens
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void fetchReleaseNotesForVersion(APP_VERSION, controller.signal).then((resolved) => {
      if (!controller.signal.aborted) {
        setEntry(resolved);
      }
    });
    return () => {
      controller.abort();
    };
  }, [open]);

  const handleOpenChange = (nextOpen: boolean) => {
    setManualOpen(nextOpen);
    if (!nextOpen) {
      setDismissed(true);
      markReleaseNotesSeen(APP_VERSION);
    }
  };

  return <ReleaseNotesDialog open={open} onOpenChange={handleOpenChange} entry={entry} />;
}
