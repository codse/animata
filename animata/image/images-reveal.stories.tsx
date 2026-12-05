import ImagesReveal from "@/animata/image/images-reveal";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Image/Images Reveal",
  component: ImagesReveal,
  argTypes: {},
} satisfies Meta<typeof ImagesReveal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
