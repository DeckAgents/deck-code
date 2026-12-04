import { useId, useState } from "react";
import { T, useGT } from "gt-react";

import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";

export interface NewNotebookDialogProps {
  readonly pending: boolean;
  readonly onCreate: (title: string) => void;
  readonly onOpenChange: (open: boolean) => void;
}

export function NewNotebookDialog({ pending, onCreate, onOpenChange }: NewNotebookDialogProps) {
  const gt = useGT();
  const id = useId();
  const [title, setTitle] = useState("");
  const trimmed = title.trim();
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed.length === 0 || pending) return;
            onCreate(trimmed);
          }}
        >
          <DialogHeader>
            <DialogTitle>{gt("New notebook")}</DialogTitle>
            <DialogDescription>
              <T>
                Notebooks keep their conversations and generated files together in your Documents
                folder.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Label htmlFor={id}>{gt("Notebook name")}</Label>
            <Input
              id={id}
              autoFocus
              value={title}
              maxLength={200}
              placeholder={gt("Research notes")}
              onChange={(event) => setTitle(event.target.value)}
            />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              <T>Cancel</T>
            </Button>
            <Button type="submit" disabled={pending || trimmed.length === 0}>
              {pending ? gt("Creating…") : gt("Create notebook")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
