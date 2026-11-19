import type { Meta, StoryObj } from "@storybook/react";
import GaugeChart from "@/animata/graphs/gauge-chart";

const meta = {
  title: "Graphs/Gauge Chart",
  component: GaugeChart,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof GaugeChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    gap: 100,
    progress: 70,
    size: 174,
    progressWidth: 10,
    circleWidth: 10,
    rounded: true,
    showValue: true,
  },
  render: (args) => (
    <div className="rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
      <GaugeChart {...args} />
    </div>
  ),
};
