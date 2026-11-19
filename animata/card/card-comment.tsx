interface CardCommentProps {
  commenter: string;
  replier: string;
}

export const CardComment = ({ commenter, replier }: CardCommentProps) => {
  return (
    <div className="storybook-fix group/comment mx-auto h-48 w-full max-w-md rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
      <div className="relative flex h-40 flex-col space-y-4 overflow-hidden rounded-lg bg-muted text-foreground shadow-sm hover:shadow-lg">
        <div className="h-fit p-4 transition-transform group-hover/comment:-translate-y-1/3">
          <h3 className="text-sm font-semibold">{commenter} commented</h3>
          <div className="my-2 h-3 w-full animate-pulse rounded-md bg-muted-foreground/30" />
          <div className="my-2 h-3 w-2/5 animate-pulse rounded-md bg-muted-foreground/30" />
        </div>

        <div className="w-full px-4 opacity-0 transition-all group-hover/comment:-translate-y-1/3 group-hover/comment:opacity-100">
          <div className="h-40 w-full rounded-md bg-green-500 p-4 dark:bg-green-600">
            <h3 className="text-sm font-semibold text-white">{replier} replied</h3>
            <div className="line my-2 h-3 w-full animate-pulse rounded-md bg-white/50" />
            <div className="line my-2 h-3 w-full animate-pulse rounded-md bg-white/50" />
            <div className="line2 my-2 h-3 w-2/5 animate-pulse rounded-md bg-white/50" />
          </div>
        </div>
      </div>
    </div>
  );
};
