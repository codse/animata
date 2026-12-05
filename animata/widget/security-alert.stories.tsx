import SecurityAlert from "@/animata/widget/security-alert";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Security Alert",
  component: SecurityAlert,
  argTypes: {},
} satisfies Meta<typeof SecurityAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
