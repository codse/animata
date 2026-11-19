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
    <div className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
      <GaugeChart {...args} />
    </div>
  ),
};
