import type { Meta, StoryObj } from "@storybook/react";
import DonutChart from "@/animata/graphs/donut-chart";

const meta = {
  title: "Graphs/Donut Chart",
  component: DonutChart,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof DonutChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    size: 174,
    progress: 30,
    circleWidth: 16,
    progressWidth: 16,
    rounded: true,
  },
  render: (args) => (
    <div className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
      <div className="relative">
        <DonutChart {...args} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[34px] font-semibold leading-none tabular-nums tracking-tight">
            {args.progress}%
          </span>
          <span className="mt-1 text-[13px] text-muted-foreground">Complete</span>
        </div>
      </div>
    </div>
  ),
};
