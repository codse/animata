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

const week = [
  { label: "Mon", progress: 42 },
  { label: "Tue", progress: 58 },
  { label: "Wed", progress: 35 },
  { label: "Thu", progress: 74 },
  { label: "Fri", progress: 92 },
  { label: "Sat", progress: 48 },
  { label: "Sun", progress: 28 },
];

export const Primary: Story = {
  args: {
    items: week.map((day) => ({
      label: day.label,
      progress: day.progress,
      className:
        day.label === "Fri"
          ? "rounded-md bg-blue-600 dark:bg-blue-500"
          : "rounded-md bg-blue-600/25 dark:bg-blue-400/30",
    })),
    height: 112,
  },
  render: (args) => {
    return (
      <div className="w-72 rounded-4xl [corner-shape:squircle] bg-card p-5 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:bg-foreground/[0.06] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
        <div className="text-[13px] font-medium text-muted-foreground">Focus time this week</div>
        <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">18h 40m</div>
        <div className="mt-5">
          <BarChart {...args} className="gap-2" />
        </div>
        <div className="mt-2 flex gap-2 text-center text-[11px] font-medium text-muted-foreground">
          {week.map((day) => (
            <span key={day.label} className="flex-1">
              {day.label.charAt(0)}
            </span>
          ))}
        </div>
      </div>
    );
  },
};

export const WithFilledBackground: Story = {
  args: {
    items: [
      {
        label: "A",
        containerClassName: "bg-cyan-300",
        progress: 45,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 25,
        className: "bg-cyan-600",
      },
      {
        label: "C",
        containerClassName: "bg-cyan-300",
        progress: 15,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 10,
        className: "bg-cyan-600",
      },
      {
        label: "C",
        containerClassName: "bg-cyan-300",
        progress: 15,
        className: "bg-cyan-600",
      },
      {
        label: "D",
        containerClassName: "bg-cyan-300",
        progress: 30,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 10,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 10,
        className: "bg-cyan-600",
      },
      {
        label: "C",
        containerClassName: "bg-cyan-300",
        progress: 85,
        className: "bg-cyan-600",
      },
      {
        label: "D",
        progress: 90,
        containerClassName: "bg-cyan-300",
        className: "bg-cyan-600",
      },
      {
        label: "E",
        progress: 15,
        containerClassName: "bg-cyan-300",
        className: "bg-cyan-600",
      },
      {
        label: "E",
        containerClassName: "bg-cyan-300",
        progress: 70,
        className: "bg-cyan-600",
      },
      {
        label: "A",
        containerClassName: "bg-cyan-300",
        progress: 45,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 10,
        className: "bg-cyan-600",
      },
      {
        label: "C",
        containerClassName: "bg-cyan-300",
        progress: 15,
        className: "bg-cyan-600",
      },
      {
        label: "B",
        containerClassName: "bg-cyan-300",
        progress: 10,
        className: "bg-cyan-600",
      },
    ],
    height: 4 * 12, // h-12 * 4
  },
  render: (args) => {
    return (
      <div className="flex flex-col gap-2">
        <strong className="text-blue-500">Bar chart</strong>
        <div className="group rounded border border-blue-100 bg-white p-2">
          {/** The height & width are important */}
          <div className="border-bottom relative box-border h-12 w-52 border-zinc-300">
            <BarChart {...args} />
          </div>
        </div>
      </div>
    );
  },
};
