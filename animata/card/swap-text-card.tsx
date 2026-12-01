interface FlipTextCardProps {
  initialText: string;
  finalText: string;
}

/**
 * The title rests at the bottom of the card. On hover or focus it lifts away and the
 * description rises into the same place.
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
      <div className="grid items-end *:[grid-area:1/1]">
        <p className="text-lg font-semibold leading-tight text-foreground transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/swap:-translate-y-3 group-hover/swap:opacity-0 group-focus-visible/swap:-translate-y-3 group-focus-visible/swap:opacity-0 motion-reduce:transition-none">
          {initialText}
        </p>
        <p className="translate-y-3 text-[15px] leading-snug text-muted-foreground opacity-0 transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/swap:translate-y-0 group-hover/swap:opacity-100 group-hover/swap:delay-100 group-focus-visible/swap:translate-y-0 group-focus-visible/swap:opacity-100 motion-reduce:transition-none">
          {finalText}
        </p>
      </div>
    </div>
  );
}
