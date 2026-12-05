import ToggleSwitch from "@/animata/inputs/toggle-switch";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Inputs/Toggle Switch",
  component: ToggleSwitch,
  argTypes: {},
} satisfies Meta<typeof ToggleSwitch>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Primary: Story = {
  args: {
    defaultChecked: false,
    onChange: () => {},
  },
};
