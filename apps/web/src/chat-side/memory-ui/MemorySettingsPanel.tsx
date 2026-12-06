import type { EnvironmentId, MemoryFactId, MemoryFactView } from "@deckcode/contracts";
import { ChevronDownIcon, ChevronRightIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react";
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
  filterMemoryFacts,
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

const SEARCH_THRESHOLD = 6;
const AUTO_EXPAND_GROUP_LIMIT = 3;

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
      className="group flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4"
      data-memory-fact-id={fact.factId}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm leading-snug text-foreground break-words">{displayText}</p>
        <p className="text-xs text-muted-foreground">{provenance}</p>
      </div>
      <Button
        size="icon-xs"
        variant="ghost-destructive"
        disabled={busy}
        aria-label={gt("Remove memory")}
        className="shrink-0"
        onClick={() => onRemove(fact.factId)}
      >
        <Trash2Icon />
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
  const [toggledContainers, setToggledContainers] = useState<ReadonlySet<string>>(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");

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
  const filteredFacts = filterMemoryFacts(facts, searchQuery);
  const personal = personalMemoryFacts(filteredFacts);
  const workGroups = groupWorkMemoryFacts(filteredFacts);
  const isSearching = searchQuery.trim().length > 0;
  const defaultExpanded = workGroups.length <= AUTO_EXPAND_GROUP_LIMIT;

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
      setSearchQuery("");
      factsQuery.refresh();
    } finally {
      setForgetting(false);
    }
  };

  const toggleContainer = (key: string) => {
    setToggledContainers((prev) => {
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
          description={gt("Automatically save helpful details from your chats and notebooks.")}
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

      <SettingsSection
        title={gt("Saved memories")}
        headerAction={
          facts.length > 0 ? (
            <Button
              size="xs"
              variant="ghost-destructive"
              disabled={forgetting}
              onClick={() => setConfirmForgetOpen(true)}
            >
              <T>Clear all</T>
            </Button>
          ) : null
        }
      >
        {facts.length >= SEARCH_THRESHOLD ? (
          <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
            <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={gt("Filter memories…")}
              aria-label={gt("Filter memories")}
              className="h-6 w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-placeholder [&::-webkit-search-cancel-button]:appearance-none"
            />
            {isSearching ? (
              <Button
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt("Clear filter")}
                onClick={() => setSearchQuery("")}
              >
                <XIcon />
              </Button>
            ) : null}
          </div>
        ) : null}

        {factsQuery.error ? (
          <p className="px-3 py-3 text-xs text-destructive sm:px-4">{factsQuery.error}</p>
        ) : facts.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground sm:px-4">
            <T>
              No saved memories yet. Helpful details from your chats and notebooks will appear here.
            </T>
          </p>
        ) : filteredFacts.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground sm:px-4">
            <T>No matching memories.</T>
          </p>
        ) : (
          <>
            {personal.length > 0 ? (
              <div>
                {workGroups.length > 0 ? (
                  <div className="flex items-center justify-between border-b border-border/50 bg-muted/20 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:px-4">
                    <span>
                      <T>About you</T>
                    </span>
                    <span>{personal.length}</span>
                  </div>
                ) : null}
                <div className="divide-y divide-border/50">
                  {personal.map((fact) => (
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
              </div>
            ) : null}

            {workGroups.map((group) => {
              const key = group.projectId ?? "?";
              const isExpanded =
                isSearching || (toggledContainers.has(key) ? !defaultExpanded : defaultExpanded);
              return (
                <div key={key}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-2 bg-muted/20 px-3 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground sm:px-4"
                    onClick={() => toggleContainer(key)}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {isExpanded ? (
                        <ChevronDownIcon className="size-3.5 shrink-0" />
                      ) : (
                        <ChevronRightIcon className="size-3.5 shrink-0" />
                      )}
                      <span className="truncate text-foreground/90">{group.title}</span>
                    </span>
                    <span className="shrink-0">{group.facts.length}</span>
                  </button>
                  {isExpanded ? (
                    <div className="divide-y divide-border/50 border-t border-border/50">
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
            })}
          </>
        )}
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
