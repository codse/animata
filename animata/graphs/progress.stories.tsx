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
  render: (args) => {
    return (
      <div className="rounded-xl border border-border bg-card p-8">
        <strong className="font-normal text-muted-foreground">
          <strong>{args.progress}%</strong> progress
        </strong>
        {/** The height & width are important */}
        <div className="h-[12px] w-96">
          <Progress {...args} />
        </div>
      </div>
    );
  },
};
