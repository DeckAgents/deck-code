import type {
  EnvironmentId,
  SkillImportPreviewResult,
  SkillScope,
  SkillSummary,
} from "@deckcode/contracts";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import {
  BotIcon,
  EllipsisIcon,
  FileTextIcon,
  FolderGit2Icon,
  GlobeIcon,
  LinkIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  WrenchIcon,
} from "lucide-react";
import { useState } from "react";

import { customizeAtoms, unwrapCommandResult } from "../../state/customize";
import { useProjects } from "../../state/entities";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "../ui/menu";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Spinner } from "../ui/spinner";
import { Switch } from "../ui/switch";
import { Textarea } from "../ui/textarea";

const SCOPE_ORDER: ReadonlyArray<SkillScope> = ["global", "project", "builtin"];

function getScopeMeta(
  gt: ReturnType<typeof useGT>,
  scope: SkillScope,
): { readonly label: string; readonly subtitle: string } {
  switch (scope) {
    case "global":
      return {
        label: gt("Global Skills"),
        subtitle: gt("Available across all workspaces from ~/.agents/skills and ~/.claude/skills."),
      };
    case "project":
      return {
        label: gt("Project Skills"),
        subtitle: gt("Scoped to the current repository under .agents/skills."),
      };
    case "builtin":
      return {
        label: gt("Built-in Skills"),
        subtitle: gt("Pre-installed Deck Code capabilities."),
      };
  }
}

function SkillScopeIcon({ scope }: { readonly scope: SkillScope }) {
  if (scope === "global") return <GlobeIcon className="size-7 shrink-0 text-muted-foreground" />;
  if (scope === "project")
    return <FolderGit2Icon className="size-7 shrink-0 text-muted-foreground" />;
  return <WrenchIcon className="size-7 shrink-0 text-muted-foreground" />;
}

function SkillRow({
  skill,
  onToggle,
  onEdit,
  onDelete,
}: {
  readonly skill: SkillSummary;
  readonly onToggle: (skill: SkillSummary, enabled: boolean) => void;
  readonly onEdit: (skill: SkillSummary) => void;
  readonly onDelete: (skill: SkillSummary) => void;
}) {
  const gt = useGT();

  return (
    <div className="group flex items-center justify-between gap-3.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/35">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <SkillScopeIcon scope={skill.scope} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-medium text-foreground text-sm">{skill.name}</span>
            <Badge size="sm" variant="outline">
              <span className="capitalize">{skill.source}</span>
            </Badge>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    aria-label={gt("Manage {name}", { name: skill.name })}
                    size="icon-xs"
                    variant="ghost"
                  />
                }
              >
                <EllipsisIcon className="size-4" />
              </MenuTrigger>
              <MenuPopup align="start">
                <MenuItem onClick={() => onEdit(skill)}>
                  <PencilIcon className="size-3.5" />
                  <span>
                    <T>Edit SKILL.md</T>
                  </span>
                </MenuItem>
                {skill.scope !== "builtin" ? (
                  <>
                    <MenuSeparator />
                    <MenuItem variant="destructive" onClick={() => onDelete(skill)}>
                      <Trash2Icon className="size-3.5" />
                      <span>
                        <T>Delete</T>
                      </span>
                    </MenuItem>
                  </>
                ) : null}
              </MenuPopup>
            </Menu>
          </div>
          <p className="truncate text-muted-foreground text-xs">
            {skill.description || gt("No description provided.")}
          </p>
        </div>
      </div>

      <Switch
        aria-label={gt("Toggle {name}", { name: skill.name })}
        checked={skill.enabled}
        size="sm"
        onCheckedChange={(checked) => onToggle(skill, checked)}
      />
    </div>
  );
}

