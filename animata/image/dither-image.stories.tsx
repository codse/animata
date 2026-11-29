import type { Meta, StoryObj } from "@storybook/react";

import DitherImage from "@/animata/image/dither-image";

const meta = {
  title: "Image/Dither Image",
  component: DitherImage,
  parameters: {
    layout: "centered",
    variants: { arg: "matrix", labels: { 2: "2×2", 4: "4×4", 8: "8×8" } },
  },
  tags: ["autodocs"],
  argTypes: {
    matrix: { control: "inline-radio", options: [2, 4, 8] },
    size: { control: { type: "range", min: 1, max: 12, step: 1 } },
    contrast: { control: { type: "range", min: 0.5, max: 2.5, step: 0.05 } },
  },
} satisfies Meta<typeof DitherImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src =
  "https://images.unsplash.com/photo-1611816055460-618287c870bd?w=1000&q=80&auto=format&fit=crop";

export const Primary: Story = {
  args: {
    src,
    alt: "Curved glass building as a one-bit ordered dither",
    matrix: 4,
    size: 3,
    contrast: 1.15,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const Matrices: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(760px,92vw)] grid-cols-3 gap-3">
      {([2, 4, 8] as const).map((matrix) => (
        <figure key={matrix} className="flex flex-col gap-2">
          <DitherImage
            {...args}
            matrix={matrix}
            size={3}
            contrast={1.15}
            alt={`Curved glass building dithered with a ${matrix} by ${matrix} matrix`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">
            {matrix}×{matrix}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Phosphor: Story = {
  args: {
    src,
    alt: "Curved glass building dithered in green on black",
    matrix: 8,
    size: 4,
    contrast: 1.3,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#06140c] text-[#7dffb0]",
  },
};
