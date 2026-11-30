import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({
  className,
  ...props
}) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-[2.5px] border-[var(--nb-border-color)] bg-input placeholder:text-muted-foreground flex field-sizing-content min-h-20 w-full rounded-xl px-3.5 py-2.5 text-base shadow-[2px_2px_0_var(--nb-shadow-color)] transition-[box-shadow,border-color] outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-[var(--nb-coral)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props} />
  );
}

export { Textarea }
