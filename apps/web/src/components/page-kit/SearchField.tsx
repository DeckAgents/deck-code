import type { ComponentProps } from "react";

import { Input } from "../ui/input";

/** The Customize search input at its default size. */
export function SearchField(props: ComponentProps<typeof Input>) {
  return <Input size="default" {...props} />;
}
