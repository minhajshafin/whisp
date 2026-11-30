import * as React from "react"

import { cn } from "@/lib/utils"

function Input({
  className,
  type,
  ...props
}) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-[var(--nb-mint)] selection:text-[var(--nb-ink)] bg-input border-[2.5px] border-[var(--nb-border-color)] h-10 w-full min-w-0 rounded-xl px-3.5 py-1.5 text-base shadow-[2px_2px_0_var(--nb-shadow-color)] transition-[box-shadow,border-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:ring-[3px] focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "aria-invalid:border-[var(--nb-coral)]",
        className
      )}
      {...props} />
  );
}

export { Input }
