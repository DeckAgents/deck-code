import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { BookOpenIcon } from "lucide-react";
import { useId, useState } from "react";
import { T, useGT } from "gt-react";

import { Button } from "../../components/ui/button";
import { Dialog, DialogPortal } from "../../components/ui/dialog";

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
  const insetContainer =
    typeof document === "undefined"
      ? null
      : document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]');

  return (
    <Dialog open modal={false} onOpenChange={onOpenChange}>
      <DialogPortal container={insetContainer}>
        <DialogPrimitive.Popup
          aria-label={gt("New notebook")}
          className={
            insetContainer !== null
              ? "absolute inset-0 z-20 flex items-center justify-center bg-background p-6 outline-none"
              : "fixed inset-0 z-20 flex items-center justify-center bg-background p-6 outline-none"
          }
        >
          <form
            className="mx-auto w-full max-w-xl"
            onSubmit={(event) => {
              event.preventDefault();
              if (trimmed.length === 0 || pending) return;
              onCreate(trimmed);
            }}
          >
            <BookOpenIcon className="size-6 text-foreground" aria-hidden="true" />
            <label
              htmlFor={id}
              className="mt-4 block text-lg font-medium tracking-tight text-foreground"
            >
              <T>What are you working on?</T>
            </label>
            <input
              id={id}
              autoFocus
              type="text"
              value={title}
              maxLength={200}
              placeholder={gt("Weekly meal prep")}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-2 w-full border-0 bg-transparent text-3xl font-normal tracking-tight text-foreground placeholder:text-muted-foreground/45 focus:outline-none sm:text-4xl"
            />
            <div className="mt-6 flex items-center gap-2">
              <Button type="submit" size="sm" disabled={pending || trimmed.length === 0}>
                {pending ? gt("Creating…") : gt("Create notebook")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                <T>Cancel</T>
              </Button>
            </div>
          </form>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
