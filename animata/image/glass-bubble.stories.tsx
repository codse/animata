import type { Meta, StoryObj } from "@storybook/react";

import GlassBubble from "@/animata/image/glass-bubble";

const meta = {
  title: "Image/Glass Bubble",
  component: GlassBubble,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    size: { control: { type: "range", min: 0.1, max: 1, step: 0.01 } },
    thickness: { control: { type: "range", min: 0, max: 2, step: 0.01 } },
    dispersion: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    wobble: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    tint: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof GlassBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmZBpAeh18DHxVNEEcJErt1UXGjZYCedSidJ6cybrDZdeS?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Pansies under a glass bubble",
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const TintedGlass: Story = {
  args: {
    src,
    alt: "Pansies under a green glass bubble",
    tint: 0.4,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg text-emerald-500",
  },
};
