import RevealImageList from "@/animata/list/reveal-image";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "List/Reveal image",
  component: RevealImageList,
  argTypes: {},
} satisfies Meta<typeof RevealImageList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
