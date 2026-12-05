import SubscribeCard from "@/animata/features/subscribe-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Subscribe Card",
  component: SubscribeCard,
  argTypes: {},
} satisfies Meta<typeof SubscribeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "Want to read the rest?",
    placeholder: "justin@buttondown.email",
    buttonText: "Subscribe for $5/mo",
  },
};
