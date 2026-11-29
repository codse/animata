import type { Meta, StoryObj } from "@storybook/react";

import LightBurst from "@/animata/text/light-burst";

const meta = {
  title: "Text/Light Burst",
  component: LightBurst,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    spread: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    rays: { control: { type: "range", min: 4, max: 120, step: 1 } },
    aberration: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof LightBurst>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Animata",
    className:
      "h-[28rem] w-[min(960px,94vw)] rounded-lg bg-zinc-950 font-display text-7xl font-bold text-white sm:text-8xl",
  },
};

const looks = [
  { label: "Fine", text: "Fine", spread: 0.35, rays: 90, aberration: 0.25 },
  { label: "Broad", text: "Broad", spread: 0.9, rays: 12, aberration: 0.9 },
  { label: "Shade", text: "Shade", spread: 0.55, rays: 36, aberration: 0.4 },
] as const;

export const Variants: Story = {
  args: { text: "Burst" },
  render: () => (
    <div className="grid w-[min(960px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {looks.map((look) => (
        <LightBurst
          key={look.label}
          text={look.text}
          spread={look.spread}
          rays={look.rays}
          aberration={look.aberration}
          pointer={false}
          className={
            look.label === "Shade"
              ? "h-56 w-full rounded-lg bg-orange-50 font-display text-5xl font-bold text-orange-950"
              : "h-56 w-full rounded-lg bg-zinc-950 font-display text-5xl font-bold text-white"
          }
        />
      ))}
    </div>
  ),
};

const words = [
  "Arc",
  "Bolt",
  "Nova",
  "Pulse",
  "Glow",
  "Flare",
  "Dawn",
  "Ember",
  "Halo",
  "Spark",
  "Bloom",
  "Vivid",
];

export const ContactSheet: Story = {
  args: { text: "Arc" },
  render: () => (
    <div className="grid w-[min(960px,94vw)] grid-cols-2 gap-2 sm:grid-cols-4">
      {words.map((word, i) => (
        <LightBurst
          key={word}
          text={word}
          pointer={false}
          className={
            i % 2
              ? "h-28 w-full rounded-md bg-zinc-950 text-3xl font-bold text-white"
              : "h-28 w-full rounded-md bg-orange-50 text-3xl font-bold text-orange-950"
          }
        />
      ))}
    </div>
  ),
};

export const CustomColors: Story = {
  args: {
    text: "Sunrise",
    className:
      "h-[28rem] w-[min(960px,94vw)] rounded-lg bg-orange-50 font-display text-7xl font-bold text-orange-950 sm:text-8xl",
  },
};
