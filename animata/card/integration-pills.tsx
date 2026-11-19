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
      "group-hover/pills:border-blue-500 group-hover/pills:text-blue-500 group-hover/pills:bg-card group-hover/pills:border-2",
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
      "group-hover/pills:border-green-500 group-hover/pills:text-green-500 group-hover/pills:bg-card group-hover/pills:border-2",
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
      "group-hover/pills:border-purple-500 group-hover/pills:text-purple-500 group-hover/pills:bg-card group-hover/pills:border-2",
  },
  {
    name: "Gumroad",
    className: "bg-muted",
    hoverClass: "group-hover/pills:scale-75 group-hover/pills:text-muted-foreground",
  },
];

export default function IntegrationPills() {
  return (
    <div className="flex justify-center py-8">
      {/* Rectangular box around all cards */}
      <div className="group/pills flex w-full max-w-lg flex-wrap justify-center rounded-xl border-2 border-border bg-muted px-2 py-6 shadow-sm transition-all duration-300 ease-in-out hover:bg-card">
        {brands.map((brand, index) => (
          <div
            key={index}
            className={cn(
              "m-1 transform cursor-pointer rounded-full border-2 border-border bg-card px-6 py-2 text-xl text-foreground transition-transform duration-300 ease-in-out",
              brand.className,
              brand.hoverClass,
            )}
          >
            {brand.name}
          </div>
        ))}
      </div>
    </div>
  );
}
