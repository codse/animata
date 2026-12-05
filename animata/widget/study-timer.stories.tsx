import StudyTimer from "@/animata/widget/study-timer";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Study Timer",
  component: StudyTimer,
  argTypes: {},
} satisfies Meta<typeof StudyTimer>;

export default meta;

type Story = StoryObj<typeof StudyTimer>;

export const Primary: Story = {
  args: {},
};
