import type { Meta, StoryObj } from "@storybook/react";

import ScatterImage from "@/animata/image/scatter-image";

const meta = {
  title: "Image/Scatter Image",
  component: ScatterImage,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    gap: { control: { type: "range", min: 2, max: 16, step: 1 } },
    radius: { control: { type: "range", min: 20, max: 200, step: 5 } },
    force: { control: { type: "range", min: 0, max: 3, step: 0.1 } },
    spring: { control: { type: "range", min: 0.01, max: 0.5, step: 0.01 } },
    shape: { control: "inline-radio", options: ["square", "round"] },
  },
} satisfies Meta<typeof ScatterImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmPuBrbMqp5wiT151etzqKNiDgnsTykWsto7BNuezwsp4Q?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Young woman in a cap against pink and yellow, built from small squares",
    gap: 4,
    radius: 80,
    force: 1,
    spring: 0.08,
    shape: "square",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

const variants = [
  { label: "fine squares", gap: 3, shape: "square" },
  { label: "round dots", gap: 6, shape: "round" },
  { label: "coarse squares", gap: 10, shape: "square" },
] as const;

export const Variants: Story = {
  args: { src, alt: "" },
  render: (args) => (
    <div className="grid w-[min(860px,94vw)] grid-cols-1 gap-3 sm:grid-cols-3">
      {variants.map((variant) => (
        <figure key={variant.label} className="flex flex-col gap-2">
          <ScatterImage
            {...args}
            gap={variant.gap}
            shape={variant.shape}
            alt={`Young woman in a cap against pink and yellow as ${variant.label}`}
            className="aspect-[4/5] w-full rounded-md"
          />
          <figcaption className="font-mono text-xs text-muted-foreground">
            {variant.label}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const LooseSand: Story = {
  args: {
    src,
    alt: "Young woman in a cap against pink and yellow as loose round grains on a dark ground",
    gap: 5,
    radius: 140,
    force: 1.8,
    spring: 0.03,
    shape: "round",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg bg-[#14110f]",
  },
};
