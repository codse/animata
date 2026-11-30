import type { Meta, StoryObj } from "@storybook/react";
import SubscribeCard from "@/animata/features/subscribe-card";

const meta = {
  title: "Features/Subscribe Card",
  component: SubscribeCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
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
