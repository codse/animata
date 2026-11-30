import type { Meta, StoryObj } from "@storybook/react";
import ToggleSwitch from "@/animata/inputs/toggle-switch";

const meta = {
  title: "Inputs/Toggle Switch",
  component: ToggleSwitch,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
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
