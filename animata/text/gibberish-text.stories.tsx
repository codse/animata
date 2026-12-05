import GibberishText from "@/animata/text/gibberish-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Gibberish Text",
  component: GibberishText,
  argTypes: {},
} satisfies Meta<typeof GibberishText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Hello World",
    className: "text-6xl font-black",
  },
};
