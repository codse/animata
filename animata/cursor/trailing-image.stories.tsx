import TrailingImage from "@/animata/cursor/trailing-image";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Cursor/Trailing Image",
  component: TrailingImage,
  argTypes: {},
} satisfies Meta<typeof TrailingImage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "h-96 w-full full-content",
    children: (
      <div className="h-full w-full flex items-center justify-center">
        <span className="text-[15px] text-muted-foreground">
          Move your mouse to see the trailing effect
        </span>
      </div>
    ),
  },
};
