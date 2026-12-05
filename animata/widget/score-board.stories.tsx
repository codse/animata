import ScoreBoard from "@/animata/widget/score-board";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Score Board",
  component: ScoreBoard,
  argTypes: {},
} satisfies Meta<typeof ScoreBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
