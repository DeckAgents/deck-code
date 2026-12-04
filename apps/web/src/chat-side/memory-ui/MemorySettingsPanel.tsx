import type { EnvironmentId, MemoryFactId, MemoryFactView } from "@deckcode/contracts";
import { ChevronDownIcon, ChevronRightIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { T, useGT, useMessages } from "gt-react";

import { usePrimaryEnvironment } from "../../state/environments";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import { Button } from "../../components/ui/button";
import { Switch } from "../../components/ui/switch";
import {
  SettingsPageContainer,
  SettingsRow,
  SettingsSection,
} from "../../components/settings/settingsLayout";
import {
  groupWorkMemoryFacts,
  memoryFactDisplayText,
  memoryFactProvenance,
  memoryLearnedDate,
  personalMemoryFacts,
} from "./memoryFacts.logic";
import {
  memoryDeleteFact,
  memoryFacts,
  memoryForgetEverything,
  memorySetEnabled,
  memorySettings,
} from "./memoryState";

function MemoryFactRow({
  fact,
  busy,
  onRemove,
}: {
  readonly fact: MemoryFactView;
  readonly busy: boolean;
  readonly onRemove: (factId: MemoryFactId) => void;
}) {
  const gt = useGT();
  const displayText = memoryFactDisplayText(fact.text);
  const provenance = memoryFactProvenance(fact, memoryLearnedDate(fact.learnedAt));

  return (
    <div
      className="flex items-start justify-between gap-3 rounded-lg border border-border/60 bg-card/40 px-3 py-2.5"
      data-memory-fact-id={fact.factId}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm leading-snug text-foreground break-words">{displayText}</p>
        <p className="text-xs text-muted-foreground">{provenance}</p>
      </div>
      <Button
        size="xs"
        variant="ghost"
        disabled={busy}
        aria-label={gt("Remove memory")}
        onClick={() => onRemove(fact.factId)}
      >
        <Trash2Icon className="size-3.5" />
        <span>
          <T>Remove</T>
        </span>
      </Button>
    </div>
  );
}

export function MemorySettingsPanel() {
  const gt = useGT();
  const messages = useMessages();
  const primaryEnvironment = usePrimaryEnvironment();
  const environmentId: EnvironmentId | null =
    primaryEnvironment && primaryEnvironment.connection.phase === "connected"
      ? primaryEnvironment.environmentId
      : null;

  const settingsQuery = useEnvironmentQuery(
    environmentId ? memorySettings({ environmentId, input: {} }) : null,
    messages,
  );
  const factsQuery = useEnvironmentQuery(
    environmentId ? memoryFacts({ environmentId, input: {} }) : null,
    messages,
  );

  const setEnabledCommand = useAtomCommand(memorySetEnabled, "Update memory setting");
  const deleteFactCommand = useAtomCommand(memoryDeleteFact, "Remove memory");
  const forgetEverythingCommand = useAtomCommand(memoryForgetEverything, "Forget all memories");

  const [toggling, setToggling] = useState(false);
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<MemoryFactId>>(() => new Set());
  const [forgetting, setForgetting] = useState(false);
  const [confirmForgetOpen, setConfirmForgetOpen] = useState(false);
  const [expandedContainers, setExpandedContainers] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  if (!environmentId) {
    return (
      <SettingsPageContainer>
        <p className="text-sm text-muted-foreground">
          <T>Connect an environment to view and manage saved memories.</T>
        </p>
      </SettingsPageContainer>
    );
  }

  const enabled = settingsQuery.data?.enabled ?? true;
  const facts = factsQuery.data?.facts ?? [];
  const personal = personalMemoryFacts(facts);
  const workGroups = groupWorkMemoryFacts(facts);

  const handleToggleEnabled = async (nextEnabled: boolean) => {
    setToggling(true);
    try {
      await setEnabledCommand({ environmentId, input: { enabled: nextEnabled } });
      settingsQuery.refresh();
    } finally {
      setToggling(false);
    }
  };

  const handleRemoveFact = async (factId: MemoryFactId) => {
    setDeletingIds((prev) => new Set(prev).add(factId));
    try {
      await deleteFactCommand({ environmentId, input: { factId } });
      factsQuery.refresh();
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(factId);
        return next;
      });
    }
  };

  const handleForgetEverything = async () => {
    setForgetting(true);
    try {
      await forgetEverythingCommand({ environmentId, input: {} });
      setConfirmForgetOpen(false);
      factsQuery.refresh();
    } finally {
      setForgetting(false);
    }
  };

  const toggleContainer = (key: string) => {
    setExpandedContainers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <SettingsPageContainer>
      <SettingsSection title={gt("Memory")}>
        <SettingsRow
          title={gt("Remember across conversations")}
          description={gt(
            "Save helpful details from your chats and notebooks. Chats without a notebook remember only personal facts. Turning this off stops saving and using memory.",
          )}
          control={
            <Switch
              checked={enabled}
              disabled={toggling || settingsQuery.isPending}
              aria-label={gt("Remember across conversations")}
              onCheckedChange={(checked) => {
                void handleToggleEnabled(checked);
              }}
            />
          }
        />
      </SettingsSection>

      <SettingsSection title={gt("About you")}>
        <div className="space-y-2 px-3 pb-3 sm:px-4">
          {factsQuery.error ? (
            <p className="text-xs text-destructive">{factsQuery.error}</p>
          ) : personal.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              <T>No personal memories yet. Details about your preferences will appear here.</T>
            </p>
          ) : (
            personal.map((fact) => (
              <MemoryFactRow
                key={fact.factId}
                fact={fact}
                busy={deletingIds.has(fact.factId)}
                onRemove={(factId) => {
                  void handleRemoveFact(factId);
                }}
              />
            ))
          )}
        </div>
      </SettingsSection>

      <SettingsSection title={gt("In projects and notebooks")}>
        <div className="space-y-2 px-3 pb-3 sm:px-4">
          {factsQuery.error ? (
            <p className="text-xs text-destructive">{factsQuery.error}</p>
          ) : workGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              <T>
                No project or notebook memories yet. Facts learned inside a notebook or project stay
                scoped to it.
              </T>
            </p>
          ) : (
            workGroups.map((group) => {
              const key = group.projectId ?? "?";
              const isExpanded = expandedContainers.has(key);
              return (
                <div key={key} className="rounded-lg border border-border/60 bg-card/20">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted/40"
                    onClick={() => toggleContainer(key)}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {isExpanded ? (
                        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate">{group.title}</span>
                    </span>
                    <span className="shrink-0 text-xs font-normal text-muted-foreground">
                      {group.facts.length}
                    </span>
                  </button>
                  {isExpanded ? (
                    <div className="space-y-2 border-t border-border/60 p-3">
                      {group.facts.map((fact) => (
                        <MemoryFactRow
                          key={fact.factId}
                          fact={fact}
                          busy={deletingIds.has(fact.factId)}
                          onRemove={(factId) => {
                            void handleRemoveFact(factId);
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </SettingsSection>

      <SettingsSection title={gt("Clear memory")}>
        <SettingsRow
          title={gt("Forget everything")}
          description={gt("Permanently remove all saved personal, project, and notebook memories.")}
          control={
            <Button
              size="sm"
              variant="destructive"
              disabled={forgetting || facts.length === 0}
              onClick={() => setConfirmForgetOpen(true)}
            >
              <T>Forget everything</T>
            </Button>
          }
        />
      </SettingsSection>

      <AlertDialog open={confirmForgetOpen} onOpenChange={setConfirmForgetOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              <T>Forget all memories?</T>
            </AlertDialogTitle>
            <AlertDialogDescription>
              <T>
                This permanently deletes all saved memories across your personal profile, projects,
                and notebooks. This cannot be undone.
              </T>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" disabled={forgetting} />}>
              <T>Cancel</T>
            </AlertDialogClose>
            <Button
              variant="destructive"
              disabled={forgetting}
              onClick={() => {
                void handleForgetEverything();
              }}
            >
              <T>Forget everything</T>
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </SettingsPageContainer>
  );
}
