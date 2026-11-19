import type { Meta, StoryObj } from "@storybook/react";
import BarChart from "@/animata/graphs/bar-chart";

const meta = {
  title: "Graphs/Bar Chart",
  component: BarChart,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

const progress = [45, 25, 15, 10, 15, 30, 70, 45, 10, 15, 10, 10, 10, 85, 90, 15];
const labels = "ABCDEFGHIJKLMNOP";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
      <p className="text-[13px] text-muted-foreground">Requests</p>
      <p className="text-[22px] font-semibold leading-tight tabular-nums">1,284</p>
      <div className="mt-3 h-12">{children}</div>
    </div>
  );
}

export const Primary: Story = {
  args: {
    items: [
      { label: "A", progress: 45, className: "rounded-xs bg-blue-600/45 dark:bg-blue-400/45" },
      { label: "B", progress: 25, className: "rounded-xs bg-blue-600/25 dark:bg-blue-400/25" },
      { label: "C", progress: 15, className: "rounded-xs bg-blue-600/15 dark:bg-blue-400/15" },
      { label: "D", progress: 10, className: "rounded-xs bg-blue-600/20 dark:bg-blue-400/20" },
      { label: "E", progress: 15, className: "rounded-xs bg-blue-600/15 dark:bg-blue-400/15" },
      { label: "F", progress: 30, className: "rounded-xs bg-blue-600/30 dark:bg-blue-400/30" },
      { label: "G", progress: 70, className: "rounded-xs bg-blue-600/70 dark:bg-blue-400/70" },
      { label: "H", progress: 45, className: "rounded-xs bg-blue-600/45 dark:bg-blue-400/45" },
      { label: "I", progress: 10, className: "rounded-xs bg-blue-600/20 dark:bg-blue-400/20" },
      { label: "J", progress: 15, className: "rounded-xs bg-blue-600/15 dark:bg-blue-400/15" },
      { label: "K", progress: 10, className: "rounded-xs bg-blue-600/20 dark:bg-blue-400/20" },
      { label: "L", progress: 10, className: "rounded-xs bg-blue-600/20 dark:bg-blue-400/20" },
      { label: "M", progress: 10, className: "rounded-xs bg-blue-600/20 dark:bg-blue-400/20" },
      { label: "N", progress: 85, className: "rounded-xs bg-blue-600/85 dark:bg-blue-400/85" },
      { label: "O", progress: 90, className: "rounded-xs bg-blue-600/90 dark:bg-blue-400/90" },
      { label: "P", progress: 15, className: "rounded-xs bg-blue-600/15 dark:bg-blue-400/15" },
    ],
    height: 48,
  },
  render: (args) => (
    <Frame>
      <BarChart {...args} />
    </Frame>
  ),
};

export const WithFilledBackground: Story = {
  args: {
    items: progress.map((value, index) => ({
      label: labels[index],
      progress: value,
      containerClassName: "rounded-xs bg-foreground/10",
      className: "rounded-xs bg-cyan-600 dark:bg-cyan-400",
    })),
    height: 48,
  },
  render: (args) => (
    <Frame>
      <BarChart {...args} />
    </Frame>
  ),
};
