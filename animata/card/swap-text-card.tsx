import SwapText from "@/animata/text/swap-text";

interface FlipTextCardProps {
  initialText: string;
  finalText: string;
}

export default function SwapTextCard({ initialText, finalText }: FlipTextCardProps) {
  return (
    <div className="group/swap flex min-h-64 w-[420px] max-w-full flex-col justify-between rounded-xl bg-muted p-6 shadow-sm">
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
          className="-mb-7 hidden min-h-20 w-3/4 transition-all duration-200 group-hover/swap:mb-0 md:flex md:flex-col"
          initialTextClassName="text-lg leading-tight group-hover/swap:opacity-0 h-full duration-200 font-semibold text-foreground"
          finalTextClassName="text-[15px] h-full duration-200 font-normal text-muted-foreground"
        />
      </div>
    </div>
  );
}
