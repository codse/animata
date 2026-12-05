import CommitGraph from "@/animata/graphs/commit-graph";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Graphs/Commit Graph",
  component: CommitGraph,
  argTypes: {},
} satisfies Meta<typeof CommitGraph>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
