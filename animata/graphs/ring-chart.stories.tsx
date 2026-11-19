import type { Meta, StoryObj } from "@storybook/react";
import Rings from "@/animata/graphs/ring-chart";

const meta = {
  title: "Graphs/Ring Chart",
  component: Rings,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof Rings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    size: 68,
    gap: 4,
    width: 14,
    rings: [
      {
        progress: 10,
        trackClassName: "text-rose-600/20",
        progressClassName: "text-rose-600",
      },
      {
        progress: 60,
        trackClassName: "text-lime-500/20",
        progressClassName: "text-lime-500",
      },
      {
        progress: 40,
        trackClassName: "text-teal-400/20",
        progressClassName: "text-teal-400",
      },
    ],
  },
  render: (args) => (
    <div className="grid size-52 place-items-center rounded-4xl [corner-shape:squircle] bg-card p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
      <Rings {...args} />
    </div>
  ),
};
