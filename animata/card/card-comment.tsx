import { cn } from "@/lib/utils";

interface CardCommentProps {
  commenter: string;
  replier: string;
}

function Avatar({ name, className }: { name: string; className: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export const CardComment = ({ commenter, replier }: CardCommentProps) => {
  return (
    <div className="storybook-fix group/comment relative h-48 w-[420px] max-w-full overflow-hidden rounded-4xl [corner-shape:squircle] bg-card text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:bg-foreground/[0.06] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
      {/* The comment rises and dims to make room for the reply. */}
      <div className="p-6 transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/comment:-translate-y-full group-hover/comment:opacity-60">
        <div className="flex items-center gap-2.5">
          <Avatar name={commenter} className="bg-amber-200 text-amber-900" />
          <span className="text-[15px] font-semibold">{commenter.trim()} commented</span>
        </div>
        <div className="mt-3 h-2.5 w-full rounded-full bg-muted-foreground/20" />
        <div className="mt-2 h-2.5 w-2/5 rounded-full bg-muted-foreground/20" />
      </div>

      {/* The reply slides up from below the card's edge, its corners concentric with the card's. */}
      <div className="absolute inset-x-3 bottom-3 translate-y-[calc(100%+1rem)] rounded-[20px] [corner-shape:squircle] bg-violet-600 p-4 text-white transition-[translate] duration-500 ease-[cubic-bezier(0.22,1.2,0.36,1)] group-hover/comment:translate-y-0 dark:bg-violet-500">
        <div className="flex items-center gap-2.5">
          <Avatar name={replier} className="bg-white/20 text-white" />
          <span className="text-[15px] font-semibold">{replier.trim()} replied</span>
        </div>
        <div className="mt-3 h-2.5 w-full rounded-full bg-white/40" />
        <div className="mt-2 h-2.5 w-3/5 rounded-full bg-white/40" />
      </div>
    </div>
  );
};
