import MetisText from "@/animata/text/metis-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Metis Text",
  component: MetisText,
} satisfies Meta<typeof MetisText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: "About us",
    className: "font-(family-name:--font-display) text-2xl lowercase text-foreground",
  },
};
