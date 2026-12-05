import EmailFeatureCard from "@/animata/card/email-feature-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Email Feature Card",
  component: EmailFeatureCard,
  argTypes: {},
} satisfies Meta<typeof EmailFeatureCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
