import TypingText from "@/animata/text/typing-text";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Typing Text",
  component: TypingText,
  argTypes: {},
} satisfies Meta<typeof TypingText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "> yarn add @animata/awesomeness",
    delay: 32,
    repeat: true,
    grow: false,
    alwaysVisibleCount: 1,
    smooth: false,
    waitTime: 1000,
    hideCursorOnComplete: false,
  },
  render: (props) => (
    <div className="min-w-96 max-w-96 rounded-sm bg-gray-800 px-4 py-2 text-yellow-400 shadow-lg">
      <TypingText {...props} />
    </div>
  ),
};

export const Smooth: Story = {
  args: {
    text: "This is a smooth typing text",
    delay: 50,
    alwaysVisibleCount: 0,
    smooth: true,
    waitTime: 5000,
  },
  render: (props) => (
    <div className="min-w-96 max-w-96 rounded-sm bg-gray-800 px-4 py-2 text-yellow-400 shadow-lg">
      <TypingText {...props} />
    </div>
  ),
};