export function SkillsTab({
  environmentId,
  searchQuery,
}: {
  readonly environmentId: EnvironmentId;
  readonly searchQuery: string;
}) {
  const gt = useGT();
  const navigate = useNavigate();
  const projects = useProjects().filter((p) => p.environmentId === environmentId);
  const activeProjectPath = projects[0]?.workspaceRoot;

  const query = useEnvironmentQuery(
    customizeAtoms.skillsList({
      environmentId,
      input: activeProjectPath ? { projectPath: activeProjectPath } : {},
    }),
  );

  const readCmd = useAtomCommand(customizeAtoms.readSkill, { label: "read skill" });
  const createCmd = useAtomCommand(customizeAtoms.createSkill, { label: "create skill" });
  const updateCmd = useAtomCommand(customizeAtoms.updateSkill, { label: "update skill" });
  const toggleCmd = useAtomCommand(customizeAtoms.toggleSkill, { label: "toggle skill" });
  const importCmd = useAtomCommand(customizeAtoms.importSkill, { label: "import skill" });
  const deleteCmd = useAtomCommand(customizeAtoms.deleteSkill, { label: "delete skill" });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillName, setSkillName] = useState("");
  const [skillDescription, setSkillDescription] = useState("");
  const [skillScope, setSkillScope] = useState<"global" | "project">("global");
  const [skillBody, setSkillBody] = useState("");
  const [saving, setSaving] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importScope, setImportScope] = useState<"global" | "project">("global");
  const [importPreview, setImportPreview] = useState<SkillImportPreviewResult | null>(null);
  const [importing, setImporting] = useState(false);

  const skills = query.data?.skills ?? [];

  const needle = searchQuery.trim().toLowerCase();
  const filteredSkills = skills.filter((skill) => {
    if (!needle) return true;
    return (
      skill.name.toLowerCase().includes(needle) ||
      skill.description.toLowerCase().includes(needle)
    );
  });

  const groupedSections = SCOPE_ORDER.map((scope) => ({
    scope,
    items: filteredSkills.filter((skill) => skill.scope === scope),
  })).filter((section) => section.items.length > 0);

  const openCreateManual = () => {
    setEditingSkillId(null);
    setSkillName("");
    setSkillDescription("");
    setSkillScope("global");
    setSkillBody("# Instructions\n\nDescribe step-by-step how the agent should perform this skill.");
    setEditorOpen(true);
  };

  const openEditSkill = async (skill: SkillSummary) => {
    setErrorMessage(null);
    const res = unwrapCommandResult(
      await readCmd({
        environmentId,
        input: {
          skillId: skill.id,
          ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
        },
      }),
    );
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    const detail = res.value;
    setEditingSkillId(detail.id);
    setSkillName(detail.name);
    setSkillDescription(detail.description);
    setSkillScope(detail.scope === "project" ? "project" : "global");
    setSkillBody(detail.body);
    setEditorOpen(true);
  };

  const handleSaveSkill = async () => {
    if (!skillName.trim()) return;
    setSaving(true);
    setErrorMessage(null);
    const res = unwrapCommandResult(
      editingSkillId
        ? await updateCmd({
            environmentId,
            input: {
              skillId: editingSkillId,
              name: skillName.trim(),
              description: skillDescription.trim(),
              body: skillBody,
              ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
            },
          })
        : await createCmd({
            environmentId,
            input: {
              name: skillName.trim(),
              description: skillDescription.trim(),
              scope: skillScope,
              body: skillBody,
              ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
            },
          }),
    );
    setSaving(false);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    setEditorOpen(false);
  };

  const handleCreateWithAgent = () => {
    const prompt =
      "Help me create a new reusable Deck Code skill. Ask me 2-3 quick questions about what workflow I want to automate, which connected apps it should use, and whether it should be global or project-scoped, then use skills_create to save it.";
    void navigate({
      href: `/new?prompt=${encodeURIComponent(prompt)}`,
    });
  };

  const handlePreviewImport = async () => {
    if (!importUrl.trim()) return;
    setImporting(true);
    setErrorMessage(null);
    const res = unwrapCommandResult(
      await importCmd({
        environmentId,
        input: {
          url: importUrl.trim(),
          scope: importScope,
          confirm: false,
          ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
        },
      }),
    );
    setImporting(false);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    setImportPreview(res.value);
  };

  const handleConfirmImport = async () => {
    if (!importUrl.trim()) return;
    setImporting(true);
    setErrorMessage(null);
    const res = unwrapCommandResult(
      await importCmd({
        environmentId,
        input: {
          url: importUrl.trim(),
          scope: importScope,
          confirm: true,
          ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
        },
      }),
    );
    setImporting(false);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    setImportOpen(false);
    setImportUrl("");
    setImportPreview(null);
  };

  const handleToggle = async (skill: SkillSummary, enabled: boolean) => {
    setErrorMessage(null);
    const res = unwrapCommandResult(
      await toggleCmd({ environmentId, input: { skillId: skill.id, enabled } }),
    );
    if (!res.ok) setErrorMessage(res.message);
  };

  const handleDelete = async (skill: SkillSummary) => {
    setErrorMessage(null);
    const res = unwrapCommandResult(
      await deleteCmd({
        environmentId,
        input: {
          skillId: skill.id,
          ...(activeProjectPath ? { projectPath: activeProjectPath } : {}),
        },
      }),
    );
    if (!res.ok) setErrorMessage(res.message);
  };

  return (
    <div className="flex flex-col gap-6">
      {errorMessage ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive text-xs">
          {errorMessage}
        </div>
      ) : null}

      {needle.length === 0 ? (
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border/80 bg-card/60 md:grid-cols-12">
          <div className="customize-hero-backdrop relative flex min-h-48 items-center justify-center overflow-hidden p-6 md:col-span-6">
            <div className="flex items-center gap-4">
              <button
                aria-label={gt("Create with Agent")}
                className="flex size-14 -rotate-6 translate-y-1 items-center justify-center rounded-2xl border border-primary bg-background/85 p-3 shadow-lg ring-2 ring-primary/40 backdrop-blur-sm transition-transform hover:scale-105"
                type="button"
                onClick={handleCreateWithAgent}
              >
                <BotIcon className="size-7 text-foreground" />
              </button>
              <button
                aria-label={gt("Create Manually")}
                className="flex size-14 rotate-3 -translate-y-2 items-center justify-center rounded-2xl border border-border/60 bg-background/85 p-3 opacity-85 shadow-lg backdrop-blur-sm transition-transform hover:scale-105 hover:opacity-100"
                type="button"
                onClick={openCreateManual}
              >
                <FileTextIcon className="size-7 text-foreground" />
              </button>
              <button
                aria-label={gt("Import from GitHub / URL")}
                className="flex size-14 -rotate-3 translate-y-2 items-center justify-center rounded-2xl border border-border/60 bg-background/85 p-3 opacity-85 shadow-lg backdrop-blur-sm transition-transform hover:scale-105 hover:opacity-100"
                type="button"
                onClick={() => {
                  setImportPreview(null);
                  setImportOpen(true);
                }}
              >
                <LinkIcon className="size-7 text-foreground" />
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-3 p-6 md:col-span-6">
            <div className="text-xs font-medium text-muted-foreground">
              <T>Skill Studio</T>
            </div>
            <div className="text-xl font-semibold tracking-tight text-foreground">
              <T>Build & Install Skills</T>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <T>
                Teach your agents repeatable workflows with SKILL.md playbooks, or import skills directly from GitHub.
              </T>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={handleCreateWithAgent}>
                <BotIcon className="size-3.5" />
                <span>
                  <T>Create with Agent</T>
                </span>
              </Button>
              <Menu>
                <MenuTrigger
                  render={
                    <Button size="sm" variant="secondary">
                      <PlusIcon className="size-3.5" />
                      <span>
                        <T>Add Skill</T>
                      </span>
                    </Button>
                  }
                />
                <MenuPopup align="start">
                  <MenuItem onClick={openCreateManual}>
                    <FileTextIcon className="size-3.5" />
                    <span>
                      <T>Create Manually</T>
                    </span>
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      setImportPreview(null);
                      setImportOpen(true);
                    }}
                  >
                    <LinkIcon className="size-3.5" />
                    <span>
                      <T>Import from GitHub / URL</T>
                    </span>
                  </MenuItem>
                </MenuPopup>
              </Menu>
            </div>
          </div>
        </div>
      ) : null}

      {query.isPending && skills.length === 0 ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          <Spinner className="mr-2 size-4" />
          <span>
            <T>Scanning installed skills...</T>
          </span>
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center">
          <div className="text-muted-foreground text-sm">
            <T>No skills found.</T>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleCreateWithAgent}>
              <BotIcon className="size-3.5" />
              <span>
                <T>Create with Agent</T>
              </span>
            </Button>
            <Button size="sm" variant="outline" onClick={openCreateManual}>
              <span>
                <T>Create Manually</T>
              </span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {groupedSections.map((section) => {
            const meta = getScopeMeta(gt, section.scope);
            return (
              <section key={section.scope} className="flex flex-col gap-3">
                <h2 className="font-semibold text-base tracking-tight text-foreground">
                  {meta.label}
                </h2>

                <div className="grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2">
                  {section.items.map((skill) => (
                    <SkillRow
                      key={skill.id}
                      skill={skill}
                      onDelete={handleDelete}
                      onEdit={openEditSkill}
                      onToggle={handleToggle}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSkillId ? <T>Edit Skill</T> : <T>Create Skill</T>}</DialogTitle>
            <DialogDescription>
              <T>
                Skills are saved as standard SKILL.md folders and automatically available to agents.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="skill-name">
                    <T>Name</T>
                  </Label>
                  <Input
                    id="skill-name"
                    placeholder={gt("e.g. morning-inbox-triage")}
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                  />
                </div>
                {!editingSkillId ? (
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      <T>Scope</T>
                    </Label>
                    <Select
                      value={skillScope}
                      onValueChange={(value) => {
                        if (value === "global" || value === "project") setSkillScope(value);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectPopup>
                        <SelectItem value="global">
                          <T>Global (~/.agents/skills)</T>
                        </SelectItem>
                        <SelectItem disabled={!activeProjectPath} value="project">
                          <T>Current Project (.agents/skills)</T>
                        </SelectItem>
                      </SelectPopup>
                    </Select>
                  </div>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="skill-desc">
                  <T>Description (when the agent should use it)</T>
                </Label>
                <Input
                  id="skill-desc"
                  placeholder={gt("Summarize unread Gmail threads and create Linear tasks...")}
                  value={skillDescription}
                  onChange={(e) => setSkillDescription(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="skill-body">
                  <T>Instructions (SKILL.md body)</T>
                </Label>
                <Textarea
                  id="skill-body"
                  rows={12}
                  value={skillBody}
                  onChange={(e) => setSkillBody(e.target.value)}
                />
              </div>
            </div>
          </DialogPanel>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              <T>Cancel</T>
            </Button>
            <Button disabled={saving || !skillName.trim()} onClick={handleSaveSkill}>
              {saving ? <T>Saving...</T> : <T>Save Skill</T>}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogPopup className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              <T>Import Skill from GitHub / URL</T>
            </DialogTitle>
            <DialogDescription>
              <T>
                Paste a GitHub repo, folder URL, or direct link to a SKILL.md file to preview before installing.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="skill-import-url">
                  <T>Skill URL</T>
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="skill-import-url"
                    placeholder="https://github.com/owner/repo/tree/main/skills/my-skill"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                  />
                  <Button
                    disabled={importing || !importUrl.trim()}
                    variant="outline"
                    onClick={handlePreviewImport}
                  >
                    {importing ? <T>Loading...</T> : <T>Preview</T>}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>
                  <T>Install Scope</T>
                </Label>
                <Select
                  value={importScope}
                  onValueChange={(value) => {
                    if (value === "global" || value === "project") setImportScope(value);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectPopup>
                    <SelectItem value="global">
                      <T>Global (~/.agents/skills)</T>
                    </SelectItem>
                    <SelectItem disabled={!activeProjectPath} value="project">
                      <T>Current Project (.agents/skills)</T>
                    </SelectItem>
                  </SelectPopup>
                </Select>
              </div>
              {importPreview ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="font-medium text-sm">{importPreview.name}</div>
                  {importPreview.description ? (
                    <p className="mt-0.5 text-muted-foreground text-xs">
                      {importPreview.description}
                    </p>
                  ) : null}
                  <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded bg-background/80 p-2 font-mono text-2xs">
                    {importPreview.rawContent}
                  </pre>
                </div>
              ) : null}
            </div>
          </DialogPanel>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              <T>Cancel</T>
            </Button>
            <Button disabled={importing || !importPreview} onClick={handleConfirmImport}>
              {importing ? <T>Installing...</T> : <T>Install Skill</T>}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
