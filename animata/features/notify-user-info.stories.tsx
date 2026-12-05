import NotifyUserInfo from "@/animata/features/notify-user-info";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Notify User Info",
  component: NotifyUserInfo,
  argTypes: {},
} satisfies Meta<typeof NotifyUserInfo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    aiName: "Rostra AI",
    userName: "Sandra",
    paperTopic: "neural conditions",
    doctorName: "DoctorLLM",
    earnings: "$0.25c",
    weekTotal: "$400",
  },
};
