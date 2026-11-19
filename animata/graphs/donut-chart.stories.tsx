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
    <div className="rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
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
