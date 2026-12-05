import MusicWidget from "@/animata/widget/music-widget";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Music Widget",
  component: MusicWidget,
  argTypes: {},
} satisfies Meta<typeof MusicWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
