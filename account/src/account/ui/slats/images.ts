/** The component stills, served by the Worker under /slats/. Rename a file when its picture changes:
 * browsers keep them for a year. */
import aurora from "./aurora.webp";
import finRibbon from "./fin-ribbon.webp";
import horizonGlow from "./horizon-glow.webp";
import lavaLake from "./lava-lake.webp";
import lightColumns from "./light-columns.webp";
import lightTunnel from "./light-tunnel.webp";
import mercury from "./mercury.webp";
import nebula from "./nebula.webp";
import oilFilm from "./oil-film.webp";
import pillMeter from "./pill-meter.webp";
import prismLight from "./prism-light.webp";
import rainWindow from "./rain-window.webp";
import rayBurst from "./ray-burst.webp";
import reededGlass from "./reeded-glass.webp";
import warpGrid from "./warp-grid.webp";
import warpStreaks from "./warp-streaks.webp";

export const SLAT_IMAGES: Record<string, ArrayBuffer> = {
  "/slats/aurora.webp": aurora,
  "/slats/fin-ribbon.webp": finRibbon,
  "/slats/horizon-glow.webp": horizonGlow,
  "/slats/lava-lake.webp": lavaLake,
  "/slats/light-columns.webp": lightColumns,
  "/slats/light-tunnel.webp": lightTunnel,
  "/slats/mercury.webp": mercury,
  "/slats/nebula.webp": nebula,
  "/slats/oil-film.webp": oilFilm,
  "/slats/pill-meter.webp": pillMeter,
  "/slats/prism-light.webp": prismLight,
  "/slats/rain-window.webp": rainWindow,
  "/slats/ray-burst.webp": rayBurst,
  "/slats/reeded-glass.webp": reededGlass,
  "/slats/warp-grid.webp": warpGrid,
  "/slats/warp-streaks.webp": warpStreaks,
};
