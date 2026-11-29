import type { Meta, StoryObj } from "@storybook/react";

import HalftoneImage from "@/animata/image/halftone-image";

const meta = {
  title: "Image/Halftone Image",
  component: HalftoneImage,
  parameters: { layout: "centered", variants: { arg: "pattern" } },
  tags: ["autodocs"],
  argTypes: {
    pattern: { control: "inline-radio", options: ["dots", "lines", "waves", "cross"] },
    size: { control: { type: "range", min: 3, max: 24, step: 1 } },
    angle: { control: { type: "range", min: 0, max: 180, step: 1 } },
    contrast: { control: { type: "range", min: 0.5, max: 2.5, step: 0.05 } },
  },
} satisfies Meta<typeof HalftoneImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmSxHGeLuiXMzUSFM9hhVJToRXVeQCBEtno96zgAXB3uVN?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Twisted vase printed as a halftone dot screen",
    pattern: "dots",
    size: 7,
    contrast: 1.2,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const Screens: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(960px,92vw)] grid-cols-2 gap-3 md:grid-cols-4">
      {(["dots", "lines", "waves", "cross"] as const).map((pattern) => (
        <figure key={pattern} className="flex flex-col gap-2">
          <HalftoneImage
            {...args}
            pattern={pattern}
            size={6}
            contrast={1.2}
            alt={`Twisted vase as a ${pattern} halftone`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">{pattern}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Newsprint: Story = {
  args: {
    src,
    alt: "Twisted vase as a blue line screen on cream paper",
    pattern: "lines",
    size: 5,
    angle: 15,
    contrast: 1.3,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#f3ecdc] text-[#1d3a8a]",
  },
};
