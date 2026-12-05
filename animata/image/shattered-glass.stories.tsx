import ShatteredGlass from "@/animata/image/shattered-glass";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Image/Shattered Glass",
  component: ShatteredGlass,
  argTypes: {
    size: { control: { type: "range", min: 8, max: 80, step: 1 } },
    strength: { control: { type: "range", min: 0, max: 40, step: 1 } },
    dispersion: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
    tint: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof ShatteredGlass>;

export default meta;
type Story = StoryObj<typeof meta>;

const src = "https://assets.lummi.ai/assets/QmZBpAeh18DHxVNEEcJErt1UXGjZYCedSidJ6cybrDZdeS?w=1000";

export const Primary: Story = {
  args: {
    src,
    alt: "Pansies behind broken glass",
    pointer: true,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg",
  },
};

export const TintedGlass: Story = {
  args: {
    src,
    alt: "Pansies behind broken amber glass",
    tint: 0.4,
    className: "aspect-[4/5] w-[min(420px,85vw)] rounded-lg text-amber-500",
  },
};
