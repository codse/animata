import SwapText from "@/animata/text/swap-text";

interface FlipTextCardProps {
  initialText: string;
  finalText: string;
}

export default function SwapTextCard({ initialText, finalText }: FlipTextCardProps) {
  return (
    <div className="group/swap flex min-h-64 w-full flex-col justify-between rounded-xl bg-muted p-6 md:max-w-[500px]">
      <h5 className="mb-2 text-sm font-medium uppercase tracking-wide text-muted-foreground">
        Animata
      </h5>
      <div className="flex flex-col justify-between md:min-w-72">
        <div className="md:hidden">
          <div className="text-lg font-semibold text-foreground">{initialText}</div>
          <div className="text-sm font-medium text-muted-foreground">{finalText}</div>
        </div>
        <SwapText
          initialText={initialText}
          finalText={finalText}
          disableClick
          // Set min height so that all the text content fits
          // use -mb-7 to hide the extra space when not active
          className="-mb-7 hidden min-h-20 w-3/4 transition-all duration-200 group-hover/swap:mb-0 md:flex md:flex-col"
          initialTextClassName="text-lg group-hover/swap:opacity-0 h-full duration-200 font-semibold text-foreground"
          finalTextClassName="text-sm h-full duration-200 font-medium text-muted-foreground"
        />
      </div>
    </div>
  );
}
