interface FlipTextCardProps {
  initialText: string;
  finalText: string;
}

/**
 * The title rests at the bottom of the card. On hover or focus it slides up out of view and the
 * description slides up into the same place.
 */
export default function SwapTextCard({ initialText, finalText }: FlipTextCardProps) {
  return (
    <div
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the card reveals its description on focus too
      tabIndex={0}
      className="group/swap flex h-64 w-[420px] max-w-full flex-col justify-between rounded-4xl [corner-shape:squircle] bg-muted p-6 outline-none shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] focus-visible:ring-2 focus-visible:ring-[#ffcc00] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]"
    >
      <h5 className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
        Animata
      </h5>
      {/* A fixed window at the foot of the card: the title slides up out of it as the description
          slides up into it. */}
      <div className="h-32 overflow-hidden">
        <div className="flex flex-col transition-[translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/swap:-translate-y-32 group-focus-visible/swap:-translate-y-32 motion-reduce:transition-none">
          <p className="flex h-32 shrink-0 items-end text-lg font-semibold leading-tight text-foreground">
            {initialText}
          </p>
          <p className="flex h-32 shrink-0 items-end text-[15px] leading-snug text-muted-foreground">
            {finalText}
          </p>
        </div>
      </div>
    </div>
  );
}
