import type { HtmlHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface PhotoBoothProps extends HtmlHTMLAttributes<HTMLDivElement> {
  collections: string[];
}
const PhotoBooth = ({ collections, className, ...props }: PhotoBoothProps) => {
  return (
    <div
      className="group/booth flex w-full max-w-3xl justify-center rounded-xl border bg-card p-6 shadow-sm"
      {...props}
    >
      <div className="grid min-w-full grid-cols-2 place-content-center place-items-center gap-4 sm:grid-cols-4">
        {collections.map((image, index) => (
          <div
            key={`alt_${index}`}
            className="relative h-[110px] w-[110px] transition-transform duration-700"
          >
            <img
              src={image}
              alt=""
              aria-hidden
              className={cn(
                "absolute inset-0 h-full w-full max-w-full rounded-lg object-cover transition-transform duration-500 hover:scale-125",
                className,
              )}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default PhotoBooth;
