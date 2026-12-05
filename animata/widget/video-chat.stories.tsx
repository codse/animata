import VideoChat from "@/animata/widget/video-chat";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Video Chat",
  component: VideoChat,
  argTypes: {},
} satisfies Meta<typeof VideoChat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
