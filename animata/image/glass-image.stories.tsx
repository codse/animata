import type { Meta, StoryObj } from "@storybook/react";

import GlassImage from "@/animata/image/glass-image";

const meta = {
  title: "Image/Glass Image",
  component: GlassImage,
  parameters: {
    layout: "centered",
    variants: { arg: "pattern" },
  },
  tags: ["autodocs"],
  argTypes: {
    pattern: { control: "inline-radio", options: ["tiles", "reeds", "slices"] },
    size: { control: { type: "range", min: 8, max: 80, step: 1 } },
    strength: { control: { type: "range", min: 0, max: 40, step: 1 } },
    dispersion: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    angle: { control: { type: "range", min: -90, max: 90, step: 1 } },
    tint: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof GlassImage>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmZBpAeh18DHxVNEEcJErt1UXGjZYCedSidJ6cybrDZdeS?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Pansies seen through reeded glass",
    pattern: "reeds",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const TintedGlass: Story = {
  args: {
    src,
    alt: "Pansies seen through blue reeded glass",
    pattern: "reeds",
    tint: 0.45,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg text-sky-500",
  },
};
