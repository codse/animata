import type { Meta, StoryObj } from "@storybook/react";
import InteractiveGrid from "@/animata/background/interactive-grid";

const meta = {
  title: "Background/Interactive Grid",
  component: InteractiveGrid,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof InteractiveGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: (
      <div className="pointer-events-none flex max-w-sm flex-col items-center justify-center py-24 text-center text-zinc-800 dark:text-zinc-100">
        <h1 className="text-4xl font-bold">Hello there!</h1>
        <p className="text-balance text-base">
          I am a placeholder content. Hover over the small squares to see the animation.
        </p>
      </div>
    ),
  },
};
