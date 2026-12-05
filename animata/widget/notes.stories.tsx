import Notes from "@/animata/widget/notes";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Notes",
  component: Notes,
} satisfies Meta<typeof Notes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AboutJohn: Story = {
  name: "About John",
  args: {},
};

export const Primary = AboutJohn;
