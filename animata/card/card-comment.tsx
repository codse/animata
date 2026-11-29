interface CardCommentProps {
  commenter: string;
  replier: string;
}

export const CardComment = ({ commenter, replier }: CardCommentProps) => {
  return (
    <div className="storybook-fix group/comment w-[420px] max-w-full rounded-4xl [corner-shape:squircle] bg-card p-6 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
      <div className="relative flex h-40 flex-col space-y-4 overflow-hidden rounded-xl [corner-shape:squircle] bg-muted text-foreground shadow-sm hover:shadow-lg">
        <div className="h-fit p-4 transition-transform group-hover/comment:-translate-y-1/3">
          <h3 className="text-[15px] font-semibold">{commenter} commented</h3>
          <div className="my-2 h-3 w-full animate-pulse rounded-md bg-muted-foreground/30" />
          <div className="my-2 h-3 w-2/5 animate-pulse rounded-md bg-muted-foreground/30" />
        </div>

        <div className="w-full px-4 opacity-0 transition-all group-hover/comment:-translate-y-1/3 group-hover/comment:opacity-100">
          <div className="h-40 w-full rounded-md bg-green-500 p-4 dark:bg-green-600">
            <h3 className="text-[15px] font-semibold text-white">{replier} replied</h3>
            <div className="line my-2 h-3 w-full animate-pulse rounded-md bg-white/50" />
            <div className="line my-2 h-3 w-full animate-pulse rounded-md bg-white/50" />
            <div className="line2 my-2 h-3 w-2/5 animate-pulse rounded-md bg-white/50" />
          </div>
        </div>
      </div>
    </div>
  );
};
