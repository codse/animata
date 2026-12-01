import type React from "react";

interface CaseStudyCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  category?: string;
  image?: string;
  logo?: string;
  link?: string;
  type?: "content" | "simple-image";
}

const ContentCard: React.FC<CaseStudyCardProps> = ({ title, category, image, logo }) => {
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between bg-zinc-900 p-5"
      style={
        image
          ? {
              backgroundImage: `url(${image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {/* Darkens the photo toward the bottom, where the title sits. */}
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10" />

      <div className="relative z-10 flex items-center justify-between gap-3">
        {category && (
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
            {category}
          </span>
        )}
        {logo && (
          <img
            src={logo}
            alt=""
            className="size-8 rounded-lg object-cover [corner-shape:squircle] ring-1 ring-white/20"
          />
        )}
      </div>

      {title && (
        <div className="relative z-10 text-xl font-semibold leading-snug tracking-tight text-balance text-white">
          {title}
        </div>
      )}
    </div>
  );
};

const SimpleImageCard: React.FC<CaseStudyCardProps> = ({ image }) => {
  return (
    <div
      className="relative w-full rounded-4xl [corner-shape:squircle]"
      style={{
        backgroundImage: `url(${image})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    />
  );
};

const HoverRevealSlip = ({ show }: { show: React.ReactNode }) => {
  return (
    <div className="group/study relative aspect-[3/4] w-72 perspective-[1000px]">
      <div className="absolute inset-0 rounded-4xl [corner-shape:squircle] bg-muted shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]" />

      <div className="relative z-50 h-full w-full origin-left transition-transform duration-500 ease-out transform-3d group-hover/study:transform-[rotateY(-30deg)]">
        <div className="absolute flex h-full w-full overflow-hidden rounded-4xl [corner-shape:squircle] bg-card text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06] backface-hidden">
          {show}
        </div>
      </div>

      <div className="z-1 absolute -right-4 bottom-6 flex h-44 w-14 -translate-x-10 items-start justify-end rounded-r-2xl bg-[#ffcc00] pr-1.5 pt-3 text-[12px] font-semibold tracking-wide text-zinc-900 shadow-[0_8px_20px_-8px_rgb(0_0_0/0.35)] transition-transform duration-300 ease-in-out backface-hidden group-hover/study:translate-x-0 group-hover/study:rotate-[4deg]">
        <div className="flex items-center gap-1.5 whitespace-nowrap [writing-mode:vertical-rl]">
          READ THE STORY
          <span aria-hidden className="rotate-90">
            &rarr;
          </span>
        </div>
      </div>
    </div>
  );
};

export default function CaseStudyCard({
  title,
  category,
  link,
  image,
  logo,
  type,
}: CaseStudyCardProps) {
  return (
    <a href={link} className="block">
      <HoverRevealSlip
        show={
          type === "content" ? (
            <ContentCard title={title} category={category} image={image} logo={logo} />
          ) : (
            <SimpleImageCard image={image} title={title} />
          )
        }
      />
    </a>
  );
}
