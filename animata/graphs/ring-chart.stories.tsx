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
    <div className="grid size-52 place-items-center rounded-xl border border-border bg-card p-4 shadow-sm">
      <Rings {...args} />
    </div>
  ),
};
