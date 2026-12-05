import DirectionCard, { testDirectionProps } from "@/animata/widget/direction-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Direction Card",
  component: DirectionCard,
  argTypes: {},
} satisfies Meta<typeof DirectionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    ...testDirectionProps,
    duration: 5000,
  },
};
