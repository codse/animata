import { Dribbble, Facebook, Linkedin, X } from "lucide-react";

import { cn } from "@/lib/utils";

export default function Profile({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "group/profile flex size-52 flex-col items-center justify-center rounded-4xl [corner-shape:squircle] bg-cyan-200 p-4 font-sans shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] transition-shadow duration-300 hover:shadow-black/25 dark:bg-cyan-950",
        className,
      )}
    >
      <img
        alt=""
        src="https://sm.ign.com/ign_nordic/cover/a/avatar-gen/avatar-generations_prsz.jpg"
        className="size-16 rounded-full duration-300 ease-in-out hover:scale-125"
      />
      <div className="mt-3 flex flex-col items-center justify-center text-center">
        <p className="text-[15px] font-semibold leading-none text-foreground">Avatar Aang</p>
        <p className="mt-1 text-[13px] leading-none text-muted-foreground">The last air bender</p>
      </div>
      <div className="mt-3 flex w-full flex-row justify-evenly rounded-full bg-background/70 p-2 text-foreground dark:bg-background/25">
        <a href="https://x.com/?lang=en&mx=2" target="_blank" rel="noopener noreferrer">
          <X size={18} className="transition-transform duration-300 hover:scale-110" />
        </a>
        <a href="https://linkedin.com/" target="_blank" rel="noopener noreferrer">
          <Linkedin size={16} className="transition-transform duration-300 hover:scale-110" />
        </a>
        <a href="https://dribbble.com/" target="_blank" rel="noopener noreferrer">
          <Dribbble size={16} className="transition-transform duration-300 hover:scale-110" />
        </a>
        <a href="https://facebook.com/" target="_blank" rel="noopener noreferrer">
          <Facebook size={16} className="duration-300 hover:scale-110" />
        </a>
      </div>
    </div>
  );
}
