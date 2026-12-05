import Grid from "@/animata/background/grid";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Background/Grid",
  component: Grid,
  argTypes: {
    children: {
      table: {
        disable: true,
      },
    },
  },
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    color: "#cacaca",
    size: 20,
  },
};
