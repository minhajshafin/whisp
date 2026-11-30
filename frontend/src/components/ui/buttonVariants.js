import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-[var(--nb-border-color)] font-display font-bold text-sm transition-[translate,box-shadow,background-color,color] duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--nb-mint)] text-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--nb-shadow-color)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--nb-shadow-color)]",
        destructive:
          "bg-[var(--nb-coral)] text-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--nb-shadow-color)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--nb-shadow-color)]",
        outline:
          "bg-card text-card-foreground shadow-[3px_3px_0_var(--nb-shadow-color)] hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--nb-shadow-color)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--nb-shadow-color)]",
        secondary:
          "bg-[var(--nb-butter)] text-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--nb-shadow-color)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--nb-shadow-color)]",
        sky:
          "bg-[var(--nb-sky)] text-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--nb-shadow-color)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--nb-shadow-color)]",
        ghost:
          "border-transparent shadow-none bg-transparent text-foreground hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-border-color)]",
        link: "border-transparent shadow-none text-foreground underline underline-offset-4 hover:text-[var(--nb-coral)]",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3.5",
        sm: "h-8 rounded-lg gap-1.5 px-3 text-xs has-[>svg]:px-2.5",
        lg: "h-12 rounded-2xl px-6 text-base has-[>svg]:px-5",
        icon: "size-9 rounded-xl",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
