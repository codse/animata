import type { Meta, StoryObj } from "@storybook/react";

import SplitReveal from "@/animata/loading/split-reveal";

const SAMPLE_IMAGES = [
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=900&h=1125&q=85",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&h=1125&q=85",
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&h=1125&q=85",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&h=1125&q=85",
];

const meta = {
  title: "Loading/Split Reveal",
  component: SplitReveal,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  argTypes: {
    revealDuration: { control: { type: "number", min: 0.2, max: 2, step: 0.05 } },
    progressFadeMs: { control: { type: "number", min: 0, max: 800, step: 20 } },
    holdMs: { control: { type: "number", min: 0, max: 1200, step: 20 } },
    backgroundColor: { control: "color" },
    foregroundColor: { control: "color" },
    // A preview plays inside a frame; locking scroll would freeze the page around it.
    lockScroll: { control: false },
  },
} satisfies Meta<typeof SplitReveal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  render: (args) => (
    <>
      <p className="full-content flex items-center justify-center bg-zinc-100 px-6 py-12 text-center text-lg leading-loose tracking-tight text-balance text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
        Page content mounts normally. SplitReveal covers it until images load.
      </p>
      <SplitReveal {...args}>
        <SplitReveal.Images urls={SAMPLE_IMAGES} />
        <SplitReveal.Overlay>
          <SplitReveal.Shutter side="top" />
          <SplitReveal.Shutter side="bottom" />
          <SplitReveal.Progress />
        </SplitReveal.Overlay>
      </SplitReveal>
    </>
  ),
  args: {
    backgroundColor: "hsl(var(--background))",
    foregroundColor: "hsl(var(--foreground))",
    revealDuration: 0.85,
    holdMs: 240,
    lockScroll: false,
  },
};
