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
      className="relative flex h-full flex-col items-start justify-between rounded-4xl [corner-shape:squircle] p-6"
      style={{
        backgroundImage: `url(${image})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {image && (
        <div className="absolute inset-0 rounded-4xl [corner-shape:squircle] bg-black/70" />
      )}

      <div className="relative z-10 flex flex-col gap-1">
        {category && <div className="text-[13px] text-white/80">{category}</div>}

        {title && <div className="text-lg font-semibold leading-tight text-red-300">{title}</div>}
      </div>
      {logo && (
        <img src={logo} alt={title} className="z-10 h-9 rounded-xl [corner-shape:squircle]" />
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

      <div className="z-1 absolute -right-4 bottom-0 flex h-48 w-14 -translate-x-10 transform items-start justify-start rounded-r-lg bg-green-600 pl-2 pt-2 text-[13px] font-semibold text-white transition-transform duration-300 ease-in-out backface-hidden group-hover/study:translate-x-0 group-hover/study:rotate-[5deg]">
        <div className="-rotate-90 whitespace-nowrap pb-16 pr-9">CLICK TO READ</div>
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
