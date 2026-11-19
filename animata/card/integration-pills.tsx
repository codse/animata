import { cn } from "@/lib/utils";

const brands = [
  {
    name: "Shopify",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "RSS",
    className: "bg-muted font-semibold",
    hoverClass:
      "group-hover/pills:border-blue-500 group-hover/pills:text-blue-500 group-hover/pills:bg-card",
  },
  {
    name: "Zapier",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "Slack",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "Webflow",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "Squarespace",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "Twitter",
    className: "bg-muted font-semibold",
    hoverClass:
      "group-hover/pills:border-green-500 group-hover/pills:text-green-500 group-hover/pills:bg-card",
  },
  {
    name: "TikTok",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "n8n",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "BuySellAds",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
  {
    name: "Mastodon",
    className: "bg-muted font-semibold",
    hoverClass:
      "group-hover/pills:border-purple-500 group-hover/pills:text-purple-500 group-hover/pills:bg-card",
  },
  {
    name: "Gumroad",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
];

export default function IntegrationPills() {
  return (
    <div className="group/pills flex w-[420px] max-w-full flex-wrap justify-center gap-2 rounded-xl border border-border bg-muted p-6 shadow-sm transition-colors duration-300 ease-in-out hover:bg-card">
      {brands.map((brand) => (
        <div
          key={brand.name}
          className={cn(
            "transform cursor-pointer rounded-full border border-border bg-card px-4 py-1.5 text-[15px] font-medium text-foreground transition-transform duration-300 ease-in-out",
            brand.className,
            brand.hoverClass,
          )}
        >
          {brand.name}
        </div>
      ))}
    </div>
  );
}
