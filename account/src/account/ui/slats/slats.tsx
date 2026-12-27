import type { CSSProperties } from "react";
import { type SiteMediaName, siteMedia } from "@/lib/site-media";
import "./slats.css";

/** Every Pro background, in page order. `included.tsx` lists them again with links. `focus` is the part of the picture, in percent from the left,
 * that a closed slat shows. */
export const slats = [
  {
    id: "aurora",
    name: "Aurora",
    description: "Ribbons of light across a night sky",
    focus: 60,
  },
  {
    id: "fin-ribbon",
    name: "Fin Ribbon",
    description: "A ribbon of glass fins along a wave",
    focus: 72,
  },
  {
    id: "horizon-glow",
    name: "Horizon Glow",
    description: "The lit edge of a planet rising into view",
    focus: 50,
  },
  {
    id: "lava-lake",
    name: "Lava Lake",
    description: "Molten edges under a cooling crust",
    focus: 7,
  },
  {
    id: "light-columns",
    name: "Light Columns",
    description: "Strips of light, each resting at its own place",
    focus: 72,
  },
  {
    id: "light-tunnel",
    name: "Light Tunnel",
    description: "Light lines running to a vanishing point",
    focus: 30,
  },
  {
    id: "mercury",
    name: "Mercury",
    description: "Beads that merge and split along the edges",
    focus: 86,
  },
  {
    id: "nebula",
    name: "Nebula",
    description: "A gas shell blown open by young stars",
    focus: 94,
  },
  {
    id: "oil-film",
    name: "Oil Film",
    description: "A petrol film on wet asphalt",
    focus: 7,
  },
  {
    id: "pill-meter",
    name: "Pill Meter",
    description: "A level meter in every row",
    focus: 68,
  },
  {
    id: "prism-light",
    name: "Prism Light",
    description: "Light through rolling glass, split into a spectrum",
    focus: 8,
  },
  {
    id: "rain-window",
    name: "Rain Window",
    description: "Spectrum light through a fogged window",
    focus: 8,
  },
  {
    id: "ray-burst",
    name: "Ray Burst",
    description: "Dashed rays flying toward the viewer",
    focus: 88,
  },
  {
    id: "reeded-glass",
    name: "Reeded Glass",
    description: "A round light behind a pane of reeded glass",
    focus: 50,
  },
  {
    id: "warp-grid",
    name: "Warp Grid",
    description: "A grid floor that stretches like a membrane",
    focus: 40,
  },
  {
    id: "warp-streaks",
    name: "Warp Streaks",
    description: "Streaks of light rushing past",
    focus: 8,
  },
];

const OPEN = "reeded-glass";
const first = slats.find((slat) => slat.id === OPEN);

/** One row with a slat per background. Radio buttons, so the arrow keys and taps work without a
 * script; the script adds hover and finger sliding. */
export function Slats() {
  return (
    <div data-slats="">
      <fieldset className="slats relative m-0 min-w-0 touch-pan-y border-0 p-0">
        <legend className="sr-only">Pro backgrounds</legend>
        {slats.map(({ id, name, description, focus }, index) => (
          <label
            key={id}
            className="slat absolute top-0 left-0 block h-full cursor-pointer bg-neutral-950"
            style={{ "--index": index, "--focus": focus / 100 } as CSSProperties}
          >
            <input
              type="radio"
              name="slat"
              value={id}
              defaultChecked={id === OPEN}
              data-caption={description}
              aria-label={`${name}: ${description}`}
              className="sr-only"
            />
            <img
              src={siteMedia(`account/slats/${id}.webp` as SiteMediaName)}
              alt=""
              width={720}
              height={576}
              decoding="async"
              draggable={false}
              className="block h-full w-full object-cover"
            />
          </label>
        ))}
      </fieldset>
      <p className="mt-3 min-h-10" aria-hidden="true" data-slat-caption="">
        <strong className="font-medium">{first?.name}</strong>{" "}
        <span className="text-muted-foreground">{first?.description}</span>
      </p>
    </div>
  );
}
