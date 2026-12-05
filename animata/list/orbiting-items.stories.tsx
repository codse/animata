import OrbitingItems, { testOrbitingItems } from "@/animata/list/orbiting-items";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "List/Orbiting Items",
  component: OrbitingItems,
  argTypes: {},
} satisfies Meta<typeof OrbitingItems>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    items: testOrbitingItems,
    radius: 50,
    pauseOnHover: false,
  },
};
