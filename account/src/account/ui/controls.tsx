/** Buttons, links and fields shared by the account pages and the checkout page, so both hosts use
 * the same sizes. They are plain controls in place of the site's Button, whose rolling label needs
 * inline styles: the account host's policy blocks those, because it shows tokens. */
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

const pill = cn(
  "inline-flex h-12 cursor-pointer items-center justify-center rounded-full border-0 px-[22px] text-[17px] leading-[22px] font-semibold whitespace-nowrap no-underline",
  "transition-[background-color,color,scale] duration-150 active:scale-[0.97] motion-reduce:active:scale-100",
  "disabled:scale-100 disabled:cursor-default disabled:bg-muted disabled:text-muted-foreground",
  // A ring beside the label while the form is on its way. It stands still for reduced motion.
  "aria-busy:before:mr-2.5 aria-busy:before:size-4 aria-busy:before:shrink-0 aria-busy:before:animate-spin aria-busy:before:rounded-full aria-busy:before:border-2 aria-busy:before:border-current aria-busy:before:border-r-transparent aria-busy:before:content-[''] motion-reduce:before:animate-none",
  focusRing,
);
export const inkPill = cn(pill, "bg-foreground text-background hover:bg-foreground/85");
export const softPill = cn(
  pill,
  "bg-muted text-foreground hover:bg-[hsl(var(--shade-hover))] disabled:hover:bg-muted",
);
export const textLink = cn(
  "cursor-pointer rounded-[2px] border-0 bg-transparent p-0 text-foreground underline decoration-1 underline-offset-4 hover:text-muted-foreground disabled:cursor-default disabled:text-muted-foreground disabled:no-underline disabled:tabular-nums",
  focusRing,
);
export const field = cn(
  "h-12 w-full min-w-0 rounded-[12px] border-0 bg-muted px-4 text-[17px] leading-[22px] text-foreground placeholder:text-muted-foreground placeholder:opacity-100 [&:is(input):read-only]:text-muted-foreground aria-invalid:inset-ring-2 aria-invalid:inset-ring-destructive",
  focusRing,
);

/** A form's button. The page script disables it and shows `busy` while the form is sent. */
export function Submit({ busy, ...props }: ComponentProps<"button"> & { busy: string }) {
  return <button type="submit" data-busy={busy} {...props} />;
}
