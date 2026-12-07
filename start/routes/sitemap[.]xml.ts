import { createFileRoute } from "@tanstack/react-router";
import { siteSitemap } from "@/config/sitemap";

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Same entries as the Next build's sitemap, from config/sitemap.ts. */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const urls = siteSitemap()
          .map((entry) => {
            const parts = [`<loc>${escapeXml(entry.url)}</loc>`];
            if (entry.lastModified)
              parts.push(`<lastmod>${new Date(entry.lastModified).toISOString()}</lastmod>`);
            if (entry.changeFrequency)
              parts.push(`<changefreq>${entry.changeFrequency}</changefreq>`);
            if (entry.priority !== undefined) parts.push(`<priority>${entry.priority}</priority>`);
            return `<url>\n${parts.join("\n")}\n</url>`;
          })
          .join("\n");
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          { headers: { "content-type": "application/xml" } },
        );
      },
    },
  },
});
