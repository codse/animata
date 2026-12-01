import SwapText from "@/animata/text/swap-text";

interface FlipTextCardProps {
  initialText: string;
  finalText: string;
}

export default function SwapTextCard({ initialText, finalText }: FlipTextCardProps) {
  return (
    <div className="group/swap flex min-h-64 w-[420px] max-w-full flex-col justify-between rounded-4xl [corner-shape:squircle] bg-muted p-6 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
      <h5 className="mb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
        Animata
      </h5>
      <div className="flex flex-col justify-between">
        <div className="md:hidden">
          <div className="text-lg font-semibold leading-tight text-foreground">{initialText}</div>
          <div className="mt-2 text-[15px] text-muted-foreground">{finalText}</div>
        </div>
        <SwapText
          initialText={initialText}
          finalText={finalText}
          disableClick
          className="-mb-7 hidden min-h-28 w-full transition-all duration-200 group-hover/swap:mb-0 md:flex md:flex-col"
          initialTextClassName="text-lg leading-tight group-hover/swap:opacity-0 h-full duration-200 font-semibold text-foreground"
          finalTextClassName="text-[15px] h-full duration-200 font-normal text-muted-foreground"
        />
      </div>
    </div>
  );
}
