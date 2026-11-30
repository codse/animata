import type { Meta, StoryObj } from "@storybook/react";

import RisoPrint from "@/animata/image/riso-print";

const meta = {
  title: "Image/Riso Print",
  component: RisoPrint,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    misregistration: { control: { type: "range", min: 0, max: 8, step: 0.5 } },
    grain: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    screen: { control: "inline-radio", options: ["grain", "dots"] },
    size: { control: { type: "range", min: 3, max: 16, step: 1 } },
    seed: { control: { type: "number" } },
  },
} satisfies Meta<typeof RisoPrint>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmYirdHeh2gpyqy7jQxPHFqkLP1dHEgNXYwEG3DfUnLWv6?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Lemon and grapefruit printed in pink and blue spot inks",
    inks: ["#ff48b0", "#0078bf"],
    misregistration: 2,
    grain: 0.4,
    screen: "grain",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#f7f3ea]",
  },
};

const presets = [
  { name: "pink and blue", inks: ["#ff48b0", "#0078bf"] },
  { name: "teal and orange", inks: ["#00838a", "#ff6c2f"] },
  { name: "three inks", inks: ["#ffe800", "#ff48b0", "#0078bf"] },
] as const;

export const Presets: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(860px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {presets.map((preset) => (
        <figure key={preset.name} className="flex flex-col gap-2">
          <RisoPrint
            {...args}
            inks={preset.inks}
            alt={`Lemon and grapefruit printed in ${preset.name}`}
            className="aspect-[4/5] w-full rounded-md bg-[#f7f3ea]"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">{preset.name}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const DotScreen: Story = {
  args: {
    src,
    alt: "Lemon and grapefruit printed in teal and orange dot screens",
    inks: ["#00838a", "#ff6c2f"],
    screen: "dots",
    size: 6,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#f7f3ea]",
  },
};

export const OnBlack: Story = {
  args: {
    src,
    alt: "Lemon and grapefruit printed in fluorescent inks on black paper",
    inks: ["#ff48b0", "#00a95c"],
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#111111]",
  },
};
