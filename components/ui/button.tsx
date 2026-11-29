import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import RollText from "@/animata/text/roll-text"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full [font-family:var(--font-display,var(--app-ui-font))] text-[14px] leading-5 font-medium transition-[background-color,transform] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&:active:not(:focus-visible)]:scale-[0.97] motion-reduce:transition-none motion-reduce:[&:active:not(:focus-visible)]:scale-100 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--app-ui-button-fill)] text-primary-foreground hover:bg-[var(--app-ui-button-hover)] active:bg-[var(--app-ui-button-pressed)]",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "bg-[var(--app-ui-button-tone)] text-foreground hover:bg-[var(--app-ui-button-tone-hover)] active:bg-[var(--app-ui-button-tone-pressed)]",
        secondary:
          "bg-[var(--app-ui-button-tone)] text-foreground hover:bg-[var(--app-ui-button-tone-hover)] active:bg-[var(--app-ui-button-tone-pressed)]",
        ghost: "hover:bg-[var(--app-ui-button-tone)] active:bg-[var(--app-ui-button-tone-hover)]",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[var(--app-ui-button-height,32px)] px-4 py-0",
        sm: "h-[var(--app-ui-button-height,32px)] px-3",
        lg: "h-10 px-6 text-[15px]",
        icon: "size-[var(--app-ui-button-height,32px)]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

function ButtonLabel({ text }: { text: string }) {
  return (
    <RollText
      text={text}
      groupHover
      stagger="character"
      staggerMs={Math.min(22, 350 / text.length)}
      className="cursor-[inherit] [--roll-line-height:inherit]"
    />
  )
}

function textLabel(children: React.ReactNode) {
  const parts = React.Children.toArray(children)
  return parts.length === 1 && typeof parts[0] === "string" ? parts[0] : null
}

function Button({ className, variant, size, asChild = false, ref, children, ...props }: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  const Comp = asChild ? Slot : "button"
  const label = asChild || variant === "link" || size === "icon" ? null : textLabel(children)
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      data-roll-group={label ? "" : undefined}
      ref={ref}
      {...props}
    >
      {label ? <ButtonLabel text={label} /> : children}
    </Comp>
  )
}

export { Button, ButtonLabel, buttonVariants }
