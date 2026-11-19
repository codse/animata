import type { Meta, StoryObj } from "@storybook/react";
import Progress from "@/animata/graphs/progress";

const meta = {
  title: "Graphs/Progress",
  component: Progress,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    progress: {
      control: {
        type: "range",
        min: 0,
        max: 100,
        step: 1,
      },
    },
  },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    progress: 30,
  },
  render: (args) => (
    <div className="group/progress w-96 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] text-muted-foreground">Progress</p>
        <p className="text-[22px] font-semibold leading-tight tabular-nums">{args.progress}%</p>
      </div>
      <div className="mt-3 h-3">
        <Progress {...args} />
      </div>
    </div>
  ),
};
