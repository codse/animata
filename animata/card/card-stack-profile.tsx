"use client";

import type { LucideIcon } from "lucide-react";
import { Heart, MessageCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import CardStack, {
  type CardStackItem,
  type CardStackLayerMotion,
} from "@/animata/card/card-stack";
import { CardStackMaskDefs } from "@/components/shapes/card-stack-mask-defs";
import { cn } from "@/lib/utils";

export const CARD_STACK_MASK_IDS = [
  "cardstack_mask_ellipse-1",
  "cardstack_mask_flower-14",
  "cardstack_mask_flower-1",
  "cardstack_mask_misc-5",
] as const;

export type CardStackProfileMaskId = (typeof CARD_STACK_MASK_IDS)[number];

export type CardStackProfileMediaAspect = "fill" | "square" | "4/5" | "3/4" | "16/10";

export interface CardStackProfileItem extends CardStackItem {
  image: string;
  title: string;
  tagline: string;
  counts?: {
    like: number;
    comment: number;
  };
  maskId: CardStackProfileMaskId;
}

const CARD_STACK_MASK_STYLE = {
  maskSize: "cover",
  maskPosition: "center",
  maskRepeat: "no-repeat",
} as const;

const MEDIA_ASPECT_CLASS: Record<Exclude<CardStackProfileMediaAspect, "fill">, string> = {
  square: "aspect-square",
  "4/5": "aspect-[4/5]",
  "3/4": "aspect-[3/4]",
  "16/10": "aspect-[16/10]",
};

export function CardStackProfileMasks({ className }: { className?: string }) {
  return <CardStackMaskDefs className={cn("pointer-events-none absolute", className)} />;
}

export function CardStackProfileLiveRegion({
  className,
  item,
}: {
  className?: string;
  item: CardStackProfileItem | undefined;
}) {
  return (
    <p className={cn("sr-only", className)} aria-live="polite" aria-atomic="true">
      {item ? `Showing ${item.title}, ${item.tagline}` : "No cards available"}
    </p>
  );
}

export function CardStackProfileHeader({ className, ...props }: ComponentProps<"header">) {
  return <header className={cn("flex items-center gap-3", className)} {...props} />;
}

export function CardStackProfileAvatar({
  src,
  className,
  ...props
}: ComponentProps<"div"> & { src: string }) {
  return (
    <div
      className={cn(
        "relative size-8 shrink-0 overflow-hidden rounded-full ring-2 ring-border",
        className,
      )}
      {...props}
    >
      <img
        src={src}
        alt=""
        aria-hidden
        width={32}
        height={32}
        decoding="async"
        className="size-full object-cover"
      />
    </div>
  );
}

export function CardStackProfileMeta({
  title,
  tagline,
  className,
  ...props
}: ComponentProps<"div"> & { title: string; tagline: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col items-start gap-0.5", className)} {...props}>
      <h3 className="truncate text-[15px] font-medium leading-tight text-foreground">{title}</h3>
      <p className="truncate text-[13px] leading-tight text-muted-foreground">{tagline}</p>
    </div>
  );
}

export function CardStackProfileMedia({
  src,
  alt,
  maskId,
  aspect = "square",
  className,
  style,
  ...props
}: Omit<ComponentProps<"img">, "src" | "alt"> & {
  src: string;
  alt: string;
  maskId: CardStackProfileMaskId;
  aspect?: CardStackProfileMediaAspect;
}) {
  const maskStyle = {
    ...CARD_STACK_MASK_STYLE,
    maskImage: `url(#${maskId})`,
    WebkitMaskImage: `url(#${maskId})`,
    WebkitMaskSize: CARD_STACK_MASK_STYLE.maskSize,
    WebkitMaskPosition: CARD_STACK_MASK_STYLE.maskPosition,
    WebkitMaskRepeat: CARD_STACK_MASK_STYLE.maskRepeat,
    ...style,
  };

  return (
    <figure
      className={cn(
        "mx-auto flex shrink-0 items-center justify-center overflow-hidden",
        aspect === "square" && "aspect-square w-full",
        aspect === "fill" && "min-h-0 w-full flex-1",
        aspect !== "square" && aspect !== "fill" && MEDIA_ASPECT_CLASS[aspect],
        className,
      )}
    >
      <img
        src={src}
        alt={alt}
        width={240}
        height={240}
        decoding="async"
        draggable={false}
        // The mask shapes are drawn on a 200px square, so a filled frame centers a 200px image.
        className={cn(
          "object-cover",
          aspect === "fill" ? "aspect-square h-full max-h-50 w-auto max-w-full" : "size-full",
        )}
        style={maskStyle}
        {...props}
      />
    </figure>
  );
}

export function CardStackProfileFooter({ className, ...props }: ComponentProps<"footer">) {
  return (
    <footer
      className={cn("flex items-center gap-3 text-[15px] tabular-nums text-foreground", className)}
      {...props}
    />
  );
}

export function CardStackProfileMetric({
  icon: Icon,
  label,
  value,
  className,
  ...props
}: ComponentProps<"span"> & { icon: LucideIcon; label: string; value: number | string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} {...props}>
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className="sr-only">{label}: </span>
      {value}
    </span>
  );
}

interface CardStackProfileCardProps {
  item: CardStackProfileItem;
  index: number;
  layer: CardStackLayerMotion;
  className?: string;
  footerTrailing?: ReactNode;
  showMetrics?: boolean;
}

/** Profile-style card for demos and Storybook — not part of the core stack API. */
export function CardStackProfileCard({
  item,
  index,
  layer,
  className,
  footerTrailing,
  showMetrics = true,
}: CardStackProfileCardProps) {
  return (
    <CardStack.Card
      layer={layer}
      stackIndex={index}
      className={cn(
        "mx-auto flex aspect-[3/4] w-72 flex-col justify-between gap-4 rounded-4xl [corner-shape:squircle] bg-linear-to-br from-pink-100 via-card to-card p-6 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]",
        "dark:from-pink-950",
        className,
      )}
    >
      <CardStackProfileHeader>
        <CardStackProfileAvatar src={item.image} />
        <CardStackProfileMeta title={item.title} tagline={item.tagline} />
      </CardStackProfileHeader>

      <CardStackProfileMedia
        src={item.image}
        alt={`Portrait of ${item.title}`}
        maskId={item.maskId}
        aspect="fill"
      />

      {showMetrics || footerTrailing ? (
        <CardStackProfileFooter>
          {showMetrics ? (
            <>
              <CardStackProfileMetric icon={Heart} label="Likes" value={item.counts?.like ?? 0} />
              <CardStackProfileMetric
                icon={MessageCircle}
                label="Comments"
                value={item.counts?.comment ?? 0}
                className="ms-1"
              />
            </>
          ) : null}
          {footerTrailing}
        </CardStackProfileFooter>
      ) : null}
    </CardStack.Card>
  );
}
