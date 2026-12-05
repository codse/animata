import OrbitingItems3D, { LucideIcons } from "@/animata/list/orbiting-items-3-d";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "List/Orbiting Items 3 D",
  component: OrbitingItems3D,
  argTypes: {},
} satisfies Meta<typeof OrbitingItems3D>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    radiusX: 120,
    radiusY: 30,
    items: LucideIcons,
    duration: 25,
    tiltAngle: 360 - 30,
  },
};
