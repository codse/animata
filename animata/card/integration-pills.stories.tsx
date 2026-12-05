import IntegrationPills from "@/animata/card/integration-pills";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Integration pills",
  component: IntegrationPills,
  argTypes: {},
} satisfies Meta<typeof IntegrationPills>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
