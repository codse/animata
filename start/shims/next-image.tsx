import type { ImgHTMLAttributes } from "react";

type ImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | { src: string };
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  placeholder?: string;
  unoptimized?: boolean;
};

/** next/image as a plain img (the site already ships unoptimized images). */
export default function Image({
  src,
  fill,
  priority,
  quality,
  placeholder,
  unoptimized,
  style,
  ...props
}: ImageProps) {
  return (
    <img
      src={typeof src === "string" ? src : src.src}
      loading={priority ? "eager" : (props.loading ?? "lazy")}
      style={
        fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style
      }
      {...props}
      alt={props.alt ?? ""}
    />
  );
}
