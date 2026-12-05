import SlackIntro from "@/animata/hero/slack-intro";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Hero/Slack Intro",
  component: SlackIntro,
  argTypes: {},
} satisfies Meta<typeof SlackIntro>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    animateOut: false,
  },
};
